import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CRANE_PICKUP_POSE,
  CRANE_TRUCK_POSE,
  STAGE4_START_PROGRESS,
  TRUCK_COIL_SEAT_WORLD_X,
  TRUCK_COIL_SEAT_WORLD_Z,
  VEHICLE_VISUAL_SCALE,
  YARD_LAYOUT,
  buildIsoCameraState,
  evaluateStoryAtProgress,
} from './storyTimeline';
import { YARD2_COIL_STORAGE_WORLD, YARD2_LAYOUT } from './stage4Layout';
import { computeStage4EnvironmentImageRect, worldToScreen } from './isoProjection';
import { TRUCK_SPECS } from '../truck/specs';

test('crane reach solver keeps both pickup coil and parked truck bed within valid trolley bounds', () => {
  assert.ok(CRANE_PICKUP_POSE.trolleyRatio > 0.14 && CRANE_PICKUP_POSE.trolleyRatio < 0.90);
  assert.ok(CRANE_TRUCK_POSE.trolleyRatio > 0.14 && CRANE_TRUCK_POSE.trolleyRatio < 0.90);
});

test('4-stage cinematic scroll timeline executes Location 1 loading and Stage 4 white gantry unloading & outdoor parking', () => {
  const start = evaluateStoryAtProgress(0.0);
  const midDrive = evaluateStoryAtProgress(0.10);
  const parked = evaluateStoryAtProgress(0.19);
  const hookContact = evaluateStoryAtProgress(0.285);
  const midLift = evaluateStoryAtProgress(0.36);
  const seated = evaluateStoryAtProgress(0.46);
  const y1Departed = evaluateStoryAtProgress(0.54);
  const s4Unloading = evaluateStoryAtProgress(0.84);
  const s4Complete = evaluateStoryAtProgress(0.98);

  // Stage 1: Warehouse Intro + Truck arrives along warehouse curve
  assert.equal(start.phase, 'warehouseIntro');
  assert.equal(start.activeLocation, 'yard1');
  assert.ok(midDrive.truck.wheelSpinRad > start.truck.wheelSpinRad);
  assert.ok(Math.abs(midDrive.truck.steerRad) > 0.01);
  assert.ok(Math.abs(parked.truck.x - YARD_LAYOUT.truckParkX) < 1e-3);
  assert.ok(Math.abs(parked.truck.z - YARD_LAYOUT.truckParkZ) < 1e-3);
  assert.equal(parked.truck.carryingCoil, false);

  // Stage 2: Logistics Overview -> Crane aligns over coil, lifts and swings over truck
  assert.ok(
    Math.hypot(
      hookContact.crane.hookSaddleWorld.x - YARD_LAYOUT.coilPickupX,
      hookContact.crane.hookSaddleWorld.z - YARD_LAYOUT.coilPickupZ
    ) < 0.05
  );
  assert.ok(
    Math.abs(
      hookContact.crane.hookSaddleWorld.y -
        (hookContact.coil.y + 1.65 * VEHICLE_VISUAL_SCALE)
    ) < 0.03
  );
  assert.equal(midLift.coil.attachedToCrane, true);
  assert.ok(midLift.coil.y > 5.0);

  // Stage 3: Loading & Transport -> Coil seats on truck bed, then loaded truck exits Location 1
  assert.equal(seated.phase, 'loadingTransport');
  assert.equal(seated.coil.seatedOnTruck, true);
  assert.ok(Math.abs(seated.coil.x - TRUCK_COIL_SEAT_WORLD_X) < 1e-2);
  assert.ok(Math.abs(seated.coil.z - TRUCK_COIL_SEAT_WORLD_Z) < 1e-2);

  assert.equal(y1Departed.truck.carryingCoil, true);
  assert.equal(y1Departed.rigging.tieDownChainsVisible, true);
  const cosY = Math.cos(y1Departed.truck.yawRad);
  const sinY = Math.sin(y1Departed.truck.yawRad);
  const expectedCoilX =
    y1Departed.truck.x + TRUCK_SPECS.coil.centerX * VEHICLE_VISUAL_SCALE * cosY;
  const expectedCoilZ =
    y1Departed.truck.z - TRUCK_SPECS.coil.centerX * VEHICLE_VISUAL_SCALE * sinY;
  assert.ok(Math.abs(y1Departed.coil.x - expectedCoilX) < 1e-4);
  assert.ok(Math.abs(y1Departed.coil.z - expectedCoilZ) < 1e-4);

  // Stage 4: Outbound Departure -> White Gantry Crane unloading & open outdoor parking
  assert.equal(s4Unloading.phase, 'outboundDeparture');
  assert.equal(s4Unloading.activeLocation, 'yard2');
  assert.equal(s4Unloading.stage4.coil.attachedToCrane, true);

  assert.equal(s4Complete.phase, 'outboundDeparture');
  assert.equal(s4Complete.activeLocation, 'yard2');
  assert.equal(s4Complete.stage4.coil.placedInStorage, true);
  assert.ok(Math.abs(s4Complete.stage4.coil.x - YARD2_COIL_STORAGE_WORLD.x) < 1e-3);
  assert.ok(Math.abs(s4Complete.stage4.coil.z - YARD2_COIL_STORAGE_WORLD.z) < 1e-3);
  assert.equal(s4Complete.stage4.truck.parkedOutdoors, true);
  assert.ok(Math.abs(s4Complete.stage4.truck.x - YARD2_LAYOUT.outdoorParkWorldX) < 1e-3);
});

