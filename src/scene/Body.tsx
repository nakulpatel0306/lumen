import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { BRAIN_REGIONS } from '../body/brain'
import type { BrainRegionId } from '../body/brain'
import { buildFrames } from '../body/frames'
import { STOMACH_AT } from '../body/layout'
import type { OrganId } from '../body/organs'
import { HOLO, TISSUE } from '../body/palette'
import { stomachGeometry } from '../body/stomach'
import { runtime } from '../sim/runtime'
import { atrialSqueeze, ventricularSqueeze } from '../sim/waveforms'
import { useUi } from '../state/store'
import { Circulation } from './Circulation'
import { hologramMaterial, scanHeight } from './hologram'
import { useBodyModel, type BodyModel, type Part } from './useBodyModel'
import { useTissue } from './useTissue'

interface OrganProps {
  id: OrganId
  children: ReactNode
  onPick?: (id: OrganId) => void
}

/** Makes everything inside it hover and click as one organ. */
function Organ({ id, children, onPick }: OrganProps) {
  const over = (e: ThreeEvent<PointerEvent>) => {
    // Hidden objects still take raycasts, so a hidden layer has to opt out itself.
    if (!useUi.getState().layers.organs) return
    e.stopPropagation()
    useUi.getState().hover(id)
    document.body.style.cursor = 'pointer'
  }
  const out = () => {
    if (useUi.getState().hovered === id) useUi.getState().hover(null)
    document.body.style.cursor = ''
  }
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!useUi.getState().layers.organs) return
    e.stopPropagation()
    onPick?.(id)
  }
  return (
    <group onPointerOver={over} onPointerOut={out} onClick={click}>
      {children}
    </group>
  )
}

const ignoreRay = () => null

function PartMesh({ part, material, meshRef }: { part: Part; material: THREE.Material; meshRef?: React.Ref<THREE.Mesh> }) {
  return <mesh ref={meshRef} geometry={part.geometry} material={material} position={part.pivot} />
}

/** Abdominal organs ride the diaphragm down a few millimetres on each breath. */
function useDiaphragm() {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    if (ref.current) ref.current.position.y = -runtime.lungVolume * 0.006 * Math.min(1, runtime.current.vt / 0.8)
  })
  return ref
}

function Heart({ parts }: { parts: Record<string, Part> }) {
  const muscle = useTissue('heart', TISSUE.heart, { roughness: 0.32 })
  const ref = useRef<THREE.Mesh>(null)
  useFrame(() => {
    const rr = runtime.beatInterval
    const v = ventricularSqueeze(runtime.beatClock, rr)
    const a = atrialSqueeze(runtime.beatClock, rr)
    // The ventricles shorten and narrow on ejection; the atria give a smaller kick just before.
    ref.current?.scale.set(1 - 0.06 * v - 0.015 * a, 1 - 0.045 * v, 1 - 0.06 * v - 0.015 * a)
  })
  return <PartMesh part={parts.heart} material={muscle} meshRef={ref} />
}

function Lungs({ parts }: { parts: Record<string, Part> }) {
  const tissue = useTissue('lungs', TISSUE.lungs, { roughness: 0.62, sheen: 0.9 })
  const airway = useTissue('lungs', TISSUE.airway, { roughness: 0.5 })
  const left = useRef<THREE.Mesh>(null)
  const right = useRef<THREE.Mesh>(null)
  useFrame(() => {
    // Bigger breaths stretch the lungs more, mostly downward as the diaphragm descends.
    const depth = 0.03 + 0.07 * Math.min(1, runtime.current.vt / 2)
    const fill = runtime.lungVolume * depth
    for (const m of [left.current, right.current]) m?.scale.set(1 + fill * 0.45, 1 + fill, 1 + fill * 0.55)
  })
  return (
    <>
      <PartMesh part={parts.lungL} material={tissue} meshRef={left} />
      <PartMesh part={parts.lungR} material={tissue} meshRef={right} />
      <PartMesh part={parts.airway} material={airway} />
    </>
  )
}

function Liver({ parts }: { parts: Record<string, Part> }) {
  const tissue = useTissue('liver', TISSUE.liver, { roughness: 0.28 })
  const gall = useTissue('liver', TISSUE.gallbladder, { roughness: 0.3 })
  const ref = useDiaphragm()
  return (
    <group ref={ref}>
      <PartMesh part={parts.liver} material={tissue} />
      <PartMesh part={parts.gallbladder} material={gall} />
    </group>
  )
}

