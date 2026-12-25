import type { OrganId } from './organs'

/** Where each organ sits in the body (metres, feet at y = 0) and how much room it needs on screen. */
export const LAYOUT: Record<OrganId, { center: [number, number, number]; radius: number }> = {
  brain: { center: [0, 1.743, 0], radius: 0.09 },
  heart: { center: [0.019, 1.389, 0.038], radius: 0.09 },
  lungs: { center: [0.003, 1.415, 0.003], radius: 0.16 },
  liver: { center: [-0.038, 1.28, 0.011], radius: 0.11 },
  stomach: { center: [0.045, 1.285, 0.04], radius: 0.08 },
  spleen: { center: [0.081, 1.283, -0.037], radius: 0.065 },
  pancreas: { center: [0.022, 1.253, 0.009], radius: 0.065 },
  kidneys: { center: [0.006, 1.206, -0.022], radius: 0.11 },
  intestines: { center: [0.013, 1.1, 0.04], radius: 0.17 },
  bladder: { center: [-0.005, 0.9, 0.047], radius: 0.07 },
  skin: { center: [0, 1.05, 0], radius: 0.6 },
}

/** The HRA body is centred on its own origin; this lifts it so the feet rest on the floor. */
export const BODY_LIFT = 0.913
