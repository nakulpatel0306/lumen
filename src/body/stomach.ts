import * as THREE from 'three'

/**
 * Where the hand-drawn stomach sits, measured in the male reference frame.
 * Everything else comes from the model itself: see useBodyModel.
 */
export const STOMACH_AT = new THREE.Vector3(0.045, 0.372, 0.04)
import { tube } from './tube'

// The Human Reference Atlas has no stomach, so this one is built by hand: a
// tube whose radius varies along a spline, in the same metres and orientation
// as the HRA body (+x is the person's left, +z is forward), centred on its own
// origin.

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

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
