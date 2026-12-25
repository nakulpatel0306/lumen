// The Human Reference Atlas models the vessels of the trunk (the aorta and its
// arch branches, the venae cavae, the iliac, renal, mesenteric and hepatic
// vessels) but none in the limbs, neck or head. These paths carry the
// circulation on from where the atlas stops. They were traced against
// cross-sections of the atlas skin and leg bones, in the atlas frame: metres,
// +x the person's left, +y up, +z forward, before the body is lifted onto the
// floor. Points run in the direction blood flows, so arteries start near the
// heart and veins end at the vessel they drain into.

export type Blood = 'arterial' | 'venous'

/** Which part of the cardiac output a vessel's flow follows. */
export type Region = 'muscle' | 'brain' | 'skin'

type P = [number, number, number]

interface Def {
  id: string
  name: string
  blood: Blood
  region: Region
  /** Radius at the first and last point, metres. */
  r: [number, number]
  pts: P[]
  /** Artery this one branches from, for timing the pulse wave. */
  from?: string
  /** Defined on the left and mirrored, unless it's midline or one-sided. */
  side?: 'both' | 'mid' | 'left' | 'right'
}

const DEFS: Def[] = [
  // ------------------------------------------------------------ arm arteries
  { id: 'subclavian-a', name: 'Subclavian artery', blood: 'arterial', region: 'muscle', r: [0.0045, 0.0042], pts: [[0.026, 0.614, 0.008], [0.045, 0.627, 0.012], [0.075, 0.626, 0.01], [0.11, 0.605, 0]] },
  { id: 'axillary-a', name: 'Axillary artery', blood: 'arterial', region: 'muscle', r: [0.0042, 0.0038], from: 'subclavian-a', pts: [[0.11, 0.605, 0], [0.145, 0.58, -0.008], [0.175, 0.545, -0.012], [0.2, 0.5, -0.014]] },
  { id: 'brachial-a', name: 'Brachial artery', blood: 'arterial', region: 'muscle', r: [0.0036, 0.003], from: 'axillary-a', pts: [[0.2, 0.5, -0.014], [0.23, 0.44, -0.014], [0.26, 0.38, -0.012], [0.285, 0.32, -0.008], [0.298, 0.29, -0.004]] },
  { id: 'radial-a', name: 'Radial artery', blood: 'arterial', region: 'muscle', r: [0.0024, 0.002], from: 'brachial-a', pts: [[0.298, 0.29, -0.004], [0.322, 0.245, -0.004], [0.349, 0.199, -0.006], [0.388, 0.117, 0.005], [0.428, 0.032, 0.022]] },
  { id: 'ulnar-a', name: 'Ulnar artery', blood: 'arterial', region: 'muscle', r: [0.0025, 0.002], from: 'brachial-a', pts: [[0.298, 0.29, -0.004], [0.31, 0.24, -0.006], [0.333, 0.191, -0.008], [0.372, 0.109, 0.003], [0.412, 0.024, 0.02]] },
  { id: 'palmar-arch', name: 'Superficial palmar arch', blood: 'arterial', region: 'muscle', r: [0.0017, 0.0015], from: 'ulnar-a', pts: [[0.412, 0.024, 0.02], [0.44, 0.008, 0.03], [0.461, 0.006, 0.033], [0.468, 0.019, 0.034], [0.45, 0.03, 0.03], [0.428, 0.032, 0.022]] },
  { id: 'digital-a1', name: 'Digital artery', blood: 'arterial', region: 'muscle', r: [0.0011, 0.0008], from: 'palmar-arch', pts: [[0.461, 0.006, 0.033], [0.478, 0.0, 0.037], [0.494, -0.004, 0.04]] },
  { id: 'digital-a2', name: 'Digital artery', blood: 'arterial', region: 'muscle', r: [0.0011, 0.0008], from: 'palmar-arch', pts: [[0.466, 0.013, 0.034], [0.482, 0.012, 0.038], [0.498, 0.01, 0.042]] },
  { id: 'digital-a3', name: 'Digital artery', blood: 'arterial', region: 'muscle', r: [0.0011, 0.0008], from: 'palmar-arch', pts: [[0.468, 0.019, 0.034], [0.482, 0.023, 0.038], [0.496, 0.025, 0.042]] },

  // ------------------------------------------------------------ arm veins
  { id: 'brachial-v', name: 'Brachial vein', blood: 'venous', region: 'muscle', r: [0.003, 0.0036], pts: [[0.299, 0.284, 0.004], [0.287, 0.314, 0], [0.262, 0.373, -0.004], [0.233, 0.432, -0.006], [0.203, 0.49, -0.006]] },
  { id: 'axillary-v', name: 'Axillary vein', blood: 'venous', region: 'muscle', r: [0.005, 0.0055], pts: [[0.203, 0.49, -0.006], [0.178, 0.536, -0.004], [0.147, 0.571, 0.002], [0.112, 0.596, 0.01]] },
  { id: 'subclavian-v', name: 'Subclavian vein', blood: 'venous', region: 'muscle', r: [0.0055, 0.006], pts: [[0.112, 0.596, 0.01], [0.08, 0.612, 0.02], [0.049, 0.608, 0.023]] },
  { id: 'cephalic-v', name: 'Cephalic vein', blood: 'venous', region: 'skin', r: [0.0018, 0.0024], pts: [[0.432, 0.044, 0.016], [0.402, 0.124, -0.001], [0.363, 0.206, -0.01], [0.325, 0.298, -0.01], [0.272, 0.425, 0.002], [0.225, 0.51, 0.01], [0.17, 0.582, 0.03], [0.13, 0.597, 0.018]] },
  { id: 'basilic-v', name: 'Basilic vein', blood: 'venous', region: 'skin', r: [0.0018, 0.0026], pts: [[0.405, 0.02, 0.018], [0.36, 0.104, 0.006], [0.321, 0.186, -0.002], [0.28, 0.272, -0.004], [0.252, 0.35, -0.008], [0.233, 0.432, -0.006]] },
  { id: 'median-cubital-v', name: 'Median cubital vein', blood: 'venous', region: 'skin', r: [0.0018, 0.002], pts: [[0.345, 0.245, -0.002], [0.31, 0.27, 0.008], [0.278, 0.29, 0]] },

  // ------------------------------------------------------------ neck and head arteries
  { id: 'carotid-a', name: 'Common carotid artery', blood: 'arterial', region: 'brain', r: [0.0036, 0.0034], side: 'left', pts: [[0.031, 0.683, 0.029], [0.033, 0.705, 0.031], [0.036, 0.73, 0.034]] },
  // The right carotid leaves the brachiocephalic trunk lower down than the left leaves the arch.
  { id: 'carotid-a', name: 'Common carotid artery', blood: 'arterial', region: 'brain', r: [0.0036, 0.0034], side: 'right', pts: [[-0.026, 0.607, 0.025], [-0.029, 0.645, 0.028], [-0.031, 0.683, 0.029], [-0.033, 0.705, 0.031], [-0.036, 0.73, 0.034]] },
  { id: 'internal-carotid-a', name: 'Internal carotid artery', blood: 'arterial', region: 'brain', r: [0.0027, 0.0023], from: 'carotid-a', pts: [[0.036, 0.73, 0.034], [0.04, 0.75, 0.028], [0.035, 0.765, 0.018], [0.024, 0.775, 0.012]] },
  { id: 'middle-cerebral-a', name: 'Middle cerebral artery', blood: 'arterial', region: 'brain', r: [0.0017, 0.0011], from: 'internal-carotid-a', pts: [[0.024, 0.775, 0.012], [0.05, 0.785, 0.012], [0.071, 0.805, 0.006], [0.073, 0.835, 0], [0.067, 0.865, -0.01]] },
  { id: 'anterior-cerebral-a', name: 'Anterior cerebral artery', blood: 'arterial', region: 'brain', r: [0.0014, 0.0009], from: 'internal-carotid-a', pts: [[0.024, 0.775, 0.012], [0.007, 0.785, 0.04], [0.005, 0.81, 0.075], [0.005, 0.86, 0.072], [0.005, 0.898, 0.02], [0.005, 0.895, -0.03]] },
  { id: 'vertebral-a', name: 'Vertebral artery', blood: 'arterial', region: 'brain', r: [0.0019, 0.0017], from: 'subclavian-a', pts: [[0.04, 0.625, 0.01], [0.03, 0.66, -0.012], [0.026, 0.71, -0.02], [0.024, 0.75, -0.022], [0.004, 0.772, -0.01]] },
  { id: 'posterior-cerebral-a', name: 'Posterior cerebral artery', blood: 'arterial', region: 'brain', r: [0.0013, 0.0009], from: 'vertebral-a', pts: [[0.004, 0.772, -0.01], [0.035, 0.782, -0.035], [0.055, 0.8, -0.065], [0.05, 0.83, -0.083]] },
  { id: 'external-carotid-a', name: 'External carotid artery', blood: 'arterial', region: 'skin', r: [0.0022, 0.0019], from: 'carotid-a', pts: [[0.036, 0.73, 0.034], [0.044, 0.748, 0.045], [0.05, 0.765, 0.045]] },
  { id: 'facial-a', name: 'Facial artery', blood: 'arterial', region: 'skin', r: [0.0013, 0.001], from: 'external-carotid-a', pts: [[0.05, 0.765, 0.045], [0.048, 0.772, 0.07], [0.04, 0.79, 0.088], [0.028, 0.815, 0.094]] },
  { id: 'temporal-a', name: 'Superficial temporal artery', blood: 'arterial', region: 'skin', r: [0.0014, 0.001], from: 'external-carotid-a', pts: [[0.05, 0.765, 0.045], [0.065, 0.775, 0.022], [0.079, 0.8, 0.015], [0.077, 0.83, 0.008], [0.067, 0.865, -0.002]] },

  // ------------------------------------------------------------ neck and head veins
  { id: 'sagittal-sinus', name: 'Superior sagittal sinus', blood: 'venous', region: 'brain', r: [0.002, 0.0032], side: 'mid', pts: [[0, 0.88, 0.072], [0, 0.906, 0.02], [0, 0.9, -0.04], [0, 0.862, -0.086], [0, 0.832, -0.09]] },
  { id: 'transverse-sinus', name: 'Transverse and sigmoid sinus', blood: 'venous', region: 'brain', r: [0.003, 0.0034], pts: [[0, 0.832, -0.09], [0.04, 0.817, -0.086], [0.062, 0.8, -0.062], [0.056, 0.786, -0.036], [0.047, 0.776, -0.02]] },
  { id: 'jugular-v', name: 'Internal jugular vein', blood: 'venous', region: 'brain', r: [0.0042, 0.0062], pts: [[0.047, 0.776, -0.02], [0.05, 0.755, 0.005], [0.048, 0.73, 0.025], [0.047, 0.69, 0.031], [0.047, 0.65, 0.03], [0.049, 0.608, 0.023]] },
  { id: 'external-jugular-v', name: 'External jugular vein', blood: 'venous', region: 'skin', r: [0.0018, 0.0026], pts: [[0.066, 0.795, 0.02], [0.058, 0.76, 0.036], [0.052, 0.7, 0.04], [0.058, 0.645, 0.032], [0.08, 0.612, 0.02]] },

  // ------------------------------------------------------------ pelvis and leg arteries
  { id: 'common-iliac-a', name: 'Common iliac artery', blood: 'arterial', region: 'muscle', r: [0.0056, 0.005], side: 'left', pts: [[0.012, 0.187, 0.023], [0.03, 0.155, 0.02], [0.045, 0.125, 0.02]] },
  // The aorta divides just left of the midline, so the right iliac crosses further.
  { id: 'common-iliac-a', name: 'Common iliac artery', blood: 'arterial', region: 'muscle', r: [0.0056, 0.005], side: 'right', pts: [[0.012, 0.187, 0.023], [-0.012, 0.155, 0.021], [-0.045, 0.125, 0.02]] },
  { id: 'internal-iliac-a', name: 'Internal iliac artery', blood: 'arterial', region: 'muscle', r: [0.0034, 0.0026], from: 'common-iliac-a', pts: [[0.045, 0.125, 0.02], [0.05, 0.1, -0.01], [0.048, 0.07, -0.04]] },
  { id: 'external-iliac-a', name: 'External iliac artery', blood: 'arterial', region: 'muscle', r: [0.0046, 0.0043], from: 'common-iliac-a', pts: [[0.045, 0.125, 0.02], [0.055, 0.095, 0.025], [0.066, 0.064, 0.036], [0.08, 0.035, 0.045]] },
  { id: 'femoral-a', name: 'Femoral artery', blood: 'arterial', region: 'muscle', r: [0.0042, 0.0036], from: 'external-iliac-a', pts: [[0.08, 0.035, 0.045], [0.1, 0, 0.05], [0.112, -0.08, 0.045], [0.12, -0.18, 0.035], [0.125, -0.27, 0.02], [0.126, -0.34, 0], [0.135, -0.39, -0.04]] },
  { id: 'deep-femoral-a', name: 'Deep femoral artery', blood: 'arterial', region: 'muscle', r: [0.0032, 0.002], from: 'femoral-a', pts: [[0.106, -0.04, 0.047], [0.13, -0.1, 0.005], [0.15, -0.2, -0.02], [0.155, -0.3, -0.032]] },
  { id: 'popliteal-a', name: 'Popliteal artery', blood: 'arterial', region: 'muscle', r: [0.0035, 0.003], from: 'femoral-a', pts: [[0.135, -0.39, -0.04], [0.142, -0.43, -0.07], [0.15, -0.47, -0.075], [0.158, -0.5, -0.07]] },
  { id: 'anterior-tibial-a', name: 'Anterior tibial artery', blood: 'arterial', region: 'muscle', r: [0.0023, 0.0018], from: 'popliteal-a', pts: [[0.158, -0.5, -0.07], [0.168, -0.52, -0.045], [0.18, -0.58, -0.035], [0.19, -0.68, -0.045], [0.198, -0.77, -0.055], [0.203, -0.83, -0.045]] },
  { id: 'dorsalis-pedis-a', name: 'Dorsalis pedis artery', blood: 'arterial', region: 'muscle', r: [0.0017, 0.0012], from: 'anterior-tibial-a', pts: [[0.203, -0.83, -0.045], [0.205, -0.855, -0.01], [0.207, -0.873, 0.04], [0.208, -0.884, 0.068]] },
  { id: 'posterior-tibial-a', name: 'Posterior tibial artery', blood: 'arterial', region: 'muscle', r: [0.0023, 0.0017], from: 'popliteal-a', pts: [[0.158, -0.5, -0.07], [0.165, -0.56, -0.095], [0.172, -0.68, -0.11], [0.178, -0.78, -0.115], [0.172, -0.84, -0.105], [0.178, -0.885, -0.07]] },
  { id: 'plantar-a', name: 'Plantar artery', blood: 'arterial', region: 'muscle', r: [0.0015, 0.0011], from: 'posterior-tibial-a', pts: [[0.178, -0.885, -0.07], [0.19, -0.898, -0.02], [0.2, -0.9, 0.04]] },

  // ------------------------------------------------------------ leg veins
  { id: 'posterior-tibial-v', name: 'Posterior tibial vein', blood: 'venous', region: 'muscle', r: [0.0018, 0.0024], pts: [[0.183, -0.88, -0.075], [0.178, -0.84, -0.112], [0.184, -0.78, -0.122], [0.179, -0.68, -0.117], [0.171, -0.56, -0.102], [0.164, -0.5, -0.08]] },
  { id: 'anterior-tibial-v', name: 'Anterior tibial vein', blood: 'venous', region: 'muscle', r: [0.0017, 0.0023], pts: [[0.209, -0.83, -0.05], [0.204, -0.77, -0.061], [0.196, -0.68, -0.051], [0.186, -0.58, -0.041], [0.174, -0.52, -0.052], [0.164, -0.5, -0.08]] },
  { id: 'popliteal-v', name: 'Popliteal vein', blood: 'venous', region: 'muscle', r: [0.004, 0.0044], pts: [[0.164, -0.5, -0.08], [0.156, -0.47, -0.085], [0.148, -0.43, -0.08], [0.142, -0.39, -0.05]] },
  { id: 'femoral-v', name: 'Femoral vein', blood: 'venous', region: 'muscle', r: [0.0045, 0.0055], pts: [[0.142, -0.39, -0.05], [0.13, -0.34, -0.01], [0.115, -0.27, 0.015], [0.108, -0.18, 0.028], [0.1, -0.08, 0.038], [0.088, 0, 0.044], [0.07, 0.035, 0.042], [0.059, 0.059, 0.038]] },
  { id: 'great-saphenous-v', name: 'Great saphenous vein', blood: 'venous', region: 'skin', r: [0.0016, 0.0026], pts: [[0.19, -0.87, 0.03], [0.16, -0.835, -0.04], [0.152, -0.76, -0.07], [0.12, -0.66, -0.085], [0.098, -0.56, -0.075], [0.084, -0.45, -0.05], [0.07, -0.34, 0], [0.058, -0.22, 0.025], [0.062, -0.1, 0.05], [0.088, -0.005, 0.046]] },
]

export interface VesselPath {
  /** Unique per side, e.g. radial-a-L. */
  key: string
  name: string
  blood: Blood
  region: Region
  r: [number, number]
  pts: P[]
  /** Key of the artery it branches from. */
  from?: string
}

function sideOf(d: Def, side: 'L' | 'R'): VesselPath {
  const flip = side === 'R' && d.side !== 'right'
  return {
    key: `${d.id}-${side}`,
    name: `${side === 'L' ? 'Left' : 'Right'} ${d.name.charAt(0).toLowerCase()}${d.name.slice(1)}`,
    blood: d.blood,
    region: d.region,
    r: d.r,
    pts: flip ? d.pts.map(([x, y, z]) => [-x, y, z] as P) : d.pts,
    from: d.from && `${d.from}-${side}`,
  }
}

export const VESSEL_PATHS: VesselPath[] = DEFS.flatMap((d) => {
  if (d.side === 'mid') return [{ key: d.id, name: d.name, blood: d.blood, region: d.region, r: d.r, pts: d.pts }]
  if (d.side === 'left') return [sideOf(d, 'L')]
  if (d.side === 'right') return [sideOf(d, 'R')]
  return [sideOf(d, 'L'), sideOf(d, 'R')]
})
