import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRAIN_A_CURVE,
  TRAIN_B_CURVE,
  evaluateTrainAAtPhase,
  evaluateTrainBAtPhase,
} from './railwayAnimation';

test('Train A arrives smoothly along Track 3 from far corner to yard stop without derailment', () => {
  const start = evaluateTrainAAtPhase(0.0);
  const mid = evaluateTrainAAtPhase(0.22);
  const stopped = evaluateTrainAAtPhase(0.55);
  const offscreen = evaluateTrainAAtPhase(0.97);

  assert.equal(start.motionPhase, 'entering');
  assert.equal(mid.motionPhase, 'entering');
  assert.ok(mid.speedNorm > 0.5, 'Train A accelerates smoothly mid-arrival');
  assert.equal(stopped.motionPhase, 'stopped');
  assert.equal(stopped.speedNorm, 0);
  assert.ok(Math.abs(stopped.splineU - 1.0) < 1e-6);
  assert.equal(offscreen.visible, false);

  // Tangent alignment rotation stays small (< 3 deg) because sprite matches isometric track slope
  assert.ok(Math.abs(mid.inPlaneRotationRad) < 0.06);
  assert.ok(TRAIN_A_CURVE.getLength() > 60);
});

test('Train B reverses smoothly along Track 5 from yard endpoint out toward far corner', () => {
  const parked = evaluateTrainBAtPhase(0.05);
  const reversing = evaluateTrainBAtPhase(0.35);
  const exited = evaluateTrainBAtPhase(0.60);

  assert.equal(parked.motionPhase, 'stopped');
  assert.equal(parked.splineU, 0);
  assert.equal(reversing.motionPhase, 'exiting');
  assert.ok(reversing.speedNorm > 0.5, 'Train B accelerates smoothly while reversing out');
  assert.ok(reversing.splineU > 0.2 && reversing.splineU < 0.8);
  assert.equal(exited.visible, false);

  // Orientation matches locomotive-facing-yard direction throughout reverse travel
  assert.ok(Math.abs(reversing.inPlaneRotationRad) < 0.06);
  assert.ok(TRAIN_B_CURVE.getLength() > 60);
});

test('Track 3 (Train A) and Track 5 (Train B) maintain safe parallel clearance with zero collision', () => {
  const samples = 24;
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const pA = TRAIN_A_CURVE.getPointAt(u);
    let minDist = Infinity;
    for (let j = 0; j <= samples; j++) {
      const pB = TRAIN_B_CURVE.getPointAt(j / samples);
      minDist = Math.min(minDist, pA.distanceTo(pB));
    }
    assert.ok(minDist > 7.5, `Tracks 3 & 5 clearance too narrow: ${minDist.toFixed(2)}m`);
  }
});
