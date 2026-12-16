import * as THREE from 'three';
import type { TruckTextureSet } from './textures';

export interface TruckMaterialSet {
  cabBlue: THREE.MeshPhysicalMaterial;
  cabBlueDark: THREE.MeshStandardMaterial;
  yellowAccent: THREE.MeshPhysicalMaterial;
  matteBlackTrim: THREE.MeshStandardMaterial;
  chassisBlack: THREE.MeshStandardMaterial;
  diamondDeck: THREE.MeshStandardMaterial;
  cabinetWhite: THREE.MeshPhysicalMaterial;
  cabinetSideFace: THREE.MeshPhysicalMaterial;
  cabinetTopFace: THREE.MeshPhysicalMaterial;
  rearLaulsPlate: THREE.MeshStandardMaterial;
  roofFairingDecal: THREE.MeshStandardMaterial;
  sanyDoorDecal: THREE.MeshStandardMaterial;
  sanyRoofDecal: THREE.MeshStandardMaterial;
  sanyGrilleDecal: THREE.MeshStandardMaterial;
  sanyMudflap: THREE.MeshStandardMaterial;
  frontBadge: THREE.MeshStandardMaterial;
  specSticker: THREE.MeshStandardMaterial;
  hexGrille: THREE.MeshStandardMaterial;
  chrome: THREE.MeshPhysicalMaterial;
  brushedAluminum: THREE.MeshStandardMaterial;
  fuelTankMetal: THREE.MeshStandardMaterial;
  windshieldGlass: THREE.MeshPhysicalMaterial;
  sunroofGlass: THREE.MeshPhysicalMaterial;
  mirrorGlass: THREE.MeshStandardMaterial;
  interiorDark: THREE.MeshStandardMaterial;
  interiorSeat: THREE.MeshStandardMaterial;
  headlightLed: THREE.MeshStandardMaterial;
  headlightLens: THREE.MeshPhysicalMaterial;
  amberLight: THREE.MeshStandardMaterial;
  redTailLight: THREE.MeshStandardMaterial;
  whiteReverseLight: THREE.MeshStandardMaterial;
  reflectiveStrip: THREE.MeshStandardMaterial;
  rearChevron: THREE.MeshStandardMaterial;
  tireRubber: THREE.MeshStandardMaterial;
  tireSidewall: THREE.MeshStandardMaterial;
  wheelRim: THREE.MeshStandardMaterial;
  wheelHubDark: THREE.MeshStandardMaterial;
  coilOuterSteel: THREE.MeshPhysicalMaterial;
  coilEndSteel: THREE.MeshPhysicalMaterial;
  coilInnerSteel: THREE.MeshStandardMaterial;
  coilStrapBlack: THREE.MeshStandardMaterial;
  cradleBronzeSteel: THREE.MeshStandardMaterial;
  cradleTimberPad: THREE.MeshStandardMaterial;
  chainBrassAlloy: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createTruckMaterials(
  textures: TruckTextureSet,
  isSoftwareGl: boolean
): TruckMaterialSet {
  const all: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    all.push(m);
    return m;
  };

