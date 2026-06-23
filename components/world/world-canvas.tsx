'use client'

import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { World } from './world'

export function WorldCanvas() {
  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
        }}
        dpr={[1, 1.75]}
        camera={{ fov: 42, near: 0.1, far: 600, position: [0, 9, 92] }}
      >
        <Suspense fallback={null}>
          <World />
        </Suspense>
      </Canvas>
    </div>
  )
}
