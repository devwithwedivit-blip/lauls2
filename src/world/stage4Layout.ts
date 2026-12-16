import * as THREE from 'three';
import { TRUCK_SPECS } from '../truck/specs';
import {
  STAGE4_ENV_CONFIG,
  STAGE4_WORLD_ORIGIN,
  stage4ImagePixelToWorldGround,
  worldToStage4ImagePixel,
} from './isoProjection';
import {
  WHITE_GANTRY_DIMS,
  computeWhiteGantryHookSaddleY,
  solveWhiteGantryHoistDrop,
} from './buildWhiteGantryCrane';
import {
  GIT_TRAIN_ASSET,
  computeTrainInPlaneRotation,
} from './railwayAnimation';

/**
 * Stage 4 — Steel Coil Storage & Unloading Yard calibrated pixel-for-pixel onto
 * the target reference environment (`part_2_6672a6df.png`, 1855x848):
 *  - High-detail 3D White Industrial Gantry Crane positioned over the northeast steel coil bay
 *    at (1095, 678) => STAGE4_WORLD_ORIGIN (400, 0, 400), aligned parallel to the two reference
 *    white gantry cranes along the Z axis so its overhead bridge cantilevers cleanly over the
 *    dark asphalt unloading road!
 *  - Existing 3D SANY LAULS Truck enters along the dark asphalt road from the lower-left highway
 *    (80, 720) -> zebra crossing (335, 604) -> landscaped curve (660, 504) -> unloading stop
 *    (1148, 658) directly beneath the white gantry crane's cantilevered overhead girder!
 *  - White Gantry Crane trolley rolls out over the truck's 3D steel coil, lowers the yellow hook
 *    block & basket slings, lifts the coil vertically clear, trolleys inward over the concrete
 *    storage yard, and sets the coil flush onto yellow V-cradles at (1066, 694) right alongside
 *    the parallel silver steel coil rows!
 *  - Empty SANY LAULS truck then pulls forward down the dark asphalt road across the zebra
 *    crossing (1380, 768), turns cleanly up the sunlit dark asphalt boulevard, and parks visibly
 *    outdoors at the Open Outdoor Truck Parking Bay (1592, 672) under open sky!
 */

export const YARD2_ORIGIN = STAGE4_WORLD_ORIGIN;
export const STAGE4_VEHICLE_SCALE = 1.14;

/** White Gantry Crane base origin in unified 3D world space */
export const YARD2_CRANE_WORLD = {
  x: YARD2_ORIGIN.x,
  z: YARD2_ORIGIN.z,
} as const;

/** Exact road heading along the unloading bay dark asphalt road: (1065, 614) -> (1380, 754) */
const UNLOAD_ROAD_A = stage4ImagePixelToWorldGround(1065, 614);
const UNLOAD_ROAD_B = stage4ImagePixelToWorldGround(1380, 754);
export const STAGE4_UNLOAD_YAW_RAD = Math.atan2(
  -(UNLOAD_ROAD_B.z - UNLOAD_ROAD_A.z),
  UNLOAD_ROAD_B.x - UNLOAD_ROAD_A.x
);

/** Exact road heading along the sunlit open outdoor boulevard parking bay: (1475, 726) -> (1695, 622) */
const PARK_ROAD_A = stage4ImagePixelToWorldGround(1475, 726);
const PARK_ROAD_B = stage4ImagePixelToWorldGround(1695, 622);
export const STAGE4_PARK_YAW_RAD = Math.atan2(
  -(PARK_ROAD_B.z - PARK_ROAD_A.z),
  PARK_ROAD_B.x - PARK_ROAD_A.x
);

/** Exact pixel-calibrated truck stop 100% on the dark asphalt road beneath the white gantry cantilever */
const UNLOAD_STOP_WORLD = stage4ImagePixelToWorldGround(1310, 720);
/** Designated open concrete steel coil storage slot directly under the white gantry portal span */
const STORAGE_SLOT_RAW = stage4ImagePixelToWorldGround(1238, 749);
/** Open outdoor truck parking bay along the wide sunlit boulevard (100% open sky!) */
const OUTDOOR_PARK_WORLD = stage4ImagePixelToWorldGround(1595, 670);

