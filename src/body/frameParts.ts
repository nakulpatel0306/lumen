// The skeleton and the muscles: the parts of the body that hold it up and move
// it. Each entry is one merged mesh in public/frame.glb, built by
// scripts/extract-frame.ts from BodyParts3D.

export type FramePartId =
  | 'skull'
  | 'mandible'
  | 'spine'
  | 'ribs'
  | 'sternum'
  | 'shoulderGirdle'
  | 'humerus'
  | 'forearmBones'
  | 'hand'
  | 'pelvis'
  | 'femur'
  | 'shinBones'
  | 'foot'
  | 'trapezius'
  | 'erectorSpinae'
  | 'pectoralis'
  | 'abdominals'
  | 'intercostals'
  | 'diaphragm'
  | 'neckMuscles'
  | 'deltoid'
  | 'rotatorCuff'
  | 'biceps'
  | 'triceps'
  | 'forearmMuscles'
  | 'glutes'
  | 'hipFlexors'
  | 'quadriceps'
  | 'hamstrings'
  | 'adductors'
  | 'calf'
  | 'shinMuscles'

export type FrameKind = 'bone' | 'muscle'

export interface FramePart {
  id: FramePartId
  kind: FrameKind
  name: string
  /** Where it belongs, for the index. */
  group: string
  /** What it does, in one line. */
  role: string
  about: string
  /** The clinically useful detail: what breaks, what it tells you. */
  note: string
}

