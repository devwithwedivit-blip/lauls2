import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAGE4_RAIL_SAFE_U,
  STAGE4_RAIL_TRACK_BOUNDS,
  WHITE_GANTRY_POSES,
  YARD2_COIL_STORAGE_WORLD,
  YARD2_LAYOUT,
  evaluateStage4AtLocalProgress,
  evaluateStage4TrainAtProgress,
} from './stage4Layout';
import { WHITE_GANTRY_DIMS } from './buildWhiteGantryCrane';

test('White Industrial Gantry Crane trolley reaches both parked truck coil and storage slot within valid girder limits', () => {
  assert.ok(
    WHITE_GANTRY_POSES.truckTrolleyZ >= WHITE_GANTRY_DIMS.minTrolleyZ &&
      WHITE_GANTRY_POSES.truckTrolleyZ <= WHITE_GANTRY_DIMS.maxTrolleyZ,
    `Truck trolley Z out of bounds: ${WHITE_GANTRY_POSES.truckTrolleyZ}`
  );
  assert.ok(
    WHITE_GANTRY_POSES.storageTrolleyZ >= WHITE_GANTRY_DIMS.minTrolleyZ &&
      WHITE_GANTRY_POSES.storageTrolleyZ <= WHITE_GANTRY_DIMS.maxTrolleyZ,
    `Storage trolley Z out of bounds: ${WHITE_GANTRY_POSES.storageTrolleyZ}`
  );
  // Truck sits cleanly on the road cantilever side (-Z) clear of the north portal leg!
  assert.ok(
    WHITE_GANTRY_POSES.truckTrolleyZ < WHITE_GANTRY_DIMS.legNorthZ - 1.5,
    'Truck unloading bay sits cleanly outside portal legs beneath the overhead cantilever'
  );
  // Storage slot sits cleanly inside the portal span between the north and south legs!
  assert.ok(
    WHITE_GANTRY_POSES.storageTrolleyZ > WHITE_GANTRY_DIMS.legNorthZ + 1.0 &&
      WHITE_GANTRY_POSES.storageTrolleyZ < WHITE_GANTRY_DIMS.legSouthZ - 1.0,
    'Coil storage cradle sits cleanly inside the gantry portal bay'
  );
});

test('Stage 4 executes arrival with coil, white gantry unloading to storage, and return to open outdoor parking', () => {
  const arriving = evaluateStage4AtLocalProgress(0.32);
  const stoppedAtBay = evaluateStage4AtLocalProgress(0.45);
  const lifted = evaluateStage4AtLocalProgress(0.64);
  const placed = evaluateStage4AtLocalProgress(0.77);
  const parkingDrive = evaluateStage4AtLocalProgress(0.86);
  const parked = evaluateStage4AtLocalProgress(0.96);

  // Arrival along dark asphalt road carrying steel coil
  assert.equal(arriving.truck.carryingCoil, true);
  assert.equal(arriving.coil.seatedOnTruck, true);
  assert.ok(arriving.truck.wheelSpinRad > 0);

  // Stopped cleanly beneath white gantry cantilever
  assert.ok(Math.abs(stoppedAtBay.truck.x - YARD2_LAYOUT.truckUnloadWorldX) < 1e-3);
  assert.ok(Math.abs(stoppedAtBay.truck.z - YARD2_LAYOUT.truckUnloadWorldZ) < 1e-3);

  // White gantry crane lifts coil vertically clear of truck and trolleys inward
  assert.equal(lifted.coil.attachedToCrane, true);
  assert.equal(lifted.truck.carryingCoil, false);
  assert.ok(lifted.coil.y > 5.0, 'coil clears truck height safely during trolley travel');

  // Coil placed permanently on concrete storage cradle
  assert.equal(placed.coil.placedInStorage, true);
  assert.ok(Math.abs(placed.coil.x - YARD2_COIL_STORAGE_WORLD.x) < 1e-3);
  assert.ok(Math.abs(placed.coil.z - YARD2_COIL_STORAGE_WORLD.z) < 1e-3);

  // Empty truck returns to open outdoor parking bay while coil stays in storage
  assert.equal(parkingDrive.truck.carryingCoil, false);
  assert.equal(parkingDrive.coil.placedInStorage, true);
  assert.ok(parkingDrive.truck.wheelSpinRad > stoppedAtBay.truck.wheelSpinRad);

  assert.equal(parked.truck.parkedOutdoors, true);
  assert.equal(parked.coil.placedInStorage, true);
  assert.ok(Math.abs(parked.truck.x - YARD2_LAYOUT.outdoorParkWorldX) < 1e-3);
  assert.ok(Math.abs(parked.truck.z - YARD2_LAYOUT.outdoorParkWorldZ) < 1e-3);
});

