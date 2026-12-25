// Haematoxylin and eosin: the two stains on almost every histology slide.
// Eosin turns cytoplasm and muscle pink; haematoxylin turns nuclei violet.
// The interface borrows both, so arteries read eosin and veins haematoxylin.

export const INK = '#2E2257'
export const HAEMATOXYLIN = '#4B3A8C'
export const EOSIN = '#D9467A'
export const EOSIN_PALE = '#F4BFD2'
export const SLIDE = '#EEF0F6'

export const TISSUE = {
  brain: '#E7A9BF',
  heart: '#B8304F',
  atria: '#C9466A',
  lungs: '#F1B3C4',
  airway: '#EFD7DF',
  liver: '#8C3556',
  stomach: '#E08AA3',
  smallIntestine: '#EFA0B4',
  largeIntestine: '#D47D98',
  kidneys: '#A23A5F',
  spleen: '#73305F',
  pancreas: '#E7B88E',
  bladder: '#EEC1CE',
  artery: '#C72E55',
  vein: '#7262BE',
} as const
