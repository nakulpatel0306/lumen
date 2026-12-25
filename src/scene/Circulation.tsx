import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { ARTERIAL, VENOUS } from '../body/palette'
import type { Flows } from '../sim/types'
import { runtime } from '../sim/runtime'
import { useUi } from '../state/store'
import type { BodyModel, Part } from './useBodyModel'
import { buildNetwork, HEART, REGION_INDEX } from './vesselNetwork'

// Two clocks drive the blood. The pulse wave leaves the heart on every beat and
// runs out along the arteries at about 6 m/s, swelling each wall as it passes.
// The blood itself moves far slower, and each region's stream speeds up or
// slows with that region's share of the cardiac output in the simulation.
const PULSE_SPEED = 6
/** Display speeds at resting flow, m/s. Real mean velocities are lower; these read at a glance. */
const ARTERIAL_SPEED = 0.2
const VENOUS_SPEED = 0.09

const REGION_FLOW: (keyof Flows)[] = ['muscle', 'brain', 'skin', 'splanchnic']

const wallVertex = /* glsl */ `
  attribute float aFlow;
  attribute float aDist;
  attribute float aRegion;
  attribute float aPath;
  uniform float uFront;
  uniform float uStrength;
  uniform float uHover;
  varying float vHover;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vFlow;
  varying float vRegion;
  varying float vPulse;
  void main() {
    vPulse = exp(-pow((aDist - uFront) * 9.0, 2.0)) * uStrength;
    vec3 p = position + normal * vPulse * 0.0012;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    vFlow = aFlow;
    vRegion = aRegion;
    vHover = abs(aPath - uHover) < 0.5 ? 1.0 : 0.0;
    gl_Position = projectionMatrix * mv;
  }
`

const wallFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uShift[4];
  uniform float uOpacity;
  uniform float uGlow;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vFlow;
  varying float vRegion;
  varying float vPulse;
  varying float vHover;
  void main() {
    float facing = max(dot(normalize(vNormal), normalize(vView)), 0.0);
    int r = int(vRegion + 0.5);
    float shift = r == 0 ? uShift[0] : r == 1 ? uShift[1] : r == 2 ? uShift[2] : uShift[3];
    // Soft bands drifting downstream, so the direction of flow reads even on still frames.
    float band = fract((vFlow - shift) * 18.0);
    float streak = smoothstep(0.0, 0.2, band) * smoothstep(0.7, 0.2, band);
    vec3 col = uColor * (0.3 + 0.45 * facing) + uColor * pow(1.0 - facing, 2.0) * 0.9;
    col += uColor * streak * 0.45 * uGlow;
    col += vec3(1.0, 0.82, 0.86) * vPulse * 2.0;
    col = mix(col, uColor * 1.6 + 0.35, vHover * 0.8);
    float alpha = uOpacity * clamp(0.5 + 0.5 * (1.0 - facing) + vPulse + vHover, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

const cellVertex = /* glsl */ `
  attribute float aRow;
  attribute float aPhase;
  attribute float aLen;
  attribute float aRegion;
  attribute float aBlood;
  attribute vec3 aJitter;
  uniform sampler2D uPaths;
  uniform float uArterial[4];
  uniform float uVenous[4];
  uniform float uSize;
  uniform float uPixel;
  varying float vBlood;
  varying float vFade;
  const float N = 64.0;
  float pick(float a[4], int r) { return r == 0 ? a[0] : r == 1 ? a[1] : r == 2 ? a[2] : a[3]; }
  void main() {
    int r = int(aRegion + 0.5);
    float shift = aBlood > 0.5 ? pick(uArterial, r) : pick(uVenous, r);
    float u = fract(aPhase + shift * aJitter.z / aLen);
    float s = (u * (N - 1.0) + 0.5) / N;
    vec4 here = texture2D(uPaths, vec2(s, aRow));
    float ds = s > 0.98 ? -1.0 / N : 1.0 / N;
    vec4 next = texture2D(uPaths, vec2(s + ds, aRow));
    vec3 t = normalize((next.xyz - here.xyz) * sign(ds) + 1e-6);
    vec3 side = normalize(cross(t, abs(t.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 up = cross(t, side);
    vec3 pos = here.xyz + (side * aJitter.x + up * aJitter.y) * here.w;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = uSize * uPixel / -mv.z;
    gl_Position = projectionMatrix * mv;
    vBlood = aBlood;
    // Fade in and out at the ends of each vessel so cells don't pop.
    vFade = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.95, u);
  }
`

const cellFragment = /* glsl */ `
  uniform float uOpacity;
  varying float vBlood;
  varying float vFade;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    // A biconcave hint: brighter rim, dimmer middle, like a red cell seen face-on.
    float disc = smoothstep(0.5, 0.36, d) * (0.65 + 0.35 * smoothstep(0.05, 0.3, d));
    vec3 col = mix(vec3(0.42, 0.5, 1.25), vec3(1.6, 0.26, 0.36), vBlood);
    gl_FragColor = vec4(col, disc * vFade * uOpacity);
    #include <colorspace_fragment>
  }
`

function wallMaterial(color: string, shift: number[]) {
  return new THREE.ShaderMaterial({
    vertexShader: wallVertex,
    fragmentShader: wallFragment,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uShift: { value: shift },
      uFront: { value: 0 },
      uStrength: { value: 0 },
      uOpacity: { value: 1 },
      uGlow: { value: 1 },
      uHover: { value: -1 },
    },
  })
}

/** Adds the flow attributes to an atlas vessel mesh, measured straight from the heart. */
function tagAtlasVessels(part: Part, toHeart: boolean) {
  const g = part.geometry
  if (g.getAttribute('aFlow')) return g
  const pos = g.getAttribute('position')
  const n = pos.count
  const flow = new Float32Array(n)
  const dist = new Float32Array(n)
  const v = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).add(part.pivot)
    dist[i] = v.distanceTo(HEART) * 1.1
    // Venous blood flows toward the heart, so downstream is shrinking distance.
    flow[i] = toHeart ? -dist[i] : dist[i]
  }
  g.setAttribute('aFlow', new THREE.BufferAttribute(flow, 1))
  g.setAttribute('aDist', new THREE.BufferAttribute(dist, 1))
  g.setAttribute('aRegion', new THREE.BufferAttribute(new Float32Array(n).fill(REGION_INDEX.trunk), 1))
  // Not one of the named paths, so it never lights up on hover.
  g.setAttribute('aPath', new THREE.BufferAttribute(new Float32Array(n).fill(-10), 1))
  return g
}

