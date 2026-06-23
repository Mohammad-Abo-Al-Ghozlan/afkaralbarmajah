'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { scrollState, range } from '@/lib/scroll-engine'
import { Buildings } from './buildings'
import { Connections } from './connections'
import { Particles } from './particles'
import { Core } from './core'
import { Ground } from './ground'
import { CameraRig } from './camera-rig'

function Lights() {
  const warm = useRef<THREE.PointLight>(null)
  const fill = useRef<THREE.PointLight>(null)

  useFrame(() => {
    const lit = range(scrollState.progress, 0.18, 0.85)
    if (warm.current) warm.current.intensity = 40 + lit * 30
    if (fill.current) fill.current.intensity = 10 + lit * 15
  })

  return (
    <>
      <ambientLight intensity={0.18} color="#9fb0c4" />
      <hemisphereLight args={['#1a1d24', '#000000', 0.4]} />
      <pointLight
        ref={warm}
        position={[0, 26, 0]}
        color="#d6a85f"
        intensity={40}
        distance={260}
        decay={1.4}
      />
      <pointLight
        ref={fill}
        position={[40, 30, 40]}
        color="#b87333"
        intensity={10}
        distance={220}
        decay={1.6}
      />
      <directionalLight position={[-30, 40, -20]} intensity={0.3} color="#c9d4e2" />
    </>
  )
}

export function World() {
  return (
    <>
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 40, 200]} />

      <CameraRig />
      <Lights />

      <Core />
      <Buildings />
      <Connections />
      <Ground />
      <Particles />

      <EffectComposer multisampling={0}>
        <Bloom
          intensity={0.6}
          luminanceThreshold={0.4}
          luminanceSmoothing={0.5}
          mipmapBlur
          radius={0.5}
        />
        <Vignette eskil={false} offset={0.2} darkness={0.95} />
      </EffectComposer>
    </>
  )
}
