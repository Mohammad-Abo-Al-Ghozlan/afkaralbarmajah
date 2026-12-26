import * as THREE from 'three'

/**
 * Procedural PBR texture sets, baked on the GPU at start-up: no downloads, no
 * licensing, and they tile seamlessly. Each surface writes albedo, tangent
 * space normal, ORM (AO / roughness / metalness, plus a spare alpha channel)
 * and an emissive mask in a single multi-target draw.
 */
export type SurfaceMaps = {
  map: THREE.Texture
  normalMap: THREE.Texture
  ormMap: THREE.Texture
  emissiveMap: THREE.Texture
}

export type SurfaceName = 'hull' | 'facade' | 'floor'
export type Surfaces = Record<SurfaceName, SurfaceMaps> & {
  dispose: () => void
}

const COMMON = /* glsl */ `
  struct Surface {
    float height;
    vec3 albedo;
    float ao;
    float rough;
    float metal;
    float extra;
    vec3 emissive;
  };

  float hash1(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // value noise with an integer period, so the result tiles
  float vnoise(vec2 uv, vec2 per) {
    vec2 p = uv * per;
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash1(mod(i, per) + 0.37);
    float b = hash1(mod(i + vec2(1, 0), per) + 0.37);
    float c = hash1(mod(i + vec2(0, 1), per) + 0.37);
    float d = hash1(mod(i + vec2(1, 1), per) + 0.37);
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 uv, float per) {
    float sum = 0.0, amp = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += amp * vnoise(uv, vec2(per));
      per *= 2.0;
      amp *= 0.5;
    }
    return sum;
  }

  struct Panel { float edge; float id; vec2 local; vec2 size; };

  // recursive guillotine split of a grid cell into armour panels
  Panel panel(vec2 uv, vec2 grid, int depth, float stopChance) {
    vec2 cell = floor(uv * grid), f = fract(uv * grid);
    vec2 lo = vec2(0.0), hi = vec2(1.0);
    float id = hash1(mod(cell, grid) + 0.5);
    for (int i = 0; i < depth; i++) {
      if (fract(id * 91.7 + float(i) * 0.618) < stopChance) break;
      vec2 sz = (hi - lo) / grid;
      float s = mix(0.3, 0.7, fract(id * 37.3 + float(i) * 0.37));
      if (sz.x > sz.y) {
        float m = mix(lo.x, hi.x, s);
        if (f.x < m) { hi.x = m; id = fract(id * 1.73 + 0.11); }
        else { lo.x = m; id = fract(id * 2.31 + 0.47); }
      } else {
        float m = mix(lo.y, hi.y, s);
        if (f.y < m) { hi.y = m; id = fract(id * 1.37 + 0.29); }
        else { lo.y = m; id = fract(id * 2.77 + 0.13); }
      }
    }
    vec2 a = (f - lo) / grid, b = (hi - f) / grid;
    Panel p;
    p.edge = min(min(a.x, b.x), min(a.y, b.y));
    p.id = id;
    p.local = (f - lo) / (hi - lo);
    p.size = (hi - lo) / grid;
    return p;
  }

  float boxMask(vec2 p, vec2 lo, vec2 hi, float soft) {
    vec2 a = smoothstep(lo - soft, lo + soft, p);
    vec2 b = smoothstep(hi + soft, hi - soft, p);
    return a.x * a.y * b.x * b.y;
  }
`

