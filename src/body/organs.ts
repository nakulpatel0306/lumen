import type { Readout, Sex } from '../sim/types'

export type OrganId =
  | 'brain'
  | 'heart'
  | 'lungs'
  | 'liver'
  | 'stomach'
  | 'intestines'
  | 'kidneys'
  | 'spleen'
  | 'pancreas'
  | 'bladder'
  | 'reproductive'
  | 'skin'

export interface Metric {
  label: string
  value: string
  unit?: string
  /** Where this sits relative to rest, for the little tick mark. */
  trend?: 'up' | 'down' | 'steady'
}

export interface Organ {
  id: OrganId
  name: string
  /** Set where the structure and its name differ between the two reference bodies. */
  female?: { name: string; role: string; about: string; facts: string[]; prompts: string[] }
  role: string
  about: string
  facts: string[]
  /** Questions to start the tutor off with. */
  prompts: string[]
  metrics: (r: Readout, rest: Readout) => Metric[]
}

function trend(value: number, rest: number, tolerance = 0.06): Metric['trend'] {
  if (rest === 0) return value > 0.001 ? 'up' : 'steady'
  const ratio = value / rest
  if (ratio > 1 + tolerance) return 'up'
  if (ratio < 1 - tolerance) return 'down'
  return 'steady'
}

const fmt = (n: number, digits = 0) => n.toFixed(digits)
const share = (part: number, r: Readout) => {
  const total = Object.values(r.flows).reduce((a, b) => a + b, 0)
  return `${fmt((part / total) * 100)}%`
}

