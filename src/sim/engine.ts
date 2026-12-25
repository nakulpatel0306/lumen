import { alveolarO2, bloodPh, oxygenContent, saturation } from './gas'
import type { Dose, Flows, Inputs, Profile, Readout, State } from './types'

// A lumped, whole-body model of the acute responses to exercise, heat, cold,
// altitude, breath-holding, caffeine and alcohol. Every variable chases a
// target set by the current inputs, with a time constant taken from how fast
// the real response develops. It is calibrated against textbook ranges, not
// fitted to any single person: good for showing direction and rough size.

export const DEFAULT_PROFILE: Profile = {
  age: 28,
  sex: 'male',
  massKg: 75,
  restingHr: 62,
  vo2max: 44,
}

export const RESTING_INPUTS: Inputs = {
  intensity: 0,
  altitudeM: 0,
  surroundings: { kind: 'air', tempC: 22 },
  breathing: 'normal',
  acclimatized: false,
}

const STEP_S = 0.25
const CAFFEINE_ABSORB_PER_S = 4 / 3600
const CAFFEINE_ELIM_PER_S = Math.LN2 / (5 * 3600)
const ALCOHOL_ABSORB_PER_S = 4 / 3600
const BAC_ELIM_PER_S = 0.015 / 3600
const BOX_BREATHING_RR = 60 / 16
const BLADDER_VOID_ML = 450

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const pos = (x: number) => Math.max(0, x)

/** First-order lag that is exact for any step size. */
function approach(x: number, target: number, tau: number, dt: number) {
  return x + (target - x) * (1 - Math.exp(-dt / tau))
}

/** Tanaka, Monahan & Seals (2001), better than 220 minus age past 40. */
export function hrMax(p: Profile) {
  return 208 - 0.7 * p.age
}

function restingSv(p: Profile) {
  return (p.sex === 'male' ? 80 : 68) + (p.vo2max - 40) * 0.6
}

/** Fraction of VO2 reserve where blood lactate starts to climb. Fitter people sit higher. */
export function lactateThreshold(p: Profile) {
  return clamp(0.45 + (p.vo2max - 35) / 100, 0.4, 0.75)
}

function widmarkR(p: Profile) {
  return p.sex === 'male' ? 0.68 : 0.55
}

function bicarbonate(paco2: number, lactate: number, acclimatized: boolean) {
  // Weeks at altitude let the kidneys dump bicarbonate to offset the low CO2;
  // acutely the blood buffers only a little. Lactate eats bicarbonate ~1:1.
  const respiratory = acclimatized ? 0.48 * (40 - paco2) : 0.1 * (40 - paco2)
  return clamp(24 - respiratory - 0.9 * pos(lactate - 1), 6, 30)
}

function caffeineMgPerL(s: State, p: Profile) {
  return s.caffeineBody / (0.6 * p.massKg)
}

export function initialState(p: Profile, inputs: Inputs = RESTING_INPUTS): State {
  const s: State = {
    t: 0,
    hr: p.restingHr,
    sv: restingSv(p),
    sbp: 118,
    dbp: 76,
    vo2: 3.5,
    ve: 6.5,
    rr: 12,
    vt: 0.55,
    paco2: 40,
    pao2: 95,
    spo2: 97.5,
    coreTemp: 37,
    skinTemp: 33,
    lactate: 1,
    coldShock: 0,
    holdSeconds: 0,
    dehydration: 0,
    caffeineGut: 0,
    caffeineBody: 0,
    alcoholGut: 0,
    bac: 0,
    bladderMl: 120,
    spleenVolume: 1,
    prevSkinTemp: 33,
  }
  const settled = advance(s, inputs, p, 900)
  return { ...settled, t: 0, dehydration: 0, bladderMl: 120 }
}

export function applyDose(s: State, dose: Dose, p: Profile): State {
  switch (dose.kind) {
    case 'caffeine':
      return { ...s, caffeineGut: s.caffeineGut + dose.mg }
    case 'alcohol':
      return { ...s, alcoholGut: s.alcoholGut + dose.grams }
    case 'water':
      return { ...s, dehydration: Math.max(0, s.dehydration - (dose.ml / 1000 / p.massKg) * 100) }
  }
}

/** Advance the model by `seconds` of simulated time. */
export function advance(s: State, inputs: Inputs, p: Profile, seconds: number): State {
  let next = s
  let left = seconds
  while (left > 1e-9) {
    const dt = Math.min(STEP_S, left)
    next = step(next, inputs, p, dt)
    left -= dt
  }
  return next
}

