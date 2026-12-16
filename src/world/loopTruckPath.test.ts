import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOOP_TRUCK_PATH,
  WAREHOUSE_DOOR_Z,
  evaluateLoopTruckAtPhase,
} from './loopTruckPath';

test('looping S-to-T truck travels continuously along road, enters Warehouse Bay T, and loops cleanly', () => {
  const start = evaluateLoopTruckAtPhase(0.0);
  const hairpin1 = evaluateLoopTruckAtPhase(0.28);
  const hairpin2 = evaluateLoopTruckAtPhase(0.50);
  const avenue = evaluateLoopTruckAtPhase(0.72);
  const bayEntry = evaluateLoopTruckAtPhase(0.86);
  const inside = evaluateLoopTruckAtPhase(0.92);
  const paused = evaluateLoopTruckAtPhase(0.97);
  const wrapped = evaluateLoopTruckAtPhase(1.0);

  assert.ok(LOOP_TRUCK_PATH.totalLength > 80, 'S-curve path spans full road into Bay T');
  assert.equal(start.visible, true);
  assert.ok(hairpin1.wheelSpinRad > start.wheelSpinRad, 'wheels roll continuously forward');
  assert.ok(Math.abs(hairpin1.steerRad) > 0.05, 'front wheels steer through lower hairpin');
  assert.ok(Math.abs(hairpin2.steerRad) > 0.05, 'front wheels steer through upper hairpin');

  // Truck stays strictly outside the warehouse facade clipping plane along the entire S-road
  assert.ok(start.z > WAREHOUSE_DOOR_Z + 5);
  assert.ok(hairpin1.z > WAREHOUSE_DOOR_Z + 5);
  assert.ok(hairpin2.z > WAREHOUSE_DOOR_Z + 5);
  assert.ok(avenue.z > WAREHOUSE_DOOR_Z + 2);

  // At the end of the active cycle, truck crosses behind WAREHOUSE_DOOR_Z inside Bay #3
  assert.ok(bayEntry.z < avenue.z, 'truck turns inward toward Warehouse Bay #3');
  assert.ok(inside.z < WAREHOUSE_DOOR_Z, 'truck drives fully inside Bay #3 doorway');
  assert.equal(paused.visible, false, 'truck hides briefly while inside warehouse before respawning');

  // Phase wraps seamlessly modulo 1.0
  assert.ok(Math.abs(wrapped.x - start.x) < 1e-6);
  assert.ok(Math.abs(wrapped.z - start.z) < 1e-6);
});
