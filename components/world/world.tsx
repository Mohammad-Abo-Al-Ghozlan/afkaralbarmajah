'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import {
  Bloom,
  EffectComposer,
  SMAA,
  ToneMapping,
} from '@react-three/postprocessing'
import { EffectAttribute, FXAAEffect, ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { City, planCity } from './city'
import { Director, ENGINE_Y, live } from './director'
import { Engine } from './engine'
import { Floor } from './floor'
import { GradeEffect } from './grade-effect'
import { Links } from './links'
import { Motes } from './motes'
import type { Quality } from './quality'
import { bakeSurfaces, type Surfaces } from './textures'
import { VolumetricEffect } from './volumetric-effect'

/** Cold key light from high behind the machine; also drives the shafts. */
function createKeyLight(shadowMapSize: number) {
  const light = new THREE.DirectionalLight('#b9d2ff', 3.2)
  light.position.set(-34, ENGINE_Y + 44, -30)
  light.target.position.set(0, ENGINE_Y, 0)
  light.castShadow = true
  light.shadow.mapSize.set(shadowMapSize, shadowMapSize)
  light.shadow.bias = -0.0006
  light.shadow.normalBias = 0.04
  const { camera } = light.shadow
  camera.left = camera.bottom = -19
  camera.right = camera.top = 19
  camera.near = 20
  camera.far = 110
  return light
}

function createFillLight() {
  const light = new THREE.SpotLight('#b4c8ea', 2.6, 64, 0.32, 1, 0)
  light.position.set(18, ENGINE_Y + 15, 40)
  light.target.position.set(0, ENGINE_Y, 0)
  return light
}

/** Studio reflections for the metal, built from light cards, no HDRI download. */
function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#05070a']} />
      <Lightformer intensity={3.2} color="#bcd4ff" position={[-6, 7, -5]} scale={[7, 2, 1]} />
      <Lightformer intensity={1.6} color="#dfe9ff" position={[0, 9, 1]} scale={[9, 1.1, 1]} />
      <Lightformer intensity={1.8} color="#9cc0ff" position={[-9, 1, 3]} scale={[1, 6, 1]} />
      <Lightformer intensity={2.4} color="#ff9d4a" position={[9, 1.5, 2]} scale={[1.4, 5, 1]} />
      <Lightformer intensity={0.9} color="#ffb877" position={[3, -5, 6]} scale={[8, 1.2, 1]} />
      <Lightformer intensity={1.7} color="#cfe0ff" position={[2, 5, 10]} scale={[8, 1.6, 1]} />
    </Environment>
  )
}

/**
 * FXAA reads its neighbours from the pass input, so it has to run in a pass of
 * its own. The attribute stops the composer merging it with the other effects.
 */
class SeparateFXAA extends FXAAEffect {
  constructor() {
    super()
    this.setAttributes(EffectAttribute.CONVOLUTION)
  }
}

function Post({
  quality,
  light,
}: {
  quality: Quality
  light: THREE.DirectionalLight
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const volumetric = useMemo(() => {
    const effect = new VolumetricEffect(
      camera,
      quality.volumetricSteps,
      quality.volumetricScale,
    )
    effect.setLight(light)
    return effect
  }, [camera, light, quality])
  const grade = useMemo(() => new GradeEffect(), [])
  const fxaa = useMemo(() => new SeparateFXAA(), [])

  useEffect(() => () => volumetric.dispose(), [volumetric])
  useEffect(() => () => grade.dispose(), [grade])
  useEffect(() => () => fxaa.dispose(), [fxaa])

  useFrame(({ gl }) => {
    gl.toneMappingExposure = live.shot.exposure
  })

  return (
    <EffectComposer multisampling={quality.antialias === 'msaa' ? 4 : 0}>
      <primitive object={volumetric} />
      {/* threshold sits above lit surfaces, so only emissive parts bloom */}
      <Bloom
        mipmapBlur
        intensity={0.85}
        luminanceThreshold={1}
        luminanceSmoothing={0.35}
        radius={0.72}
        levels={quality.tier === 'low' ? 5 : 7}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <primitive object={grade} />
      {quality.antialias === 'smaa' ? <SMAA /> : <></>}
      {quality.antialias === 'fxaa' ? <primitive object={fxaa} /> : <></>}
    </EffectComposer>
  )
}

/** Bakes the PBR texture sets once per context and releases them on unmount. */
function useSurfaces({ textureSize: size, anisotropy }: Quality) {
  const gl = useThree((s) => s.gl)
  const [surfaces, setSurfaces] = useState<Surfaces | null>(null)
  useEffect(() => {
    const baked = bakeSurfaces(gl, size, anisotropy)
    setSurfaces(baked)
    return () => baked.dispose()
  }, [gl, size, anisotropy])
  return surfaces
}

/** Reports once the first complete frames are on screen. */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const [frames] = useState({ count: 0 })
  const invalidate = useThree((s) => s.invalidate)
  useFrame(() => {
    if (frames.count > 2) return
    frames.count++
    if (frames.count > 2) onReady()
    else invalidate()
  })
  return null
}

export function World({
  quality,
  still,
  onReady,
}: {
  quality: Quality
  still: boolean
  onReady: () => void
}) {
  const surfaces = useSurfaces(quality)
  const plan = useMemo(() => planCity(quality.cityRadius), [quality])
  const light = useMemo(
    () => createKeyLight(quality.shadowMapSize),
    [quality],
  )
  const fill = useMemo(createFillLight, [])
  useEffect(() => () => light.dispose(), [light])

  // Offset by one from the reflection, so the two never share a frame.
  const frame = useRef(0)
  useFrame(() => {
    light.shadow.autoUpdate = live.still
    // the first frames must draw it: materials sample the map from the start
    light.shadow.needsUpdate =
      frame.current < 2 || (frame.current + 1) % quality.updateInterval === 0
    frame.current++
  })

  return (
    <>
      <Director still={still} />
      <StudioEnvironment />
      <primitive object={light} />
      <primitive object={light.target} />
      {/* fill from the camera side, kept to the machine so the city stays dark */}
      <primitive object={fill} />
      <primitive object={fill.target} />
      <hemisphereLight args={['#5c7396', '#120c07', 0.3]} />

      {surfaces && (
        <>
          <Engine surfaces={surfaces} quality={quality} />
          <City plan={plan} surfaces={surfaces} quality={quality} />
          <Links plan={plan} count={quality.links} />
          <Motes count={quality.motes} />
          <Floor surfaces={surfaces} quality={quality} />
          <Post quality={quality} light={light} />
          <ReadySignal onReady={onReady} />
        </>
      )}
    </>
  )
}
