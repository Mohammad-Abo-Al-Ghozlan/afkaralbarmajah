'use client'

import { Component, useEffect, useState, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { FramePlayer } from './frame-player'
import {
  detectTier,
  lowerTier,
  pixelRatio,
  QUALITY,
  type Tier,
} from './quality'
import { World } from './world'

type Mode = { kind: 'detecting' } | { kind: 'live'; tier: Tier } | { kind: 'frames' }

class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error('[world] live scene failed, using the frame player', error)
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** Shortest gap between frames: 60 Hz runs in full, 120-165 Hz at half rate. */
const MIN_FRAME_MS = 11
/** Start-up work would read as a slow GPU, so judge speed only after this. */
const WARM_UP_MS = 4000

/**
 * Drives the scene at 60-90 fps. On high-refresh displays an uncapped loop
 * saturates integrated GPUs and leaves nothing for the browser's compositor.
 */
function Ticker() {
  const advance = useThree((s) => s.advance)
  useEffect(() => {
    let handle = 0
    let last = 0
    const tick = (time: number) => {
      handle = requestAnimationFrame(tick)
      if (time - last < MIN_FRAME_MS) return
      last = time
      advance(time / 1000)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [advance])
  return null
}

function LiveWorld({
  tier,
  onFail,
  onTooSlow,
}: {
  tier: Tier
  onFail: () => void
  onTooSlow: () => void
}) {
  const quality = QUALITY[tier]
  const [still] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [scale, setScale] = useState(1)
  const [ready, setReady] = useState(false)
  const [warm, setWarm] = useState(false)
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null)

  // A lost context takes the baked textures with it, so hand over cleanly.
  useEffect(() => {
    if (!canvas) return
    canvas.addEventListener('webglcontextlost', onFail)
    return () => canvas.removeEventListener('webglcontextlost', onFail)
  }, [canvas, onFail])

  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => setWarm(true), WARM_UP_MS)
    return () => clearTimeout(timer)
  }, [ready])

  const [ratio, setRatio] = useState(() =>
    pixelRatio(quality, window.innerWidth, window.innerHeight),
  )
  useEffect(() => {
    const onResize = () =>
      setRatio(pixelRatio(quality, window.innerWidth, window.innerHeight))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [quality])

  return (
    <div
      className="h-full w-full transition-opacity duration-1000 ease-out"
      style={{ opacity: ready ? 1 : 0 }}
    >
      <Canvas
        dpr={ratio * scale}
        shadows="percentage"
        frameloop={still ? 'demand' : 'never'}
        camera={{ fov: 38, near: 0.5, far: 420, position: [10, 15, 29] }}
        gl={{
          antialias: false,
          alpha: false,
          stencil: false,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => setCanvas(gl.domElement)}
      >
        {!still && <Ticker />}
        {!still && warm && (
          <PerformanceMonitor
            bounds={() => [40, 57]}
            flipflops={4}
            onIncline={() => setScale(Math.min(1, scale + 0.1))}
            onDecline={() => {
              if (scale > 0.65) setScale(Math.max(0.6, scale - 0.2))
              else if (tier !== 'low') onTooSlow()
            }}
          />
        )}
        <World
          key={tier}
          quality={quality}
          still={still}
          onReady={() => setReady(true)}
        />
      </Canvas>
    </div>
  )
}

/**
 * Background of the page. Runs the real-time world where the GPU can carry it
 * and falls back to the pre-rendered frame sequence everywhere else.
 */
export function WorldCanvas() {
  const [mode, setMode] = useState<Mode>({ kind: 'detecting' })

  useEffect(() => {
    const tier = detectTier()
    setMode(tier ? { kind: 'live', tier } : { kind: 'frames' })
  }, [])

  const [fail] = useState(() => () => setMode({ kind: 'frames' }))

  if (mode.kind === 'frames') return <FramePlayer />
  return (
    <div className="fixed inset-0 z-0 bg-background" aria-hidden="true">
      {mode.kind === 'live' && (
        <SceneBoundary onError={fail}>
          <LiveWorld
            key={mode.tier}
            tier={mode.tier}
            onFail={fail}
            onTooSlow={() =>
              setMode({ kind: 'live', tier: lowerTier(mode.tier) })
            }
          />
        </SceneBoundary>
      )}
    </div>
  )
}
