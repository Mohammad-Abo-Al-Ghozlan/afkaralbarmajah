import * as THREE from 'three'

export type RibbonPath = {
  points: THREE.Vector3[]
  /** 0..1, order in which the path switches on */
  order: number
  seed: number
}

/**
 * Merges polylines into one camera-facing ribbon mesh, so every glowing line
 * of a kind costs a single draw call.
 */
export function buildRibbons(paths: RibbonPath[]) {
  const position: number[] = []
  const tangent: number[] = []
  const data: number[] = [] // along, side, order, seed
  const index: number[] = []
  const t = new THREE.Vector3()

  for (const { points, order, seed } of paths) {
    const base = position.length / 3
    const last = points.length - 1
    points.forEach((p, i) => {
      t.subVectors(points[Math.min(last, i + 1)], points[Math.max(0, i - 1)])
      t.normalize()
      for (const side of [-1, 1]) {
        position.push(p.x, p.y, p.z)
        tangent.push(t.x, t.y, t.z)
        data.push(i / last, side, order, seed)
      }
      if (i < last) {
        const k = base + i * 2
        index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
      }
    })
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('aTangent', new THREE.Float32BufferAttribute(tangent, 3))
  geometry.setAttribute('aData', new THREE.Float32BufferAttribute(data, 4))
  geometry.setIndex(index)
  return geometry
}

/** Vertex helper: widens a ribbon in view space, never thinner than ~1px. */
export const RIBBON_VERTEX = /* glsl */ `
  attribute vec3 aTangent;
  attribute vec4 aData;
  varying float vAlong;
  varying float vSide;
  varying float vOrder;
  varying float vSeed;
  varying float vFogDepth;

  vec4 ribbon(vec3 p, vec3 dir, float width) {
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 t = normalize((modelViewMatrix * vec4(dir, 0.0)).xyz);
    vec3 n = cross(t, normalize(-mv.xyz));
    n /= max(length(n), 0.001);
    float w = max(width, -mv.z * 0.0009);
    mv.xyz += n * aData.y * w;
    vAlong = aData.x;
    vSide = aData.y;
    vOrder = aData.z;
    vSeed = aData.w;
    vFogDepth = -mv.z;
    return projectionMatrix * mv;
  }
`

export const RIBBON_FRAGMENT = /* glsl */ `
  varying float vAlong;
  varying float vSide;
  varying float vOrder;
  varying float vSeed;
  varying float vFogDepth;
  float fogFade() { return exp(-vFogDepth * vFogDepth * 0.00006); }
`
