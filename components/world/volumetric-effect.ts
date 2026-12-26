import { Effect, EffectAttribute } from 'postprocessing'
import * as THREE from 'three'
import { ENGINE_Y, live, uniforms as shared } from './director'

const RADIUS = 52

const MARCH = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  precision highp sampler2DShadow;

  in vec2 vUv;
  layout(location = 0) out vec4 outColor;

  uniform sampler2D tDepth;
  uniform sampler2DShadow tShadow;
  uniform bool uHasShadow;
  uniform mat4 uShadowMatrix;
  uniform mat4 uViewProjectionInverse;
  uniform vec3 uCamera;
  uniform vec3 uCenter;
  uniform vec3 uSunDir;
  uniform vec3 uSunRight;
  uniform vec3 uSunUp;
  uniform vec3 uSunColor;
  uniform vec3 uCoreColor;
  uniform float uTime;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
      mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  // light arrives through gaps overhead, which is what makes separate shafts
  float gobo(vec3 p) {
    vec2 q = vec2(dot(p, uSunRight), dot(p, uSunUp));
    float n = noise(q * vec2(0.26, 0.07) + vec2(uTime * 0.012, 3.0)) * 0.6
      + noise(q * vec2(0.8, 0.12) + 9.0) * 0.4;
    return smoothstep(0.5, 0.74, n);
  }

  float shadowAt(vec3 p) {
    if (!uHasShadow) return 1.0;
    vec4 c = uShadowMatrix * vec4(p, 1.0);
    vec3 s = c.xyz / c.w;
    if (any(lessThan(s, vec3(0.0))) || any(greaterThan(s, vec3(1.0)))) return 1.0;
    return texture(tShadow, vec3(s.xy, s.z - 0.002));
  }

  void main() {
    float depth = texture(tDepth, vUv).r;
    vec4 world = uViewProjectionInverse * vec4(vec3(vUv, depth) * 2.0 - 1.0, 1.0);
    vec3 ray = world.xyz / world.w - uCamera;
    float hit = length(ray);
    vec3 dir = ray / hit;

    // only march the sphere of lit air around the engine
    vec3 oc = uCamera - uCenter;
    float b = dot(oc, dir);
    float disc = b * b - dot(oc, oc) + ${(RADIUS * RADIUS).toFixed(1)};
    if (disc <= 0.0) { outColor = vec4(0.0); return; }
    float root = sqrt(disc);
    float t0 = max(-b - root, 0.0);
    float t1 = min(-b + root, hit);
    if (t1 <= t0) { outColor = vec4(0.0); return; }

    float jitter = fract(52.9829189
      * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float dt = (t1 - t0) / float(STEPS);

    // Henyey-Greenstein: brightest when looking towards the light
    float mu = dot(dir, uSunDir);
    float g = 0.5;
    float phase = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);

    vec3 sum = vec3(0.0);
    float transmittance = 1.0;
    for (int i = 0; i < STEPS; i++) {
      vec3 p = uCamera + dir * (t0 + (float(i) + jitter) * dt);
      if (p.y < 0.0) break;
      vec3 r = p - uCenter;
      float edge = smoothstep(${RADIUS.toFixed(1)}, ${(RADIUS * 0.55).toFixed(1)}, length(r));
      float density = edge * (0.55 + 0.6 * exp(-p.y * 0.09));
      vec3 sun = uSunColor * phase * gobo(p) * shadowAt(p);
      float d2 = dot(r, r);
      vec3 core = uCoreColor / (1.6 + d2 * 0.16);
      sum += (sun + core) * density * dt * transmittance;
      transmittance *= exp(-density * dt * 0.006);
    }
    outColor = vec4(sum, 1.0);
  }
`

const COMPOSITE = /* glsl */ `
  uniform sampler2D tVolume;
  uniform vec2 uVolumeTexel;

  void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth,
    out vec4 outputColor) {
    // a 3x3 box averages out the interleaved dither, weights reject edges
    float z = -getViewZ(depth);
    vec3 sum = vec3(0.0);
    float total = 0.0;
    for (int x = -1; x <= 1; x++) {
      for (int y = -1; y <= 1; y++) {
        vec2 o = vec2(float(x), float(y));
        vec2 q = uv + o * uVolumeTexel;
        float zq = -getViewZ(readDepth(q));
        float w = 1.0 / (0.02 + abs(zq - z) / max(z, 1.0));
        sum += texture2D(tVolume, q).rgb * w;
        total += w;
      }
    }
    outputColor = vec4(inputColor.rgb + sum / total, inputColor.a);
  }
