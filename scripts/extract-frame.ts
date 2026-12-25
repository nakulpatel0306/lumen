// Builds Lumen's skeleton and muscle layers from BodyParts3D, which covers the
// whole body where the Human Reference Atlas stops at the trunk.
//
// BodyParts3D is a different person in a different frame: millimetres, z up,
// +x the subject's left, -y anterior. Everything below converts that into
// Lumen's male reference frame and then fits each limb separately, because the
// two subjects stand with their arms at different angles.
//
//   curl -LO https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip
//   unzip isa_BP3D_4.0_obj_99.zip -d bp3d
//   curl -LO https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_element_parts.txt
//   bun scripts/extract-frame.ts bp3d/isa_BP3D_4.0_obj_99 isa_element_parts.txt public/frame.glb
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { simplifyPrimitive, weld, meshopt, prune, dedup } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { mat4, vec3 } from 'gl-matrix'

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])

const [dir, partsFile, out] = process.argv.slice(2)

interface Mesh {
  positions: number[]
  indices: number[]
}

/** One OBJ file, already in Lumen's axes but still in the BodyParts3D frame. */
interface Piece {
  /** Every anatomical name this element is filed under, lowercased. */
  names: string[]
  mesh: Mesh
}

function readObj(path: string): Mesh {
  const positions: number[] = []
  const indices: number[] = []
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    if (line.startsWith('v ')) {
      const [x, y, z] = line.slice(2).trim().split(/\s+/).map(Number)
      // mm, z up, -y anterior -> metres, y up, +z anterior.
      positions.push(x! / 1000, z! / 1000, -y! / 1000)
    } else if (line.startsWith('f ')) {
      const face = line
        .slice(2)
        .trim()
        .split(/\s+/)
        .map((v) => parseInt(v.split('/')[0]!, 10) - 1)
      for (let i = 2; i < face.length; i++) indices.push(face[0]!, face[i - 1]!, face[i]!)
    }
  }
  return { positions, indices }
}

// One element belongs to several concepts at once — a mesh filed as "left
// femur" is also "femur" and "bone of lower limb" — so every name is kept and a
// group matches if any of them matches.
const namesById = new Map<string, string[]>()
for (const line of readFileSync(partsFile, 'utf8').split('\n').slice(1)) {
  const [, name, file] = line.split('\t')
  if (!file || !name) continue
  const key = file.trim()
  const list = namesById.get(key) ?? []
  list.push(name.trim().toLowerCase())
  namesById.set(key, list)
}

const pieces: Piece[] = []
for (const file of readdirSync(dir)) {
  if (!file.endsWith('.obj')) continue
  const names = namesById.get(file.replace('.obj', ''))
  if (!names) continue
  pieces.push({ names, mesh: readObj(join(dir, file)) })
}
console.log('pieces', pieces.length)

// --- groups -----------------------------------------------------------------

type Side = 'L' | 'R' | null
type Limb = 'torso' | 'armL' | 'armR' | 'legL' | 'legR'

interface GroupDef {
  /** Output mesh name. */
  id: string
  /** Matches the BodyParts3D English name. */
  match: RegExp
  limb: Limb | ((names: string[]) => Limb)
  tris: number
  kind: 'bone' | 'muscle'
}

const side = (names: string[]): Side =>
  names.some((n) => /\bleft\b/.test(n)) ? 'L' : names.some((n) => /\bright\b/.test(n)) ? 'R' : null
const armOf = (names: string[]): Limb => (side(names) === 'R' ? 'armR' : 'armL')
const legOf = (names: string[]): Limb => (side(names) === 'R' ? 'legR' : 'legL')

