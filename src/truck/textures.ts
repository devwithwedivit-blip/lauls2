import * as THREE from 'three';
import { yieldToBrowser } from '../utils/yieldToBrowser';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws the geometric stepped "L" LAULS monogram seen in all 4 reference photos.
 */
function drawLaulsMonogram(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  accentColor?: string
) {
  ctx.save();
  ctx.translate(cx - size * 0.44, cy - size * 0.5);
  const s = size;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(s * 0.28, 0);
  ctx.lineTo(s * 0.28, s * 0.72);
  ctx.lineTo(s * 0.88, s * 0.72);
  ctx.lineTo(s * 0.88, s);
  ctx.lineTo(0, s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = accentColor ?? color;
  ctx.beginPath();
  ctx.moveTo(s * 0.36, s * 0.08);
  ctx.lineTo(s * 0.56, s * 0.08);
  ctx.lineTo(s * 0.56, s * 0.52);
  ctx.lineTo(s * 0.88, s * 0.52);
  ctx.lineTo(s * 0.88, s * 0.66);
  ctx.lineTo(s * 0.36, s * 0.66);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export interface TruckTextureSet {
  cabinetSide: THREE.CanvasTexture;
  cabinetTop: THREE.CanvasTexture;
  rearLaulsPlate: THREE.CanvasTexture;
  roofFairingLauls: THREE.CanvasTexture;
  sanyDoor: THREE.CanvasTexture;
  sanyRoof: THREE.CanvasTexture;
  sanyGrille: THREE.CanvasTexture;
  sanyMudflap: THREE.CanvasTexture;
  hexGrilleMap: THREE.CanvasTexture;
  hexGrilleBump: THREE.CanvasTexture;
  frontBadge: THREE.CanvasTexture;
  specSticker: THREE.CanvasTexture;
  diamondAlbedo: THREE.CanvasTexture;
  diamondBump: THREE.CanvasTexture;
  coilOuterAlbedo: THREE.CanvasTexture;
  coilOuterBump: THREE.CanvasTexture;
  coilOuterRoughness: THREE.CanvasTexture;
  coilEndAlbedo: THREE.CanvasTexture;
  coilEndBump: THREE.CanvasTexture;
  brushedMetalBump: THREE.CanvasTexture;
  paintFlakeBump: THREE.CanvasTexture;
  reflectiveStrip: THREE.CanvasTexture;
  rearChevron: THREE.CanvasTexture;
  tireTreadAlbedo: THREE.CanvasTexture;
  tireTreadBump: THREE.CanvasTexture;
  tireSidewallBump: THREE.CanvasTexture;
  studioFloorAlbedo: THREE.CanvasTexture;
  studioFloorRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export async function createTruckTextures(
  maxAnisotropy: number,
  onProgress?: (progress: number) => void
): Promise<TruckTextureSet> {
  const all: THREE.CanvasTexture[] = [];
  let completedSteps = 0;
  const yieldAfterTextureGroup = async () => {
    completedSteps += 1;
    onProgress?.(completedSteps / 19);
    await yieldToBrowser();
  };
  const reg = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. White LAULS Equipment Cabinet — Side Face (matches Side View)
  const cabinetSide = (() => {
    const [c, ctx] = makeCanvas(1024, 2048);
    const grad = ctx.createLinearGradient(0, 0, 1024, 2048);
    grad.addColorStop(0, '#eef1f5');
    grad.addColorStop(0.5, '#e2e6eb');
    grad.addColorStop(1, '#d3d9e0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 2048);

    // Subtle powder-coated panel hairline & inner recess bevel
    ctx.strokeStyle = 'rgba(15,23,42,0.16)';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, 988, 2012);

    drawLaulsMonogram(ctx, 512, 420, 360, '#0073b1', '#0098d4');

    ctx.fillStyle = '#0d2b4e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 188px "Outfit", "Arial Black", sans-serif';
    ctx.fillText('LAULS', 512, 780);

    ctx.fillStyle = '#183960';
    ctx.font = '600 56px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('P R I V A T E   L I M I T E D', 512, 912);

    ctx.strokeStyle = '#c89d28';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(176, 1032);
    ctx.lineTo(328, 1032);
    ctx.moveTo(696, 1032);
    ctx.lineTo(848, 1032);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = '600 50px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('SINCE 1933', 512, 1036);

    // Crisp horizontal yellow band
    ctx.fillStyle = '#f5b800';
    ctx.fillRect(0, 1292, 1024, 84);

    // Subtle stainless fasteners
    for (const [bx, by] of [
      [68, 1964],
      [956, 1964],
      [68, 76],
      [956, 76],
    ]) {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(bx - 2, by - 2, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    return reg(finalizeTexture(c, maxAnisotropy, true));
  })();
  await yieldAfterTextureGroup();

  // 2. White LAULS Equipment Cabinet — Top Face (matches Top View)
  const cabinetTop = (() => {
    const [c, ctx] = makeCanvas(1024, 2048);
    const grad = ctx.createLinearGradient(0, 0, 1024, 2048);
    grad.addColorStop(0, '#eef1f5');
    grad.addColorStop(1, '#d9dfe6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 2048);

    ctx.strokeStyle = 'rgba(15,23,42,0.18)';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 984, 2008);

    drawLaulsMonogram(ctx, 512, 660, 340, '#0073b1', '#0098d4');

    ctx.fillStyle = '#0d2b4e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 184px "Outfit", "Arial Black", sans-serif';
    ctx.fillText('LAULS', 512, 1010);

    ctx.fillStyle = '#183960';
    ctx.font = '600 54px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('P R I V A T E   L I M I T E D', 512, 1132);

    ctx.strokeStyle = '#c89d28';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(192, 1232);
    ctx.lineTo(328, 1232);
    ctx.moveTo(696, 1232);
    ctx.lineTo(832, 1232);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = '600 48px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('SINCE 1933', 512, 1236);

    ctx.fillStyle = '#f5b800';
    ctx.fillRect(0, 1440, 1024, 80);

    ctx.fillStyle = '#475569';
    for (const [bx, by] of [
      [72, 88],
      [952, 88],
      [72, 1944],
      [952, 1944],
    ]) {
      ctx.fillRect(bx - 20, by - 12, 40, 24);
    }

    return reg(finalizeTexture(c, maxAnisotropy, true));
  })();
  await yieldAfterTextureGroup();

  // 3. Rear White LAULS Center Plate (matches Rear View)
  const rearLaulsPlate = (() => {
    const [c, ctx] = makeCanvas(1024, 384);
    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, '#eaedf1');
    grad.addColorStop(1, '#d1d7de');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 384);

    ctx.strokeStyle = 'rgba(15,23,42,0.28)';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 1016, 376);

    drawLaulsMonogram(ctx, 290, 152, 155, '#0073b1', '#0098d4');

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0d2b4e';
    ctx.font = '800 112px "Outfit", "Arial Black", sans-serif';
    ctx.fillText('LAULS', 415, 130);

    ctx.fillStyle = '#183960';
    ctx.font = '600 30px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('P R I V A T E   L I M I T E D', 418, 206);

    ctx.strokeStyle = '#c89d28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(230, 294);
    ctx.lineTo(368, 294);
    ctx.moveTo(656, 294);
    ctx.lineTo(794, 294);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1e3a5f';
    ctx.font = '700 36px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('SINCE 1933', 512, 296);

    for (const [rx, ry] of [
      [28, 28],
      [996, 28],
      [28, 356],
      [996, 356],
    ]) {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(rx, ry, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(rx - 1.5, ry - 1.5, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    return reg(finalizeTexture(c, maxAnisotropy, true));
  })();
  await yieldAfterTextureGroup();

  // 4. Cab Front Roof Fairing White LAULS Branding (matches Front View)
  const roofFairingLauls = (() => {
    const [c, ctx] = makeCanvas(1024, 384);
    ctx.clearRect(0, 0, 1024, 384);

    drawLaulsMonogram(ctx, 275, 150, 165, '#ffffff', '#e6f5fc');

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 110px "Outfit", "Arial Black", sans-serif';
    ctx.fillText('LAULS', 398, 126);

    ctx.font = '600 30px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('P R I V A T E   L I M I T E D', 402, 204);

    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(220, 292);
    ctx.lineTo(362, 292);
    ctx.moveTo(662, 292);
    ctx.lineTo(804, 292);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '600 36px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('SINCE 1933', 512, 294);

    return reg(finalizeTexture(c, maxAnisotropy, true));
  })();
  await yieldAfterTextureGroup();

  // 5. Crisp High-Res SANY Wordmarks (Door, Roof, Grille, Mudflap)
  function createSanyText(
    style: 'door' | 'roof' | 'grille' | 'mudflap'
  ): THREE.CanvasTexture {
    const [c, ctx] = makeCanvas(1024, 256);
    if (style === 'mudflap') {
      ctx.fillStyle = '#15171a';
      ctx.fillRect(0, 0, 1024, 256);
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      for (let y = 0; y < 256; y += 6) {
        ctx.fillRect(0, y, 1024, 2);
      }
    } else {
      ctx.clearRect(0, 0, 1024, 256);
    }

    ctx.save();
    ctx.translate(512, 132);
    ctx.transform(1, 0, -0.26, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 166px "Outfit", "Arial Black", sans-serif';

    if (style === 'door') {
      ctx.lineWidth = 15;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText('SANY', 0, 0);
      const g = ctx.createLinearGradient(0, -70, 0, 70);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#dce3ec');
      ctx.fillStyle = g;
      ctx.fillText('SANY', 0, 0);
    } else if (style === 'roof') {
      ctx.fillStyle = '#ffffff';
      ctx.fillText('SANY', 0, 0);
    } else if (style === 'grille') {
      const grad = ctx.createLinearGradient(0, -82, 0, 82);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, '#e2e8f0');
      grad.addColorStop(0.52, '#7b8794');
      grad.addColorStop(0.62, '#cbd5e1');
      grad.addColorStop(1, '#f8fafc');
      ctx.lineWidth = 11;
      ctx.strokeStyle = '#111827';
      ctx.strokeText('SANY', 0, 0);
      ctx.fillStyle = grad;
      ctx.fillText('SANY', 0, 0);
    } else {
      ctx.fillStyle = '#dde3ea';
      ctx.font = '900 118px "Outfit", "Arial Black", sans-serif';
      ctx.fillText('SANY', 0, -28);
    }
    ctx.restore();

    return reg(finalizeTexture(c, maxAnisotropy, true));
  }

  const sanyDoor = createSanyText('door');
  const sanyRoof = createSanyText('roof');
  const sanyGrille = createSanyText('grille');
  const sanyMudflap = createSanyText('mudflap');
  await yieldAfterTextureGroup();

  // 6. Front Hexagonal Honeycomb Grille Mesh (albedo + deep bump)
  const [hexGrilleMap, hexGrilleBump] = (() => {
    const [ca, ctxA] = makeCanvas(512, 256);
    const [cb, ctxB] = makeCanvas(512, 256);
    ctxA.fillStyle = '#07080a';
    ctxA.fillRect(0, 0, 512, 256);
    ctxB.fillStyle = '#121212';
    ctxB.fillRect(0, 0, 512, 256);

    const drawHex = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    };

    const r = 10;
    const dx = r * 1.65;
    const dy = r * 1.45;
    ctxA.strokeStyle = '#2d3239';
    ctxA.lineWidth = 3.2;
    ctxB.strokeStyle = '#ececec';
    ctxB.lineWidth = 3.6;

    for (let row = -1; row < 256 / dy + 2; row++) {
      for (let col = -1; col < 512 / dx + 2; col++) {
        const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
        const cy = row * dy;
        drawHex(ctxA, cx, cy, r);
        drawHex(ctxB, cx, cy, r);
      }
    }

    ctxA.fillStyle = '#181c22';
    ctxB.fillStyle = '#ffffff';
    for (let y = 32; y < 256; y += 64) {
      ctxA.fillRect(0, y, 512, 7);
      ctxB.fillRect(0, y, 512, 7);
    }

    return [
      reg(finalizeTexture(ca, maxAnisotropy, true, 2, 1)),
      reg(finalizeTexture(cb, maxAnisotropy, false, 2, 1)),
    ];
  })();
  await yieldAfterTextureGroup();

  // 7. Front Lower Grille Red & Silver Emblem Badge
  const frontBadge = (() => {
    const [c, ctx] = makeCanvas(256, 160);
    const frameGrad = ctx.createLinearGradient(0, 0, 0, 160);
    frameGrad.addColorStop(0, '#f1f5f9');
    frameGrad.addColorStop(0.5, '#94a3b8');
    frameGrad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = frameGrad;
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(14, 14, 228, 132);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 24, 208, 112);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 44px "Outfit", sans-serif';
    ctx.fillText('SANY', 128, 66);
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HEAVY DUTY', 128, 110);

    return reg(finalizeTexture(c, maxAnisotropy, true));
  })();
  await yieldAfterTextureGroup();

  // 8. Side Cab Red/White Technical Spec Sticker
  const specSticker = (() => {
    const [c, ctx] = makeCanvas(256, 192);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 256, 56);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 186);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GVW 35T', 128, 36);

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 20px monospace';
    ctx.fillText('6x4 COIL', 128, 100);
    ctx.fillText('SANY-350', 128, 138);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(24, 158, 208, 12);

    return reg(finalizeTexture(c, maxAnisotropy, true));
  })();
  await yieldAfterTextureGroup();

  // 9. Black Industrial Diamond-Plate Flatbed Deck (albedo + bump)
  const [diamondAlbedo, diamondBump] = (() => {
    const [ca, ctxA] = makeCanvas(256, 256);
    const [cb, ctxB] = makeCanvas(256, 256);

    ctxA.fillStyle = '#1e2126';
    ctxA.fillRect(0, 0, 256, 256);
    ctxB.fillStyle = '#404040';
    ctxB.fillRect(0, 0, 256, 256);

    const drawLug = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      angle: number,
      color: string
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const step = 32;
    for (let y = 0; y < 256; y += step) {
      for (let x = 0; x < 256; x += step) {
        const flip = ((x / step + y / step) % 2) === 0;
        const ang = flip ? Math.PI / 4 : -Math.PI / 4;
        drawLug(ctxA, x + 16, y + 16, ang, '#353a42');
        drawLug(ctxB, x + 16, y + 16, ang, '#f0f0f0');
      }
    }

    return [
      reg(finalizeTexture(ca, maxAnisotropy, true, 14, 7)),
      reg(finalizeTexture(cb, maxAnisotropy, false, 14, 7)),
    ];
  })();
  await yieldAfterTextureGroup();

  // 10. Cold-Rolled Steel Coil Outer Barrel (albedo + bump + roughness micro-variation)
  const [coilOuterAlbedo, coilOuterBump, coilOuterRoughness] = (() => {
    const [ca, ctxA] = makeCanvas(1024, 512);
    const [cb, ctxB] = makeCanvas(1024, 512);
    const [cr, ctxR] = makeCanvas(1024, 512);

    const baseGrad = ctxA.createLinearGradient(0, 0, 0, 512);
    baseGrad.addColorStop(0, '#9aa3ad');
    baseGrad.addColorStop(0.22, '#bac3cd');
    baseGrad.addColorStop(0.5, '#8a949e');
    baseGrad.addColorStop(0.78, '#b2bcc6');
    baseGrad.addColorStop(1, '#828c96');
    ctxA.fillStyle = baseGrad;
    ctxA.fillRect(0, 0, 1024, 512);

    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, 1024, 512);
    ctxR.fillStyle = '#484848'; // Base roughness ~0.28
    ctxR.fillRect(0, 0, 1024, 512);

    let seed = 4201;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // High-density cold-rolled circumferential micro-scratches & rolling streaks
    for (let i = 0; i < 620; i++) {
      const y = (i / 620) * 512;
      const shade = 152 + Math.sin(i * 1.9) * 32 + Math.cos(i * 0.41) * 20;
      ctxA.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 9}, 0.18)`;
      ctxA.fillRect(0, y, 1024, 1.4);

      const bVal = Math.floor(128 + Math.sin(i * 2.3) * 42 + (rand() - 0.5) * 24);
      ctxB.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      ctxB.fillRect(0, y, 1024, 1.3);

      const rVal = Math.floor(58 + Math.sin(i * 0.7) * 22 + rand() * 18);
      ctxR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      ctxR.fillRect(0, y, 1024, 1.6);
    }

    // Subtle longitudinal edge mill-scale darkening near coil ends
    const edgeL = ctxA.createLinearGradient(0, 0, 110, 0);
    edgeL.addColorStop(0, 'rgba(35, 42, 52, 0.34)');
    edgeL.addColorStop(1, 'rgba(35, 42, 52, 0)');
    ctxA.fillStyle = edgeL;
    ctxA.fillRect(0, 0, 110, 512);

    const edgeR = ctxA.createLinearGradient(1024, 0, 914, 0);
    edgeR.addColorStop(0, 'rgba(35, 42, 52, 0.34)');
    edgeR.addColorStop(1, 'rgba(35, 42, 52, 0)');
    ctxA.fillStyle = edgeR;
    ctxA.fillRect(914, 0, 110, 512);

    return [
      reg(finalizeTexture(ca, maxAnisotropy, true)),
      reg(finalizeTexture(cb, maxAnisotropy, false)),
      reg(finalizeTexture(cr, maxAnisotropy, false)),
    ];
  })();
  await yieldAfterTextureGroup();

  // 11. Steel Coil End Face — High-Res Concentric Wound Sheet Layers
  const [coilEndAlbedo, coilEndBump] = (() => {
    const size = 1024;
    const cx = size / 2;
    const cy = size / 2;
    const [ca, ctxA] = makeCanvas(size, size);
    const [cb, ctxB] = makeCanvas(size, size);

    ctxA.fillStyle = '#9aa4ae';
    ctxA.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, size, size);

    // Anisotropic radial brushed highlight sweep (Cycles metallic sheen)
    for (let deg = 0; deg < 360; deg += 0.75) {
      const rad = (deg * Math.PI) / 180;
      const highlight = Math.pow(Math.abs(Math.cos(rad - 0.55)), 2.4);
      const lum = Math.round(122 + highlight * 114);
      ctxA.strokeStyle = `rgb(${lum},${lum + 4},${lum + 10})`;
      ctxA.lineWidth = 4;
      ctxA.beginPath();
      ctxA.moveTo(cx, cy);
      ctxA.lineTo(cx + Math.cos(rad) * 520, cy + Math.sin(rad) * 520);
      ctxA.stroke();
    }

    // Concentric tightly wound steel sheet edges (fine dark seam + crisp bright edge)
    for (let r = 205; r <= 512; r += 2.2) {
      const osc = Math.sin(r * 1.15) * 0.5 + 0.5;
      const dark = osc > 0.48;
      ctxA.strokeStyle = dark
        ? 'rgba(20, 26, 34, 0.52)'
        : 'rgba(248, 251, 255, 0.36)';
      ctxA.lineWidth = 1.15;
      ctxA.beginPath();
      ctxA.arc(cx, cy, r, 0, Math.PI * 2);
      ctxA.stroke();

      ctxB.strokeStyle = dark ? '#242424' : '#f2f2f2';
      ctxB.lineWidth = 1.25;
      ctxB.beginPath();
      ctxB.arc(cx, cy, r, 0, Math.PI * 2);
      ctxB.stroke();
    }

    return [
      reg(finalizeTexture(ca, maxAnisotropy, true)),
      reg(finalizeTexture(cb, maxAnisotropy, false)),
    ];
  })();
  await yieldAfterTextureGroup();

  // 12. Fine Brushed Stainless / Machined Metal Bump Map
  const brushedMetalBump = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);
    let seed = 7717;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let y = 0; y < 512; y++) {
      const v = Math.floor(110 + rand() * 36);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 512, 1);
    }
    // Subtle micro-scratches
    for (let i = 0; i < 120; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const len = 18 + rand() * 64;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(220,220,220,0.28)' : 'rgba(40,40,40,0.28)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rand() - 0.5) * 4);
      ctx.stroke();
    }
    return reg(finalizeTexture(c, maxAnisotropy, false, 2, 2));
  })();
  await yieldAfterTextureGroup();

  // 13. Subtle Metallic Automotive Paint Micro-Flake Bump Map
  const paintFlakeBump = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    let seed = 3133;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 6500; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const v = Math.floor(112 + rand() * 32);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    return reg(finalizeTexture(c, maxAnisotropy, false, 8, 8));
  })();
  await yieldAfterTextureGroup();

  // 14. Red & White Reflective Conspicuity Tape
  const reflectiveStrip = (() => {
    const [c, ctx] = makeCanvas(512, 64);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 256, 64);

    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.lineWidth = 1.2;
    for (let x = -64; x < 576; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 64, 64);
      ctx.stroke();
    }

    return reg(finalizeTexture(c, maxAnisotropy, true, 12, 1));
  })();
  await yieldAfterTextureGroup();

  // 15. Rear Underride Bar Red/Yellow Diagonal Chevrons + 2 White Center Reflectors
  const rearChevron = (() => {
    const [c, ctx] = makeCanvas(1024, 128);
    ctx.fillStyle = '#f5c200';
    ctx.fillRect(0, 0, 1024, 128);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 340, 128);
    ctx.clip();
    ctx.fillStyle = '#dc2626';
    for (let x = -160; x < 480; x += 88) {
      ctx.beginPath();
      ctx.moveTo(x, 128);
      ctx.lineTo(x + 44, 128);
      ctx.lineTo(x + 114, 0);
      ctx.lineTo(x + 70, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(684, 0, 340, 128);
    ctx.clip();
    ctx.fillStyle = '#dc2626';
    for (let x = 620; x < 1180; x += 88) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 44, 0);
      ctx.lineTo(x + 114, 128);
      ctx.lineTo(x + 70, 128);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(340, 0, 344, 128);

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(384, 24, 96, 80);
    ctx.fillRect(544, 24, 96, 80);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(384, 24, 96, 80);
    ctx.strokeRect(544, 24, 96, 80);

    return reg(finalizeTexture(c, maxAnisotropy, true));
  })();
  await yieldAfterTextureGroup();

  // 16. Deep Heavy Commercial Tire Tread (albedo + high-relief bump)
  const [tireTreadAlbedo, tireTreadBump] = (() => {
    const [ca, ctxA] = makeCanvas(512, 256);
    const [cb, ctxB] = makeCanvas(512, 256);

    ctxA.fillStyle = '#181a1e';
    ctxA.fillRect(0, 0, 512, 256);
    ctxB.fillStyle = '#dedede';
    ctxB.fillRect(0, 0, 512, 256);

    // 4 deep circumferential rain grooves
    const grooveYs = [46, 102, 154, 210];
    for (const gy of grooveYs) {
      ctxA.fillStyle = '#08090b';
      ctxA.fillRect(0, gy - 9, 512, 18);
      ctxB.fillStyle = '#080808';
      ctxB.fillRect(0, gy - 9, 512, 18);
    }

    // Heavy diagonal shoulder blocks & center zigzag sipes
    ctxA.fillStyle = '#0d0f12';
    ctxB.fillStyle = '#1e1e1e';
    for (let x = 0; x < 512; x += 26) {
      ctxA.fillRect(x, 0, 9, 36);
      ctxA.fillRect(x + 11, 220, 9, 36);
      ctxB.fillRect(x, 0, 9, 36);
      ctxB.fillRect(x + 11, 220, 9, 36);

      ctxA.fillRect(x + 6, 56, 7, 38);
      ctxA.fillRect(x + 18, 162, 7, 38);
      ctxB.fillRect(x + 6, 56, 7, 38);
      ctxB.fillRect(x + 18, 162, 7, 38);
    }

    return [
      reg(finalizeTexture(ca, maxAnisotropy, true, 7, 1)),
      reg(finalizeTexture(cb, maxAnisotropy, false, 7, 1)),
    ];
  })();
  await yieldAfterTextureGroup();

  // 17. Tire Sidewall Molded Ribbing & Shoulder Lugs Bump
  const tireSidewallBump = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#bcbcbc';
    ctx.lineWidth = 4;
    for (const r of [162, 180, 208, 222]) {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial sidewall buttress ribs around outer shoulder
    ctx.strokeStyle = '#484848';
    ctx.lineWidth = 6.5;
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 224, 256 + Math.sin(a) * 224);
      ctx.lineTo(256 + Math.cos(a) * 254, 256 + Math.sin(a) * 254);
      ctx.stroke();
    }

    // Subtle molded sidewall lettering arc marks
    ctx.strokeStyle = '#c8c8c8';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const start = (i * Math.PI) / 2 + 0.18;
      ctx.beginPath();
      ctx.arc(256, 256, 194, start, start + 0.85);
      ctx.stroke();
    }

    return reg(finalizeTexture(c, maxAnisotropy, false));
  })();
  await yieldAfterTextureGroup();

  // 18. Silky Dark Charcoal-Grey Automotive Studio Cyclorama Floor (albedo + satin micro-roughness)
  const [studioFloorAlbedo, studioFloorRoughness] = (() => {
    const [ca, ctxA] = makeCanvas(512, 512);
    const [cr, ctxR] = makeCanvas(512, 512);
    ctxA.fillStyle = '#1b1f26';
    ctxA.fillRect(0, 0, 512, 512);
    ctxR.fillStyle = '#787878'; // Smooth ~0.47 satin automotive studio floor roughness
    ctxR.fillRect(0, 0, 512, 512);

    let seed = 1933;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Ultra-fine subtle architectural mineral grain (no visible spots or blotches)
    for (let i = 0; i < 6000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = Math.floor(27 + (rand() - 0.5) * 5);
      ctxA.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctxA.fillRect(x, y, 1.5, 1.5);

      const rv = Math.floor(120 + (rand() - 0.5) * 14);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(x, y, 2, 2);
    }

    return [
      reg(finalizeTexture(ca, maxAnisotropy, true, 6, 6)),
      reg(finalizeTexture(cr, maxAnisotropy, false, 6, 6)),
    ];
  })();
  await yieldAfterTextureGroup();

  // 19. High-Contrast Multi-Zone Ambient Occlusion Contact Shadow under Truck & 10 Tires
  const contactShadow = (() => {
    const [c, ctx] = makeCanvas(1024, 512);
    ctx.clearRect(0, 0, 1024, 512);

    // Broad soft truck underbody ambient occlusion footprint
    const mainGrad = ctx.createRadialGradient(512, 256, 60, 512, 256, 460);
    mainGrad.addColorStop(0, 'rgba(2, 4, 8, 0.86)');
    mainGrad.addColorStop(0.55, 'rgba(3, 5, 10, 0.62)');
    mainGrad.addColorStop(0.82, 'rgba(4, 6, 12, 0.22)');
    mainGrad.addColorStop(1, 'rgba(4, 6, 12, 0.0)');
    ctx.fillStyle = mainGrad;
    ctx.fillRect(0, 0, 1024, 512);

    // Deep pitch-dark contact pools directly beneath the 3 axles' tire footprints
    // Plane spans X: [-5.4..+5.4] -> u in [0..1024], Z: [-2.05..+2.05] -> v in [0..512]
    const drawTirePool = (wx: number, wz: number, rx: number, rz: number) => {
      const px = ((wx + 5.4) / 10.8) * 1024;
      const py = ((wz + 2.05) / 4.1) * 512;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(rx, rz);
      const g = ctx.createRadialGradient(0, 0, 0.15, 0, 0, 1);
      g.addColorStop(0, 'rgba(0, 0, 0, 0.96)');
      g.addColorStop(0.65, 'rgba(0, 0, 0, 0.65)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Front steer tires
    drawTirePool(2.95, 1.05, 62, 34);
    drawTirePool(2.95, -1.05, 62, 34);
    // Forward tandem duals
    drawTirePool(-1.55, 0.89, 64, 54);
    drawTirePool(-1.55, -0.89, 64, 54);
    // Rear tandem duals
    drawTirePool(-2.90, 0.89, 64, 54);
    drawTirePool(-2.90, -0.89, 64, 54);

    return reg(finalizeTexture(c, maxAnisotropy, true));
  })();
  await yieldAfterTextureGroup();

  return {
    cabinetSide,
    cabinetTop,
    rearLaulsPlate,
    roofFairingLauls,
    sanyDoor,
    sanyRoof,
    sanyGrille,
    sanyMudflap,
    hexGrilleMap,
    hexGrilleBump,
    frontBadge,
    specSticker,
    diamondAlbedo,
    diamondBump,
    coilOuterAlbedo,
    coilOuterBump,
    coilOuterRoughness,
    coilEndAlbedo,
    coilEndBump,
    brushedMetalBump,
    paintFlakeBump,
    reflectiveStrip,
    rearChevron,
    tireTreadAlbedo,
    tireTreadBump,
    tireSidewallBump,
    studioFloorAlbedo,
    studioFloorRoughness,
    contactShadow,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
