import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRUCK_SPECS,
  ASSEMBLIES,
  CAMERA_PRESETS,
  computeChainSegments,
  computeOrthoFrustum,
  sampleChainPoint,
} from './specs';

test('truck overall dimensions match photogrammetric proportions', () => {
  const length = TRUCK_SPECS.cab.maxX - TRUCK_SPECS.flatbed.minX;
  assert.ok(Math.abs(length - TRUCK_SPECS.overallLength) < 0.05);
  assert.ok(TRUCK_SPECS.overallLength / TRUCK_SPECS.overallWidth > 3.5);
  assert.ok(TRUCK_SPECS.overallLength / TRUCK_SPECS.overallWidth < 3.9);
  assert.ok(TRUCK_SPECS.overallHeight / TRUCK_SPECS.overallWidth > 1.35);
  assert.ok(TRUCK_SPECS.overallHeight / TRUCK_SPECS.overallWidth < 1.55);
});

test('6x4 axles have positive tire clearance and do not overlap', () => {
  const { frontX, tandemFrontX, tandemRearX } = TRUCK_SPECS.axles;
  const tireDia = TRUCK_SPECS.wheel.tireRadius * 2;

  assert.ok(frontX > tandemFrontX);
  assert.ok(tandemFrontX > tandemRearX);

  const tandemGap = tandemFrontX - tandemRearX - tireDia;
  assert.ok(tandemGap > 0.15 && tandemGap < 0.45, `Unexpected tandem gap: ${tandemGap}`);

  const wheelbaseClearance = frontX - tandemFrontX - tireDia;
  assert.ok(wheelbaseClearance > 3.0, 'Must fit battery box, fuel tank, and access ladder');

  // Dual rear tire spacing does not overlap
  const dualCenterDist = TRUCK_SPECS.wheel.rearOuterHalf - TRUCK_SPECS.wheel.rearInnerHalf;
  assert.ok(
    dualCenterDist > TRUCK_SPECS.wheel.rearTireWidth,
    'Inner and outer dual rear tires must not intersect'
  );
});

test('steel coil sits flush on flatbed with hollow bore inside outer radius', () => {
  const { coil, flatbed } = TRUCK_SPECS;
  assert.ok(coil.innerRadius > 0.3 && coil.innerRadius < coil.outerRadius * 0.55);

  const coilBottomY = coil.centerY - coil.outerRadius;
  assert.ok(
    coilBottomY >= flatbed.deckTopY && coilBottomY <= flatbed.deckTopY + 0.08,
    `Coil bottom (${coilBottomY}) should rest just above flatbed deck (${flatbed.deckTopY})`
  );

  const coilMinX = coil.centerX - coil.length / 2;
  const coilMaxX = coil.centerX + coil.length / 2;
  assert.ok(coilMinX > flatbed.minX + 0.8);
  assert.ok(coilMaxX < flatbed.maxX - 0.8);

  // All 4 retaining bands lie within coil length
  assert.equal(coil.bandXs.length, 4);
  for (const bx of coil.bandXs) {
    assert.ok(bx > coilMinX && bx < coilMaxX);
  }
});

test('securing chains connect deck shackles to coil bore cleanly', () => {
  const segments = computeChainSegments();
  assert.equal(segments.length, 4);

  for (const seg of segments) {
    const mid = sampleChainPoint(seg.start, seg.end, seg.sag, 0.5);
    const linearMidY = (seg.start[1] + seg.end[1]) / 2;
    assert.ok(mid[1] <= linearMidY);
    assert.ok(Math.abs(mid[1] - (linearMidY - seg.sag)) < 1e-6);
  }
});

test('orthographic frustum never clips truck length on narrow or wide aspect ratios', () => {
  const sideWide = computeOrthoFrustum('side', 16 / 9);
  assert.ok(sideWide.right - sideWide.left >= TRUCK_SPECS.overallLength + 1.5);

  const sideNarrow = computeOrthoFrustum('side', 1.0);
  assert.ok(sideNarrow.right - sideNarrow.left >= TRUCK_SPECS.overallLength + 1.5);

  const frontSquare = computeOrthoFrustum('front', 4 / 3);
  assert.ok(frontSquare.top - frontSquare.bottom >= TRUCK_SPECS.overallHeight + 0.8);
});

test('all four orthographic reference presets map to valid local reference photos', () => {
  for (const id of ['side', 'top', 'front', 'rear'] as const) {
    const preset = CAMERA_PRESETS[id];
    assert.equal(preset.projection, 'orthographic');
    assert.ok(preset.referenceImage?.startsWith('/assets/aistudio/image_'));
  }
  assert.equal(ASSEMBLIES.length, 7);
});
