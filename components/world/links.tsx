'use client'

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { CityPlan } from './city'
import { uniforms, ENGINE_Y } from './director'
import { between, mulberry32 } from './random'
import {
  buildRibbons,
  RIBBON_FRAGMENT,
  RIBBON_VERTEX,
  type RibbonPath,
} from './ribbons'

const SEGMENTS = 48

function arcTo(a: THREE.Vector3, b: THREE.Vector3, lift: number) {
  const mid = a.clone().lerp(b, 0.5)
  mid.y = Math.max(a.y, b.y) + lift
  return new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(SEGMENTS)
}

/** Data links: engine to rooftops, then rooftop to rooftop. */
function planLinks(plan: CityPlan, count: number): RibbonPath[] {
  const rng = mulberry32(7)
  const roofs = plan.towers
    .filter((t) => t.top > 11)
    .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))
  if (roofs.length < 2) return []
  const engine = new THREE.Vector3(0, ENGINE_Y + 1, 0)
  const roof = (i: number) => {
    const t = roofs[i % roofs.length]
    return new THREE.Vector3(t.x, t.top + 0.3, t.z)
  }

  const paths: RibbonPath[] = []
  for (let i = 0; i < count; i++) {
    const fromEngine = i % 3 !== 2
    const near = Math.floor(rng() * roofs.length * 0.7)
    const b = roof(near)
    const a = fromEngine
      ? engine.clone()
      : roof(near + 1 + Math.floor(rng() * 12))
    paths.push({
      points: arcTo(a, b, between(rng, 5, 15)),
      order: rng(),
      seed: rng(),
    })
  }
  return paths
}

function createLinkMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: uniforms.uTime, uLinks: uniforms.uLinks },
    vertexShader: /* glsl */ `
      ${RIBBON_VERTEX}
      void main() { gl_Position = ribbon(position, aTangent, 0.045); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uLinks;
      ${RIBBON_FRAGMENT}
      void main() {
        float grow = clamp((uLinks * 1.35 - vOrder * 0.8) * 2.6, 0.0, 1.0);
        if (vAlong > grow) discard;
        float packet = fract(vAlong * 1.5 - uTime * (0.09 + vSeed * 0.1) + vSeed);
        float pulse = pow(packet, 18.0);
        // fade out near the core so the lines do not pile up on it
        float ends = smoothstep(0.1, 0.32, vAlong);
        float body = smoothstep(1.0, 0.1, abs(vSide));
        float level = (0.12 + pulse * 5.0) * ends * body * fogFade();
        vec3 col = mix(vec3(1.0, 0.5, 0.16), vec3(1.0, 0.8, 0.5), pulse);
        gl_FragColor = vec4(col * level, 1.0);
      }
    `,
  })
}

export function Links({ plan, count }: { plan: CityPlan; count: number }) {
  const mesh = useMemo(() => {
    const m = new THREE.Mesh(
      buildRibbons(planLinks(plan, count)),
      createLinkMaterial(),
    )
    m.frustumCulled = false
    return m
  }, [plan, count])

  useEffect(
    () => () => {
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
    },
    [mesh],
  )
  return <primitive object={mesh} />
}
