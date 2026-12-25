import * as THREE from 'three'
import { LAYOUT, BODY_LIFT } from '../body/layout'
import { tube } from '../body/tube'
import { VESSEL_PATHS, type Blood, type Region } from '../body/vessels'

/** Index into the flow-shift uniforms; the atlas's trunk vessels follow splanchnic flow. */
export const REGION_INDEX: Record<Region | 'trunk', number> = { muscle: 0, brain: 1, skin: 2, trunk: 3 }

/** Samples along each centreline, stored one path per row of the cell texture. */
const SAMPLES = 64
/** Red cells drawn per metre of vessel; enough to read as a stream, few enough to stay cheap. */
const CELLS_PER_M = 110

/** The heart in atlas coordinates, where every pulse wave starts. */
export const HEART = new THREE.Vector3(LAYOUT.heart.center[0], LAYOUT.heart.center[1] - BODY_LIFT, LAYOUT.heart.center[2])

interface Built {
  curve: THREE.CatmullRomCurve3
  length: number
  /** Path length from the heart to this vessel's first point, for timing the pulse. */
  d0: number
}

function buildPaths() {
  const built = new Map<string, Built>()
  for (const p of VESSEL_PATHS) {
    const curve = new THREE.CatmullRomCurve3(
      p.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      'centripetal',
    )
    const length = curve.getLength()
    let d0 = 0
    const parent = p.from ? built.get(p.from) : undefined
    const start = curve.getPoint(0)
    if (parent) {
      // How far along the parent the branch leaves it.
      let best = Infinity
      let at = 0
      for (let i = 0; i <= SAMPLES; i++) {
        const d = parent.curve.getPointAt(i / SAMPLES).distanceToSquared(start)
        if (d < best) {
          best = d
          at = i / SAMPLES
        }
      }
      d0 = parent.d0 + at * parent.length
    } else {
      // Roots join the atlas's own vessels; the aorta adds a little over the straight line.
      d0 = start.distanceTo(HEART) * 1.2
    }
    built.set(p.key, { curve, length, d0 })
  }
  return built
}

export interface Network {
  geometry: Record<Blood, THREE.BufferGeometry>
  /** Fatter, coarser tubes that catch the pointer; the real ones are a few pixels wide. */
  hit: THREE.BufferGeometry
  /** Index of the path each vertex belongs to, for naming the vessel under the pointer. */
  names: string[]
  cells: THREE.BufferGeometry
  cellTexture: THREE.DataTexture
}

export function buildNetwork(): Network {
  const paths = buildPaths()
  const parts: Record<Blood, THREE.BufferGeometry[]> = { arterial: [], venous: [] }
  const hits: THREE.BufferGeometry[] = []

  VESSEL_PATHS.forEach((p, index) => {
    const { curve, length, d0 } = paths.get(p.key)!
    const segments = Math.max(8, Math.round(length / 0.008))
    const [r0, r1] = p.r
    const geo = tube(curve.points, (u) => r0 + (r1 - r0) * u, segments, 10)
    const uv = geo.getAttribute('uv')
    const n = uv.count
    const along = new Float32Array(n)
    const dist = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      along[i] = uv.getX(i) * length
      dist[i] = d0 + along[i]
    }
    geo.setAttribute('aFlow', new THREE.BufferAttribute(along, 1))
    geo.setAttribute('aDist', new THREE.BufferAttribute(dist, 1))
    geo.setAttribute('aRegion', new THREE.BufferAttribute(new Float32Array(n).fill(REGION_INDEX[p.region]), 1))
    geo.setAttribute('aPath', new THREE.BufferAttribute(new Float32Array(n).fill(index), 1))
    geo.deleteAttribute('uv')
    parts[p.blood].push(geo)

    const hit = tube(curve.points, (u) => 0.005 + (r0 + (r1 - r0) * u), Math.max(4, Math.round(length / 0.03)), 6)
    hit.deleteAttribute('uv')
    hit.deleteAttribute('normal')
    hit.setAttribute('aPath', new THREE.BufferAttribute(new Float32Array(hit.getAttribute('position').count).fill(index), 1))
    hits.push(hit)
  })

  return {
    geometry: { arterial: merge(parts.arterial, WALL_ATTRIBUTES), venous: merge(parts.venous, WALL_ATTRIBUTES) },
    hit: merge(hits, ['position', 'aPath']),
    names: VESSEL_PATHS.map((p) => p.name),
    ...buildCells(paths),
  }
}