function Stomach({ model }: { model: BodyModel }) {
  const tissue = useTissue('stomach', TISSUE.stomach, { roughness: 0.4 })
  const geo = useMemo(() => stomachGeometry(), [])
  const ref = useDiaphragm()
  // Drawn by hand in the male frame, so it is mapped onto whichever body is loaded.
  const at = useMemo(() => model.toBody(STOMACH_AT.clone()), [model])
  const scale = model.frameScale
  return (
    <group ref={ref}>
      <mesh geometry={geo} material={tissue} position={at} scale={scale} rotation={[0.15, 0, 0.1]} />
    </group>
  )
}

/** Each brain region is its own pickable mesh, tinted to tell it from its neighbours. */
function Brain({ parts, onPickRegion }: { parts: Record<string, Part>; onPickRegion: (id: BrainRegionId) => void }) {
  return (
    <>
      {BRAIN_REGIONS.map((region) => (
        <BrainRegion key={region.id} part={parts[region.id]} id={region.id} color={region.color} onPick={onPickRegion} />
      ))}
    </>
  )
}

function BrainRegion({
  part,
  id,
  color,
  onPick,
}: {
  part: Part | undefined
  id: BrainRegionId
  color: string
  onPick: (id: BrainRegionId) => void
}) {
  const material = useTissue('brain', color, { roughness: 0.55, brainRegion: id })
  if (!part) return null
  return (
    <mesh
      geometry={part.geometry}
      material={material}
      position={part.pivot}
      onPointerOver={(e) => {
        if (!useUi.getState().layers.organs) return
        e.stopPropagation()
        useUi.getState().hoverBrain(id)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        if (useUi.getState().hoveredBrain === id) useUi.getState().hoverBrain(null)
        document.body.style.cursor = ''
      }}
      onClick={(e) => {
        if (!useUi.getState().layers.organs) return
        e.stopPropagation()
        onPick(id)
      }}
    />
  )
}

function Reproductive({ parts }: { parts: Record<string, Part> }) {
  const tissue = useTissue('reproductive', TISSUE.reproductive, { roughness: 0.42 })
  if (!parts.reproductive) return null
  return <PartMesh part={parts.reproductive} material={tissue} />
}

function Spleen({ parts }: { parts: Record<string, Part> }) {
  const tissue = useTissue('spleen', TISSUE.spleen, { roughness: 0.34 })
  const ref = useRef<THREE.Mesh>(null)
  useFrame(() => ref.current?.scale.setScalar(Math.cbrt(runtime.current.spleenVolume)))
  const diaphragm = useDiaphragm()
  return (
    <group ref={diaphragm}>
      <PartMesh part={parts.spleen} material={tissue} meshRef={ref} />
    </group>
  )
}

function Pancreas({ parts }: { parts: Record<string, Part> }) {
  const tissue = useTissue('pancreas', TISSUE.pancreas, { roughness: 0.6 })
  return <PartMesh part={parts.pancreas} material={tissue} />
}

function Kidneys({ parts }: { parts: Record<string, Part> }) {
  const tissue = useTissue('kidneys', TISSUE.kidneys, { roughness: 0.3 })
  const ureter = useTissue('kidneys', TISSUE.ureters, { roughness: 0.4 })
  return (
    <>
      <PartMesh part={parts.kidneys} material={tissue} />
      <PartMesh part={parts.ureters} material={ureter} />
    </>
  )
}

function Intestines({ parts }: { parts: Record<string, Part> }) {
  const small = useTissue('intestines', TISSUE.smallIntestine, { roughness: 0.45 })
  const large = useTissue('intestines', TISSUE.colon, { roughness: 0.5 })
  return (
    <>
      <PartMesh part={parts.smallIntestine} material={small} />
      <PartMesh part={parts.colon} material={large} />
    </>
  )
}

