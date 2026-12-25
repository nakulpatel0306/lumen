import { lactateThreshold } from './engine'
import type { OrganId } from '../body/organs'
import type { Dose, Inputs, Profile } from './types'

export type Grade = 'strong' | 'promising' | 'mixed' | 'hype'

export const GRADE_LABEL: Record<Grade, string> = {
  strong: 'Well supported',
  promising: 'Promising',
  mixed: 'Mixed evidence',
  hype: 'Not supported',
}

/** Overall verdicts read as a summary of the trend's claims, so they're worded a little differently. */
export const VERDICT_LABEL: Record<Grade, string> = {
  strong: 'Backed by evidence',
  promising: 'Promising',
  mixed: 'Mixed evidence',
  hype: 'Mostly hype',
}

export interface Claim {
  claim: string
  reality: string
  grade: Grade
}

export interface Source {
  label: string
  /** Title as published, used to build a PubMed search link. */
  title: string
}

export interface Keyframe {
  t: number
  inputs?: Partial<Inputs> | ((p: Profile) => Partial<Inputs>)
  doses?: Dose[]
  title: string
  body: string
  focus?: OrganId
}

export type LabSystem = 'Exercise' | 'Thermoregulation' | 'Respiratory' | 'Pharmacology'

export const LAB_SYSTEMS: LabSystem[] = ['Exercise', 'Thermoregulation', 'Respiratory', 'Pharmacology']

export interface Protocol {
  id: string
  name: string
  system: LabSystem
  blurb: string
  /** What a learner should be able to explain after the run. */
  objectives: string[]
  /** Shown once the run finishes. */
  takeaways: string[]
  /** Simulated seconds. */
  duration: number
  /** Simulated seconds per real second. */
  speed: number
  /** Shown when the protocol runs faster than real time. */
  timeNote?: string
  keyframes: Keyframe[]
  verdict: { grade: Grade; headline: string; claims: Claim[] }
  safety?: string
  sources: Source[]
  /** Breathing guide overlay for protocols you follow along with. */
  guide?: 'box'
}

export function pubmedUrl(source: Source) {
  return `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(source.title)}`
}

const air = (tempC = 22) => ({ kind: 'air', tempC }) as const

