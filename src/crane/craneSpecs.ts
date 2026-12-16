export type CameraPresetId = 'threeQuarter' | 'front' | 'side' | 'rear' | 'top';

export type StudioLightingPreset = 'studioDark' | 'neutralGrey' | 'daylight';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
}

export interface CraneKinematicsState {
  /** Rotation of the upper assembly around Y axis in degrees (-180 to 180) */
  slewDeg: number;
  /** Normalized trolley travel along the main jib (0.12 to 0.92); default 0.70 matches reference */
  trolleyRatio: number;
  /** Vertical hoist cable drop from trolley sheaves down to hook block top in meters */
  hookDrop: number;
}

export interface CraneAssemblyMeta {
  id: string;
  name: string;
  category: 'Foundation' | 'Mast' | 'Slewing & Head' | 'Cabin' | 'Counter-Jib' | 'Main Jib' | 'Hoisting';
  description: string;
  focusTarget: Vec3Tuple;
  focusOffset: Vec3Tuple;
}

/**
 * Exact dimensional blueprint calibrated directly from the reference tower crane image.
 * All linear measurements are in meters (1 Three.js unit = 1m), Y-up, ground plane at Y = 0.
 * Mast axis is X = 0, Z = 0.
 * Main jib extends toward +X with an upward slope of 7.5 degrees.
 * Counter-jib extends toward -X.
 * Operator cabin mounts on the +Z / +X side of the slewing assembly.
 */
export const CRANE_DIMS = {
  // Concrete foundation plinth
  foundation: {
    lowerSlabWidth: 4.5,
    lowerSlabDepth: 4.5,
    lowerSlabHeight: 0.34,
    upperPlinthWidth: 4.15,
    upperPlinthDepth: 4.15,
    upperPlinthHeight: 0.62,
    topY: 0.96,
  },

  // Vertical lattice mast
  mast: {
    width: 1.68, // center-to-center of 4 vertical corner columns
    columnSize: 0.145,
    bayHeight: 1.92,
    baysBelowPlatform: 7, // 7 X-braced bays from foundation to mid-upper balcony
    baysAbovePlatform: 2, // 2 X-braced bays from balcony to slewing collar
    baseY: 0.96,
    get platformY() {
      return this.baseY + this.baysBelowPlatform * this.bayHeight; // 14.40m
    },
    get topY() {
      return this.baseY + (this.baysBelowPlatform + this.baysAbovePlatform) * this.bayHeight; // 18.24m
    },
  },

  // Mid-upper wrap-around maintenance platform
  midPlatform: {
    width: 3.45,
    depth: 3.45,
    deckThickness: 0.11,
    railingHeight: 1.12,
  },

  // Slewing ring & upper turntable assembly
  slewing: {
    baseY: 18.24,
    collarHeight: 1.18,
    ringRadius: 0.98,
    ringHeight: 0.34,
    turntableTopY: 19.76,
    servicePlatformWidth: 2.85,
    servicePlatformDepth: 2.75,
  },

  // Tower head / Cathead A-frame apex
  towerHead: {
    baseY: 19.76,
    height: 6.45,
    baseWidth: 1.72,
    baseDepth: 1.72,
    crownWidth: 0.78,
    crownDepth: 0.86,
    get crownY() {
      return this.baseY + this.height; // 26.21m
    },
  },

  // Main jib (right-facing, upward-sloping triangular lattice boom)
  mainJib: {
    rootX: 0.96,
    rootY: 20.12,
    length: 25.8,
    pitchDeg: 7.5, // Strictly within 6–10 degrees upward towards +X
    bayCount: 17,
    lowerChordSpacing: 1.24, // Z spacing between the 2 lower trolley rails
    trussHeight: 1.38, // Vertical height from lower chords to upper apex chord
    chordRadius: 0.062,
    braceRadius: 0.036,
    pendantAnchorRatio: 0.706, // Where forward tension rods meet upper jib chord (bay 12)
  },

  // Counter-jib (left-facing horizontal-to-slight-cantilever steel girder boom)
  counterJib: {
    rootX: -0.92,
    rootY: 20.05,
    length: 9.85,
    width: 1.56,
    beamHeight: 0.56,
    railingHeight: 1.08,
    pendantAnchorX: -7.9,
    ballastCount: 4,
    ballastBlockWidth: 0.58, // along X
    ballastBlockHeight: 2.15, // hanging below counter-jib
    ballastBlockDepth: 2.08, // along Z
    ballastGap: 0.055,
  },

  // Operator cabin (white shell with dark tinted angled panoramic windows)
  cabin: {
    centerX: 1.18,
    baseY: 19.48,
    centerZ: 1.12,
    length: 2.55,
    height: 2.18,
    width: 1.52,
  },

  // Hoist trolley, cables & yellow-black hazard hook block
  hoist: {
    minTrolleyRatio: 0.14,
    maxTrolleyRatio: 0.92,
    minHookDrop: 2.2,
    maxHookDrop: 18.0,
    cableSpreadX: 0.82,
    hookBlockHeight: 1.22,
    hookForgedHeight: 0.92,
  },
} as const;

