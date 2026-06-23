'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollState, range, easeInOut } from '@/lib/scroll-engine'

// The Afkar Engine — the luminous core of the digital city. It assembles in
// the awakening, pulses at the engine scene, and anchors the skyline.
export function Core() {
  const group = useRef<THREE.Group>(null)
  const wire = useRef<THREE.Mesh>(null)
  const innerMat = useRef<THREE.MeshStandardMaterial>(null)
  const haloMat = useRef<THREE.MeshBasicMaterial>(null)

  useFrame(() => {
    const p = scrollState.progress
    const t = performance.now() * 0.001
    const form = easeInOut(range(p, 0.0, 0.13))
    const engine = range(p, 0.4, 0.58)
    const pulse = 1 + Math.sin(t * 1.6) * 0.06 + engine * 0.4

    if (group.current) {
      group.current.position.y = 9
      group.current.rotation.y = t * 0.12
      group.current.scale.setScalar(THREE.MathUtils.lerp(0.05, 1, form) * pulse)
    }
    if (wire.current) {
      wire.current.rotation.x = t * 0.18
      wire.current.rotation.z = -t * 0.1
    }
    if (innerMat.current) {
      innerMat.current.emissiveIntensity = 1.6 + engine * 1.0 + form * 0.5
    }
    if (haloMat.current) {
      haloMat.current.opacity = (0.06 + engine * 0.1) * form
    }
  })

  return (
    <group ref={group}>
      {/* glowing inner solid */}
      <mesh>
        <icosahedronGeometry args={[3, 1]} />
        <meshStandardMaterial
          ref={innerMat}
          color="#3a2c16"
          emissive="#d6a85f"
          emissiveIntensity={2}
          metalness={0.6}
          roughness={0.2}
        />
      </mesh>
      {/* outer wire shell */}
      <mesh ref={wire} scale={1.7}>
        <icosahedronGeometry args={[3, 2]} />
        <meshBasicMaterial color="#e8c999" wireframe transparent opacity={0.5} />
      </mesh>
      {/* soft volumetric halo */}
      <mesh scale={2.6}>
        <sphereGeometry args={[3, 24, 24]} />
        <meshBasicMaterial
          ref={haloMat}
          color="#d6a85f"
          transparent
          opacity={0.12}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}
