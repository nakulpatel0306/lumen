import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { bodyGeometries } from '../body/geometry'
import { runtime } from '../sim/runtime'
import { useUi } from '../state/store'

// The skin, drawn as a glass specimen: nearly clear face-on, ink-dark at the
// silhouette. Its tint follows skin blood flow and temperature, so you can see
// a sauna flush or the pallor of cold water from across the room.

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vHeight;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec4 mv = viewMatrix * world;
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    vHeight = world.y;
    gl_Position = projectionMatrix * mv;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uTint;
  uniform float uTintAmount;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vHeight;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float rim = pow(1.0 - facing, 2.6);
    // Faint contour bands, like the growth rings of a section.
    float bands = smoothstep(0.92, 1.0, abs(sin(vHeight * 140.0))) * 0.05 * (1.0 - facing);
    vec3 col = mix(uInk, uTint, uTintAmount * (0.4 + 0.6 * facing));
    float alpha = (0.035 + rim * 0.55 + bands + uTintAmount * 0.12) * uOpacity;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

const FLUSH = new THREE.Color('#e2577f')
const CHILL = new THREE.Color('#7f9fd6')

export function Shell() {
  const geo = useMemo(() => bodyGeometries(), [])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uInk: { value: new THREE.Color('#3a2c6e') },
          uTint: { value: new THREE.Color('#e2577f') },
          uTintAmount: { value: 0 },
          uOpacity: { value: 1 },
        },
      }),
    [],
  )

  useFrame((_, dt) => {
    const r = runtime.current
    const rest = runtime.rest
    const flush = Math.min(1, Math.max(0, (r.flows.skin / rest.flows.skin - 1) / 5))
    const chill = Math.min(1, Math.max(0, (rest.skinTemp - r.skinTemp) / 14))
    const u = material.uniforms
    if (flush >= chill) u.uTint.value.copy(FLUSH)
    else u.uTint.value.copy(CHILL)
    const k = Math.min(1, dt * 4)
    u.uTintAmount.value += (Math.max(flush, chill) * 0.75 - u.uTintAmount.value) * k
    const { selected } = useUi.getState()
    const target = selected && selected !== 'skin' ? 0.45 : 1
    u.uOpacity.value += (target - u.uOpacity.value) * k
  })

  return (
    <group renderOrder={10}>
      <mesh geometry={geo.torso} material={material} />
      <mesh geometry={geo.head} material={material} />
      {geo.arms.map((g, i) => (
        <mesh key={`a${i}`} geometry={g} material={material} />
      ))}
      {geo.legs.map((g, i) => (
        <mesh key={`l${i}`} geometry={g} material={material} />
      ))}
    </group>
  )
}
