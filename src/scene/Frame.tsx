import { useGLTF } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { FrameBounds } from '../body/frames'
import { FRAME_PARTS, type FramePartId } from '../body/frameParts'
import { runtime } from '../sim/runtime'
import { useUi } from '../state/store'
import { hologramMaterial } from './hologram'
import type { BodyModel } from './useBodyModel'

const URL = `${import.meta.env.BASE_URL}frame.glb`
useGLTF.preload(URL)

export interface FramePiece {
  geometry: THREE.BufferGeometry
  pivot: THREE.Vector3
  radius: number
}

/**
 * The skeleton and the muscles. Both come from BodyParts3D, fitted in
 * scripts/extract-frame.ts to the male reference frame, so on the female body
 * they ride the same mapping as the hand-traced vessels.
 */
function useFrameModel() {
  const { scene } = useGLTF(URL)
  return useMemo(() => {
    scene.updateMatrixWorld(true)
    const pieces = {} as Record<FramePartId, FramePiece>
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const src = mesh.geometry.getAttribute('position')
      const v = new THREE.Vector3()
      const positions = new Float32Array(src.count * 3)
      for (let i = 0; i < src.count; i++) {
        v.fromBufferAttribute(src, i).applyMatrix4(mesh.matrixWorld)
        positions.set([v.x, v.y, v.z], i * 3)
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setIndex(mesh.geometry.getIndex())
      geometry.computeBoundingBox()
      const pivot = geometry.boundingBox!.getCenter(new THREE.Vector3())
      geometry.translate(-pivot.x, -pivot.y, -pivot.z)
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      pieces[mesh.name as FramePartId] = { geometry, pivot, radius: geometry.boundingSphere!.radius }
    })
    return pieces
  }, [scene])
}

const BONE = '#cfe6f5'
const MUSCLE = '#c25563'

function Piece({ id, piece, kind }: { id: FramePartId; piece: FramePiece; kind: 'bone' | 'muscle' }) {
  const material = useMemo(
    () =>
      kind === 'bone'
        ? new THREE.MeshPhysicalMaterial({ color: BONE, roughness: 0.55, clearcoat: 0.3, transparent: true })
        : new THREE.MeshPhysicalMaterial({ color: MUSCLE, roughness: 0.52, sheen: 0.5, sheenColor: new THREE.Color('#ffd0cc'), transparent: true }),
    [kind],
  )

  useFrame((_, dt) => {
    const { framePart, hoveredFrame, selected, view } = useUi.getState()
    const k = Math.min(1, dt * 8)
    const isHovered = hoveredFrame === id
    const dimmed = (framePart !== null && framePart !== id) || (selected !== null && selected !== 'skin')
    material.emissive.set(isHovered || framePart === id ? '#9fe8ff' : '#ff8d7a')
    // Working muscle takes a bigger share of the blood, so it warms in flow view.
    let emissive = isHovered || framePart === id ? 0.2 : 0
    if (kind === 'muscle' && view === 'flow') {
      const ratio = runtime.current.flows.muscle / runtime.rest.flows.muscle
      emissive = Math.max(emissive, Math.min(1.2, (ratio - 1) * 0.35))
    }
    material.emissiveIntensity += (emissive - material.emissiveIntensity) * k
    const opacity = dimmed ? 0.1 : 1
    material.opacity += (opacity - material.opacity) * k
    material.depthWrite = material.opacity > 0.95
  })

  const over = (e: ThreeEvent<PointerEvent>) => {
    const { layers } = useUi.getState()
    if (!layers[kind === 'bone' ? 'skeleton' : 'muscles']) return
    e.stopPropagation()
    useUi.getState().hoverFrame(id)
    document.body.style.cursor = 'pointer'
  }
  const out = () => {
    if (useUi.getState().hoveredFrame === id) useUi.getState().hoverFrame(null)
    document.body.style.cursor = ''
  }
  const click = (e: ThreeEvent<MouseEvent>) => {
    const { layers } = useUi.getState()
    if (!layers[kind === 'bone' ? 'skeleton' : 'muscles']) return
    e.stopPropagation()
    useUi.getState().selectFrame(id)
  }

  return (
    <mesh geometry={piece.geometry} material={material} position={piece.pivot} onPointerOver={over} onPointerOut={out} onClick={click} />
  )
}

export function Frame({ model }: { model: BodyModel }) {
  const pieces = useFrameModel()
  const layers = useUi((s) => s.layers)
  const spinalCord = model.parts.spinalCord
  const cord = useMemo(() => hologramMaterial('#bfe9ff', 0.32, 0), [])
  // Measured in the male frame, like the traced vessels.
  const position = useMemo(() => model.toBody(new THREE.Vector3()), [model])

  // The camera needs each part's place in the lifted world, and the frame loads
  // on its own schedule, so it registers its own bounds once both are ready.
  useEffect(() => {
    const bounds: FrameBounds = {}
    for (const [id, piece] of Object.entries(pieces)) {
      const at = piece.pivot.clone().multiplyScalar(model.frameScale).add(position)
      bounds[id as FramePartId] = { center: [at.x, at.y + model.lift, at.z], radius: piece.radius * model.frameScale }
    }
    useUi.getState().setFrameBounds(bounds)
  }, [pieces, model, position])

  return (
    <group position={position} scale={model.frameScale}>
      <group visible={layers.muscles}>
        {FRAME_PARTS.filter((p) => p.kind === 'muscle' && pieces[p.id]).map((p) => (
          <Piece key={p.id} id={p.id} piece={pieces[p.id]!} kind="muscle" />
        ))}
      </group>
      <group visible={layers.skeleton}>
        {FRAME_PARTS.filter((p) => p.kind === 'bone' && pieces[p.id]).map((p) => (
          <Piece key={p.id} id={p.id} piece={pieces[p.id]!} kind="bone" />
        ))}
      </group>
      {spinalCord && (
        <group visible={layers.skeleton} scale={1 / model.frameScale} position={position.clone().negate()}>
          <mesh geometry={spinalCord.geometry} position={spinalCord.pivot} material={cord} raycast={() => null} renderOrder={9} />
        </group>
      )}
    </group>
  )
}
