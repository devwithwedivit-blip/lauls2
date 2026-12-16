import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ENV_IMAGE_CONFIG,
  clampCameraToEnvironment,
  computeEnvironmentImageRect,
  imagePixelToWorldGround,
  screenToWorldGround,
  syncOrthoCamera,
  worldToImagePixel,
  worldToScreen,
  type IsoCameraState,
} from './isoProjection';

test('worldToScreen matches Three.js OrthographicCamera projection to sub-pixel precision', () => {
  const camState: IsoCameraState = {
    targetX: 4.5,
    targetY: 0,
    targetZ: -3.2,
    pixelsPerMeter: 16.5,
    viewportWidth: 1440,
    viewportHeight: 900,
  };

  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 460);
  syncOrthoCamera(ortho, camState);

  const testPoints: [number, number, number][] = [
    [0, 0, 0],
    [11.4, 0, -7.4],
    [0, 26.21, 0],
    [8.37, 0.85, 0.55],
    [-25, 0, -18],
    [22, 2.5, -14],
  ];

  for (const [wx, wy, wz] of testPoints) {
    const p2d = worldToScreen(wx, wy, wz, camState);
    const v = new THREE.Vector3(wx, wy, wz).project(ortho);
    const p3dX = (v.x * 0.5 + 0.5) * camState.viewportWidth;
    const p3dY = (0.5 - v.y * 0.5) * camState.viewportHeight;

    assert.ok(Math.abs(p2d.x - p3dX) < 1e-3, `X mismatch: ${p2d.x} vs ${p3dX}`);
    assert.ok(Math.abs(p2d.y - p3dY) < 1e-3, `Y mismatch: ${p2d.y} vs ${p3dY}`);
  }
});

test('environment image rect locks image pixels to 3D worldToScreen with zero drift', () => {
  const cam = clampCameraToEnvironment({
    targetX: 6,
    targetY: 0,
    targetZ: -4,
    pixelsPerMeter: 17.0,
    viewportWidth: 1440,
    viewportHeight: 900,
  });

  const rect = computeEnvironmentImageRect(cam);
  // Coverage check: environment image must cover 100% of viewport with zero black bars
  assert.ok(rect.x <= 1e-3, `Left margin exposed: ${rect.x}`);
  assert.ok(rect.y <= 1e-3, `Top margin exposed: ${rect.y}`);
  assert.ok(rect.x + rect.width >= cam.viewportWidth - 1e-3, 'Right margin exposed');
  assert.ok(rect.y + rect.height >= cam.viewportHeight - 1e-3, 'Bottom margin exposed');

  // Verify arbitrary image pixels land at exact same screen pixel via worldToScreen
  const samplePixels: [number, number][] = [
    [ENV_IMAGE_CONFIG.originImgX, ENV_IMAGE_CONFIG.originImgY],
    [875, 558],
    [1005, 631],
    [918, 650],
  ];

  for (const [ix, iy] of samplePixels) {
    const world = imagePixelToWorldGround(ix, iy);
    const imgBack = worldToImagePixel(world.x, 0, world.z);
    assert.ok(Math.abs(imgBack.x - ix) < 1e-4);
    assert.ok(Math.abs(imgBack.y - iy) < 1e-4);

    const screenViaImgX = rect.x + ix * rect.zoom;
    const screenViaImgY = rect.y + iy * rect.zoom;
    const screenVia3D = worldToScreen(world.x, 0, world.z, cam);
    assert.ok(Math.abs(screenViaImgX - screenVia3D.x) < 1e-3);
    assert.ok(Math.abs(screenViaImgY - screenVia3D.y) < 1e-3);
  }
});

test('screenToWorldGround round-trips any y=0 point accurately', () => {
  const camState: IsoCameraState = {
    targetX: 4.0,
    targetY: 0,
    targetZ: -2.5,
    pixelsPerMeter: 16.0,
    viewportWidth: 1440,
    viewportHeight: 900,
  };

  for (const [gx, gz] of [[0, 0], [10.5, -7.2], [8.3, 0.5], [-18.4, -10.2]]) {
    const screen = worldToScreen(gx, 0, gz, camState);
    const back = screenToWorldGround(screen.x, screen.y, camState);
    assert.ok(Math.abs(back.x - gx) < 1e-5);
    assert.ok(Math.abs(back.z - gz) < 1e-5);
  }
});

test('overview zoom frames 100% of the full 1941x810 image without cropping top or sides', () => {
  for (const [vw, vh] of [[1440, 900], [1920, 800], [1280, 720]]) {
    const cam = clampCameraToEnvironment({
      targetX: 0,
      targetY: 0,
      targetZ: 0,
      pixelsPerMeter: 1, // requests minimum zoom (full overview)
      viewportWidth: vw,
      viewportHeight: vh,
    });
    const rect = computeEnvironmentImageRect(cam);
    assert.ok(rect.x >= -0.5, `Left cropped on ${vw}x${vh}: ${rect.x}`);
    assert.ok(rect.y >= -0.5, `Top cropped on ${vw}x${vh}: ${rect.y}`);
    assert.ok(rect.x + rect.width <= vw + 0.5, `Right cropped on ${vw}x${vh}`);
    assert.ok(rect.y + rect.height <= vh + 0.5, `Bottom cropped on ${vw}x${vh}`);
  }
});