export const ORGANS: Organ[] = [
  {
    id: 'brain',
    name: 'Brain',
    role: 'Neural control',
    about:
      'About 2% of body weight but roughly 15% of the heart’s output at rest. It holds that flow nearly constant whatever you do, except when CO₂ drops, which narrows its arteries.',
    facts: [
      'Uses about 20% of the body’s oxygen at rest.',
      'Consciousness fades within seconds once oxygen delivery falls far enough.',
      'Caffeine works by blocking adenosine, the molecule that builds up while you are awake.',
    ],
    prompts: ['Why does overbreathing make me dizzy?', 'How does caffeine keep me awake?'],
    metrics: (r, rest) => [
      { label: 'Blood flow', value: fmt(r.flows.brain * 1000), unit: 'mL/min', trend: trend(r.flows.brain, rest.flows.brain) },
      { label: 'Oxygen delivered', value: fmt(r.brainO2), unit: 'mL/min', trend: trend(r.brainO2, rest.brainO2) },
      { label: 'Share of cardiac output', value: share(r.flows.brain, r) },
      { label: 'Caffeine', value: fmt(r.caffeineMgPerL, 1), unit: 'mg/L', trend: trend(r.caffeineMgPerL, rest.caffeineMgPerL) },
    ],
  },
  {
    id: 'heart',
    name: 'Heart',
    role: 'Cardiac pump',
    about:
      'Two pumps in one: the right side sends blood through the lungs, the left side out to the body. Output is heart rate times stroke volume, and both rise with demand.',
    facts: [
      'Pumps around 5 litres a minute at rest and over 20 in a fit person at full effort.',
      'Maximum heart rate falls with age, roughly 208 minus 0.7 × age.',
      'Its own muscle is fed by the coronary arteries, which fill between beats.',
    ],
    prompts: ['What is stroke volume?', 'Why does my heart rate drift up on long runs?'],
    metrics: (r, rest) => [
      { label: 'Heart rate', value: fmt(r.hr), unit: 'bpm', trend: trend(r.hr, rest.hr) },
      { label: 'Stroke volume', value: fmt(r.sv), unit: 'mL', trend: trend(r.sv, rest.sv) },
      { label: 'Cardiac output', value: fmt(r.co, 1), unit: 'L/min', trend: trend(r.co, rest.co) },
      { label: 'Blood pressure', value: `${fmt(r.sbp)}/${fmt(r.dbp)}`, unit: 'mmHg', trend: trend(r.map, rest.map) },
      { label: 'Coronary flow', value: fmt(r.flows.heart * 1000), unit: 'mL/min', trend: trend(r.flows.heart, rest.flows.heart) },
    ],
  },
  {
    id: 'lungs',
    name: 'Lungs',
    role: 'Gas exchange',
    about:
      'About 300 million air sacs give a surface area near half a tennis court. Oxygen diffuses in and CO₂ out; your urge to breathe is driven mostly by CO₂, not by low oxygen.',
    facts: [
      'All of the blood passes through the lungs on every circuit.',
      'Healthy arterial blood is already about 97% saturated at sea level.',
      'Breathing can rise from around 6 to over 150 litres a minute during hard exercise.',
    ],
    prompts: ['Why does CO₂, not oxygen, make me want to breathe?', 'What happens to my lungs at altitude?'],
    metrics: (r, rest) => [
      { label: 'Breathing rate', value: fmt(r.rr, 1), unit: '/min', trend: trend(r.rr, rest.rr) },
      { label: 'Breath size', value: fmt(r.vt * 1000), unit: 'mL', trend: trend(r.vt, rest.vt) },
      { label: 'Ventilation', value: fmt(r.ve, 1), unit: 'L/min', trend: trend(r.ve, rest.ve) },
      { label: 'Oxygen saturation', value: fmt(r.spo2), unit: '%', trend: trend(r.spo2, rest.spo2, 0.02) },
      { label: 'Arterial CO₂', value: fmt(r.paco2), unit: 'mmHg', trend: trend(r.paco2, rest.paco2) },
      { label: 'Blood pH', value: fmt(r.ph, 2), trend: trend(r.ph, rest.ph, 0.004) },
    ],
  },
  {
    id: 'liver',
    name: 'Liver',
    role: 'Metabolism',
    about:
      'The largest internal organ. It stores sugar, makes proteins and bile, and breaks down drugs, caffeine and alcohol. Most of its blood arrives from the gut through the portal vein.',
    facts: [
      'Clears alcohol at a fixed rate of roughly one standard drink an hour.',
      'Can regrow after losing more than half its mass.',
      'Releases stored glucose to keep blood sugar steady during exercise.',
    ],
    prompts: ['Why can’t I speed up how fast I sober up?', 'What does the portal vein do?'],
    metrics: (r, rest) => [
      { label: 'Gut and liver blood flow', value: fmt(r.flows.splanchnic * 1000), unit: 'mL/min', trend: trend(r.flows.splanchnic, rest.flows.splanchnic) },
      { label: 'Blood alcohol', value: fmt(r.bac, 3), unit: 'g/dL', trend: trend(r.bac, rest.bac) },
      { label: 'Alcohol cleared', value: fmt(r.alcoholClearedGPerH, 1), unit: 'g/h' },
      { label: 'Caffeine in blood', value: fmt(r.caffeineMgPerL, 1), unit: 'mg/L', trend: trend(r.caffeineMgPerL, rest.caffeineMgPerL) },
    ],
  },
  {
    id: 'stomach',
    name: 'Stomach',
    role: 'Digestion',
    about:
      'A muscular bag that churns food with acid and releases it slowly into the small intestine. Alcohol and caffeine are absorbed mostly after they leave it, which is why food slows them down.',
    facts: [
      'Holds about 1 to 1.5 litres comfortably.',
      'Its lining replaces itself every few days to survive its own acid.',
      'During hard exercise its blood supply drops sharply, one reason runners get stomach trouble.',
    ],
    prompts: ['Why does food slow down how drunk I get?', 'Why do runners get stomach cramps?'],
    metrics: (r, rest) => [
      { label: 'Gut blood flow', value: fmt(r.flows.splanchnic * 1000), unit: 'mL/min', trend: trend(r.flows.splanchnic, rest.flows.splanchnic) },
      { label: 'Share of cardiac output', value: share(r.flows.splanchnic, r) },
    ],
  },
  {
    id: 'intestines',
    name: 'Intestines',
    role: 'Absorption',
    about:
      'The small intestine is around 6 metres of folded lining where most nutrients, water, caffeine and alcohol cross into the blood. The large intestine reclaims water and houses trillions of microbes.',
    facts: [
      'Villi and microvilli give the small intestine a surface area of roughly 30 square metres.',
      'Gut blood flow can fall by three quarters during maximal exercise.',
      'The large intestine absorbs about 1.5 litres of water a day.',
    ],
    prompts: ['How does the gut decide what to absorb?', 'What happens to my gut during a hard workout?'],
    metrics: (r, rest) => [
      { label: 'Gut blood flow', value: fmt(r.flows.splanchnic * 1000), unit: 'mL/min', trend: trend(r.flows.splanchnic, rest.flows.splanchnic) },
      { label: 'Energy use', value: fmt(r.kcalPerMin, 1), unit: 'kcal/min', trend: trend(r.kcalPerMin, rest.kcalPerMin) },
      { label: 'Fuel from fat', value: fmt(r.fatFraction * 100), unit: '%' },
    ],
  },
  {
    id: 'kidneys',
    name: 'Kidneys',
    role: 'Filtration',
    about:
      'Two fist-sized filters that get about a fifth of the heart’s output at rest. They filter the whole plasma volume dozens of times a day and keep salt, water and acid in balance.',
    facts: [
      'Filter about 180 litres of plasma a day and return all but 1 to 2 litres.',
      'Make erythropoietin, the hormone that tells marrow to build red cells at altitude.',
      'Hand blood flow over to the muscles and skin during exercise and heat.',
    ],
    prompts: ['Why does alcohol make me pee more?', 'How do kidneys help at altitude?'],
    metrics: (r, rest) => [
      { label: 'Kidney blood flow', value: fmt(r.flows.kidneys * 1000), unit: 'mL/min', trend: trend(r.flows.kidneys, rest.flows.kidneys) },
      { label: 'Filtration rate', value: fmt(r.gfr), unit: 'mL/min', trend: trend(r.gfr, rest.gfr) },
      { label: 'Urine output', value: fmt(r.urineMlPerMin, 1), unit: 'mL/min', trend: trend(r.urineMlPerMin, rest.urineMlPerMin, 0.15) },
      { label: 'Body water lost', value: fmt(r.dehydration, 1), unit: '%', trend: trend(r.dehydration, rest.dehydration) },
    ],
  },
  {
    id: 'spleen',
    name: 'Spleen',
    role: 'Blood reservoir',
    about:
      'Filters old red cells and helps fight infection. It also stores red cells and squeezes them back into circulation during breath-holds and hard exercise, a trick seals and free-divers rely on.',
    facts: [
      'Can shrink by around 20% within a minute of a breath-hold.',
      'People live without one, though they are more prone to some infections.',
      'Bajau sea nomads have unusually large spleens, likely an adaptation to diving.',
    ],
    prompts: ['Why does my spleen shrink when I hold my breath?', 'What happens if you lose your spleen?'],
    metrics: (r, rest) => [
      { label: 'Volume', value: fmt(r.spleenVolume * 100), unit: '% of resting', trend: trend(r.spleenVolume, rest.spleenVolume, 0.03) },
      { label: 'Arterial O₂ content', value: fmt(r.cao2, 1), unit: 'mL/dL', trend: trend(r.cao2, rest.cao2, 0.02) },
    ],
  },
  {
    id: 'pancreas',
    name: 'Pancreas',
    role: 'Glucose control',
    about:
      'Makes digestive enzymes and the hormones insulin and glucagon. During exercise insulin falls and glucagon rises so the liver releases sugar for working muscles.',
    facts: [
      'Insulin-producing cells sit in clusters called islets, about 1–2% of the organ.',
      'Releases around 1.5 litres of digestive juice a day.',
      'Exercise lets muscles take up glucose even without much insulin.',
    ],
    prompts: ['Why does exercise lower blood sugar?', 'What is the difference between insulin and glucagon?'],
    metrics: (r, rest) => [
      { label: 'Energy use', value: fmt(r.kcalPerMin, 1), unit: 'kcal/min', trend: trend(r.kcalPerMin, rest.kcalPerMin) },
      { label: 'Fuel from carbohydrate', value: fmt((1 - r.fatFraction) * 100), unit: '%' },
      { label: 'Blood lactate', value: fmt(r.lactate, 1), unit: 'mmol/L', trend: trend(r.lactate, rest.lactate, 0.15) },
    ],
  },
  {
    id: 'bladder',
    name: 'Bladder',
    role: 'Urine storage',
    about:
      'A stretchy muscular bag that fills from the kidneys through the ureters. Stretch receptors start signalling around 150–250 mL; the model empties it at 450 mL.',
    facts: [
      'Typical capacity is around 400–600 mL.',
      'Alcohol and cold both speed up how fast it fills.',
      'Its wall can stretch to several times its empty size.',
    ],
    prompts: ['Why does cold water make me need to pee?', 'How does the bladder know it is full?'],
    metrics: (r, rest) => [
      { label: 'Volume', value: fmt(r.bladderMl), unit: 'mL' },
      { label: 'Filling rate', value: fmt(r.urineMlPerMin * 60), unit: 'mL/h', trend: trend(r.urineMlPerMin, rest.urineMlPerMin, 0.15) },
    ],
  },
  {
    id: 'reproductive',
    name: 'Prostate',
    role: 'Reproduction',
    about:
      'A walnut-sized gland wrapped around the urethra just below the bladder, with the seminal vesicles behind it and the vas deferens arriving from each side. It adds most of the fluid volume to semen.',
    facts: [
      'It sits directly against the rectum, which is why it can be felt on examination.',
      'It keeps growing through adult life, and squeezes the urethra as it does.',
      'Its peripheral zone is where most cancers start; the transition zone is what enlarges benignly.',
    ],
    prompts: ['Why does an enlarged prostate make it hard to pass urine?', 'What does the prostate add to semen?'],
    female: {
      name: 'Uterus and ovaries',
      role: 'Reproduction',
      about:
        'The uterus sits between the bladder and the rectum, with a fallopian tube curving out to each ovary. The ovaries release an egg roughly monthly and make the oestrogen and progesterone that drive the cycle.',
      facts: [
        'The uterus grows from about 70 g to over 1 kg in pregnancy.',
        'An egg is caught by the fimbriae rather than travelling down a closed tube, so fertilisation usually happens in the fallopian tube.',
        'Oestrogen from the ovaries also protects bone, which is why fracture risk climbs after menopause.',
      ],
      prompts: ['What drives the menstrual cycle?', 'Why does the uterus sit on the bladder?'],
    },
    metrics: () => [],
  },
  {
    id: 'skin',
    name: 'Skin',
    role: 'Thermoregulation',
    about:
      'The largest organ, and the body’s main thermostat. Its blood vessels open to dump heat and clamp shut to save it; sweat cools you as it evaporates.',
    facts: [
      'Skin blood flow can rise from a few hundred millilitres to several litres a minute in heat.',
      'Sweating can exceed a litre an hour.',
      'Cold receptors near the surface drive the gasp of cold shock.',
    ],
    prompts: ['How does sweating cool me down?', 'Why does alcohol make me feel warm?'],
    metrics: (r, rest) => [
      { label: 'Skin temperature', value: fmt(r.skinTemp, 1), unit: '°C', trend: trend(r.skinTemp, rest.skinTemp, 0.02) },
      { label: 'Core temperature', value: fmt(r.coreTemp, 2), unit: '°C', trend: trend(r.coreTemp, rest.coreTemp, 0.004) },
      { label: 'Skin blood flow', value: fmt(r.flows.skin * 1000), unit: 'mL/min', trend: trend(r.flows.skin, rest.flows.skin) },
      { label: 'Sweat rate', value: fmt(r.sweatLPerH, 2), unit: 'L/h', trend: trend(r.sweatLPerH, rest.sweatLPerH, 0.2) },
    ],
  },
]

export const ORGAN_BY_ID = Object.fromEntries(ORGANS.map((o) => [o.id, o])) as Record<OrganId, Organ>

/** The reference bodies differ below the pelvis, so a few organs are named per sex. */
export function organFor(id: OrganId, sex: Sex) {
  const organ = ORGAN_BY_ID[id]
  return sex === 'female' && organ.female ? { ...organ, ...organ.female } : organ
}

export function organName(id: OrganId, sex: Sex) {
  return organFor(id, sex).name
}

export function organRole(id: OrganId, sex: Sex) {
  return organFor(id, sex).role
}
