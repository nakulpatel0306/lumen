import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { BODY_LIFT, LAYOUT } from '../body/layout'
import type { OrganId } from '../body/organs'
import { ARTERIAL, HOLO, TISSUE } from '../body/palette'
import { stomachGeometry } from '../body/stomach'
import { runtime } from '../sim/runtime'
import { atrialSqueeze, ventricularSqueeze } from '../sim/waveforms'
import { useUi } from '../state/store'
import { hologramMaterial, scanHeight } from './hologram'
import { useBodyModel, type Part } from './useBodyModel'
import { useTissue } from './useTissue'

interface OrganProps {
  id: OrganId
  children: ReactNode
  onPick?: (id: OrganId) => void
}

/** Makes everything inside it hover and click as one organ. */
function Organ({ id, children, onPick }: OrganProps) {
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    useUi.getState().hover(id)
    document.body.style.cursor = 'pointer'
  }
  const out = () => {
    if (useUi.getState().hovered === id) useUi.getState().hover(null)
    document.body.style.cursor = ''
  }
  const click = (e: ThreeEvent<MouseEvent>) => {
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

function Stomach() {
  const tissue = useTissue('stomach', TISSUE.stomach, { roughness: 0.4 })
  const geo = useMemo(() => stomachGeometry(), [])
  const ref = useDiaphragm()
  const [x, y, z] = LAYOUT.stomach.center
  return (
    <group ref={ref}>
      <mesh geometry={geo} material={tissue} position={[x, y - BODY_LIFT, z]} rotation={[0.15, 0, 0.1]} />
    </group>
  )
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

// Arteries glow with each beat: a bright front leaves the heart and runs out
// along the vessels at the pulse-wave velocity of the aorta, about 5 m/s.
const vesselVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec4 mv = viewMatrix * world;
    vWorld = world.xyz;
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const vesselFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uHeart;
  uniform float uFront;
  uniform float uStrength;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    float facing = max(dot(normalize(vNormal), normalize(vView)), 0.0);
    float d = distance(vWorld, uHeart);
    float front = exp(-pow((d - uFront) * 14.0, 2.0)) * uStrength;
    vec3 col = uColor * (0.35 + 0.65 * facing) + uColor * pow(1.0 - facing, 2.0) * 0.8;
    col += vec3(1.0, 0.75, 0.8) * front * 2.2;
    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }
`

function Vessels({ parts }: { parts: Record<string, Part> }) {
  const material = useMemo(() => {
    const [x, y, z] = LAYOUT.heart.center
    return new THREE.ShaderMaterial({
      vertexShader: vesselVertex,
      fragmentShader: vesselFragment,
      transparent: true,
      uniforms: {
        uColor: { value: new THREE.Color(ARTERIAL) },
        uHeart: { value: new THREE.Vector3(x, y, z) },
        uFront: { value: 0 },
        uStrength: { value: 0 },
        uOpacity: { value: 1 },
      },
    })
  }, [])
  useFrame((_, dt) => {
    const t = runtime.beatClock
    const u = material.uniforms
    u.uFront.value = t * 5
    u.uStrength.value = t < 0.25 ? Math.min(1.2, runtime.current.sv / 75) : 0
    const { selected, mode } = useUi.getState()
    const target = selected && selected !== 'heart' && mode !== 'quiz' ? 0.15 : 1
    u.uOpacity.value += (target - u.uOpacity.value) * Math.min(1, dt * 8)
  })
  return (
    <group raycast={ignoreRay}>
      <mesh geometry={parts.coronaries.geometry} position={parts.coronaries.pivot} material={material} raycast={ignoreRay} />
      <mesh geometry={parts.organVessels.geometry} position={parts.organVessels.pivot} material={material} raycast={ignoreRay} />
    </group>
  )
}

const FLUSH = new THREE.Color('#ff6f8e')
const CHILL = new THREE.Color('#c9f2ff')

/** The projected skin and skeleton. Skin flushes with blood flow and frosts over in the cold. */
function Hologram({ parts }: { parts: Record<string, Part> }) {
  const skin = useMemo(() => hologramMaterial(HOLO, 0.75, 0.18), [])
  const bone = useMemo(() => hologramMaterial('#bfe9ff', 0.32, 0), [])
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const scan = scanHeight(t) - BODY_LIFT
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
      <mesh geometry={parts.skin.geometry} position={parts.skin.pivot} material={skin} raycast={ignoreRay} renderOrder={10} />
      <mesh geometry={parts.skeleton.geometry} position={parts.skeleton.pivot} material={bone} raycast={ignoreRay} renderOrder={9} />
      <mesh geometry={parts.spinalCord.geometry} position={parts.spinalCord.pivot} material={bone} raycast={ignoreRay} renderOrder={9} />
    </>
  )
}

export function Body({ onPick }: { onPick: (id: OrganId) => void }) {
  const parts = useBodyModel()
  const brain = useTissue('brain', TISSUE.brain, { roughness: 0.55 })
  return (
    <group position={[0, BODY_LIFT, 0]}>
      <Organ id="brain" onPick={onPick}>
        <PartMesh part={parts.brain} material={brain} />
      </Organ>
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
        <Stomach />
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
      <Vessels parts={parts} />
      <Hologram parts={parts} />
    </group>
  )
}
