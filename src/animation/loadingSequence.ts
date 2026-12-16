import { CRANE_DIMS, computeHookKinematics } from '../crane/craneSpecs';
import { TRUCK_SPECS } from '../truck/specs';

export type LoadingStepId = 1 | 2 | 3 | 4 | 5;

export interface LoadingStepMeta {
  id: LoadingStepId;
  title: string;
  subtitle: string;
  startTime: number;
  endTime: number;
}

export const TOTAL_DURATION_SEC = 18.0;

export const LOADING_STEPS: LoadingStepMeta[] = [
  {
    id: 1,
    title: 'Initial Position',
    subtitle: 'Coil suspended from crane hook beside SANY truck',
    startTime: 0.0,
    endTime: 1.8,
  },
  {
    id: 2,
    title: 'Vertical Lifting',
    subtitle: 'Hoisting steel coil clear of truck height',
    startTime: 1.8,
    endTime: 5.4,
  },
  {
    id: 3,
    title: 'Horizontal Movement',
    subtitle: 'Trolley travelling along jib toward rear flatbed',
    startTime: 5.4,
    endTime: 11.4,
  },
  {
    id: 4,
    title: 'Precision Lowering',
    subtitle: 'Lowering coil onto flatbed V-cradle saddles',
    startTime: 11.4,
    endTime: 15.0,
  },
  {
    id: 5,
    title: 'Final Placement & Release',
    subtitle: 'Coil seated on flatbed; hook & rigging released',
    startTime: 15.0,
    endTime: 18.0,
  },
];

export const TRUCK_WORLD_X = 18.0;
export const TRUCK_WORLD_Z = 0.0;

/** Distance from forged hook saddle (throat) down to the steel coil geometric center when suspended */
export const SLING_HOOK_TO_COIL_CENTER = 1.65;

/** Vertical offset from hookBlockTopY down to forged hook saddle */
export const HOOK_BLOCK_TO_SADDLE = 1.94;

const PICKUP_TROLLEY_RATIO = 0.24;
const COIL_START_Y = 2.45;
const COIL_TRAVEL_Y = 6.40;

