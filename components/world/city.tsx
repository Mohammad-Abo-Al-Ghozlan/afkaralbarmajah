'use client'

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { uniforms } from './director'
import { createFacadeMaterial } from './materials'
import type { Quality } from './quality'
import { between, mulberry32 } from './random'
import { sampleShot, createShot, SHOTS } from './shots'
import type { Surfaces } from './textures'

export const LOT = 13
/** Keeps the plaza around the engine open. */
const PLAZA = 27

type Block = {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  order: number
}

type Tower = { x: number; z: number; top: number; order: number }

export type CityPlan = { blocks: Block[]; strips: Block[]; towers: Tower[] }

/** Points along the camera flight, so no tower is ever built in its way. */
function flightPath() {
  const shot = createShot()
  const points: THREE.Vector3[] = []
  for (let s = 0; s <= SHOTS.length - 1; s += 0.05) {
    sampleShot(s, shot)
    points.push(new THREE.Vector3(...shot.pos))
  }
  return points
}

/** Lays out the district: a grid of stepped towers around the plaza. */
export function planCity(radius: number): CityPlan {
  const rng = mulberry32(20240601)
  const path = flightPath()
  const blocks: Block[] = []
  const strips: Block[] = []
  const towers: Tower[] = []
  const reach = radius * LOT

  for (let i = -radius; i <= radius; i++) {
    for (let j = -radius; j <= radius; j++) {
      // the central avenue stays clear on both sides of the engine
      if (i === 0) continue
      const x = i * LOT + between(rng, -1, 1)
      const z = j * LOT + between(rng, -1, 1)
      const dist = Math.hypot(x, z)
      if (dist < PLAZA || dist > reach) continue
      if (rng() < 0.07) continue

      let height = between(rng, 7, 15) + Math.pow(rng(), 2.6) * 38
      height *= THREE.MathUtils.lerp(0.55, 1.25, Math.min(1, (dist - PLAZA) / 55))
      const width = between(rng, 6, 9.6)
      const depth = between(rng, 6, 9.6)

      const near = path.reduce((ceiling, p) => {
        const gap = Math.hypot(p.x - x, p.z - z)
        return gap < 11 ? Math.min(ceiling, p.y - 5) : ceiling
      }, Infinity)
      if (near < 6) continue
      height = Math.min(height, near)

      const order = Math.min(
        0.78,
        Math.max(0, (dist - PLAZA) / (reach - PLAZA)) * 0.62 + rng() * 0.18,
      )
      const tiers = height > 26 ? 3 : height > 14 ? 2 : 1
      let y = 0
      let w = width
      let d = depth
      for (let k = 0; k < tiers; k++) {
        const share = tiers === 1 ? 1 : k === 0 ? 0.5 : 0.5 / (tiers - 1)
        const h = height * share
        const ox = k === 0 ? 0 : between(rng, -0.4, 0.4)
        const oz = k === 0 ? 0 : between(rng, -0.4, 0.4)
        blocks.push({ x: x + ox, y, z: z + oz, w, h, d, order })
        if (k === tiers - 1 || rng() < 0.3) {
          // parapet and plant on the roof
          const n = 1 + Math.floor(rng() * 3)
          for (let r = 0; r < n; r++) {
            blocks.push({
              x: x + ox + between(rng, -0.3, 0.3) * w,
              y: y + h,
              z: z + oz + between(rng, -0.3, 0.3) * d,
              w: w * between(rng, 0.14, 0.4),
              h: between(rng, 0.5, 2.2),
              d: d * between(rng, 0.14, 0.4),
              order: 2,
            })
          }
        }
        if (k === tiers - 1 && rng() < 0.42) {
          // crown line around the top edge
          const t = 0.09
          const cy = y + h - 0.5
          const strip = { y: cy, h: t, order }
          strips.push(
            { ...strip, x: x + ox, z: z + oz + d / 2, w: w + t, d: t },
            { ...strip, x: x + ox, z: z + oz - d / 2, w: w + t, d: t },
            { ...strip, x: x + ox + w / 2, z: z + oz, w: t, d: d + t },
            { ...strip, x: x + ox - w / 2, z: z + oz, w: t, d: d + t },
          )
        }
        if (k === 0 && rng() < 0.3) {
          // vertical light seam facing the plaza
          const face = Math.abs(x) > Math.abs(z) ? 'x' : 'z'
          const s = { y: 0.4, h: h - 0.8, order }
          strips.push(
            face === 'x'
              ? { ...s, x: x - Math.sign(x) * (w / 2), z: z + between(rng, -0.3, 0.3) * d, w: 0.1, d: 0.1 }
              : { ...s, x: x + between(rng, -0.3, 0.3) * w, z: z - Math.sign(z) * (d / 2), w: 0.1, d: 0.1 },
          )
        }
        y += h
        w *= between(rng, 0.62, 0.84)
        d *= between(rng, 0.62, 0.84)
      }
      towers.push({ x, z, top: height, order })
      if (height > 30 && rng() < 0.55) {
        const h = between(rng, 4, 11)
        blocks.push({ x, y: height, z, w: 0.16, h, d: 0.16, order: 2 })
        strips.push({ x, y: height + h, z, w: 0.26, h: 0.26, d: 0.26, order })
      }
    }
  }
  // Every shot looks towards -z, so drawing near rows first lets the depth
  // test reject most of the city behind them.
  blocks.sort((a, b) => b.z - a.z)
  return { blocks, strips, towers }
}

