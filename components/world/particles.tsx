'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollState } from '@/lib/scroll-engine'

const COUNT = 1800

// Drifting data motes. Turbulent + cold during chaos, settling into a calm,
// warm field as the city becomes synchronized.
export function Particles() {
  const matRef = useRef<THREE.ShaderMaterial>(null)

  const geo = useMemo(() => {
    const rng = mulberry32(99)
    const pos = new Float32Array(COUNT * 3)
    const seed = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = (rng() - 0.5) * 200
      pos[i * 3 + 1] = rng() * 70
      pos[i * 3 + 2] = (rng() - 0.5) * 200
      seed[i] = rng()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    return g
  }, [])

  useFrame(() => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = performance.now() * 0.001
      // 1 = chaos (turbulent, cold), 0 = order (calm, warm)
      matRef.current.uniforms.uChaos.value = Math.max(
        0,
        1 - scrollState.progress * 1.6,
      )
    }
  })

  return (
    <points geometry={geo}>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={{
          uTime: { value: 0 },
          uChaos: { value: 1 },
          uWarm: { value: new THREE.Color('#d6a85f') },
          uCold: { value: new THREE.Color('#5b6470') },
        }}
        vertexShader={`
          attribute float aSeed;
          uniform float uTime;
          uniform float uChaos;
          varying float vSeed;
          void main() {
            vSeed = aSeed;
            vec3 p = position;
            float t = uTime * (0.2 + aSeed * 0.5);
            float turb = uChaos * 6.0;
            p.x += sin(t + aSeed * 30.0) * turb;
            p.y += cos(t * 1.3 + aSeed * 20.0) * turb * 0.5;
            p.z += sin(t * 0.7 + aSeed * 10.0) * turb;
            p.y += sin(uTime * 0.3 + aSeed * 6.28) * 1.5;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (60.0 / -mv.z) * (0.4 + aSeed);
            gl_Position = projectionMatrix * mv;
          }
        `}
        fragmentShader={`
          uniform vec3 uWarm;
          uniform vec3 uCold;
          uniform float uChaos;
          varying float vSeed;
          void main() {
            vec2 c = gl_PointCoord - 0.5;
            float d = length(c);
            if (d > 0.5) discard;
            float a = smoothstep(0.5, 0.0, d) * (0.25 + vSeed * 0.4);
            vec3 col = mix(uWarm, uCold, uChaos * (0.6 + vSeed * 0.4));
            gl_FragColor = vec4(col, a);
          }
        `}
      />
    </points>
  )
}

function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
