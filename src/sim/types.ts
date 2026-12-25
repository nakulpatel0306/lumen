import type { Illness } from './conditions'

export type Sex = 'male' | 'female'

export interface Profile {
  age: number
  sex: Sex
  massKg: number
  restingHr: number
  /** mL O2 per kg per minute */
  vo2max: number
}

export type Surroundings =
  | { kind: 'air'; tempC: number }
  | { kind: 'water'; tempC: number }
  | { kind: 'sauna'; tempC: number }

/** 'hyper' is deliberate overbreathing; 'exhale-hold' is a hold on empty lungs. */
export type Breathing = 'normal' | 'box' | 'hyper' | 'hold' | 'exhale-hold'

/** What the person is doing right now. Protocols change these over time. */
export interface Inputs {
  /** Fraction of VO2 reserve, 0 at rest to 1 at maximal effort. */
  intensity: number
  altitudeM: number
  surroundings: Surroundings
  breathing: Breathing
  /** Weeks at altitude shift blood chemistry; we only model the two ends. */
  acclimatized: boolean
  /** Active conditions and how severe each one is, 0 to 1. */
  illness: Illness
}

/** Illnesses and injuries layered on top of what the body is doing. */
export type { Illness } from './conditions'

export type Dose =
  | { kind: 'caffeine'; mg: number }
  | { kind: 'alcohol'; grams: number }
  | { kind: 'water'; ml: number }

export interface State {
  /** Simulated seconds since the session started. */
  t: number

  hr: number
  sv: number
  sbp: number
  dbp: number
  vo2: number
  ve: number
  rr: number
  vt: number
  paco2: number
  pao2: number
  spo2: number
  coreTemp: number
  skinTemp: number
  lactate: number

  /** Cold-shock drive, 0..1, from how fast the skin is cooling. */
  coldShock: number
  /** Seconds spent in the current breath hold. */
  holdSeconds: number
  /** Body water lost, as a percentage of body mass. */
  dehydration: number

  caffeineGut: number
  caffeineBody: number
  alcoholGut: number
  bac: number

  bladderMl: number
  /** 1 = resting size; the spleen squeezes red cells out under stress. */
  spleenVolume: number

  /** Skin temperature a moment ago, used for the cooling rate. */
  prevSkinTemp: number
}

export interface Flows {
  brain: number
  heart: number
  kidneys: number
  splanchnic: number
  skin: number
  muscle: number
  other: number
}

/** Everything derived from State that the UI wants, computed in one place. */
export interface Readout {
  hr: number
  sv: number
  co: number
  sbp: number
  dbp: number
  map: number
  rr: number
  vt: number
  ve: number
  spo2: number
  pao2: number
  paco2: number
  ph: number
  coreTemp: number
  skinTemp: number
  vo2: number
  vo2Percent: number
  lactate: number
  kcalPerMin: number
  fatFraction: number
  flows: Flows
  gfr: number
  urineMlPerMin: number
  bladderMl: number
  caffeineMgPerL: number
  bac: number
  alcoholClearedGPerH: number
  dehydration: number
  sweatLPerH: number
  cao2: number
  do2: number
  brainO2: number
  spleenVolume: number
  coldShock: number
  holdSeconds: number
  /** 0..1, how loudly rising CO2 is telling you to breathe. */
  breathUrge: number
  hrMax: number
  zone: number
  /** Haemoglobin, g/dL, after any blood loss or anaemia. */
  hb: number
  /** Heart rate over systolic pressure: over 0.9 means the circulation is failing. */
  shockIndex: number
  /** Monitor warnings, worst first. */
  alerts: Alert[]
}

export interface Alert {
  level: 'warn' | 'critical'
  label: string
  detail: string
}
