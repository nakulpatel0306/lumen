import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import * as G from '../body/geometry'
import { LAYOUT } from '../body/layout'
import type { OrganId } from '../body/organs'
import { TISSUE } from '../body/palette'
import { runtime } from '../sim/runtime'
import { atrialSqueeze, ventricularSqueeze } from '../sim/waveforms'
import { useUi } from '../state/store'
import { useTissue } from './useTissue'

interface OrganProps {
  id: OrganId
  children: ReactNode
  onPick?: (id: OrganId) => void
}

/** Groups an organ's meshes at its anatomical position and makes them pickable. */
function Organ({ id, children, onPick }: OrganProps) {
  const [x, y, z] = LAYOUT[id].center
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
    <group position={[x, y, z]} onPointerOver={over} onPointerOut={out} onClick={click}>
      {children}
    </group>
  )
}

function Brain() {
  const tissue = useTissue('brain', TISSUE.brain, { roughness: 0.55 })
  const geo = useMemo(
    () => ({ cerebrum: G.brainGeometry(), cerebellum: G.cerebellumGeometry(), stem: G.brainstemGeometry() }),
    [],
  )
  return (
    <>
      <mesh geometry={geo.cerebrum} material={tissue} />
      <mesh geometry={geo.cerebellum} material={tissue} position={[0, -0.04, -0.055]} />
      <mesh geometry={geo.stem} material={tissue} position={[0, -0.035, -0.02]} />
    </>
  )
}

function Heart() {
  const muscle = useTissue('heart', TISSUE.heart, { roughness: 0.35 })
  const atria = useTissue('heart', TISSUE.atria, { roughness: 0.4 })
  const artery = useTissue('heart', TISSUE.artery, { roughness: 0.3 })
  const vein = useTissue('heart', TISSUE.vein, { roughness: 0.35 })
  const geo = useMemo(
    () => ({
      ventricles: G.ventriclesGeometry(),
      atrium: G.atriumGeometry(),
      aorta: G.aortaGeometry(),
      pulmonary: G.pulmonaryTrunkGeometry(),
      cava: G.venaCavaGeometry(),
    }),
    [],
  )
  const ventricles = useRef<THREE.Mesh>(null)
  const right = useRef<THREE.Mesh>(null)
  const left = useRef<THREE.Mesh>(null)

  useFrame(() => {
    const rr = runtime.beatInterval
    const v = ventricularSqueeze(runtime.beatClock, rr)
    const a = atrialSqueeze(runtime.beatClock, rr)
    ventricles.current?.scale.set(1 - 0.09 * v, 1 - 0.05 * v, 1 - 0.09 * v)
    right.current?.scale.setScalar(1 - 0.14 * a + 0.05 * v)
    left.current?.scale.setScalar(1 - 0.14 * a + 0.05 * v)
  })

  return (
    <group rotation={[-0.35, 0, 0.45]}>
      <mesh ref={ventricles} geometry={geo.ventricles} material={muscle} position={[0.005, -0.015, 0.005]} />
      <mesh ref={right} geometry={geo.atrium} material={atria} position={[-0.03, 0.035, 0.0]} />
      <mesh ref={left} geometry={geo.atrium} material={atria} position={[0.018, 0.04, -0.025]} />
      <mesh geometry={geo.aorta} material={artery} />
      <mesh geometry={geo.pulmonary} material={vein} />
      <mesh geometry={geo.cava} material={vein} />
    </group>
  )
}

function Lungs() {
  const tissue = useTissue('lungs', TISSUE.lungs, { roughness: 0.6, sheen: 0.9 })
  const airway = useTissue('lungs', TISSUE.airway, { roughness: 0.5 })
  const geo = useMemo(() => ({ left: G.lungGeometry(1), right: G.lungGeometry(-1), airways: G.airwayGeometry() }), [])
  const leftRef = useRef<THREE.Mesh>(null)
  const rightRef = useRef<THREE.Mesh>(null)

  useFrame(() => {
    // Bigger breaths stretch the lungs more; the diaphragm pulls the base down.
    const depth = 0.025 + 0.06 * Math.min(1, runtime.current.vt / 2)
    const fill = runtime.lungVolume * depth
    for (const m of [leftRef.current, rightRef.current]) {
      if (!m) continue
      m.scale.set(1 + fill * 0.8, 1 + fill, 1 + fill * 0.9)
      m.position.y = -fill * 0.06
    }
  })

  return (
    <>
      <mesh ref={leftRef} geometry={geo.left} material={tissue} position={[0.062, -0.01, 0]} />
      <mesh ref={rightRef} geometry={geo.right} material={tissue} position={[-0.062, -0.01, 0]} />
      {geo.airways.map((g, i) => (
        <mesh key={i} geometry={g} material={airway} />
      ))}
    </>
  )
}

