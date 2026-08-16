import * as THREE from "three";

/** Radius to protofilament centers. Outer walking surface is slightly larger. */
export const TUBE_RADIUS = 0.4;
export const DIMER_RADIUS = 0.108;
/** Axial spacing of tubulin dimers — packed so the tube reads as a kernel surface. */
export const AXIAL_STEP = 0.162;
/** World-space lift from the tube axis to the walking surface (top protofilaments). */
export const SURFACE_LIFT = TUBE_RADIUS + DIMER_RADIUS * 0.28;

const _up = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();
const _nrm = new THREE.Vector3();
const _tanA = new THREE.Vector3();
const _tanB = new THREE.Vector3();

/** Sample a path from nucleus-adjacent cytoplasm to a distal organelle.
 * Junction around t=0.42: A (left, +yaw / +bias) takes the −X fork; D takes +X.
 */
export function sampleTrack(t: number, bias: number, target = new THREE.Vector3()): THREE.Vector3 {
  const u = THREE.MathUtils.clamp(t, 0, 1);
  const z = THREE.MathUtils.lerp(10, -38, u);
  const fork = smoothPulse(u, 0.34, 0.62);
  // +bias (A / left) must go −X so the nose yaws left under a chase/FP camera.
  const x =
    Math.sin(u * Math.PI * 1.15) * 0.35 -
    bias * (0.45 + fork * 3.8) -
    bias * Math.sin(u * Math.PI) * 0.55;
  const y = 0.55 + Math.sin(u * Math.PI * 2.2) * 0.08;
  return target.set(x, y, z);
}

export function sampleTrackTangent(t: number, bias: number, target = new THREE.Vector3()): THREE.Vector3 {
  sampleTrack(t - 0.008, bias, _tanA);
  sampleTrack(t + 0.008, bias, _tanB);
  return target.copy(_tanB).sub(_tanA).normalize();
}

/** Local "up" of the tube (perpendicular to tangent, closest to world +Y). */
export function sampleTrackUp(t: number, bias: number, target = new THREE.Vector3()): THREE.Vector3 {
  sampleTrackTangent(t, bias, _tanA);
  _right.crossVectors(_tanA, _up);
  if (_right.lengthSq() < 1e-8) _right.set(1, 0, 0);
  else _right.normalize();
  return target.crossVectors(_right, _tanA).normalize();
}

/** Walking surface: on top of the protofilaments, never inside the lumen. */
export function sampleTrackSurface(t: number, bias: number, target = new THREE.Vector3()): THREE.Vector3 {
  sampleTrack(t, bias, target);
  sampleTrackUp(t, bias, _nrm);
  return target.addScaledVector(_nrm, SURFACE_LIFT);
}

function smoothPulse(t: number, a: number, b: number) {
  if (t <= a || t >= b) return 0;
  const x = (t - a) / (b - a);
  return Math.sin(x * Math.PI);
}

export function trackPoints(bias: number, t0 = 0, t1 = 1, n = 72): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    pts.push(sampleTrack(t, bias));
  }
  return pts;
}

/** Path z-span (sampleTrack 10 → −38). One visual kinesin stride in t. */
export const PATH_SPAN = 48;
/** Local head-to-head spacing = one 8 nm–scaled step along the tube. */
export const KINESIN_STRIDE = 0.56;
export const STEP_ALONG = KINESIN_STRIDE / PATH_SPAN;

export const ATP_SPAWNS: { id: string; t: number; side: number }[] = [
  { id: "a1", t: 0.08, side: 1.1 },
  { id: "a2", t: 0.18, side: -1.15 },
  { id: "a3", t: 0.28, side: 1.2 },
  { id: "a4", t: 0.4, side: -1.35 },
  { id: "a5", t: 0.52, side: 1.4 },
  { id: "a6", t: 0.64, side: -1.15 },
  { id: "a7", t: 0.76, side: 1.2 },
  { id: "a8", t: 0.88, side: -1.1 },
];
