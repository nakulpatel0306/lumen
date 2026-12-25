import * as THREE from 'three'

// Procedural organ geometry. Two primitives cover the whole body: a sphere whose
// vertices are pushed around by a shaping function, and a tube whose radius
// varies along a spline. Everything is in metres, for a 1.75 m adult standing
// at the origin facing +z, so +x is the person's left.

export type Shape = (dir: THREE.Vector3) => THREE.Vector3

export function blob(shape: Shape, widthSegments = 96, heightSegments = 64) {
  const geo = new THREE.SphereGeometry(1, widthSegments, heightSegments)
  const pos = geo.attributes.position as THREE.BufferAttribute
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize()
    const out = shape(v.clone())
    pos.setXYZ(i, out.x, out.y, out.z)
  }
  geo.computeVertexNormals()
  return geo
}

/** A tube along `points` whose radius at fraction u is `radius(u)`. Ends close if radius reaches 0. */
export function tube(
  points: THREE.Vector3[],
  radius: (u: number) => number,
  tubularSegments = 128,
  radialSegments = 20,
) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal')
  const frames = curve.computeFrenetFrames(tubularSegments, false)
  const vertices: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const p = new THREE.Vector3()
  const n = new THREE.Vector3()

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments
    curve.getPointAt(u, p)
    const r = radius(u)
    for (let j = 0; j <= radialSegments; j++) {
      const a = (j / radialSegments) * Math.PI * 2
      n.copy(frames.normals[i])
        .multiplyScalar(Math.cos(a))
        .addScaledVector(frames.binormals[i], Math.sin(a))
      vertices.push(p.x + r * n.x, p.y + r * n.y, p.z + r * n.z)
      uvs.push(u, j / radialSegments)
    }
  }
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j
      const b = (i + 1) * (radialSegments + 1) + j
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/** Radius profile that rounds both ends shut. */
export function capped(r: (u: number) => number, cap = 0.04) {
  return (u: number) => {
    const edge = Math.min(u, 1 - u)
    const k = edge >= cap ? 1 : Math.sqrt(1 - ((cap - edge) / cap) ** 2)
    return r(u) * k
  }
}

/** Cheap smooth 3D noise from layered sines; enough for organic surface variation. */
export function noise3(x: number, y: number, z: number) {
  return (
    Math.sin(x * 1.7 + Math.sin(y * 2.3) * 1.3) * Math.cos(z * 1.9 + Math.sin(x * 1.1)) * 0.5 +
    Math.sin(y * 3.1 + z * 2.7 + Math.cos(x * 2.9)) * 0.3 +
    Math.sin(z * 5.3 + x * 4.7 - y * 3.9) * 0.2
  )
}

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// ---------------------------------------------------------------- organs

export function brainGeometry() {
  return blob((d) => {
    // Hemispheres split by a deep fissure along the midline, gyri from ridged noise.
    const fissure = 1 - 0.16 * Math.exp(-((d.x / 0.07) ** 2)) * smoothstep(-0.3, 0.4, d.y)
    const temporal = 1 + 0.08 * Math.exp(-(((d.y + 0.35) / 0.25) ** 2)) * Math.abs(d.x)
    const ridge = 1 - Math.abs(noise3(d.x * 7, d.y * 7, d.z * 7))
    const gyri = 1 + 0.035 * ridge
    const flatBase = d.y < -0.45 ? 0.45 + (d.y + 0.45) * 0.4 : d.y
    return v3(d.x * 0.072 * temporal, flatBase * 0.058, d.z * 0.088).multiplyScalar(fissure * gyri)
  })
}

export function cerebellumGeometry() {
  return blob((d) => {
    const folia = 1 + 0.03 * Math.sin(d.y * 38)
    const split = 1 - 0.1 * Math.exp(-((d.x / 0.1) ** 2))
    return v3(d.x * 0.05, d.y * 0.026, d.z * 0.032).multiplyScalar(folia * split)
  }, 64, 48)
}

