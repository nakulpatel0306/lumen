import { describe, expect, test } from 'bun:test'
import { advance, applyDose, DEFAULT_PROFILE, hrMax, initialState, readout, RESTING_INPUTS } from './engine'
import { barometricPressure, saturation } from './gas'
import type { ConditionId } from './conditions'
import type { Inputs } from './types'

const p = DEFAULT_PROFILE
const rest = RESTING_INPUTS
const at = (inputs: Partial<Inputs>): Inputs => ({ ...rest, ...inputs })

function run(inputs: Inputs, seconds: number, start = initialState(p)) {
  const s = advance(start, inputs, p, seconds)
  return { s, r: readout(s, inputs, p) }
}

describe('gas exchange', () => {
  test('barometric pressure matches sea level and Everest measurements', () => {
    expect(barometricPressure(0)).toBeCloseTo(760, -1)
    // West measured 253 mmHg on the summit in 1981.
    expect(barometricPressure(8849)).toBeGreaterThan(248)
    expect(barometricPressure(8849)).toBeLessThan(258)
  })

  test('saturation curve: normal arterial blood is ~97%, P50 is ~27 mmHg', () => {
    expect(saturation(95)).toBeGreaterThan(96.5)
    expect(saturation(27)).toBeGreaterThan(45)
    expect(saturation(27)).toBeLessThan(55)
  })
})

describe('resting steady state', () => {
  const r = readout(initialState(p), rest, p)
  test('vitals sit in textbook adult ranges', () => {
    expect(r.hr).toBeCloseTo(p.restingHr, 0)
    expect(r.co).toBeGreaterThan(4.5)
    expect(r.co).toBeLessThan(6)
    expect(r.sbp).toBeGreaterThan(110)
    expect(r.sbp).toBeLessThan(125)
    expect(r.rr).toBeGreaterThan(10)
    expect(r.rr).toBeLessThan(16)
    expect(r.spo2).toBeGreaterThan(96)
    expect(r.paco2).toBeCloseTo(40, 0)
    expect(r.ph).toBeCloseTo(7.4, 1)
    expect(r.coreTemp).toBeCloseTo(37, 1)
  })

  test('blood flow split matches the resting textbook distribution', () => {
    const total = Object.values(r.flows).reduce((a, b) => a + b, 0)
    expect(r.flows.brain / total).toBeGreaterThan(0.11)
    expect(r.flows.brain / total).toBeLessThan(0.18)
    expect(r.flows.kidneys / total).toBeGreaterThan(0.17)
    expect(r.flows.muscle / total).toBeLessThan(0.25)
  })
})

describe('exercise', () => {
  test('maximal effort reaches HRmax, high lactate and muscle-dominated flow', () => {
    const { r } = run(at({ intensity: 1 }), 240)
    expect(r.hr).toBeGreaterThan(hrMax(p) - 6)
    expect(r.lactate).toBeGreaterThan(8)
    const total = Object.values(r.flows).reduce((a, b) => a + b, 0)
    expect(r.flows.muscle / total).toBeGreaterThan(0.7)
    expect(r.flows.kidneys).toBeLessThan(0.5)
    expect(r.co).toBeGreaterThan(16)
    expect(r.ve).toBeGreaterThan(110)
  })

  test('zone 2 keeps lactate under 2 mmol/L', () => {
    const { r } = run(at({ intensity: 0.5 }), 1800)
    expect(r.lactate).toBeLessThan(2)
    expect(r.fatFraction).toBeGreaterThan(0.3)
  })

  test('heart rate drifts up over a long steady effort as the core warms', () => {
    const early = run(at({ intensity: 0.5 }), 300)
    const late = run(at({ intensity: 0.5 }), 3000)
    expect(late.r.hr - early.r.hr).toBeGreaterThan(5)
    expect(late.r.coreTemp).toBeGreaterThan(37.5)
  })
})

