import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENV_IMAGE_CONFIG,
  STAGE4_ENV_CONFIG,
  clampCameraToEnvironment,
  clampCameraToStage4Environment,
  computeEnvironmentImageRect,
  computeStage4EnvironmentImageRect,
  imagePixelToWorldGround,
  stage4ImagePixelToWorldGround,
  worldToScreen,
} from './isoProjection';
import {
  ALL_YARD_HOTSPOTS,
  YARD1_HOTSPOTS,
  YARD2_HOTSPOTS,
  projectHotspotToScreen,
} from './yardHotspots';

test('YARD1_HOTSPOTS and YARD2_HOTSPOTS contain 4 calibrated lauls.in landmarks per scene within image bounds', () => {
  assert.equal(YARD1_HOTSPOTS.length, 4);
  assert.equal(YARD2_HOTSPOTS.length, 4);

  const ids = new Set<string>();
  for (const spot of ALL_YARD_HOTSPOTS) {
    assert.ok(!ids.has(spot.id), `Duplicate hotspot id: ${spot.id}`);
    ids.add(spot.id);
    const bounds = spot.location === 'yard1' ? ENV_IMAGE_CONFIG : STAGE4_ENV_CONFIG;
    assert.ok(spot.imgX > 0 && spot.imgX < bounds.width);
    assert.ok(spot.imgY > 0 && spot.imgY < bounds.height);
    assert.ok(spot.title.length > 0);
    assert.ok(spot.tags.length >= 2);
    assert.ok(spot.description.length > 0);
    assert.ok(spot.metrics.length >= 2);
  }
});

test('projectHotspotToScreen stays pixel-locked with isometric world projection for both scenes', () => {
  const cam1 = clampCameraToEnvironment({
    targetX: 0,
    targetY: 0,
    targetZ: 0,
    pixelsPerMeter: 10,
    viewportWidth: 1540,
    viewportHeight: 702,
  });
  const rect1 = computeEnvironmentImageRect(cam1);

  for (const spot of YARD1_HOTSPOTS) {
    const projected = projectHotspotToScreen(spot, rect1);
    const ground = imagePixelToWorldGround(spot.imgX, spot.imgY);
    const viaWorld = worldToScreen(ground.x, 0, ground.z, cam1);
    assert.ok(Math.abs(projected.x - viaWorld.x) < 1e-3);
    assert.ok(Math.abs(projected.y - viaWorld.y) < 1e-3);
  }

  const cam2 = clampCameraToStage4Environment({
    targetX: 400,
    targetY: 0,
    targetZ: 400,
    pixelsPerMeter: 10,
    viewportWidth: 1440,
    viewportHeight: 900,
  });
  const rect2 = computeStage4EnvironmentImageRect(cam2);

  for (const spot of YARD2_HOTSPOTS) {
    const projected = projectHotspotToScreen(spot, rect2);
    const ground = stage4ImagePixelToWorldGround(spot.imgX, spot.imgY);
    const viaWorld = worldToScreen(ground.x, 0, ground.z, cam2);
    assert.ok(Math.abs(projected.x - viaWorld.x) < 1e-3);
    assert.ok(Math.abs(projected.y - viaWorld.y) < 1e-3);
  }
});