export function brainstemGeometry() {
  return tube([v3(0, 0, 0), v3(0, -0.035, -0.008), v3(0, -0.075, -0.012)], capped(() => 0.013, 0.1), 32, 16)
}

export function ventriclesGeometry() {
  // A blunt cone: broad base under the atria, rounded apex pointing down and left.
  return blob((d) => {
    const t = (1 - d.y) / 2
    const taper = 1 - 0.55 * t * t
    const bulge = 1 + 0.04 * noise3(d.x * 3, d.y * 3, d.z * 3)
    const groove = 1 - 0.05 * Math.exp(-(((d.x - d.z * 0.3) / 0.12) ** 2))
    return v3(d.x * 0.042 * taper, d.y * 0.052, d.z * 0.036 * taper).multiplyScalar(bulge * groove)
  })
}

export function atriumGeometry() {
  return blob((d) => {
    const lumpy = 1 + 0.06 * noise3(d.x * 4, d.y * 4, d.z * 4)
    return v3(d.x * 0.026, d.y * 0.022, d.z * 0.024).multiplyScalar(lumpy)
  }, 48, 32)
}

export function aortaGeometry() {
  return tube(
    [v3(0.005, 0.03, 0.01), v3(0.0, 0.075, 0.015), v3(0.02, 0.105, 0.0), v3(0.04, 0.095, -0.03), v3(0.045, 0.05, -0.05), v3(0.04, -0.05, -0.06)],
    capped((u) => 0.0125 - 0.002 * u, 0.03),
    96,
    18,
  )
}

export function pulmonaryTrunkGeometry() {
  return tube([v3(0.018, 0.02, 0.03), v3(0.025, 0.06, 0.03), v3(0.01, 0.085, 0.0), v3(-0.03, 0.085, -0.015)], capped(() => 0.011, 0.06), 64, 16)
}

export function venaCavaGeometry() {
  return tube([v3(-0.032, 0.11, -0.01), v3(-0.034, 0.05, -0.005), v3(-0.03, 0.0, -0.01), v3(-0.028, -0.08, -0.03)], capped(() => 0.011, 0.08), 64, 16)
}

export function lungGeometry(side: 1 | -1) {
  // side = 1 is the left lung (+x). The left one is narrower with a notch for the heart.
  return blob((d) => {
    const height = (d.y + 1) / 2
    const width = 0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - height)) + 0.1
    let x = d.x * 0.098 * width
    let z = d.z * 0.088 * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - height)))
    let y = d.y * 0.145
    const medial = d.x * side < 0
    if (medial) x *= 0.5
    if (side === 1 && medial && d.z > 0) {
      const notch = Math.exp(-(((d.y + 0.25) / 0.35) ** 2)) * Math.max(0, d.z)
      x *= 1 - 0.6 * notch
    }
    // The base sits concave on the dome of the diaphragm.
    if (d.y < -0.5) y += 0.05 * (1 - Math.min(1, (d.x * d.x + d.z * d.z) * 1.6))
    z -= 0.01
    const lumpy = 1 + 0.025 * noise3(d.x * 5, d.y * 5, d.z * 5)
    x *= lumpy
    z *= lumpy
    return v3(x + side * 0.018, y, z)
  })
}

export function airwayGeometry() {
  const trachea = [v3(0, 0.2, -0.01), v3(0, 0.13, -0.012), v3(0, 0.08, -0.015)]
  const left = [v3(0, 0.08, -0.015), v3(0.025, 0.06, -0.018), v3(0.05, 0.03, -0.02)]
  const right = [v3(0, 0.08, -0.015), v3(-0.022, 0.062, -0.018), v3(-0.045, 0.035, -0.02)]
  return [
    tube(trachea, () => 0.009, 32, 14),
    tube(left, capped((u) => 0.0075 - 0.002 * u, 0.12), 24, 12),
    tube(right, capped((u) => 0.008 - 0.002 * u, 0.12), 24, 12),
  ]
}

