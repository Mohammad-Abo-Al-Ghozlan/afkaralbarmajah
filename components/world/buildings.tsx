'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollState, clamp01, range } from '@/lib/scroll-engine'

const COUNT = 200

type B = {
  x: number
  z: number
  w: number
  d: number
  h: number
  threshold: number
  flicker: number
}

export function Buildings() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const revealAttr = useRef<THREE.InstancedBufferAttribute | null>(null)

  const { buildings, geometry, material } = useMemo(() => {
    const rng = mulberry32(20240601)
    const buildings: B[] = []
    // grid with jitter, denser toward the core
    const cols = 16
    const rows = 16
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if (buildings.length >= COUNT) break
        const gx = (i - cols / 2) * 8 + (rng() - 0.5) * 4
        const gz = (j - rows / 2) * 9 + (rng() - 0.5) * 4
        const dist = Math.hypot(gx, gz)
        // leave a clearing at the very center for the core
        if (dist < 9) continue
        const tall = rng()
        buildings.push({
          x: gx,
          z: gz,
          w: 2.2 + rng() * 3,
          d: 2.2 + rng() * 3,
          h: 3 + tall * tall * 34,
          // closer + scattered order of illumination
          threshold: clamp01(0.26 + (dist / 95) * 0.6 + (rng() - 0.5) * 0.12),
          flicker: rng() * 10,
        })
      }
    }

    const geometry = new THREE.BoxGeometry(1, 1, 1)
    geometry.translate(0, 0.5, 0)

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0b0b0d'),
      metalness: 0.92,
      roughness: 0.34,
    })

    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGold = { value: new THREE.Color('#d6a85f') }
      shader.uniforms.uCopper = { value: new THREE.Color('#b87333') }
      shader.vertexShader =
        'attribute float aReveal;\nvarying float vReveal;\nvarying float vY;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vReveal = aReveal;\n vY = position.y;',
        )
      shader.fragmentShader =
        'uniform vec3 uGold;\nuniform vec3 uCopper;\nvarying float vReveal;\nvarying float vY;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           vec3 glow = mix(uCopper, uGold, clamp(vY, 0.0, 1.0));
           totalEmissiveRadiance += glow * vReveal * 2.4;`,
        )
    }

    return { buildings, geometry, material }
  }, [])

  // set static matrices once
  const setup = useRef(false)
  useFrame(() => {
    const mesh = meshRef.current
    if (!mesh) return

    if (!setup.current) {
      const dummy = new THREE.Object3D()
      const reveal = new Float32Array(buildings.length)
      buildings.forEach((b, i) => {
        dummy.position.set(b.x, 0, b.z)
        dummy.scale.set(b.w, b.h, b.d)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        reveal[i] = 0
      })
      mesh.instanceMatrix.needsUpdate = true
      const attr = new THREE.InstancedBufferAttribute(reveal, 1)
      attr.setUsage(THREE.DynamicDrawUsage)
      mesh.geometry.setAttribute('aReveal', attr)
      revealAttr.current = attr
      mesh.count = buildings.length
      setup.current = true
    }

    const attr = revealAttr.current
    if (!attr) return
    const p = scrollState.progress
    const t = performance.now() * 0.001
    const arr = attr.array as Float32Array
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i]
      // smooth on across a window past the threshold
      let v = range(p, b.threshold, b.threshold + 0.12)
      // subtle living flicker once lit
      if (v > 0.6) v *= 0.9 + 0.1 * Math.sin(t * 3 + b.flicker)
      arr[i] = v
    }
    attr.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, buildings.length]}
      frustumCulled={false}
    />
  )
}

function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