  // Rich metallic turquoise-cerulean automotive clearcoat paint (Blender Cycles quality!)
  const cabBlue = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x006ea8,
      metalness: 0.42,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      bumpMap: textures.paintFlakeBump,
      bumpScale: 0.0012,
      envMapIntensity: 1.32,
    })
  );

  // Deep shadow seam / panel gap blue
  const cabBlueDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x00496c,
      metalness: 0.28,
      roughness: 0.55,
      envMapIntensity: 0.7,
    })
  );

  // Glossy automotive high-visibility golden-yellow safety stripe paint
  const yellowAccent = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4b600,
      metalness: 0.12,
      roughness: 0.26,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.1,
    })
  );

  // Textured satin industrial ABS plastic & rubber trim
  const matteBlackTrim = reg(
    new THREE.MeshStandardMaterial({
      color: 0x191d23,
      metalness: 0.12,
      roughness: 0.62,
      envMapIntensity: 0.9,
    })
  );

  // Heavy powder-coated dark steel chassis frame
  const chassisBlack = reg(
    new THREE.MeshStandardMaterial({
      color: 0x161a20,
      metalness: 0.48,
      roughness: 0.48,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.002,
      envMapIntensity: 1.05,
    })
  );

  const diamondDeck = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.diamondAlbedo,
      bumpMap: textures.diamondBump,
      bumpScale: 0.018,
      metalness: 0.56,
      roughness: 0.46,
      envMapIntensity: 1.15,
    })
  );

  // Powder-coated satin-white industrial steel cabinet
  const cabinetWhite = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xe4e8ed,
      metalness: 0.14,
      roughness: 0.28,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.0,
    })
  );

  const cabinetSideFace = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.cabinetSide,
      metalness: 0.12,
      roughness: 0.28,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.0,
    })
  );

  const cabinetTopFace = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.cabinetTop,
      metalness: 0.12,
      roughness: 0.28,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.95,
    })
  );

  const rearLaulsPlate = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.rearLaulsPlate,
      metalness: 0.18,
      roughness: 0.30,
      envMapIntensity: 0.95,
    })
  );

  const roofFairingDecal = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.roofFairingLauls,
      transparent: true,
      roughness: 0.24,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  const sanyDoorDecal = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sanyDoor,
      transparent: true,
      roughness: 0.22,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  const sanyRoofDecal = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sanyRoof,
      transparent: true,
      roughness: 0.24,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  const sanyGrilleDecal = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sanyGrille,
      transparent: true,
      roughness: 0.12,
      metalness: 0.92,
      envMapIntensity: 1.5,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  const sanyMudflap = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sanyMudflap,
      roughness: 0.86,
      metalness: 0.04,
      side: THREE.FrontSide,
    })
  );

  const frontBadge = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.frontBadge,
      roughness: 0.20,
      metalness: 0.55,
      envMapIntensity: 1.25,
    })
  );

  const specSticker = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.specSticker,
      roughness: 0.30,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  const hexGrille = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.hexGrilleMap,
      bumpMap: textures.hexGrilleBump,
      bumpScale: 0.018,
      roughness: 0.48,
      metalness: 0.35,
      envMapIntensity: 1.0,
    })
  );

  // Mirror-polished automotive chrome
  const chrome = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xf0f4f8,
      metalness: 0.98,
      roughness: 0.08,
      clearcoat: 0.5,
      envMapIntensity: 1.65,
    })
  );

  // Brushed stainless steel / machined alloy
  const brushedAluminum = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc8d0d8,
      metalness: 0.88,
      roughness: 0.26,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.004,
      envMapIntensity: 1.35,
    })
  );

  // Anodized gunmetal industrial fuel tank & heavy steel housings
  const fuelTankMetal = reg(
    new THREE.MeshStandardMaterial({
      color: 0x3b414a,
      metalness: 0.78,
      roughness: 0.30,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.0035,
      envMapIntensity: 1.3,
    })
  );

  // Realistic tinted automotive laminated windshield glass with studio reflections
  const windshieldGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x162834,
      metalness: 0.14,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: isSoftwareGl ? 0.50 : 0.45,
      depthWrite: false,
      envMapIntensity: 1.8,
    })
  );

  const sunroofGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x0e151c,
      metalness: 0.18,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.45,
    })
  );

  const mirrorGlass = reg(
    new THREE.MeshStandardMaterial({
      color: 0xe6eef6,
      metalness: 0.98,
      roughness: 0.04,
      envMapIntensity: 1.75,
    })
  );

  const interiorDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1e232a,
      roughness: 0.88,
      metalness: 0.08,
    })
  );

  const interiorSeat = reg(
    new THREE.MeshStandardMaterial({
      color: 0x38404a,
      roughness: 0.90,
      metalness: 0.04,
    })
  );

  const headlightLed = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xebf6ff,
      emissiveIntensity: 2.2,
      roughness: 0.12,
      metalness: 0.05,
    })
  );

  const headlightLens = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff,
      metalness: 0.12,
      roughness: 0.05,
      transparent: true,
      opacity: 0.36,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false,
      envMapIntensity: 1.8,
    })
  );

  const amberLight = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf57c00,
      emissive: 0xe66200,
      emissiveIntensity: 0.85,
      roughness: 0.16,
      metalness: 0.12,
    })
  );

  const redTailLight = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd50a0a,
      emissive: 0xb80000,
      emissiveIntensity: 0.90,
      roughness: 0.16,
      metalness: 0.12,
    })
  );

  const whiteReverseLight = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0xdbe6f2,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.1,
    })
  );

  const reflectiveStrip = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.reflectiveStrip,
      roughness: 0.20,
      metalness: 0.26,
      envMapIntensity: 1.15,
    })
  );

  const rearChevron = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.rearChevron,
      roughness: 0.26,
      metalness: 0.20,
      envMapIntensity: 1.05,
    })
  );

  // Realistic vulcanized commercial truck tire rubber
  const tireRubber = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.tireTreadAlbedo,
      bumpMap: textures.tireTreadBump,
      bumpScale: 0.028,
      roughness: 0.84,
      metalness: 0.05,
      envMapIntensity: 0.65,
    })
  );

  const tireSidewall = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1d2025,
      bumpMap: textures.tireSidewallBump,
      bumpScale: 0.020,
      roughness: 0.80,
      metalness: 0.05,
      envMapIntensity: 0.72,
    })
  );

  // Machined metallic truck wheel rim steel/alloy
  const wheelRim = reg(
    new THREE.MeshStandardMaterial({
      color: 0xaab3bd,
      metalness: 0.88,
      roughness: 0.24,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.003,
      envMapIntensity: 1.35,
    })
  );

  const wheelHubDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x20242a,
      metalness: 0.65,
      roughness: 0.40,
      envMapIntensity: 1.0,
    })
  );

  // Hero cold-rolled metallic steel coil with anisotropic studio sheen & micro-scratches
  const coilOuterSteel = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.coilOuterAlbedo,
      bumpMap: textures.coilOuterBump,
      bumpScale: 0.011,
      roughnessMap: textures.coilOuterRoughness,
      metalness: 0.94,
      roughness: 1.0, // Driven by roughnessMap (~0.24..0.34)
      clearcoat: 0.18,
      clearcoatRoughness: 0.28,
      envMapIntensity: 1.45,
    })
  );

  const coilEndSteel = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.coilEndAlbedo,
      bumpMap: textures.coilEndBump,
      bumpScale: 0.020,
      metalness: 0.90,
      roughness: 0.28,
      envMapIntensity: 1.38,
    })
  );

  const coilInnerSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0x22272f,
      metalness: 0.78,
      roughness: 0.48,
      side: THREE.DoubleSide,
      envMapIntensity: 0.7,
    })
  );

  const coilStrapBlack = reg(
    new THREE.MeshStandardMaterial({
      color: 0x16191f,
      metalness: 0.72,
      roughness: 0.28,
      envMapIntensity: 1.2,
    })
  );

  const cradleBronzeSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0x7c6852,
      metalness: 0.52,
      roughness: 0.50,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.005,
      envMapIntensity: 1.0,
    })
  );

  const cradleTimberPad = reg(
    new THREE.MeshStandardMaterial({
      color: 0x4b3b2c,
      metalness: 0.06,
      roughness: 0.86,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.006,
    })
  );

  const chainBrassAlloy = reg(
    new THREE.MeshStandardMaterial({
      color: 0xa48a54,
      metalness: 0.90,
      roughness: 0.28,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.003,
      envMapIntensity: 1.45,
    })
  );

  return {
    cabBlue,
    cabBlueDark,
    yellowAccent,
    matteBlackTrim,
    chassisBlack,
    diamondDeck,
    cabinetWhite,
    cabinetSideFace,
    cabinetTopFace,
    rearLaulsPlate,
    roofFairingDecal,
    sanyDoorDecal,
    sanyRoofDecal,
    sanyGrilleDecal,
    sanyMudflap,
    frontBadge,
    specSticker,
    hexGrille,
    chrome,
    brushedAluminum,
    fuelTankMetal,
    windshieldGlass,
    sunroofGlass,
    mirrorGlass,
    interiorDark,
    interiorSeat,
    headlightLed,
    headlightLens,
    amberLight,
    redTailLight,
    whiteReverseLight,
    reflectiveStrip,
    rearChevron,
    tireRubber,
    tireSidewall,
    wheelRim,
    wheelHubDark,
    coilOuterSteel,
    coilEndSteel,
    coilInnerSteel,
    coilStrapBlack,
    cradleBronzeSteel,
    cradleTimberPad,
    chainBrassAlloy,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}