export function liverGeometry() {
  return blob((d) => {
    // Thick right lobe (-x) tapering to a thin left lobe that reaches over the stomach.
    const thickness = 0.22 + 0.78 * smoothstep(0.95, -0.4, d.x)
    // Domed top under the diaphragm, nearly flat underside, thin front edge.
    const dome = d.y > 0 ? d.y * 0.075 : d.y * 0.022
    const frontThin = 1 - 0.55 * Math.max(0, d.z) * Math.max(0, -d.y)
    const y = dome * thickness * frontThin
    const x = d.x * 0.12 - 0.015
    const z = d.z * 0.08 * (0.55 + 0.45 * thickness)
    const lumpy = 1 + 0.02 * noise3(d.x * 3, d.y * 3, d.z * 3)
    return v3(x * lumpy, y * lumpy, z * lumpy)
  })
}

export function stomachGeometry() {
  // A J: esophagus enters at the top, the fundus balloons to the left, the body
  // curves down and the antrum narrows toward the pylorus on the right.
  const pts = [
    v3(-0.01, 0.075, -0.01),
    v3(0.0, 0.055, -0.005),
    v3(0.025, 0.045, 0.0),
    v3(0.045, 0.02, 0.01),
    v3(0.045, -0.02, 0.025),
    v3(0.025, -0.05, 0.035),
    v3(-0.01, -0.055, 0.035),
    v3(-0.04, -0.04, 0.025),
    v3(-0.055, -0.025, 0.015),
  ]
  return tube(
    pts,
    (u) => {
      if (u < 0.12) return 0.008 + 0.06 * (u / 0.12) ** 2
      const body = 0.036 * Math.exp(-(((u - 0.35) / 0.32) ** 2)) + 0.012
      return u > 0.95 ? body * Math.sqrt(Math.max(0.05, (1 - u) / 0.05)) : body
    },
    128,
    24,
  )
}

export function smallIntestineGeometry() {
  // A serpentine path folded back on itself in layers, jittered so it reads as coils.
  const pts: THREE.Vector3[] = []
  const rows = 6
  const perRow = 8
  for (let r = 0; r < rows; r++) {
    const y = 0.05 - r * 0.02
    const z = r % 2 === 0 ? 0.01 : -0.012
    for (let i = 0; i < perRow; i++) {
      const k = r % 2 === 0 ? i : perRow - 1 - i
      const x = -0.075 + (k / (perRow - 1)) * 0.15
      const wobble = 0.006 * Math.sin(i * 2.1 + r * 1.3)
      pts.push(v3(x, y + wobble, z + 0.008 * Math.cos(i * 1.7 + r)))
    }
  }
  return tube(pts, capped(() => 0.0115, 0.01), 640, 14)
}

export function largeIntestineGeometry() {
  const pts = [
    v3(-0.095, -0.075, 0.02),
    v3(-0.105, -0.03, 0.015),
    v3(-0.105, 0.03, 0.01),
    v3(-0.09, 0.075, 0.025),
    v3(-0.03, 0.08, 0.04),
    v3(0.03, 0.08, 0.04),
    v3(0.095, 0.085, 0.015),
    v3(0.108, 0.03, 0.005),
    v3(0.105, -0.04, 0.01),
    v3(0.07, -0.085, 0.02),
    v3(0.02, -0.08, 0.025),
    v3(0.0, -0.105, 0.01),
  ]
  // Haustra: the colon's pouched outline.
  return tube(pts, capped((u) => 0.019 * (1 + 0.14 * Math.sin(u * 150)) * (u > 0.85 ? 0.75 : 1), 0.02), 400, 20)
}

export function kidneyGeometry(side: 1 | -1) {
  return blob((d) => {
    const medial = -side
    // Indent the medial edge for the hilum, where vessels and ureter attach.
    const hilum = d.x * medial > 0 ? 1 - 0.35 * Math.exp(-((d.y / 0.35) ** 2)) * d.x * medial : 1
    return v3(d.x * 0.027 * hilum, d.y * 0.052, d.z * 0.02)
  }, 64, 48)
}

