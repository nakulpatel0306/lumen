// The bay is dark so the hologram and the tissue carry the light. Tissue keeps
// close-to-real colours; everything that is "instrument" glows in holo cyan,
// and anything driven by the pulse glows arterial red.

export const HOLO = '#7fe0ff'
export const ARTERIAL = '#ff3d63'
export const VENOUS = '#5b7cff'
export const VOID = '#03060c'

export const TISSUE = {
  brain: '#d9a3ac',
  heart: '#a6263d',
  lungs: '#e7a1ab',
  airway: '#e9cfc8',
  liver: '#74202f',
  gallbladder: '#5d7f3c',
  stomach: '#d98a8f',
  spleen: '#5e1f3b',
  pancreas: '#e3b07e',
  smallIntestine: '#e8a29d',
  colon: '#cf8b7b',
  kidneys: '#8e2b37',
  ureters: '#e7d6a1',
  bladder: '#e6b6aa',
  reproductive: '#c4747f',
} as const