const WALL_ATTRIBUTES = ['position', 'normal', 'aFlow', 'aDist', 'aRegion', 'aPath']

function merge(geos: THREE.BufferGeometry[], names: string[]) {
  let vertices = 0
  let indices = 0
  for (const g of geos) {
    vertices += g.getAttribute('position').count
    indices += g.getIndex()!.count
  }
  const out = new THREE.BufferGeometry()
  const arrays = names.map((name) => new Float32Array(vertices * geos[0].getAttribute(name).itemSize))
  const index = new Uint32Array(indices)
  let v = 0
  let k = 0
  for (const g of geos) {
    names.forEach((name, i) => {
      const a = g.getAttribute(name)
      arrays[i].set(a.array as Float32Array, v * a.itemSize)
    })
    const src = g.getIndex()!
    for (let j = 0; j < src.count; j++) index[k + j] = src.getX(j) + v
    v += g.getAttribute('position').count
    k += src.count
    g.dispose()
  }
  names.forEach((name, i) => out.setAttribute(name, new THREE.BufferAttribute(arrays[i], geos[0].getAttribute(name).itemSize)))
  out.setIndex(new THREE.BufferAttribute(index, 1))
  out.computeBoundingSphere()
  return out
}

function buildCells(paths: Map<string, Built>) {
  // Each row holds one centreline: xyz per sample, and the vessel radius in w.
  const rows = VESSEL_PATHS.length
  const data = new Float32Array(SAMPLES * rows * 4)
  const p = new THREE.Vector3()
  VESSEL_PATHS.forEach((path, row) => {
    const { curve } = paths.get(path.key)!
    for (let i = 0; i < SAMPLES; i++) {
      const u = i / (SAMPLES - 1)
      curve.getPointAt(u, p)
      data.set([p.x, p.y, p.z, path.r[0] + (path.r[1] - path.r[0]) * u], (row * SAMPLES + i) * 4)
    }
  })
  const cellTexture = new THREE.DataTexture(data, SAMPLES, rows, THREE.RGBAFormat, THREE.FloatType)
  cellTexture.magFilter = THREE.LinearFilter
  cellTexture.minFilter = THREE.LinearFilter
  cellTexture.needsUpdate = true

  const attrs = { row: [] as number[], phase: [] as number[], len: [] as number[], region: [] as number[], blood: [] as number[], jitter: [] as number[] }
  VESSEL_PATHS.forEach((path, row) => {
    const { length } = paths.get(path.key)!
    const count = Math.max(3, Math.round(length * CELLS_PER_M))
    for (let i = 0; i < count; i++) {
      attrs.row.push((row + 0.5) / rows)
      attrs.phase.push((i + Math.random() * 0.8) / count)
      attrs.len.push(length)
      attrs.region.push(REGION_INDEX[path.region])
      attrs.blood.push(path.blood === 'arterial' ? 1 : 0)
      // A random spot across the lumen, plus a small speed spread so cells overtake each other.
      const a = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * 0.55
      attrs.jitter.push(Math.cos(a) * r, Math.sin(a) * r, 0.85 + Math.random() * 0.3)
    }
  })
  const cells = new THREE.BufferGeometry()
  const count = attrs.row.length
  // Positions are computed in the shader; this attribute only sets the draw count.
  cells.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  cells.setAttribute('aRow', new THREE.BufferAttribute(new Float32Array(attrs.row), 1))
  cells.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(attrs.phase), 1))
  cells.setAttribute('aLen', new THREE.BufferAttribute(new Float32Array(attrs.len), 1))
  cells.setAttribute('aRegion', new THREE.BufferAttribute(new Float32Array(attrs.region), 1))
  cells.setAttribute('aBlood', new THREE.BufferAttribute(new Float32Array(attrs.blood), 1))
  cells.setAttribute('aJitter', new THREE.BufferAttribute(new Float32Array(attrs.jitter), 3))
  cells.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1.2)
  return { cells, cellTexture }
}