test('Stage 4 railway train strictly stays inside Track 6 sleepers, stops before track end, waits, and reverses cleanly', () => {
  const { trackStartImg, trackEndSleeperImg } = STAGE4_RAIL_TRACK_BOUNDS;

  // Sweep densely across the full Stage 4 scroll range [0, 1]
  for (let i = 0; i <= 100; i++) {
    const s4 = i / 100;
    const tr = evaluateStage4TrainAtProgress(s4);

    assert.ok(
      tr.splineU >= STAGE4_RAIL_SAFE_U.minCenterU - 1e-9 &&
        tr.splineU <= STAGE4_RAIL_SAFE_U.maxCenterU + 1e-9,
      `splineU out of safe bounds at s4=${s4}: ${tr.splineU}`
    );

    // Locomotive nose never leaves track start
    assert.ok(
      tr.frontEndImg.x >= trackStartImg.x && tr.frontEndImg.y >= trackStartImg.y,
      `front locomotive nose crossed track start at s4=${s4}: (${tr.frontEndImg.x}, ${tr.frontEndImg.y})`
    );

    // Rear freight wagon NEVER crosses final railway sleeper into the garden/road
    assert.ok(
      tr.rearEndImg.x < trackEndSleeperImg.x - 10 &&
        tr.rearEndImg.y < trackEndSleeperImg.y - 5,
      `rear wagon crossed final railway sleeper at s4=${s4}: (${tr.rearEndImg.x}, ${tr.rearEndImg.y})`
    );
  }

  // Forward -> decelerate -> complete stop before track end -> pause -> reverse -> stop at start
  const start = evaluateStage4TrainAtProgress(0.02);
  const midFwd = evaluateStage4TrainAtProgress(0.26);
  const decelFwd = evaluateStage4TrainAtProgress(0.43);
  const pauseA = evaluateStage4TrainAtProgress(0.48);
  const pauseB = evaluateStage4TrainAtProgress(0.54);
  const midRev = evaluateStage4TrainAtProgress(0.75);
  const decelRev = evaluateStage4TrainAtProgress(0.91);
  const returned = evaluateStage4TrainAtProgress(0.97);

  assert.equal(start.motionPhase, 'stoppedAtStart');
  assert.equal(start.speedNorm, 0);

  assert.equal(midFwd.motionPhase, 'movingToEnd');
  assert.equal(midFwd.direction, 'forward');
  assert.ok(midFwd.speedNorm > 0.8);
  assert.ok(decelFwd.speedNorm < midFwd.speedNorm, 'train decelerates smoothly approaching track end');

  assert.equal(pauseA.motionPhase, 'stoppedAtEnd');
  assert.equal(pauseB.motionPhase, 'stoppedAtEnd');
  assert.equal(pauseA.speedNorm, 0);
  assert.equal(pauseB.speedNorm, 0);
  assert.equal(pauseA.splineU, pauseB.splineU, 'train holds completely stationary during pause');

  assert.equal(midRev.motionPhase, 'returningToStart');
  assert.equal(midRev.direction, 'reverse');
  assert.ok(midRev.splineU < pauseB.splineU, 'train reverses back along exact same track');
  assert.ok(decelRev.speedNorm < midRev.speedNorm, 'train decelerates smoothly approaching start');

  assert.equal(returned.motionPhase, 'stoppedAtStart');
  assert.equal(returned.speedNorm, 0);
  assert.ok(Math.abs(returned.splineU - start.splineU) < 1e-9);
});

test('Stage 4 reverse scrolling is strictly deterministic with zero hysteresis', () => {
  const samples = [0.0, 0.2, 0.35, 0.5, 0.64, 0.77, 0.88, 1.0];
  const fwd = samples.map((s) => evaluateStage4AtLocalProgress(s));
  const rev = [...samples]
    .reverse()
    .map((s) => evaluateStage4AtLocalProgress(s))
    .reverse();
  for (let i = 0; i < samples.length; i++) {
    assert.deepEqual(fwd[i], rev[i]);
  }
});
