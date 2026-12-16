import * as THREE from 'three';

export interface CraneMaterialLibrary {
  blueSteel: THREE.MeshPhysicalMaterial;
  blueSteelDark: THREE.MeshStandardMaterial;
  steelGrating: THREE.MeshStandardMaterial;
  bareSteel: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  forgedHookSteel: THREE.MeshStandardMaterial;
  wireRope: THREE.MeshStandardMaterial;
  cabinWhite: THREE.MeshPhysicalMaterial;
  cabinGlass: THREE.MeshPhysicalMaterial;
  rubberTrim: THREE.MeshStandardMaterial;
  cabinInterior: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  concreteFoundation: THREE.MeshStandardMaterial;
  hazardStripes: THREE.MeshStandardMaterial;
  hazardYellow: THREE.MeshStandardMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
  allMaterials: THREE.Material[];
  dispose: () => void;
}

/** Deterministic PRNG for repeatable procedural surface textures */
function createSeededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createPaintedSteelMaps(maxAnisotropy: number) {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Deep industrial cobalt-royal blue matching the reference tower crane
  aCtx.fillStyle = '#0749a6';
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#6c6c6c';
  rCtx.fillRect(0, 0, size, size);

  const rand = createSeededRandom(4219);

  // Subtle powder-coat orange-peel grain & industrial weather streaks
  for (let i = 0; i < 4800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 2.2;
    const delta = (rand() - 0.5) * 16;

    const shade = Math.max(0, Math.min(255, Math.round(128 + delta * 1.4)));
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(x, y, r, r);

    const rShade = Math.max(70, Math.min(165, Math.round(108 + delta * 2.1)));
    rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
    rCtx.fillRect(x, y, r * 1.5, r * 1.5);

    if (rand() > 0.72) {
      aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(5,20,48,0.045)';
      aCtx.fillRect(x, y, r * 2.2, r * 2.2);
    }
  }

  // Subtle brushed / rolled mill-steel streaks under paint
  for (let i = 0; i < 120; i++) {
    const y = rand() * size;
    const alpha = 0.018 + rand() * 0.022;
    aCtx.fillStyle = rand() > 0.5 ? `rgba(190,225,255,${alpha})` : `rgba(4,24,64,${alpha})`;
    aCtx.fillRect(0, y, size, 1 + rand() * 2);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function createConcreteMaps(maxAnisotropy: number, baseHex: string, seed: number) {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  aCtx.fillStyle = baseHex;
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = createSeededRandom(seed);

  // Subtle mottled formwork patches
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 18 + rand() * 58;
    const grad = aCtx.createRadialGradient(x, y, 2, x, y, rad);
    const light = rand() > 0.45;
    grad.addColorStop(0, light ? 'rgba(245,248,252,0.08)' : 'rgba(65,72,82,0.08)');
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    aCtx.fillStyle = grad;
    aCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine mineral aggregate & air-pocket pores
  for (let i = 0; i < 8500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 2.5;
    const h = 1 + rand() * 2.5;
    const v = rand();
    if (v > 0.65) {
      aCtx.fillStyle = 'rgba(255,255,255,0.08)';
      bCtx.fillStyle = 'rgb(156,156,156)';
    } else if (v < 0.25) {
      aCtx.fillStyle = 'rgba(55,60,68,0.11)';
      bCtx.fillStyle = 'rgb(96,96,96)';
    } else {
      aCtx.fillStyle = 'rgba(110,115,122,0.06)';
      bCtx.fillStyle = 'rgb(122,122,122)';
    }
    aCtx.fillRect(x, y, w, h);
    bCtx.fillRect(x, y, w, h);
  }

  // Subtle cast concrete horizontal seam lines
  for (let y = 128; y < size; y += 128) {
    aCtx.fillStyle = 'rgba(60,66,74,0.12)';
    aCtx.fillRect(0, y, size, 2);
    bCtx.fillStyle = 'rgb(88,88,88)';
    bCtx.fillRect(0, y, size, 2);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createHazardStripeMaps(maxAnisotropy: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich industrial safety amber-yellow matching reference hook block
  ctx.fillStyle = '#f5a600';
  ctx.fillRect(0, 0, size, size);

  // Bold 45-degree jet-black hazard stripes
  ctx.fillStyle = '#0b0d12';
  const stripeW = 64;
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-Math.PI / 4);
  for (let x = -size * 1.5; x < size * 1.5; x += stripeW * 2) {
    ctx.fillRect(x, -size * 1.5, stripeW, size * 3);
  }
  ctx.restore();

  // Subtle metallic wear speckles so it reads as painted heavy steel, not flat graphic
  const rand = createSeededRandom(9001);
  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,210,0.06)' : 'rgba(10,12,16,0.08)';
    ctx.fillRect(x, y, 1.5 + rand() * 2, 1.5 + rand() * 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;
  return map;
}

function createWireRopeMaps(maxAnisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5c6470';
  ctx.fillRect(0, 0, size, size);

  // Diagonal braided steel wire strands
  ctx.strokeStyle = '#252a32';
  ctx.lineWidth = 5;
  for (let i = -size; i < size * 2; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size * 0.5, size);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8b95a3';
  ctx.lineWidth = 2;
  for (let i = -size + 6; i < size * 2; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size * 0.5, size);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 24);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(canvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 24);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createGratingMaps(maxAnisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#09438a';
  ctx.fillRect(0, 0, size, size);

  // Industrial steel walkway grating grid
  ctx.strokeStyle = '#1472db';
  ctx.lineWidth = 4;
  for (let i = 0; i <= size; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(canvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 6);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createBrushedSteelBump(maxAnisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const rand = createSeededRandom(3141);
  for (let y = 0; y < size; y++) {
    const v = Math.round(108 + rand() * 42);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1);
  }

  const bump = new THREE.CanvasTexture(canvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2);
  bump.anisotropy = maxAnisotropy;
  return bump;
}

export function createCraneMaterials(maxAnisotropy: number, isSoftwareGl: boolean): CraneMaterialLibrary {
  const textures: THREE.Texture[] = [];

  const blueMaps = createPaintedSteelMaps(maxAnisotropy);
  textures.push(blueMaps.map, blueMaps.bumpMap, blueMaps.roughnessMap);

  const concreteBallastMaps = createConcreteMaps(maxAnisotropy, '#9ba0a7', 7711);
  textures.push(concreteBallastMaps.map, concreteBallastMaps.bumpMap);

  const concreteBaseMaps = createConcreteMaps(maxAnisotropy, '#9399a1', 8822);
  textures.push(concreteBaseMaps.map, concreteBaseMaps.bumpMap);

  const hazardMap = createHazardStripeMaps(maxAnisotropy);
  textures.push(hazardMap);

  const ropeMaps = createWireRopeMaps(maxAnisotropy);
  textures.push(ropeMaps.map, ropeMaps.bumpMap);

  const gratingMaps = createGratingMaps(maxAnisotropy);
  textures.push(gratingMaps.map, gratingMaps.bumpMap);

  const brushedBump = createBrushedSteelBump(maxAnisotropy);
  textures.push(brushedBump);

  // 1. Primary Industrial Blue Painted Steel
  const blueSteel = new THREE.MeshPhysicalMaterial({
    name: 'MAT_Industrial_Blue_Steel',
    color: 0xffffff,
    map: blueMaps.map,
    bumpMap: blueMaps.bumpMap,
    bumpScale: 0.01,
    roughnessMap: blueMaps.roughnessMap,
    roughness: 0.38,
    metalness: 0.42,
    clearcoat: 0.28,
    clearcoatRoughness: 0.30,
    envMapIntensity: 0.85,
  });

  // 2. Deeper Industrial Blue Steel (gussets, brackets, inner frame)
  const blueSteelDark = new THREE.MeshStandardMaterial({
    name: 'MAT_Industrial_Blue_Dark',
    color: 0x053478,
    bumpMap: blueMaps.bumpMap,
    bumpScale: 0.008,
    roughness: 0.46,
    metalness: 0.44,
    envMapIntensity: 0.75,
  });

  // 3. Walkways / Maintenance Grating
  const steelGrating = new THREE.MeshStandardMaterial({
    name: 'MAT_Walkway_Grating',
    color: 0xffffff,
    map: gratingMaps.map,
    bumpMap: gratingMaps.bumpMap,
    bumpScale: 0.015,
    roughness: 0.58,
    metalness: 0.42,
    envMapIntensity: 0.85,
  });

  // 4. Bare Machined / Galvanized Bolted Steel (bolts, pins, rollers)
  const bareSteel = new THREE.MeshStandardMaterial({
    name: 'MAT_Machined_Bolted_Steel',
    color: 0xa6b0bc,
    bumpMap: brushedBump,
    bumpScale: 0.005,
    roughness: 0.32,
    metalness: 0.88,
    envMapIntensity: 1.25,
  });

  // 5. Dark Gunmetal Machinery Steel (slewing gear, pulley drums, collars)
  const darkSteel = new THREE.MeshStandardMaterial({
    name: 'MAT_Dark_Machinery_Steel',
    color: 0x2c333d,
    bumpMap: brushedBump,
    bumpScale: 0.006,
    roughness: 0.40,
    metalness: 0.82,
    envMapIntensity: 1.15,
  });

  // 6. Forged Lifting Hook Steel
  const forgedHookSteel = new THREE.MeshStandardMaterial({
    name: 'MAT_Forged_Hook_Steel',
    color: 0x7d8794,
    bumpMap: brushedBump,
    bumpScale: 0.009,
    roughness: 0.34,
    metalness: 0.88,
    envMapIntensity: 1.3,
  });

  // 7. Braided Steel Wire Rope
  const wireRope = new THREE.MeshStandardMaterial({
    name: 'MAT_Steel_Wire_Rope',
    color: 0xffffff,
    map: ropeMaps.map,
    bumpMap: ropeMaps.bumpMap,
    bumpScale: 0.014,
    roughness: 0.42,
    metalness: 0.78,
    envMapIntensity: 1.1,
  });

  // 8. White Painted Operator Cabin Metal
  const cabinWhite = new THREE.MeshPhysicalMaterial({
    name: 'MAT_Cabin_White_Enamel',
    color: 0xe8edf3,
    bumpMap: blueMaps.bumpMap,
    bumpScale: 0.003,
    roughness: 0.28,
    metalness: 0.14,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.1,
  });

  // 9. Dark Tinted Cabin Glass (dark reflective smoked glass showing subtle interior depth)
  const cabinGlass = new THREE.MeshPhysicalMaterial({
    name: 'MAT_Cabin_Tinted_Glass',
    color: 0x101c2a,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    ior: 1.52,
    transparent: true,
    opacity: isSoftwareGl ? 0.78 : 0.82,
    envMapIntensity: 1.45,
    depthWrite: false,
  });

  // 10. Rubber Window Seals & Frame Trim
  const rubberTrim = new THREE.MeshStandardMaterial({
    name: 'MAT_Rubber_Window_Trim',
    color: 0x161a20,
    roughness: 0.84,
    metalness: 0.06,
  });

  // 11. Cabin Interior Console & Seat
  const cabinInterior = new THREE.MeshStandardMaterial({
    name: 'MAT_Cabin_Interior',
    color: 0x262d38,
    roughness: 0.78,
    metalness: 0.12,
  });

  // 12. Concrete Counterweight Ballast
  const concrete = new THREE.MeshStandardMaterial({
    name: 'MAT_Concrete_Ballast',
    color: 0xffffff,
    map: concreteBallastMaps.map,
    bumpMap: concreteBallastMaps.bumpMap,
    bumpScale: 0.032,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.35,
  });

  // 13. Concrete Foundation Plinth
  const concreteFoundation = new THREE.MeshStandardMaterial({
    name: 'MAT_Concrete_Foundation',
    color: 0xffffff,
    map: concreteBaseMaps.map,
    bumpMap: concreteBaseMaps.bumpMap,
    bumpScale: 0.034,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.35,
  });

  // 14. Yellow-Black Diagonal Hazard Stripes (Hook Block)
  const hazardStripes = new THREE.MeshStandardMaterial({
    name: 'MAT_Hook_Hazard_Stripes',
    color: 0xffffff,
    map: hazardMap,
    bumpMap: blueMaps.bumpMap,
    bumpScale: 0.005,
    roughness: 0.32,
    metalness: 0.20,
    emissive: 0x382400,
    emissiveIntensity: 0.22,
    envMapIntensity: 1.1,
  });

  // 15. Safety Yellow Beveled Rim
  const hazardYellow = new THREE.MeshStandardMaterial({
    name: 'MAT_Hook_Safety_Yellow',
    color: 0xe69f00,
    roughness: 0.34,
    metalness: 0.24,
    envMapIntensity: 1.05,
  });

  // 16. Aviation Obstruction Beacon (top of tower head)
  const beaconRed = new THREE.MeshStandardMaterial({
    name: 'MAT_Aviation_Beacon',
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.1,
  });

  const allMaterials: THREE.Material[] = [
    blueSteel,
    blueSteelDark,
    steelGrating,
    bareSteel,
    darkSteel,
    forgedHookSteel,
    wireRope,
    cabinWhite,
    cabinGlass,
    rubberTrim,
    cabinInterior,
    concrete,
    concreteFoundation,
    hazardStripes,
    hazardYellow,
    beaconRed,
  ];

  return {
    blueSteel,
    blueSteelDark,
    steelGrating,
    bareSteel,
    darkSteel,
    forgedHookSteel,
    wireRope,
    cabinWhite,
    cabinGlass,
    rubberTrim,
    cabinInterior,
    concrete,
    concreteFoundation,
    hazardStripes,
    hazardYellow,
    beaconRed,
    textures,
    allMaterials,
    dispose: () => {
      for (const tex of textures) tex.dispose();
      for (const mat of allMaterials) mat.dispose();
    },
  };
}