export const PROTOCOLS: Protocol[] = [
  {
    id: 'cold-plunge',
    name: 'Cold water immersion',
    system: 'Thermoregulation',
    blurb: 'Three minutes in 10 °C water: the cold shock response.',
    objectives: [
      'Describe the cold shock response: gasp, hyperventilation and tachycardia.',
      'Explain why the danger peaks in the first minute, long before core temperature falls.',
      'Link hypocapnia from overbreathing to cerebral vasoconstriction.',
    ],
    takeaways: [
      'Cold shock is driven by how fast the skin cools, so it peaks in the first 30 to 60 seconds and then fades.',
      'Hyperventilation drives PaCO₂ down, which narrows cerebral vessels and can cause dizziness.',
      'Core temperature barely moves in three minutes. Hypothermia takes far longer than cold shock.',
    ],
    duration: 480,
    speed: 4,
    keyframes: [
      {
        t: 0,
        inputs: { surroundings: air(21) },
        title: 'Baseline in 21 °C air',
        body: 'Baseline. Skin sits around 33 °C, the core at 37 °C.',
      },
      {
        t: 30,
        inputs: { surroundings: { kind: 'water', tempC: 10 } },
        title: 'In: the cold shock',
        body: 'Cold receptors across the skin fire at once. You gasp, breathing jumps several-fold and heart rate spikes. This first minute, not hypothermia, is what makes cold water dangerous.',
        focus: 'lungs',
      },
      {
        t: 80,
        title: 'Overbreathing',
        body: 'Fast breathing blows off CO₂. Low CO₂ narrows the arteries in the brain, so brain blood flow drops: that is the dizzy, tingling feeling. Slow, long exhales bring it back.',
        focus: 'brain',
      },
      {
        t: 150,
        title: 'Settling',
        body: 'The shock fades once the skin stops cooling. Skin vessels clamp shut to save heat, which pushes blood pressure up.',
        focus: 'heart',
      },
      {
        t: 210,
        inputs: { surroundings: air(21) },
        title: 'Out at three minutes',
        body: 'Core temperature has barely moved. The skin takes several minutes to rewarm, and the shivering burns a little extra energy.',
        focus: 'skin',
      },
    ],
    verdict: {
      grade: 'mixed',
      headline: 'The shock is real. Most of the promised benefits are not proven.',
      claims: [
        {
          claim: 'It floods you with dopamine',
          reality: 'One small study found noradrenaline up about 5× and dopamine up about 2.5× after an hour at 14 °C. Mood effects in people who plunge for a few minutes are short-lived and modest.',
          grade: 'promising',
        },
        {
          claim: 'It speeds up recovery',
          reality: 'It may ease soreness a little. Taken straight after strength training, it blunted muscle and strength gains over 12 weeks.',
          grade: 'mixed',
        },
        {
          claim: 'It melts fat',
          reality: 'Shivering and brown fat raise energy use, but a few minutes a day adds up to tens of calories.',
          grade: 'hype',
        },
      ],
    },
    safety: 'Cold shock can cause drowning or dangerous heart rhythms. Never plunge alone, and talk to a doctor first if you have heart disease.',
    sources: [
      { label: 'Tipton et al., Exp Physiol 2017', title: 'Cold water immersion: kill or cure?' },
      {
        label: 'Roberts et al., J Physiol 2015',
        title: 'Post-exercise cold water immersion attenuates acute anabolic signalling and long-term adaptations in muscle to strength training',
      },
      {
        label: 'Šrámek et al., Eur J Appl Physiol 2000',
        title: 'Human physiological responses to immersion into water of different temperatures',
      },
    ],
  },
  {
    id: 'sauna',
    name: 'Heat stress',
    system: 'Thermoregulation',
    blurb: 'Twenty minutes in 80 °C dry heat, then recovery.',
    objectives: [
      'Follow how sweating and skin vasodilation shed heat.',
      'Explain why heart rate rises while diastolic pressure falls.',
      'Track how sweat losses affect plasma volume and stroke volume.',
    ],
    takeaways: [
      'Skin blood flow rises steeply, pulling cardiac output away from the gut and kidneys.',
      'Peripheral resistance falls, so diastolic pressure drops and heart rate climbs to hold output.',
      'Sweat losses shrink plasma volume, which is why rehydration matters afterwards.',
    ],
    duration: 1800,
    speed: 30,
    timeNote: '30× speed',
    keyframes: [
      { t: 0, inputs: { surroundings: air(22) }, title: 'Baseline', body: 'Resting at room temperature.' },
      {
        t: 60,
        inputs: { surroundings: { kind: 'sauna', tempC: 80 } },
        title: 'In: 80 °C dry heat',
        body: 'Skin heats within minutes. Its blood vessels open wide to shed heat, diastolic pressure falls, and the heart speeds up to keep pressure steady.',
        focus: 'heart',
      },
      {
        t: 420,
        title: 'Sweating',
        body: 'Sweat glands ramp up; in a hot room you can lose around a litre an hour. Blood flow to the skin climbs several-fold.',
        focus: 'skin',
      },
      {
        t: 900,
        title: 'Blood moves outward',
        body: 'The kidneys and gut get less blood while the skin takes more. Heart rate now looks like a brisk walk, without the muscles doing any work.',
        focus: 'kidneys',
      },
      {
        t: 1260,
        inputs: { surroundings: air(22) },
        doses: [{ kind: 'water', ml: 500 }],
        title: 'Out at 20 minutes, with water',
        body: 'Core temperature is up and you are a few hundred millilitres down. A bottle of water covers it.',
        focus: 'kidneys',
      },
    ],
    verdict: {
      grade: 'promising',
      headline: 'Strong associations, still mostly from observational studies.',
      claims: [
        {
          claim: 'It is good for your heart',
          reality: 'Among 2,315 Finnish men followed for about 20 years, 4–7 sessions a week went with fewer fatal heart events than one a week. People who sauna often may differ in other ways.',
          grade: 'promising',
        },
        {
          claim: 'It sweats out toxins',
          reality: 'Sweat is mostly water and salt. Your liver and kidneys do the clearing; sweat carries a trivial share.',
          grade: 'hype',
        },
        {
          claim: 'It counts as cardio',
          reality: 'Heart rate rises like light exercise, but the muscles are not training, so it does not build fitness the same way.',
          grade: 'mixed',
        },
      ],
    },
    safety: 'Skip alcohol beforehand, drink water after, and get out if you feel faint.',
    sources: [
      {
        label: 'Laukkanen et al., JAMA Intern Med 2015',
        title: 'Association between sauna bathing and fatal cardiovascular and all-cause mortality events',
      },
    ],
  },
  {
    id: 'zone-2',
    name: 'Steady-state exercise',
    system: 'Exercise',
    blurb: '45 minutes at moderate intensity, below the lactate threshold.',
    objectives: [
      'See cardiac output rise through heart rate and stroke volume.',
      'Show that lactate stays near rest below the lactate threshold.',
      'Explain cardiovascular drift during prolonged exercise.',
    ],
    takeaways: [
      'Below the lactate threshold, lactate production and clearance stay in balance.',
      'Blood flow shifts to working muscle and skin while splanchnic and renal flow fall.',
      'At constant work, heart rate drifts up as core temperature rises and plasma volume falls.',
    ],
    duration: 2700,
    speed: 40,
    timeNote: '40× speed',
    keyframes: [
      { t: 0, inputs: { intensity: 0 }, title: 'Baseline', body: 'Resting before exercise.' },
      {
        t: 60,
        inputs: { intensity: 0.25 },
        title: 'Warm-up jog',
        body: 'Heart rate and breathing rise within a minute. Blood starts shifting from the gut toward the legs.',
        focus: 'heart',
      },
      {
        t: 360,
        inputs: (p) => ({ intensity: 0.92 * lactateThreshold(p) }),
        title: 'Zone 2: conversational pace',
        body: 'Just under the lactate threshold. Lactate stays near resting levels, fat supplies a large share of the fuel, and the working muscles take most of the blood.',
        focus: 'heart',
      },
      {
        t: 1500,
        title: 'Cardiac drift',
        body: 'Same pace, higher heart rate. The core is warmer and sweat has cost some blood volume, so each beat pushes out a little less.',
        focus: 'skin',
      },
      {
        t: 2400,
        inputs: { intensity: 0.12 },
        title: 'Cool-down walk',
        body: 'Breathing settles first; heart rate takes longer because the body is still shedding heat.',
        focus: 'lungs',
      },
      { t: 2580, inputs: { intensity: 0 }, title: 'Done', body: 'Back to rest. Note how much water you lost.' },
    ],
    verdict: {
      grade: 'strong',
      headline: 'Well supported, though not magic.',
      claims: [
        {
          claim: 'It builds your aerobic base',
          reality: 'Regular moderate, continuous training reliably improves VO₂max and how well muscles use fat. Volume over weeks is what counts.',
          grade: 'strong',
        },
        {
          claim: 'It is the only zone that burns fat',
          reality: 'Fat’s share of the fuel peaks at moderate effort, but body fat follows total energy balance. Harder sessions burn more overall.',
          grade: 'mixed',
        },
        {
          claim: 'It beats intervals',
          reality: 'Minute for minute, intervals usually raise VO₂max more. Most good programs mix both.',
          grade: 'mixed',
        },
      ],
    },
    sources: [
      {
        label: 'San-Millán & Brooks, Sports Med 2018',
        title: 'Assessment of metabolic flexibility by means of measuring blood lactate, fat, and carbohydrate oxidation responses to exercise in professional endurance athletes and less-fit individuals',
      },
      {
        label: 'Milanović et al., Sports Med 2015',
        title: 'Effectiveness of high-intensity interval training (HIT) and continuous endurance training for VO2max improvements: a systematic review and meta-analysis of controlled trials',
      },
    ],
  },
  {
    id: 'sprints',
    name: 'Maximal exercise',
    system: 'Exercise',
    blurb: 'Four 30-second all-out efforts with recovery between.',
    objectives: [
      'Compare the response to maximal work with moderate work.',
      'Watch lactate accumulate above the threshold and clear in recovery.',
      'Relate maximal heart rate to age.',
    ],
    takeaways: [
      'Heart rate approaches the age-predicted maximum, about 208 − 0.7 × age.',
      'Lactate keeps climbing across repeated efforts because clearance lags behind production.',
      'At peak effort most of the cardiac output goes to working muscle.',
    ],
    duration: 1260,
    speed: 8,
    timeNote: '8× speed',
    keyframes: [
      { t: 0, inputs: { intensity: 0.15 }, title: 'Easy spin', body: 'Warming up.' },
      ...[0, 1, 2, 3].flatMap((i) => [
        {
          t: 120 + i * 270,
          inputs: { intensity: 1 },
          title: `Sprint ${i + 1} of 4`,
          body:
            i === 0
              ? 'All out. Muscles burn sugar faster than oxygen can keep up, so lactate floods the blood and breathing goes ragged.'
              : i === 3
                ? 'Last one. Lactate is now high enough to acidify the blood; your breathing is trying to blow off the acid as CO₂.'
                : 'Heart rate climbs faster each time because it never fully came back down.',
          focus: (i === 0 ? 'heart' : i === 3 ? 'lungs' : 'heart') as OrganId,
        },
        {
          t: 150 + i * 270,
          inputs: { intensity: 0.1 },
          title: 'Recover',
          body: 'Heart rate falls quickly at first. Lactate takes many minutes to clear.',
        },
      ]),
    ],
    verdict: {
      grade: 'strong',
      headline: 'Short, hard efforts work, and the research backs them.',
      claims: [
        {
          claim: 'It raises VO₂max fast',
          reality: 'Interval training improves VO₂max at least as much as longer steady sessions, in far less time.',
          grade: 'strong',
        },
        {
          claim: 'The afterburn melts fat for hours',
          reality: 'Oxygen use stays up after hard efforts, but the extra calories are a modest slice of the session’s total.',
          grade: 'mixed',
        },
      ],
    },
    safety: 'All-out efforts strain the heart. Build up gradually, and check with a doctor if you have heart symptoms.',
    sources: [
      {
        label: 'Milanović et al., Sports Med 2015',
        title: 'Effectiveness of high-intensity interval training (HIT) and continuous endurance training for VO2max improvements: a systematic review and meta-analysis of controlled trials',
      },
    ],
  },
  {
    id: 'espresso',
    name: 'Caffeine pharmacokinetics',
    system: 'Pharmacology',
    blurb: 'About 130 mg of caffeine at 2 pm, followed to bedtime.',
    objectives: [
      'Follow first-order absorption and elimination.',
      'Estimate plasma levels from a five-hour half-life.',
      'Note the modest pressor effect of caffeine.',
    ],
    takeaways: [
      'Plasma caffeine peaks within about an hour of drinking it.',
      'With a five-hour half-life, roughly 30% of the dose is still circulating nine hours later.',
      'Systolic pressure rises a few mmHg, more in people who rarely drink coffee.',
    ],
    duration: 10 * 3600,
    speed: 900,
    timeNote: '15 minutes per second',
    keyframes: [
      { t: 0, title: '2:00 pm', body: 'Baseline.' },
      {
        t: 60,
        doses: [{ kind: 'caffeine', mg: 130 }],
        title: 'Double espresso',
        body: 'Caffeine is absorbed from the stomach and small intestine over the next 30–60 minutes.',
        focus: 'stomach',
      },
      {
        t: 2700,
        title: 'Peak',
        body: 'Caffeine blocks adenosine receptors in the brain, the signal that builds sleep pressure. Blood pressure ticks up a few mmHg; heart rate barely moves.',
        focus: 'brain',
      },
      {
        t: 5 * 3600,
        title: '7:00 pm: half gone',
        body: 'The liver breaks caffeine down with a half-life of about five hours. Pregnancy and some medicines can stretch this a lot.',
        focus: 'liver',
      },
      {
        t: 9 * 3600,
        title: '11:00 pm: bedtime',
        body: 'Roughly a quarter of the dose is still circulating as you try to fall asleep.',
        focus: 'brain',
      },
    ],
    verdict: {
      grade: 'strong',
      headline: 'Works as advertised. Timing is everything.',
      claims: [
        {
          claim: 'It sharpens focus and performance',
          reality: 'Doses of roughly 3–6 mg per kg reliably improve endurance and alertness in trials.',
          grade: 'strong',
        },
        {
          claim: 'Coffee dehydrates you',
          reality: 'In habitual drinkers, moderate coffee hydrated about as well as water.',
          grade: 'hype',
        },
        {
          claim: 'Afternoon coffee doesn’t touch my sleep',
          reality: 'In a lab study, 400 mg taken six hours before bed cut sleep by more than an hour, even when people didn’t notice.',
          grade: 'hype',
        },
      ],
    },
    sources: [
      {
        label: 'Guest et al., J Int Soc Sports Nutr 2021',
        title: 'International society of sports nutrition position stand: caffeine and exercise performance',
      },
      {
        label: 'Killer et al., PLoS One 2014',
        title: 'No evidence of dehydration with moderate daily coffee intake: a counterbalanced cross-over study in a free-living population',
      },
      { label: 'Drake et al., J Clin Sleep Med 2013', title: 'Caffeine effects on sleep taken 0, 3, or 6 hours before going to bed' },
    ],
  },
  {
    id: 'two-drinks',
    name: 'Ethanol pharmacokinetics',
    system: 'Pharmacology',
    blurb: 'Two standard drinks half an hour apart, followed for six hours.',
    objectives: [
      'Contrast zero-order ethanol elimination with first-order caffeine kinetics.',
      'Estimate peak blood alcohol with the Widmark formula.',
      'Explain the flushing, tachycardia and diuresis that follow.',
    ],
    takeaways: [
      'Alcohol dehydrogenase saturates at low levels, so blood alcohol falls at a near-constant 0.015% an hour.',
      'Peak blood alcohol depends on dose, body mass and the volume ethanol distributes into.',
      'Ethanol suppresses vasopressin, so urine output rises; cutaneous vasodilation causes flushing.',
    ],
    duration: 6 * 3600,
    speed: 600,
    timeNote: '10 minutes per second',
    keyframes: [
      { t: 0, title: '8:00 pm', body: 'Baseline.' },
      {
        t: 60,
        doses: [{ kind: 'alcohol', grams: 14 }],
        title: 'First drink',
        body: 'One standard drink is 14 g of alcohol: a can of beer, a small glass of wine or a shot. It is absorbed mostly in the small intestine.',
        focus: 'stomach',
      },
      {
        t: 1860,
        doses: [{ kind: 'alcohol', grams: 14 }],
        title: 'Second drink',
        body: 'Alcohol suppresses vasopressin, the hormone that tells the kidneys to hold water. Watch the bladder.',
        focus: 'kidneys',
      },
      {
        t: 3600,
        title: 'Around the peak',
        body: 'The liver clears roughly one standard drink per hour at a fixed rate. Coffee, water or a cold shower don’t speed it up.',
        focus: 'liver',
      },
      {
        t: 3 * 3600,
        title: 'Flushed and faster',
        body: 'Skin vessels open, so you feel warm while losing heat. Resting heart rate stays a few beats higher.',
        focus: 'heart',
      },
      {
        t: 4.5 * 3600,
        title: 'Lights out',
        body: 'You may fall asleep faster, but alcohol suppresses REM sleep early in the night and fragments the second half as it wears off.',
        focus: 'brain',
      },
    ],
    verdict: {
      grade: 'hype',
      headline: 'No amount is good for you; less is better.',
      claims: [
        {
          claim: 'A glass of red is heart-healthy',
          reality: 'Once study biases are corrected, large analyses find no level of drinking that lowers death risk. The WHO’s position is that no amount is safe.',
          grade: 'hype',
        },
        {
          claim: 'A nightcap helps you sleep',
          reality: 'You fall asleep faster, but REM sleep is suppressed and the second half of the night is more broken.',
          grade: 'hype',
        },
        {
          claim: 'Coffee sobers you up',
          reality: 'Caffeine can make you feel more alert, but the liver’s clearance rate doesn’t change.',
          grade: 'hype',
        },
      ],
    },
    safety: 'Never drive after drinking. The model uses average absorption on an empty stomach; food slows it down.',
    sources: [
      { label: 'GBD 2016 Alcohol Collaborators, Lancet 2018', title: 'Alcohol use and burden for 195 countries and territories, 1990-2016' },
      { label: 'Zhao et al., JAMA Netw Open 2023', title: 'Association between daily alcohol intake and risk of all-cause mortality' },
      { label: 'Ebrahim et al., Alcohol Clin Exp Res 2013', title: 'Alcohol and sleep I: effects on normal sleep' },
    ],
  },
  {
    id: 'box-breathing',
    name: 'Paced breathing',
    system: 'Respiratory',
    blurb: 'Four minutes of 4-4-4-4 breathing: in, hold, out, hold.',
    objectives: [
      'Observe respiratory sinus arrhythmia as heart rate rises and falls with each breath.',
      'Show that slow breathing leaves arterial oxygen essentially unchanged.',
      'Connect vagal tone to heart rate variability.',
    ],
    takeaways: [
      'Inspiration briefly withdraws vagal tone, so heart rate rises; expiration restores it.',
      'Haemoglobin is already about 97% saturated at rest, so slower breathing adds no oxygen.',
      'Paced breathing changes autonomic balance, not gas exchange.',
    ],
    duration: 300,
    speed: 1,
    guide: 'box',
    keyframes: [
      { t: 0, inputs: { breathing: 'normal' }, title: 'Get comfortable', body: 'Sit upright. The guide starts in a few seconds.' },
      {
        t: 15,
        inputs: { breathing: 'box' },
        title: 'Follow the square',
        body: 'Breathe in for 4, hold for 4, breathe out for 4, hold for 4. About four breaths a minute instead of twelve.',
        focus: 'lungs',
      },
      {
        t: 75,
        title: 'Heart rate rises and falls',
        body: 'Your heart speeds up a little as you inhale and slows as you exhale. Slow breathing makes that swing bigger. It is a sign the vagus nerve is active.',
        focus: 'heart',
      },
      {
        t: 165,
        title: 'Oxygen stays where it was',
        body: 'Your blood was already about 97% saturated. Slow breathing changes how you feel, not how much oxygen you carry.',
        focus: 'lungs',
      },
      { t: 255, inputs: { breathing: 'normal' }, title: 'Back to normal breathing', body: 'Notice whether you feel any different.' },
    ],
    verdict: {
      grade: 'promising',
      headline: 'Helps in the moment; the evidence is modest but real.',
      claims: [
        {
          claim: 'It calms you down',
          reality: 'In a month-long trial, five minutes a day of slow-exhale breathing improved mood and lowered resting breathing rate more than mindfulness meditation did.',
          grade: 'promising',
        },
        {
          claim: 'It boosts your oxygen',
          reality: 'Healthy blood is already close to fully saturated. Breathing slower doesn’t add more.',
          grade: 'hype',
        },
      ],
    },
    sources: [
      {
        label: 'Balban et al., Cell Rep Med 2023',
        title: 'Brief structured respiration practices enhance mood and reduce physiological arousal',
      },
    ],
  },
  {
    id: 'breath-hold',
    name: 'Hyperventilation and apnea',
    system: 'Respiratory',
    blurb: 'Thirty deep, fast breaths, then a breath-hold on empty lungs.',
    objectives: [
      'Explain how hyperventilation lowers PaCO₂ but barely raises oxygen stores.',
      'Follow SpO₂ down the oxyhaemoglobin dissociation curve during apnea.',
      'Understand why the urge to breathe tracks CO₂, not O₂.',
    ],
    takeaways: [
      'Hypocapnia delays the CO₂-driven urge to breathe, so the hold lasts longer.',
      'SpO₂ holds steady, then falls fast once PaO₂ reaches the steep part of the curve.',
      'Oxygen can run out before the urge to breathe arrives, which causes blackout without warning.',
    ],
    duration: 300,
    speed: 2,
    timeNote: '2× speed',
    keyframes: [
      { t: 0, inputs: { breathing: 'normal' }, title: 'Seated, on land', body: 'Baseline.' },
      {
        t: 20,
        inputs: { breathing: 'hyper' },
        title: 'Thirty power breaths',
        body: 'Deep, fast breathing barely adds oxygen, since blood is already near full. What it does is blow off CO₂, and CO₂ is what normally makes you want to breathe.',
        focus: 'lungs',
      },
      {
        t: 80,
        inputs: { breathing: 'exhale-hold' },
        title: 'Exhale and hold',
        body: 'The dive reflex slows your heart and the spleen squeezes out extra red blood cells. CO₂ starts from so low that the urge to breathe stays quiet.',
        focus: 'spleen',
      },
      {
        t: 150,
        title: 'The silent drop',
        body: 'Oxygen saturation is falling fast, but CO₂ still hasn’t reached the level that sounds the alarm. In water, this is how people black out without warning.',
        focus: 'brain',
      },
      {
        t: 200,
        inputs: { breathing: 'normal' },
        title: 'Recovery breath',
        body: 'One breath and saturation rebounds within seconds.',
        focus: 'lungs',
      },
    ],
    verdict: {
      grade: 'mixed',
      headline: 'Interesting physiology, real risk near water.',
      claims: [
        {
          claim: 'Long holds prove your blood is super-oxygenated',
          reality: 'You hold longer because CO₂ starts low, not because you stored more oxygen. Saturation can fall well below 80% without any warning.',
          grade: 'hype',
        },
        {
          claim: 'It trains your stress response',
          reality: 'Small studies of combined breathing and cold training show changes in immune and stress markers, but larger, longer trials are lacking.',
          grade: 'mixed',
        },
      ],
    },
    safety: 'Never do breath holds in or near water, in the bath, or while driving. Hyperventilating before a hold causes shallow-water blackout.',
    sources: [
      {
        label: 'Kox et al., PNAS 2014',
        title: 'Voluntary activation of the sympathetic nervous system and attenuation of the innate immune response in humans',
      },
    ],
  },
  {
    id: 'altitude',
    name: 'Hypobaric hypoxia',
    system: 'Respiratory',
    blurb: 'Ascent from sea level to 8,849 m without supplemental oxygen.',
    objectives: [
      'Work out inspired PO₂ from barometric pressure.',
      'Describe the hypoxic ventilatory response and the hypocapnia it causes.',
      'Compare acute exposure with acclimatization.',
    ],
    takeaways: [
      'Barometric pressure falls exponentially with height; at the summit inspired PO₂ is under a third of sea level.',
      'Hyperventilation raises alveolar PO₂ at the cost of respiratory alkalosis.',
      'Over weeks, renal bicarbonate loss and more red cells restore part of the reserve.',
    ],
    duration: 960,
    speed: 4,
    timeNote: 'Weeks of acclimatization compressed into minutes',
    keyframes: [
      { t: 0, inputs: { altitudeM: 0, acclimatized: false }, title: 'Sea level', body: 'Air pressure 760 mmHg; oxygen saturation about 97%.' },
      {
        t: 60,
        inputs: { altitudeM: 3440 },
        title: 'Namche Bazaar, 3,440 m',
        body: 'Each breath carries a third less oxygen. Breathing and heart rate rise to make up for it.',
        focus: 'lungs',
      },
      {
        t: 220,
        inputs: { altitudeM: 5364, acclimatized: true },
        title: 'Base camp, 5,364 m, after weeks',
        body: 'Acclimatized: the kidneys have shed bicarbonate so you can breathe harder without making your blood too alkaline, and the body is making more red cells.',
        focus: 'kidneys',
      },
      {
        t: 440,
        inputs: { altitudeM: 7162 },
        title: 'Camp 3, 7,162 m',
        body: 'Saturation drops into the 70s at rest. Every step takes several breaths.',
        focus: 'heart',
      },
      {
        t: 640,
        inputs: { altitudeM: 8849 },
        title: 'Summit, 8,849 m',
        body: 'Air pressure is a third of sea level. Blood samples taken near here measured some of the lowest oxygen levels ever recorded in healthy people. The brain is running on the edge.',
        focus: 'brain',
      },
      {
        t: 800,
        inputs: { altitudeM: 5364 },
        title: 'Descend',
        body: 'Going down is the treatment for every altitude illness.',
        focus: 'lungs',
      },
    ],
    verdict: {
      grade: 'hype',
      headline: 'Altitude changes your blood. Training masks don’t.',
      claims: [
        {
          claim: 'Training masks simulate altitude',
          reality: 'They make breathing harder but don’t lower the oxygen pressure you breathe. In a six-week study, mask users improved about as much as people training without one.',
          grade: 'hype',
        },
        {
          claim: 'Living high, training low boosts endurance',
          reality: 'Living at altitude while training lower raised red cell mass and race performance in runners.',
          grade: 'promising',
        },
      ],
    },
    safety: 'Altitude sickness can kill. Ascend gradually and descend if symptoms worsen.',
    sources: [
      {
        label: 'Grocott et al., N Engl J Med 2009',
        title: 'Arterial blood gases and oxygen content in climbers on Mount Everest',
      },
      {
        label: 'Porcari et al., J Sports Sci Med 2016',
        title: 'Effect of wearing the elevation training mask on aerobic capacity, lung function, and hematological variables',
      },
      {
        label: 'Levine & Stray-Gundersen, J Appl Physiol 1997',
        title: 'Living high-training low: effect of moderate-altitude acclimatization with low-altitude training on performance',
      },
    ],
  },
]

export function protocolById(id: string) {
  return PROTOCOLS.find((p) => p.id === id)
}
