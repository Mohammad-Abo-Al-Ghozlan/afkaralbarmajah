'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  mergeGeometries,
  toCreasedNormals,
} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { live, uniforms, ENGINE_Y } from './director'
import { createHullMaterial, createPlateMaterial } from './materials'
import type { Quality } from './quality'
import { between, mulberry32, type Rng } from './random'
import {
  buildRibbons,
  RIBBON_FRAGMENT,
  RIBBON_VERTEX,
  type RibbonPath,
} from './ribbons'
import type { Surfaces } from './textures'

const TAU = Math.PI * 2
const TILE = 0.3

/* ------------------------------------------------------------ parts -- */

/** One instanced part: rest transform plus where it drifts when exploded. */
type Part = {
  pos: THREE.Vector3
  quat: THREE.Quaternion
  scale: THREE.Vector3
  color: THREE.Color
  drift: THREE.Vector3
  spin: THREE.Vector3
}

const GUNMETAL = ['#8b9098', '#7a7f88', '#9a9ea5', '#6b7078']
const GOLD = '#ffb45c'

function partColor(rng: Rng, goldChance: number) {
  if (rng() < goldChance) return new THREE.Color(GOLD).multiplyScalar(1.7)
  const c = new THREE.Color(GUNMETAL[Math.floor(rng() * GUNMETAL.length)])
  return c.multiplyScalar(between(rng, 0.55, 1.15))
}

function makePart(
  rng: Rng,
  pos: THREE.Vector3,
  quat: THREE.Quaternion,
  scale: THREE.Vector3,
  goldChance: number,
  outward: THREE.Vector3,
): Part {
  return {
    pos,
    quat,
    scale,
    color: partColor(rng, goldChance),
    drift: outward
      .clone()
      .multiplyScalar(between(rng, 0.6, 4.6) * (0.35 + rng()))
      .add(
        new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(
          3.2,
        ),
      ),
    spin: new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(
      3.4,
    ),
  }
}

/* ------------------------------------------------------------ rings -- */

type RingSpec = {
  radius: number
  /** size along the ring axis */
  width: number
  /** radial thickness */
  depth: number
  seed: number
  tilt: [number, number, number]
  axis: 'x' | 'y' | 'z'
  speed: number
}

const RINGS: RingSpec[] = [
  { radius: 10.6, width: 1.5, depth: 0.7, seed: 11, tilt: [Math.PI / 2 - 0.16, 0, 0.1], axis: 'x', speed: 0.05 },
  { radius: 9.1, width: 1.35, depth: 0.8, seed: 23, tilt: [0.1, 0, 0.07], axis: 'z', speed: -0.07 },
  { radius: 7.0, width: 1.05, depth: 0.55, seed: 37, tilt: [0.3, 0, Math.PI / 2 - 0.55], axis: 'z', speed: 0.11 },
  { radius: 5.5, width: 0.8, depth: 0.45, seed: 41, tilt: [1.05, 0, -0.5], axis: 'x', speed: -0.16 },
]

/** Closed band with a chamfered rectangular section, UVs in metric space. */
function bandGeometry(
  radius: number,
  width: number,
  depth: number,
  segments: number,
) {
  const r0 = radius - depth / 2
  const r1 = radius + depth / 2
  const h = width / 2
  const c = Math.min(width, depth) * 0.16
  const profile = [
    [r1 - c, -h], [r1, -h + c], [r1, h - c], [r1 - c, h],
    [r0 + c, h], [r0, h - c], [r0, -h + c], [r0 + c, -h], [r1 - c, -h],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  return metricLathe(profile, segments, radius)
}

function metricLathe(profile: THREE.Vector2[], segments: number, radius: number) {
  const geometry = new THREE.LatheGeometry(profile, segments)
  const lengths = [0]
  for (let i = 1; i < profile.length; i++) {
    lengths.push(lengths[i - 1] + profile[i].distanceTo(profile[i - 1]))
  }
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute
  // whole repeats around the circumference keep the seam invisible
  const around = Math.max(1, Math.round(TAU * radius * TILE))
  for (let i = 0; i < uv.count; i++) {
    const j = i % profile.length
    uv.setXY(i, uv.getX(i) * around, lengths[j] * TILE)
  }
  const creased = toCreasedNormals(geometry, 0.5)
  geometry.dispose()
  return creased
}

/** Right-handed frame: local X along the ring, Y outward, Z along the axis. */
function ringFrame(theta: number) {
  const radial = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta))
  const axial = new THREE.Vector3(0, 1, 0)
  const along = new THREE.Vector3().crossVectors(radial, axial)
  const quat = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(along, radial, axial),
  )
  return { radial, axial, quat }
}

