export type CameraViewId = 'perspective' | 'side' | 'top' | 'front' | 'rear';

export type AssemblyId =
  | 'cab'
  | 'cabinet'
  | 'flatbed'
  | 'coil'
  | 'rigging'
  | 'chassis'
  | 'wheels';

export interface AssemblyMeta {
  id: AssemblyId;
  label: string;
  spec: string;
  explodeOffset: [number, number, number];
}

export interface CameraPreset {
  id: CameraViewId;
  label: string;
  projection: 'perspective' | 'orthographic';
  position: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
  orthoHeight: number;
  referenceImage?: string;
  referenceAspect?: number;
}

/**
 * Photogrammetric CAD dimensions in meters (1 unit = 1 meter).
 * Coordinate convention:
 *   +X = Forward (front bumper at +4.65, rear bumper at -4.65)
 *   +Y = Up (ground contact plane y = 0.00)
 *   +Z = Right / Curb side (matches Right Side Elevation reference photo)
 */
export const TRUCK_SPECS = {
  overallLength: 9.30,
  overallWidth: 2.52,
  overallHeight: 3.68,

  // Wheel & Axle layout (6x4 rigid heavy-duty truck: 1 front steer + 2 rear tandem duals)
  wheel: {
    tireRadius: 0.55,
    rimRadius: 0.31,
    frontTireWidth: 0.34,
    rearTireWidth: 0.30,
    dualGap: 0.045,
    frontTrackHalf: 1.05,
    rearOuterHalf: 1.06,
    rearInnerHalf: 0.715,
    lugCount: 10,
    lugCircleRadius: 0.165,
  },

  axles: {
    frontX: 2.95,
    tandemFrontX: -1.55,
    tandemRearX: -2.90,
  },

  // Chassis frame rails
  chassis: {
    railHalfZ: 0.44,
    railWidth: 0.09,
    railHeight: 0.28,
    railBottomY: 0.78,
    minX: -4.55,
    maxX: 4.46,
  },

  // Blue SANY Heavy-Duty Cab
  cab: {
    minX: 2.02,
    maxX: 4.65,
    width: 2.48,
    bumperBottomY: 0.44,
    beltlineY: 2.16,
    roofBaseY: 3.04,
    roofTopY: 3.68,
  },

  // White LAULS Equipment / Auxiliary Cabinet behind cab
  cabinet: {
    minX: 1.04,
    maxX: 1.90,
    width: 2.32,
    bottomY: 1.26,
    topY: 2.98,
  },

  // Black Industrial Flatbed Platform
  flatbed: {
    minX: -4.64,
    maxX: 0.68,
    width: 2.52,
    deckTopY: 1.38,
    fasciaHeight: 0.17,
    sideRailHeight: 0.14,
  },

  // Hero Cargo: Cold-Rolled Steel Coil (aligned longitudinally along X)
  coil: {
    centerX: -1.94,
    centerY: 2.21,
    centerZ: 0.0,
    length: 2.26,
    outerRadius: 0.81,
    innerRadius: 0.37,
    bandCount: 4,
    bandWidth: 0.056,
    bandXs: [-2.76, -2.21, -1.67, -1.12] as const,
    cradleXs: [-2.62, -1.26] as const,
  },

  // Securing D-Rings & Chains
  rigging: {
    rearDRingX: -4.00,
    frontDRingX: 0.04,
    dRingHalfZ: 0.96,
    rearInnerShackleX: -3.72,
    rearInnerShackleHalfZ: 0.86,
  },
} as const;

export const ASSEMBLIES: AssemblyMeta[] = [
  {
    id: 'cab',
    label: 'SANY Cab & Mirrors',
    spec: '2.63 m × 2.48 m × 3.24 m · High-roof sleeper',
    explodeOffset: [1.35, 0.72, 0],
  },
  {
    id: 'cabinet',
    label: 'LAULS Equipment Cabinet',
    spec: '0.86 m × 2.32 m × 1.72 m · Powder-coated steel',
    explodeOffset: [0.35, 0.95, 0],
  },
  {
    id: 'coil',
    label: 'Metallic Steel Coil',
    spec: 'Ø 1.62 m OD × Ø 0.74 m ID × 2.26 m · 4 retaining bands',
    explodeOffset: [-0.25, 1.85, 0],
  },
  {
    id: 'rigging',
    label: 'Cradle Brackets & Chains',
    spec: '2 V-cradle saddles · 4 forged alloy link chains',
    explodeOffset: [-0.25, 1.05, 0],
  },
  {
    id: 'flatbed',
    label: 'Industrial Flatbed & Lights',
    spec: '5.32 m × 2.52 m · Diamond-plate steel deck',
    explodeOffset: [-0.45, 0.45, 0],
  },
  {
    id: 'chassis',
    label: '6×4 Chassis & Underbody',
    spec: 'Twin C-channel rails · Fuel tank · Ladder · Mudguards',
    explodeOffset: [0, -0.35, 0],
  },
  {
    id: 'wheels',
    label: 'Wheels & Tandem Axles',
    spec: '3 axles · 10 tires (12.00R20) · 10-lug rims',
    explodeOffset: [0, -0.95, 0],
  },
];