function Bladder({ parts }: { parts: Record<string, Part> }) {
  const tissue = useTissue('bladder', TISSUE.bladder, { roughness: 0.5 })
  const ref = useRef<THREE.Mesh>(null)
  useFrame(() => ref.current?.scale.setScalar(0.7 + 0.45 * Math.sqrt(runtime.current.bladderMl / 450)))
  return <PartMesh part={parts.bladder} material={tissue} meshRef={ref} />
}

const FLUSH = new THREE.Color('#ff6f8e')
const CHILL = new THREE.Color('#c9f2ff')

/** The projected skin and skeleton. Skin flushes with blood flow and frosts over in the cold. */
function Hologram({ parts, lift }: { parts: Record<string, Part>; lift: number }) {
  const layers = useUi((s) => s.layers)
  const skin = useMemo(() => hologramMaterial(HOLO, 0.75, 0.18), [])
  const bone = useMemo(() => hologramMaterial('#bfe9ff', 0.32, 0), [])
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const scan = scanHeight(t) - lift
    for (const m of [skin, bone]) {
      m.uniforms.uTime.value = t
      m.uniforms.uScan.value = scan
    }
    const r = runtime.current
    const rest = runtime.rest
    const flush = Math.min(1, Math.max(0, (r.flows.skin / rest.flows.skin - 1) / 5))
    const chill = Math.min(1, Math.max(0, (rest.skinTemp - r.skinTemp) / 14))
    const u = skin.uniforms
    u.uTint.value.copy(flush >= chill ? FLUSH : CHILL)
    const k = Math.min(1, dt * 4)
    u.uTintAmount.value += (Math.max(flush, chill) * 0.85 - u.uTintAmount.value) * k
    const { selected } = useUi.getState()
    const target = selected === 'skin' ? 1.6 : selected ? 0.4 : 1
    u.uOpacity.value += (target - u.uOpacity.value) * k
    bone.uniforms.uOpacity.value += ((selected ? 0.35 : 0.8) - bone.uniforms.uOpacity.value) * k
  })
  return (
    <>
      <mesh visible={layers.skin} geometry={parts.skin.geometry} position={parts.skin.pivot} material={skin} raycast={ignoreRay} renderOrder={10} />
      <group visible={layers.skeleton}>
        <mesh geometry={parts.skeleton.geometry} position={parts.skeleton.pivot} material={bone} raycast={ignoreRay} renderOrder={9} />
        <mesh geometry={parts.spinalCord.geometry} position={parts.spinalCord.pivot} material={bone} raycast={ignoreRay} renderOrder={9} />
      </group>
    </>
  )
}

export function Body({ onPick, onPickRegion }: { onPick: (id: OrganId) => void; onPickRegion: (id: BrainRegionId) => void }) {
  const sex = useUi((s) => s.sex)
  const model = useBodyModel(sex)
  const parts = model.parts
  const layers = useUi((s) => s.layers)
  // The camera and the callouts read positions off whichever body is loaded.
  useEffect(() => useUi.getState().setFrames(buildFrames(model)), [model])
  return (
    <group position={[0, model.lift, 0]}>
      <group visible={layers.organs}>
        <Brain parts={parts} onPickRegion={onPickRegion} />
        <Organ id="lungs" onPick={onPick}>
          <Lungs parts={parts} />
        </Organ>
        <Organ id="heart" onPick={onPick}>
          <Heart parts={parts} />
        </Organ>
        <Organ id="liver" onPick={onPick}>
          <Liver parts={parts} />
        </Organ>
        <Organ id="stomach" onPick={onPick}>
          <Stomach model={model} />
        </Organ>
        <Organ id="spleen" onPick={onPick}>
          <Spleen parts={parts} />
        </Organ>
        <Organ id="pancreas" onPick={onPick}>
          <Pancreas parts={parts} />
        </Organ>
        <Organ id="kidneys" onPick={onPick}>
          <Kidneys parts={parts} />
        </Organ>
        <Organ id="intestines" onPick={onPick}>
          <Intestines parts={parts} />
        </Organ>
        <Organ id="bladder" onPick={onPick}>
          <Bladder parts={parts} />
        </Organ>
        <Organ id="reproductive" onPick={onPick}>
          <Reproductive parts={parts} />
        </Organ>
      </group>
      <group visible={layers.vessels}>
        <Circulation parts={parts} model={model} />
      </group>
      <Hologram parts={parts} lift={model.lift} />
    </group>
  )
}
