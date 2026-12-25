// Pulls the organs Lumen uses out of the HRA united male body, bakes each
// group into one mesh in body space, simplifies it, and writes a compact GLB.
//
//   curl -LO https://cdn.humanatlas.io/digital-objects/ref-organ/united-male/v1.10/assets/3d-vh-m-united.glb
//   bun scripts/extract-body.ts 3d-vh-m-united.glb public/body.glb
import { Document, NodeIO, type Node, type Primitive } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { simplifyPrimitive, weld, meshopt, prune, dedup } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { mat4, vec3 } from 'gl-matrix'

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })

type Group = { roots: string[]; exclude?: RegExp; tris: number }
const GROUPS: Record<string, Group> = {
  skin: { roots: ['VH_M_skin'], tris: 70000 },
  brain: { roots: ['Allen_brain_Hemisphere_L', 'Allen_brain_Hemisphere_R'], tris: 60000 },
  heart: { roots: ['VH_M_heart'], tris: 40000 },
  // Split by the blood they carry, not by name: pulmonary arteries carry
  // deoxygenated blood and pulmonary veins oxygenated blood.
  arterial: {
    roots: ['VH_M_arteries_of_heart', 'VH_M_pulmonary_vein', 'VH_M_arteries_of_liver', 'VH_M_arteries_of_kidney', 'VH_M_arteries_of_spleen', 'VH_M_arteries_of_large_intestine', 'VH_M_arteries_of_gallbladder'],
    exclude: /pulmonary_artery/,
    tris: 26000,
  },
  venous: {
    roots: ['VH_M_veins_of_heart', 'VH_M_pulmonary_artery', 'VH_M_veins_of_liver', 'VH_M_veins_of_kidney', 'VH_M_veins_of_spleen', 'VH_M_veins_of_large_intestine', 'VH_M_veins_of_gallbladder'],
    exclude: /pulmonary_vein/,
    tris: 26000,
  },
  lungL: { roots: ['VH_M_lungs_L'], tris: 9000 },
  lungR: { roots: ['VH_M_lungs_R'], tris: 10000 },
  airway: { roots: ['VH_M_trachea_of_respiratory_system', 'VH_M_bronchi', 'VH_M_larynx'], tris: 24000 },
  liver: { roots: ['VH_M_liver'], exclude: /couinaud|ligament/, tris: 18000 },
  gallbladder: { roots: ['VH_M_gallbladder_', 'VH_M_biliary_tree'], tris: 4000 },
  pancreas: { roots: ['VH_M_pancreas'], tris: 8000 },
  smallIntestine: { roots: ['VH_M_small_intestine'], tris: 20000 },
  colon: { roots: ['VH_M_colon'], tris: 20000 },
  kidneys: { roots: ['VH_M_kidney'], tris: 20000 },
  ureters: { roots: ['VH_M_renal_pelvis_ureter'], tris: 6000 },
  bladder: { roots: ['VH_M_urinary_bladder', 'VH_M_urethra'], tris: 6000 },
  spleen: { roots: ['VH_M_spleen'], tris: 7000 },
  skeleton: { roots: ['VH_M_vertebra', 'VH_M_pelvis', 'VH_M_lower_limb', 'VH_M_hyoid'], tris: 60000 },
  spinalCord: { roots: ['VH_M_spinal_cord'], tris: 6000 },
}

const src = await io.read(process.argv[2])
const byName = new Map<string, Node>()
for (const n of src.getRoot().listNodes()) byName.set(n.getName(), n)

const out = new Document()
const buffer = out.createBuffer()
const scene = out.createScene('lumen')

function collect(node: Node, exclude: RegExp | undefined, acc: Node[]) {
  if (exclude?.test(node.getName())) return
  if (node.getMesh()) acc.push(node)
  for (const c of node.listChildren()) collect(c, exclude, acc)
}

for (const [name, g] of Object.entries(GROUPS)) {
  const nodes: Node[] = []
  for (const r of g.roots) {
    const n = byName.get(r)
    if (!n) throw new Error(`missing node ${r}`)
    collect(n, g.exclude, nodes)
  }
  const pos: number[] = []
  const idx: number[] = []
  for (const n of nodes) {
    const m = n.getWorldMatrix() as unknown as mat4
    const flip = mat4.determinant(m) < 0
    for (const p of n.getMesh()!.listPrimitives() as Primitive[]) {
      if (p.getMode() !== 4) continue
      const a = p.getAttribute('POSITION')!
      const base = pos.length / 3
      const v = vec3.create()
      for (let i = 0; i < a.getCount(); i++) {
        a.getElement(i, v as unknown as number[])
        vec3.transformMat4(v, v, m)
        pos.push(v[0], v[1], v[2])
      }
      const ind = p.getIndices()
      const count = ind ? ind.getCount() : a.getCount()
      for (let i = 0; i < count; i += 3) {
        const t = [0, 1, 2].map((k) => base + (ind ? ind.getScalar(i + k) : i + k))
        if (flip) idx.push(t[0], t[2], t[1])
        else idx.push(t[0], t[1], t[2])
      }
    }
  }
  const prim = out
    .createPrimitive()
    .setAttribute('POSITION', out.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buffer))
    .setIndices(out.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buffer))
  const mesh = out.createMesh(name).addPrimitive(prim)
  scene.addChild(out.createNode(name).setMesh(mesh))
  console.log(name, 'nodes', nodes.length, 'tris', idx.length / 3)
}

await out.transform(weld())
for (const node of scene.listChildren()) {
  const g = GROUPS[node.getName()]
  const prim = node.getMesh()!.listPrimitives()[0]
  const before = prim.getIndices()!.getCount() / 3
  const ratio = Math.min(1, g.tris / before)
  simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio, error: 0.004 })
  console.log(node.getName(), Math.round(before), '->', prim.getIndices()!.getCount() / 3)
}
await out.transform(weld(), prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
await io.write(process.argv[3], out)
