import * as THREE from 'three'
import type { BrainRegionId } from './brain'
import { BRAIN_REGIONS } from './brain'
import type { FramePartId } from './frameParts'
import type { OrganId } from './organs'
import { STOMACH_AT } from './stomach'
import type { BodyModel, PartName } from '../scene/useBodyModel'

/** Where a structure sits in the lifted world and how much room it needs on screen. */
export interface Frame {
  center: [number, number, number]
  radius: number
}

export interface Frames {
  organs: Partial<Record<OrganId, Frame>>
  brain: Partial<Record<BrainRegionId, Frame>>
}

/** The skeleton and muscle layer loads on its own, so it keeps its own bounds. */
export type FrameBounds = Partial<Record<FramePartId, Frame>>

/** Which model parts make up each organ. The stomach is drawn, not extracted. */
const ORGAN_PARTS: Partial<Record<OrganId, PartName[]>> = {
  heart: ['heart'],
  lungs: ['lungL', 'lungR'],
  liver: ['liver', 'gallbladder'],
  spleen: ['spleen'],
  pancreas: ['pancreas'],
  kidneys: ['kidneys', 'ureters'],
  intestines: ['smallIntestine', 'colon'],
  bladder: ['bladder'],
  reproductive: ['reproductive'],
  skin: ['skin'],
  brain: BRAIN_REGIONS.map((r) => r.id),
}

function frameOf(model: BodyModel, names: PartName[], lift: number): Frame | undefined {
  const box = new THREE.Box3()
  let found = false
  for (const name of names) {
    const part = model.parts[name]
    if (!part) continue
    const b = part.geometry.boundingBox!
    box.union(new THREE.Box3(b.min.clone().add(part.pivot), b.max.clone().add(part.pivot)))
    found = true
  }
  if (!found) return undefined
  const center = box.getCenter(new THREE.Vector3())
  return { center: [center.x, center.y + lift, center.z], radius: box.getSize(new THREE.Vector3()).length() / 2 }
}

/**
 * Read every structure's position straight off the model that is loaded, so the
 * camera frames the right thing whichever reference body is on screen.
 */
export function buildFrames(model: BodyModel): Frames {
  const lift = model.lift
  const organs: Frames['organs'] = {}
  for (const [id, names] of Object.entries(ORGAN_PARTS) as [OrganId, PartName[]][]) {
    const frame = frameOf(model, names, lift)
    if (frame) organs[id] = frame
  }
  const at = model.toBody(STOMACH_AT.clone())
  organs.stomach = { center: [at.x, at.y + lift, at.z], radius: 0.08 * model.frameScale }

  const brain: Frames['brain'] = {}
  for (const region of BRAIN_REGIONS) {
    const frame = frameOf(model, [region.id], lift)
    if (frame) brain[region.id] = frame
  }
  return { organs, brain }
}
