import type { OrganId } from '../body/organs'

export type Question =
  | { kind: 'find'; organ: OrganId; clue: string }
  | {
      kind: 'predict'
      prompt: string
      options: string[]
      answer: number
      why: string
      /** Protocol that demonstrates the answer. */
      protocolId: string
    }

// Clues describe function so finding the organ teaches what it does.
const FIND: Question[] = [
  { kind: 'find', organ: 'liver', clue: 'Clears alcohol at a fixed rate of about one drink an hour.' },
  { kind: 'find', organ: 'kidneys', clue: 'Filters about 180 litres of plasma a day.' },
  { kind: 'find', organ: 'spleen', clue: 'Squeezes out extra red cells when you hold your breath.' },
  { kind: 'find', organ: 'pancreas', clue: 'Makes insulin and glucagon.' },
  { kind: 'find', organ: 'heart', clue: 'Pushes about 5 litres of blood a minute at rest.' },
  { kind: 'find', organ: 'lungs', clue: 'All of your blood passes through here on every lap.' },
  { kind: 'find', organ: 'stomach', clue: 'Churns food with acid and lets it out slowly.' },
  { kind: 'find', organ: 'brain', clue: 'Holds its blood flow steady unless CO₂ drops.' },
  { kind: 'find', organ: 'intestines', clue: 'Where most caffeine and alcohol actually get absorbed.' },
  { kind: 'find', organ: 'bladder', clue: 'Fills faster when alcohol switches off vasopressin.' },
]

const PREDICT: Question[] = [
  {
    kind: 'predict',
    prompt: 'You step into 10 °C water. What happens to your breathing in the first 30 seconds?',
    options: ['It slows to save oxygen', 'You gasp and breathe several times faster', 'Nothing until your core cools'],
    answer: 1,
    why: 'Cold receptors in the skin trigger the cold shock response: a gasp and hyperventilation, strongest in the first minute.',
    protocolId: 'cold-plunge',
  },
  {
    kind: 'predict',
    prompt: 'Twenty minutes in an 80 °C sauna. What does your diastolic blood pressure do?',
    options: ['Rises sharply', 'Stays the same', 'Falls'],
    answer: 2,
    why: 'Skin blood vessels open wide to shed heat, lowering resistance, so diastolic pressure falls while the heart speeds up.',
    protocolId: 'sauna',
  },
  {
    kind: 'predict',
    prompt: 'During a maximal sprint, roughly what share of the heart’s output goes to working muscle?',
    options: ['About 20%', 'About 50%', 'Around 80%'],
    answer: 2,
    why: 'Muscle takes about 15–20% at rest and up to 80–85% at maximal effort, mostly by borrowing from the gut and kidneys.',
    protocolId: 'sprints',
  },
  {
    kind: 'predict',
    prompt: 'After a double espresso at 2 pm, how much caffeine is left at 11 pm?',
    options: ['None, it’s gone in a few hours', 'Roughly a quarter', 'More than it peaked at'],
    answer: 1,
    why: 'Caffeine’s half-life is about five hours, so nine hours later roughly a quarter is still circulating.',
    protocolId: 'espresso',
  },
  {
    kind: 'predict',
    prompt: 'Why can you hold your breath much longer after 30 fast, deep breaths?',
    options: ['Your blood stores extra oxygen', 'CO₂ starts low, so the urge to breathe comes late', 'Your lungs stretch bigger'],
    answer: 1,
    why: 'Blood is already near fully saturated. Overbreathing blows off CO₂, the main trigger for breathing, so oxygen can fall dangerously before the alarm sounds.',
    protocolId: 'breath-hold',
  },
  {
    kind: 'predict',
    prompt: 'On the summit of Everest, what is a climber’s oxygen saturation likely to be without bottled oxygen?',
    options: ['Around 95%', 'Around 80%', 'Around 50–60%'],
    answer: 2,
    why: 'Blood samples taken near the summit measured arterial oxygen pressures around 25 mmHg, which corresponds to saturation near half.',
    protocolId: 'altitude',
  },
  {
    kind: 'predict',
    prompt: 'You’ve had two drinks. Which speeds up how fast your blood alcohol falls?',
    options: ['A strong coffee', 'A cold shower', 'Nothing, the liver works at a fixed rate'],
    answer: 2,
    why: 'Liver enzymes are saturated at normal drinking levels, so clearance is roughly constant, about one standard drink an hour.',
    protocolId: 'two-drinks',
  },
  {
    kind: 'predict',
    prompt: 'Forty minutes into a steady zone 2 run at the same pace, your heart rate…',
    options: ['Creeps upward', 'Drops as you warm up', 'Stays exactly flat'],
    answer: 0,
    why: 'Cardiac drift: as the core warms and sweat costs blood volume, stroke volume falls and heart rate rises to compensate.',
    protocolId: 'zone-2',
  },
]

function shuffle<T>(items: T[]) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Ten questions, alternating finding and predicting so the round has rhythm. */
export function newRound(): Question[] {
  const find = shuffle(FIND).slice(0, 5)
  const predict = shuffle(PREDICT).slice(0, 5)
  return find.flatMap((q, i) => [q, predict[i]])
}
