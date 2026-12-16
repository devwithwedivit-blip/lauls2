import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  CAMERA_PRESET_ORDER,
  CRANE_ASSEMBLIES,
  CRANE_DIMS,
  DEFAULT_KINEMATICS,
  computeHookKinematics,
  computeTrolleyPosition,
  getCraneBounds,
  getJibLocalPoint,
} from './craneSpecs';

test('main jib retains upward slope strictly within 6 to 10 degrees', () => {
  assert.ok(
    CRANE_DIMS.mainJib.pitchDeg >= 6 && CRANE_DIMS.mainJib.pitchDeg <= 10,
    `Expected jib pitch between 6° and 10°, got ${CRANE_DIMS.mainJib.pitchDeg}°`,
  );

  const root = getJibLocalPoint(0, 0, 0);
  const tip = getJibLocalPoint(CRANE_DIMS.mainJib.length, 0, 0);

  assert.ok(tip.x > root.x + 20, 'Main jib must extend strongly to the right (+X)');
  assert.ok(tip.y > root.y + 2.5, 'Main jib tip must be strictly higher than root');

  const computedAngleDeg = (Math.atan2(tip.y - root.y, tip.x - root.x) * 180) / Math.PI;
  assert.ok(
    Math.abs(computedAngleDeg - CRANE_DIMS.mainJib.pitchDeg) < 1e-6,
    'Computed slope must match configured jib pitch angle',
  );
});

test('trolley moves monotonically upward and rightward along sloped jib', () => {
  const nearRoot = computeTrolleyPosition(0.2);
  const midJib = computeTrolleyPosition(0.5);
  const outerJib = computeTrolleyPosition(0.85);

  assert.ok(nearRoot.x < midJib.x && midJib.x < outerJib.x);
  assert.ok(nearRoot.y < midJib.y && midJib.y < outerJib.y);
  assert.equal(nearRoot.z, 0);
  assert.equal(outerJib.z, 0);
});

test('hook block hangs vertically under trolley and clears the ground', () => {
  const defaultState = computeHookKinematics(
    DEFAULT_KINEMATICS.trolleyRatio,
    DEFAULT_KINEMATICS.hookDrop,
  );
  assert.ok(defaultState.hookBlockTopY < defaultState.sheaveExitY);
  assert.ok(defaultState.hookTipY > CRANE_DIMS.foundation.topY, 'Default hook must hang well above foundation');

  // Extreme drop request should clamp safely above ground
  const clampedState = computeHookKinematics(0.2, 50);
  assert.ok(clampedState.hookTipY >= 0.8, 'Clamped hook tip must never clip into ground');
});

test('all five required camera presets exist and frame the crane cleanly', () => {
  const bounds = getCraneBounds();
  assert.ok(bounds.size.x > 30, 'Full crane span should exceed 30m');
  assert.ok(bounds.size.y > 24, 'Full crane height should exceed 24m');

  assert.deepEqual(CAMERA_PRESET_ORDER, ['threeQuarter', 'front', 'side', 'rear', 'top']);
  for (const id of CAMERA_PRESET_ORDER) {
    const preset = CAMERA_PRESETS[id];
    assert.ok(preset, `Missing camera preset ${id}`);
    assert.ok(Number.isFinite(preset.position.x));
    assert.ok(Number.isFinite(preset.position.y));
    assert.ok(Number.isFinite(preset.position.z));
    assert.ok(preset.fov >= 30 && preset.fov <= 50);
  }
});

test('assembly registry includes all major components with unique IDs', () => {
  const ids = CRANE_ASSEMBLIES.map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length, 'Assembly IDs must be unique');
  for (const required of [
    'Concrete_Foundation',
    'Vertical_Mast_Assembly',
    'Operator_Cabin_Assembly',
    'Counter_Jib_Assembly',
    'Counterweight_Ballast_Blocks',
    'Main_Jib_Truss_Assembly',
    'Hoist_Cables_And_Hook_Block',
  ]) {
    assert.ok(ids.includes(required), `Missing required assembly ${required}`);
  }
});
