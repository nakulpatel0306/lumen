import { CameraControls, Environment, Html, Lightformer } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { LAYOUT } from '../body/layout'
import { ORGAN_BY_ID, type OrganId } from '../body/organs'
import { useUi } from '../state/store'
import { Anatomy } from './Anatomy'
import { Shell } from './Shell'
import { Vessels } from './Vessels'

const HOME = { position: [0.62, 1.42, 2.4] as const, target: [0, 1.15, 0] as const }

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
    const distance = Math.max(0.5, radius * 6.5)
    // Approach from the front and a little to the side so depth reads.
    c.setLookAt(x + distance * 0.32, y + distance * 0.12, z + distance, x, y, z, true)
  }, [selected, mode])

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={0.18}
      maxDistance={3.2}
      smoothTime={0.45}
      dollySpeed={0.6}
    />
  )
}

/** A floating name for the hovered or selected organ. Hidden in the quiz. */
function OrganLabel() {
  const hovered = useUi((s) => s.hovered)
  const selected = useUi((s) => s.selected)
  const mode = useUi((s) => s.mode)
  const id: OrganId | null = hovered ?? (selected !== 'skin' ? selected : null)
  if (!id || mode === 'quiz') return null
  const { center, radius } = LAYOUT[id]
  return (
    <Html position={[center[0] + radius * 0.9, center[1] + radius * 0.55, center[2]]} zIndexRange={[20, 0]} pointerEvents="none">
      <div className="organ-tag">
        <span className="organ-tag__name">{ORGAN_BY_ID[id].name}</span>
        <span className="organ-tag__role">{ORGAN_BY_ID[id].role}</span>
      </div>
    </Html>
  )
}

export function Scene({ onPick }: { onPick: (id: OrganId) => void }) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 30, near: 0.02, far: 20, position: [...HOME.position] }}
      onPointerMissed={() => {
        if (useUi.getState().mode !== 'quiz') useUi.getState().select(null)
      }}
    >
      <hemisphereLight args={['#fff4f8', '#c9c2e6', 0.9]} />
      <directionalLight position={[1.2, 2.6, 2]} intensity={1.6} color="#fffaf5" />
      <directionalLight position={[-1.5, 1.2, -1]} intensity={0.6} color="#d8d0ff" />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={1.6} position={[0, 3, 2]} scale={[4, 2, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={0.8} position={[-3, 1, 0]} rotation-y={Math.PI / 2} scale={[3, 2, 1]} color="#ffd6e6" />
        <Lightformer form="rect" intensity={0.8} position={[3, 1, 0]} rotation-y={-Math.PI / 2} scale={[3, 2, 1]} color="#d9d2ff" />
      </Environment>
      <Anatomy onPick={onPick} />
      <Vessels />
      <Shell />
      <OrganLabel />
      <CameraRig />
    </Canvas>
  )
}
