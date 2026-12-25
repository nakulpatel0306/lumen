// Pulls the organs Lumen uses out of an HRA united body, bakes each group into
// one mesh in body space, simplifies it, and writes a compact GLB. The male and
// female reference bodies share a node naming scheme, so one set of group
// definitions covers both; a few roots differ and are listed as alternatives.
//
//   curl -LO https://cdn.humanatlas.io/digital-objects/ref-organ/united-male/v1.10/assets/3d-vh-m-united.glb
//   bun scripts/extract-body.ts 3d-vh-m-united.glb public/body-male.glb male
import { Document, NodeIO, type Node, type Primitive } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { simplifyPrimitive, weld, meshopt, prune, dedup } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { mat4, vec3 } from 'gl-matrix'

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })

const SEX = (process.argv[4] ?? 'male') as 'male' | 'female'
const P = SEX === 'female' ? 'VH_F_' : 'VH_M_'

/** Roots that the body does not have are skipped; a group needs at least one. */
type Group = { roots: string[]; exclude?: RegExp; tris: number; optional?: boolean }

const GROUPS: Record<string, Group> = {
  skin: { roots: [`${P}skin`], tris: 70000 },
  heart: { roots: [`${P}heart`], tris: 40000 },
  // Split by the blood they carry, not by name: pulmonary arteries carry
  // deoxygenated blood and pulmonary veins oxygenated blood.
  arterial: {
    roots: [`${P}arteries_of_heart`, `${P}pulmonary_vein`, `${P}arteries_of_liver`, `${P}arteries_of_kidney`, `${P}arteries_of_spleen`, `${P}arteries_of_large_intestine`, `${P}arteries_of_gallbladder`],
    exclude: /pulmonary_artery/,
    tris: 26000,
  },
  venous: {
    roots: [`${P}veins_of_heart`, `${P}pulmonary_artery`, `${P}veins_of_liver`, `${P}veins_of_kidney`, `${P}veins_of_spleen`, `${P}veins_of_large_intestine`, `${P}veins_of_gallbladder`],
    exclude: /pulmonary_vein/,
    tris: 26000,
  },
  lungL: { roots: [`${P}lungs_L`, `${P}left_lungs_L`], tris: 9000 },
  lungR: { roots: [`${P}lungs_R`], tris: 10000 },
  airway: { roots: [`${P}trachea_of_respiratory_system`, `${P}bronchi`, `${P}larynx`], tris: 24000 },
  liver: { roots: [`${P}liver`], exclude: /couinaud|ligament/, tris: 18000 },
  gallbladder: { roots: [`${P}gallbladder_`, `${P}biliary_tree`], tris: 4000 },
  pancreas: { roots: [`${P}pancreas`], tris: 8000 },
  smallIntestine: { roots: [`${P}small_intestine`], tris: 20000 },
  colon: { roots: [`${P}colon`], tris: 20000 },
  kidneys: { roots: [`${P}kidney`], tris: 20000 },
  ureters: { roots: [`${P}renal_pelvis_ureter`], tris: 6000 },
  bladder: { roots: [`${P}urinary_bladder`, `${P}urethra`], tris: 6000 },
  spleen: { roots: [`${P}spleen`], tris: 7000 },
  spinalCord: { roots: [`${P}spinal_cord`], tris: 6000 },
  // The atlas skeleton stops at the spine, pelvis and knees; scripts/extract-frame.ts
  // supplies the rest of the bones from BodyParts3D.
  skeleton: { roots: [`${P}vertebra`, `${P}pelvis`, `${P}lower_limb`, `${P}hyoid`, `${P}sternum`, `${P}manubrium`], optional: true, tris: 60000 },
  reproductive: {
    roots: SEX === 'female'
      ? [`${P}uterus`, `${P}ovary`, `${P}fallopian_tube`, `${P}vagina`]
      : [`${P}prostate_gland`, `${P}seminal_vesicle`, `${P}vas_deferens`],
    exclude: /ligament|placenta|utricle|duct_[LR]$|colliculus/,
    tris: 12000,
  },

  // --- brain, parcelled from the Allen Human Reference Atlas ---
  frontal: {
    roots: ['Allen_superior_frontal_gyrus', 'Allen_middle_frontal_gyrus', 'Allen_inferior_frontal_gyrus_opercular_part', 'Allen_inferior_frontal_gyrus_triangular_part', 'Allen_frontal_pole', 'Allen_primary_motor_cortex', 'Allen_paracentral_lobule_rostral_part', 'Allen_gyrus_rectus_straight_gyrus', 'Allen_medial_orbital_gyrus', 'Allen_lateral_orbital_gyrus', 'Allen_anterior_intermediate_orbital_gyrus', 'Allen_posterior_intermediate_orbital_gyrus', 'Allen_frontal_operculum', 'Allen_frontomarginal_gyrus', 'Allen_paracingulate_gyrus', 'Allen_rostral_gyrus'],
    tris: 22000,
  },
  parietal: {
    roots: ['Allen_postcentral_gyrus', 'Allen_supramarginal_gyrus', 'Allen_angular_gyrus', 'Allen_precuneus', 'Allen_supraparietal_lobule', 'Allen_paracentral_lobule_caudal_part', 'Allen_parietal_operculum'],
    tris: 14000,
  },
  temporal: {
    roots: ['Allen_superior_temporal_gyrus', 'Allen_middle_temporal_gyrus', 'Allen_inferior_temporal_gyrus', 'Allen_temporal_pole', 'Allen_transverse_temporal_gyrus_Heschls_gyrus', 'Allen_planum_polare', 'Allen_planum_temporale', 'Allen_occipitotemporal_fusiform_gyrus_temporal_part', 'Allen_anterior_parahippocampal_gyrus', 'Allen_posterior_parahippocampal_gyrus', 'Allen_perirhinal_gyrus_rostral_part_of_FuGt'],
    tris: 16000,
  },
  occipital: {
    roots: ['Allen_cuneus', 'Allen_lingual_gyrus_medial_occipitotemporal_gyrus', 'Allen_occipital_pole', 'Allen_superior_occipital_gyrus', 'Allen_inferior_occipital_gyrus', 'Allen_lateral_occipitotemporal_fusiform_gyrus_occipital_part'],
    tris: 11000,
  },
  insula: { roots: ['Allen_short_insular_gyri', 'Allen_long_insular_gyri', 'Allen_limen_insula'], tris: 5000 },
  cingulate: { roots: ['Allen_cingulate_gyrus_rostral_anterior_part', 'Allen_cingulate_gyrus_caudal_posterior_part', 'Allen_ingulo_parahippocampal_isthmus'], tris: 7000 },
  cerebellum: {
    roots: ['Allen_lateral_hemisphere_of_cerebellum', 'Allen_cerebellar_vermis', 'Allen_paravermis_of_cerebellum', 'Allen_cerebellar_deep_nuclei'],
    tris: 14000,
  },
  brainstem: {
    roots: ['Allen_midbrain_tegmentum', 'Allen_basilar_part_of_pons', 'Allen_pontine_tegmentum', 'Allen_pyramidal_part_of_medulla_oblongata', 'Allen_tegmentum_of_medulla_oblongata', 'Allen_cerebral_peduncle_crus_cerebri', 'Allen_superior_colliculus', 'Allen_inferior_colliculus', 'Allen_inferior_olive', 'Allen_red_nucleus', 'Allen_substantia_nigra', 'Allen_superior_cerebellar_peduncle_brachium_conjunctivum', 'Allen_middle_cerebellar_peduncle', 'Allen_inferior_cerebellar_peduncle', 'Allen_pretectal_region'],
    tris: 12000,
  },
  thalamus: {
    roots: ['Allen_thalamus', 'Allen_anterior_nuclear_complex_of_thalamus', 'Allen_mediodorsal_nucleus_of_thalamus', 'Allen_pulvinar_of_thalamus', 'Allen_ventral_anterior_nucleus_of_thalamus', 'Allen_ventral_lateral_nucleus_of_thalamus', 'Allen_ventral_posterior_lateral_nucleus', 'Allen_ventral_posterior_medial_nucleus', 'Allen_dorsal_lateral_geniculate_nucleus', 'Allen_medial_geniculate_nuclei', 'Allen_lateral_dorsal_nucleus_of_thalamus', 'Allen_lateral_posterior_nucleus_of_thalamus', 'Allen_centromedian_nucleus_of_thalamus', 'Allen_parafascicular_nucleus_of_thalamus', 'Allen_midline_nuclear_complex', 'Allen_reuniens_nucleus_medioventral_nucleus_of_thalamus', 'Allen_habenular_nuclei'],
    tris: 9000,
  },
  hypothalamus: {
    roots: ['Allen_hypothalamus', 'Allen_preoptic_region_of_HTH', 'Allen_supraoptic_region_of_HTH', 'Allen_tuberal_region_of_HTH', 'Allen_mammillary_region_of_HTH', 'Allen_zona_incerta'],
    tris: 5000,
  },
  hippocampus: { roots: ['Allen_hippocampus', 'Allen_head_of_hippocampus', 'Allen_body_of_hippocampus', 'Allen_tail_of_hippocampus', 'Allen_fornix'], tris: 7000 },
  amygdala: { roots: ['Allen_amygdaloid_complex', 'Allen_amygdalohippocampal_area'], tris: 5000 },
  basalGanglia: {
    roots: ['Allen_head_of_caudate', 'Allen_body_of_caudate', 'Allen_tail_of_caudate', 'Allen_putamen', 'Allen_posteroventral_putamen', 'Allen_external_segment_of_globus_pallidus', 'Allen_internal_segment_of_globus_pallidus', 'Allen_nucleus_accumbens', 'Allen_claustrum', 'Allen_subthalamic_nucleus'],
    tris: 10000,
  },
  corpusCallosum: { roots: ['Allen_corpus_callosum', 'Allen_anterior_commissure'], tris: 6000 },
  ventricles: {
    roots: ['Allen_body_of_lateral_ventricle', 'Allen_anterior_horn_of_lateral_ventricle', 'Allen_posterior_horn_of_lateral_ventricle', 'Allen_inferior_horn_of_lateral_ventricle', 'Allen_atrium_of_lateral_ventricle', 'Allen_third_ventricle', 'Allen_fourth_ventricle', 'Allen_cerebral_aqueduct'],
    tris: 8000,
  },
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
    // Allen parcels and some organs exist only as left and right halves.
    const found = [r, `${r}_L`, `${r}_R`].map((n) => byName.get(n)).filter((n): n is Node => !!n)
    for (const n of found) collect(n, g.exclude, nodes)
  }
  // Roots are alternatives: the two bodies name a few parts differently, and
  // only one of each pair is present. A group with nothing at all is a typo.
  if (!nodes.length) {
    if (!g.optional) throw new Error(`no nodes for group ${name}`)
    console.log(name, 'skipped')
    continue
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
  const g = GROUPS[node.getName()]!
  const prim = node.getMesh()!.listPrimitives()[0]
  const before = prim.getIndices()!.getCount() / 3
  const ratio = Math.min(1, g.tris / before)
  simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio, error: 0.004 })
  console.log(node.getName(), Math.round(before), '->', prim.getIndices()!.getCount() / 3)
}
await out.transform(weld(), prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
await io.write(process.argv[3], out)
