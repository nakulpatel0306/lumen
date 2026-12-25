import type { OrganId } from './organs'

/** Where each organ sits in the body (metres) and how much room it needs on screen. */
export const LAYOUT: Record<OrganId, { center: [number, number, number]; radius: number }> = {
  brain: { center: [0, 1.655, 0.008], radius: 0.11 },
  heart: { center: [0.022, 1.3, 0.035], radius: 0.085 },
  lungs: { center: [0, 1.31, -0.005], radius: 0.19 },
  liver: { center: [-0.035, 1.145, 0.015], radius: 0.13 },
  stomach: { center: [0.06, 1.13, 0.03], radius: 0.095 },
  spleen: { center: [0.115, 1.15, -0.045], radius: 0.07 },
  pancreas: { center: [0.0, 1.085, -0.02], radius: 0.09 },
  kidneys: { center: [0, 1.06, -0.055], radius: 0.13 },
  intestines: { center: [0, 0.96, 0.025], radius: 0.14 },
  bladder: { center: [0, 0.835, 0.035], radius: 0.065 },
  skin: { center: [0, 1.2, 0], radius: 0.5 },
}
