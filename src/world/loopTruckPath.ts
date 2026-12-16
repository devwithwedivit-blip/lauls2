import { TRUCK_SPECS } from '../truck/specs';
import { imagePixelToWorldGround } from './isoProjection';
import { VEHICLE_VISUAL_SCALE, type Waypoint2D } from './storyTimeline';

/**
 * Continuous looping S-path -> Warehouse Bay T truck route calibrated pixel-for-pixel
 * onto `Isometric_Industrial_Logistics_Complex_0759c874.png` (1941x810):
 *  - Start (S): bottom-left winding S-curve entrance [-44, 710]
 *  - Winds through both lower-left & middle-left hairpin curves
 *  - Merges onto the upper warehouse avenue (upper-right lane, clear of hero truck #1)
 *  - Turns cleanly left into the open Warehouse Dock Bay #3 apron (between docked Bays 2 & 4)
 *  - Drives nose-first straight into the open dark warehouse doorway at (730, 224)
 */

export const LOOP_TRUCK_DURATION_SEC = 18;

/** Exact doorway threshold center of open Warehouse Dock Bay #3 (T) in environment image pixels */
const BAY_T_THRESHOLD_WORLD = imagePixelToWorldGround(730, 224);

/**
 * World-space Z plane of the blue-roofed warehouse front facade at Dock Bay #3.
 * Because the warehouse facade aligns along +X (constant Z), clipping vertices with
 * `z < WAREHOUSE_DOOR_Z` makes the 3D truck cleanly drive INSIDE the dark open doorway.
 */
export const WAREHOUSE_DOOR_Z = BAY_T_THRESHOLD_WORLD.z + 0.15;

const LOOP_IMG_WAYPOINTS: [number, number][] = [
  // Off-screen S entry on bottom-left road
  [-44, 710],
  [44, 661],
  [136, 611],
  [226, 562],
  [310, 514],
  // Lower hairpin loop curving up-left
  [368, 470],
  [366, 434],
  [328, 408],
  [270, 386],
  // Upper hairpin loop curving up-right
  [232, 354],
  [246, 322],
  [300, 300],
  [374, 282],
  [438, 262],
  [474, 236],
  // Merge onto upper-right lane of warehouse avenue passing Bays 1 & 2
  [514, 228],
  [576, 262],
  [630, 284],
  // Left turn centered cleanly into open Warehouse Dock Bay #3 (T) between docked Bays 2 & 4
  [672, 256],
  [701, 240],
  [730, 224],
  // Continue straight inside the dark warehouse doorway past the clipping plane
  [810, 179],
];

export const LOOP_TRUCK_WAYPOINTS: Waypoint2D[] = LOOP_IMG_WAYPOINTS.map(([ix, iy]) =>
  imagePixelToWorldGround(ix, iy)
);

