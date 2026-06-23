'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollState, range } from '@/lib/scroll-engine'

// Reflective dark floor with a gold grid that ignites as the city modernizes.
export function Ground() {
  const matRef = useRef<THREE.ShaderMaterial>(null)

  const uniforms = useMemo(
    () => ({
      uReveal: { value: 0 },
      uTime: { value: 0 },
      uGold: { value: new THREE.Color('#d6a85f') },
    }),
    [],
  )

  useFrame(() => {
    if (matRef.current) {
      matRef.current.uniforms.uReveal.value = range(
        scrollState.progress,
        0.2,
        0.7,
      )
      matRef.current.uniforms.uTime.value = performance.now() * 0.001
    }
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
      <planeGeometry args={[600, 600]} />
      <shaderMaterial
        ref={matRef}
        transparent
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vWorld;
          void main() {
            vUv = uv;
            vWorld = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uReveal;
          uniform float uTime;
          uniform vec3 uGold;
          varying vec3 vWorld;
          float grid(vec2 p, float w) {
            vec2 g = abs(fract(p) - 0.5);
            float l = min(g.x, g.y);
            return smoothstep(w, 0.0, l);
          }
          void main() {
            vec2 p = vWorld.xy / 9.0;
            float g = grid(p, 0.04);
            float dist = length(vWorld.xy);
            float ring = sin(dist * 0.12 - uTime * 1.2) * 0.5 + 0.5;
            float fade = smoothstep(280.0, 20.0, dist);
            float a = g * (0.05 + uReveal * 0.55 * (0.5 + ring * 0.5)) * fade;
            gl_FragColor = vec4(uGold * (1.0 + uReveal * 1.5), a);
          }
        `}
      />
    </mesh>
  )
}