function step(s: State, inputs: Inputs, p: Profile, dt: number): State {
  const n: State = { ...s, t: s.t + dt }
  const I = clamp(inputs.intensity, 0, 1)
  const env = inputs.surroundings
  const lt = lactateThreshold(p)
  const excess = pos((I - lt) / (1 - lt))

  // Skin chases the surroundings; water pulls heat ~25x faster than air.
  n.prevSkinTemp = s.skinTemp
  const alcoholFlush = 0.8 * Math.min(1, s.bac / 0.05)
  if (env.kind === 'water') {
    n.skinTemp = approach(s.skinTemp, env.tempC + (33 - env.tempC) * 0.15, 45, dt)
  } else {
    const slope = env.tempC > 25 ? 0.13 : 0.25
    const target = clamp(33 + (env.tempC - 25) * slope + alcoholFlush, 18, 41)
    n.skinTemp = approach(s.skinTemp, target, 150, dt)
  }

  // Cold shock is driven by the rate of skin cooling, not the temperature, so
  // it peaks in the first half-minute and fades even while you stay in.
  const coolingDrop = pos(s.skinTemp - n.skinTemp)
  n.coldShock = clamp(s.coldShock * Math.exp(-dt / 50) + 0.1 * coolingDrop, 0, 1)

  const heatDrive = 0.001 * pos(n.skinTemp - 37) / 3
  const coldDrive = -0.00005 * pos(30 - n.skinTemp)
  n.coreTemp = approach(s.coreTemp, 37 + 1.6 * I, 900, dt) + (heatDrive + coldDrive) * dt

  const holding = isHold(inputs)
  n.holdSeconds = holding ? s.holdSeconds + dt : 0

  const shiver = 3 * pos(28 - n.skinTemp) / 15 + 2 * n.coldShock
  const vo2Target = 3.5 + I * (p.vo2max - 3.5) + shiver
  n.vo2 = approach(s.vo2, vo2Target, vo2Target > s.vo2 ? 30 : 60, dt)

  const lactateTarget = 1 + 12 * Math.pow(excess, 2.2)
  n.lactate = approach(s.lactate, lactateTarget, lactateTarget > s.lactate ? 60 : 600, dt)

  // Ventilation: metabolic demand, plus the extra drive from lactate, hypoxia
  // and cold shock. Low SpO2 drives breathing harder once acclimatized.
  const vo2L = (n.vo2 * p.massKg) / 1000
  const metabolicVe = vo2L * 25 * (1 + 0.6 * Math.pow(excess, 1.5))
  const hypoxicGain = inputs.acclimatized ? 0.07 : 0.03
  const hypoxicFactor = Math.min(3.2, 1 + hypoxicGain * pos(96 - s.spo2))
  const veTarget = vo2L * 25 * (1 + Math.pow(excess, 1.5)) * hypoxicFactor + 35 * n.coldShock
  if (holding) {
    n.ve = 0
    n.rr = 0
    n.vt = 0
  } else {
    n.ve = approach(s.ve, inputs.breathing === 'hyper' ? veTarget * 3.5 : veTarget, 8, dt)
    if (inputs.breathing === 'box') {
      n.rr = BOX_BREATHING_RR
      n.vt = n.ve / n.rr
    } else {
      n.vt = clamp(0.45 + 0.025 * n.ve, 0.45, 3.2)
      n.rr = n.ve / n.vt
    }
  }

  // CO2 clears in proportion to ventilation, so PaCO2 tracks demand over supply.
  const paco2Target = holding ? 80 : clamp((40 * metabolicVe) / Math.max(n.ve, 0.5), 12, 80)
  const paco2Tau = holding ? 300 : paco2Target > s.paco2 ? 60 : 45
  n.paco2 = approach(s.paco2, paco2Target, paco2Tau, dt)

  // During a hold the lungs' O2 is consumed faster than CO2 accumulates, and
  // on empty lungs there is far less O2 to draw on.
  const debtRate = inputs.breathing === 'exhale-hold' ? 35 : 8
  const holdDebt = debtRate * (n.holdSeconds / 60) * (n.vo2 / 3.5)
  const aaGradient = 6 + 8 * I
  const pao2Target = Math.max(15, alveolarO2(inputs.altitudeM, n.paco2) - holdDebt - aaGradient)
  n.pao2 = approach(s.pao2, pao2Target, 5, dt)
  const ph = bloodPh(n.paco2, bicarbonate(n.paco2, n.lactate, inputs.acclimatized))
  n.spo2 = approach(s.spo2, saturation(n.pao2, ph, n.paco2, n.coreTemp), 6, dt)

  const rest = p.restingHr
  const peak = hrMax(p)
  let hrTarget =
    rest +
    (peak - rest) * I +
    25 * pos(n.coreTemp - 37.3) +
    7 * pos(n.skinTemp - 35) +
    45 * n.coldShock +
    0.9 * pos(96 - n.spo2) +
    120 * s.bac +
    4 * s.dehydration
  if (inputs.breathing === 'box') hrTarget -= 4
  // The dive reflex: a held breath slows the heart within ~20 seconds.
  if (holding) hrTarget *= 1 - 0.18 * Math.min(1, n.holdSeconds / 20)
  // Reflex responses like cold shock reach the heart faster than exercise does.
  const hrRiseTau = 12 * (1 - 0.6 * n.coldShock)
  n.hr = approach(s.hr, clamp(hrTarget, 35, peak), hrTarget > s.hr ? hrRiseTau : 40, dt)

  const heatSv = n.skinTemp > 36 ? 1 - 0.03 * (n.skinTemp - 36) : 1
  const svTarget = restingSv(p) * (1 + 0.3 * Math.min(1, I / 0.45)) * (1 - 0.025 * s.dehydration) * heatSv
  n.sv = approach(s.sv, svTarget, 20, dt)

  const caff = caffeineMgPerL(s, p)
  const coldSkin = pos(25 - n.skinTemp)
  const warmSkin = pos(n.skinTemp - 36)
  const ageBp = 0.4 * pos(p.age - 30)
  const baseSbp = (p.sex === 'male' ? 117 : 110) + ageBp
  const baseDbp = (p.sex === 'male' ? 76 : 71) + ageBp * 0.5
  const sbpTarget =
    baseSbp + 62 * I + 28 * n.coldShock + 1.6 * caff + 0.2 * pos(90 - n.spo2) - 3 * warmSkin + 0.5 * coldSkin - 40 * s.bac
  const dbpTarget = baseDbp - 5 * I + 14 * n.coldShock + 1.2 * caff - 2.5 * warmSkin + 0.4 * coldSkin - 20 * s.bac
  n.sbp = approach(s.sbp, sbpTarget, 15, dt)
  n.dbp = approach(s.dbp, dbpTarget, 15, dt)

  const sweatLPerH = sweatRate(n, I)
  n.dehydration = s.dehydration + ((sweatLPerH * dt) / 3600 / p.massKg) * 100

  const caffAbsorbed = s.caffeineGut * (1 - Math.exp(-CAFFEINE_ABSORB_PER_S * dt))
  n.caffeineGut = s.caffeineGut - caffAbsorbed
  n.caffeineBody = (s.caffeineBody + caffAbsorbed) * Math.exp(-CAFFEINE_ELIM_PER_S * dt)

  // Widmark: grams absorbed spread through body water; the liver clears a
  // fixed amount per hour no matter how much is waiting.
  const alcAbsorbed = s.alcoholGut * (1 - Math.exp(-ALCOHOL_ABSORB_PER_S * dt))
  n.alcoholGut = s.alcoholGut - alcAbsorbed
  n.bac = Math.max(0, s.bac + alcAbsorbed / (widmarkR(p) * p.massKg * 10) - BAC_ELIM_PER_S * dt)

  const urine = urineRate(n, s, I, caff)
  n.bladderMl = s.bladderMl + (urine * dt) / 60
  if (n.bladderMl > BLADDER_VOID_ML) n.bladderMl = 40

  const spleenTarget =
    1 - 0.25 * Math.min(1, n.holdSeconds / 30) - 0.2 * I - 0.1 * n.coldShock - 0.15 * Math.min(1, pos(90 - n.spo2) / 20)
  n.spleenVolume = approach(s.spleenVolume, spleenTarget, spleenTarget < s.spleenVolume ? 30 : 120, dt)

  return n
}

