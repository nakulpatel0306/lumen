import * as THREE from 'three'

// The Human Reference Atlas has no stomach, so this one is built by hand: a
// tube whose radius varies along a spline, in the same metres and orientation
// as the HRA body (+x is the person's left, +z is forward), centred on its own
// origin.

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

function tube(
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