function ringParts(spec: RingSpec, density: number): Part[] {
  const rng = mulberry32(spec.seed)
  const parts: Part[] = []
  const { radius, width, depth } = spec

  // two lanes of outer armour either side of the central light channel
  for (const lane of [-1, 1]) {
    let theta = rng() * 0.2
    while (theta < TAU - 0.02) {
      const arc = between(rng, 0.05, 0.2) * (9 / radius) * (1.3 / (0.55 + density))
      const t = theta + arc / 2
      const { radial, axial, quat } = ringFrame(t)
      if (rng() < 0.86) {
        const w = width * between(rng, 0.24, 0.42)
        const thick = between(rng, 0.1, 0.34)
        const lateral = lane * (width * 0.5 - w * 0.5 + between(rng, -0.02, 0.12))
        const pos = radial
          .clone()
          .multiplyScalar(radius + depth / 2 + thick * 0.28)
          .addScaledVector(axial, lateral)
        const scale = new THREE.Vector3(arc * radius * 0.94, thick, w)
        parts.push(makePart(rng, pos, quat, scale, 0.05, radial))
        // greebles riding on the plate
        if (rng() < 0.5 * density) {
          const g = new THREE.Vector3(
            scale.x * between(rng, 0.15, 0.5),
            between(rng, 0.06, 0.14),
            w * between(rng, 0.25, 0.6),
          )
          const gp = pos.clone().addScaledVector(radial, thick * 0.5 + g.y * 0.3)
          parts.push(makePart(rng, gp, quat, g, 0.22, radial))
        }
      }
      theta += arc
    }
  }

  // side plates on both flat faces, and ribs on the inside of the band
  const sides = Math.round(radius * 9 * density)
  for (const face of [-1, 1]) {
    for (let i = 0; i < sides; i++) {
      if (rng() < 0.22) continue
      const t = ((i + rng() * 0.4) / sides) * TAU
      const { radial, axial, quat } = ringFrame(t)
      const thick = between(rng, 0.05, 0.17)
      const span = depth * between(rng, 0.3, 0.62)
      const lane = rng() < 0.5 ? -1 : 1
      const pos = radial
        .clone()
        .multiplyScalar(radius + lane * (depth * 0.5 - span * 0.5))
        .addScaledVector(axial, face * (width / 2 + thick * 0.25))
      const scale = new THREE.Vector3((TAU * radius) / sides * 0.9, span, thick)
      parts.push(
        makePart(rng, pos, quat, scale, 0.08, axial.clone().multiplyScalar(face)),
      )
    }
  }
  const ribs = Math.round(radius * 5 * density)
  for (let i = 0; i < ribs; i++) {
    const { radial, quat } = ringFrame((i / ribs) * TAU)
    const pos = radial.clone().multiplyScalar(radius - depth / 2 - 0.04)
    const scale = new THREE.Vector3(0.14, 0.16, width * 0.7)
    parts.push(
      makePart(rng, pos, quat, scale, 0.3, radial.clone().multiplyScalar(-0.4)),
    )
  }

  // gearbox clusters where the gimbal axes meet the ring
  for (const t of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const count = Math.round(14 * density)
    for (let i = 0; i < count; i++) {
      const { radial, axial, quat } = ringFrame(t + between(rng, -0.09, 0.09))
      const s = new THREE.Vector3(
        between(rng, 0.4, 1.5),
        between(rng, 0.25, 0.8),
        between(rng, 0.3, width * 0.9),
      )
      const pos = radial
        .clone()
        .multiplyScalar(radius + depth / 2 + between(rng, -0.05, 0.3))
        .addScaledVector(axial, between(rng, -0.5, 0.5) * width)
      parts.push(makePart(rng, pos, quat, s, 0.12, radial))
    }
  }
  return parts
}