describe('cold water immersion', () => {
  test('cold shock spikes HR and breathing in the first minute, then fades', () => {
    const water = at({ surroundings: { kind: 'water', tempC: 10 } })
    const first = run(water, 25)
    const later = run(water, 240)
    expect(first.r.hr).toBeGreaterThan(p.restingHr + 20)
    expect(first.r.ve).toBeGreaterThan(2.5 * readout(initialState(p), rest, p).ve)
    expect(first.r.paco2).toBeLessThan(36)
    expect(later.r.coldShock).toBeLessThan(first.r.coldShock / 2)
    expect(later.r.skinTemp).toBeLessThan(17)
    // Core barely moves in a few minutes: that is the afterdrop myth.
    expect(later.r.coreTemp).toBeGreaterThan(36.6)
  })
})

describe('sauna', () => {
  test('20 minutes at 80 °C raises HR like moderate exercise and drops diastolic pressure', () => {
    const { r } = run(at({ surroundings: { kind: 'sauna', tempC: 80 } }), 1200)
    expect(r.hr).toBeGreaterThan(90)
    expect(r.hr).toBeLessThan(140)
    expect(r.coreTemp).toBeGreaterThan(37.4)
    expect(r.dbp).toBeLessThan(70)
    expect(r.flows.skin).toBeGreaterThan(1.5)
    expect(r.dehydration).toBeGreaterThan(0.2)
  })
})

describe('altitude', () => {
  test('acclimatized climber on the summit lands near Grocott 2009 blood gases', () => {
    const { r } = run(at({ altitudeM: 8849, acclimatized: true }), 600)
    // Grocott et al. measured PaO2 24.6 mmHg, PaCO2 13.3 mmHg at 8400 m.
    expect(r.pao2).toBeGreaterThan(18)
    expect(r.pao2).toBeLessThan(32)
    expect(r.paco2).toBeLessThan(18)
    expect(r.spo2).toBeGreaterThan(40)
    expect(r.spo2).toBeLessThan(70)
    expect(r.hr).toBeGreaterThan(p.restingHr + 15)
  })

  test('base camp: saturation in the 80s', () => {
    const { r } = run(at({ altitudeM: 5364, acclimatized: true }), 600)
    expect(r.spo2).toBeGreaterThan(78)
    expect(r.spo2).toBeLessThan(92)
  })
})

describe('breath hold', () => {
  test('dive reflex slows the heart and CO2 climbs', () => {
    const { r } = run(at({ breathing: 'hold' }), 75)
    expect(r.hr).toBeLessThan(p.restingHr * 0.92)
    expect(r.paco2).toBeGreaterThan(46)
    expect(r.spleenVolume).toBeLessThan(0.85)
  })
})

describe('caffeine and alcohol', () => {
  test('caffeine peaks inside an hour and half of it is still there five hours later', () => {
    const dosed = applyDose(initialState(p), { kind: 'caffeine', mg: 150 }, p)
    const peak = run(rest, 3600, dosed).r.caffeineMgPerL
    const later = run(rest, 3600 * 6, dosed).r.caffeineMgPerL
    expect(peak).toBeGreaterThan(2)
    expect(later / peak).toBeGreaterThan(0.35)
    expect(later / peak).toBeLessThan(0.65)
  })

  test('two standard drinks reach about 0.05 g/dL and clear at ~0.015 per hour', () => {
    const dosed = applyDose(initialState(p), { kind: 'alcohol', grams: 28 }, p)
    const peak = run(rest, 3600, dosed)
    expect(peak.r.bac).toBeGreaterThan(0.035)
    expect(peak.r.bac).toBeLessThan(0.06)
    const later = run(rest, 3600 * 5, dosed)
    expect(later.r.bac).toBeLessThan(0.005)
    expect(peak.r.hr).toBeGreaterThan(p.restingHr + 3)
  })
})