const GROUPS: GroupDef[] = [
  // --- bones ---
  { id: 'skull', match: /^(frontal|parietal|occipital|temporal|sphenoid|ethmoid|nasal|lacrimal|zygomatic|palatine|vomer|maxilla|inferior nasal concha)\b.*bone$|^(maxilla|vomer|sphenoid bone|ethmoid bone)$|skull/, limb: 'torso', tris: 26000, kind: 'bone' },
  { id: 'mandible', match: /^mandible$|^(left|right) mandible/, limb: 'torso', tris: 5000, kind: 'bone' },
  { id: 'spine', match: /vertebra$|^sacrum$|^coccyx$|intervertebral disk|^hyoid bone$/, limb: 'torso', tris: 30000, kind: 'bone' },
  { id: 'ribs', match: /\brib$|costal cartilage/, limb: 'torso', tris: 22000, kind: 'bone' },
  { id: 'sternum', match: /^(body of sternum|manubrium|xiphoid process)$/, limb: 'torso', tris: 3000, kind: 'bone' },
  { id: 'shoulderGirdle', match: /\b(clavicle|scapula)$/, limb: armOf, tris: 10000, kind: 'bone' },
  { id: 'humerus', match: /\bhumerus$/, limb: armOf, tris: 8000, kind: 'bone' },
  { id: 'forearmBones', match: /\b(radius|ulna)$/, limb: armOf, tris: 9000, kind: 'bone' },
  { id: 'hand', match: /\b(scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate|metacarpal bone)$|phalanx of (left|right) (thumb|index finger|middle finger|ring finger|little finger)$/, limb: armOf, tris: 12000, kind: 'bone' },
  { id: 'pelvis', match: /\bhip bone$/, limb: 'torso', tris: 12000, kind: 'bone' },
  { id: 'femur', match: /\bfemur$|\bpatella$/, limb: legOf, tris: 9000, kind: 'bone' },
  { id: 'shinBones', match: /\b(tibia|fibula)$/, limb: legOf, tris: 9000, kind: 'bone' },
  { id: 'foot', match: /\b(calcaneus|talus|navicular bone|cuboid bone|cuneiform bone|metatarsal bone)$|phalanx of (left|right) (big|second|third|fourth|little) toe$/, limb: legOf, tris: 12000, kind: 'bone' },

  // --- muscles ---
  { id: 'trapezius', match: /part of (left|right) trapezius$|^(left|right) trapezius$/, limb: 'torso', tris: 7000, kind: 'muscle' },
  { id: 'erectorSpinae', match: /\b(iliocostalis|longissimus|spinalis|multifidus|semispinalis)\b/, limb: 'torso', tris: 9000, kind: 'muscle' },
  { id: 'pectoralis', match: /part of (left|right) pectoralis major$|pectoralis (major|minor)$/, limb: 'torso', tris: 6000, kind: 'muscle' },
  { id: 'abdominals', match: /\b(rectus abdominis|external oblique|internal oblique|transversus abdominis)$/, limb: 'torso', tris: 8000, kind: 'muscle' },
  { id: 'intercostals', match: /intercostal(is)?( muscle)?$|^(left|right) (external|internal) intercostal/, limb: 'torso', tris: 8000, kind: 'muscle' },
  { id: 'diaphragm', match: /^diaphragm$|crus of diaphragm/, limb: 'torso', tris: 5000, kind: 'muscle' },
  { id: 'neckMuscles', match: /\b(sternocleidomastoid|scalene|splenius|levator scapulae)\b/, limb: 'torso', tris: 6000, kind: 'muscle' },
  { id: 'deltoid', match: /part of (left|right) deltoid$|^(left|right) deltoid$/, limb: armOf, tris: 5000, kind: 'muscle' },
  { id: 'rotatorCuff', match: /\b(supraspinatus|infraspinatus|teres minor|subscapularis|teres major)$/, limb: armOf, tris: 6000, kind: 'muscle' },
  { id: 'biceps', match: /\b(biceps brachii|brachialis|coracobrachialis)$|head of (left |right )?biceps brachii$/, limb: armOf, tris: 5000, kind: 'muscle' },
  { id: 'triceps', match: /\b(triceps brachii|anconeus)$|head of (left |right )?triceps brachii$/, limb: armOf, tris: 5000, kind: 'muscle' },
  { id: 'forearmMuscles', match: /\b(brachioradialis|pronator teres|flexor carpi (radialis|ulnaris)|extensor carpi|flexor digitorum (superficialis|profundus)|extensor digitorum$|extensor digiti minimi|supinator|palmaris longus|abductor pollicis longus|extensor pollicis)\b/, limb: armOf, tris: 9000, kind: 'muscle' },
  { id: 'glutes', match: /\bgluteus (maximus|medius|minimus)$|\b(piriformis|obturator internus|tensor fasciae latae)$/, limb: legOf, tris: 7000, kind: 'muscle' },
  { id: 'hipFlexors', match: /\b(psoas major|psoas minor|iliacus|pectineus|sartorius)$/, limb: legOf, tris: 6000, kind: 'muscle' },
  { id: 'quadriceps', match: /\b(rectus femoris|vastus lateralis|vastus medialis|vastus intermedius)$/, limb: legOf, tris: 8000, kind: 'muscle' },
  { id: 'hamstrings', match: /\b(biceps femoris|semitendinosus|semimembranosus)$|head of (left|right) biceps femoris/, limb: legOf, tris: 7000, kind: 'muscle' },
  { id: 'adductors', match: /\badductor (longus|brevis|magnus)$|\bgracilis$/, limb: legOf, tris: 6000, kind: 'muscle' },
  { id: 'calf', match: /\b(gastrocnemius|soleus|plantaris)$|head of (left|right) gastrocnemius/, limb: legOf, tris: 7000, kind: 'muscle' },
  { id: 'shinMuscles', match: /\b(tibialis anterior|tibialis posterior|peroneus|fibularis|extensor hallucis|extensor digitorum longus|flexor hallucis)\b/, limb: legOf, tris: 7000, kind: 'muscle' },
]