interface LoopPathSample {
  x: number;
  z: number;
  dist: number;
  yawRad: number;
  steerRad: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function angleDelta(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function evalCatmullRom(pts: Waypoint2D[], uGlobal: number): Waypoint2D {
  const n = pts.length - 1;
  const scaled = clamp(uGlobal, 0, 1) * n;
  const seg = Math.min(n - 1, Math.floor(scaled));
  const t = scaled - seg;

  const p0 = pts[Math.max(0, seg - 1)];
  const p1 = pts[seg];
  const p2 = pts[Math.min(n, seg + 1)];
  const p3 = pts[Math.min(n, seg + 2)];

  const t2 = t * t;
  const t3 = t2 * t;

  const x =
    0.5 *
    (2 * p1.x +
      (-p0.x + p2.x) * t +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  const z =
    0.5 *
    (2 * p1.z +
      (-p0.z + p2.z) * t +
      (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
      (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
  return { x, z };
}

const LOOP_TRUCK_WHEELBASE =
  (TRUCK_SPECS.axles.frontX -
    0.5 * (TRUCK_SPECS.axles.tandemFrontX + TRUCK_SPECS.axles.tandemRearX)) *
  VEHICLE_VISUAL_SCALE;

function buildLoopPathTable(waypoints: Waypoint2D[], steps = 320): {
  samples: LoopPathSample[];
  totalLength: number;
} {
  const raw: { x: number; z: number; dist: number }[] = [];
  let total = 0;
  for (let i = 0; i <= steps; i++) {
    const pt = evalCatmullRom(waypoints, i / steps);
    if (i > 0) {
      total += Math.hypot(pt.x - raw[i - 1].x, pt.z - raw[i - 1].z);
    }
    raw.push({ x: pt.x, z: pt.z, dist: total });
  }

  const samples: LoopPathSample[] = raw.map((p, i) => {
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(steps, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const yawRad = Math.atan2(-dz, dx);
    return { x: p.x, z: p.z, dist: p.dist, yawRad, steerRad: 0 };
  });

  for (let i = 0; i < samples.length; i++) {
    const i0 = Math.max(0, i - 4);
    const i1 = Math.min(samples.length - 1, i + 4);
    const ds = Math.max(0.05, samples[i1].dist - samples[i0].dist);
    const dYaw = angleDelta(samples[i0].yawRad, samples[i1].yawRad);
    const curvature = dYaw / ds;
    samples[i].steerRad = clamp(Math.atan(LOOP_TRUCK_WHEELBASE * curvature), -0.46, 0.46);
  }

  return { samples, totalLength: total };
}

export const LOOP_TRUCK_PATH = buildLoopPathTable(LOOP_TRUCK_WAYPOINTS, 340);

export interface LoopTruckFrameState {
  phase: number;
  x: number;
  z: number;
  yawRad: number;
  wheelSpinRad: number;
  steerRad: number;
  visible: boolean;
  /** 0 while outside on road/apron, ramps smoothly 0 -> 1 as truck enters Bay #3 doorway */
  doorFade: number;
}

/**
 * Evaluates the continuous looping 3D truck pose for normalized cycle phase [0, 1).
 * Drives smoothly from S -> hairpins -> warehouse avenue -> Bay T doorway -> inside warehouse,
 * pauses briefly while fully inside, then seamlessly repeats from S.
 */
export function evaluateLoopTruckAtPhase(rawPhase: number): LoopTruckFrameState {
  const phase = ((rawPhase % 1) + 1) % 1;
  // Active driving occupies 0..0.93 of each loop; 0.93..1.00 is a brief pause inside the warehouse
  const ACTIVE_END = 0.93;

  if (phase >= ACTIVE_END) {
    const last = LOOP_TRUCK_PATH.samples[LOOP_TRUCK_PATH.samples.length - 1];
    return {
      phase,
      x: last.x,
      z: last.z,
      yawRad: last.yawRad,
      wheelSpinRad:
        LOOP_TRUCK_PATH.totalLength / (TRUCK_SPECS.wheel.tireRadius * VEHICLE_VISUAL_SCALE),
      steerRad: 0,
      visible: false,
      doorFade: 1,
    };
  }

  const u = clamp(phase / ACTIVE_END, 0, 1);
  // Subtle deceleration as the truck turns into Dock Bay #3 so docking looks deliberate
  const dockSlowdown = u < 0.8 ? u * 1.03 : 0.824 + ((u - 0.8) / 0.2) * 0.176;
  const targetDist = clamp(dockSlowdown, 0, 1) * LOOP_TRUCK_PATH.totalLength;
  const { samples } = LOOP_TRUCK_PATH;

  let lo = 0;
  let hi = samples.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].dist <= targetDist) lo = mid;
    else hi = mid;
  }

  const a = samples[lo];
  const b = samples[hi];
  const span = Math.max(1e-6, b.dist - a.dist);
  const t = clamp((targetDist - a.dist) / span, 0, 1);

  const x = lerp(a.x, b.x, t);
  const z = lerp(a.z, b.z, t);
  const yawRad = a.yawRad + angleDelta(a.yawRad, b.yawRad) * t;
  const steerRad = lerp(a.steerRad, b.steerRad, t);
  const wheelSpinRad =
    targetDist / (TRUCK_SPECS.wheel.tireRadius * VEHICLE_VISUAL_SCALE);

  // Fade ground shadow smoothly as the truck crosses inside the warehouse doorway plane
  const distPastDoor = WAREHOUSE_DOOR_Z - z;
  const doorFade = clamp((distPastDoor + 2.5) / 7.0, 0, 1);

  return {
    phase,
    x,
    z,
    yawRad,
    wheelSpinRad,
    steerRad,
    visible: true,
    doorFade,
  };
}
