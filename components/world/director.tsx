'use client'

import { useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { clamp01, lerp, scrollState } from '@/lib/scroll-engine'
import { createShot, sampleShot, ENGINE_Y } from './shots'

/** Objects on this layer are drawn by the camera but skipped by reflections. */
export const LAYER_NO_REFLECT = 1

/** Live scene state. Written once per frame here, read everywhere else. */
export const live = {
  scene: 0,
  still: false,
  shot: createShot(),
}

/** Uniform objects shared by reference between all world materials. */
export const uniforms = {
  uTime: { value: 0 },
  uPower: { value: 0 },
  uCore: { value: 0 },
  uArcs: { value: 0 },
  uLinks: { value: 0 },
  uExplode: { value: 0 },
}

const FOG = new THREE.Color('#07090c')
const target = new THREE.Vector3()
const look = new THREE.Vector3()
const offset = new THREE.Vector3()

/**
 * Runs first every frame: advances time, blends the current shot from the
 * scroll position and places the camera.
 */
export function Director({ still }: { still: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    live.still = still
    live.scene = scrollState.scene
    camera.layers.enable(LAYER_NO_REFLECT)
  }, [camera, still])

  // Reduced motion renders on demand, so scrolling has to request frames.
  useEffect(() => {
    if (!still) return
    const onScroll = () => invalidate()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [still, invalidate])

  useFrame(({ size, scene }, delta) => {
    const dt = Math.min(delta, 0.1)
    live.scene = still
      ? scrollState.scene
      : THREE.MathUtils.damp(live.scene, scrollState.scene, 4.5, dt)
    uniforms.uTime.value = still ? 12 : uniforms.uTime.value + dt

    const { shot } = live
    sampleShot(live.scene, shot)
    uniforms.uPower.value = shot.power
    uniforms.uCore.value = shot.core
    uniforms.uArcs.value = shot.arcs
    uniforms.uLinks.value = shot.links
    uniforms.uExplode.value = shot.explode
    scene.environmentIntensity = 0.55 + shot.power * 0.2

    // Narrow viewports dolly back so the machine still reads as a whole.
    const aspect = size.width / size.height
    const portrait = clamp01((1.25 - aspect) / 0.8)
    look.fromArray(shot.look)
    offset.fromArray(shot.pos).sub(look).multiplyScalar(lerp(1, 1.45, portrait))
    target.copy(look).add(offset)
    target.y = Math.max(target.y, 2)

    if (!still) {
      const t = uniforms.uTime.value
      const reach = offset.length() * 0.035
      target.x += (scrollState.pointerX + Math.sin(t * 0.21) * 0.5) * reach
      target.y += (-scrollState.pointerY + Math.cos(t * 0.17) * 0.4) * reach * 0.6
    }
    camera.position.copy(target)
    camera.lookAt(look)

    // Off-centre composition by shifting the frustum, so perspective holds.
    const mirror = document.documentElement.dir === 'rtl' ? -1 : 1
    const sx = shot.shift[0] * mirror * (1 - portrait)
    const sy = shot.shift[1] - portrait * 0.04
    camera.fov = shot.fov
    camera.setViewOffset(
      size.width,
      size.height,
      -sx * size.width,
      sy * size.height,
      size.width,
      size.height,
    )
    camera.updateMatrixWorld()
  }, -1)

  return (
    <>
      <color attach="background" args={[FOG]} />
      <fogExp2 attach="fog" args={[FOG, 0.0105]} />
    </>
  )
}

export { ENGINE_Y }