export const DEFAULT_KINEMATICS: CraneKinematicsState = {
  slewDeg: 0,
  trolleyRatio: 0.70,
  hookDrop: 9.45,
};

/** Converts degrees to radians. */
export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Clamps a numeric value between min and max inclusive. */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes a world-space point along the sloped main jib's local axis (before slewing rotation).
 * `distAlongJib` is measured along the tilted boom from the root (`0` to `mainJib.length`).
 * `localUp` is perpendicular to the boom (positive toward the upper apex chord).
 * `localZ` is lateral offset along Z.
 */
export function getJibLocalPoint(
  distAlongJib: number,
  localUp = 0,
  localZ = 0,
): Vec3Tuple {
  const rad = degToRad(CRANE_DIMS.mainJib.pitchDeg);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: CRANE_DIMS.mainJib.rootX + distAlongJib * cos - localUp * sin,
    y: CRANE_DIMS.mainJib.rootY + distAlongJib * sin + localUp * cos,
    z: localZ,
  };
}

/**
 * Computes the exact upper-assembly-local coordinates of the hoist trolley center
 * riding on the sloped lower chords of the main jib.
 */
export function computeTrolleyPosition(trolleyRatio: number): Vec3Tuple {
  const clamped = clamp(
    trolleyRatio,
    CRANE_DIMS.hoist.minTrolleyRatio,
    CRANE_DIMS.hoist.maxTrolleyRatio,
  );
  const dist = clamped * CRANE_DIMS.mainJib.length;
  return getJibLocalPoint(dist, -0.06, 0);
}

/**
 * Computes the gravity-aligned hook block position (directly vertical beneath the trolley)
 * and clamped safe drop length so the forged hook never penetrates the ground plane.
 */
export function computeHookKinematics(trolleyRatio: number, requestedDrop: number): {
  trolley: Vec3Tuple;
  sheaveExitY: number;
  hookBlockTopY: number;
  hookTipY: number;
  effectiveDrop: number;
} {
  const trolley = computeTrolleyPosition(trolleyRatio);
  const sheaveExitY = trolley.y - 0.52;
  const minClearanceAboveGround = 0.85;
  const maxAllowedDrop = Math.max(
    CRANE_DIMS.hoist.minHookDrop,
    sheaveExitY -
      CRANE_DIMS.hoist.hookBlockHeight -
      CRANE_DIMS.hoist.hookForgedHeight -
      minClearanceAboveGround,
  );
  const effectiveDrop = clamp(
    requestedDrop,
    CRANE_DIMS.hoist.minHookDrop,
    Math.min(CRANE_DIMS.hoist.maxHookDrop, maxAllowedDrop),
  );
  const hookBlockTopY = sheaveExitY - effectiveDrop;
  const hookTipY =
    hookBlockTopY - CRANE_DIMS.hoist.hookBlockHeight - CRANE_DIMS.hoist.hookForgedHeight;

  return {
    trolley,
    sheaveExitY,
    hookBlockTopY,
    hookTipY,
    effectiveDrop,
  };
}

/**
 * Computes the exact bounding box of the full crane at default pose (0° slew)
 * to guarantee all 5 camera presets frame the complete crane uncropped.
 */