/** Abdominal organs ride the diaphragm: they shift down a few millimetres on each breath. */
function useDiaphragm() {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    if (ref.current) ref.current.position.y = -runtime.lungVolume * 0.006 * Math.min(1, runtime.current.vt / 0.8)
  })
  return ref
}

function Liver() {
  const tissue = useTissue('liver', TISSUE.liver, { roughness: 0.3 })
  const geo = useMemo(() => G.liverGeometry(), [])
  const ref = useDiaphragm()
  return (
    <group ref={ref}>
      <mesh geometry={geo} material={tissue} rotation={[0.1, 0, -0.12]} />
    </group>
  )
}

function Stomach() {
  const tissue = useTissue('stomach', TISSUE.stomach, { roughness: 0.4 })
  const geo = useMemo(() => G.stomachGeometry(), [])
  const ref = useDiaphragm()
  return (
    <group ref={ref}>
      <mesh geometry={geo} material={tissue} />
    </group>
  )
}

function Spleen() {
  const tissue = useTissue('spleen', TISSUE.spleen, { roughness: 0.35 })
  const geo = useMemo(() => G.spleenGeometry(), [])
  const ref = useRef<THREE.Mesh>(null)
  useFrame(() => ref.current?.scale.setScalar(Math.cbrt(runtime.current.spleenVolume)))
  return <mesh ref={ref} geometry={geo} material={tissue} rotation={[0.2, 0.5, -0.4]} />
}

function Pancreas() {
  const tissue = useTissue('pancreas', TISSUE.pancreas, { roughness: 0.6 })
  const geo = useMemo(() => G.pancreasGeometry(), [])
  return <mesh geometry={geo} material={tissue} position={[-0.03, 0, 0]} />
}

function Kidneys() {
  const tissue = useTissue('kidneys', TISSUE.kidneys, { roughness: 0.32 })
  const geo = useMemo(() => ({ left: G.kidneyGeometry(1), right: G.kidneyGeometry(-1) }), [])
  return (
    <>
      <mesh geometry={geo.left} material={tissue} position={[0.068, 0.006, 0]} rotation={[0, 0, -0.18]} />
      <mesh geometry={geo.right} material={tissue} position={[-0.068, -0.01, 0]} rotation={[0, 0, 0.18]} />
    </>
  )
}

function Intestines() {
  const small = useTissue('intestines', TISSUE.smallIntestine, { roughness: 0.45 })
  const large = useTissue('intestines', TISSUE.largeIntestine, { roughness: 0.5 })
  const geo = useMemo(() => ({ small: G.smallIntestineGeometry(), large: G.largeIntestineGeometry() }), [])
  return (
    <>
      <mesh geometry={geo.small} material={small} />
      <mesh geometry={geo.large} material={large} />
    </>
  )
}

function Bladder() {
  const tissue = useTissue('bladder', TISSUE.bladder, { roughness: 0.5 })
  const geo = useMemo(() => G.bladderGeometry(), [])
  const ref = useRef<THREE.Mesh>(null)
  useFrame(() => ref.current?.scale.setScalar(0.55 + 0.6 * Math.sqrt(runtime.current.bladderMl / 450)))
  return <mesh ref={ref} geometry={geo} material={tissue} />
}

export function Anatomy({ onPick }: { onPick: (id: OrganId) => void }) {
  return (
    <group>
      <Organ id="brain" onPick={onPick}>
        <Brain />
      </Organ>
      <Organ id="lungs" onPick={onPick}>
        <Lungs />
      </Organ>
      <Organ id="heart" onPick={onPick}>
        <Heart />
      </Organ>
      <Organ id="liver" onPick={onPick}>
        <Liver />
      </Organ>
      <Organ id="stomach" onPick={onPick}>
        <Stomach />
      </Organ>
      <Organ id="spleen" onPick={onPick}>
        <Spleen />
      </Organ>
      <Organ id="pancreas" onPick={onPick}>
        <Pancreas />
      </Organ>
      <Organ id="kidneys" onPick={onPick}>
        <Kidneys />
      </Organ>
      <Organ id="intestines" onPick={onPick}>
        <Intestines />
      </Organ>
      <Organ id="bladder" onPick={onPick}>
        <Bladder />
      </Organ>
    </group>
  )
}
