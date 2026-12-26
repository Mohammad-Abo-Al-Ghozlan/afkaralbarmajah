'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LOT } from './city'
import { live, uniforms } from './director'
import { finishPbrShader, applyFlatAmbient } from './materials'
import type { Quality } from './quality'
import type { Surfaces } from './textures'

const TILE = 1 / 11
const SIZE = 640
const UP = new THREE.Vector3(0, 1, 0)

/** Renders the scene mirrored in the ground plane (y = 0) into an HDR target. */
class PlanarReflection {
  readonly target: THREE.WebGLRenderTarget
  readonly matrix = new THREE.Matrix4()
  private readonly camera = new THREE.PerspectiveCamera()
  private readonly plane = new THREE.Plane()
  private readonly clip = new THREE.Vector4()
  private readonly q = new THREE.Vector4()
  private readonly forward = new THREE.Vector3()
  private readonly height: number

  constructor(height: number) {
    this.height = height
    this.target = new THREE.WebGLRenderTarget(height, height, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    })
  }

  resize(aspect: number) {
    const width = Math.max(2, Math.round(this.height * Math.min(aspect, 2.4)))
    if (this.target.width !== width) this.target.setSize(width, this.height)
  }

  render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    main: THREE.PerspectiveCamera,
    floor: THREE.Object3D,
  ) {
    const { camera, clip, q, forward, plane, matrix } = this

    // mirror position, forward and up across y = 0
    camera.position.setFromMatrixPosition(main.matrixWorld)
    camera.position.y *= -1
    main.getWorldDirection(forward)
    forward.y *= -1
    camera.up.set(0, 1, 0).applyQuaternion(main.quaternion)
    camera.up.y *= -1
    camera.lookAt(forward.add(camera.position))
    camera.near = main.near
    camera.far = main.far
    camera.updateMatrixWorld()
    camera.projectionMatrix.copy(main.projectionMatrix)
    // the mirrored view is flipped left to right, so flip the off-centre shift
    camera.projectionMatrix.elements[8] *= -1

    matrix
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)

    // oblique near plane, so nothing below the ground leaks in
    plane.set(UP, 0)
    plane.applyMatrix4(camera.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    const e = camera.projectionMatrix.elements
    q.x = (Math.sign(clip.x) + e[8]) / e[0]
    q.y = (Math.sign(clip.y) + e[9]) / e[5]
    q.z = -1
    q.w = (1 + e[10]) / e[14]
    clip.multiplyScalar(2 / clip.dot(q))
    e[2] = clip.x
    e[6] = clip.y
    e[10] = clip.z + 1 - 0.003
    e[14] = clip.w
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()

    const previous = renderer.getRenderTarget()
    const shadows = renderer.shadowMap.autoUpdate
    floor.visible = false
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(this.target)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.setRenderTarget(previous)
    renderer.shadowMap.autoUpdate = shadows
    floor.visible = true
  }

  dispose() {
    this.target.dispose()
  }
}

