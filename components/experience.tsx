'use client'

import dynamic from 'next/dynamic'
import { SmoothScroll } from '@/components/smooth-scroll'
import { Nav } from '@/components/overlay/nav'
import {
  SceneAwakening,
  SceneChaos,
  SceneModernization,
  SceneEngine,
  SceneProjects,
  SceneCommand,
  SceneFuture,
} from '@/components/overlay/scenes'

// WebGL world is client-only to avoid SSR access to window/three.
const WorldCanvas = dynamic(
  () => import('@/components/world/world-canvas').then((m) => m.WorldCanvas),
  { ssr: false },
)

export function Experience() {
  return (
    <SmoothScroll>
      {/* persistent 3D world */}
      <WorldCanvas />

      {/* readability scrims that ride above the canvas */}
      <div className="pointer-events-none fixed inset-0 z-[1] bg-gradient-to-b from-background/40 via-transparent to-background/70" />

      <Nav />

      <main className="relative z-10">
        <SceneAwakening />
        <SceneChaos />
        <SceneModernization />
        <SceneEngine />
        <SceneProjects />
        <SceneCommand />
        <SceneFuture />
      </main>
    </SmoothScroll>
  )
}