export function getCraneBounds(): {
  min: Vec3Tuple;
  max: Vec3Tuple;
  center: Vec3Tuple;
  size: Vec3Tuple;
} {
  const jibTipTop = getJibLocalPoint(
    CRANE_DIMS.mainJib.length + 0.6,
    CRANE_DIMS.mainJib.trussHeight,
    0,
  );
  const min: Vec3Tuple = {
    x: CRANE_DIMS.counterJib.rootX - CRANE_DIMS.counterJib.length - 0.5,
    y: 0,
    z: -2.4,
  };
  const max: Vec3Tuple = {
    x: jibTipTop.x,
    y: Math.max(CRANE_DIMS.towerHead.crownY + 0.65, jibTipTop.y + 0.3),
    z: 2.4,
  };
  return {
    min,
    max,
    center: {
      x: (min.x + max.x) * 0.5,
      y: (min.y + max.y) * 0.5,
      z: (min.z + max.z) * 0.5,
    },
    size: {
      x: max.x - min.x,
      y: max.y - min.y,
      z: max.z - min.z,
    },
  };
}

/**
 * The 5 required camera presentations:
 * 1. Three-Quarter Perspective (Primary default — matches reference image composition)
 * 2. Front Elevation (Orthographic-like tele-lens looking straight at +Z face)
 * 3. Side Elevation (Looking down the jib/mast profile from +X)
 * 4. Rear Elevation (Looking from -Z showing rear of cabin & mast)
 * 5. Top View (Plan view from above showing full slewing footprint)
 */
export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  threeQuarter: {
    id: 'threeQuarter',
    label: 'Three-Quarter Perspective',
    shortLabel: '3/4 View',
    position: { x: 11.2, y: 14.0, z: 48.5 },
    target: { x: 7.4, y: 11.8, z: 0 },
    fov: 37,
  },
  front: {
    id: 'front',
    label: 'Front Elevation',
    shortLabel: 'Front',
    position: { x: 7.8, y: 12.0, z: 52.0 },
    target: { x: 7.8, y: 12.0, z: 0 },
    fov: 36,
  },
  side: {
    id: 'side',
    label: 'Side Elevation',
    shortLabel: 'Side',
    position: { x: 64.0, y: 12.8, z: 0.01 },
    target: { x: 0.0, y: 12.2, z: 0 },
    fov: 38,
  },
  rear: {
    id: 'rear',
    label: 'Rear Elevation',
    shortLabel: 'Rear',
    position: { x: 7.8, y: 12.2, z: -52.0 },
    target: { x: 7.8, y: 12.0, z: 0 },
    fov: 36,
  },
  top: {
    id: 'top',
    label: 'Top Plan View',
    shortLabel: 'Top',
    position: { x: 8.2, y: 70.0, z: 0.4 },
    target: { x: 8.2, y: 14.0, z: 0 },
    fov: 38,
  },
};

export const CAMERA_PRESET_ORDER: CameraPresetId[] = [
  'threeQuarter',
  'front',
  'side',
  'rear',
  'top',
];

/**
 * Organized CAD assembly hierarchy matching all structural systems in the 3D scene and GLB export.
 */