/** Gold light channels: run along the ring and jog sideways like PCB traces. */
function traceGeometry(spec: RingSpec) {
  const rng = mulberry32(spec.seed * 7 + 1)
  const { radius, width, depth } = spec
  const steps = 260
  const position: number[] = []
  const data: number[] = []
  const index: number[] = []

  const lanes = [
    { face: 'outer', center: 0, range: width * 0.1, half: 0.036 },
    { face: 'outer', center: width * 0.05, range: width * 0.12, half: 0.016 },
    { face: 'top', center: 0, range: depth * 0.16, half: 0.03 },
    { face: 'bottom', center: 0, range: depth * 0.16, half: 0.03 },
  ] as const

  for (const lane of lanes) {
    const seed = rng()
    let current = lane.center
    let goal = current
    let gap = 0
    let previous = -1
    for (let i = 0; i <= steps; i++) {
      if (rng() < 0.05) {
        goal = lane.center + between(rng, -1, 1) * lane.range
      }
      if (i > steps - 8) goal = lane.center
      const step = lane.range * 0.55
      current += THREE.MathUtils.clamp(goal - current, -step, step)
      if (gap > 0) gap--
      else if (rng() < 0.012) gap = 3

      const { radial, axial } = ringFrame((i / steps) * TAU)
      const at = (offset: number) => {
        const p = radial.clone()
        if (lane.face === 'outer') {
          return p
            .multiplyScalar(radius + depth / 2 + 0.03)
            .addScaledVector(axial, current + offset)
        }
        const sign = lane.face === 'top' ? 1 : -1
        return p
          .multiplyScalar(radius + current + offset)
          .addScaledVector(axial, sign * (width / 2 + 0.03))
      }
      const a = at(-lane.half)
      const b = at(lane.half)
      const base = position.length / 3
      position.push(a.x, a.y, a.z, b.x, b.y, b.z)
      data.push(i / steps, seed, i / steps, seed)
      if (previous >= 0 && gap === 0) {
        index.push(
          previous, previous + 1, base,
          base, previous + 1, base + 1,
        )
      }
      previous = base
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('aTrace', new THREE.Float32BufferAttribute(data, 2))
  geometry.setIndex(index)
  return geometry
}

function createTraceMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: uniforms.uTime,
      uCore: uniforms.uCore,
      uExplode: uniforms.uExplode,
    },
    vertexShader: /* glsl */ `
      attribute vec2 aTrace;
      varying vec2 vTrace;
      void main() {
        vTrace = aTrace;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uCore;
      uniform float uExplode;
      varying vec2 vTrace;
      void main() {
        float flow = fract(vTrace.x * 3.0 - uTime * 0.07 + vTrace.y * 7.0);
        float pulse = pow(flow, 14.0);
        // starved of power while the machine is apart: stutters, never strobes
        float n = sin(uTime * 2.1 + vTrace.y * 40.0) * sin(uTime * 1.3 + vTrace.x * 9.0);
        float feed = mix(1.0, 0.16 + 0.12 * n, uExplode);
        float level = (1.5 + 2.6 * uCore + pulse * 8.0) * feed;
        vec3 gold = mix(vec3(1.0, 0.4, 0.075), vec3(1.0, 0.62, 0.26), pulse);
        gl_FragColor = vec4(gold * level, 1.0);
      }
    `,
  })
}

/* ---------------------------------------------------------- turbine -- */

const up = new THREE.Vector3(0, 1, 0)
const xAxis = new THREE.Vector3(1, 0, 0)
const yToX = new THREE.Quaternion().setFromUnitVectors(up, xAxis)

function latheX(points: [number, number][], segments = 72) {
  // points are [x, radius]; the lathe spins around Y, then lies down on X
  const profile = points.map(([x, r]) => new THREE.Vector2(r, x))
  const radius = Math.max(...points.map((p) => p[1]))
  return metricLathe(profile, segments, radius).applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(up, xAxis),
  )
}