function isHold(inputs: Inputs) {
  return inputs.breathing === 'hold' || inputs.breathing === 'exhale-hold'
}

function sweatRate(s: State, intensity: number) {
  return 1.4 * pos(s.coreTemp - 37.2) + 0.12 * pos(s.skinTemp - 35) + 0.3 * intensity
}

function renalShare(intensity: number) {
  return 1 - 0.7 * Math.pow(intensity, 1.3)
}

function heatShare(skinTemp: number) {
  return skinTemp > 36 ? 1 - 0.05 * (skinTemp - 36) : 1
}

function urineRate(n: State, prev: State, intensity: number, caffeineMgPerL: number) {
  const renal = renalShare(intensity) * heatShare(n.skinTemp)
  const hydration = Math.max(0.25, 1 - 0.3 * n.dehydration)
  // Alcohol suppresses ADH while blood levels are rising.
  const rising = n.bac > prev.bac ? 2.5 * Math.min(1, n.bac / 0.05) : 0.4 * Math.min(1, n.bac / 0.05)
  const caffeine = 0.15 * (caffeineMgPerL / (caffeineMgPerL + 4))
  return 1.0 * renal * hydration * (1 + rising + caffeine)
}

export function flows(s: State, inputs: Inputs): Flows {
  const I = clamp(inputs.intensity, 0, 1)
  const co = (s.hr * s.sv) / 1000
  const brain = 0.75 * clamp(1 + 0.025 * (s.paco2 - 40), 0.6, 1.5) * (1 + 0.012 * pos(90 - s.spo2))
  const heart = (0.25 * (s.hr * s.sbp)) / (62 * 118)
  const shared = renalShare(I) * heatShare(s.skinTemp)
  const kidneys = 1.15 * shared * (1 - 0.04 * s.dehydration)
  const splanchnic = 1.45 * shared
  const coldSkin = s.skinTemp < 30 ? Math.max(0.15, 1 - (30 - s.skinTemp) / 15) : 1
  const skin =
    0.35 * coldSkin + 1.6 * pos(s.coreTemp - 37.1) + 0.3 * pos(s.skinTemp - 34) + 0.6 * Math.min(1, s.bac / 0.05)
  const other = 0.45
  const muscle = Math.max(0.5, co - (brain + heart + kidneys + splanchnic + skin + other))
  return { brain, heart, kidneys, splanchnic, skin, muscle, other }
}