`

/**
 * Raymarched single scattering: a shadowed key light broken into shafts, plus
 * the glow of the engine core in the surrounding haze. Runs at reduced
 * resolution and is upsampled with a depth-aware filter.
 */
export class VolumetricEffect extends Effect {
  private readonly target: THREE.WebGLRenderTarget
  private readonly material: THREE.ShaderMaterial
  private readonly scene = new THREE.Scene()
  private readonly quad: THREE.Mesh
  private readonly camera = new THREE.Camera()
  private readonly main: THREE.PerspectiveCamera
  private readonly bufferScale: number
  private light: THREE.DirectionalLight | null = null

  constructor(main: THREE.PerspectiveCamera, steps: number, scale: number) {
    super('VolumetricEffect', COMPOSITE, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ['tVolume', new THREE.Uniform(null)],
        ['uVolumeTexel', new THREE.Uniform(new THREE.Vector2())],
      ]),
    })
    this.main = main
    this.bufferScale = scale
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      depthBuffer: false,
    })
    this.uniforms.get('tVolume')!.value = this.target.texture

    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      defines: { STEPS: steps },
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDepth: { value: null },
        tShadow: { value: null },
        uHasShadow: { value: false },
        uShadowMatrix: { value: new THREE.Matrix4() },
        uViewProjectionInverse: { value: new THREE.Matrix4() },
        uCamera: { value: new THREE.Vector3() },
        uCenter: { value: new THREE.Vector3(0, ENGINE_Y, 0) },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uSunRight: { value: new THREE.Vector3(1, 0, 0) },
        uSunUp: { value: new THREE.Vector3(0, 0, 1) },
        uSunColor: { value: new THREE.Color() },
        uCoreColor: { value: new THREE.Color() },
        uTime: shared.uTime,
      },
      vertexShader: /* glsl */ `
        out vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: MARCH,
    })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }

  setLight(light: THREE.DirectionalLight | null) {
    this.light = light
  }

  override setDepthTexture(texture: THREE.Texture) {
    this.material.uniforms.tDepth.value = texture
  }

  override setSize(width: number, height: number) {
    const w = Math.max(1, Math.round(width * this.bufferScale))
    const h = Math.max(1, Math.round(height * this.bufferScale))
    this.target.setSize(w, h)
    this.uniforms.get('uVolumeTexel')!.value.set(1 / w, 1 / h)
  }

  override update(renderer: THREE.WebGLRenderer) {
    const u = this.material.uniforms
    const { shot } = live
    const { main, light } = this

    u.uCamera.value.setFromMatrixPosition(main.matrixWorld)
    u.uViewProjectionInverse.value.multiplyMatrices(
      main.matrixWorld,
      main.projectionMatrixInverse,
    )
    u.uSunColor.value.setRGB(0.5, 0.68, 1.0).multiplyScalar(0.0052 * shot.shafts)
    u.uCoreColor.value.setRGB(1.0, 0.5, 0.16).multiplyScalar(0.052 * shot.core)

    if (light) {
      const dir = u.uSunDir.value as THREE.Vector3
      dir.copy(light.position).sub(light.target.position).normalize()
      u.uSunRight.value.crossVectors(dir, main.up).normalize()
      u.uSunUp.value.crossVectors(u.uSunRight.value, dir)
      const shadow = light.shadow.map?.depthTexture ?? null
      u.tShadow.value = shadow
      u.uHasShadow.value = shadow !== null
      u.uShadowMatrix.value.copy(light.shadow.matrix)
    }

    const previous = renderer.getRenderTarget()
    renderer.setRenderTarget(this.target)
    renderer.render(this.scene, this.camera)
    renderer.setRenderTarget(previous)
  }

  override dispose() {
    super.dispose()
    this.target.dispose()
    this.material.dispose()
    this.quad.geometry.dispose()
  }
}