export const CRANE_ASSEMBLIES: CraneAssemblyMeta[] = [
  {
    id: 'Concrete_Foundation',
    name: 'Concrete Foundation & Anchor Base',
    category: 'Foundation',
    description: 'Stepped cast concrete plinth with heavy steel baseplates and gusset footings.',
    focusTarget: { x: 0, y: 1.2, z: 0 },
    focusOffset: { x: 6.5, y: 3.4, z: 7.5 },
  },
  {
    id: 'Vertical_Mast_Assembly',
    name: 'Vertical Lattice Mast',
    category: 'Mast',
    description: '9-bay square steel lattice tower with four corner chords, X-bracing, and bolted splice flanges.',
    focusTarget: { x: 0, y: 9.5, z: 0 },
    focusOffset: { x: 9.0, y: 11.0, z: 12.0 },
  },
  {
    id: 'Access_Ladder_Assembly',
    name: 'Mast Access Ladder',
    category: 'Mast',
    description: 'Side-mounted steel climbing ladder with standoff brackets and safety rails.',
    focusTarget: { x: -1.1, y: 11.5, z: 0 },
    focusOffset: { x: -7.0, y: 12.5, z: 8.5 },
  },
  {
    id: 'Maintenance_Platform_Mid',
    name: 'Mid-Mast Maintenance Platform',
    category: 'Mast',
    description: 'Cantilevered wrap-around steel grating deck with diagonal knee braces and guardrails.',
    focusTarget: { x: 0, y: 14.9, z: 0 },
    focusOffset: { x: 5.5, y: 16.5, z: 7.5 },
  },
  {
    id: 'Slewing_Ring_Assembly',
    name: 'Slewing Ring & Service Deck',
    category: 'Slewing & Head',
    description: 'Turntable gear bearing ring, slewing collar, and upper inspection balcony.',
    focusTarget: { x: 0, y: 19.2, z: 0 },
    focusOffset: { x: 5.5, y: 20.5, z: 7.5 },
  },
  {
    id: 'Tower_Head_Cathead',
    name: 'Tower Head A-Frame',
    category: 'Slewing & Head',
    description: 'Tapered steel lattice apex supporting pendant clevis brackets and hoist sheaves.',
    focusTarget: { x: 0, y: 23.0, z: 0 },
    focusOffset: { x: 6.5, y: 24.5, z: 9.5 },
  },
  {
    id: 'Operator_Cabin_Assembly',
    name: 'White Operator Cabin',
    category: 'Cabin',
    description: 'Beveled white steel cab with tinted panoramic glass, window mullions, and control interior.',
    focusTarget: { x: 1.2, y: 20.5, z: 1.1 },
    focusOffset: { x: 5.4, y: 21.4, z: 6.2 },
  },
  {
    id: 'Counter_Jib_Assembly',
    name: 'Counter-Jib & Winch Housing',
    category: 'Counter-Jib',
    description: 'Left-facing box-girder boom with hoist winch cabinet, walkway grating, and safety rails.',
    focusTarget: { x: -5.2, y: 20.5, z: 0 },
    focusOffset: { x: -1.5, y: 22.8, z: 11.5 },
  },
  {
    id: 'Counterweight_Ballast_Blocks',
    name: 'Concrete Counterweights',
    category: 'Counter-Jib',
    description: 'Four suspended precast concrete ballast slabs locked inside a steel counterweight cradle.',
    focusTarget: { x: -8.9, y: 19.2, z: 0 },
    focusOffset: { x: -4.2, y: 20.2, z: 8.5 },
  },
  {
    id: 'Main_Jib_Truss_Assembly',
    name: 'Main Jib Lattice Boom (7.5°)',
    category: 'Main Jib',
    description: 'Upward-sloping 17-bay triangular steel truss boom with reinforced root and tip sheave.',
    focusTarget: { x: 13.5, y: 22.4, z: 0 },
    focusOffset: { x: 16.5, y: 24.0, z: 22.0 },
  },
  {
    id: 'Pendant_Tension_Cables',
    name: 'Pendant Tension Cables',
    category: 'Slewing & Head',
    description: 'Twin forward and rear high-tensile steel tie-bars with turnbuckle couplers.',
    focusTarget: { x: 6.0, y: 25.2, z: 0 },
    focusOffset: { x: 9.0, y: 26.5, z: 19.0 },
  },
  {
    id: 'Hoist_Trolley_Assembly',
    name: 'Hoist Trolley Carriage',
    category: 'Hoisting',
    description: 'Rail-mounted traveling steel trolley carriage with flanged guide rollers and bottom sheaves.',
    focusTarget: { x: 18.8, y: 22.3, z: 0 },
    focusOffset: { x: 21.5, y: 23.0, z: 6.8 },
  },
  {
    id: 'Hoist_Cables_And_Hook_Block',
    name: 'Hoist Cables & Hazard Hook Block',
    category: 'Hoisting',
    description: 'Vertical braided steel wire ropes, yellow-black striped sheave block, and forged hook with latch.',
    focusTarget: { x: 18.8, y: 12.2, z: 0 },
    focusOffset: { x: 21.8, y: 12.8, z: 6.4 },
  },
];