export function Circulation({ parts, model }: { parts: Record<string, Part>; model: BodyModel }) {
  const network = useMemo(() => buildNetwork(), [])
  const { size, gl, camera } = useThree()

  const { arterial, venous, arterialShift, venousShift, cells } = useMemo(() => {
    const arterialShift = [0, 0, 0, 0]
    const venousShift = [0, 0, 0, 0]
    const cells = new THREE.ShaderMaterial({
      vertexShader: cellVertex,
      fragmentShader: cellFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPaths: { value: network.cellTexture },
        uArterial: { value: arterialShift },
        uVenous: { value: venousShift },
        uSize: { value: 0.0034 },
        uPixel: { value: 1 },
        uOpacity: { value: 1 },
      },
    })
    return { arterial: wallMaterial(ARTERIAL, arterialShift), venous: wallMaterial(VENOUS, venousShift), arterialShift, venousShift, cells }
  }, [network])

  // The traced network is measured in the male frame; the atlas vessels are
  // already in this body's own, so only the traced half is mapped across.
  const traced = useMemo(() => {
    const at = model.toBody(new THREE.Vector3())
    return { position: at as THREE.Vector3, scale: model.frameScale }
  }, [model])

  const atlasArterial = useMemo(() => tagAtlasVessels(parts.arterial, false), [parts])
  const atlasVenous = useMemo(() => tagAtlasVessels(parts.venous, true), [parts])

  useFrame((_, dt) => {
    const r = runtime.current
    const rest = runtime.rest
    // Blood surges out of the heart in systole and coasts through diastole.
    const surge = 0.45 + 1.2 * Math.exp(-runtime.beatClock * 5)
    REGION_FLOW.forEach((key, i) => {
      const ratio = THREE.MathUtils.clamp(r.flows[key] / rest.flows[key], 0.3, 6)
      arterialShift[i] += ARTERIAL_SPEED * ratio * surge * dt
      venousShift[i] += VENOUS_SPEED * ratio * dt
    })

    const front = runtime.beatClock * PULSE_SPEED
    arterial.uniforms.uFront.value = front
    arterial.uniforms.uStrength.value = front < 2.2 ? Math.min(1.2, r.sv / 75) * (1 - front / 2.6) : 0

    const { selected, mode, view } = useUi.getState()
    const dim = selected && selected !== 'heart' && mode !== 'quiz'
    const k = Math.min(1, dt * 6)
    for (const m of [arterial, venous, cells]) {
      m.uniforms.uOpacity.value += ((dim ? 0.18 : 1) - m.uniforms.uOpacity.value) * k
    }
    const glow = view === 'flow' ? 2.2 : 1
    for (const m of [arterial, venous]) m.uniforms.uGlow.value += (glow - m.uniforms.uGlow.value) * k

    const fov = (camera as THREE.PerspectiveCamera).fov
    cells.uniforms.uPixel.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((fov * Math.PI) / 360))
  })

  const hover = (e: ThreeEvent<PointerEvent>) => {
    // Hidden objects still take raycasts, so a hidden layer has to opt out itself.
    if (!useUi.getState().layers.vessels) return
    e.stopPropagation()
    const path = (e.object as THREE.Mesh).geometry.getAttribute('aPath')
    const face = e.face
    if (!path || !face) return
    const index = path.getX(face.a)
    for (const m of [arterial, venous]) m.uniforms.uHover.value = index
    useUi.getState().hoverVessel({ name: network.names[index], point: e.point.toArray() })
  }
  const leave = () => {
    for (const m of [arterial, venous]) m.uniforms.uHover.value = -1
    useUi.getState().hoverVessel(null)
  }

  return (
    <group>
      <mesh geometry={atlasArterial} position={parts.arterial.pivot} material={arterial} renderOrder={5} raycast={() => null} />
      <mesh geometry={atlasVenous} position={parts.venous.pivot} material={venous} renderOrder={5} raycast={() => null} />
      <group position={traced.position} scale={traced.scale}>
        <mesh geometry={network.geometry.arterial} material={arterial} renderOrder={6} raycast={() => null} />
        <mesh geometry={network.geometry.venous} material={venous} renderOrder={6} raycast={() => null} />
        <mesh geometry={network.hit} onPointerMove={hover} onPointerOut={leave}>
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
        <points geometry={network.cells} material={cells} renderOrder={7} frustumCulled={false} raycast={() => null} />
      </group>
    </group>
  )
}