test('Stage 4 pushes camera smoothly from wide yard view to center loaded truck + coil, then tracks toward unloading bay', () => {
  const s4ToProgress = (s4: number) =>
    STAGE4_START_PROGRESS + s4 * (1 - STAGE4_START_PROGRESS);

  // Wide yard view before first scroll push-in
  const wideFrame = evaluateStoryAtProgress(s4ToProgress(0.12));
  const wideCam = buildIsoCameraState(wideFrame, 1440, 900);

  // Framed closeup after first scroll push-in (s4 = 0.26)
  const framed = evaluateStoryAtProgress(s4ToProgress(0.26));
  const framedCam = buildIsoCameraState(framed, 1440, 900);
  const truckScreenAtFrame = worldToScreen(
    framed.stage4.truck.x,
    0,
    framed.stage4.truck.z,
    framedCam
  );
  const coilScreenAtFrame = worldToScreen(
    framed.stage4.coil.x,
    framed.stage4.coil.y,
    framed.stage4.coil.z,
    framedCam
  );

  // Pushes in monotonically without sudden jump
  assert.ok(
    framedCam.pixelsPerMeter > wideCam.pixelsPerMeter * 2.0,
    'camera pushes cleanly in from wide yard view'
  );
  // Both truck and carried steel coil sit centered in the 1440x900 viewport
  assert.ok(Math.abs(truckScreenAtFrame.x - 720) < 40);
  assert.ok(Math.abs(truckScreenAtFrame.y - 450) < 40);
  assert.ok(Math.abs(coilScreenAtFrame.x - 720) < 40);
  assert.ok(Math.abs(coilScreenAtFrame.y - 450) < 40);

  // During drive along curve (s4 = 0.32), camera tracks the moving truck & coil near screen center
  const tracking = evaluateStoryAtProgress(s4ToProgress(0.32));
  const trackingCam = buildIsoCameraState(tracking, 1440, 900);
  const truckScreenTrack = worldToScreen(
    tracking.stage4.truck.x,
    0,
    tracking.stage4.truck.z,
    trackingCam
  );
  assert.ok(tracking.stage4.truck.wheelSpinRad > framed.stage4.truck.wheelSpinRad);
  assert.ok(Math.abs(truckScreenTrack.x - 720) < 40);
  assert.ok(Math.abs(truckScreenTrack.y - 450) < 40);

  // Smooth zoom/pan continuity across fine steps (no sudden zoom or cut)
  let prevPpm = wideCam.pixelsPerMeter;
  for (let i = 1; i <= 20; i++) {
    const f = evaluateStoryAtProgress(s4ToProgress(0.12 + (i / 20) * 0.32));
    const c = buildIsoCameraState(f, 1440, 900);
    assert.ok(
      Math.abs(c.pixelsPerMeter - prevPpm) < 2.3,
      `zoom step too abrupt at step ${i}: ${prevPpm} -> ${c.pixelsPerMeter}`
    );
    prevPpm = c.pixelsPerMeter;
  }
});

test('Stage 4 final wide camera frames 100% of the reference industrial yard without cropping', () => {
  const endFrame = evaluateStoryAtProgress(0.98);
  const endCam = buildIsoCameraState(endFrame, 1440, 900);
  const rect = computeStage4EnvironmentImageRect(endCam);

  assert.ok(rect.x >= -1 && rect.y >= -1, 'Stage 4 overview never crops top or left edge');
  assert.ok(
    rect.x + rect.width <= 1441 && rect.y + rect.height <= 901,
    'Stage 4 overview fits entire 1855x848 industrial yard cleanly inside viewport'
  );
});

test('scrolling backward is strictly reversible with zero hysteresis', () => {
  const pts = [0.0, 0.10, 0.24, 0.38, 0.52, 0.68, 0.84, 0.98];
  const fwd = pts.map((p) => evaluateStoryAtProgress(p));
  const rev = [...pts].reverse().map((p) => evaluateStoryAtProgress(p)).reverse();
  for (let i = 0; i < pts.length; i++) {
    assert.deepEqual(fwd[i], rev[i]);
  }
});

test('reduced-motion mode zeroes dynamic pendulum sway in both Location 1 and Stage 4', () => {
  const y1Motion = evaluateStoryAtProgress(0.36, 0, false);
  const y1Reduced = evaluateStoryAtProgress(0.36, 0, true);
  assert.ok(Math.abs(y1Motion.coil.swayZRad) > 0.001);
  assert.equal(y1Reduced.coil.swayZRad, 0);

  const s4Motion = evaluateStoryAtProgress(0.84, 0, false);
  const s4Reduced = evaluateStoryAtProgress(0.84, 0, true);
  assert.ok(Math.abs(s4Motion.stage4.coil.swayXRad) > 0.001);
  assert.equal(s4Reduced.stage4.coil.swayXRad, 0);
});