function createFloorMaterial(
  surfaces: Surfaces,
  reflection: PlanarReflection,
  taps: number,
) {
  const { map, normalMap, ormMap } = surfaces.floor
  const material = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    aoMap: ormMap,
    roughnessMap: ormMap,
    metalnessMap: ormMap,
    roughness: 1,
    metalness: 1,
    normalScale: new THREE.Vector2(0.7, 0.7),
  })
  material.defines = { ...material.defines, REFLECTION_TAPS: taps }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      tReflection: { value: reflection.target.texture },
      uReflectionMatrix: { value: reflection.matrix },
      uPower: uniforms.uPower,
      uTime: uniforms.uTime,
    })
    shader.vertexShader =
      `uniform mat4 uReflectionMatrix;
       varying vec4 vReflection;
       varying vec2 vGround;
      ` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
         vec4 groundPosition = modelMatrix * vec4(transformed, 1.0);
         vGround = groundPosition.xz;
         vReflection = uReflectionMatrix * groundPosition;`,
      )
    shader.fragmentShader =
      `uniform sampler2D tReflection;
       uniform float uPower;
       uniform float uTime;
       varying vec4 vReflection;
       varying vec2 vGround;

       float laneLine(float d, float w) {
         float aa = fwidth(d);
         return smoothstep(w + aa, w, abs(d)) * min(1.0, w * 2.0 / max(aa, 0.0001));
       }
      ` +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          /* glsl */ `#include <roughnessmap_fragment>
          // a second, much larger octave breaks up visible tiling
          float wet = texture2D(roughnessMap, vRoughnessMapUv * 0.173 + 0.31).a;
          roughnessFactor = mix(roughnessFactor, 0.05, wet * 0.72);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          vec3 flatNormal = normal;
          #include <normal_fragment_maps>
          normal = normalize(mix(normal, flatNormal, wet * 0.8));`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `#include <emissivemap_fragment>
          {
            // light channels set into the streets, powered outward from the plaza
            vec2 lane = (fract(vGround / ${LOT.toFixed(1)}) - 0.5) * ${LOT.toFixed(1)};
            float dist = length(vGround);
            float line = max(laneLine(lane.x, 0.045), laneLine(lane.y, 0.045));
            line *= smoothstep(25.0, 27.0, dist);
            float ring = laneLine(dist - 25.0, 0.07) + laneLine(dist - 16.5, 0.04) * 0.6;
            float front = smoothstep(uPower * 190.0, uPower * 190.0 - 30.0, dist);
            float wave = pow(0.5 + 0.5 * sin(dist * 0.16 - uTime * 0.9), 8.0);
            totalEmissiveRadiance += vec3(1.0, 0.47, 0.13)
              * (line * (0.25 + wave * 2.2) + ring * (0.7 + wave * 1.6))
              * front * smoothstep(0.02, 0.2, uPower);
          }`,
        )
        .replace(
          '#include <lights_fragment_end>',
          /* glsl */ `#include <lights_fragment_end>
          {
            // planar reflection stands in for image-based specular
            vec3 worldNormal = inverseTransformDirection(normal, viewMatrix);
            vec2 ruv = vReflection.xy / vReflection.w + worldNormal.xz * 0.045;
            float gloss = material.roughness;
            float lod = clamp(gloss * 7.5, 0.0, 6.0);
            float spread = gloss * 0.03;
            float spin = fract(52.9829189
              * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831;
            vec3 mirrored = vec3(0.0);
            for (int i = 0; i < REFLECTION_TAPS; i++) {
              float a = spin + float(i) * 2.39996;
              float r = sqrt((float(i) + 0.5) / float(REFLECTION_TAPS)) * spread;
              // rough ground smears reflections vertically
              vec2 o = vec2(cos(a) * 0.55, sin(a) * 1.7) * r;
              mirrored += textureLod(tReflection, ruv + o, lod).rgb;
            }
            mirrored /= float(REFLECTION_TAPS);
            float facing = saturate(dot(geometryNormal, geometryViewDir));
            float fresnel = 0.1 + 0.9 * pow(1.0 - facing, 3.6);
            reflectedLight.indirectSpecular =
              mirrored * fresnel * mix(1.0, 0.4, gloss) * 1.15;
          }`,
        )
    finishPbrShader(shader)
    applyFlatAmbient(shader)
  }
  material.customProgramCacheKey = () => `afkar-floor-${taps}`
  return material
}

/** Wet paving with planar reflections and light channels set into the streets. */
export function Floor({
  surfaces,
  quality,
}: {
  surfaces: Surfaces
  quality: Quality
}) {
  const { reflectionHeight, reflectionTaps, updateInterval } = quality
  const { mesh, reflection } = useMemo(() => {
    const reflection = new PlanarReflection(reflectionHeight)
    const geometry = new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2)
    const uv = geometry.getAttribute('uv') as THREE.BufferAttribute
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * SIZE * TILE, uv.getY(i) * SIZE * TILE)
    }
    const mesh = new THREE.Mesh(
      geometry,
      createFloorMaterial(surfaces, reflection, reflectionTaps),
    )
    mesh.receiveShadow = true
    // most expensive surface, so let everything else occlude it first
    mesh.renderOrder = 2
    return { mesh, reflection }
  }, [surfaces, reflectionHeight, reflectionTaps])

  useEffect(
    () => () => {
      reflection.dispose()
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
    },
    [mesh, reflection],
  )

  // After every component has moved its objects (0), before the composer (1).
  // Skipped frames stay stable: the lookup matrix belongs to the last render.
  const frame = useRef(0)
  useFrame(({ gl, scene, camera, size }) => {
    if (!live.still && frame.current++ % updateInterval !== 0) return
    reflection.resize(size.width / size.height)
    reflection.render(gl, scene, camera as THREE.PerspectiveCamera, mesh)
  }, 0.5)

  return <primitive object={mesh} />
}
