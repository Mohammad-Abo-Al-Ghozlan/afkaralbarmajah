'use client'

import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollState, easeInOut } from '@/lib/scroll-engine'

type Key = { pos: [number, number, number]; look: [number, number, number] }

// One keyframe per scene. Scrolling interpolates the camera along this path,
// turning the page into a single continuous flight through the city.
const KEYS: Key[] = [
  { pos: [0, 9, 92], look: [0, 8, 0] }, // 0 awakening — far, core forming
  { pos: [2, 20, 56], look: [0, 4, 0] }, // 1 chaos — descend toward city
  { pos: [-26, 11, 32], look: [2, 7, -12] }, // 2 modernization — sweep, links
  { pos: [0, 7, 18], look: [0, 9, -2] }, // 3 engine — push into the core
  { pos: [30, 10, 8], look: [-2, 5, -28] }, // 4 projects — pan the district
  { pos: [0, 50, 34], look: [0, 1, -18] }, // 5 command — overhead grid
  { pos: [0, 24, 116], look: [0, 7, -8] }, // 6 future — pull back, all lit
]

const tmpPos = new THREE.Vector3()
const tmpLook = new THREE.Vector3()
const curLook = new THREE.Vector3(0, 8, 0)

export function CameraRig() {
  const { camera } = useThree()
  const initialized = useRef(false)

  useFrame((_, delta) => {
    const s = scrollState.scene
    const i = Math.min(KEYS.length - 1, Math.floor(s))
    const j = Math.min(KEYS.length - 1, i + 1)
    const f = easeInOut(s - i)

    const a = KEYS[i]
    const b = KEYS[j]

    tmpPos.set(
      THREE.MathUtils.lerp(a.pos[0], b.pos[0], f),
      THREE.MathUtils.lerp(a.pos[1], b.pos[1], f),
      THREE.MathUtils.lerp(a.pos[2], b.pos[2], f),
    )
    tmpLook.set(
      THREE.MathUtils.lerp(a.look[0], b.look[0], f),
      THREE.MathUtils.lerp(a.look[1], b.look[1], f),
      THREE.MathUtils.lerp(a.look[2], b.look[2], f),
    )

    // gentle pointer parallax + idle drift
    const t = performance.now() * 0.001
    tmpPos.x += scrollState.pointerX * 3 + Math.sin(t * 0.3) * 0.8
    tmpPos.y += -scrollState.pointerY * 2 + Math.cos(t * 0.24) * 0.5

    const damp = initialized.current ? 1 - Math.pow(0.0015, delta) : 1
    camera.position.lerp(tmpPos, damp)
    curLook.lerp(tmpLook, damp)
    camera.lookAt(curLook)
    initialized.current = true
  })

  return null
}
