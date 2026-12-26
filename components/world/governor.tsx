'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

const WINDOW_MS = 1000
const SLOW_FPS = 40
const FAST_FPS = 54
const MIN_SCALE = 0.6
const STEP_DOWN = 0.15
const STEP_UP = 0.1
/** A drop this soon after a raise means the raise was too much. */
const REGRET_MS = 8000
/** How long to stay below a resolution that proved too heavy. */
const CEILING_MS = 45000

/**
 * Trades resolution for speed while the scene runs. Drops after two slow
 * seconds, climbs back after four fast ones, and avoids oscillating by
 * remembering the last scale that could not be held.
 */
export function Governor({
  scale,
  onScale,
  onTooSlow,
}: {
  scale: number
  onScale: (scale: number) => void
  /** Still slow at the lowest resolution. */
  onTooSlow: () => void
}) {
  const state = useRef({
    start: 0,
    last: 0,
    frames: 0,
    slow: 0,
    fast: 0,
    raisedAt: -Infinity,
    ceiling: 1,
    ceilingUntil: 0,
  })

  useFrame(() => {
    const s = state.current
    const now = performance.now()
    // first frame, or back from a hidden tab: start a clean window
    if (now - s.last > 2000) {
      Object.assign(s, { start: now, last: now, frames: 0, slow: 0, fast: 0 })
      return
    }
    s.last = now
    s.frames++
    if (now - s.start < WINDOW_MS) return

    const fps = (s.frames * 1000) / (now - s.start)
    s.start = now
    s.frames = 0
    s.slow = fps < SLOW_FPS ? s.slow + 1 : 0
    s.fast = fps > FAST_FPS ? s.fast + 1 : 0

    if (s.slow >= 2) {
      s.slow = 0
      if (scale <= MIN_SCALE) {
        onTooSlow()
        return
      }
      const next = Math.max(MIN_SCALE, scale - STEP_DOWN)
      if (now - s.raisedAt < REGRET_MS) {
        s.ceiling = next
        s.ceilingUntil = now + CEILING_MS
      }
      onScale(next)
    } else if (s.fast >= 4) {
      s.fast = 0
      const ceiling = now < s.ceilingUntil ? s.ceiling : 1
      const next = Math.min(ceiling, scale + STEP_UP)
      if (next > scale) {
        s.raisedAt = now
        onScale(next)
      }
    }
  })

  return null
}
