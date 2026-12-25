// Acute illnesses and injuries, written as the handful of physiological levers
// each one actually pulls. The engine reads only the summed levers, so a
// learner can stack a chest infection on top of a sprint and watch the two
// compete for the same reserve.

import type { OrganId } from '../body/organs'

export type ConditionId =
  | 'sepsis'
  | 'pneumonia'
  | 'asthma'
  | 'anaphylaxis'
  | 'haemorrhage'
  | 'anaemia'
  | 'heart-failure'
  | 'pulmonary-embolism'
  | 'dehydration'

export type ConditionGroup = 'Infection' | 'Injury' | 'Cardiovascular' | 'Respiratory'

/** Every lever a condition can pull. Neutral values leave the body alone. */
export interface Levers {
  /** Added to the core temperature set point, °C. */
  fever: number
  /** Multiplies stroke volume: contractility and filling together. */
  pump: number
  /** Fraction of blood volume remaining. */
  volume: number
  /** Multiplies haemoglobin, so oxygen carriage falls with it. */
  haemoglobin: number
  /** Multiplies systemic vascular resistance, which sets diastolic pressure. */
  resistance: number
  /** Fraction of the cardiac output that passes lung it cannot exchange with. */
  shunt: number
  /** Fraction of ventilation that still reaches blood: dead space wastes the rest. */
  deadSpace: number
  /** Multiplies the maximum ventilation the chest can move, normally 130 L/min. */
  airflow: number
  /** Multiplies resting oxygen demand. */
  metabolism: number
  /** Added to the drive to breathe, L/min, on top of the metabolic demand. */
  airHunger: number
  /** Lactate added per minute by tissue that is not getting enough oxygen. */
  anaerobic: number
}

export const NEUTRAL: Levers = {
  fever: 0,
  pump: 1,
  volume: 1,
  haemoglobin: 1,
  resistance: 1,
  shunt: 0,
  deadSpace: 1,
  airflow: 1,
  metabolism: 1,
  airHunger: 0,
  anaerobic: 0,
}

export interface Condition {
  id: ConditionId
  name: string
  group: ConditionGroup
  /** One line a student can picture: who presents like this. */
  blurb: string
  /** What the severity slider means at its top end. */
  severityNote: string
  /** The organ to look at while it runs. */
  focus?: OrganId
  /** What to watch on the monitor, in the order it changes. */
  watch: string[]
  /** The mechanism, in the terms an exam would want. */
  mechanism: string
  /** Levers at full severity; scaled down linearly from the neutral value. */
  full: Partial<Levers>
}