// --- fitting ----------------------------------------------------------------

/**
 * Lumen's male reference frame, measured off the HRA body: the skin runs from
 * the floor to 1.824 m, and the limb landmarks come from the hand-traced
 * vessels in src/body/vessels.ts, which were drawn against that body.
 */
const HRA = {
  height: 1.824,
  /** L4, where the aorta divides, moved back off the vessel onto the vertebral body. */
  lumbar: vec3.fromValues(0, 0.187, -0.015),
  armL: { proximal: vec3.fromValues(0.115, 0.598, -0.002), distal: vec3.fromValues(0.496, 0.005, 0.04) },
  legL: { proximal: vec3.fromValues(0.095, 0.005, 0.0), distal: vec3.fromValues(0.2, -0.845, -0.03) },
}

function bounds(meshes: Mesh[]) {
  const min = vec3.fromValues(Infinity, Infinity, Infinity)
  const max = vec3.fromValues(-Infinity, -Infinity, -Infinity)
  for (const m of meshes)
    for (let i = 0; i < m.positions.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const v = m.positions[i + k]!
        if (v < min[k]!) min[k] = v
        if (v > max[k]!) max[k] = v
      }
  return { min, max }
}

function centroid(meshes: Mesh[]) {
  const sum = vec3.create()
  let n = 0
  for (const m of meshes)
    for (let i = 0; i < m.positions.length; i += 3) {
      sum[0] += m.positions[i]!
      sum[1] += m.positions[i + 1]!
      sum[2] += m.positions[i + 2]!
      n++
    }
  return vec3.scale(sum, sum, 1 / Math.max(n, 1))
}

const find = (re: RegExp) => pieces.filter((p) => p.names.some((n) => re.test(n))).map((p) => p.mesh)

/** The end of a bone, as the centroid of the vertices within `band` of its tip. */
function tip(meshes: Mesh[], axis: 0 | 1 | 2, end: 'min' | 'max', band = 0.02) {
  const b = bounds(meshes)
  const limit = end === 'max' ? b.max[axis]! - band : b.min[axis]! + band
  const sum = vec3.create()
  let n = 0
  for (const m of meshes)
    for (let i = 0; i < m.positions.length; i += 3) {
      const v = m.positions[i + axis]!
      if (end === 'max' ? v < limit : v > limit) continue
      sum[0] += m.positions[i]!
      sum[1] += m.positions[i + 1]!
      sum[2] += m.positions[i + 2]!
      n++
    }
  return vec3.scale(sum, sum, 1 / Math.max(n, 1))
}

// Global fit: match stature, then put the lumbar spine where Lumen's is.
const whole = pieces.map((p) => p.mesh)
const wholeBounds = bounds(whole)
const globalScale = HRA.height / (wholeBounds.max[1]! - wholeBounds.min[1]!)
const l4 = centroid(find(/^fourth lumbar vertebra$/))
const globalOffset = vec3.subtract(vec3.create(), HRA.lumbar, vec3.scale(vec3.create(), l4, globalScale))
console.log('global scale', globalScale.toFixed(4), 'offset', Array.from(globalOffset).map((v) => v.toFixed(3)).join(','))


/**
 * Rotate and scale a limb about its proximal joint so that its long axis lands
 * on Lumen's. The two subjects hold their arms at noticeably different angles,
 * so without this the arm bones sit outside the skin.
 */