export const FRAME_PARTS: FramePart[] = [
  // ----------------------------------------------------------------- bones
  {
    id: 'skull',
    kind: 'bone',
    name: 'Skull',
    group: 'Head and spine',
    role: 'Houses the brain',
    about:
      'Twenty-two bones, all but the mandible locked together at sutures. The vault protects the brain; the base is pierced by the foramina that every cranial nerve and the great vessels pass through.',
    note: 'The temporal bone is the thinnest part of the vault, and the middle meningeal artery runs right behind it: a blow there causes the classic extradural haematoma with a lucid interval.',
  },
  {
    id: 'mandible',
    kind: 'bone',
    name: 'Mandible',
    group: 'Head and spine',
    role: 'The jaw',
    about:
      'The only mobile bone of the skull, hinged at the temporomandibular joint in front of each ear. It carries the lower teeth and the inferior alveolar nerve runs through its body.',
    note: 'Because it is a ring, it usually breaks in two places: a visible fracture on one side means looking hard at the other.',
  },
  {
    id: 'spine',
    kind: 'bone',
    name: 'Vertebral column',
    group: 'Head and spine',
    role: 'The central support',
    about:
      'Seven cervical, twelve thoracic, five lumbar vertebrae, then the fused sacrum and coccyx, with a disc between each pair. Its curves act as a spring, and the canal through it carries the spinal cord.',
    note: 'The cord itself ends around L1, so a lumbar puncture below that meets only nerve roots, which float out of the needle\'s way.',
  },
  {
    id: 'ribs',
    kind: 'bone',
    name: 'Ribs',
    group: 'Chest',
    role: 'Protects and pumps the chest',
    about:
      'Twelve pairs, each hinged at the spine behind and most joined to the sternum in front by cartilage. They swing up and out with each breath, which is what makes the chest bigger.',
    note: 'A segment broken in two places moves the wrong way with each breath — a flail chest — and the underlying lung bruise is usually the bigger problem.',
  },
  {
    id: 'sternum',
    kind: 'bone',
    name: 'Sternum',
    group: 'Chest',
    role: 'The front of the chest',
    about:
      'Manubrium, body and xiphoid process. The angle where the first two meet is the landmark for the second rib, and it lines up with the carina and the top of the heart.',
    note: 'Chest compressions go on the lower half of the body of the sternum, deep enough to squeeze the heart against the spine behind it.',
  },
  {
    id: 'shoulderGirdle',
    kind: 'bone',
    name: 'Clavicle and scapula',
    group: 'Arm',
    role: 'Hangs the arm on the trunk',
    about:
      'The scapula floats on muscle against the back of the chest, and the clavicle is the only bony strut linking the arm to the skeleton. That arrangement buys the shoulder its enormous range.',
    note: 'The clavicle is the most commonly broken bone in the body, usually at the junction of its middle and outer thirds.',
  },
  {
    id: 'humerus',
    kind: 'bone',
    name: 'Humerus',
    group: 'Arm',
    role: 'The upper arm',
    about:
      'Its ball-shaped head sits in the shallow glenoid, which is why the shoulder trades stability for movement, and its lower end forms the elbow with the radius and ulna.',
    note: 'The radial nerve spirals around the back of the shaft: a mid-shaft fracture classically leaves a wrist drop.',
  },
  {
    id: 'forearmBones',
    kind: 'bone',
    name: 'Radius and ulna',
    group: 'Arm',
    role: 'Turns the hand over',
    about:
      'The ulna is the stable one at the elbow; the radius carries the wrist and rolls over the ulna to turn the palm up and down.',
    note: 'A fall on an outstretched hand usually breaks the lower radius: a Colles fracture, with the classic dinner-fork deformity.',
  },
  {
    id: 'hand',
    kind: 'bone',
    name: 'Wrist and hand',
    group: 'Arm',
    role: 'Grip and manipulation',
    about:
      'Eight carpal bones in two rows, five metacarpals, and fourteen phalanges. A quarter of the body\'s bones are in the two hands.',
    note: 'The scaphoid is the one to worry about: its blood supply enters from the far end, so a missed fracture can kill the bone.',
  },
  {
    id: 'pelvis',
    kind: 'bone',
    name: 'Pelvis',
    group: 'Leg',
    role: 'Carries weight into the legs',
    about:
      'Two hip bones joined to the sacrum behind and to each other in front, forming a ring that transfers the weight of the upper body into the hip joints.',
    note: 'Because it is a ring it breaks in at least two places, and the veins lining it can bleed several litres into the pelvis without anything showing outside.',
  },
  {
    id: 'femur',
    kind: 'bone',
    name: 'Femur and patella',
    group: 'Leg',
    role: 'The thigh',
    about:
      'The longest and strongest bone in the body, angled inward from hip to knee. The patella sits in the quadriceps tendon and lengthens its lever over the knee.',
    note: 'A fractured neck of femur is one of the commonest reasons an older person comes to hospital; the leg looks short and turned outward.',
  },
  {
    id: 'shinBones',
    kind: 'bone',
    name: 'Tibia and fibula',
    group: 'Leg',
    role: 'The lower leg',
    about:
      'The tibia takes essentially all the weight; the fibula is a strut for muscle attachment and makes the outer side of the ankle.',
    note: 'The tibia lies right under the skin at the front, so its fractures are often open ones.',
  },
  {
    id: 'foot',
    kind: 'bone',
    name: 'Ankle and foot',
    group: 'Leg',
    role: 'Takes the load, step by step',
    about:
      'Seven tarsal bones, five metatarsals and fourteen phalanges, arched so the foot acts as both a shock absorber on landing and a rigid lever at push-off.',
    note: 'The calcaneus breaks in falls from height, and the force carries on up: always look at the spine as well.',
  },

  // ---------------------------------------------------------------- muscles
  {
    id: 'trapezius',
    kind: 'muscle',
    name: 'Trapezius',
    group: 'Back and neck',
    role: 'Shrugs and steadies the shoulder',
    about:
      'A broad diamond from the skull and spine out to the shoulder blade. Its upper fibres lift the shoulder, the middle ones pull it back, the lower ones pull it down.',
    note: 'It is supplied by the accessory nerve, which runs superficially in the neck and is easily injured during surgery there.',
  },
  {
    id: 'erectorSpinae',
    kind: 'muscle',
    name: 'Erector spinae',
    group: 'Back and neck',
    role: 'Holds the spine upright',
    about:
      'Three columns running the length of the back. They work almost continuously against gravity, and they are what lower you under control when you bend forward.',
    note: 'Most acute low back pain is a strain here, and the single best treatment is to keep moving rather than rest.',
  },
  {
    id: 'neckMuscles',
    kind: 'muscle',
    name: 'Neck muscles',
    group: 'Back and neck',
    role: 'Turns the head, lifts the chest',
    about:
      'Sternocleidomastoid turns the head to the opposite side; the scalenes lift the first two ribs. Both become accessory muscles of breathing when the effort is hard enough.',
    note: 'Watching them work is a bedside sign of respiratory distress, and it carries more weight than any single number on the monitor.',
  },
  {
    id: 'pectoralis',
    kind: 'muscle',
    name: 'Pectoralis',
    group: 'Chest and abdomen',
    role: 'Pulls the arm across the body',
    about:
      'Pectoralis major fans from the clavicle, sternum and ribs onto the humerus; pectoralis minor underneath pulls the shoulder blade forward and down.',
    note: 'With the arms braced it works in reverse and lifts the ribs, which is why a breathless patient leans on their elbows.',
  },
  {
    id: 'intercostals',
    kind: 'muscle',
    name: 'Intercostals',
    group: 'Chest and abdomen',
    role: 'Moves the rib cage',
    about:
      'Two layers between every pair of ribs, running in opposite directions. The outer layer lifts the ribs to breathe in; the inner layer pulls them down for a forced breath out.',
    note: 'The nerve and vessels run in a groove under each rib, which is why a chest drain goes in just above a rib, never below.',
  },
  {
    id: 'diaphragm',
    kind: 'muscle',
    name: 'Diaphragm',
    group: 'Chest and abdomen',
    role: 'The main breathing muscle',
    about:
      'A dome of muscle separating chest from abdomen. It flattens as it contracts, dropping the pressure in the chest and drawing air in: around three quarters of a quiet breath.',
    note: 'It is supplied by the phrenic nerve from C3, C4 and C5 — three, four and five keep the diaphragm alive — so a high cervical injury stops breathing.',
  },
  {
    id: 'abdominals',
    kind: 'muscle',
    name: 'Abdominal wall',
    group: 'Chest and abdomen',
    role: 'Bends, braces and pushes',
    about:
      'Rectus abdominis down the front with the obliques and transversus wrapping around it. Together they flex and twist the trunk and raise the pressure inside the abdomen.',
    note: 'That pressure is what drives a cough, a vomit and the final stage of labour, and it is why a weak abdominal wall makes a cough ineffective.',
  },
  {
    id: 'deltoid',
    kind: 'muscle',
    name: 'Deltoid',
    group: 'Arm',
    role: 'Lifts the arm',
    about:
      'Caps the shoulder in three parts: the front raises the arm forward, the middle out to the side, the back pulls it behind.',
    note: 'Its middle third is the standard site for an intramuscular vaccination, a safe distance below the axillary nerve.',
  },
  {
    id: 'rotatorCuff',
    kind: 'muscle',
    name: 'Rotator cuff',
    group: 'Arm',
    role: 'Holds the shoulder together',
    about:
      'Four muscles — supraspinatus, infraspinatus, teres minor and subscapularis — that pull the head of the humerus into its socket so the larger muscles have something to work against.',
    note: 'Supraspinatus is squeezed under the acromion: the commonest cause of a painful arc between 60 and 120 degrees of lifting.',
  },
  {
    id: 'biceps',
    kind: 'muscle',
    name: 'Biceps and brachialis',
    group: 'Arm',
    role: 'Bends the elbow',
    about:
      'Brachialis does most of the bending; biceps adds to it and is the strongest supinator, turning the palm up.',
    note: 'The biceps reflex tests the C5 and C6 nerve roots.',
  },
  {
    id: 'triceps',
    kind: 'muscle',
    name: 'Triceps',
    group: 'Arm',
    role: 'Straightens the elbow',
    about: 'Three heads at the back of the arm, one of which crosses the shoulder as well, all converging on the olecranon.',
    note: 'The triceps reflex tests C7, and it is the muscle that pushes a body up out of a chair.',
  },
  {
    id: 'forearmMuscles',
    kind: 'muscle',
    name: 'Forearm muscles',
    group: 'Arm',
    role: 'Works the wrist and fingers',
    about:
      'Flexors on the palm side, extensors on the back, with long tendons running into the hand. The fingers are moved almost entirely from the forearm, which is what keeps them slim enough to be useful.',
    note: 'Swelling inside the forearm\'s tight compartments after a fracture is a surgical emergency: pain on passively stretching the fingers is the earliest sign.',
  },
  {
    id: 'glutes',
    kind: 'muscle',
    name: 'Gluteal muscles',
    group: 'Leg',
    role: 'Extends the hip, steadies the pelvis',
    about:
      'Gluteus maximus drives the hip straight when climbing or sprinting. Medius and minimus on the side hold the pelvis level every time the other foot leaves the ground.',
    note: 'If gluteus medius fails, the pelvis drops on the unsupported side: a positive Trendelenburg sign.',
  },
  {
    id: 'hipFlexors',
    kind: 'muscle',
    name: 'Hip flexors',
    group: 'Leg',
    role: 'Lifts the thigh',
    about:
      'Psoas major runs from the lumbar spine over the pelvic brim to the femur, joined by iliacus. Sartorius crosses the thigh to the inner knee.',
    note: 'Because psoas touches the spine, an abscess there can track down it and appear as a lump in the groin.',
  },
  {
    id: 'quadriceps',
    kind: 'muscle',
    name: 'Quadriceps',
    group: 'Leg',
    role: 'Straightens the knee',
    about:
      'Four heads converging on the patellar tendon. Rectus femoris crosses the hip as well, so it both lifts the thigh and straightens the knee.',
    note: 'It wastes within days of a knee injury or any bed rest, and the knee jerk it produces tests L3 and L4.',
  },
  {
    id: 'hamstrings',
    kind: 'muscle',
    name: 'Hamstrings',
    group: 'Leg',
    role: 'Bends the knee, extends the hip',
    about:
      'Three muscles from the sitting bone to below the knee. They cross two joints, which is why they are stretched hardest and torn most often at speed.',
    note: 'The classic sprinting tear happens late in the swing phase, while the muscle is lengthening under load.',
  },
  {
    id: 'adductors',
    kind: 'muscle',
    name: 'Adductors',
    group: 'Leg',
    role: 'Pulls the legs together',
    about: 'A group on the inner thigh running from the pubis to the length of the femur, with gracilis reaching past the knee.',
    note: 'Groin strain in footballers is usually adductor longus, right at its tendon on the pubic bone.',
  },
  {
    id: 'calf',
    kind: 'muscle',
    name: 'Calf',
    group: 'Leg',
    role: 'Pushes off the ground',
    about:
      'Gastrocnemius over soleus, joining into the Achilles tendon. Squeezing them pumps blood up the deep veins, which is why standing still is harder on the circulation than walking.',
    note: 'That pump failing is part of why immobility causes deep vein thrombosis, and the deep veins here are where those clots usually start.',
  },
  {
    id: 'shinMuscles',
    kind: 'muscle',
    name: 'Shin muscles',
    group: 'Leg',
    role: 'Lifts the foot, holds the arch',
    about:
      'Tibialis anterior and the long toe extensors pull the foot up as the leg swings through; the peroneals on the outside turn the sole outward and hold the ankle steady.',
    note: 'A common peroneal nerve palsy at the neck of the fibula gives a foot drop and a high-stepping walk.',
  },
]

export const FRAME_BY_ID = Object.fromEntries(FRAME_PARTS.map((p) => [p.id, p])) as Record<FramePartId, FramePart>

export const BONE_GROUPS = ['Head and spine', 'Chest', 'Arm', 'Leg']
export const MUSCLE_GROUPS = ['Back and neck', 'Chest and abdomen', 'Arm', 'Leg']