export const CONDITIONS: Condition[] = [
  {
    id: 'sepsis',
    name: 'Sepsis',
    group: 'Infection',
    blurb: 'A bloodstream infection that opens the circulation up faster than the heart can fill it.',
    severityNote: 'Septic shock: pressure that will not come up without support.',
    focus: 'heart',
    watch: ['Temperature', 'Heart rate', 'Blood pressure', 'Lactate'],
    mechanism:
      'Inflammatory mediators dilate arterioles and leak plasma out of capillaries, so systemic vascular resistance and filling both fall. Cardiac output rises but tissue extraction fails, which is why lactate climbs while the skin stays warm.',
    full: { fever: 2.2, resistance: 0.45, volume: 0.85, pump: 1.12, metabolism: 1.35, anaerobic: 0.9, airHunger: 9 },
  },
  {
    id: 'pneumonia',
    name: 'Pneumonia',
    group: 'Infection',
    blurb: 'Infected alveoli fill with exudate, so blood runs past them without picking up oxygen.',
    severityNote: 'A whole lobe consolidated, with oxygen that no longer responds to breathing harder.',
    focus: 'lungs',
    watch: ['SpO₂', 'Respiratory rate', 'Temperature'],
    mechanism:
      'Consolidated alveoli keep their perfusion but lose their ventilation, which is a true shunt. Shunted blood cannot be fixed by raising ventilation elsewhere, so SpO₂ stays low however hard the patient breathes.',
    full: { fever: 1.8, shunt: 0.36, metabolism: 1.2, airHunger: 11 },
  },
  {
    id: 'asthma',
    name: 'Asthma attack',
    group: 'Respiratory',
    blurb: 'Airway smooth muscle clamps down and the chest cannot move air out fast enough.',
    severityNote: 'A silent chest: too little airflow left to wheeze with.',
    focus: 'lungs',
    watch: ['Respiratory rate', 'PaCO₂', 'SpO₂'],
    mechanism:
      'Bronchoconstriction and mucus raise expiratory resistance. Early on, the fright drives hyperventilation and PaCO₂ falls; as the patient tires, a rising PaCO₂ is the warning sign, not a reassuring one.',
    full: { airflow: 0.068, deadSpace: 0.62, shunt: 0.08, airHunger: 14, metabolism: 1.25 },
  },
  {
    id: 'anaphylaxis',
    name: 'Anaphylaxis',
    group: 'Respiratory',
    blurb: 'A whole-body allergic reaction: the airway narrows and the circulation drops away at once.',
    severityNote: 'Minutes from arrest without adrenaline.',
    focus: 'heart',
    watch: ['Blood pressure', 'Heart rate', 'SpO₂'],
    mechanism:
      'Mast cell degranulation releases histamine everywhere at once: arteriolar dilation plus capillary leak collapses the pressure, and bronchospasm closes the airway. The two together are what makes it lethal so quickly.',
    full: { resistance: 0.4, volume: 0.78, airflow: 0.2, shunt: 0.12, airHunger: 8, anaerobic: 0.7 },
  },
  {
    id: 'haemorrhage',
    name: 'Haemorrhage',
    group: 'Injury',
    blurb: 'Blood lost from the circulation after trauma: a femoral shaft fracture holds well over a litre.',
    severityNote: 'Class IV: more than 40% of blood volume gone.',
    focus: 'heart',
    watch: ['Heart rate', 'Blood pressure', 'Lactate'],
    mechanism:
      'Losing volume lowers venous return and so stroke volume. The baroreflex defends the mean pressure with tachycardia and vasoconstriction, which is why a young patient keeps a normal systolic until roughly 30% is gone, then falls off a cliff.',
    full: { volume: 0.55, haemoglobin: 0.55, resistance: 1.45, anaerobic: 1.1 },
  },
  {
    id: 'anaemia',
    name: 'Anaemia',
    group: 'Cardiovascular',
    blurb: 'Too little haemoglobin to carry the oxygen, even with perfect lungs.',
    severityNote: 'A haemoglobin around 60 g/L: transfusion territory.',
    focus: 'spleen',
    watch: ['Heart rate', 'Oxygen delivery'],
    mechanism:
      'Arterial oxygen content is almost all haemoglobin-bound, so halving haemoglobin halves delivery while SpO₂ reads completely normal. The only compensation left is to raise cardiac output.',
    full: { haemoglobin: 0.45, pump: 1.1 },
  },
  {
    id: 'heart-failure',
    name: 'Heart failure',
    group: 'Cardiovascular',
    blurb: 'A weakened ventricle that cannot raise its output when anything is asked of it.',
    severityNote: 'Breathless at rest, with fluid backing up into the lungs.',
    focus: 'heart',
    watch: ['Blood pressure', 'SpO₂', 'Lactate'],
    mechanism:
      'Reduced contractility shifts the Frank-Starling curve down and flat, so filling pressure rises without buying output. The backed-up pressure pushes fluid into the alveoli, which adds a shunt on top.',
    full: { pump: 0.42, shunt: 0.16, resistance: 1.25, airHunger: 6, anaerobic: 0.4 },
  },
  {
    id: 'pulmonary-embolism',
    name: 'Pulmonary embolism',
    group: 'Cardiovascular',
    blurb: 'A clot from a leg vein lodges in the pulmonary artery and shuts off part of the lung.',
    severityNote: 'A saddle embolus obstructing most of the pulmonary circulation.',
    focus: 'lungs',
    watch: ['Respiratory rate', 'SpO₂', 'Heart rate'],
    mechanism:
      'The blocked segment is ventilated but not perfused, which is pure dead space, so ventilation is wasted. The right ventricle meets a sudden pressure load and output falls, giving the classic hypoxia with a low PaCO₂.',
    full: { deadSpace: 0.42, shunt: 0.24, pump: 0.6, airHunger: 13 },
  },
  {
    id: 'dehydration',
    name: 'Dehydration',
    group: 'Injury',
    blurb: 'Water lost through sweat and not replaced, so there is less plasma to pump.',
    severityNote: 'Around 8% of body mass lost: collapse on standing.',
    watch: ['Heart rate', 'Blood pressure'],
    mechanism:
      'Plasma volume falls first, so stroke volume drops and heart rate rises to hold cardiac output. Skin blood flow is sacrificed to defend pressure, which is why heat illness and dehydration feed each other.',
    full: { volume: 0.78, resistance: 1.2 },
  },
]

export const CONDITION_BY_ID = Object.fromEntries(CONDITIONS.map((c) => [c.id, c])) as Record<ConditionId, Condition>

export const CONDITION_GROUPS: ConditionGroup[] = ['Infection', 'Respiratory', 'Cardiovascular', 'Injury']

/** How ill the body is, per condition, 0 (absent) to 1 (severe). */
export type Illness = Partial<Record<ConditionId, number>>

/**
 * Combine the active conditions into one set of levers. Multiplicative levers
 * compound, so two causes of a low blood pressure are worse than either alone,
 * which is what makes stacking them instructive.
 */
export function levers(illness: Illness): Levers {
  const out: Levers = { ...NEUTRAL }
  for (const c of CONDITIONS) {
    const s = illness[c.id] ?? 0
    if (s <= 0) continue
    for (const [key, target] of Object.entries(c.full) as [keyof Levers, number][]) {
      const base = NEUTRAL[key]
      const value = base + (target - base) * s
      out[key] = base === 1 ? out[key] * value : out[key] + (value - base)
    }
  }
  return out
}

export function anyIll(illness: Illness) {
  return CONDITIONS.some((c) => (illness[c.id] ?? 0) > 0)
}