describe('hyperventilation before a hold', () => {
  test('oxygen falls dangerously low before the urge to breathe arrives', () => {
    const hyper = run(at({ breathing: 'hyper' }), 60)
    expect(hyper.r.paco2).toBeLessThan(26)
    const hold = run(at({ breathing: 'exhale-hold' }), 110, hyper.s)
    expect(hold.r.spo2).toBeLessThan(82)
    expect(hold.r.breathUrge).toBeLessThan(0.2)
    const plain = run(at({ breathing: 'hold' }), 110)
    expect(plain.r.breathUrge).toBeGreaterThan(hold.r.breathUrge)
  })
})

describe('illness and injury', () => {
  const ill = (id: ConditionId, severity: number) => at({ illness: { [id]: severity } })

  test('haemorrhage is compensated until it is not', () => {
    // A fit young adult holds a normal pressure through a class II bleed.
    const mild = run(ill('haemorrhage', 0.3), 600)
    expect(mild.r.sbp).toBeGreaterThan(100)
    expect(mild.r.hr).toBeGreaterThan(p.restingHr + 10)

    const severe = run(ill('haemorrhage', 1), 600)
    expect(severe.r.sbp).toBeLessThan(85)
    expect(severe.r.shockIndex).toBeGreaterThan(0.9)
    expect(severe.r.hb).toBeLessThan(9)
    expect(severe.r.lactate).toBeGreaterThan(4)
  })

  test('sepsis is warm shock: pressure falls while output rises', () => {
    const s = run(ill('sepsis', 1), 1800)
    expect(s.r.coreTemp).toBeGreaterThan(38.5)
    expect(s.r.co).toBeGreaterThan(5.5)
    expect(s.r.dbp).toBeLessThan(60)
    expect(s.r.lactate).toBeGreaterThan(2)
    expect(s.r.alerts.some((a) => a.level === 'critical')).toBe(true)
  })

  test('a pneumonic shunt does not respond to breathing harder', () => {
    const quiet = run(ill('pneumonia', 1), 900)
    expect(quiet.r.spo2).toBeLessThan(90)
    // Blowing off CO2 cannot oxygenate blood that bypasses the alveoli.
    const harder = run(at({ illness: { pneumonia: 1 }, breathing: 'hyper' }), 900)
    expect(harder.r.paco2).toBeLessThan(quiet.r.paco2)
    expect(harder.r.spo2 - quiet.r.spo2).toBeLessThan(6)
  })

  test('a severe asthma attack tires into CO2 retention', () => {
    const s = run(ill('asthma', 1), 1200)
    expect(s.r.ve).toBeLessThan(18)
    expect(s.r.paco2).toBeGreaterThan(48)
    expect(s.r.alerts.some((a) => a.label === 'CO₂ retention')).toBe(true)
  })

  test('an embolism wastes ventilation as dead space', () => {
    const s = run(ill('pulmonary-embolism', 1), 900)
    expect(s.r.ve).toBeGreaterThan(14)
    expect(s.r.spo2).toBeLessThan(92)
  })

  test('anaemia starves delivery with a perfectly normal saturation', () => {
    const s = run(ill('anaemia', 1), 1800)
    expect(s.r.spo2).toBeGreaterThan(95)
    expect(s.r.hb).toBeLessThan(8)
    // Output climbs to compensate, but delivery still falls well short.
    expect(s.r.do2).toBeLessThan(run(rest, 1800).r.do2 * 0.75)
    expect(s.r.hr).toBeGreaterThan(p.restingHr + 8)
  })

  test('illness and exercise compete for the same reserve', () => {
    const wellRun = run(at({ intensity: 0.6 }), 600)
    const illRun = run(at({ intensity: 0.6, illness: { 'heart-failure': 0.7 } }), 600)
    expect(illRun.r.co).toBeLessThan(wellRun.r.co)
    expect(illRun.r.lactate).toBeGreaterThan(wellRun.r.lactate)
  })

  test('a healthy body raises no alerts', () => {
    expect(run(rest, 600).r.alerts).toHaveLength(0)
  })
})
