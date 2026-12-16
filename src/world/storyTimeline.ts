import { CRANE_DIMS, computeHookKinematics, degToRad } from '../crane/craneSpecs';
import { TRUCK_SPECS } from '../truck/specs';
import {
  ENV_IMAGE_CONFIG,
  STAGE4_ENV_CONFIG,
  clampCameraToEnvironment,
  clampCameraToStage4Environment,
  computeContainZoom,
  computeStage4ContainZoom,
  imagePixelToWorldGround,
  stage4ImagePixelToWorldGround,
  type IsoCameraState,
} from './isoProjection';
import {
  evaluateStage4AtLocalProgress,
  type Stage4FrameState,
} from './stage4Layout';

/**
 * Exact object placement calibrated pixel-for-pixel onto Location 1's LAULS industrial
 * yard image (`Isometric_Industrial_Logistics_Complex_0759c874.png`, 1941x810):
 *  - Tower Crane 1: centered on empty yellow-bordered square pad at (786, 535) => world (0, 0, 0)
 *  - Hero Steel Coil: staged on open concrete apron beside crane pad at (848, 574)
 *  - SANY LAULS Truck: enters along warehouse road, crosses crosswalk (799, 496),
 *    parks in loading bay (914, 560), receives coil, departs south toward (1130, 838),
 *    and seamlessly transitions into Stage 4's 3D Steel Coil Storage & Unloading Yard (Location 2).
 */

export const VEHICLE_VISUAL_SCALE = 1.18;

const TRUCK_PARK_WORLD = imagePixelToWorldGround(914, 560);
const COIL_PICKUP_WORLD = imagePixelToWorldGround(848, 574);

export const YARD_LAYOUT = {
  /** Tower crane 1 foundation center at world origin (0, 0, 0) = image (786, 535) */
  craneBaseX: 0.0,
  craneBaseZ: 0.0,

  /** Parked SANY LAULS truck position cleanly in the right-hand lane of Location 1 loading bay */
  truckParkX: TRUCK_PARK_WORLD.x,
  truckParkZ: TRUCK_PARK_WORLD.z,

  /** Staged hero steel coil on the open concrete apron beside the crane pad */
  coilPickupX: COIL_PICKUP_WORLD.x,
  coilPickupZ: COIL_PICKUP_WORLD.z,
  coilPickupCenterY: (TRUCK_SPECS.coil.outerRadius + 0.04) * VEHICLE_VISUAL_SCALE,
} as const;

const BAY_START_WORLD = imagePixelToWorldGround(799, 496);
const BAY_END_WORLD = imagePixelToWorldGround(1029, 625);
export const TRUCK_PARK_YAW_RAD = Math.atan2(
  -(BAY_END_WORLD.z - BAY_START_WORLD.z),
  BAY_END_WORLD.x - BAY_START_WORLD.x
);

export const TRUCK_COIL_SEAT_WORLD_X =
  YARD_LAYOUT.truckParkX +
  TRUCK_SPECS.coil.centerX * VEHICLE_VISUAL_SCALE * Math.cos(TRUCK_PARK_YAW_RAD);
export const TRUCK_COIL_SEAT_WORLD_Z =
  YARD_LAYOUT.truckParkZ -
  TRUCK_SPECS.coil.centerX * VEHICLE_VISUAL_SCALE * Math.sin(TRUCK_PARK_YAW_RAD);

const HOOK_BLOCK_TO_SADDLE = 1.97;
const SLING_HOOK_TO_COIL_CENTER = 1.65 * VEHICLE_VISUAL_SCALE;
const COIL_TRAVEL_CLEARANCE_Y = 6.4;

/** Normalized scroll progress where Stage 4 (Outbound Departure -> Location 2) begins */
export const STAGE4_START_PROGRESS = 0.56;

export function solveCraneReach(worldX: number, worldZ: number): {
  slewDeg: number;
  trolleyRatio: number;
  radius: number;
} {
  const dx = worldX - YARD_LAYOUT.craneBaseX;
  const dz = worldZ - YARD_LAYOUT.craneBaseZ;
  const radius = Math.hypot(dx, dz);
  const slewRad = Math.atan2(-dz, dx);
  const slewDeg = (slewRad * 180) / Math.PI;
  const pitchRad = degToRad(CRANE_DIMS.mainJib.pitchDeg);
  const trolleyRatio =
    (radius - CRANE_DIMS.mainJib.rootX - 0.06 * Math.sin(pitchRad)) /
    (CRANE_DIMS.mainJib.length * Math.cos(pitchRad));
  return {
    slewDeg,
    trolleyRatio: clamp(
      trolleyRatio,
      CRANE_DIMS.hoist.minTrolleyRatio,
      CRANE_DIMS.hoist.maxTrolleyRatio
    ),
    radius,
  };
}