export function readout(s: State, inputs: Inputs, p: Profile): Readout {
  const I = clamp(inputs.intensity, 0, 1)
  const co = (s.hr * s.sv) / 1000
  const ph = bloodPh(s.paco2, bicarbonate(s.paco2, s.lactate, inputs.acclimatized))
  const hb = (p.sex === 'male' ? 15 : 13.5) * (1 + 0.12 * (1 - s.spleenVolume))
  const cao2 = oxygenContent(hb, s.spo2, s.pao2)
  const f = flows(s, inputs)
  const renal = f.kidneys / 1.15
  const vo2L = (s.vo2 * p.massKg) / 1000
  const kcalPerMin = vo2L * 5
  const fatFraction = I < 0.4 ? 0.66 - 0.15 * I : clamp(0.6 - 1.2 * (I - 0.4), 0, 0.6)
  const peak = hrMax(p)
  const pct = s.hr / peak
  const zone = pct < 0.6 ? 1 : pct < 0.7 ? 2 : pct < 0.8 ? 3 : pct < 0.9 ? 4 : 5
  const caff = caffeineMgPerL(s, p)

  return {
    hr: s.hr,
    sv: s.sv,
    co,
    sbp: s.sbp,
    dbp: s.dbp,
    map: s.dbp + (s.sbp - s.dbp) / 3,
    rr: s.rr,
    vt: s.vt,
    ve: s.ve,
    spo2: s.spo2,
    pao2: s.pao2,
    paco2: s.paco2,
    ph,
    coreTemp: s.coreTemp,
    skinTemp: s.skinTemp,
    vo2: s.vo2,
    vo2Percent: (s.vo2 / p.vo2max) * 100,
    lactate: s.lactate,
    kcalPerMin,
    fatFraction,
    flows: f,
    gfr: 125 * Math.pow(Math.max(renal, 0.05), 0.4),
    urineMlPerMin: urineRate(s, s, I, caff),
    bladderMl: s.bladderMl,
    caffeineMgPerL: caff,
    bac: s.bac,
    alcoholClearedGPerH: s.bac > 0 ? BAC_ELIM_PER_S * 3600 * widmarkR(p) * p.massKg * 10 : 0,
    dehydration: s.dehydration,
    sweatLPerH: sweatRate(s, I),
    cao2,
    do2: co * cao2 * 10,
    brainO2: f.brain * cao2 * 10,
    spleenVolume: s.spleenVolume,
    coldShock: s.coldShock,
    holdSeconds: s.holdSeconds,
    breathUrge: clamp((s.paco2 - 42) / 14, 0, 1),
    hrMax: peak,
    zone,
  }
}