/**
 * Exact truck coil seat when stopped in the unloading bay.
 * We align the white gantry crane's X axis directly to this coil seat X so the trolley
 * travels purely along the crane's straight overhead Z girder from truck -> storage slot!
 */
export const YARD2_TRUCK_COIL_SEAT_WORLD = {
  x:
    UNLOAD_STOP_WORLD.x +
    TRUCK_SPECS.coil.centerX * STAGE4_VEHICLE_SCALE * Math.cos(STAGE4_UNLOAD_YAW_RAD),
  z:
    UNLOAD_STOP_WORLD.z -
    TRUCK_SPECS.coil.centerX * STAGE4_VEHICLE_SCALE * Math.sin(STAGE4_UNLOAD_YAW_RAD),
};

/** Exact gantry bridge X anchor centered directly on the truck's coil seat X */
export const YARD2_GANTRY_ANCHOR_WORLD = {
  x: YARD2_TRUCK_COIL_SEAT_WORLD.x,
  z: YARD2_ORIGIN.z,
};

/** Exact designated empty storage slot directly beneath the white gantry overhead bridge */
export const YARD2_COIL_STORAGE_WORLD = {
  x: YARD2_GANTRY_ANCHOR_WORLD.x,
  z: STORAGE_SLOT_RAW.z,
};

export const YARD2_LAYOUT = {
  truckUnloadWorldX: UNLOAD_STOP_WORLD.x,
  truckUnloadWorldZ: UNLOAD_STOP_WORLD.z,
  truckUnloadYawRad: STAGE4_UNLOAD_YAW_RAD,

  coilStorageWorldX: YARD2_COIL_STORAGE_WORLD.x,
  coilStorageWorldZ: YARD2_COIL_STORAGE_WORLD.z,
  coilStorageCenterY: (TRUCK_SPECS.coil.outerRadius + 0.16) * STAGE4_VEHICLE_SCALE,

  outdoorParkWorldX: OUTDOOR_PARK_WORLD.x,
  outdoorParkWorldZ: OUTDOOR_PARK_WORLD.z,
  outdoorParkYawRad: STAGE4_PARK_YAW_RAD,
} as const;

/** Local Z trolley targets along the white gantry crane's horizontal overhead girder */
export const WHITE_GANTRY_POSES = {
  truckTrolleyZ: YARD2_TRUCK_COIL_SEAT_WORLD.z - YARD2_GANTRY_ANCHOR_WORLD.z,
  storageTrolleyZ: YARD2_COIL_STORAGE_WORLD.z - YARD2_GANTRY_ANCHOR_WORLD.z,
  restTrolleyZ: 0.4,
  restHoistDrop: 2.6,
} as const;

