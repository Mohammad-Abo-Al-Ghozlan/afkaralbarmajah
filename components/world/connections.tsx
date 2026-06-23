'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollState, range } from '@/lib/scroll-engine'

const LINKS = 150

// A web of glowing arcs connecting the city — the data flow that appears
// during modernization and stays lit through to the future.
export function Connections() {
  const matRef = useRef<THREE.ShaderMaterial>(null)
  const pulseRef = useRef<THREE.Points>(null)
  const pulseMat = useRef<THREE.ShaderMaterial>(null)

  const { lineGeo, pulseGeo } = useMemo(() => {
    const rng = mulberry32(7)
    const positions: number[] = []
    const along: number[] = []
    const order: number[] = []

    const pulsePos: number[] = []
    const pulseSeed: number[] = []

    const node = () => {
      const a = rng() * Math.PI * 2
      const r = 10 + rng() * 60
      return new THREE.Vector3(
        Math.cos(a) * r,
        2 + rng() * 26,
        Math.sin(a) * r,
      )
    }

    for (let i = 0; i < LINKS; i++) {
      const a = node()
      const b = node()
      const segs = 14
      const ord = rng()
      const lift = 6 + rng() * 16
      const prev = new THREE.Vector3()
      for (let s = 0; s < segs; s++) {
        const t0 = s / segs
        const t1 = (s + 1) / segs
        const p0 = arc(a, b, t0, lift, prev)
        const p1 = arc(a, b, t1, lift, prev)
        positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z)
        along.push(t0, t1)
        order.push(ord, ord)
      }
      // pulse travelling on this arc
      pulsePos.push(a.x, a.y, a.z)
      pulseSeed.push(ord, lift, rng())
    }

    const lineGeo = new THREE.BufferGeometry()
    lineGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3),
    )
    lineGeo.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 1))
    lineGeo.setAttribute('aOrder', new THREE.Float32BufferAttribute(order, 1))

    const pulseGeo = new THREE.BufferGeometry()
    pulseGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(pulsePos, 3),
    )
    pulseGeo.setAttribute(
      'aSeed',
      new THREE.Float32BufferAttribute(pulseSeed, 3),
    )

    return { lineGeo, pulseGeo }
  }, [])

  useFrame(() => {
    const reveal = range(scrollState.progress, 0.26, 0.6)
    const fade = 1 - range(scrollState.progress, 0.95, 1) * 0.15
    if (matRef.current) {
      matRef.current.uniforms.uReveal.value = reveal
      matRef.current.uniforms.uFade.value = fade
      matRef.current.uniforms.uTime.value = performance.now() * 0.001
    }
    if (pulseMat.current) {
      pulseMat.current.uniforms.uReveal.value = reveal
      pulseMat.current.uniforms.uTime.value = performance.now() * 0.001
    }
  })

  return (
    <group>
      <lineSegments geometry={lineGeo}>
        <shaderMaterial
          ref={matRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={{
            uReveal: { value: 0 },
            uFade: { value: 1 },
            uTime: { value: 0 },
            uGold: { value: new THREE.Color('#d6a85f') },
          }}
          vertexShader={`
            attribute float aAlong;
            attribute float aOrder;
            varying float vAlong;
            varying float vOrder;
            void main() {
              vAlong = aAlong;
              vOrder = aOrder;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform float uReveal;
            uniform float uFade;
            uniform float uTime;
            uniform vec3 uGold;
            varying float vAlong;
            varying float vOrder;
            void main() {
              // each line draws in once global reveal passes its order
              float grow = clamp((uReveal - vOrder * 0.7) * 3.0, 0.0, 1.0);
              if (vAlong > grow) discard;
              float flow = 0.5 + 0.5 * sin((vAlong * 12.0) - uTime * 2.5 + vOrder * 30.0);
              float a = (0.10 + 0.5 * flow) * grow * uFade;
              gl_FragColor = vec4(uGold * (1.0 + flow * 1.4), a);
            }
          `}
        />
      </lineSegments>

      <points ref={pulseRef} geometry={pulseGeo}>
        <shaderMaterial
          ref={pulseMat}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={{
            uReveal: { value: 0 },
            uTime: { value: 0 },
            uGold: { value: new THREE.Color('#e8c999') },
          }}
          vertexShader={`
            attribute vec3 aSeed;
            uniform float uTime;
            uniform float uReveal;
            varying float vAlpha;
            void main() {
              vAlpha = smoothstep(0.0, 0.4, uReveal);
              vec3 p = position;
              float bob = sin(uTime * 1.2 + aSeed.x * 20.0) * 2.0;
              p.y += bob + aSeed.y;
              vec4 mv = modelViewMatrix * vec4(p, 1.0);
              gl_PointSize = (110.0 / -mv.z) * (0.6 + aSeed.z);
              gl_Position = projectionMatrix * mv;
            }
          `}
          fragmentShader={`
            uniform vec3 uGold;
            varying float vAlpha;
            void main() {
              vec2 c = gl_PointCoord - 0.5;
              float d = length(c);
              if (d > 0.5) discard;
              float a = smoothstep(0.5, 0.0, d) * vAlpha;
              gl_FragColor = vec4(uGold * 2.0, a);
            }
          `}
        />
      </points>
    </group>
  )
}

function arc(
  a: THREE.Vector3,
  b: THREE.Vector3,
  t: number,
  lift: number,
  out: THREE.Vector3,
) {
  out.lerpVectors(a, b, t)
  out.y += Math.sin(t * Math.PI) * lift
  return out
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
