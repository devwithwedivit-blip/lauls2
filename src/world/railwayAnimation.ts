import * as THREE from 'three';
import { TRAIN_SHADOW_URL, TRAIN_SPRITE_URL } from '../utils/optimizedMediaKeys';
import {
  ENV_IMAGE_CONFIG,
  ISO_COS_ELEV,
  ISO_SIN_ELEV,
  INV_SQRT2,
  imagePixelToWorldGround,
} from './isoProjection';

/**
 * Existing Git repository train asset specifications (from `train/train.js` & `train/assets/`).
 * Reused across both Train A (incoming) and Train B (outgoing) with zero model duplication.
 */
export const GIT_TRAIN_ASSET = {
  spriteUrl: TRAIN_SPRITE_URL,
  shadowUrl: TRAIN_SHADOW_URL,
  spriteWidthPx: 1100,
  spriteHeightPx: 639,
  shadowWidthPx: 1240,
  shadowHeightPx: 779,
  /** Exact heading of the pre-rendered isometric locomotive inside train.webp (from train/train.js) */
  headingDeg: -152.3,
  /** Shadow offset & opacity calibrated from train/train.js */
  shadowDxPx: 6,
  shadowDyPx: 10,
  shadowAlpha: 0.78,
  /**
   * Sprite scale in 1941x810 environment-image pixels so each container wagon matches the
   * exact physical proportions (~72px length) of the parked rail containers on Track 1.
   */
  imageScale: 0.62,
  /**
   * Exact vertical lift (image-px along screen +Y) calibrated from train.png pixel scan
   * (wheel bottoms sit +53.5px below center in native 1100x639 -> +33.2px at 0.62 scale,
   * lifted 30px so bogie wheels seat solidly onto the steel rail heads).
   */
  wheelContactLiftPx: 30,
} as const;

export const TRAIN_WORLD_SIZE = {
  bodyWidth:
    (GIT_TRAIN_ASSET.spriteWidthPx * GIT_TRAIN_ASSET.imageScale) /
    ENV_IMAGE_CONFIG.imagePixelsPerMeter,
  bodyHeight:
    (GIT_TRAIN_ASSET.spriteHeightPx * GIT_TRAIN_ASSET.imageScale) /
    ENV_IMAGE_CONFIG.imagePixelsPerMeter,
  shadowWidth:
    (GIT_TRAIN_ASSET.shadowWidthPx * GIT_TRAIN_ASSET.imageScale) /
    ENV_IMAGE_CONFIG.imagePixelsPerMeter,
  shadowHeight:
    (GIT_TRAIN_ASSET.shadowHeightPx * GIT_TRAIN_ASSET.imageScale) /
    ENV_IMAGE_CONFIG.imagePixelsPerMeter,
  shadowOffsetRight:
    (GIT_TRAIN_ASSET.shadowDxPx * GIT_TRAIN_ASSET.imageScale) /
    ENV_IMAGE_CONFIG.imagePixelsPerMeter,
  shadowOffsetDown:
    (GIT_TRAIN_ASSET.shadowDyPx * GIT_TRAIN_ASSET.imageScale) /
    ENV_IMAGE_CONFIG.imagePixelsPerMeter,
  bodyLiftUp:
    GIT_TRAIN_ASSET.wheelContactLiftPx / ENV_IMAGE_CONFIG.imagePixelsPerMeter,
} as const;

/**
 * Pixel-calibrated railway track centerlines measured directly on the empty parallel tracks
 * of `Isometric_Industrial_Logistics_Complex_0759c874.png` (1941x810):
 *  - Track 1 (occupied in image by static parked train) -> untouched
 *  - Track 2 (empty buffer lane between Track 1 and Train A)
 *  - Track 3 (empty): Train A — Incoming train from far bottom-right corner to yard endpoint
 *  - Track 4 (empty buffer lane between Train A and Train B)
 *  - Track 5 (empty): Train B — Outgoing train reversing from yard endpoint to far bottom-right corner
 */
