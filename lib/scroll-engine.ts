// Global, render-free scroll state shared between the DOM and the WebGL world.
// The 3D scene reads `scrollState.progress` inside useFrame to avoid re-renders.

export const SCENES = [
  'awakening',
  'chaos',
  'modernization',
  'engine',
  'projects',
  'command',
  'future',
] as const

export type SceneId = (typeof SCENES)[number]

export const scrollState = {
  /** 0..1 across the entire document */
  progress: 0,
  /** smoothed velocity, useful for motion blur / sway */
  velocity: 0,
  /** continuous scene index, e.g. 2.4 means 40% through scene 2 */
  scene: 0,
  /** viewport-relative pointer, -1..1 */
  pointerX: 0,
  pointerY: 0,
}

export function setProgress(progress: number, velocity = 0, scene?: number) {
  scrollState.progress = Math.min(1, Math.max(0, progress))
  scrollState.velocity = velocity
  scrollState.scene = scene ?? scrollState.progress * (SCENES.length - 1)
}

/** Scroll range over which one section holds the screen. */
export type SceneHold = { start: number; end: number }

/**
 * Continuous scene index for a scroll offset. A section taller than the
 * viewport holds its scene while it scrolls through; the camera only travels
 * between sections, so each shot stays in step with its copy.
 */
export function sceneAt(scroll: number, holds: SceneHold[]) {
  if (holds.length === 0) return 0
  for (let i = 0; i < holds.length; i++) {
    const { start, end } = holds[i]
    if (scroll <= end) {
      if (scroll >= start || i === 0) return i
      const from = holds[i - 1].end
      return i - 1 + clamp01((scroll - from) / Math.max(1, start - from))
    }
  }
  return holds.length - 1
}

/** Smooth ease used across the experience */
export function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export function clamp01(t: number) {
  return Math.min(1, Math.max(0, t))
}

/** Linear interpolation */
export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

/** Returns 0..1 progress local to a scene window [start, end] of global progress */
export function range(p: number, start: number, end: number) {
  return clamp01((p - start) / (end - start))
}
