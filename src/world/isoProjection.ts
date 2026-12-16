import type * as THREE from 'three';

/**
 * Shared exact isometric projection math calibrated directly to the updated
 * LAULS industrial environment render (`Isometric_Industrial_Logistics_Complex_0759c874.png`, 1941x810).
 *
 * Measured directly from the environment's road, warehouse, rail track, and coil row axes:
 *   - Azimuth = 45 deg around Y (+X runs down-right, +Z runs down-left, +Y runs straight up)
 *   - Elevation = 33.8 deg (sin = 0.5563 matches measured axis slopes across the image)
 *   - Native scale = 10.0 image-pixels per world meter (4.5m crane plinth fits the 67x37px yellow crane pad)
 *   - World origin (0, 0, 0) = center of the empty yellow-bordered crane foundation pad at image pixel (786, 535)
 */

export const ENV_IMAGE_URL =
  '/assets/aistudio/Isometric_Industrial_Logistics_Complex_0759c874.png';

export const ENV_IMAGE_CONFIG = {
  width: 1941,
  height: 810,
  /** Exact center of the empty yellow-bordered crane pad in the updated environment image */
  originImgX: 786,
  originImgY: 535,
  /** Native scale in image pixels per world meter */
  imagePixelsPerMeter: 10.0,
} as const;

/**
 * Exact pixel-calibrated isometric configuration for the Stage 4 Steel Coil Yard
 * reference image (`part_2_e9305922.png`, 7420x3392 — exact 4x logical scale of 1855x848):
 *   - Shares the exact same 45-deg azimuth, 33.8-deg elevation, and 10.0 px/m logical scale
 *   - Stage 4 world origin (STAGE4_WORLD_ORIGIN) anchors cleanly at (1238, 749) in the open receiving bay
 */
export const STAGE4_ENV_IMAGE_URL = '/assets/aistudio/part_2_e9305922.png';

export const STAGE4_ENV_CONFIG = {
  width: 1855,
  height: 848,
  originImgX: 1238,
  originImgY: 749,
  imagePixelsPerMeter: 10.0,
} as const;

export const ISO_ELEVATION_DEG = 33.8;
export const ISO_ELEVATION_RAD = (ISO_ELEVATION_DEG * Math.PI) / 180;
export const ISO_SIN_ELEV = Math.sin(ISO_ELEVATION_RAD);
export const ISO_COS_ELEV = Math.cos(ISO_ELEVATION_RAD);
export const INV_SQRT2 = Math.SQRT1_2;
export const ISO_CAMERA_DISTANCE = 150;

