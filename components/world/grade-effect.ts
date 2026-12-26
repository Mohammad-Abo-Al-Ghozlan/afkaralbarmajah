import { Effect } from 'postprocessing'
import * as THREE from 'three'
import { live } from './director'

const FRAGMENT = /* glsl */ `
  uniform vec3 uSlope;
  uniform vec3 uOffset;
  uniform float uSaturation;
  uniform float uContrast;
  uniform float uSeed;

  float grain(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec3 c = clamp(inputColor.rgb, 0.0, 1.0);

    // split tone: teal shadows, amber highlights
    float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c += vec3(-0.012, 0.002, 0.016) * (1.0 - smoothstep(0.0, 0.42, luma));
    c += vec3(0.022, 0.006, -0.022) * smoothstep(0.45, 1.0, luma);

    // ASC CDL per scene, then contrast around a dark pivot and saturation
    c = max(c * uSlope + uOffset, 0.0);
    c = max((c - 0.24) * uContrast + 0.24, 0.0);
    luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(luma), c, uSaturation);

    vec2 q = uv - 0.5;
    float vignette = 1.0 - smoothstep(0.34, 0.95, length(q * vec2(1.05, 1.0))) * 0.5;
    // light sources keep their brightness into the corners
    c *= mix(vignette, 1.0, smoothstep(0.45, 0.9, luma) * 0.8);

    // fine grain, which also dithers the dark gradients
    float n = grain(uv * resolution + uSeed) - 0.5;
    c += n * (0.012 + 0.012 * (1.0 - luma));
    outputColor = vec4(clamp(c, 0.0, 1.0), inputColor.a);
  }
`

/** Final colour grade, applied to the tone-mapped image in display space. */
export class GradeEffect extends Effect {
  private frame = 0

  constructor() {
    super('GradeEffect', FRAGMENT, {
      uniforms: new Map<string, THREE.Uniform>([
        ['uSlope', new THREE.Uniform(new THREE.Vector3(1, 1, 1))],
        ['uOffset', new THREE.Uniform(new THREE.Vector3())],
        ['uSaturation', new THREE.Uniform(1)],
        ['uContrast', new THREE.Uniform(1)],
        ['uSeed', new THREE.Uniform(0)],
      ]),
    })
    this.inputColorSpace = THREE.SRGBColorSpace
    this.outputColorSpace = THREE.SRGBColorSpace
  }

  override update() {
    const { shot, still } = live
    const u = this.uniforms
    u.get('uSlope')!.value.fromArray(shot.slope)
    u.get('uOffset')!.value.fromArray(shot.offset)
    u.get('uSaturation')!.value = shot.saturation
    u.get('uContrast')!.value = shot.contrast
    this.frame = (this.frame + 1) % 64
    u.get('uSeed')!.value = still ? 0 : this.frame * 5.588238
  }
}
