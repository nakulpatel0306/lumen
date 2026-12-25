import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import * as G from '../body/geometry'
import { TISSUE } from '../body/palette'
import { runtime } from '../sim/runtime'

// Great vessels drawn with a travelling pulse: each heartbeat sends a bright
// band down the aorta, timed to the same display clock as the heart.

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uPulse;
  uniform float uStrength;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float light = 0.55 + 0.45 * max(dot(vNormal, normalize(vec3(0.3, 0.8, 0.6))), 0.0);
    float rim = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.0);
    float band = exp(-pow((vUv.x - uPulse) * 9.0, 2.0)) * uStrength;
    vec3 col = uColor * light + vec3(1.0, 0.85, 0.9) * band * 0.6 + rim * 0.15;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

function useVesselMaterial(color: string, pulsatile: boolean) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { uColor: { value: new THREE.Color(color) }, uPulse: { value: 0 }, uStrength: { value: 0 } },
      }),
    [color],
  )
  useFrame(() => {
    if (!pulsatile) return
    // Pulse wave velocity in the aorta is several metres per second, so the
    // band crosses this short length within a few tenths of a second.
    const t = runtime.beatClock
    material.uniforms.uPulse.value = t / 0.35
    material.uniforms.uStrength.value = t < 0.4 ? Math.min(1, runtime.current.sv / 80) : 0
  })
  return material
}

export function Vessels() {
  const artery = useVesselMaterial(TISSUE.artery, true)
  const vein = useVesselMaterial(TISSUE.vein, false)
  const urine = useVesselMaterial('#e9d38f', false)
  const geo = useMemo(
    () => ({
      aorta: G.aortaDescendingGeometry(),
      iliacs: [G.iliacGeometry(1), G.iliacGeometry(-1)],
      cava: G.tube([G.v3(-0.025, 1.25, -0.03), G.v3(-0.03, 1.1, -0.045), G.v3(-0.022, 0.98, -0.04), G.v3(-0.012, 0.9, -0.03)], () => 0.0095, 64, 14),
      ureters: [G.ureterGeometry(1), G.ureterGeometry(-1)],
    }),
    [],
  )
  return (
    <group>
      <mesh geometry={geo.aorta} material={artery} />
      {geo.iliacs.map((g, i) => (
        <mesh key={i} geometry={g} material={artery} />
      ))}
      <mesh geometry={geo.cava} material={vein} />
      {geo.ureters.map((g, i) => (
        <mesh key={i} geometry={g} material={urine} />
      ))}
    </group>
  )
}