/** Compute exact trolleyRatio whose world X equals targetX at slewDeg = 0 */
function trolleyRatioForWorldX(targetX: number): number {
  const rad = (CRANE_DIMS.mainJib.pitchDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  // getJibLocalPoint(dist, -0.06, 0).x = rootX + dist * cos - (-0.06) * sin
  const dist = (targetX - CRANE_DIMS.mainJib.rootX - 0.06 * sin) / cos;
  return dist / CRANE_DIMS.mainJib.length;
}

export const TARGET_COIL_WORLD_X = TRUCK_WORLD_X + TRUCK_SPECS.coil.centerX; // 18.0 - 1.94 = 16.06m
export const TARGET_TROLLEY_RATIO = trolleyRatioForWorldX(TARGET_COIL_WORLD_X);

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** Quintic smoothstep for heavy industrial inertia (zero jerk at start/end) */
function smootherstep(t: number): number {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** Derivative of smootherstep, peaked at t=0.5 (1.875) */
function smootherstepDeriv(t: number): number {
  const x = clamp01(t);
  return 30 * x * x * (1 - x) * (1 - x);
}

export interface LoadingFrameState {
  timeSec: number;
  progress: number;
  step: LoadingStepMeta;
  slewDeg: number;
  trolleyRatio: number;
  hookDrop: number;
  hookSaddleWorld: { x: number; y: number; z: number };
  coilWorld: { x: number; y: number; z: number };
  coilSwayZRad: number;
  coilSwayXRad: number;
  isAttached: boolean;
  slingSlack: number; // 0 = taut, 1 = released/slack
  tieDownChainsVisible: boolean;
}

export function evaluateLoadingSequence(
  timeSecInput: number,
  truckGroundOffsetY = 0
): LoadingFrameState {
  const timeSec = Math.max(0, Math.min(TOTAL_DURATION_SEC, timeSecInput));
  const progress = timeSec / TOTAL_DURATION_SEC;

  const targetCoilY = TRUCK_SPECS.coil.centerY + truckGroundOffsetY;

  let trolleyRatio = PICKUP_TROLLEY_RATIO;
  let coilCenterY = COIL_START_Y;
  let coilSwayZRad = 0;
  let coilSwayXRad = 0;
  let isAttached = true;
  let slingSlack = 0;
  let extraHookRaise = 0;
  let tieDownChainsVisible = false;

  const step =
    LOADING_STEPS.find((s) => timeSec >= s.startTime && timeSec < s.endTime) ??
    LOADING_STEPS[LOADING_STEPS.length - 1];

  if (timeSec < 1.8) {
    // STEP 1: Initial Position (suspended steady)
    trolleyRatio = PICKUP_TROLLEY_RATIO;
    coilCenterY = COIL_START_Y;
    coilSwayZRad = Math.sin(timeSec * 1.4) * 0.003;
  } else if (timeSec < 5.4) {
    // STEP 2: Vertical Lifting
    const u = (timeSec - 1.8) / (5.4 - 1.8);
    const e = smootherstep(u);
    trolleyRatio = PICKUP_TROLLEY_RATIO;
    coilCenterY = COIL_START_Y + (COIL_TRAVEL_Y - COIL_START_Y) * e;
    // Subtle heavy-mass cable tension micro-damping on liftoff
    coilSwayZRad = Math.sin(u * Math.PI * 2) * 0.005 * (1 - u);
  } else if (timeSec < 11.4) {
    // STEP 3: Horizontal Movement along main jib
    const u = (timeSec - 5.4) / (11.4 - 5.4);
    const e = smootherstep(u);
    trolleyRatio = PICKUP_TROLLEY_RATIO + (TARGET_TROLLEY_RATIO - PICKUP_TROLLEY_RATIO) * e;
    coilCenterY = COIL_TRAVEL_Y;

    // Realistic heavy-load pendulum lag behind trolley acceleration/deceleration
    // Positive trolley motion (+X) -> negative Z rotation lags behind (+X) -> positive Z-rotation?
    // Wait: rotating around +Z by +theta swings bottom (-Y) toward +X! So lag behind +X accel is -theta.
    const accelProxy =
      (smootherstepDeriv(Math.min(1, u + 0.02)) - smootherstepDeriv(Math.max(0, u - 0.02))) *
      12.0;
    const damped = Math.max(-1, Math.min(1, accelProxy));
    coilSwayZRad = -damped * 0.024 * Math.sin(u * Math.PI);
    coilSwayXRad = Math.sin(u * Math.PI * 3) * 0.004 * (1 - u);
  } else if (timeSec < 15.0) {
    // STEP 4: Precision Lowering onto truck V-cradle
    const u = (timeSec - 11.4) / (15.0 - 11.4);
    const e = smootherstep(u);
    trolleyRatio = TARGET_TROLLEY_RATIO;
    coilCenterY = COIL_TRAVEL_Y + (targetCoilY - COIL_TRAVEL_Y) * e;
    // Residual micro-sway damps to absolute zero before cradle contact
    coilSwayZRad = Math.sin(u * Math.PI * 2) * 0.004 * Math.pow(1 - u, 2);
  } else {
    // STEP 5: Final Placement & Hook Release
    const u = (timeSec - 15.0) / (TOTAL_DURATION_SEC - 15.0);
    trolleyRatio = TARGET_TROLLEY_RATIO;
    coilCenterY = targetCoilY;
    isAttached = false;

    if (u < 0.28) {
      // Initial slacken & unhook
      const su = smootherstep(u / 0.28);
      slingSlack = su;
      extraHookRaise = -0.08 * su;
    } else {
      // Smoothly hoist hook + spreader clear of the seated coil
      const hu = smootherstep((u - 0.28) / 0.72);
      slingSlack = 1.0;
      extraHookRaise = -0.08 + 2.15 * hu;
      if (hu > 0.55) {
        tieDownChainsVisible = true;
      }
    }
  }

  // Solve crane hookDrop so hookSaddleY = coilCenterY + SLING_HOOK_TO_COIL_CENTER + extraHookRaise
  const baseKin = computeHookKinematics(trolleyRatio, CRANE_DIMS.hoist.minHookDrop);
  const desiredHookSaddleY = coilCenterY + SLING_HOOK_TO_COIL_CENTER + extraHookRaise;
  const desiredHookBlockTopY = desiredHookSaddleY + HOOK_BLOCK_TO_SADDLE;
  const requestedDrop = baseKin.sheaveExitY - desiredHookBlockTopY;
  const finalKin = computeHookKinematics(trolleyRatio, requestedDrop);

  const hookSaddleWorld = {
    x: finalKin.trolley.x,
    y: finalKin.hookBlockTopY - HOOK_BLOCK_TO_SADDLE,
    z: finalKin.trolley.z,
  };

  // When attached, coil hangs directly below hook saddle with realistic pendulum offset
  let coilWorldX = hookSaddleWorld.x;
  let coilWorldY = coilCenterY;
  const coilWorldZ = hookSaddleWorld.z;

  if (isAttached) {
    // Small horizontal pendulum offset consistent with sway angle
    coilWorldX = hookSaddleWorld.x + Math.sin(coilSwayZRad) * SLING_HOOK_TO_COIL_CENTER;
    coilWorldY =
      hookSaddleWorld.y - Math.cos(coilSwayZRad) * SLING_HOOK_TO_COIL_CENTER;
  } else {
    coilWorldX = TARGET_COIL_WORLD_X;
    coilWorldY = targetCoilY;
  }

  return {
    timeSec,
    progress,
    step,
    slewDeg: 0,
    trolleyRatio,
    hookDrop: finalKin.effectiveDrop,
    hookSaddleWorld,
    coilWorld: { x: coilWorldX, y: coilWorldY, z: coilWorldZ },
    coilSwayZRad,
    coilSwayXRad,
    isAttached,
    slingSlack,
    tieDownChainsVisible,
  };
}
