// The brain, broken into the pieces a neuroanatomy course asks you to find.
// Each region is one merged mesh in the model, built from the Allen Human
// Reference Atlas parcels listed in scripts/extract-body.ts.

export type BrainRegionId =
  | 'frontal'
  | 'parietal'
  | 'temporal'
  | 'occipital'
  | 'insula'
  | 'cingulate'
  | 'cerebellum'
  | 'brainstem'
  | 'thalamus'
  | 'hypothalamus'
  | 'hippocampus'
  | 'amygdala'
  | 'basalGanglia'
  | 'corpusCallosum'
  | 'ventricles'

export interface BrainRegion {
  id: BrainRegionId
  name: string
  /** Where it sits, for the index. */
  division: 'Cerebral cortex' | 'Deep structures' | 'Brainstem and cerebellum' | 'Fluid spaces'
  /** What it does, in one line. */
  role: string
  about: string
  /** What goes wrong when it is damaged: the way most people first learn a region. */
  lesion: string
  /** Hex colour, so each region reads as itself under the hologram shader. */
  color: string
}

export const BRAIN_REGIONS: BrainRegion[] = [
  {
    id: 'frontal',
    name: 'Frontal lobe',
    division: 'Cerebral cortex',
    role: 'Movement, planning, judgement',
    about:
      'Everything in front of the central sulcus. The precentral gyrus at its back edge is the primary motor cortex, laid out as a homunculus with the face lowest and the leg over the midline. In front of that sits the prefrontal cortex, which holds a plan in mind and suppresses the obvious wrong answer.',
    lesion:
      'A stroke here gives contralateral weakness. Damage further forward changes personality and planning rather than strength, which is why frontal injury is so easily missed.',
    color: '#7fb6ff',
  },
  {
    id: 'parietal',
    name: 'Parietal lobe',
    division: 'Cerebral cortex',
    role: 'Touch, position, spatial attention',
    about:
      'The postcentral gyrus is the primary somatosensory cortex, mapped the same way as the motor strip beside it. Behind it, association cortex binds touch, vision and proprioception into a sense of where the body is and where things are around it.',
    lesion:
      'Right-sided damage causes neglect: the patient does not look at, dress or acknowledge their left side, and often denies anything is wrong.',
    color: '#8fe3c8',
  },
  {
    id: 'temporal',
    name: 'Temporal lobe',
    division: 'Cerebral cortex',
    role: 'Hearing, language, memory',
    about:
      "Heschl's gyrus on its upper surface is the primary auditory cortex. Just behind it, in the dominant hemisphere, Wernicke's area turns sound into meaning. The medial surface wraps around the hippocampus and amygdala.",
    lesion:
      'Damage to Wernicke\'s area gives fluent speech that carries no meaning, with no awareness that anything is wrong. It is also the commonest origin of focal epilepsy.',
    color: '#f0b67f',
  },
  {
    id: 'occipital',
    name: 'Occipital lobe',
    division: 'Cerebral cortex',
    role: 'Vision',
    about:
      'Almost entirely visual. The primary visual cortex lines the calcarine sulcus, with the upper visual field below it and the lower field above, and the macula taking up a disproportionate share at the occipital pole.',
    lesion:
      'A posterior cerebral artery stroke takes the opposite half of the visual field from both eyes, usually sparing central vision because the pole has a second blood supply.',
    color: '#c79bf0',
  },
  {
    id: 'insula',
    name: 'Insula',
    division: 'Cerebral cortex',
    role: 'Internal sensation, taste, disgust',
    about:
      'Buried under the frontal, parietal and temporal opercula. It receives the body\'s internal state — blood pressure, gut, temperature, air hunger — and is where that becomes a feeling rather than a reflex.',
    lesion: 'Stroke here can blunt the awareness of breathlessness or chest pain, and can trigger arrhythmias.',
    color: '#ffa0b4',
  },
  {
    id: 'cingulate',
    name: 'Cingulate cortex',
    division: 'Cerebral cortex',
    role: 'Conflict, motivation, pain affect',
    about:
      'An arc of cortex wrapped over the corpus callosum. The anterior part registers conflict and error and drives effort; it is also where the unpleasantness of pain is felt, separately from where the pain is.',
    lesion: 'Damage can produce akinetic mutism: a patient who is awake and alert but initiates nothing at all.',
    color: '#ffd081',
  },
  {
    id: 'cerebellum',
    name: 'Cerebellum',
    division: 'Brainstem and cerebellum',
    role: 'Coordination and timing',
    about:
      'Holds more neurons than the rest of the brain together. It compares the movement that was intended with the movement that happened and corrects the difference, which is what makes a reach smooth rather than a series of corrections.',
    lesion:
      'Signs are on the same side as the damage, not the opposite: an intention tremor, past-pointing, and a wide unsteady gait that does not improve when the eyes are open.',
    color: '#9fd8e8',
  },
  {
    id: 'brainstem',
    name: 'Brainstem',
    division: 'Brainstem and cerebellum',
    role: 'Breathing, circulation, consciousness',
    about:
      'Midbrain, pons and medulla. Every signal between brain and body passes through it, ten of the twelve cranial nerves leave from it, and the medulla holds the respiratory and cardiovascular centres that set the rate on the monitor.',
    lesion:
      'Tiny lesions here are catastrophic because so much is packed together. Damage to the reticular formation causes coma; damage to the medulla stops breathing.',
    color: '#c0c8d8',
  },
  {
    id: 'thalamus',
    name: 'Thalamus',
    division: 'Deep structures',
    role: 'Relay to the cortex',
    about:
      'Nearly everything heading for the cortex changes neurons here first — vision through the lateral geniculate, hearing through the medial geniculate, body sensation through the ventral posterior nuclei. Smell is the one exception.',
    lesion: 'A thalamic stroke can cause dense sensory loss on the opposite side, often followed by relentless burning pain.',
    color: '#ffb36b',
  },
  {
    id: 'hypothalamus',
    name: 'Hypothalamus',
    division: 'Deep structures',
    role: 'The body\'s set points',
    about:
      'Smaller than a thumbnail, and the reason the numbers on the monitor sit where they do. It holds the set points for temperature, fluid balance, hunger and the day-night cycle, and controls the pituitary below it.',
    lesion: 'Damage disrupts temperature control, thirst and sleep, and can cause sudden diabetes insipidus.',
    color: '#ff8fa8',
  },
  {
    id: 'hippocampus',
    name: 'Hippocampus',
    division: 'Deep structures',
    role: 'Laying down new memory',
    about:
      'A curled sheet of cortex in the medial temporal lobe. It binds the parts of an experience together long enough for the cortex to store them, so it is needed to form memories but not to keep old ones.',
    lesion:
      'Losing both sides leaves the patient unable to form any new memory while childhood is perfectly intact. It is also the first region to go in Alzheimer\'s disease.',
    color: '#b3e68f',
  },
  {
    id: 'amygdala',
    name: 'Amygdala',
    division: 'Deep structures',
    role: 'Threat and emotional salience',
    about:
      'Sits just in front of the hippocampus. It tags what matters, especially what is dangerous, and reaches the hypothalamus and brainstem fast enough to raise heart rate and blood pressure before the cortex has identified what the threat was.',
    lesion: 'Bilateral damage removes the fear response: faces and threats stop registering as frightening.',
    color: '#ff9f6b',
  },
  {
    id: 'basalGanglia',
    name: 'Basal ganglia',
    division: 'Deep structures',
    role: 'Starting and stopping movement',
    about:
      'Caudate, putamen and globus pallidus, with the subthalamic nucleus and substantia nigra. Loops through them release the movements you want and hold back the ones you do not, with dopamine setting the balance.',
    lesion:
      'Losing dopamine gives Parkinson\'s disease: slow, stiff, hard to start. Losing the opposite side of the loop gives the involuntary movements of Huntington\'s.',
    color: '#d4a0ff',
  },
  {
    id: 'corpusCallosum',
    name: 'Corpus callosum',
    division: 'Deep structures',
    role: 'The bridge between hemispheres',
    about:
      'Around 200 million axons connecting matching points in the two hemispheres, so that what one side sees or feels is available to the other.',
    lesion:
      'Cutting it for epilepsy produces the split-brain findings: an object shown to the left visual field can be picked out by the left hand but not named.',
    color: '#e8e2d2',
  },
  {
    id: 'ventricles',
    name: 'Ventricles',
    division: 'Fluid spaces',
    role: 'Cerebrospinal fluid',
    about:
      'Two lateral ventricles drain into the third, then down the aqueduct into the fourth and out around the brain and cord. About 500 mL of fluid is made and reabsorbed every day in a space that only holds 150.',
    lesion:
      'Block the aqueduct and pressure rises behind it: hydrocephalus. In an adult skull that is a surgical emergency within hours.',
    color: '#6fd3f0',
  },
]

export const BRAIN_BY_ID = Object.fromEntries(BRAIN_REGIONS.map((r) => [r.id, r])) as Record<BrainRegionId, BrainRegion>

export const BRAIN_DIVISIONS: BrainRegion['division'][] = [
  'Cerebral cortex',
  'Deep structures',
  'Brainstem and cerebellum',
  'Fluid spaces',
]