function buildTrackSpline(imgPoints: [number, number][]): THREE.CatmullRomCurve3 {
  const worldPts = imgPoints.map(([ix, iy]) => {
    const g = imagePixelToWorldGround(ix, iy);
    return new THREE.Vector3(g.x, 0, g.z);
  });
  return new THREE.CatmullRomCurve3(worldPts, false, 'centripetal', 0.25);
}

/**
 * Track 3 spline (Train A: u=0 is far off-screen bottom-right corner, u=1 is yard stop endpoint).
 * Measured rail centerline: (1200, 431) -> (1500, 591) -> (1800, 752), slope = 0.535.
 */
export const TRAIN_A_CURVE = buildTrackSpline([
  [2295, 1017], // Off-screen far corner entry
  [1910, 811],  // Entering right/bottom edge of yard
  [1680, 688],  // Mid-yard straight
  [1468, 574],  // Designated yard endpoint stop
]);

/**
 * Track 5 spline (Train B: u=0 is upper-left yard endpoint, u=1 is far off-screen bottom-right corner).
 * Measured rail centerline: (1200, 360) -> (1500, 520) -> (1800, 681), slope = 0.535.
 */
export const TRAIN_B_CURVE = buildTrackSpline([
  [1528, 535],  // Designated yard departure start
  [1750, 654],  // Mid-yard outbound
  [1990, 783],  // Exiting right edge of yard
  [2355, 978],  // Fully exited past far corner
]);

/** Asynchronous coprime durations so Train A and Train B never move in artificial lockstep */
export const TRAIN_TIMING = {
  trainADurationSec: 28,
  trainAInitialPhase: 0.16,
  trainBDurationSec: 34,
  trainBInitialPhase: 0.20,
} as const;

export type TrainMotionPhase = 'entering' | 'stopped' | 'exiting' | 'offscreen';

