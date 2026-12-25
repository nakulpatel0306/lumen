import * as THREE from 'three'

// The projected body: a fresnel rim that brightens toward silhouettes, fine
// scan lines that crawl upward, and a sweep band that passes over the body
// every few seconds like a scanner head. Additive, so it never hides the organs.

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec4 mv = viewMatrix * world;
    vWorld = world.xyz;
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uTint;
  uniform float uTintAmount;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uScan;
  uniform float uRim;
  uniform float uLines;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float rim = pow(1.0 - facing, 2.4);
    float lines = smoothstep(0.82, 1.0, 0.5 + 0.5 * sin(vWorld.y * 420.0 - uTime * 3.0)) * uLines;
    float sweep = exp(-pow((vWorld.y - uScan) * 22.0, 2.0));
    vec3 col = mix(uColor, uTint, uTintAmount);
    float alpha = (0.015 + rim * uRim + lines * (0.25 + rim) + sweep * 0.35) * uOpacity;
    gl_FragColor = vec4(col * (1.0 + sweep * 0.7), alpha);
    #include <colorspace_fragment>
  }
`

export function hologramMaterial(color: string, rim: number, lines: number) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTint: { value: new THREE.Color(color) },
      uTintAmount: { value: 0 },
      uOpacity: { value: 1 },
      uTime: { value: 0 },
      uScan: { value: -1 },
      uRim: { value: rim },
      uLines: { value: lines },
    },
  })
}

/** Where the scanner band is at time t: it climbs the 1.8 m body, then rests. */
export function scanHeight(t: number) {
  const period = 7
  const phase = (t % period) / 4.2
  return phase < 1 ? -0.05 + phase * 1.95 : -1
}
