import { CameraControls, Environment, Html, Lightformer, useProgress } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, SMAA, Vignette } from '@react-three/postprocessing'
import { Suspense, useEffect, useRef } from 'react'
import { FRAME_BY_ID, type FramePartId } from '../body/frameParts'
import { BRAIN_BY_ID, type BrainRegionId } from '../body/brain'
import { organName, organRole, type OrganId } from '../body/organs'
import { HOLO, VOID } from '../body/palette'
import type { Sex } from '../sim/types'
import { useUi, type Facing } from '../state/store'
import { Body } from './Body'
import { Projector } from './Projector'

const HOME = { position: [1.25, 1.45, 4.6] as const, target: [0, 0.78, 0] as const }
// camera-controls measures azimuth from the front, positive toward the body's left.
const SIDES: Partial<Record<Facing, number>> = { front: 0, left: Math.PI / 2, back: Math.PI, right: -Math.PI / 2 }
const TURNTABLE = 0.16

function CameraRig() {
  const controls = useRef<CameraControls>(null)
  const selected = useUi((s) => s.selected)
  const brainRegion = useUi((s) => s.brainRegion)
  const framePart = useUi((s) => s.framePart)
  const frames = useUi((s) => s.frames)
  const frameBounds = useUi((s) => s.frameBounds)
  const mode = useUi((s) => s.mode)
  const facing = useUi((s) => s.facing)

  useEffect(() => {
    const c = controls.current
    if (!c) return
    // Open on a wide, high shot so the body flies in to its resting framing.
    c.setLookAt(0.4, 2.8, 8.5, 0, 0.9, 0, false)
    const stop = () => useUi.getState().setSpin(false)
    c.addEventListener('controlstart', stop)
    return () => c.removeEventListener('controlstart', stop)
  }, [])

  useEffect(() => {
    const c = controls.current
    if (!c || !facing) return
    if (facing.side === 'cw' || facing.side === 'ccw') {
      c.rotate(facing.side === 'cw' ? -Math.PI / 4 : Math.PI / 4, 0, true)
      return
    }
    // Take the short way round from wherever the turntable left the camera.
    const now = c.azimuthAngle
    const turn = ((((SIDES[facing.side]! - now) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI
    c.rotateTo(now + turn, Math.PI / 2 - 0.12, true)
  }, [facing])

  useFrame((_, dt) => {
    const c = controls.current
    const { spin, selected, brainRegion, framePart } = useUi.getState()
    if (c && spin && !selected && !brainRegion && !framePart) c.azimuthAngle += TURNTABLE * dt
  })

  useEffect(() => {
    const c = controls.current
    if (!c) return
    if ((!selected && !brainRegion && !framePart) || mode === 'quiz') {
      c.setLookAt(...HOME.position, ...HOME.target, true)
      return
    }
    const frame = brainRegion
      ? frames?.brain[brainRegion]
      : framePart
        ? frameBounds[framePart]
        : selected
          ? frames?.organs[selected]
          : undefined
    if (!frame) return
    const { center, radius } = frame
    const [x, y, z] = center
    const distance = Math.max(0.42, radius * 6.5)
    // Approach from the front and a little to the side so depth reads.
    c.setLookAt(x + distance * 0.32, y + distance * 0.12, z + distance, x, y, z, true)
  }, [selected, brainRegion, framePart, mode, frames, frameBounds])

  return <CameraControls ref={controls} makeDefault minDistance={0.2} maxDistance={6} smoothTime={0.5} dollySpeed={0.6} />
}

/** A HUD callout for whatever is hovered or selected: anchor ring, leader line, name. Hidden in the quiz. */
function Callout() {
  const hovered = useUi((s) => s.hovered)
  const selected = useUi((s) => s.selected)
  const hoveredBrain = useUi((s) => s.hoveredBrain)
  const brainRegion = useUi((s) => s.brainRegion)
  const hoveredFrame = useUi((s) => s.hoveredFrame)
  const framePart = useUi((s) => s.framePart)
  const frames = useUi((s) => s.frames)
  const frameBounds = useUi((s) => s.frameBounds)
  const sex = useUi((s) => s.sex)
  const mode = useUi((s) => s.mode)
  if (mode === 'quiz' || !frames) return null

  const brainId = hoveredBrain ?? brainRegion
  const organId: OrganId | null = hovered ?? (selected !== 'skin' ? selected : null)
  // What the pointer is on wins over what is merely selected.
  const frameId = hoveredFrame ?? framePart
  const target = hoveredBrain
    ? { frame: frames.brain[hoveredBrain], ...labelForBrain(hoveredBrain) }
    : hoveredFrame
      ? { frame: frameBounds[hoveredFrame], ...labelForFrame(hoveredFrame) }
      : hovered
        ? { frame: frames.organs[hovered], ...labelForOrgan(hovered, sex) }
        : brainId
          ? { frame: frames.brain[brainId], ...labelForBrain(brainId) }
          : frameId
            ? { frame: frameBounds[frameId], ...labelForFrame(frameId) }
            : organId
              ? { frame: frames.organs[organId], ...labelForOrgan(organId, sex) }
              : null
  if (!target?.frame) return null
  return (
    <Html position={target.frame.center} zIndexRange={[20, 0]} pointerEvents="none">
      <div className="callout" key={target.name}>
        <span className="callout__anchor" />
        <span className="callout__leader" />
        <span className="callout__label">
          <span className="callout__name">{target.name}</span>
          <span className="callout__role">{target.role}</span>
        </span>
      </div>
    </Html>
  )
}

function labelForBrain(id: BrainRegionId) {
  const region = BRAIN_BY_ID[id]
  return { name: region.name, role: region.role }
}

function labelForFrame(id: FramePartId) {
  const part = FRAME_BY_ID[id]
  return { name: part.name, role: part.role }
}

function labelForOrgan(id: OrganId, sex: Sex) {
  return { name: organName(id, sex), role: organRole(id, sex) }
}

/** Names the vessel under the pointer, pinned where the pointer meets it. */
function VesselTag() {
  const vessel = useUi((s) => s.vessel)
  const mode = useUi((s) => s.mode)
  if (!vessel || mode === 'quiz') return null
  return (
    <Html position={vessel.point} zIndexRange={[20, 0]} pointerEvents="none">
      <span className="vessel-tag">{vessel.name}</span>
    </Html>
  )
}

function LoadingVeil() {
  const { active, progress } = useProgress()
  if (!active && progress >= 100) return null
  return (
    <div className="veil" role="status">
      <span className="veil__ring" />
      <span className="veil__text">Calibrating body model {Math.round(progress)}%</span>
    </div>
  )
}

export function Scene({ onPick }: { onPick: (id: OrganId) => void }) {
  return (
    <>
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        camera={{ fov: 30, near: 0.02, far: 30, position: [...HOME.position] }}
        onPointerMissed={() => {
          if (useUi.getState().mode !== 'quiz') useUi.getState().select(null)
        }}
      >
        <color attach="background" args={[VOID]} />
        <fog attach="fog" args={[VOID, 5, 11]} />
        <hemisphereLight args={['#bcd9ff', '#1a0d14', 0.55]} />
        <directionalLight position={[1.2, 2.6, 2.4]} intensity={2.2} color="#fff4f0" />
        <directionalLight position={[-2, 1.6, -1.6]} intensity={1.4} color={HOLO} />
        <pointLight position={[0, 0.15, 0.6]} intensity={1.2} distance={2.5} color={HOLO} />
        <Environment resolution={128}>
          <Lightformer form="rect" intensity={2} position={[0, 3, 2]} scale={[4, 1.2, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={1.6} position={[-3, 1.2, -1]} rotation-y={Math.PI / 2} scale={[4, 0.4, 1]} color={HOLO} />
          <Lightformer form="rect" intensity={1.2} position={[3, 1.2, 1]} rotation-y={-Math.PI / 2} scale={[4, 0.4, 1]} color="#ff6f8e" />
        </Environment>
        <Suspense fallback={null}>
          <Body onPick={onPick} onPickRegion={(id) => useUi.getState().selectBrain(id)} />
        </Suspense>
        <Projector />
        <Callout />
        <VesselTag />
        <CameraRig />
        {/* MSAA render targets come back black on some GPUs and software
            renderers, so antialiasing is done with SMAA instead. */}
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.55} luminanceSmoothing={0.2} intensity={0.9} radius={0.7} />
          <Vignette offset={0.25} darkness={0.75} />
          <SMAA />
        </EffectComposer>
      </Canvas>
      <LoadingVeil />
    </>
  )
}