export interface TrainPoseState {
  id: 'trainA' | 'trainB';
  /** Spline parameter u in [0, 1] */
  splineU: number;
  /** World-space rail centerline position from THREE.CatmullRomCurve3.getPointAt(u) */
  position: THREE.Vector3;
  /** World-space forward locomotive tangent (pointing up-left along rails) */
  tangent: THREE.Vector3;
  /** Screen-plane alignment rotation (radians) derived from projected spline tangent */
  inPlaneRotationRad: number;
  /** Normalized instantaneous speed magnitude [0..1] */
  speedNorm: number;
  motionPhase: TrainMotionPhase;
  visible: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Quintic smootherstep for gentle acceleration & smooth deceleration with zero jerk */
function smootherstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** Derivative of quintic smootherstep for velocity telemetry */
function smootherstepDerivative(t: number): number {
  const x = clamp(t, 0, 1);
  return 30 * x * x * (1 - x) * (1 - x);
}

/**
 * Computes exact screen-plane rotation (radians) to align the pre-rendered locomotive sprite
 * (native heading = -152.3 deg in canvas Y-down coordinates) onto the 3D spline's forward tangent.
 */
export function computeTrainInPlaneRotation(forwardTangent: THREE.Vector3): number {
  // Camera right vector R = (1/sqrt(2), 0, -1/sqrt(2))
  const screenDx = (forwardTangent.x - forwardTangent.z) * INV_SQRT2;
  // Camera screen-down Y-axis = -U = (sin(e)/sqrt(2), -cos(e), sin(e)/sqrt(2))
  const screenDy =
    (forwardTangent.x + forwardTangent.z) * (ISO_SIN_ELEV * INV_SQRT2) -
    forwardTangent.y * ISO_COS_ELEV;

  // Angle of track forward vector in screen-down coordinates (matching train/train.js convention)
  const trackAngleDownRad = Math.atan2(screenDy, screenDx);
  const spriteNativeRad = (GIT_TRAIN_ASSET.headingDeg * Math.PI) / 180;
  // In Three.js camera-local XY (+Y up), CCW rotation negates screen-down CW delta
  let delta = -(trackAngleDownRad - spriteNativeRad);
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

/**
 * Evaluates Train A (Incoming on Track 3) at normalized loop phase [0, 1).
 *  - 0.00..0.44: Smooth acceleration from far corner -> deceleration to natural stop at yard endpoint
 *  - 0.44..0.68: Parked naturally at yard endpoint (unloading/staging dwell)
 *  - 0.68..0.94: Smooth reverse pull-out back off-screen (zero teleportation)
 *  - 0.94..1.00: Brief interval off-screen before next incoming arrival
 */
export function evaluateTrainAAtPhase(rawPhase: number): TrainPoseState {
  const phase = ((rawPhase % 1) + 1) % 1;
  let u: number;
  let speedNorm = 0;
  let motionPhase: TrainMotionPhase;
  let visible = true;

  if (phase < 0.44) {
    const t = phase / 0.44;
    // Slight front-loaded acceleration with long realistic braking tail into the yard stop
    const shaped = Math.pow(t, 0.92);
    u = smootherstep(shaped);
    speedNorm = clamp(smootherstepDerivative(shaped) / 1.875, 0, 1);
    motionPhase = 'entering';
  } else if (phase < 0.68) {
    u = 1.0;
    speedNorm = 0;
    motionPhase = 'stopped';
  } else if (phase < 0.94) {
    const t = (phase - 0.68) / 0.26;
    u = 1.0 - smootherstep(t);
    speedNorm = clamp(smootherstepDerivative(t) / 1.875, 0, 1);
    motionPhase = 'exiting';
  } else {
    u = 0.0;
    speedNorm = 0;
    motionPhase = 'offscreen';
    visible = false;
  }

  const position = TRAIN_A_CURVE.getPointAt(clamp(u, 0, 1));
  // Along TRAIN_A_CURVE, u increases toward the upper-left yard endpoint (locomotive forward direction)
  const tangent = TRAIN_A_CURVE.getTangentAt(clamp(u, 0, 1)).normalize();
  const inPlaneRotationRad = computeTrainInPlaneRotation(tangent);

  return {
    id: 'trainA',
    splineU: u,
    position,
    tangent,
    inPlaneRotationRad,
    speedNorm,
    motionPhase,
    visible,
  };
}

/**
 * Evaluates Train B (Outgoing on Track 5) at normalized loop phase [0, 1).
 *  - 0.00..0.14: Brief ready dwell parked at upper-left yard endpoint
 *  - 0.14..0.56: Smooth acceleration moving backwards down Track 5 -> exits naturally past far corner
 *  - 0.56..0.66: Off-screen interval between movements
 *  - 0.66..1.00: Smooth positioning return from far corner back into yard endpoint (zero teleportation)
 */
export function evaluateTrainBAtPhase(rawPhase: number): TrainPoseState {
  const phase = ((rawPhase % 1) + 1) % 1;
  let u: number;
  let speedNorm = 0;
  let motionPhase: TrainMotionPhase;
  let visible = true;

  if (phase < 0.14) {
    u = 0.0;
    speedNorm = 0;
    motionPhase = 'stopped';
  } else if (phase < 0.56) {
    const t = (phase - 0.14) / 0.42;
    // Heavy locomotive gradually builds momentum reversing out of the yard
    const shaped = Math.pow(t, 1.08);
    u = smootherstep(shaped);
    speedNorm = clamp(smootherstepDerivative(shaped) / 1.875, 0, 1);
    motionPhase = 'exiting';
  } else if (phase < 0.66) {
    u = 1.0;
    speedNorm = 0;
    motionPhase = 'offscreen';
    visible = false;
  } else {
    const t = (phase - 0.66) / 0.34;
    u = 1.0 - smootherstep(t);
    speedNorm = clamp(smootherstepDerivative(t) / 1.875, 0, 1);
    motionPhase = 'entering';
  }

  const position = TRAIN_B_CURVE.getPointAt(clamp(u, 0, 1));
  // Along TRAIN_B_CURVE, u increases down-right (reverse travel), so locomotive forward direction is -tangent
  const tangent = TRAIN_B_CURVE.getTangentAt(clamp(u, 0, 1)).negate().normalize();
  const inPlaneRotationRad = computeTrainInPlaneRotation(tangent);

  return {
    id: 'trainB',
    splineU: u,
    position,
    tangent,
    inPlaneRotationRad,
    speedNorm,
    motionPhase,
    visible,
  };
}