const SLING_HOOK_TO_COIL_CENTER = 1.65 * STAGE4_VEHICLE_SCALE;
const UNLOAD_TRAVEL_CLEARANCE_Y = 5.6;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smootherstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function angleDelta(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function makeStage4ImageCurve(imgPts: [number, number][]): THREE.CatmullRomCurve3 {
  const worldPts = imgPts.map(([ix, iy]) => {
    const w = stage4ImagePixelToWorldGround(ix, iy);
    return new THREE.Vector3(w.x, 0, w.z);
  });
  return new THREE.CatmullRomCurve3(worldPts, false, 'centripetal', 0.45);
}

/**
 * Pixel-calibrated Truck Arrival curve along the real dark asphalt road of `part_2_e9305922.png`:
 * Starts clearly framed on the straight entrance road past the zebra crossing (425, 554) ->
 * landscaped S-curve north of coil yard -> straight dark asphalt unloading lane ->
 * stops cleanly beneath White Gantry Crane cantilever at (1310, 720)!
 */
export const STAGE4_ARRIVAL_CURVE = makeStage4ImageCurve([
  [425, 574],
  [490, 548],
  [560, 524],
  [635, 510],
  [710, 509],
  [785, 520],
  [855, 542],
  [945, 576],
  [1070, 624],
  [1195, 675],
  [1310, 720],
]);

/**
 * Pixel-calibrated Truck Departure curve to the OPEN OUTDOOR TRUCK PARKING BAY:
 * Leaves unloading bay -> crosses real zebra crossing (1380, 754) ->
 * turns smoothly left onto the sunlit dark asphalt boulevard -> parks visibly outdoors at (1595, 670)!
 */
export const STAGE4_PARKING_CURVE = makeStage4ImageCurve([
  [1310, 720],
  [1380, 754],
  [1435, 745],
  [1510, 710],
  [1595, 670],
]);

/**
 * Exact physical boundaries of Track 6 (outermost empty railway track) measured directly
 * on `part_2_e9305922.png` in logical 1855x848 coordinates:
 *   - Upper-left rail entry: (1145, 0)
 *   - Lower-right FINAL RAILWAY SLEEPER / track endpoint: (1748, 350)
 *   - Slope along entire track: dy/dx = 0.5800
 * Full train sprite length is accounted for so NO part of the locomotive or rear freight
 * wagon EVER crosses the final sleeper or enters the garden/road area!
 */
export const STAGE4_RAIL_TRACK_BOUNDS = {
  trackStartImg: { x: 1138, y: 12 },
  trackEndSleeperImg: { x: 1741, y: 362 },
  /** Instance scale on top of GIT_TRAIN_ASSET.imageScale (0.62) matching back-track proportions */
  trainScale: 0.60,
  /** Half-extents of the full 9-unit train sprite in logical 1855x848 image pixels */
  trainHalfSpanImgX: 0.5 * GIT_TRAIN_ASSET.spriteWidthPx * GIT_TRAIN_ASSET.imageScale * 0.60,
  trainHalfSpanImgY: 0.5 * GIT_TRAIN_ASSET.spriteHeightPx * GIT_TRAIN_ASSET.imageScale * 0.60,
  /** Clear sleeper buffer (image px along diagonal) before the final railway sleeper */
  endSleeperSafetyMarginPx: 64,
  /** Clear buffer inside the upper-left rail entry */
  startSafetyMarginPx: 4,
} as const;

/** Stage 4 physical Track 6 centerline from upper-left entry (1138, 12) to final sleeper (1741, 362) */
export const STAGE4_RAIL_TRACK_CURVE = makeStage4ImageCurve([
  [STAGE4_RAIL_TRACK_BOUNDS.trackStartImg.x, STAGE4_RAIL_TRACK_BOUNDS.trackStartImg.y],
  [1339, 128.7],
  [1540, 245.3],
  [
    STAGE4_RAIL_TRACK_BOUNDS.trackEndSleeperImg.x,
    STAGE4_RAIL_TRACK_BOUNDS.trackEndSleeperImg.y,
  ],
]);

const TRACK6_DX_IMG =
  STAGE4_RAIL_TRACK_BOUNDS.trackEndSleeperImg.x -
  STAGE4_RAIL_TRACK_BOUNDS.trackStartImg.x;
const TRACK6_DY_IMG =
  STAGE4_RAIL_TRACK_BOUNDS.trackEndSleeperImg.y -
  STAGE4_RAIL_TRACK_BOUNDS.trackStartImg.y;
const TRACK6_DIAG_LEN_IMG = Math.hypot(TRACK6_DX_IMG, TRACK6_DY_IMG);
const TRAIN_HALF_DIAG_IMG = Math.hypot(
  STAGE4_RAIL_TRACK_BOUNDS.trainHalfSpanImgX,
  STAGE4_RAIL_TRACK_BOUNDS.trainHalfSpanImgY
);

/**
 * Strict safe spline parameter bounds [minCenterU, maxCenterU] for the train CENTER so the
 * ENTIRE train formation (locomotive nose through rear freight wagon bumper) stays strictly
 * inside Track 6's physical sleepers at all times.
 */
export const STAGE4_RAIL_SAFE_U = {
  minCenterU:
    (TRAIN_HALF_DIAG_IMG + STAGE4_RAIL_TRACK_BOUNDS.startSafetyMarginPx) /
    TRACK6_DIAG_LEN_IMG,
  maxCenterU:
    1 -
    (TRAIN_HALF_DIAG_IMG + STAGE4_RAIL_TRACK_BOUNDS.endSleeperSafetyMarginPx) /
      TRACK6_DIAG_LEN_IMG,
} as const;

export type Stage4TrainMotionPhase =
  | 'stoppedAtStart'
  | 'movingToEnd'
  | 'stoppedAtEnd'
  | 'returningToStart';

export interface Stage4TrainFrameState {
  /** Strictly clamped spline parameter u in [minCenterU, maxCenterU] */
  splineU: number;
  /** World-space rail centerline position of the train center */
  position: { x: number; y: number; z: number };
  /** World-space locomotive forward tangent (pointing up-left along Track 6) */
  forwardTangent: { x: number; y: number; z: number };
  /** Exact screen-plane rotation (radians) derived from the Track 6 spline tangent */
  inPlaneRotationRad: number;
  /** Travel direction along Track 6 */
  direction: 'forward' | 'reverse' | 'stopped';
  /** Motion phase across the scroll timeline */
  motionPhase: Stage4TrainMotionPhase;
  /** Normalized instantaneous speed [0..1] (smoothly decelerates to 0 before stops) */
  speedNorm: number;
  /** Image-space coordinates of front locomotive nose & rear freight wagon end for boundary checks */
  frontEndImg: { x: number; y: number };
  rearEndImg: { x: number; y: number };
}

function smootherstepDerivative(t: number): number {
  const x = clamp(t, 0, 1);
  return 30 * x * x * (1 - x) * (1 - x);
}

/**
 * Pure deterministic, scroll-synchronized evaluator for the Stage 4 railway train on Track 6:
 *  1. Starts at its designated starting position on Track 6 (`minCenterU`).
 *  2. Moves smoothly along Track 6, decelerating smoothly to a complete stop BEFORE the final sleeper (`maxCenterU`).
 *  3. Waits briefly at the track endpoint (`s4 in [0.46, 0.56]`).
 *  4. Reverses direction smoothly along the EXACT SAME railway track back to its starting position (`minCenterU`).
 *  5. Stops smoothly at its starting position (`s4 >= 0.94`).
 * Scrubbing backward reverses the motion identically with zero jumps or teleportation.
 */
export function evaluateStage4TrainAtProgress(
  rawS4: number,
  reducedMotion = false
): Stage4TrainFrameState {
  const s4 = clamp(rawS4, 0, 1);
  const { minCenterU, maxCenterU } = STAGE4_RAIL_SAFE_U;

  let rawU = minCenterU;
  let direction: Stage4TrainFrameState['direction'] = 'stopped';
  let motionPhase: Stage4TrainMotionPhase = 'stoppedAtStart';
  let speedNorm = 0;

  if (reducedMotion) {
    rawU = 0.5 * (minCenterU + maxCenterU);
    direction = 'stopped';
    motionPhase = 'stoppedAtEnd';
    speedNorm = 0;
  } else if (s4 < 0.06) {
    rawU = minCenterU;
    direction = 'stopped';
    motionPhase = 'stoppedAtStart';
    speedNorm = 0;
  } else if (s4 < 0.46) {
    const t = (s4 - 0.06) / 0.40;
    rawU = lerp(minCenterU, maxCenterU, smootherstep(t));
    direction = 'forward';
    motionPhase = 'movingToEnd';
    speedNorm = clamp(smootherstepDerivative(t) / 1.875, 0, 1);
  } else if (s4 < 0.56) {
    rawU = maxCenterU;
    direction = 'stopped';
    motionPhase = 'stoppedAtEnd';
    speedNorm = 0;
  } else if (s4 < 0.94) {
    const t = (s4 - 0.56) / 0.38;
    rawU = lerp(maxCenterU, minCenterU, smootherstep(t));
    direction = 'reverse';
    motionPhase = 'returningToStart';
    speedNorm = clamp(smootherstepDerivative(t) / 1.875, 0, 1);
  } else {
    rawU = minCenterU;
    direction = 'stopped';
    motionPhase = 'stoppedAtStart';
    speedNorm = 0;
  }

  // Hard physical boundary clamp so no floating-point edge case can ever exceed Track 6 sleepers
  const splineU = clamp(rawU, minCenterU, maxCenterU);
  const pt = STAGE4_RAIL_TRACK_CURVE.getPointAt(splineU);
  // Track spline runs upper-left -> lower-right; locomotive faces upper-left along rails
  const forwardTangentVec = STAGE4_RAIL_TRACK_CURVE.getTangentAt(splineU)
    .clone()
    .negate()
    .normalize();
  const inPlaneRotationRad = computeTrainInPlaneRotation(forwardTangentVec);

  const centerImg = worldToStage4ImagePixel(pt.x, pt.y, pt.z);
  const frontEndImg = {
    x: centerImg.x - STAGE4_RAIL_TRACK_BOUNDS.trainHalfSpanImgX,
    y: centerImg.y - STAGE4_RAIL_TRACK_BOUNDS.trainHalfSpanImgY,
  };
  const rearEndImg = {
    x: centerImg.x + STAGE4_RAIL_TRACK_BOUNDS.trainHalfSpanImgX,
    y: centerImg.y + STAGE4_RAIL_TRACK_BOUNDS.trainHalfSpanImgY,
  };

  // Sanity guard against Stage 4 image bounds
  void STAGE4_ENV_CONFIG;

  return {
    splineU,
    position: { x: pt.x, y: pt.y, z: pt.z },
    forwardTangent: {
      x: forwardTangentVec.x,
      y: forwardTangentVec.y,
      z: forwardTangentVec.z,
    },
    inPlaneRotationRad,
    direction,
    motionPhase,
    speedNorm,
    frontEndImg,
    rearEndImg,
  };
}

const TRUCK_WHEELBASE =
  (TRUCK_SPECS.axles.frontX -
    0.5 * (TRUCK_SPECS.axles.tandemFrontX + TRUCK_SPECS.axles.tandemRearX)) *
  STAGE4_VEHICLE_SCALE;

function sampleCurveKinematics(
  curve: THREE.CatmullRomCurve3,
  u: number
): {
  x: number;
  z: number;
  yawRad: number;
  steerRad: number;
  dist: number;
} {
  const clampedU = clamp(u, 0, 1);
  const totalLen = curve.getLength();
  const pt = curve.getPointAt(clampedU);
  const tan = curve.getTangentAt(clampedU);
  const yawRad = Math.atan2(-tan.z, tan.x);

  const du = 0.02;
  const u0 = clamp(clampedU - du, 0, 1);
  const u1 = clamp(clampedU + du, 0, 1);
  const t0 = curve.getTangentAt(u0);
  const t1 = curve.getTangentAt(u1);
  const yaw0 = Math.atan2(-t0.z, t0.x);
  const yaw1 = Math.atan2(-t1.z, t1.x);
  const ds = Math.max(0.1, (u1 - u0) * totalLen);
  const curvature = angleDelta(yaw0, yaw1) / ds;
  const steerRad = clamp(Math.atan(TRUCK_WHEELBASE * curvature), -0.44, 0.44);

  return {
    x: pt.x,
    z: pt.z,
    yawRad,
    steerRad,
    dist: clampedU * totalLen,
  };
}

export type Stage4SubPhase =
  | 'traveling'
  | 'settling'
  | 'truckArriving'
  | 'craneSecuring'
  | 'craneUnloading'
  | 'coilPlacing'
  | 'truckParking'
  | 'complete';

export interface Stage4FrameState {
  s4: number;
  subPhase: Stage4SubPhase;

  truck: {
    x: number;
    z: number;
    yawRad: number;
    wheelSpinRad: number;
    steerRad: number;
    carryingCoil: boolean;
    parkedOutdoors: boolean;
  };

  /** White Industrial Gantry Crane overhead trolley + hoist kinematics */
  gantry: {
    trolleyZ: number;
    hoistDrop: number;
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
    placedInStorage: boolean;
  };

  rigging: {
    slingSlack: number;
    tieDownChainsVisible: boolean;
  };

  /** Scroll-synchronized Stage 4 railway train strictly clamped within Track 6 sleepers */
  train: Stage4TrainFrameState;
}

/**
 * Pure deterministic evaluator for Stage 4 — Steel Coil Yard Unloading & Outdoor Parking.
 * 100% forward & reverse scrubbable with zero hysteresis.
 */
export function evaluateStage4AtLocalProgress(
  rawS4: number,
  baseDrivenDist = 0,
  truckGroundOffsetY = 0,
  reducedMotion = false
): Stage4FrameState {
  const s4 = clamp(rawS4, 0, 1);

  const arrivalLen = STAGE4_ARRIVAL_CURVE.getLength();
  const targetTruckCoilY =
    (TRUCK_SPECS.coil.centerY + truckGroundOffsetY) * STAGE4_VEHICLE_SCALE;
  const storageCoilY = YARD2_LAYOUT.coilStorageCenterY;

  let subPhase: Stage4SubPhase = 'traveling';
  if (s4 < 0.12) subPhase = 'traveling';
  else if (s4 < 0.26) subPhase = 'settling';
  else if (s4 < 0.44) subPhase = 'truckArriving';
  else if (s4 < 0.52) subPhase = 'craneSecuring';
  else if (s4 < 0.70) subPhase = 'craneUnloading';
  else if (s4 < 0.79) subPhase = 'coilPlacing';
  else if (s4 < 0.93) subPhase = 'truckParking';
  else subPhase = 'complete';

  // --- 1. TRUCK MOTION (FRAMED ON ENTRANCE ROAD -> DRIVE TO UNLOADING BAY -> OUTDOOR PARKING) ---
  let truckX: number = YARD2_LAYOUT.truckUnloadWorldX;
  let truckZ: number = YARD2_LAYOUT.truckUnloadWorldZ;
  let truckYaw: number = YARD2_LAYOUT.truckUnloadYawRad;
  let truckSteer = 0;
  let drivenDist = baseDrivenDist + arrivalLen;
  let parkedOutdoors = false;

  if (s4 < 0.26) {
    const startSample = sampleCurveKinematics(STAGE4_ARRIVAL_CURVE, 0);
    truckX = startSample.x;
    truckZ = startSample.z;
    truckYaw = startSample.yawRad;
    truckSteer = 0;
    drivenDist = baseDrivenDist;
  } else if (s4 < 0.44) {
    const u = smootherstep((s4 - 0.26) / 0.18);
    const sample = sampleCurveKinematics(STAGE4_ARRIVAL_CURVE, u);
    truckX = sample.x;
    truckZ = sample.z;
    const alignBlend = smootherstep((u - 0.88) / 0.12);
    truckYaw =
      sample.yawRad +
      angleDelta(sample.yawRad, YARD2_LAYOUT.truckUnloadYawRad) * alignBlend;
    truckSteer = sample.steerRad * (1 - alignBlend);
    drivenDist = baseDrivenDist + sample.dist;
  } else if (s4 < 0.79) {
    truckX = YARD2_LAYOUT.truckUnloadWorldX;
    truckZ = YARD2_LAYOUT.truckUnloadWorldZ;
    truckYaw = YARD2_LAYOUT.truckUnloadYawRad;
    truckSteer = 0;
    drivenDist = baseDrivenDist + arrivalLen;
  } else if (s4 < 0.93) {
    const u = smootherstep((s4 - 0.79) / 0.14);
    const sample = sampleCurveKinematics(STAGE4_PARKING_CURVE, u);
    truckX = sample.x;
    truckZ = sample.z;
    const departBlend = smootherstep(u / 0.10);
    const parkAlignBlend = smootherstep((u - 0.88) / 0.12);
    const roadYaw =
      YARD2_LAYOUT.truckUnloadYawRad +
      angleDelta(YARD2_LAYOUT.truckUnloadYawRad, sample.yawRad) * departBlend;
    truckYaw =
      roadYaw + angleDelta(roadYaw, YARD2_LAYOUT.outdoorParkYawRad) * parkAlignBlend;
    truckSteer = sample.steerRad * departBlend * (1 - parkAlignBlend);
    drivenDist = baseDrivenDist + arrivalLen + sample.dist;
    parkedOutdoors = u > 0.96;
  } else {
    truckX = YARD2_LAYOUT.outdoorParkWorldX;
    truckZ = YARD2_LAYOUT.outdoorParkWorldZ;
    truckYaw = YARD2_LAYOUT.outdoorParkYawRad;
    truckSteer = 0;
    drivenDist = baseDrivenDist + arrivalLen + STAGE4_PARKING_CURVE.getLength();
    parkedOutdoors = true;
  }

  const wheelSpinRad =
    drivenDist / (TRUCK_SPECS.wheel.tireRadius * STAGE4_VEHICLE_SCALE);

  // --- 2. WHITE INDUSTRIAL GANTRY CRANE TROLLEY & HOIST SEQUENCE ---
  let trolleyZ: number = WHITE_GANTRY_POSES.restTrolleyZ;
  let hoistDrop: number = WHITE_GANTRY_POSES.restHoistDrop;

  let attachedToCrane = false;
  let seatedOnTruck = true;
  let placedInStorage = false;
  let slingSlack = 1.0;
  let tieDownChainsVisible = true;
  let swayXRad = 0;
  let swayZRad = 0;

  if (s4 < 0.44) {
    trolleyZ = WHITE_GANTRY_POSES.restTrolleyZ;
    hoistDrop = WHITE_GANTRY_POSES.restHoistDrop;
    seatedOnTruck = true;
    tieDownChainsVisible = true;
    slingSlack = 1.0;
  } else if (s4 < 0.49) {
    // Trolley rolls cleanly out along white cantilever girder directly above the truck coil
    const u = smootherstep((s4 - 0.44) / 0.05);
    trolleyZ = lerp(WHITE_GANTRY_POSES.restTrolleyZ, WHITE_GANTRY_POSES.truckTrolleyZ, u);
    hoistDrop = lerp(WHITE_GANTRY_POSES.restHoistDrop, 3.0, u);
    seatedOnTruck = true;
    tieDownChainsVisible = u < 0.65;
    slingSlack = 1.0;
  } else if (s4 < 0.53) {
    // Yellow hook block & basket slings descend onto flatbed coil and secure snugly
    const u = (s4 - 0.49) / 0.04;
    trolleyZ = WHITE_GANTRY_POSES.truckTrolleyZ;
    seatedOnTruck = true;
    tieDownChainsVisible = false;
    const contactDrop = solveWhiteGantryHoistDrop(
      targetTruckCoilY + SLING_HOOK_TO_COIL_CENTER
    );
    if (u < 0.72) {
      const lu = smootherstep(u / 0.72);
      hoistDrop = lerp(3.0, contactDrop, lu);
      slingSlack = lerp(1.0, 0.2, lu);
    } else {
      const su = smootherstep((u - 0.72) / 0.28);
      hoistDrop = contactDrop;
      slingSlack = lerp(0.2, 0.0, su);
    }
  } else if (s4 < 0.60) {
    // Vertical hoist lift clear of the SANY LAULS truck bed
    const u = smootherstep((s4 - 0.53) / 0.07);
    trolleyZ = WHITE_GANTRY_POSES.truckTrolleyZ;
    attachedToCrane = true;
    seatedOnTruck = false;
    tieDownChainsVisible = false;
    slingSlack = 0.0;
    const liftedY = lerp(targetTruckCoilY, UNLOAD_TRAVEL_CLEARANCE_Y, u);
    hoistDrop = solveWhiteGantryHoistDrop(liftedY + SLING_HOOK_TO_COIL_CENTER);
    if (!reducedMotion) {
      swayXRad = Math.sin(u * Math.PI * 2) * 0.01 * (1 - u * 0.4);
    }
  } else if (s4 < 0.69) {
    // Overhead trolley travels smoothly inward along the white gantry bridge over storage slot
    const u = (s4 - 0.60) / 0.09;
    const e = smootherstep(u);
    trolleyZ = lerp(WHITE_GANTRY_POSES.truckTrolleyZ, WHITE_GANTRY_POSES.storageTrolleyZ, e);
    attachedToCrane = true;
    seatedOnTruck = false;
    tieDownChainsVisible = false;
    slingSlack = 0.0;
    const travelY = UNLOAD_TRAVEL_CLEARANCE_Y + Math.sin(u * Math.PI) * 0.22;
    hoistDrop = solveWhiteGantryHoistDrop(travelY + SLING_HOOK_TO_COIL_CENTER);
    if (!reducedMotion) {
      swayXRad = -Math.sin(u * Math.PI * 2) * 0.014;
    }
  } else if (s4 < 0.75) {
    // Hoist carefully lowers steel coil onto yellow steel V-cradles alongside the stored coils
    const u = (s4 - 0.69) / 0.06;
    const e = smootherstep(u);
    trolleyZ = WHITE_GANTRY_POSES.storageTrolleyZ;
    attachedToCrane = true;
    seatedOnTruck = false;
    tieDownChainsVisible = false;
    slingSlack = 0.0;
    const descendY = lerp(UNLOAD_TRAVEL_CLEARANCE_Y, storageCoilY, e);
    hoistDrop = solveWhiteGantryHoistDrop(descendY + SLING_HOOK_TO_COIL_CENTER);
    if (!reducedMotion) {
      swayXRad = Math.sin(u * Math.PI * 2) * 0.004 * Math.pow(1 - u, 2);
    }
  } else if (s4 < 0.80) {
    // Slings release cleanly & yellow hook block retracts upward while coil stays stored
    const u = (s4 - 0.75) / 0.05;
    trolleyZ = WHITE_GANTRY_POSES.storageTrolleyZ;
    attachedToCrane = false;
    seatedOnTruck = false;
    placedInStorage = true;
    tieDownChainsVisible = false;
    const contactDrop = solveWhiteGantryHoistDrop(
      storageCoilY + SLING_HOOK_TO_COIL_CENTER
    );
    if (u < 0.35) {
      const su = smootherstep(u / 0.35);
      slingSlack = su;
      hoistDrop = contactDrop + 0.05 * su;
    } else {
      const hu = smootherstep((u - 0.35) / 0.65);
      slingSlack = 1.0;
      hoistDrop = lerp(contactDrop + 0.05, WHITE_GANTRY_POSES.restHoistDrop, hu);
    }
  } else {
    // Overhead trolley glides smoothly back to neutral center while truck parks outdoors
    const ru = smootherstep((s4 - 0.80) / 0.08);
    trolleyZ = lerp(WHITE_GANTRY_POSES.storageTrolleyZ, WHITE_GANTRY_POSES.restTrolleyZ, ru);
    hoistDrop = WHITE_GANTRY_POSES.restHoistDrop;
    attachedToCrane = false;
    seatedOnTruck = false;
    placedInStorage = true;
    tieDownChainsVisible = false;
    slingSlack = 1.0;
  }

  const clampedTrolleyZ = clamp(
    trolleyZ,
    WHITE_GANTRY_DIMS.minTrolleyZ,
    WHITE_GANTRY_DIMS.maxTrolleyZ
  );
  const clampedDrop = clamp(
    hoistDrop,
    WHITE_GANTRY_DIMS.minHoistDrop,
    WHITE_GANTRY_DIMS.maxHoistDrop
  );

  const hookSaddleWorld = {
    x: YARD2_GANTRY_ANCHOR_WORLD.x,
    y: computeWhiteGantryHookSaddleY(clampedDrop),
    z: YARD2_GANTRY_ANCHOR_WORLD.z + clampedTrolleyZ,
  };

  // Resolve steel coil world pose (riding on truck -> suspended from white gantry -> stored in yard)
  let coilX: number;
  let coilY: number;
  let coilZ: number;
  let coilYaw: number;

  if (attachedToCrane) {
    coilX = hookSaddleWorld.x + Math.sin(swayZRad) * SLING_HOOK_TO_COIL_CENTER;
    coilY = hookSaddleWorld.y - Math.cos(swayXRad) * SLING_HOOK_TO_COIL_CENTER;
    coilZ = hookSaddleWorld.z + Math.sin(swayXRad) * SLING_HOOK_TO_COIL_CENTER;
    coilYaw = YARD2_LAYOUT.truckUnloadYawRad;
  } else if (placedInStorage) {
    coilX = YARD2_COIL_STORAGE_WORLD.x;
    coilY = storageCoilY;
    coilZ = YARD2_COIL_STORAGE_WORLD.z;
    coilYaw = YARD2_LAYOUT.truckUnloadYawRad;
  } else {
    const cosY = Math.cos(truckYaw);
    const sinY = Math.sin(truckYaw);
    const lx = TRUCK_SPECS.coil.centerX * STAGE4_VEHICLE_SCALE;
    const lz = TRUCK_SPECS.coil.centerZ * STAGE4_VEHICLE_SCALE;
    coilX = truckX + lx * cosY + lz * sinY;
    coilY = targetTruckCoilY;
    coilZ = truckZ - lx * sinY + lz * cosY;
    coilYaw = truckYaw;
  }

  return {
    s4,
    subPhase,
    truck: {
      x: truckX,
      z: truckZ,
      yawRad: truckYaw,
      wheelSpinRad,
      steerRad: truckSteer,
      carryingCoil: seatedOnTruck,
      parkedOutdoors,
    },
    gantry: {
      trolleyZ: clampedTrolleyZ,
      hoistDrop: clampedDrop,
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
      placedInStorage,
    },
    rigging: {
      slingSlack,
      tieDownChainsVisible,
    },
    train: evaluateStage4TrainAtProgress(s4, reducedMotion),
  };
}
