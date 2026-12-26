import { clamp01, easeInOut, lerp } from '@/lib/scroll-engine'

type Vec3 = [number, number, number]

/** Everything that changes from one scene of the page to the next. */
export type Shot = {
  pos: Vec3
  look: Vec3
  fov: number
  /** Subject offset as a fraction of the viewport; x mirrors in RTL. */
  shift: [number, number]
  /** 0 = assembled machine, 1 = parts drifting apart */
  explode: number
  /** turbine housing slides open to expose the core */
  open: number
  core: number
  arcs: number
  /** how much of the city is powered */
  power: number
  links: number
  shafts: number
  exposure: number
  /** colour grade: ASC CDL offset / slope, plus saturation and contrast */
  offset: Vec3
  slope: Vec3
  saturation: number
  contrast: number
}

export const ENGINE_Y = 13

export const SHOTS: Shot[] = [
  // 0 awakening: the dormant machine frames the headline
  {
    pos: [10, 15.5, 29], look: [0, 12.6, 0], fov: 38, shift: [0, 0],
    explode: 0, open: 0, core: 0.35, arcs: 0.1, power: 0.04, links: 0,
    shafts: 1.0, exposure: 1.0,
    offset: [-0.014, -0.006, 0.008], slope: [1.02, 1.0, 1.02],
    saturation: 1.0, contrast: 1.12,
  },
  // 1 chaos: disconnected parts, cold light, power failing
  {
    pos: [-12, 11, 36], look: [0, 13, 0], fov: 38, shift: [0.23, 0],
    explode: 1, open: 0.4, core: 0.16, arcs: 0, power: 0, links: 0,
    shafts: 0.75, exposure: 1.1,
    offset: [-0.018, 0.0, 0.024], slope: [0.9, 1.0, 1.1],
    saturation: 0.65, contrast: 1.16,
  },
  // 2 modernization: everything locks together, first links light up
  {
    pos: [-27, 8, 32], look: [0, 12.5, 0], fov: 40, shift: [0, 0],
    explode: 0, open: 0, core: 0.7, arcs: 0.4, power: 0.35, links: 0.55,
    shafts: 1.0, exposure: 1.0,
    offset: [-0.008, -0.002, 0.01], slope: [1.04, 1.0, 0.98],
    saturation: 1.0, contrast: 1.07,
  },
  // 3 engine: push inside the rings, core exposed
  {
    pos: [7, 16, 16.5], look: [0, 13, 0], fov: 42, shift: [0.24, 0],
    explode: 0, open: 1, core: 1, arcs: 1, power: 0.5, links: 0.4,
    shafts: 0.6, exposure: 0.95,
    offset: [-0.006, 0.0, 0.012], slope: [1.04, 1.0, 0.98],
    saturation: 1.05, contrast: 1.08,
  },
  // 4 projects: street level, the district mirrored in wet ground
  {
    pos: [6, 3.4, 62], look: [1, 13, 0], fov: 44, shift: [0.12, 0.02],
    explode: 0, open: 0.2, core: 0.9, arcs: 0.3, power: 0.8, links: 0.6,
    shafts: 0.9, exposure: 1.0,
    offset: [-0.01, -0.002, 0.014], slope: [1.05, 1.0, 0.96],
    saturation: 1.05, contrast: 1.08,
  },
  // 5 command: overhead, the network at a glance
  {
    pos: [0, 82, 62], look: [0, 4, -2], fov: 42, shift: [0, 0],
    explode: 0, open: 0, core: 1, arcs: 0.3, power: 1, links: 1,
    shafts: 0.35, exposure: 1.05,
    offset: [-0.01, -0.002, 0.012], slope: [1.04, 1.0, 0.98],
    saturation: 1.05, contrast: 1.06,
  },
  // 6 future: pull back, the whole city running
  {
    pos: [0, 6.5, 84], look: [0, 15, 0], fov: 40, shift: [0, 0],
    explode: 0, open: 0, core: 1.1, arcs: 0.4, power: 1, links: 0.8,
    shafts: 1.1, exposure: 1.05,
    offset: [-0.008, -0.004, 0.006], slope: [1.08, 1.0, 0.92],
    saturation: 1.1, contrast: 1.07,
  },
]

const mix3 = (a: Vec3, b: Vec3, t: number, out: Vec3) => {
  out[0] = lerp(a[0], b[0], t)
  out[1] = lerp(a[1], b[1], t)
  out[2] = lerp(a[2], b[2], t)
}

export function createShot(): Shot {
  return structuredClone(SHOTS[0])
}

/** Writes the blended shot for a continuous scene index into `out`. */
export function sampleShot(scene: number, out: Shot) {
  const s = Math.min(SHOTS.length - 1, Math.max(0, scene))
  const i = Math.min(SHOTS.length - 2, Math.floor(s))
  const a = SHOTS[i]
  const b = SHOTS[i + 1]
  const t = easeInOut(clamp01(s - i))

  mix3(a.pos, b.pos, t, out.pos)
  mix3(a.look, b.look, t, out.look)
  mix3(a.offset, b.offset, t, out.offset)
  mix3(a.slope, b.slope, t, out.slope)
  out.shift[0] = lerp(a.shift[0], b.shift[0], t)
  out.shift[1] = lerp(a.shift[1], b.shift[1], t)
  out.fov = lerp(a.fov, b.fov, t)
  out.explode = lerp(a.explode, b.explode, t)
  out.open = lerp(a.open, b.open, t)
  out.core = lerp(a.core, b.core, t)
  out.arcs = lerp(a.arcs, b.arcs, t)
  out.power = lerp(a.power, b.power, t)
  out.links = lerp(a.links, b.links, t)
  out.shafts = lerp(a.shafts, b.shafts, t)
  out.exposure = lerp(a.exposure, b.exposure, t)
  out.saturation = lerp(a.saturation, b.saturation, t)
  out.contrast = lerp(a.contrast, b.contrast, t)
}