export interface IsoCameraState {
  /** World-space focus point X (meters) */
  targetX: number;
  /** World-space focus point Y (meters) */
  targetY: number;
  /** World-space focus point Z (meters) */
  targetZ: number;
  /** Orthographic scale: CSS pixels per 1 world meter */
  pixelsPerMeter: number;
  /** Viewport CSS width in pixels */
  viewportWidth: number;
  /** Viewport CSS height in pixels */
  viewportHeight: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

/**
 * Converts a 3D world point (wx, wy, wz) into pixel coordinates on the 1941x810 environment image.
 */
export function worldToImagePixel(wx: number, wy: number, wz: number): ScreenPoint {
  const { originImgX, originImgY, imagePixelsPerMeter } = ENV_IMAGE_CONFIG;
  const camX = (wx - wz) * INV_SQRT2;
  const camY = -(wx + wz) * (ISO_SIN_ELEV * INV_SQRT2) + wy * ISO_COS_ELEV;
  return {
    x: originImgX + camX * imagePixelsPerMeter,
    y: originImgY - camY * imagePixelsPerMeter,
  };
}

/**
 * Converts a pixel coordinate (imgX, imgY) on the 1941x810 environment image back onto ground y = 0.
 */
export function imagePixelToWorldGround(
  imgX: number,
  imgY: number
): { x: number; z: number } {
  const { originImgX, originImgY, imagePixelsPerMeter } = ENV_IMAGE_CONFIG;
  const camX = (imgX - originImgX) / imagePixelsPerMeter;
  const camY = (originImgY - imgY) / imagePixelsPerMeter;

  const diffXZ = camX * Math.SQRT2; // x - z
  const sumXZ = -(camY / ISO_SIN_ELEV) * Math.SQRT2; // x + z

  return {
    x: 0.5 * (sumXZ + diffXZ),
    z: 0.5 * (sumXZ - diffXZ),
  };
}

/**
 * Projects a 3D world point (wx, wy, wz) into CSS screen pixel coordinates (x, y)
 * matching Three.js OrthographicCamera configured via `syncOrthoCamera`.
 */
export function worldToScreen(
  wx: number,
  wy: number,
  wz: number,
  cam: IsoCameraState
): ScreenPoint {
  const dx = wx - cam.targetX;
  const dy = wy - cam.targetY;
  const dz = wz - cam.targetZ;

  // Camera right vector R = (1/sqrt(2), 0, -1/sqrt(2))
  const camX = (dx - dz) * INV_SQRT2;
  // Camera up vector U = (-sin(e)/sqrt(2), cos(e), -sin(e)/sqrt(2))
  const camY = -(dx + dz) * (ISO_SIN_ELEV * INV_SQRT2) + dy * ISO_COS_ELEV;

  return {
    x: cam.viewportWidth * 0.5 + camX * cam.pixelsPerMeter,
    y: cam.viewportHeight * 0.5 - camY * cam.pixelsPerMeter,
  };
}

/**
 * Inverse projection from CSS screen pixels (sx, sy) back onto the ground plane y = 0.
 */
export function screenToWorldGround(
  sx: number,
  sy: number,
  cam: IsoCameraState
): { x: number; z: number } {
  const camX = (sx - cam.viewportWidth * 0.5) / cam.pixelsPerMeter;
  const camY = (cam.viewportHeight * 0.5 - sy) / cam.pixelsPerMeter;

  const groundCamY = camY + cam.targetY * ISO_COS_ELEV;
  const diffXZ = camX * Math.SQRT2;
  const sumXZ = -(groundCamY / ISO_SIN_ELEV) * Math.SQRT2;

  return {
    x: cam.targetX + 0.5 * (sumXZ + diffXZ),
    z: cam.targetZ + 0.5 * (sumXZ - diffXZ),
  };
}

/**
 * Computes the exact destination rectangle for drawing the 1941x810 environment image
 * onto the 2D canvas so every ground pixel matches Three.js OrthographicCamera to 0.000px.
 */
export function computeEnvironmentImageRect(cam: IsoCameraState): {
  x: number;
  y: number;
  width: number;
  height: number;
  zoom: number;
} {
  const { width, height, originImgX, originImgY, imagePixelsPerMeter } = ENV_IMAGE_CONFIG;
  const zoom = cam.pixelsPerMeter / imagePixelsPerMeter;
  const originScreen = worldToScreen(0, 0, 0, cam);
  return {
    x: originScreen.x - originImgX * zoom,
    y: originScreen.y - originImgY * zoom,
    width: width * zoom,
    height: height * zoom,
    zoom,
  };
}

/**
 * Computes the zoom factor at which the entire 1941x810 environment image fits inside
 * the viewport with 0% cropping (full-image overview).
 */
export function computeContainZoom(
  viewportWidth: number,
  viewportHeight: number
): number {
  return Math.min(
    Math.max(1, viewportWidth) / ENV_IMAGE_CONFIG.width,
    Math.max(1, viewportHeight) / ENV_IMAGE_CONFIG.height
  );
}

/**
 * Clamps camera zoom and pan:
 *  - When zoomed out to overview (`zoom <= containZoom`), frames 100% of the 1941x810 image
 *    centered in the viewport so no top, bottom, or side detail is hidden.
 *  - On any axis where the zoomed image exceeds the viewport, clamps pan strictly inside
 *    image bounds so zero empty margins ever appear on that axis.
 */
export function clampCameraToEnvironment(cam: IsoCameraState): IsoCameraState {
  const { width, height, originImgX, originImgY, imagePixelsPerMeter } = ENV_IMAGE_CONFIG;
  const containZoom = computeContainZoom(cam.viewportWidth, cam.viewportHeight);
  const desiredZoom = cam.pixelsPerMeter / imagePixelsPerMeter;
  const zoom = Math.max(containZoom, desiredZoom);
  const ppm = zoom * imagePixelsPerMeter;

  // Target point expressed in environment image coordinates
  const targetImg = worldToImagePixel(cam.targetX, cam.targetY, cam.targetZ);
  const halfViewImgW = (cam.viewportWidth * 0.5) / zoom;
  const halfViewImgH = (cam.viewportHeight * 0.5) / zoom;

  const clampedImgX =
    width * zoom <= cam.viewportWidth + 0.5
      ? width * 0.5
      : Math.max(halfViewImgW, Math.min(width - halfViewImgW, targetImg.x));

  const clampedImgY =
    height * zoom <= cam.viewportHeight + 0.5
      ? height * 0.5
      : Math.max(halfViewImgH, Math.min(height - halfViewImgH, targetImg.y));

  // Convert clamped image-space camera center back to world target (preserving targetY = 0)
  const camX = (clampedImgX - originImgX) / imagePixelsPerMeter;
  const camY = (originImgY - clampedImgY) / imagePixelsPerMeter;
  const diffXZ = camX * Math.SQRT2;
  const sumXZ = -(camY / ISO_SIN_ELEV) * Math.SQRT2;

  return {
    targetX: 0.5 * (sumXZ + diffXZ),
    targetY: 0,
    targetZ: 0.5 * (sumXZ - diffXZ),
    pixelsPerMeter: ppm,
    viewportWidth: cam.viewportWidth,
    viewportHeight: cam.viewportHeight,
  };
}

/**
 * Synchronizes a Three.js OrthographicCamera to match `worldToScreen()` to sub-pixel accuracy.
 */
export function syncOrthoCamera(
  camera: THREE.OrthographicCamera,
  cam: IsoCameraState
): void {
  const safePpm = Math.max(1, cam.pixelsPerMeter);
  const halfW = (cam.viewportWidth * 0.5) / safePpm;
  const halfH = (cam.viewportHeight * 0.5) / safePpm;

  camera.left = -halfW;
  camera.right = halfW;
  camera.top = halfH;
  camera.bottom = -halfH;
  camera.near = 1;
  camera.far = 460;

  const eyeDirX = ISO_COS_ELEV * INV_SQRT2;
  const eyeDirY = ISO_SIN_ELEV;
  const eyeDirZ = ISO_COS_ELEV * INV_SQRT2;

  camera.position.set(
    cam.targetX + ISO_CAMERA_DISTANCE * eyeDirX,
    cam.targetY + ISO_CAMERA_DISTANCE * eyeDirY,
    cam.targetZ + ISO_CAMERA_DISTANCE * eyeDirZ
  );
  camera.up.set(0, 1, 0);
  camera.lookAt(cam.targetX, cam.targetY, cam.targetZ);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

/** Isolated world origin for Stage 4 (`part_2_6672a6df.png`) inside the shared Three.js Scene */
export const STAGE4_WORLD_ORIGIN = {
  x: 400,
  z: 400,
} as const;

/** Converts a 3D world point inside Stage 4 into pixel coordinates on `part_2_6672a6df.png` (1855x848) */
export function worldToStage4ImagePixel(wx: number, wy: number, wz: number): ScreenPoint {
  const { originImgX, originImgY, imagePixelsPerMeter } = STAGE4_ENV_CONFIG;
  const lx = wx - STAGE4_WORLD_ORIGIN.x;
  const lz = wz - STAGE4_WORLD_ORIGIN.z;
  const camX = (lx - lz) * INV_SQRT2;
  const camY = -(lx + lz) * (ISO_SIN_ELEV * INV_SQRT2) + wy * ISO_COS_ELEV;
  return {
    x: originImgX + camX * imagePixelsPerMeter,
    y: originImgY - camY * imagePixelsPerMeter,
  };
}

/** Converts a pixel coordinate (imgX, imgY) on `part_2_6672a6df.png` back onto y = 0 in Stage 4 world space */
export function stage4ImagePixelToWorldGround(
  imgX: number,
  imgY: number
): { x: number; z: number } {
  const { originImgX, originImgY, imagePixelsPerMeter } = STAGE4_ENV_CONFIG;
  const camX = (imgX - originImgX) / imagePixelsPerMeter;
  const camY = (originImgY - imgY) / imagePixelsPerMeter;

  const diffXZ = camX * Math.SQRT2;
  const sumXZ = -(camY / ISO_SIN_ELEV) * Math.SQRT2;

  return {
    x: STAGE4_WORLD_ORIGIN.x + 0.5 * (sumXZ + diffXZ),
    z: STAGE4_WORLD_ORIGIN.z + 0.5 * (sumXZ - diffXZ),
  };
}

/** Exact destination rect for drawing `part_2_6672a6df.png` locked pixel-for-pixel to Three.js camera */
export function computeStage4EnvironmentImageRect(cam: IsoCameraState): {
  x: number;
  y: number;
  width: number;
  height: number;
  zoom: number;
} {
  const { width, height, originImgX, originImgY, imagePixelsPerMeter } = STAGE4_ENV_CONFIG;
  const zoom = cam.pixelsPerMeter / imagePixelsPerMeter;
  const originScreen = worldToScreen(STAGE4_WORLD_ORIGIN.x, 0, STAGE4_WORLD_ORIGIN.z, cam);
  return {
    x: originScreen.x - originImgX * zoom,
    y: originScreen.y - originImgY * zoom,
    width: width * zoom,
    height: height * zoom,
    zoom,
  };
}

/** Zoom factor at which the full 1855x848 Stage 4 industrial yard fits cleanly inside the viewport */
export function computeStage4ContainZoom(
  viewportWidth: number,
  viewportHeight: number
): number {
  return Math.min(
    Math.max(1, viewportWidth) / STAGE4_ENV_CONFIG.width,
    Math.max(1, viewportHeight) / STAGE4_ENV_CONFIG.height
  );
}

/** Clamps Stage 4 camera cleanly within `part_2_6672a6df.png` bounds (wide full-yard overview when zoomed out) */
export function clampCameraToStage4Environment(cam: IsoCameraState): IsoCameraState {
  const { width, height, originImgX, originImgY, imagePixelsPerMeter } = STAGE4_ENV_CONFIG;
  const containZoom = computeStage4ContainZoom(cam.viewportWidth, cam.viewportHeight);
  const desiredZoom = cam.pixelsPerMeter / imagePixelsPerMeter;
  const zoom = Math.max(containZoom, desiredZoom);
  const ppm = zoom * imagePixelsPerMeter;

  const targetImg = worldToStage4ImagePixel(cam.targetX, cam.targetY, cam.targetZ);
  const halfViewImgW = (cam.viewportWidth * 0.5) / zoom;
  const halfViewImgH = (cam.viewportHeight * 0.5) / zoom;

  const clampedImgX =
    width * zoom <= cam.viewportWidth + 0.5
      ? width * 0.5
      : Math.max(halfViewImgW, Math.min(width - halfViewImgW, targetImg.x));

  const clampedImgY =
    height * zoom <= cam.viewportHeight + 0.5
      ? height * 0.5
      : Math.max(halfViewImgH, Math.min(height - halfViewImgH, targetImg.y));

  const clampedWorld = stage4ImagePixelToWorldGround(clampedImgX, clampedImgY);
  return {
    targetX: clampedWorld.x,
    targetY: 0,
    targetZ: clampedWorld.z,
    pixelsPerMeter: ppm,
    viewportWidth: cam.viewportWidth,
    viewportHeight: cam.viewportHeight,
  };
}
