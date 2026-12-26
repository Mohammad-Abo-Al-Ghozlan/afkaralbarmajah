export type Tier = 'low' | 'medium' | 'high'

export type Quality = {
  tier: Tier
  /** render budget in megapixels; phones get sharper frames than big monitors */
  megapixels: number
  /** baked PBR texture resolution */
  textureSize: number
  /** city grid half-extent, in lots */
  cityRadius: number
  /** armour plate density multiplier */
  plateDensity: number
  motes: number
  links: number
  /** planar reflection height in px, and blur taps in the floor shader */
  reflectionHeight: number
  reflectionTaps: number
  /** redraw the reflection and the shadow map every n-th frame */
  updateInterval: number
  shadowMapSize: number
  /** raymarch steps and buffer scale for the volumetric light */
  volumetricSteps: number
  volumetricScale: number
  antialias: 'fxaa' | 'smaa' | 'msaa'
  anisotropy: number
}

export const QUALITY: Record<Tier, Quality> = {
  low: {
    tier: 'low',
    megapixels: 0.85,
    textureSize: 512,
    cityRadius: 7,
    plateDensity: 0.55,
    motes: 350,
    links: 14,
    reflectionHeight: 256,
    reflectionTaps: 1,
    updateInterval: 2,
    shadowMapSize: 512,
    volumetricSteps: 14,
    volumetricScale: 0.4,
    antialias: 'fxaa',
    anisotropy: 2,
  },
  medium: {
    tier: 'medium',
    megapixels: 2.2,
    textureSize: 1024,
    cityRadius: 9,
    plateDensity: 0.8,
    motes: 800,
    links: 24,
    reflectionHeight: 432,
    reflectionTaps: 4,
    updateInterval: 2,
    shadowMapSize: 1024,
    volumetricSteps: 18,
    volumetricScale: 0.5,
    antialias: 'smaa',
    anisotropy: 4,
  },
  high: {
    tier: 'high',
    megapixels: 4,
    textureSize: 1024,
    cityRadius: 11,
    plateDensity: 1,
    motes: 1400,
    links: 34,
    reflectionHeight: 720,
    reflectionTaps: 6,
    updateInterval: 1,
    shadowMapSize: 2048,
    volumetricSteps: 28,
    volumetricScale: 0.5,
    antialias: 'msaa',
    anisotropy: 8,
  },
}

const SOFTWARE_GPU = /swiftshader|llvmpipe|softpipe|software|basic render/i
const ENTRY_GPU = /\b(u?hd) graphics|mali-[gt]?[0-9]{2}\b|videocore|powervr/i
const INTEGRATED_GPU = /intel|mali|adreno|radeon\(tm\) graphics|vega/i

function readRenderer(): string | null {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2')
  if (!gl) return null
  // The world needs HDR render targets for bloom, reflections and grading.
  if (!gl.getExtension('EXT_color_buffer_float')) return null
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const name = String(
    gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
  )
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return name
}

/**
 * Picks a tier for this device, or null when the live world should not run
 * (no WebGL2, no float targets, or software rendering).
 * `?quality=low|medium|high|off` overrides the choice.
 */
export function detectTier(): Tier | null {
  const override = new URLSearchParams(window.location.search).get('quality')
  if (override === 'off') return null

  const renderer = readRenderer()
  if (renderer === null) return null
  if (override === 'low' || override === 'medium' || override === 'high') {
    return override
  }
  if (SOFTWARE_GPU.test(renderer)) return null

  const cores = navigator.hardwareConcurrency ?? 4
  if (window.matchMedia('(pointer: coarse)').matches) {
    return cores >= 8 ? 'medium' : 'low'
  }
  if (cores <= 4 || ENTRY_GPU.test(renderer)) return 'low'
  return INTEGRATED_GPU.test(renderer) ? 'medium' : 'high'
}

/** Device pixel ratio that keeps a viewport inside the tier's pixel budget. */
export function pixelRatio(quality: Quality, width: number, height: number) {
  const budget = Math.sqrt((quality.megapixels * 1e6) / (width * height))
  return Math.min(window.devicePixelRatio || 1, budget)
}

export function lowerTier(tier: Tier): Tier {
  return tier === 'high' ? 'medium' : 'low'
}