function limbFit(proximal: vec3, distal: vec3, target: { proximal: vec3; distal: vec3 }) {
  const from = vec3.subtract(vec3.create(), distal, proximal)
  const to = vec3.subtract(vec3.create(), target.distal, target.proximal)
  const scale = vec3.length(to) / vec3.length(from)
  const a = vec3.normalize(vec3.create(), from)
  const b = vec3.normalize(vec3.create(), to)
  const axis = vec3.cross(vec3.create(), a, b)
  const angle = Math.acos(Math.min(1, Math.max(-1, vec3.dot(a, b))))
  console.log('limb fit: scale', scale.toFixed(3), 'rotation', ((angle * 180) / Math.PI).toFixed(1), 'deg')
  const m = mat4.create()
  mat4.translate(m, m, target.proximal)
  if (vec3.length(axis) > 1e-6) mat4.rotate(m, m, angle, vec3.normalize(axis, axis))
  mat4.scale(m, m, [scale, scale, scale])
  mat4.translate(m, m, vec3.negate(vec3.create(), proximal))
  return m
}

const mirror = (p: vec3) => vec3.fromValues(-p[0]!, p[1]!, p[2]!)
const mirrorTarget = (t: { proximal: vec3; distal: vec3 }) => ({ proximal: mirror(t.proximal), distal: mirror(t.distal) })

// Limb landmarks, in the globally fitted frame.
const g = (meshes: Mesh[]) => meshes.map((m) => ({ ...m, positions: transformed(m.positions, globalScale, globalOffset) }))
function transformed(positions: number[], scale: number, offset: vec3) {
  const out = new Array<number>(positions.length)
  for (let i = 0; i < positions.length; i += 3) {
    out[i] = positions[i]! * scale + offset[0]!
    out[i + 1] = positions[i + 1]! * scale + offset[1]!
    out[i + 2] = positions[i + 2]! * scale + offset[2]!
  }
  return out
}

const LIMB_FITS: Record<Exclude<Limb, 'torso'>, mat4> = {
  armL: limbFit(tip(g(find(/^left humerus$/)), 1, 'max'), centroid(g(find(/^distal phalanx of left middle finger$/))), HRA.armL),
  armR: limbFit(tip(g(find(/^right humerus$/)), 1, 'max'), centroid(g(find(/^distal phalanx of right middle finger$/))), mirrorTarget(HRA.armL)),
  legL: limbFit(tip(g(find(/^left femur$/)), 1, 'max'), tip(g(find(/^left tibia$/)), 1, 'min'), HRA.legL),
  legR: limbFit(tip(g(find(/^right femur$/)), 1, 'max'), tip(g(find(/^right tibia$/)), 1, 'min'), mirrorTarget(HRA.legL)),
}

// --- build ------------------------------------------------------------------

const doc = new Document()
const buffer = doc.createBuffer()
const scene = doc.createScene('frame')

for (const def of GROUPS) {
  const positions: number[] = []
  const indices: number[] = []
  let count = 0
  for (const piece of pieces) {
    if (!piece.names.some((n) => def.match.test(n))) continue
    const limb = typeof def.limb === 'function' ? def.limb(piece.names) : def.limb
    const m = limb === 'torso' ? null : LIMB_FITS[limb]
    const base = positions.length / 3
    const v = vec3.create()
    for (let i = 0; i < piece.mesh.positions.length; i += 3) {
      vec3.set(v, piece.mesh.positions[i]!, piece.mesh.positions[i + 1]!, piece.mesh.positions[i + 2]!)
      vec3.scale(v, v, globalScale)
      vec3.add(v, v, globalOffset)
      if (m) vec3.transformMat4(v, v, m)
      positions.push(v[0]!, v[1]!, v[2]!)
    }
    for (const idx of piece.mesh.indices) indices.push(base + idx)
    count++
  }
  if (!count) {
    console.log(def.id, 'EMPTY')
    continue
  }
  const prim = doc
    .createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(indices)).setBuffer(buffer))
  // Ids are unique across bones and muscles; three sanitizes punctuation out of
  // node names, so the kind is not encoded here.
  const name = def.id
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)))
  console.log(def.id, 'parts', count, 'tris', indices.length / 3)
}

await doc.transform(weld())
for (const node of scene.listChildren()) {
  const def = GROUPS.find((d) => d.id === node.getName())!
  const prim = node.getMesh()!.listPrimitives()[0]!
  const before = prim.getIndices()!.getCount() / 3
  simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: Math.min(1, def.tris / before), error: 0.004 })
  console.log(node.getName(), Math.round(before), '->', prim.getIndices()!.getCount() / 3)
}
await doc.transform(weld(), prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(out!, doc)
console.log('wrote', out)