function instanceBlocks(
  blocks: Block[],
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
) {
  const mesh = new THREE.InstancedMesh(geometry, material, blocks.length)
  const seed = new Float32Array(blocks.length)
  const order = new Float32Array(blocks.length)
  const matrix = new THREE.Matrix4()
  const rng = mulberry32(3)
  blocks.forEach((b, i) => {
    matrix.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y, b.z)
    mesh.setMatrixAt(i, matrix)
    seed[i] = rng()
    order[i] = b.order
  })
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1))
  geometry.setAttribute('aOrder', new THREE.InstancedBufferAttribute(order, 1))
  mesh.computeBoundingSphere()
  return mesh
}

const unitBlock = () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)

function createStripMaterial() {
  return new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uPower: uniforms.uPower, uTime: uniforms.uTime },
    vertexShader: /* glsl */ `
      attribute float aOrder;
      varying float vOrder;
      varying float vDepth;
      varying float vHeight;
      void main() {
        vOrder = aOrder;
        vHeight = position.y;
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPower;
      uniform float uTime;
      varying float vOrder;
      varying float vDepth;
      varying float vHeight;
      void main() {
        float lit = smoothstep(vOrder, vOrder + 0.12, uPower);
        float rise = 0.75 + 0.25 * sin(vHeight * 5.0 - uTime * 1.1 + vOrder * 40.0);
        float fog = exp(-vDepth * vDepth * 0.00007);
        gl_FragColor = vec4(vec3(1.0, 0.5, 0.15) * (0.02 + 3.6 * lit * rise) * fog, 1.0);
      }
    `,
  })
}

/** Instanced district: every tower volume in one draw call, light lines in another. */
export function City({
  plan,
  surfaces,
  quality,
}: {
  plan: CityPlan
  surfaces: Surfaces
  quality: Quality
}) {
  const city = useMemo(() => {
    const facade = createFacadeMaterial(
      surfaces.facade,
      quality.tier === 'high',
    )
    const strip = createStripMaterial()
    const towers = instanceBlocks(plan.blocks, unitBlock(), facade)
    towers.renderOrder = 1
    const strips = instanceBlocks(plan.strips, unitBlock(), strip)
    return {
      towers,
      strips,
      dispose() {
        towers.geometry.dispose()
        towers.dispose()
        strips.geometry.dispose()
        strips.dispose()
        facade.dispose()
        strip.dispose()
      },
    }
  }, [plan, surfaces, quality])
  useEffect(() => () => city.dispose(), [city])

  return (
    <>
      <primitive object={city.towers} />
      <primitive object={city.strips} />
    </>
  )
}
