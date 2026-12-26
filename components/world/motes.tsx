'use client'

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LAYER_NO_REFLECT, uniforms } from './director'
import { between, mulberry32 } from './random'

/** Dust hanging in the light shafts. Agitated while the machine is apart. */
export function Motes({ count }: { count: number }) {
  const points = useMemo(() => {
    const rng = mulberry32(99)
    const position = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(rng()) * 58
      const a = rng() * Math.PI * 2
      position[i * 3] = Math.cos(a) * r
      position[i * 3 + 1] = between(rng, 0.3, 34)
      position[i * 3 + 2] = Math.sin(a) * r
      seed[i] = rng()
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))

    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: uniforms.uTime,
        uExplode: uniforms.uExplode,
        uHeight: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uExplode;
        uniform float uHeight;
        varying float vFade;
        varying float vSeed;
        void main() {
          float t = uTime * (0.08 + aSeed * 0.14);
          vec3 p = position;
          float sway = 1.2 + uExplode * 3.0;
          p += vec3(
            sin(t + aSeed * 40.0),
            cos(t * 1.3 + aSeed * 23.0) * 0.6,
            sin(t * 0.8 + aSeed * 61.0)
          ) * sway;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float size = uHeight * 0.045 * (0.35 + aSeed * aSeed) / max(-mv.z, 0.1);
          vSeed = aSeed;
          vFade = min(size / 1.4, 1.0) * smoothstep(1.5, 6.0, -mv.z)
            * exp(-mv.z * mv.z * 0.0002);
          gl_PointSize = clamp(size, 1.4, uHeight * 0.012);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vFade;
        varying float vSeed;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.05, d) * vFade * 0.42;
          vec3 col = mix(vec3(0.55, 0.68, 0.85), vec3(1.0, 0.68, 0.36), step(0.62, vSeed));
          gl_FragColor = vec4(col * a, a);
        }
      `,
    })
    const mesh = new THREE.Points(geometry, material)
    mesh.frustumCulled = false
    mesh.layers.set(LAYER_NO_REFLECT)
    mesh.onBeforeRender = (renderer) => {
      material.uniforms.uHeight.value = renderer.domElement.height
    }
    return mesh
  }, [count])

  useEffect(
    () => () => {
      points.geometry.dispose()
      ;(points.material as THREE.Material).dispose()
    },
    [points],
  )
  return <primitive object={points} />
}