const SURFACES: Record<SurfaceName, { strength: number; glsl: string }> = {
  // gunmetal armour: split panels, vents, insets, rivets, edge wear
  hull: {
    strength: 0.016,
    glsl: /* glsl */ `
      Surface surface(vec2 uv) {
        Surface s;
        Panel p = panel(uv, vec2(4.0), 4, 0.16);
        float seam = smoothstep(0.0006, 0.0048, p.edge);
        float level = floor(p.id * 5.0) / 5.0;
        float kind = fract(p.id * 17.31);

        float vent = 0.0, inset = 0.0;
        if (kind < 0.18) {
          float inner = boxMask(p.local, vec2(0.14, 0.18), vec2(0.86, 0.82), 0.01);
          float n = max(3.0, floor(p.size.y * 90.0));
          float slot = smoothstep(0.18, 0.3, abs(fract(p.local.y * n) - 0.5));
          vent = inner * (1.0 - slot);
        } else if (kind < 0.42) {
          inset = boxMask(p.local, vec2(0.16), vec2(0.84), 0.012);
        }

        vec2 corner = min(p.local, 1.0 - p.local) * p.size;
        float rivet = smoothstep(0.0042, 0.0026, length(corner - 0.011));
        rivet *= step(0.045, min(p.size.x, p.size.y)) * step(0.42, kind);

        float brushed = vnoise(uv, vec2(14.0, 420.0));
        float grime = fbm(uv + 0.13, 6.0);
        float scratch = smoothstep(0.8, 0.95, vnoise(uv + 0.37, vec2(180.0, 9.0)));

        s.height = seam * (0.55 + 0.45 * level) - vent * 0.5 - inset * 0.22
          + rivet * 0.16 + brushed * 0.012 - scratch * 0.02;

        float wear = seam * smoothstep(0.011, 0.004, p.edge)
          * smoothstep(0.42, 0.62, grime);
        float dark = max(1.0 - seam, vent * 0.8);
        vec3 base = mix(vec3(0.27, 0.285, 0.305), vec3(0.44, 0.445, 0.45), p.id);
        s.albedo = base * (0.75 + 0.5 * grime);
        s.albedo = mix(s.albedo, vec3(0.62, 0.6, 0.56), wear * 0.6);
        s.albedo *= 1.0 - dark * 0.8;
        s.ao = 1.0 - dark * 0.85 - inset * 0.08;
        s.rough = clamp(0.27 + grime * 0.3 + brushed * 0.09 - wear * 0.14
          + dark * 0.3 + level * 0.08, 0.05, 1.0);
        s.metal = 1.0 - dark * 0.5;
        s.extra = p.id;
        s.emissive = vec3(0.0);
        return s;
      }
    `,
  },

  // tower skin: 8 bays x 16 floors, recessed light slots between fins
  facade: {
    strength: 0.02,
    glsl: /* glsl */ `
      Surface surface(vec2 uv) {
        Surface s;
        vec2 grid = vec2(8.0, 16.0);
        vec2 cell = mod(floor(uv * grid), grid);
        vec2 f = fract(uv * grid);
        float id = hash1(cell + 0.5);
        float floorId = hash1(vec2(cell.y, 7.7));
        float blank = step(floorId, 0.16);

        float bay = fract(uv.x * 2.0) * 2.0;
        float fin = smoothstep(0.09, 0.05, min(bay, 2.0 - bay));
        float slot = boxMask(f, vec2(0.08, 0.26), vec2(0.92, 0.64), 0.02);
        slot *= (1.0 - blank) * (1.0 - fin);
        float mull = smoothstep(0.03, 0.012, abs(fract(f.x * 2.0) - 0.5) * 0.5);
        float ledge = smoothstep(0.08, 0.02, f.y);
        float louvre = blank * smoothstep(0.2, 0.32, abs(fract(uv.y * 128.0) - 0.5));
        float grime = fbm(uv, 5.0);

        s.height = 0.5 - slot * 0.4 + fin * 0.5 + ledge * 0.16 + louvre * 0.12;
        vec3 frame = mix(vec3(0.1, 0.108, 0.12), vec3(0.17, 0.175, 0.18), grime);
        s.albedo = mix(frame, vec3(0.03, 0.036, 0.045), slot);
        s.ao = 1.0 - slot * 0.35;
        s.rough = mix(0.36 + grime * 0.3, 0.1 + id * 0.1, slot);
        s.metal = mix(0.9, 0.55, slot);
        s.extra = floorId;
        // r = lit area, g = switch-on order, b = brightness / tint variation
        s.emissive = vec3(
          slot * (1.0 - mull) * mix(0.35, 1.0, smoothstep(0.26, 0.64, f.y)),
          mix(id, floorId, 0.4),
          hash1(cell + 11.3)
        );
        return s;
      }
    `,
  },

  // rain-soaked paving: slabs with dark joints; alpha carries puddle depth
  floor: {
    strength: 0.009,
    glsl: /* glsl */ `
      Surface surface(vec2 uv) {
        Surface s;
        Panel p = panel(uv, vec2(2.0), 2, 0.3);
        float joint = smoothstep(0.0008, 0.0062, p.edge);
        float grain = fbm(uv, 48.0);
        float grime = fbm(uv + 0.41, 4.0);
        float puddle = smoothstep(0.4, 0.6, fbm(uv + 0.77, 3.0));

        s.height = joint * (0.6 + p.id * 0.12)
          + (grain - 0.5) * 0.42 * (1.0 - puddle * 0.95);
        s.albedo = mix(vec3(0.035, 0.037, 0.042), vec3(0.07, 0.072, 0.076), grime);
        s.albedo *= mix(0.35, 1.0, joint) * mix(1.0, 0.55, puddle);
        s.ao = mix(0.5, 1.0, joint);
        s.rough = mix(0.36 + grain * 0.24, 0.035, puddle);
        s.metal = 0.0;
        s.extra = puddle;
        s.emissive = vec3(0.0);
        return s;
      }
    `,
  },
}

