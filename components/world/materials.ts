import * as THREE from 'three'
import type { SurfaceMaps } from './textures'
import { uniforms } from './director'

/**
 * Box projection in object space, scaled by each instance's size. One unit cube
 * can then be stretched into thousands of parts with constant texel density.
 */
const BOX_UV = /* glsl */ `
  #include <uv_vertex>
  {
    vec3 boxScale = vec3(1.0);
    float boxSeed = 0.0;
    #ifdef USE_INSTANCING
      boxScale = vec3(
        length(instanceMatrix[0].xyz),
        length(instanceMatrix[1].xyz),
        length(instanceMatrix[2].xyz)
      );
      boxSeed = aSeed;
    #endif
    vec3 bp = position * boxScale;
    vec3 bn = abs(normal);
    vec2 buv = bn.y > max(bn.x, bn.z) ? bp.xz : (bn.x > bn.z ? bp.zy : bp.xy);
    buv = buv * uTile + floor(boxSeed * 64.0) * vec2(0.125, 0.3125);
    vMapUv = buv;
    vNormalMapUv = buv;
    vRoughnessMapUv = buv;
    vMetalnessMapUv = buv;
    vAoMapUv = buv;
    #ifdef USE_EMISSIVEMAP
      vEmissiveMapUv = buv;
    #endif
  }
`

type Shader = Parameters<THREE.Material['onBeforeCompile']>[0]

/** three's own shader chunk, reading a texel we already fetched. */
function chunkWith(
  name: 'metalnessmap_fragment' | 'normal_fragment_maps' | 'aomap_fragment',
  sample: string,
  texel: string,
) {
  const chunk = THREE.ShaderChunk[name]
  if (!chunk.includes(sample)) {
    console.warn(`[world] ${name} changed in three, using it unpatched`)
  }
  return chunk.replaceAll(sample, texel)
}

/**
 * Applied last to every PBR material.
 * - AO, roughness and metalness share one texture and the normal is needed
 *   twice, so each texture is fetched once instead of three and two times.
 * - Specular anti-aliasing: averaged normals get shorter in the lower mips, and
 *   that lost length becomes roughness instead of sparkling highlights.
 */
export function finishPbrShader(shader: Shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <roughnessmap_fragment>',
      /* glsl */ `
      vec4 ormTexel = texture2D(roughnessMap, vRoughnessMapUv);
      vec4 normalTexel = texture2D(normalMap, vNormalMapUv);
      float roughnessFactor = roughness * ormTexel.g;
      {
        float spread = 1.0 - min(length(normalTexel.xyz * 2.0 - 1.0), 1.0);
        roughnessFactor =
          sqrt(min(roughnessFactor * roughnessFactor + spread * 1.6, 1.0));
      }`,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      chunkWith(
        'metalnessmap_fragment',
        'texture2D( metalnessMap, vMetalnessMapUv )',
        'ormTexel',
      ),
    )
    .replace(
      '#include <normal_fragment_maps>',
      chunkWith(
        'normal_fragment_maps',
        'texture2D( normalMap, vNormalMapUv )',
        'normalTexel',
      ),
    )
    .replace(
      '#include <aomap_fragment>',
      chunkWith('aomap_fragment', 'texture2D( aoMap, vAoMapUv )', 'ormTexel'),
    )
}

/**
 * Swaps image-based lighting for a constant night-sky ambient. Sampling the
 * environment is the priciest part of the PBR shader, and it is wasted where
 * reflections are replaced (floor) or too distant to read (city).
 */
export function applyFlatAmbient(shader: Shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <lights_fragment_maps>',
    'irradiance += vec3(0.075, 0.095, 0.13);',
  )
}

function pbr(maps: SurfaceMaps, params: THREE.MeshStandardMaterialParameters) {
  return new THREE.MeshStandardMaterial({
    map: maps.map,
    normalMap: maps.normalMap,
    aoMap: maps.ormMap,
    roughnessMap: maps.ormMap,
    metalnessMap: maps.ormMap,
    roughness: 1,
    metalness: 1,
    ...params,
  })
}

/** Armour plating for instanced boxes. `tile` is texture repeats per unit. */
export function createPlateMaterial(maps: SurfaceMaps, tile = 0.3) {
  const material = pbr(maps, {})
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTile = { value: tile }
    shader.vertexShader =
      'attribute float aSeed;\nuniform float uTile;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', BOX_UV)
    finishPbrShader(shader)
  }
  material.customProgramCacheKey = () => 'afkar-plate'
  return material
}

/** Plating for lathed parts, whose UVs are already in metric space. */
export function createHullMaterial(
  maps: SurfaceMaps,
  params: THREE.MeshStandardMaterialParameters = {},
) {
  const material = pbr(maps, params)
  material.onBeforeCompile = finishPbrShader
  material.customProgramCacheKey = () => 'afkar-hull'
  return material
}

/** Tower skin: windows switch on in order as the city gains power. */
export function createFacadeMaterial(
  maps: SurfaceMaps,
  reflective: boolean,
  tile = 1 / 9,
) {
  const material = pbr(maps, {
    emissive: '#ffffff',
    emissiveMap: maps.emissiveMap,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTile = { value: tile }
    shader.uniforms.uPower = uniforms.uPower
    shader.uniforms.uTime = uniforms.uTime
    shader.vertexShader =
      `attribute float aSeed;
       attribute float aOrder;
       uniform float uTile;
       varying float vOrder;
       varying float vWall;
      ` +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        BOX_UV +
          'vOrder = aOrder;\n vWall = 1.0 - step(0.5, abs(normal.y));',
      )
    shader.fragmentShader =
      `uniform float uPower;
       uniform float uTime;
       varying float vOrder;
       varying float vWall;
      ` +
      shader.fragmentShader
        // roofs are plain and matte; the window relief belongs on the walls
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          vec3 flatNormal = normal;
          #include <normal_fragment_maps>
          normal = normalize(mix(flatNormal, normal, mix(0.12, 1.0, vWall)));
          roughnessFactor = mix(0.82, roughnessFactor, vWall);
          diffuseColor.rgb = mix(vec3(0.05, 0.055, 0.065), diffuseColor.rgb, vWall);`,
        )
        .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
          vec3 wnd = texture2D(emissiveMap, vEmissiveMapUv).rgb;
          float lit = smoothstep(vOrder, vOrder + 0.22, uPower);
          float on = wnd.r * smoothstep(wnd.g - 0.05, wnd.g + 0.05, lit * 0.4);
          vec3 tint = mix(vec3(1.0, 0.56, 0.2), vec3(1.0, 0.78, 0.5), wnd.b);
          tint = mix(tint, vec3(0.35, 0.85, 1.0), step(0.955, wnd.b));
          totalEmissiveRadiance =
            tint * on * vWall * (0.3 + 2.4 * wnd.b * wnd.b);
        `,
      )
    finishPbrShader(shader)
    if (!reflective) applyFlatAmbient(shader)
  }
  material.customProgramCacheKey = () => `afkar-facade-${reflective}`
  return material
}