export const CRANE_PICKUP_POSE = solveCraneReach(
  YARD_LAYOUT.coilPickupX,
  YARD_LAYOUT.coilPickupZ
);

export const CRANE_TRUCK_POSE = solveCraneReach(
  TRUCK_COIL_SEAT_WORLD_X,
  TRUCK_COIL_SEAT_WORLD_Z
);

export const CRANE_STANDBY_POSE = {
  slewDeg: -26.0,
  trolleyRatio: 0.34,
  hookDrop: 4.2,
} as const;

export type StoryPhaseId =
  | 'warehouseIntro'
  | 'logisticsOverview'
  | 'loadingTransport'
  | 'outboundDeparture';

export interface StoryChapter {
  id: StoryPhaseId;
  index: number;
  label: string;
  title: string;
  subtitle: string;
  range: [number, number];
  jumpProgress: number;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'warehouseIntro',
    index: 1,
    label: 'Stage 1 · Warehouse Intro',
    title: 'Logistics Hub & Loading Docks',
    subtitle:
      'Opening above the main distribution warehouse and active dock bays, the camera pulls back along the avenue as the SANY LAULS flatbed enters the complex.',
    range: [0.0, 0.16],
    jumpProgress: 0.01,
  },
  {
    id: 'logisticsOverview',
    index: 2,
    label: 'Stage 2 · Logistics Overview',
    title: 'Connected Rail, Road & Coil Yard',
    subtitle:
      'Sweeping smoothly across the entire industrial terminal reveals freight trains on the rail yard, winding access roads, steel coil storage, and the central tower crane.',
    range: [0.16, 0.36],
    jumpProgress: 0.22,
  },
  {
    id: 'loadingTransport',
    index: 3,
    label: 'Stage 3 · Loading & Transport',
    title: 'Precision Crane Loading & Dispatch',
    subtitle:
      'The tower crane lifts the steel coil cleanly onto the SANY LAULS V-cradles, locks the tie-down chains, and dispatches the secured load down the outbound road.',
    range: [0.36, STAGE4_START_PROGRESS],
    jumpProgress: 0.44,
  },
  {
    id: 'outboundDeparture',
    index: 4,
    label: 'Stage 4 · Outbound Departure',
    title: 'Steel Coil Yard Unloading & Parking',
    subtitle:
      'Gliding across the connecting highway to the 3D steel coil storage yard, the crane unloads the coil into the storage row before the truck parks outdoors.',
    range: [STAGE4_START_PROGRESS, 1.0],
    jumpProgress: 0.84,
  },
];

export interface Waypoint2D {
  x: number;
  z: number;
}

const APPROACH_IMG_WAYPOINTS: [number, number][] = [
  [350, 154],
  [458, 215],
  [568, 277],
  [646, 326],
  [688, 384],
  [722, 446],
  [799, 496],
  [856, 528],
  [914, 560],
];

const DEPARTURE_IMG_WAYPOINTS: [number, number][] = [
  [914, 560],
  [976, 595],
  [1032, 628],
  [1078, 662],
  [1108, 706],
  [1124, 756],
  [1130, 838],
];

export const APPROACH_WAYPOINTS: Waypoint2D[] = APPROACH_IMG_WAYPOINTS.map(([ix, iy]) =>
  imagePixelToWorldGround(ix, iy)
);

export const DEPARTURE_WAYPOINTS: Waypoint2D[] = DEPARTURE_IMG_WAYPOINTS.map(([ix, iy]) =>
  imagePixelToWorldGround(ix, iy)
);