const VERTEX = /* glsl */ `
  out vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const fragment = (glsl: string) => /* glsl */ `
  precision highp float;
  in vec2 vUv;
  uniform float uTexel;
  uniform float uStrength;
  layout(location = 0) out vec4 outAlbedo;
  layout(location = 1) out vec4 outNormal;
  layout(location = 2) out vec4 outOrm;
  layout(location = 3) out vec4 outEmissive;
  ${COMMON}
  ${glsl}
  void main() {
    Surface s = surface(vUv);
    float hx = surface(fract(vUv + vec2(uTexel, 0.0))).height;
    float hy = surface(fract(vUv + vec2(0.0, uTexel))).height;
    vec2 slope = vec2(s.height - hx, s.height - hy) / uTexel * uStrength;
    outAlbedo = vec4(s.albedo, 1.0);
    outNormal = vec4(normalize(vec3(slope, 1.0)) * 0.5 + 0.5, 1.0);
    outOrm = vec4(s.ao, s.rough, s.metal, s.extra);
    outEmissive = vec4(s.emissive, 1.0);
  }
`

export function bakeSurfaces(
  renderer: THREE.WebGLRenderer,
  size: number,
  maxAnisotropy: number,
): Surfaces {
  const scene = new THREE.Scene()
  const camera = new THREE.Camera()
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  scene.add(quad)

  const anisotropy = Math.min(
    maxAnisotropy,
    renderer.capabilities.getMaxAnisotropy(),
  )
  const targets: THREE.WebGLRenderTarget[] = []
  const previous = renderer.getRenderTarget()

  const bake = (name: SurfaceName): SurfaceMaps => {
    const rt = new THREE.WebGLRenderTarget(size, size, {
      count: 4,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      anisotropy,
    })
    // sRGB storage keeps precision where it matters: these albedos are dark
    rt.textures[0].colorSpace = THREE.SRGBColorSpace

    const { glsl, strength } = SURFACES[name]
    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VERTEX,
      fragmentShader: fragment(glsl),
      uniforms: {
        uTexel: { value: 1 / size },
        uStrength: { value: strength },
      },
      depthTest: false,
      depthWrite: false,
    })
    quad.material = material
    renderer.setRenderTarget(rt)
    renderer.render(scene, camera)
    material.dispose()
    targets.push(rt)

    const [map, normalMap, ormMap, emissiveMap] = rt.textures
    return { map, normalMap, ormMap, emissiveMap }
  }

  const surfaces = {
    hull: bake('hull'),
    facade: bake('facade'),
    floor: bake('floor'),
  }
  renderer.setRenderTarget(previous)
  quad.geometry.dispose()

  return {
    ...surfaces,
    dispose: () => targets.forEach((rt) => rt.dispose()),
  }
}
