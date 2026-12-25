import { Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { HOLO } from '../body/palette'

// The emitter the body stands on: a disc of rings and ticks, two counter-
// rotating arcs, and a faint column of light rising to head height.

const discFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float a = atan(p.y, p.x);
    float rings = smoothstep(0.97, 1.0, 0.5 + 0.5 * cos(r * 62.0)) * 0.35;
    float ticks = step(0.86, r) * step(r, 0.93) * smoothstep(0.7, 1.0, 0.5 + 0.5 * cos(a * 72.0));
    float edge = smoothstep(0.02, 0.0, abs(r - 0.97)) + smoothstep(0.012, 0.0, abs(r - 0.62)) * 0.6;
    float pulse = exp(-pow((r - fract(uTime * 0.25)) * 9.0, 2.0)) * 0.5;
    float glow = (1.0 - r) * 0.18;
    float alpha = (rings + ticks * 0.7 + edge + pulse + glow) * (1.0 - smoothstep(0.9, 1.0, r) * 0.4);
    gl_FragColor = vec4(uColor * alpha, alpha);
    #include <colorspace_fragment>
  }
`

const columnFragment = /* glsl */ `
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float fade = pow(1.0 - vUv.y, 2.2) * 0.12;
    gl_FragColor = vec4(uColor * fade, fade);
    #include <colorspace_fragment>
  }
`

const uvVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

function additive(fragmentShader: string, uniforms: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    vertexShader: uvVertex,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
}

export function Projector() {
  const disc = useMemo(() => additive(discFragment, { uColor: { value: new THREE.Color(HOLO) }, uTime: { value: 0 } }), [])
  const column = useMemo(() => additive(columnFragment, { uColor: { value: new THREE.Color(HOLO) } }), [])
  const arcs = useRef<THREE.Group>(null)
  useFrame((state, dt) => {
    disc.uniforms.uTime.value = state.clock.elapsedTime
    const g = arcs.current
    if (!g) return
    g.children[0].rotation.z += dt * 0.18
    g.children[1].rotation.z -= dt * 0.11
  })
  return (
    <group raycast={() => null}>
      <mesh material={disc} rotation-x={-Math.PI / 2} position-y={0.002}>
        <planeGeometry args={[1.7, 1.7]} />
      </mesh>
      <group ref={arcs} rotation-x={-Math.PI / 2} position-y={0.006}>
        <mesh>
          <ringGeometry args={[0.92, 0.935, 96, 1, 0, Math.PI * 1.2]} />
          <meshBasicMaterial color={HOLO} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh>
          <ringGeometry args={[0.98, 0.99, 96, 1, 0, Math.PI * 0.5]} />
          <meshBasicMaterial color={HOLO} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
      <mesh material={column} position-y={1.05}>
        <cylinderGeometry args={[0.62, 0.8, 2.1, 64, 1, true]} />
      </mesh>
      <Sparkles count={70} scale={[1.3, 2, 1.3]} position={[0, 1, 0]} size={0.9} speed={0.2} opacity={0.35} color={HOLO} />
    </group>
  )
}