interface PathSample {
  x: number;
  z: number;
  dist: number;
  yawRad: number;
  steerRad: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smootherstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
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

const TRUCK_WHEELBASE =
  (TRUCK_SPECS.axles.frontX -
    0.5 * (TRUCK_SPECS.axles.tandemFrontX + TRUCK_SPECS.axles.tandemRearX)) *
  VEHICLE_VISUAL_SCALE;

function buildPathTable(waypoints: Waypoint2D[], steps = 200): {
  samples: PathSample[];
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

  const samples: PathSample[] = raw.map((p, i) => {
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
    samples[i].steerRad = clamp(Math.atan(TRUCK_WHEELBASE * curvature), -0.44, 0.44);
  }

  return { samples, totalLength: total };
}

export const APPROACH_PATH = buildPathTable(APPROACH_WAYPOINTS, 220);
export const DEPARTURE_PATH = buildPathTable(DEPARTURE_WAYPOINTS, 140);

function samplePathAtFraction(
  table: { samples: PathSample[]; totalLength: number },
  fraction: number
): PathSample {
  const f = clamp(fraction, 0, 1);
  const targetDist = f * table.totalLength;
  const { samples } = table;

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

  return {
    x: lerp(a.x, b.x, t),
    z: lerp(a.z, b.z, t),
    dist: targetDist,
    yawRad: a.yawRad + angleDelta(a.yawRad, b.yawRad) * t,
    steerRad: lerp(a.steerRad, b.steerRad, t),
  };
}

export interface StoryFrameState {
  progress: number;
  phase: StoryPhaseId;
  chapter: StoryChapter;
  /** Which geographical site currently owns the active hero truck & hero steel coil */
  activeLocation: 'yard1' | 'yard2';

  truck: {
    x: number;
    z: number;
    yawRad: number;
    wheelSpinRad: number;
    steerRad: number;
    isParked: boolean;
    carryingCoil: boolean;
  };

  crane: {
    slewDeg: number;
    trolleyRatio: number;
    hookDrop: number;
    hookSaddleWorld: { x: number; y: number; z: number };
  };

  coil: {
    x: number;
    y: number;
    z: number;
    yawRad: number;
    swayXRad: number;
    swayZRad: number;
    attachedToCrane: boolean;
    seatedOnTruck: boolean;
  };

  rigging: {
    slingSlack: number;
    tieDownChainsVisible: boolean;
  };

  /** Full deterministic state for Stage 4's 3D Steel Coil Storage & Unloading Yard */
  stage4: Stage4FrameState;

  camera: {
    /** Unified world-space focus point (Location 1 or Stage 4) */
    targetWorldX: number;
    targetWorldZ: number;
    /** Target zoom multiplier relative to native 10px/m scale */
    zoomMultiplier: number;
    /** true = clamp inside Location 1; false = clamp inside Stage 4 reference environment */
    clampToYard1: boolean;
    /** 0 = full wide contain overview; 1 = custom zoomMultiplier */
    overviewBlend: number;
    /** 0 = Location 1 fully visible, 1 = Stage 4 `part_2_6672a6df.png` fully visible */
    stage4TransitionAlpha: number;
  };
}

// Pre-computed Location 1 anchor points in unified world space
const Y1_WAREHOUSE_WORLD = imagePixelToWorldGround(745, 225);
const Y1_MID_PULL_WORLD = imagePixelToWorldGround(895, 345);
const Y1_OVERVIEW_WORLD = imagePixelToWorldGround(
  ENV_IMAGE_CONFIG.width * 0.5,
  ENV_IMAGE_CONFIG.height * 0.5
);
const Y1_CRANE_BAY_WORLD = imagePixelToWorldGround(875, 440);
const Y1_EXIT_ROAD_WORLD = imagePixelToWorldGround(1065, 650);

// Pre-computed Stage 4 (`part_2_e9305922.png`) elevated three-quarter isometric camera anchors
const S4_FULL_OVERVIEW_WORLD = stage4ImagePixelToWorldGround(
  STAGE4_ENV_CONFIG.width * 0.5,
  STAGE4_ENV_CONFIG.height * 0.5
);
const S4_UNLOAD_WIDE_WORLD = stage4ImagePixelToWorldGround(1145, 520);

/**
 * Pure deterministic scroll-progress evaluator across all 4 cinematic stages:
 *  - Stage 1 (0.00-0.16): Warehouse Intro close aerial -> smooth pull-back
 *  - Stage 2 (0.16-0.36): Logistics Overview (full yard, trains, crane) -> glide to crane bay
 *  - Stage 3 (0.36-0.56): Loading & Transport (coil seated on truck -> outbound exit road)
 *  - Stage 4 (0.56-1.00): Aerial travel across 3D corridor -> Location 2 3D Steel Coil Yard
 *                         (truck arrival -> crane unloading -> storage -> open outdoor parking)
 */
export function evaluateStoryAtProgress(
  rawProgress: number,
  truckGroundOffsetY = 0,
  reducedMotion = false
): StoryFrameState {
  const progress = clamp(rawProgress, 0, 1);

  let chapter = STORY_CHAPTERS[0];
  for (const ch of STORY_CHAPTERS) {
    if (progress >= ch.range[0]) {
      chapter = ch;
    }
  }
  const phase = chapter.id;

  const targetCoilSeatedY =
    (TRUCK_SPECS.coil.centerY + truckGroundOffsetY) * VEHICLE_VISUAL_SCALE;
  const pickupCoilY = YARD_LAYOUT.coilPickupCenterY;

  // --- 1. LOCATION 1 TRUCK MOTION (Stages 1-3, progress 0.00 -> 0.56) ---
  let truckX: number = YARD_LAYOUT.truckParkX;
  let truckZ: number = YARD_LAYOUT.truckParkZ;
  let truckYaw: number = TRUCK_PARK_YAW_RAD;
  let truckSteer = 0;
  let totalDrivenDist = APPROACH_PATH.totalLength;
  let isParked = true;

  if (progress < 0.18) {
    const u = smootherstep(progress / 0.18);
    const sample = samplePathAtFraction(APPROACH_PATH, u);
    truckX = sample.x;
    truckZ = sample.z;
    const alignBlend = smootherstep((u - 0.88) / 0.12);
    truckYaw = sample.yawRad + angleDelta(sample.yawRad, TRUCK_PARK_YAW_RAD) * alignBlend;
    truckSteer = sample.steerRad * (1 - alignBlend);
    totalDrivenDist = sample.dist;
    isParked = progress > 0.176;
  } else if (progress >= 0.48) {
    const u = smootherstep(clamp((progress - 0.48) / 0.095, 0, 1));
    const sample = samplePathAtFraction(DEPARTURE_PATH, u);
    truckX = sample.x;
    truckZ = sample.z;
    const departBlend = smootherstep(u / 0.10);
    truckYaw =
      TRUCK_PARK_YAW_RAD + angleDelta(TRUCK_PARK_YAW_RAD, sample.yawRad) * departBlend;
    truckSteer = sample.steerRad * departBlend;
    totalDrivenDist = APPROACH_PATH.totalLength + sample.dist;
    isParked = false;
  }

  const wheelSpinRad =
    totalDrivenDist / (TRUCK_SPECS.wheel.tireRadius * VEHICLE_VISUAL_SCALE);

  // --- 2. LOCATION 1 TOWER CRANE & COIL LOADING (Stages 2-3, progress 0.18 -> 0.52) ---
  let slewDeg: number = CRANE_STANDBY_POSE.slewDeg;
  let trolleyRatio: number = CRANE_STANDBY_POSE.trolleyRatio;
  let requestedHookDrop: number = CRANE_STANDBY_POSE.hookDrop;

  let attachedToCrane = false;
  let seatedOnTruck = false;
  let slingSlack = 1.0;
  let tieDownChainsVisible = false;

  let coilX: number = YARD_LAYOUT.coilPickupX;
  let coilY: number = pickupCoilY;
  let coilZ: number = YARD_LAYOUT.coilPickupZ;
  let coilYaw: number = TRUCK_PARK_YAW_RAD;
  let swayXRad = 0;
  let swayZRad = 0;

  const dropForSaddleY = (ratio: number, desiredSaddleY: number): number => {
    const baseKin = computeHookKinematics(ratio, CRANE_DIMS.hoist.minHookDrop);
    const desiredHookBlockTopY = desiredSaddleY + HOOK_BLOCK_TO_SADDLE;
    return baseKin.sheaveExitY - desiredHookBlockTopY;
  };

  if (progress < 0.18) {
    slewDeg = CRANE_STANDBY_POSE.slewDeg;
    trolleyRatio = CRANE_STANDBY_POSE.trolleyRatio;
    requestedHookDrop = CRANE_STANDBY_POSE.hookDrop;
    slingSlack = 1.0;
  } else if (progress < 0.24) {
    const u = smootherstep((progress - 0.18) / 0.06);
    slewDeg = lerp(CRANE_STANDBY_POSE.slewDeg, CRANE_PICKUP_POSE.slewDeg, u);
    trolleyRatio = lerp(CRANE_STANDBY_POSE.trolleyRatio, CRANE_PICKUP_POSE.trolleyRatio, u);
    requestedHookDrop = lerp(CRANE_STANDBY_POSE.hookDrop, 6.0, u);
    slingSlack = 1.0;
  } else if (progress < 0.29) {
    const u = (progress - 0.24) / 0.05;
    slewDeg = CRANE_PICKUP_POSE.slewDeg;
    trolleyRatio = CRANE_PICKUP_POSE.trolleyRatio;
    const contactDrop = dropForSaddleY(
      trolleyRatio,
      pickupCoilY + SLING_HOOK_TO_COIL_CENTER
    );
    if (u < 0.72) {
      const lu = smootherstep(u / 0.72);
      requestedHookDrop = lerp(6.0, contactDrop, lu);
      slingSlack = lerp(1.0, 0.22, lu);
    } else {
      const su = smootherstep((u - 0.72) / 0.28);
      requestedHookDrop = contactDrop;
      slingSlack = lerp(0.22, 0.0, su);
    }
  } else if (progress < 0.34) {
    const u = smootherstep((progress - 0.29) / 0.05);
    slewDeg = CRANE_PICKUP_POSE.slewDeg;
    trolleyRatio = CRANE_PICKUP_POSE.trolleyRatio;
    attachedToCrane = true;
    slingSlack = 0.0;
    const liftedY = lerp(pickupCoilY, COIL_TRAVEL_CLEARANCE_Y, u);
    requestedHookDrop = dropForSaddleY(trolleyRatio, liftedY + SLING_HOOK_TO_COIL_CENTER);
    if (!reducedMotion) {
      swayZRad = Math.sin(u * Math.PI * 2) * 0.011 * (1 - u * 0.4);
    }
  } else if (progress < 0.40) {
    const u = (progress - 0.34) / 0.06;
    const e = smootherstep(u);
    slewDeg = lerp(CRANE_PICKUP_POSE.slewDeg, CRANE_TRUCK_POSE.slewDeg, e);
    trolleyRatio = lerp(CRANE_PICKUP_POSE.trolleyRatio, CRANE_TRUCK_POSE.trolleyRatio, e);
    attachedToCrane = true;
    slingSlack = 0.0;
    const travelY = COIL_TRAVEL_CLEARANCE_Y + Math.sin(u * Math.PI) * 0.4;
    requestedHookDrop = dropForSaddleY(trolleyRatio, travelY + SLING_HOOK_TO_COIL_CENTER);
    if (!reducedMotion) {
      swayZRad = -Math.sin(u * Math.PI * 2) * 0.018;
      swayXRad = Math.sin(u * Math.PI) * 0.01;
    }
  } else if (progress < 0.45) {
    const u = (progress - 0.40) / 0.05;
    const e = smootherstep(u);
    slewDeg = CRANE_TRUCK_POSE.slewDeg;
    trolleyRatio = CRANE_TRUCK_POSE.trolleyRatio;
    attachedToCrane = true;
    slingSlack = 0.0;
    const descendY = lerp(COIL_TRAVEL_CLEARANCE_Y, targetCoilSeatedY, e);
    requestedHookDrop = dropForSaddleY(trolleyRatio, descendY + SLING_HOOK_TO_COIL_CENTER);
    if (!reducedMotion) {
      swayZRad = Math.sin(u * Math.PI * 2) * 0.005 * Math.pow(1 - u, 2);
    }
  } else if (progress < 0.48) {
    const u = (progress - 0.45) / 0.03;
    slewDeg = CRANE_TRUCK_POSE.slewDeg;
    trolleyRatio = CRANE_TRUCK_POSE.trolleyRatio;
    attachedToCrane = false;
    seatedOnTruck = true;
    const contactDrop = dropForSaddleY(
      trolleyRatio,
      targetCoilSeatedY + SLING_HOOK_TO_COIL_CENTER
    );
    if (u < 0.35) {
      const su = smootherstep(u / 0.35);
      slingSlack = su;
      requestedHookDrop = contactDrop + 0.08 * su;
    } else {
      const hu = smootherstep((u - 0.35) / 0.65);
      slingSlack = 1.0;
      requestedHookDrop = lerp(contactDrop + 0.08, 4.4, hu);
      if (hu > 0.45) {
        tieDownChainsVisible = true;
      }
    }
  } else {
    const ru = smootherstep(clamp((progress - 0.48) / 0.05, 0, 1));
    slewDeg = lerp(CRANE_TRUCK_POSE.slewDeg, CRANE_STANDBY_POSE.slewDeg, ru);
    trolleyRatio = lerp(CRANE_TRUCK_POSE.trolleyRatio, CRANE_STANDBY_POSE.trolleyRatio, ru);
    requestedHookDrop = lerp(4.4, CRANE_STANDBY_POSE.hookDrop, ru);
    attachedToCrane = false;
    seatedOnTruck = true;
    slingSlack = 1.0;
    tieDownChainsVisible = true;
  }

  const finalKin = computeHookKinematics(trolleyRatio, requestedHookDrop);
  const slewRad = degToRad(slewDeg);
  const cosS = Math.cos(slewRad);
  const sinS = Math.sin(slewRad);
  const hookSaddleWorld = {
    x: YARD_LAYOUT.craneBaseX + finalKin.trolley.x * cosS + finalKin.trolley.z * sinS,
    y: finalKin.hookBlockTopY - HOOK_BLOCK_TO_SADDLE,
    z: YARD_LAYOUT.craneBaseZ - finalKin.trolley.x * sinS + finalKin.trolley.z * cosS,
  };

  if (attachedToCrane) {
    coilX = hookSaddleWorld.x + Math.sin(swayZRad) * SLING_HOOK_TO_COIL_CENTER;
    coilY = hookSaddleWorld.y - Math.cos(swayZRad) * SLING_HOOK_TO_COIL_CENTER;
    coilZ = hookSaddleWorld.z + Math.sin(swayXRad) * SLING_HOOK_TO_COIL_CENTER;
    coilYaw = TRUCK_PARK_YAW_RAD;
  } else if (seatedOnTruck) {
    const cosY = Math.cos(truckYaw);
    const sinY = Math.sin(truckYaw);
    const lx = TRUCK_SPECS.coil.centerX * VEHICLE_VISUAL_SCALE;
    const lz = TRUCK_SPECS.coil.centerZ * VEHICLE_VISUAL_SCALE;
    coilX = truckX + lx * cosY + lz * sinY;
    coilY = targetCoilSeatedY;
    coilZ = truckZ - lx * sinY + lz * cosY;
    coilYaw = truckYaw;
  } else {
    coilX = YARD_LAYOUT.coilPickupX;
    coilY = pickupCoilY;
    coilZ = YARD_LAYOUT.coilPickupZ;
    coilYaw = TRUCK_PARK_YAW_RAD;
  }

  // --- 3. STAGE 4 (LOCATION 2 — 3D STEEL COIL STORAGE & UNLOADING YARD) ---
  const s4 = clamp((progress - STAGE4_START_PROGRESS) / (1 - STAGE4_START_PROGRESS), 0, 1);
  const stage4 = evaluateStage4AtLocalProgress(
    s4,
    APPROACH_PATH.totalLength + DEPARTURE_PATH.totalLength,
    truckGroundOffsetY,
    reducedMotion
  );
  // Hand off cleanly into the wide yard view before the first push-in scroll (s4 = 0.08)
  const stage4TransitionAlpha = smootherstep(s4 / 0.08);
  const activeLocation: 'yard1' | 'yard2' = s4 >= 0.04 ? 'yard2' : 'yard1';

  // --- 4. CONTINUOUS CINEMATIC CAMERA JOURNEY (Stages 1 -> 2 -> 3 -> Wide Stage 4 Reference Yard) ---
  let targetWorldX = Y1_WAREHOUSE_WORLD.x;
  let targetWorldZ = Y1_WAREHOUSE_WORLD.z;
  let zoomMultiplier = 1.56;
  let overviewBlend = 1.0;
  let clampToYard1 = true;

  if (progress < 0.16) {
    // Stage 1: Close aerial view of blue-roofed warehouse & loading docks -> gentle pull-back
    const u = smootherstep(progress / 0.16);
    targetWorldX = lerp(Y1_WAREHOUSE_WORLD.x, Y1_MID_PULL_WORLD.x, u);
    targetWorldZ = lerp(Y1_WAREHOUSE_WORLD.z, Y1_MID_PULL_WORLD.z, u);
    zoomMultiplier = lerp(1.56, 1.06, u);
    overviewBlend = 1.0;
    clampToYard1 = true;
  } else if (progress < 0.25) {
    // Stage 2a: Pull smoothly out to wide full-facility Logistics Overview
    const u = smootherstep((progress - 0.16) / 0.09);
    targetWorldX = lerp(Y1_MID_PULL_WORLD.x, Y1_OVERVIEW_WORLD.x, u);
    targetWorldZ = lerp(Y1_MID_PULL_WORLD.z, Y1_OVERVIEW_WORLD.z, u);
    zoomMultiplier = lerp(1.06, 0.85, u);
    overviewBlend = 1.0 - u;
    clampToYard1 = true;
  } else if (progress < 0.36) {
    // Stage 2b: Glide smoothly from wide Logistics Overview into central Tower Crane & Coil Bay
    const u = smootherstep((progress - 0.25) / 0.11);
    targetWorldX = lerp(Y1_OVERVIEW_WORLD.x, Y1_CRANE_BAY_WORLD.x, u);
    targetWorldZ = lerp(Y1_OVERVIEW_WORLD.z, Y1_CRANE_BAY_WORLD.z, u);
    zoomMultiplier = lerp(0.85, 1.50, u);
    overviewBlend = u;
    clampToYard1 = true;
  } else if (progress < 0.49) {
    // Stage 3a: Cinematic focus on coil loading onto SANY LAULS trailer
    const mid = Math.sin(((progress - 0.36) / 0.13) * Math.PI);
    targetWorldX = Y1_CRANE_BAY_WORLD.x + mid * 1.4;
    targetWorldZ = Y1_CRANE_BAY_WORLD.z + mid * 0.8;
    zoomMultiplier = 1.50 + mid * 0.08;
    overviewBlend = 1.0;
    clampToYard1 = true;
  } else if (activeLocation === 'yard1') {
    // Stage 3b -> Transition lead-in: Follow loaded truck down outbound road while pulling wide
    const u = smootherstep(clamp((progress - 0.49) / 0.10, 0, 1));
    targetWorldX = lerp(Y1_CRANE_BAY_WORLD.x, Y1_EXIT_ROAD_WORLD.x, u);
    targetWorldZ = lerp(Y1_CRANE_BAY_WORLD.z, Y1_EXIT_ROAD_WORLD.z, u);
    zoomMultiplier = lerp(1.50, 0.85, u);
    overviewBlend = 1.0 - u * 0.7;
    clampToYard1 = true;
  } else {
    // Stage 4: Elevated three-quarter isometric view (locked orientation — zero tilt or rotation)
    clampToYard1 = false;

    const truckCoilMidX = 0.5 * (stage4.truck.x + stage4.coil.x);
    const truckCoilMidZ = 0.5 * (stage4.truck.z + stage4.coil.z);

    if (s4 < 0.12) {
      // Wide yard overview as Scene 2 settles cleanly into frame
      targetWorldX = S4_FULL_OVERVIEW_WORLD.x;
      targetWorldZ = S4_FULL_OVERVIEW_WORLD.z;
      zoomMultiplier = 1.78;
      overviewBlend = 0.0;
    } else if (s4 < 0.26) {
      // First scroll: smoothly push in & pan from wide yard view to center the loaded truck + coil
      const u = smootherstep((s4 - 0.12) / 0.14);
      targetWorldX = lerp(S4_FULL_OVERVIEW_WORLD.x, truckCoilMidX, u);
      targetWorldZ = lerp(S4_FULL_OVERVIEW_WORLD.z, truckCoilMidZ, u);
      zoomMultiplier = 1.78;
      overviewBlend = u;
    } else if (s4 < 0.44) {
      // Once framed, smoothly track the loaded truck & coil as it drives toward the unloading bay
      const bayBlend = smootherstep(clamp((s4 - 0.37) / 0.07, 0, 1));
      targetWorldX = lerp(truckCoilMidX, S4_UNLOAD_WIDE_WORLD.x, bayBlend);
      targetWorldZ = lerp(truckCoilMidZ, S4_UNLOAD_WIDE_WORLD.z, bayBlend);
      zoomMultiplier = lerp(1.78, 1.38, bayBlend);
      overviewBlend = 1.0;
    } else if (s4 < 0.79) {
      // Smooth hold framing the White Gantry Crane unloading the steel coil into storage
      const mid = Math.sin(((s4 - 0.44) / 0.35) * Math.PI);
      targetWorldX = S4_UNLOAD_WIDE_WORLD.x + mid * 1.1;
      targetWorldZ = S4_UNLOAD_WIDE_WORLD.z + mid * 0.7;
      zoomMultiplier = 1.38 + mid * 0.04;
      overviewBlend = 1.0;
    } else if (s4 < 0.93) {
      // Smooth pull-back to full-yard panoramic view as empty truck drives to outdoor parking
      const u = smootherstep((s4 - 0.79) / 0.14);
      targetWorldX = lerp(S4_UNLOAD_WIDE_WORLD.x, S4_FULL_OVERVIEW_WORLD.x, u);
      targetWorldZ = lerp(S4_UNLOAD_WIDE_WORLD.z, S4_FULL_OVERVIEW_WORLD.z, u);
      zoomMultiplier = 1.38;
      overviewBlend = 1.0 - u;
    } else {
      // Final wide-angle full-yard vista matching the exact reference composition
      targetWorldX = S4_FULL_OVERVIEW_WORLD.x;
      targetWorldZ = S4_FULL_OVERVIEW_WORLD.z;
      zoomMultiplier = 1.38;
      overviewBlend = 0.0;
    }
  }

  return {
    progress,
    phase,
    chapter,
    activeLocation,
    truck: {
      x: truckX,
      z: truckZ,
      yawRad: truckYaw,
      wheelSpinRad,
      steerRad: truckSteer,
      isParked,
      carryingCoil: seatedOnTruck,
    },
    crane: {
      slewDeg,
      trolleyRatio,
      hookDrop: finalKin.effectiveDrop,
      hookSaddleWorld,
    },
    coil: {
      x: coilX,
      y: coilY,
      z: coilZ,
      yawRad: coilYaw,
      swayXRad,
      swayZRad,
      attachedToCrane,
      seatedOnTruck,
    },
    rigging: {
      slingSlack,
      tieDownChainsVisible,
    },
    stage4,
    camera: {
      targetWorldX,
      targetWorldZ,
      zoomMultiplier,
      clampToYard1,
      overviewBlend,
      stage4TransitionAlpha,
    },
  };
}

/**
 * Resolves the unified isometric camera for both Location 1 (`Isometric_Industrial_Logistics_Complex_0759c874.png`)
 * and Stage 4 (`part_2_6672a6df.png`), keeping wide panoramic views 100% uncropped.
 */
export function buildIsoCameraState(
  frame: StoryFrameState,
  viewportWidth: number,
  viewportHeight: number
): IsoCameraState {
  const widthFactor = Math.max(0.76, Math.min(1.14, viewportWidth / 1440));
  const desiredZoom = frame.camera.zoomMultiplier * widthFactor;

  if (frame.camera.clampToYard1) {
    const containZoom = computeContainZoom(viewportWidth, viewportHeight);
    const closeZoom = Math.max(containZoom, desiredZoom);
    const resolvedZoom = lerp(
      containZoom,
      closeZoom,
      clamp(frame.camera.overviewBlend, 0, 1)
    );
    return clampCameraToEnvironment({
      targetX: frame.camera.targetWorldX,
      targetY: 0,
      targetZ: frame.camera.targetWorldZ,
      pixelsPerMeter: resolvedZoom * ENV_IMAGE_CONFIG.imagePixelsPerMeter,
      viewportWidth,
      viewportHeight,
    });
  }

  // Stage 4 wide-angle elevated isometric framing over `part_2_6672a6df.png`
  const s4ContainZoom = computeStage4ContainZoom(viewportWidth, viewportHeight);
  const s4CloseZoom = Math.max(s4ContainZoom, desiredZoom);
  const resolvedS4Zoom = lerp(
    s4ContainZoom,
    s4CloseZoom,
    clamp(frame.camera.overviewBlend, 0, 1)
  );
  return clampCameraToStage4Environment({
    targetX: frame.camera.targetWorldX,
    targetY: 0,
    targetZ: frame.camera.targetWorldZ,
    pixelsPerMeter: resolvedS4Zoom * STAGE4_ENV_CONFIG.imagePixelsPerMeter,
    viewportWidth,
    viewportHeight,
  });
}
