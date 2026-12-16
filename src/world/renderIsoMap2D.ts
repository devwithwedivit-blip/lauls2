import {
  STAGE4_ENV_CONFIG,
  computeEnvironmentImageRect,
  computeStage4EnvironmentImageRect,
  computeStage4ContainZoom,
  worldToScreen,
  type IsoCameraState,
} from './isoProjection';
import type { StoryFrameState } from './storyTimeline';

export interface RenderIsoMapOptions {
  /** Unmodified pre-rendered Location 1 LAULS isometric environment image */
  environmentImage: HTMLImageElement | null;
  /** High-detail Stage 4 Steel Coil Yard reference image (`part_2_6672a6df.png`) */
  stage4Image: HTMLImageElement | null;
  /** Draw 2D fallback truck ONLY until the 3D SANY LAULS truck finishes loading */
  show2DFallbackTruck: boolean;
}

function drawFallbackTruck2D(
  ctx: CanvasRenderingContext2D,
  frame: StoryFrameState,
  cam: IsoCameraState
) {
  const { x, z, yawRad } = frame.truck;
  const cos = Math.cos(yawRad);
  const sin = Math.sin(yawRad);
  const toWorld = (lx: number, lz: number) => ({
    x: x + lx * cos + lz * sin,
    z: z - lx * sin + lz * cos,
  });

  const drawPoly = (pts: { x: number; z: number }[], y: number, fill: string) => {
    const p0 = worldToScreen(pts[0].x, y, pts[0].z, cam);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i < pts.length; i++) {
      const p = worldToScreen(pts[i].x, y, pts[i].z, cam);
      ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  drawPoly(
    [toWorld(-4.6, -1.3), toWorld(4.6, -1.3), toWorld(4.6, 1.3), toWorld(-4.6, 1.3)],
    0,
    'rgba(15, 23, 42, 0.35)'
  );
  drawPoly(
    [toWorld(-4.6, -1.2), toWorld(0.7, -1.2), toWorld(0.7, 1.2), toWorld(-4.6, 1.2)],
    1.35,
    '#1e293b'
  );
  drawPoly(
    [toWorld(1.0, -1.1), toWorld(1.9, -1.1), toWorld(1.9, 1.1), toWorld(1.0, 1.1)],
    2.8,
    '#f8fafc'
  );
  drawPoly(
    [toWorld(2.0, -1.2), toWorld(4.6, -1.2), toWorld(4.6, 1.2), toWorld(2.0, 1.2)],
    3.2,
    '#0095cf'
  );
}

function drawFittedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  rect: { x: number; y: number; width: number; height: number },
  viewportWidth: number,
  viewportHeight: number,
  alpha = 1
) {
  const isVisible =
    rect.x + rect.width > -4 &&
    rect.y + rect.height > -4 &&
    rect.x < viewportWidth + 4 &&
    rect.y < viewportHeight + 4;
  if (!isVisible || alpha <= 0.001) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, rect.x, rect.y, rect.width, rect.height);

  if (alpha > 0.96 && (rect.y > 0.5 || rect.x > 0.5)) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      Math.round(rect.x) + 0.5,
      Math.round(rect.y) + 0.5,
      Math.round(rect.width) - 1,
      Math.round(rect.height) - 1
    );
  }
  ctx.restore();
}

/**
 * Renders Location 1 (`Isometric_Industrial_Logistics_Complex_0759c874.png`) and
 * Stage 4 (`part_2_6672a6df.png`) locked pixel-for-pixel to the shared isometric
 * Three.js OrthographicCamera, with a smooth aerial cross-dissolve between sites.
 */
export function renderIsoMap2D(
  ctx: CanvasRenderingContext2D,
  frame: StoryFrameState,
  cam: IsoCameraState,
  options: RenderIsoMapOptions
): void {
  ctx.fillStyle = '#0b111c';
  ctx.fillRect(0, 0, cam.viewportWidth, cam.viewportHeight);

  const blend = frame.camera.stage4TransitionAlpha;
  const img1Ready =
    options.environmentImage &&
    options.environmentImage.complete &&
    options.environmentImage.naturalWidth > 0;
  const img2Ready =
    options.stage4Image &&
    options.stage4Image.complete &&
    options.stage4Image.naturalWidth > 0;

  if (frame.activeLocation === 'yard1') {
    if (img1Ready) {
      const rect1 = computeEnvironmentImageRect(cam);
      drawFittedImage(
        ctx,
        options.environmentImage!,
        rect1,
        cam.viewportWidth,
        cam.viewportHeight,
        1
      );
    }
    // Gentle incoming cross-dissolve preview of Stage 4 during aerial transition lead-in
    if (blend > 0.001 && img2Ready) {
      const s4Zoom = computeStage4ContainZoom(cam.viewportWidth, cam.viewportHeight) * (1 + (1 - blend) * 0.08);
      const w = STAGE4_ENV_CONFIG.width * s4Zoom;
      const h = STAGE4_ENV_CONFIG.height * s4Zoom;
      drawFittedImage(
        ctx,
        options.stage4Image!,
        {
          x: (cam.viewportWidth - w) * 0.5,
          y: (cam.viewportHeight - h) * 0.5 + (1 - blend) * 32,
          width: w,
          height: h,
        },
        cam.viewportWidth,
        cam.viewportHeight,
        blend
      );
    }
  } else {
    // Stage 4 active: draw high-detail `part_2_6672a6df.png` locked pixel-for-pixel to Three.js camera
    if (blend < 0.999 && img1Ready) {
      // Receding Location 1 aerial frame during transition tail
      const containW = cam.viewportWidth;
      const aspect =
        options.environmentImage!.naturalWidth / options.environmentImage!.naturalHeight;
      const h = Math.min(cam.viewportHeight, containW / aspect);
      const w = h * aspect;
      drawFittedImage(
        ctx,
        options.environmentImage!,
        {
          x: (cam.viewportWidth - w) * 0.5,
          y: (cam.viewportHeight - h) * 0.5 - blend * 28,
          width: w,
          height: h,
        },
        cam.viewportWidth,
        cam.viewportHeight,
        1 - blend
      );
    }
    if (img2Ready) {
      const rect2 = computeStage4EnvironmentImageRect(cam);
      drawFittedImage(
        ctx,
        options.stage4Image!,
        rect2,
        cam.viewportWidth,
        cam.viewportHeight,
        Math.max(0.01, blend)
      );
    }
  }

  if (options.show2DFallbackTruck && frame.activeLocation === 'yard1') {
    drawFallbackTruck2D(ctx, frame, cam);
  }
}