export const CAMERA_PRESETS: Record<CameraViewId, CameraPreset> = {
  perspective: {
    id: 'perspective',
    label: '3/4 View',
    projection: 'perspective',
    position: [11.8, 3.1, 14.8],
    target: [0.1, 1.65, 0],
    up: [0, 1, 0],
    orthoHeight: 6.2,
  },
  side: {
    id: 'side',
    label: 'Side',
    projection: 'orthographic',
    position: [0.0, 1.84, 18.0],
    target: [0.0, 1.84, 0],
    up: [0, 1, 0],
    orthoHeight: 5.2,
    referenceImage: '/assets/aistudio/image_4f9f5a18.png',
    referenceAspect: 1774 / 887,
  },
  top: {
    id: 'top',
    label: 'Top',
    projection: 'orthographic',
    position: [0.0, 18.0, 0.0],
    target: [0.0, 1.5, 0],
    up: [0, 0, -1],
    orthoHeight: 4.5,
    referenceImage: '/assets/aistudio/image_f0ba0bd7.png',
    referenceAspect: 2172 / 724,
  },
  front: {
    id: 'front',
    label: 'Front',
    projection: 'orthographic',
    position: [18.0, 1.85, 0.0],
    target: [0.0, 1.85, 0],
    up: [0, 1, 0],
    orthoHeight: 4.65,
    referenceImage: '/assets/aistudio/image_9d57750c.png',
    referenceAspect: 1448 / 1086,
  },
  rear: {
    id: 'rear',
    label: 'Rear',
    projection: 'orthographic',
    position: [-18.0, 1.85, 0.0],
    target: [0.0, 1.85, 0],
    up: [0, 1, 0],
    orthoHeight: 4.65,
    referenceImage: '/assets/aistudio/image_bdd1afff.png',
    referenceAspect: 1448 / 1086,
  },
};

export interface ChainSegmentSpec {
  id: string;
  start: [number, number, number];
  end: [number, number, number];
  sag: number;
}

/**
 * Pure geometric generator for all tensioned securing chains linking
 * the steel coil hollow bore rims to the flatbed D-ring shackles.
 */
export function computeChainSegments(): ChainSegmentSpec[] {
  const { coil, flatbed, rigging } = TRUCK_SPECS;
  const halfLen = coil.length / 2;
  const frontFaceX = coil.centerX + halfLen;
  const rearFaceX = coil.centerX - halfLen;
  const deckY = flatbed.deckTopY + 0.035;
  const boreHookY = coil.centerY - 0.02;
  const boreHookZ = coil.innerRadius + 0.02;

  return [
    // 4 primary corner-to-coil-bore chains (consistent across Top, Side, and Rear views)
    {
      id: 'rear-right-primary',
      start: [rigging.rearDRingX, deckY, rigging.dRingHalfZ],
      end: [rearFaceX + 0.01, boreHookY, boreHookZ],
      sag: 0.028,
    },
    {
      id: 'rear-left-primary',
      start: [rigging.rearDRingX, deckY, -rigging.dRingHalfZ],
      end: [rearFaceX + 0.01, boreHookY, -boreHookZ],
      sag: 0.028,
    },
    {
      id: 'front-right-primary',
      start: [rigging.frontDRingX, deckY, rigging.dRingHalfZ],
      end: [frontFaceX - 0.01, boreHookY, boreHookZ],
      sag: 0.028,
    },
    {
      id: 'front-left-primary',
      start: [rigging.frontDRingX, deckY, -rigging.dRingHalfZ],
      end: [frontFaceX - 0.01, boreHookY, -boreHookZ],
      sag: 0.028,
    },
  ];
}

/**
 * Compute orthographic camera frustum bounds so the truck fits cleanly
 * within any viewport aspect ratio without clipping.
 */
export function computeOrthoFrustum(
  view: CameraViewId,
  aspect: number
): { left: number; right: number; top: number; bottom: number } {
  const preset = CAMERA_PRESETS[view];
  const baseHeight = preset.orthoHeight;
  const minWidth =
    view === 'side' || view === 'top' ? TRUCK_SPECS.overallLength + 1.8 : 4.6;

  let height = baseHeight;
  let width = height * aspect;
  if (width < minWidth) {
    width = minWidth;
    height = width / Math.max(aspect, 0.2);
  }

  return {
    left: -width / 2,
    right: width / 2,
    top: height / 2,
    bottom: -height / 2,
  };
}

/**
 * Sample a point along a taut chain catenary curve for t in [0, 1].
 */
export function sampleChainPoint(
  start: [number, number, number],
  end: [number, number, number],
  sag: number,
  t: number
): [number, number, number] {
  const x = start[0] + (end[0] - start[0]) * t;
  const y = start[1] + (end[1] - start[1]) * t - 4 * sag * t * (1 - t);
  const z = start[2] + (end[2] - start[2]) * t;
  return [x, y, z];
}