/** Half of the turbine; the other half is the same geometry mirrored. */
function buildHousing() {
  const hull = mergeGeometries([
    latheX([
      [0.95, 1.5], [0.95, 2.75], [1.1, 2.92], [1.6, 2.98], [1.7, 2.8],
      [1.95, 2.8], [2.05, 2.92], [2.5, 2.8], [3.2, 2.0], [3.3, 1.75],
      [3.3, 1.0], [0.95, 1.0],
    ]),
    latheX([
      [3.3, 1.18], [3.75, 1.18], [3.85, 1.05], [4.5, 1.05], [4.6, 1.3],
      [5.0, 1.3], [5.1, 1.1], [5.1, 0.0],
    ]),
  ])
  const gold = mergeGeometries([
    latheX([[1.66, 2.86], [1.68, 2.96], [1.96, 2.96], [1.98, 2.86]]),
    latheX([[0.78, 1.35], [0.8, 1.72], [0.96, 1.78], [0.96, 1.35]]),
    latheX([[3.38, 1.2], [3.4, 1.5], [3.62, 1.5], [3.64, 1.2]]),
    latheX([[4.62, 1.32], [4.64, 1.42], [4.9, 1.42], [4.92, 1.32]]),
  ])
  return { hull, gold }
}

/** Radial fins, teeth and cooling blades around the turbine axis. */
function housingFins(density: number) {
  const rng = mulberry32(5)
  const parts: Part[] = []
  const rows = [
    { x: 0.9, r: 2.2, count: 54, size: [0.16, 0.95, 0.07], gold: 0.0 },
    { x: 2.86, r: 2.42, count: 36, size: [0.7, 0.24, 0.12], gold: 0.12 },
    { x: 3.52, r: 1.56, count: 28, size: [0.2, 0.2, 0.14], gold: 1 },
    { x: 4.2, r: 1.14, count: 20, size: [0.46, 0.18, 0.16], gold: 0.25 },
  ]
  for (const row of rows) {
    const count = Math.max(10, Math.round(row.count * (0.5 + density * 0.5)))
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU
      const dir = new THREE.Vector3(0, Math.cos(a), Math.sin(a))
      const quat = new THREE.Quaternion().setFromAxisAngle(xAxis, a)
      const pos = dir.clone().multiplyScalar(row.r).setX(row.x)
      const [sx, sy, sz] = row.size
      parts.push(
        makePart(rng, pos, quat, new THREE.Vector3(sx, sy, sz), row.gold, dir),
      )
    }
  }
  return parts
}

/** Jagged electrical arcs bridging the two halves around the core. */
function arcPaths(count: number): RibbonPath[] {
  const rng = mulberry32(77)
  return Array.from({ length: count }, () => {
    const a0 = rng() * TAU
    const a1 = a0 + between(rng, -0.9, 0.9)
    const r0 = between(rng, 1.3, 2.5)
    const r1 = between(rng, 1.3, 2.5)
    const bulge = between(rng, 0.1, 0.7)
    const points: THREE.Vector3[] = []
    const segments = 18
    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      const a = a0 + (a1 - a0) * t
      const r = r0 + (r1 - r0) * t + Math.sin(t * Math.PI) * bulge
      points.push(
        new THREE.Vector3((t - 0.5) * 3.6, Math.cos(a) * r, Math.sin(a) * r),
      )
    }
    return { points, order: rng(), seed: rng() }
  })
}

function createArcMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: uniforms.uTime, uArcs: uniforms.uArcs },
    vertexShader: /* glsl */ `
      uniform float uTime;
      ${RIBBON_VERTEX}
      float h(float n) { return fract(sin(n * 78.233) * 43758.5453) - 0.5; }
      void main() {
        float tick = floor(uTime * 7.0 + aData.w * 10.0);
        float k = aData.x * 18.0 + aData.w * 91.0 + tick * 3.7;
        float hold = sin(aData.x * 3.14159);
        vec3 p = position + vec3(h(k), h(k + 5.1), h(k + 9.7)) * 0.55 * hold;
        gl_Position = ribbon(p, aTangent, 0.016);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uArcs;
      ${RIBBON_FRAGMENT}
      void main() {
        float gate = step(vOrder, uArcs * 1.02) * smoothstep(0.0, 0.05, uArcs);
        float life = 0.55 + 0.45 * sin(uTime * (1.5 + vSeed * 2.0) + vSeed * 40.0);
        float a = gate * life * smoothstep(1.0, 0.2, abs(vSide));
        gl_FragColor = vec4(vec3(0.22, 0.82, 1.0) * 5.0 * a, a);
      }
    `,
  })
}

function createPlasmaMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uCore: uniforms.uCore },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      varying vec3 vNormalV;
      varying vec3 vView;
      void main() {
        vPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uCore;
      varying vec3 vPos;
      varying vec3 vNormalV;
      varying vec3 vView;
      float n3(vec3 p) {
        return sin(p.x + sin(p.y * 1.7 + p.z)) * sin(p.y * 1.3 + sin(p.z * 1.9))
          * sin(p.z * 1.1 + sin(p.x * 2.3));
      }
      void main() {
        vec3 q = vPos * 3.2 + vec3(uTime * 0.6, uTime * 0.9, -uTime * 0.4);
        float n = n3(q) * 0.6 + n3(q * 2.3 + 4.0) * 0.4;
        float facing = max(dot(vNormalV, vView), 0.0);
        float hot = smoothstep(-0.25, 0.7, n) * 0.6 + pow(facing, 2.0) * 0.6;
        vec3 col = mix(vec3(0.9, 0.24, 0.04), vec3(1.0, 0.72, 0.36), hot);
        gl_FragColor = vec4(col * (0.12 + hot * 4.2 * uCore), 1.0);
      }
    `,
  })
}

/* ---------------------------------------------------- orbit streaks -- */

function streakPaths(count: number): RibbonPath[] {
  const rng = mulberry32(303)
  return Array.from({ length: count }, () => {
    const radius = between(rng, 11.2, 14.5)
    const quat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler((rng() - 0.5) * 1.5, rng() * TAU, (rng() - 0.5) * 1.5),
    )
    const points: THREE.Vector3[] = []
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * TAU
      points.push(
        new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius)
          .applyQuaternion(quat),
      )
    }
    return { points, order: rng(), seed: rng() }
  })
}

function createStreakMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: uniforms.uTime, uExplode: uniforms.uExplode },
    vertexShader: /* glsl */ `
      ${RIBBON_VERTEX}
      void main() { gl_Position = ribbon(position, aTangent, 0.022); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uExplode;
      ${RIBBON_FRAGMENT}
      void main() {
        float speed = 0.035 + vSeed * 0.05;
        float t = fract(vAlong - uTime * speed + vOrder);
        float a = pow(t, 22.0) * smoothstep(1.0, 0.996, t);
        a *= smoothstep(1.0, 0.0, abs(vSide)) * (1.0 - uExplode * 0.6);
        gl_FragColor = vec4(vec3(0.85, 0.93, 1.0) * 4.0 * a, a);
      }
    `,
  })
}

/* -------------------------------------------------------- component -- */

function createPartsMesh(
  parts: Part[],
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
) {
  // per-mesh clone: instanced attributes live on the geometry
  const mesh = new THREE.InstancedMesh(geometry.clone(), material, parts.length)
  const seeds = new Float32Array(parts.length)
  parts.forEach((p, i) => {
    mesh.setColorAt(i, p.color)
    seeds[i] = (i * 0.61803) % 1
  })
  mesh.geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1))
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  return mesh
}

const matrix = new THREE.Matrix4()
const pos = new THREE.Vector3()
const quat = new THREE.Quaternion()
const spin = new THREE.Quaternion()
const euler = new THREE.Euler()

function layoutParts(mesh: THREE.InstancedMesh, parts: Part[], k: number) {
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]
    pos.copy(p.pos).addScaledVector(p.drift, k)
    euler.set(p.spin.x * k, p.spin.y * k, p.spin.z * k)
    quat.copy(p.quat).multiply(spin.setFromEuler(euler))
    mesh.setMatrixAt(i, matrix.compose(pos, quat, p.scale))
  }
  mesh.instanceMatrix.needsUpdate = true
}

function buildEngine(surfaces: Surfaces, quality: Quality) {
  const density = quality.plateDensity
  const segments = quality.tier === 'low' ? 96 : 192
  const box = new RoundedBoxGeometry(1, 1, 1, 1, 0.045)

  const plate = createPlateMaterial(surfaces.hull, TILE)
  const hull = createHullMaterial(surfaces.hull, { color: '#7c8088' })
  const gold = createHullMaterial(surfaces.hull, {
    color: new THREE.Color(GOLD).multiplyScalar(1.9),
    roughness: 0.75,
  })
  const trace = createTraceMaterial()
  const arc = createArcMaterial()
  const plasma = createPlasmaMaterial()
  const streak = createStreakMaterial()

  const solid = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }

  const exploding: { mesh: THREE.InstancedMesh; parts: Part[] }[] = []
  const addParts = (parent: THREE.Object3D, parts: Part[]) => {
    const mesh = createPartsMesh(parts, box, plate)
    parent.add(mesh)
    exploding.push({ mesh, parts })
  }

  const root = new THREE.Group()
  root.position.y = ENGINE_Y

  const rings = RINGS.map((spec) => {
    const tilt = new THREE.Group()
    tilt.rotation.set(...spec.tilt)
    const spinner = new THREE.Group()
    spinner.add(
      solid(bandGeometry(spec.radius, spec.width, spec.depth, segments), hull),
    )
    spinner.add(new THREE.Mesh(traceGeometry(spec), trace))
    addParts(spinner, ringParts(spec, density))
    tilt.add(spinner)
    root.add(tilt)
    return { spec, tilt, spinner }
  })

  const turbine = new THREE.Group()
  const { hull: housing, gold: collars } = buildHousing()
  const halves = [1, -1].map((side) => {
    const half = new THREE.Group()
    if (side < 0) half.rotation.y = Math.PI
    half.add(solid(housing, hull), solid(collars, gold))
    addParts(half, housingFins(density))
    turbine.add(half)
    return { half, side }
  })

  // vertical bearing on top of the turbine, as on the horizontal shaft
  const bearing = new THREE.Group()
  bearing.quaternion.setFromUnitVectors(xAxis, up)
  bearing.position.y = -0.55
  bearing.scale.setScalar(0.92)
  bearing.add(
    solid(latheX([[3.2, 1.1], [3.25, 1.35], [4.1, 1.35], [4.2, 1.2], [4.2, 0.7], [3.9, 0.6]]), hull),
    solid(latheX([[3.5, 1.36], [3.52, 1.5], [3.8, 1.5], [3.82, 1.36]]), gold),
  )
  turbine.add(bearing)

  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 5), plasma)
  const arcs = new THREE.Mesh(buildRibbons(arcPaths(16)), arc)
  arcs.frustumCulled = false
  turbine.add(core, arcs)
  root.add(turbine)

  const streaks = new THREE.Mesh(buildRibbons(streakPaths(9)), streak)
  streaks.frustumCulled = false
  root.add(streaks)

  box.dispose()
  let laidOut = -1

  return {
    root,
    update() {
      const { shot } = live
      const t = uniforms.uTime.value
      if (Math.abs(shot.explode - laidOut) > 1e-4) {
        exploding.forEach(({ mesh, parts }) =>
          layoutParts(mesh, parts, shot.explode),
        )
        laidOut = shot.explode
      }
      rings.forEach(({ spec, tilt, spinner }, i) => {
        spinner.rotation.y = t * spec.speed + i
        tilt.rotation[spec.axis] =
          spec.tilt['xyz'.indexOf(spec.axis)] + Math.sin(t * 0.09 + i * 1.7) * 0.22
      })
      turbine.rotation.y = -0.5 + Math.sin(t * 0.07) * 0.2
      halves.forEach(({ half, side }) => {
        half.position.x = side * (shot.open * 0.95 + shot.explode * 1.2)
        half.rotation.x = side * t * 0.12
      })
      const pulse = 1 + Math.sin(t * 1.4) * 0.03
      core.scale.setScalar(pulse * (0.85 + shot.core * 0.15))
      core.rotation.y = t * 0.2
    },
    dispose() {
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose()
        if (o instanceof THREE.InstancedMesh) o.dispose()
      })
      ;[plate, hull, gold, trace, arc, plasma, streak].forEach((m) => m.dispose())
    },
  }
}

/**
 * The Afkar Engine: a gyroscope of instanced armour around a turbine. It comes
 * apart in the chaos scene and locks back together during modernization.
 */
export function Engine({
  surfaces,
  quality,
}: {
  surfaces: Surfaces
  quality: Quality
}) {
  const engine = useMemo(
    () => buildEngine(surfaces, quality),
    [surfaces, quality],
  )
  const light = useRef<THREE.PointLight>(null)
  useEffect(() => () => engine.dispose(), [engine])

  useFrame(() => {
    engine.update()
    if (light.current) light.current.intensity = 30 + live.shot.core * 420
  })

  return (
    <>
      <primitive object={engine.root} />
      <pointLight
        ref={light}
        position={[0, ENGINE_Y, 0]}
        color="#ff9a42"
        distance={90}
        decay={1.9}
      />
    </>
  )
}
