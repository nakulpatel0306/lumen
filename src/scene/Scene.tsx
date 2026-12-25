import { CameraControls, Environment, Html, Lightformer, useProgress } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Bloom, EffectComposer, SMAA, Vignette } from '@react-three/postprocessing'
import { Suspense, useEffect, useRef } from 'react'
import { LAYOUT } from '../body/layout'
import { ORGAN_BY_ID, type OrganId } from '../body/organs'
import { HOLO, VOID } from '../body/palette'
import { useUi } from '../state/store'
import { Body } from './Body'
import { Projector } from './Projector'

const HOME = { position: [1.25, 1.45, 4.6] as const, target: [0, 0.78, 0] as const }

function CameraRig() {
  const controls = useRef<CameraControls>(null)
  const selected = useUi((s) => s.selected)
  const mode = useUi((s) => s.mode)

  useEffect(() => {
    const c = controls.current
    if (!c) return
    if (!selected || mode === 'quiz') {
      c.setLookAt(...HOME.position, ...HOME.target, true)
      return
    }
    const { center, radius } = LAYOUT[selected]
    const [x, y, z] = center
    const distance = Math.max(0.42, radius * 6.5)
    // Approach from the front and a little to the side so depth reads.
    c.setLookAt(x + distance * 0.32, y + distance * 0.12, z + distance, x, y, z, true)
  }, [selected, mode])

  return <CameraControls ref={controls} makeDefault minDistance={0.2} maxDistance={6} smoothTime={0.5} dollySpeed={0.6} />
}

/** A HUD callout for the hovered or selected organ: anchor ring, leader line, name. Hidden in the quiz. */
function OrganCallout() {
  const hovered = useUi((s) => s.hovered)
  const selected = useUi((s) => s.selected)
  const mode = useUi((s) => s.mode)
  const id: OrganId | null = hovered ?? (selected !== 'skin' ? selected : null)
  if (!id || mode === 'quiz') return null
  return (
    <Html position={LAYOUT[id].center} zIndexRange={[20, 0]} pointerEvents="none">
      <div className="callout" key={id}>
        <span className="callout__anchor" />
        <span className="callout__leader" />
        <span className="callout__label">
          <span className="callout__name">{ORGAN_BY_ID[id].name}</span>
          <span className="callout__role">{ORGAN_BY_ID[id].role}</span>
        </span>
      </div>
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
          <Body onPick={onPick} />
        </Suspense>
        <Projector />
        <OrganCallout />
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
