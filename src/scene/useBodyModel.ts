import { useGLTF } from '@react-three/drei'
import type { BrainRegionId } from '../body/brain'
import { useMemo } from 'react'
import * as THREE from 'three'

import type { Sex } from '../sim/types'

const url = (sex: Sex) => `${import.meta.env.BASE_URL}body-${sex}.glb`
useGLTF.preload(url('male'))

export type PartName =
  | 'skin'
  | 'heart'
  | 'arterial'
  | 'venous'
  | 'lungL'
  | 'lungR'
  | 'airway'
  | 'liver'
  | 'gallbladder'
  | 'pancreas'
  | 'smallIntestine'
  | 'colon'
  | 'kidneys'
  | 'ureters'
  | 'bladder'
  | 'spleen'
  | 'skeleton'
  | 'spinalCord'
  | 'reproductive'
  | BrainRegionId

// Lungs expand downward from the apex as the diaphragm drops, so they scale
// about their top; the bladder fills upward from the pelvic floor.
const PIVOTS: Partial<Record<PartName, 'top' | 'bottom'>> = { lungL: 'top', lungR: 'top', bladder: 'bottom' }

export interface Part {
  geometry: THREE.BufferGeometry
  /** The point the geometry was re-centred on, in body space; animations scale about it. */
  pivot: THREE.Vector3
  /** How much room it needs on screen, metres. */
  radius: number
}

/**
 * The male reference body is Lumen's drawing frame: the hand-traced vessels and
 * the procedural stomach are measured in it. The female body is a different
 * person, so everything in that frame is mapped onto it by matching height and
 * the position of the heart, which is where the traced vessels have to meet the
 * atlas ones.
 */
const MALE_HEIGHT = 1.824
const MALE_HEART = new THREE.Vector3(0.019, 0.476, 0.038)

export interface BodyModel {
  parts: Record<PartName, Part>
  /** Lifts the body so its feet rest on the floor. */
  lift: number
  /** Maps a point measured in the male frame onto this body, in place. */
  toBody: (p: THREE.Vector3) => THREE.Vector3
  /** The scale factor that map applies. */
  frameScale: number
}

/**
 * Loads the HRA body and turns each part into a plain float geometry centred on
 * a pivot, so organs can beat, breathe and swell about their own middle.
 * The GLB is meshopt-compressed and quantized, which is why positions are
 * baked out through the node's matrix rather than used as-is.
 */
export function useBodyModel(sex: Sex): BodyModel {
  const { scene } = useGLTF(url(sex))
  return useMemo(() => {
    scene.updateMatrixWorld(true)
    const parts = {} as Record<PartName, Part>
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
      const box = geometry.boundingBox!
      const pivot = box.getCenter(new THREE.Vector3())
      const name = mesh.name as PartName
      if (PIVOTS[name] === 'top') pivot.y = box.max.y
      if (PIVOTS[name] === 'bottom') pivot.y = box.min.y
      geometry.translate(-pivot.x, -pivot.y, -pivot.z)
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      parts[name] = { geometry, pivot, radius: geometry.boundingSphere!.radius }
    })

    const skin = parts.skin.geometry.boundingBox!
    const lift = -(skin.min.y + parts.skin.pivot.y)
    const frameScale = (skin.max.y - skin.min.y) / MALE_HEIGHT
    const offset = parts.heart.pivot.clone().sub(MALE_HEART.clone().multiplyScalar(frameScale))
    const toBody = (p: THREE.Vector3) => p.multiplyScalar(frameScale).add(offset)
    return { parts, lift, toBody, frameScale }
  }, [scene])
}
