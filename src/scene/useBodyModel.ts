import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import * as THREE from 'three'

const URL = `${import.meta.env.BASE_URL}body.glb`
useGLTF.preload(URL)

export type PartName =
  | 'skin'
  | 'brain'
  | 'heart'
  | 'coronaries'
  | 'organVessels'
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

// Lungs expand downward from the apex as the diaphragm drops, so they scale
// about their top; the bladder fills upward from the pelvic floor.
const PIVOTS: Partial<Record<PartName, 'top' | 'bottom'>> = { lungL: 'top', lungR: 'top', bladder: 'bottom' }

export interface Part {
  geometry: THREE.BufferGeometry
  /** The point the geometry was re-centred on, in body space; animations scale about it. */
  pivot: THREE.Vector3
}

/**
 * Loads the HRA body and turns each part into a plain float geometry centred on
 * a pivot, so organs can beat, breathe and swell about their own middle.
 * The GLB is meshopt-compressed and quantized, which is why positions are
 * baked out through the node's matrix rather than used as-is.
 */
export function useBodyModel() {
  const { scene } = useGLTF(URL)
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
      parts[name] = { geometry, pivot }
    })
    return parts
  }, [scene])
}
