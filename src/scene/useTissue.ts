import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import type { BrainRegionId } from '../body/brain'
import type { OrganId } from '../body/organs'
import { ARTERIAL, HOLO } from '../body/palette'
import { runtime } from '../sim/runtime'
import type { Readout } from '../sim/types'
import { useUi } from '../state/store'

/** Blood flow to the tissue an organ belongs to, relative to rest. */
export function perfusionRatio(id: OrganId, r: Readout, rest: Readout) {
  const f = r.flows
  const f0 = rest.flows
  switch (id) {
    case 'brain':
      return f.brain / f0.brain
    case 'heart':
      return f.heart / f0.heart
    case 'lungs':
      return r.co / rest.co
    case 'kidneys':
    case 'bladder':
      return f.kidneys / f0.kidneys
    case 'skin':
      return f.skin / f0.skin
    default:
      return f.splanchnic / f0.splanchnic
  }
}

// Starved tissue fades toward a cold slate; well-fed tissue glows arterial.
const GREY = new THREE.Color('#2c3644')
const GLOW_UP = new THREE.Color(ARTERIAL)
const GLOW_HOVER = new THREE.Color(HOLO)

/**
 * A wet-tissue material that reacts to hover, selection and, in flow view, to
 * how much blood the organ is getting compared with rest.
 */
export function useTissue(
  id: OrganId,
  color: string,
  options: { roughness?: number; sheen?: number; brainRegion?: BrainRegionId } = {},
) {
  const base = useMemo(() => new THREE.Color(color), [color])
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: options.roughness ?? 0.42,
        clearcoat: 0.55,
        clearcoatRoughness: 0.3,
        sheen: options.sheen ?? 0.6,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color('#ffd0dc'),
        envMapIntensity: 1.2,
        transparent: true,
      }),
    [color, options.roughness, options.sheen],
  )

  const region = options.brainRegion

  useFrame((_, dt) => {
    const { hovered, selected, hoveredBrain, brainRegion, framePart, view, mode } = useUi.getState()
    const k = Math.min(1, dt * 8)
    const isHovered = region ? hoveredBrain === region : hovered === id
    // Deep structures sit behind the cortex, so picking one clears the way to it.
    const dimmed =
      framePart !== null ||
      (region
        ? (brainRegion !== null && brainRegion !== region) || (selected !== null && selected !== 'brain' && selected !== 'skin')
        : selected !== null && selected !== id && selected !== 'skin' && mode !== 'quiz')

    // The organ the current protocol step is about breathes gently.
    const focused = mode === 'protocols' && !selected && runtime.keyframe?.focus === id && !runtime.playback?.finished
    let emissive = isHovered ? 0.14 : (region ? brainRegion === region : selected === id) ? 0.05 : focused ? 0.12 + 0.1 * Math.sin(performance.now() / 260) : 0
    const tint = material.color.clone().copy(base)
    if (view === 'flow') {
      const ratio = perfusionRatio(id, runtime.current, runtime.rest)
      if (ratio < 1) tint.lerp(GREY, Math.min(1, (1 - ratio) * 1.3))
      else emissive = Math.max(emissive, Math.min(1.4, (ratio - 1) * 0.7))
    }
    material.color.lerp(tint, k)
    material.emissive.copy(isHovered || (focused && view !== 'flow') ? GLOW_HOVER : GLOW_UP)
    material.emissiveIntensity += (emissive - material.emissiveIntensity) * k
    const opacity = dimmed ? (region ? 0.07 : 0.12) : 1
    material.opacity += (opacity - material.opacity) * k
    material.depthWrite = material.opacity > 0.95
  })

  return material
}