export function ureterGeometry(side: 1 | -1) {
  return tube(
    [v3(side * 0.06, 1.045, -0.05), v3(side * 0.055, 0.98, -0.045), v3(side * 0.045, 0.9, -0.03), v3(side * 0.02, 0.84, 0.0)],
    () => 0.0025,
    48,
    8,
  )
}

export function spleenGeometry() {
  return blob((d) => {
    const curve = 0.012 * d.y * d.y
    return v3(d.x * 0.022 + curve, d.y * 0.05, d.z * 0.032)
  }, 48, 32)
}

export function pancreasGeometry() {
  const pts = [v3(-0.04, -0.005, 0.0), v3(-0.01, 0.0, 0.01), v3(0.03, 0.01, 0.005), v3(0.07, 0.02, -0.01), v3(0.1, 0.03, -0.02)]
  return tube(pts, capped((u) => (0.017 - 0.008 * u) * (1 + 0.08 * Math.sin(u * 40)), 0.08), 96, 16)
}

export function bladderGeometry() {
  return blob((d) => {
    const pear = 1 + 0.15 * d.y
    return v3(d.x * 0.038 * pear, d.y * 0.032, d.z * 0.034 * pear)
  }, 48, 32)
}

export function aortaDescendingGeometry() {
  return tube([v3(0.058, 1.255, -0.028), v3(0.035, 1.15, -0.045), v3(0.012, 1.0, -0.045), v3(0.0, 0.9, -0.035)], () => 0.009, 64, 14)
}

export function iliacGeometry(side: 1 | -1) {
  return tube([v3(0, 0.9, -0.035), v3(side * 0.03, 0.86, -0.025), v3(side * 0.07, 0.8, 0.0), v3(side * 0.09, 0.72, 0.02)], () => 0.0065, 48, 12)
}

// ---------------------------------------------------------------- body shell

/** A smooth, slightly stylised figure built from a lathe torso and capsule limbs. */
export function bodyGeometries() {
  const torsoProfile: [number, number][] = [
    [0.0, 0.84],
    [0.135, 0.86],
    [0.165, 0.94],
    [0.155, 1.02],
    [0.14, 1.08],
    [0.15, 1.16],
    [0.165, 1.26],
    [0.172, 1.36],
    [0.165, 1.42],
    [0.13, 1.465],
    [0.075, 1.49],
    [0.048, 1.505],
    [0.045, 1.56],
    [0.0, 1.57],
  ]
  const torsoPoints = torsoProfile.map(([r, y]) => new THREE.Vector2(r, y))
  const torso = new THREE.LatheGeometry(new THREE.SplineCurve(torsoPoints).getPoints(64), 72)
  // Flatten front-to-back: people are wider than they are deep.
  torso.scale(1, 1, 0.66)
  torso.computeVertexNormals()

  const head = blob((d) => v3(d.x * 0.078, d.y * 0.105 + 0.01 * d.z, d.z * 0.095 + (d.y < -0.3 ? 0.012 * d.z : 0)), 64, 48)
  head.translate(0, 1.645, 0.008)

  const limb = (pts: THREE.Vector3[], r: (u: number) => number) => tube(pts, capped(r, 0.05), 64, 20)
  const arms = ([1, -1] as const).map((s) =>
    limb([v3(s * 0.17, 1.42, 0), v3(s * 0.21, 1.25, -0.005), v3(s * 0.235, 1.05, 0.01), v3(s * 0.25, 0.88, 0.04)], (u) => 0.045 - 0.018 * u),
  )
  const legs = ([1, -1] as const).map((s) =>
    limb([v3(s * 0.085, 0.92, 0), v3(s * 0.095, 0.6, 0.0), v3(s * 0.095, 0.3, -0.01), v3(s * 0.1, 0.04, 0.0)], (u) => 0.075 - 0.035 * u),
  )
  return { torso, head, arms, legs }
}
