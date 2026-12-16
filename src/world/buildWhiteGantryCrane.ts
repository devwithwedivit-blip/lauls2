import * as THREE from 'three';

/**
 * Architectural dimensions for the Stage 4 3D White Industrial Gantry Crane,
 * matched directly to the twin white portal/cantilever gantry cranes in `part_2_6672a6df.png`:
 *  - White structural box-girder & triangular truss overhead bridge running along local Z
 *  - Twin white A-frame portal legs with cross-bracing, ladders, and catwalk railings
 *  - Blue mechanical rail bogie carriages with dark steel wheels & yellow safety bumpers
 *  - Traveling trolley carriage with blue winch drum, hoist sheaves, 4 taut steel wire ropes,
 *    and detailed yellow double-sheave hook block + forged hook saddle.
 */
export const WHITE_GANTRY_DIMS = {
  /** Bridge underside clearance above concrete yard */
  bridgeBottomY: 11.2,
  /** Bridge top chord height */
  bridgeTopY: 12.6,
  /** Horizontal girder extent along Z (negative Z cantilevers cleanly over asphalt unloading road) */
  girderMinZ: -10.2,
  girderMaxZ: 6.0,
  /** Half-width between twin parallel main overhead box girders along X */
  girderHalfSpanX: 0.92,
  /** Portal leg Z coordinates (all 4 feet sit on open flat concrete clear of pre-rendered coils!) */
  legNorthZ: -3.8,
  legSouthZ: 4.0,
  /** Half-span of the A-frame portal feet along X (matches sleek reference gantry stance) */
  legFootHalfX: 2.05,
  /** Vertical offset from hookBlockTopY down to the forged hook saddle where liftingRig attaches */
  hookBlockToSaddle: 1.78,
  /** Valid trolley Z travel limits along the overhead bridge */
  minTrolleyZ: -9.2,
  maxTrolleyZ: 3.2,
  /** Hoist rope drop limits below trolley sheave exit */
  minHoistDrop: 1.3,
  maxHoistDrop: 10.8,
} as const;

export interface WhiteGantryKinematics {
  /** Trolley world-local Z position along the white overhead girder */
  trolleyZ: number;
  /** Vertical rope drop from trolley sheave exit to hook block top (meters) */
  hoistDrop: number;
}

export interface WhiteGantryCraneRig {
  root: THREE.Group;
  trolleyGroup: THREE.Group;
  hookBlockGroup: THREE.Group;
  update: (kin: WhiteGantryKinematics) => void;
  dispose: () => void;
}

/** Pure kinematic helper returning exact hook saddle Y for any hoist drop */
export function computeWhiteGantryHookSaddleY(hoistDrop: number): number {
  const sheaveExitY = WHITE_GANTRY_DIMS.bridgeBottomY - 0.55;
  const clampedDrop = Math.max(
    WHITE_GANTRY_DIMS.minHoistDrop,
    Math.min(WHITE_GANTRY_DIMS.maxHoistDrop, hoistDrop)
  );
  return sheaveExitY - clampedDrop - WHITE_GANTRY_DIMS.hookBlockToSaddle;
}

/** Inverse helper: exact hoist drop required to place hook saddle at desiredSaddleY */
export function solveWhiteGantryHoistDrop(desiredSaddleY: number): number {
  const sheaveExitY = WHITE_GANTRY_DIMS.bridgeBottomY - 0.55;
  const raw = sheaveExitY - (desiredSaddleY + WHITE_GANTRY_DIMS.hookBlockToSaddle);
  return Math.max(
    WHITE_GANTRY_DIMS.minHoistDrop,
    Math.min(WHITE_GANTRY_DIMS.maxHoistDrop, raw)
  );
}

/** Builds a crisp cylindrical/box strut connecting any two 3D points */
function createStrutMesh(
  a: THREE.Vector3,
  b: THREE.Vector3,
  thickness: number,
  mat: THREE.Material,
  geometries: THREE.BufferGeometry[],
  castShadow: boolean
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.BoxGeometry(thickness, len, thickness);
  geometries.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds the high-detail 3D White Industrial Gantry Crane + steel coil storage V-cradle
 * for Stage 4 (`part_2_6672a6df.png`).
 */
export function buildWhiteGantryCrane(isSoftwareGl: boolean): WhiteGantryCraneRig {
  const root = new THREE.Group();
  root.name = 'LAULS_WhiteIndustrialGantryCrane';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const castShadow = !isSoftwareGl;

  // Calibrated industrial PBR materials matching the sunlit white gantry cranes in part_2_6672a6df.png
  const whiteSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcfd8e3,
      roughness: 0.52,
      metalness: 0.16,
      envMapIntensity: 0.42,
    })
  );
  const lightTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xaebbc9,
      roughness: 0.56,
      metalness: 0.24,
      envMapIntensity: 0.40,
    })
  );
  const gantryBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b52c8,
      roughness: 0.38,
      metalness: 0.34,
      envMapIntensity: 0.65,
    })
  );
  const safetyYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5a60a,
      roughness: 0.40,
      metalness: 0.28,
      envMapIntensity: 0.55,
    })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.68,
      envMapIntensity: 0.75,
    })
  );
  const cableSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.36,
      metalness: 0.80,
    })
  );
  const handrailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.44,
      metalness: 0.52,
    })
  );

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    cast = castShadow
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const {
    bridgeBottomY,
    bridgeTopY,
    girderMinZ,
    girderMaxZ,
    girderHalfSpanX,
    legNorthZ,
    legSouthZ,
    legFootHalfX,
  } = WHITE_GANTRY_DIMS;

  const girderLen = girderMaxZ - girderMinZ;
  const girderMidZ = (girderMinZ + girderMaxZ) * 0.5;
  const girderH = bridgeTopY - bridgeBottomY;
  const girderMidY = (bridgeBottomY + bridgeTopY) * 0.5;

  // =========================================================================
  // 1. BLUE MECHANICAL BOGIE SILL BEAMS, STEEL RAIL WHEELS & YELLOW BUMPERS
  // =========================================================================
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 16));
  wheelGeo.rotateX(Math.PI / 2);

  for (const legZ of [legNorthZ, legSouthZ]) {
    // Ground sill beam connecting both portal legs along X
    addBox(root, legFootHalfX * 2 + 2.4, 0.58, 0.76, 0, 0.62, legZ, whiteSteelMat);
    // Blue mechanical end-carriage drive housings at both ends
    for (const sideX of [-1, 1]) {
      const bx = sideX * legFootHalfX;
      addBox(root, 1.55, 0.68, 0.96, bx, 0.56, legZ, gantryBlueMat);
      // Drive gearbox motor pod mounted beside bogie
      addBox(root, 0.55, 0.42, 0.46, bx + sideX * 0.42, 0.96, legZ, darkSteelMat);
      // Yellow rubber/steel rail end bumpers
      addBox(root, 0.22, 0.32, 0.56, bx + sideX * 0.92, 0.48, legZ, safetyYellowMat);
      // Pair of flanged dark steel crane rail wheels under each bogie
      for (const wxOff of [-0.46, 0.46]) {
        const wheel = new THREE.Mesh(wheelGeo, darkSteelMat);
        wheel.position.set(bx + wxOff, 0.36, legZ);
        wheel.castShadow = castShadow;
        root.add(wheel);
      }
    }

    // =========================================================================
    // 2. TWIN WHITE A-FRAME PORTAL LEGS + DIAGONAL CROSS-BRACING + GUSSETS
    // =========================================================================
    for (const sideX of [-1, 1]) {
      const foot = new THREE.Vector3(sideX * legFootHalfX, 0.88, legZ);
      const top = new THREE.Vector3(sideX * girderHalfSpanX, bridgeBottomY + 0.15, legZ);
      // Primary inclined box leg
      root.add(createStrutMesh(foot, top, 0.52, whiteSteelMat, geometries, castShadow));
      // Welded steel reinforcement gusset plates at foot and shoulder
      addBox(root, 0.72, 0.95, 0.72, foot.x, foot.y + 0.35, legZ, lightTrimMat);
      addBox(root, 0.68, 0.82, 0.76, top.x, bridgeBottomY - 0.25, legZ, lightTrimMat);
    }

    // Horizontal intermediate portal tie beams & X-bracing between the A-frame legs
    const tierYs = [4.2, 7.6];
    for (const ty of tierYs) {
      const frac = (ty - 0.88) / (bridgeBottomY - 0.88);
      const halfX = THREE.MathUtils.lerp(legFootHalfX, girderHalfSpanX, frac);
      addBox(root, halfX * 2, 0.32, 0.32, 0, ty, legZ, whiteSteelMat);
    }
    // Portal upper collar cross-beam directly under overhead girders
    addBox(
      root,
      girderHalfSpanX * 2 + 1.1,
      0.55,
      0.62,
      0,
      bridgeBottomY - 0.22,
      legZ,
      whiteSteelMat
    );
    // Diagonal knee braces from A-frame legs up into the overhead box girder
    for (const sideX of [-1, 1]) {
      const braceStart = new THREE.Vector3(
        sideX * THREE.MathUtils.lerp(legFootHalfX, girderHalfSpanX, 0.62),
        6.8,
        legZ
      );
      const dirZ = legZ === legNorthZ ? -2.2 : 2.2;
      const braceEnd = new THREE.Vector3(sideX * girderHalfSpanX, bridgeBottomY, legZ + dirZ);
      root.add(createStrutMesh(braceStart, braceEnd, 0.26, whiteSteelMat, geometries, castShadow));
    }
  }

  // Longitudinal side tie struts along X edges connecting the north & south legs cleanly
  for (const sideX of [-1, 1]) {
    const midY = 7.6;
    const frac = (midY - 0.88) / (bridgeBottomY - 0.88);
    const lx = sideX * THREE.MathUtils.lerp(legFootHalfX, girderHalfSpanX, frac);
    addBox(
      root,
      0.28,
      0.28,
      legSouthZ - legNorthZ,
      lx,
      midY,
      (legNorthZ + legSouthZ) * 0.5,
      lightTrimMat
    );
  }

  // =========================================================================
  // 3. OVERHEAD HORIZONTAL WHITE BOX-GIRDER BRIDGE + TOP TRIANGULAR TRUSS
  // =========================================================================
  for (const sideX of [-1, 1]) {
    const gx = sideX * girderHalfSpanX;
    // Main heavy white box girder spanning full length including cantilever over asphalt road
    addBox(root, 0.58, girderH, girderLen, gx, girderMidY, girderMidZ, whiteSteelMat);
    // Dark steel trolley running rail mounted along top flange of each main girder
    addBox(root, 0.14, 0.14, girderLen - 0.4, gx, bridgeTopY + 0.07, girderMidZ, darkSteelMat);
    // Blue end-cap housings + yellow warning end-stops on cantilever tips (matching reference!)
    addBox(root, 0.72, girderH * 0.92, 0.65, gx, girderMidY, girderMinZ - 0.22, gantryBlueMat);
    addBox(root, 0.72, girderH * 0.92, 0.65, gx, girderMidY, girderMaxZ + 0.22, gantryBlueMat);
    addBox(root, 0.48, 0.26, 0.22, gx, girderMidY, girderMinZ - 0.58, safetyYellowMat);
    addBox(root, 0.48, 0.26, 0.22, gx, girderMidY, girderMaxZ + 0.58, safetyYellowMat);
  }

  // Overhead cross-diaphragm beams + maintenance catwalk grating & safety railings
  for (let z = girderMinZ + 0.8; z <= girderMaxZ - 0.8; z += 2.2) {
    addBox(root, girderHalfSpanX * 2 + 0.4, 0.24, 0.24, 0, bridgeTopY - 0.18, z, lightTrimMat);
    // Handrail stanchions along outer +X walkway edge
    addBox(root, 0.08, 1.05, 0.08, girderHalfSpanX + 0.62, bridgeTopY + 0.52, z, handrailMat, false);
  }
  // Catwalk deck + top/mid horizontal safety rails along +X girder
  addBox(root, 0.68, 0.08, girderLen - 0.8, girderHalfSpanX + 0.46, bridgeTopY + 0.02, girderMidZ, lightTrimMat, false);
  addBox(root, 0.07, 0.07, girderLen - 0.8, girderHalfSpanX + 0.62, bridgeTopY + 1.0, girderMidZ, handrailMat, false);
  addBox(root, 0.07, 0.07, girderLen - 0.8, girderHalfSpanX + 0.62, bridgeTopY + 0.55, girderMidZ, handrailMat, false);

  // Signature raised triangular apex truss above the main portal span (matches reference silhouette!)
  const apexY = bridgeTopY + 2.35;
  const apexStartZ = legNorthZ - 0.8;
  const apexEndZ = legSouthZ + 0.8;
  for (const sideX of [-1, 1]) {
    const gx = sideX * girderHalfSpanX;
    // Top chord
    addBox(
      root,
      0.26,
      0.26,
      apexEndZ - apexStartZ,
      gx,
      apexY,
      (apexStartZ + apexEndZ) * 0.5,
      whiteSteelMat
    );
    // Sloped end struts descending cleanly to cantilever beam ends
    root.add(
      createStrutMesh(
        new THREE.Vector3(gx, apexY, apexStartZ),
        new THREE.Vector3(gx, bridgeTopY, girderMinZ + 1.6),
        0.24,
        whiteSteelMat,
        geometries,
        castShadow
      )
    );
    root.add(
      createStrutMesh(
        new THREE.Vector3(gx, apexY, apexEndZ),
        new THREE.Vector3(gx, bridgeTopY, girderMaxZ - 1.2),
        0.24,
        whiteSteelMat,
        geometries,
        castShadow
      )
    );
    // Vertical & diagonal Warren truss posts inside the apex frame
    const postZs = [apexStartZ, apexStartZ + 3.4, apexStartZ + 6.8, apexEndZ];
    for (let i = 0; i < postZs.length; i++) {
      const pz = postZs[i];
      addBox(root, 0.22, apexY - bridgeTopY, 0.22, gx, (apexY + bridgeTopY) * 0.5, pz, whiteSteelMat);
      if (i < postZs.length - 1) {
        root.add(
          createStrutMesh(
            new THREE.Vector3(gx, bridgeTopY, pz),
            new THREE.Vector3(gx, apexY, postZs[i + 1]),
            0.18,
            whiteSteelMat,
            geometries,
            castShadow
          )
        );
      }
    }
  }
  // Cross-bracing tying left & right top truss chords together
  for (const cz of [apexStartZ, (apexStartZ + apexEndZ) * 0.5, apexEndZ]) {
    addBox(root, girderHalfSpanX * 2 + 0.2, 0.22, 0.22, 0, apexY, cz, whiteSteelMat);
  }

  // Operator cabin suspended cleanly near north-east portal shoulder (white & tinted glass)
  const cabMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x163a5c,
      roughness: 0.16,
      metalness: 0.72,
    })
  );
  addBox(root, 1.45, 1.95, 1.85, girderHalfSpanX + 1.05, bridgeBottomY - 1.1, legNorthZ + 0.4, whiteSteelMat);
  addBox(root, 1.50, 1.05, 1.65, girderHalfSpanX + 1.05, bridgeBottomY - 0.95, legNorthZ + 0.4, cabMat, false);

  // =========================================================================
  // 4. ARTICULATED OVERHEAD TROLLEY CARRIAGE + 4 TAUT WIRE ROPES + YELLOW HOOK BLOCK
  // =========================================================================
  const trolleyGroup = new THREE.Group();
  trolleyGroup.name = 'WhiteGantryTrolley';
  trolleyGroup.position.set(0, bridgeTopY, 0);
  root.add(trolleyGroup);

  // Trolley steel frame riding atop the twin white girders
  addBox(trolleyGroup, girderHalfSpanX * 2 + 0.48, 0.36, 2.35, 0, 0.34, 0, gantryBlueMat);
  // Hoist winch drum & electric drive motor housing
  const drumGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 1.25, 16));
  drumGeo.rotateZ(Math.PI / 2);
  const drum = new THREE.Mesh(drumGeo, darkSteelMat);
  drum.position.set(0, 0.85, 0);
  drum.castShadow = castShadow;
  trolleyGroup.add(drum);
  addBox(trolleyGroup, 0.72, 0.72, 0.95, -0.78, 0.84, 0, safetyYellowMat);
  // Trolley under-slung sheave guide frame
  addBox(trolleyGroup, 1.35, 0.45, 1.45, 0, -(girderH + 0.32), 0, darkSteelMat);

  // Four vertical wire ropes connecting trolley sheaves down to the yellow hook block
  const ropeOffsets: [number, number][] = [
    [-0.36, -0.22],
    [0.36, -0.22],
    [-0.36, 0.22],
    [0.36, 0.22],
  ];
  const ropeUnitGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 1, 8));
  const ropeMeshes: THREE.Mesh[] = [];
  for (const [rx, rz] of ropeOffsets) {
    const r = new THREE.Mesh(ropeUnitGeo, cableSteelMat);
    r.position.set(rx, -2, rz);
    trolleyGroup.add(r);
    ropeMeshes.push(r);
  }

  // Detailed Yellow Industrial Double-Sheave Hook Block + Forged Lifting Hook
  const hookBlockGroup = new THREE.Group();
  hookBlockGroup.name = 'WhiteGantryHookBlock';
  trolleyGroup.add(hookBlockGroup);

  // Main safety-yellow pulley guard casing (matches the yellow lifting blocks in part_2_6672a6df.png!)
  addBox(hookBlockGroup, 1.05, 1.12, 0.62, 0, -0.56, 0, safetyYellowMat);
  // Black diagonal industrial caution stripes on cheek plates
  addBox(hookBlockGroup, 1.08, 0.16, 0.64, 0, -0.22, 0, darkSteelMat, false);
  addBox(hookBlockGroup, 1.08, 0.16, 0.64, 0, -0.88, 0, darkSteelMat, false);
  // Forged steel trunnion & swivel shackle down to hook saddle at y = -hookBlockToSaddle (-1.78)
  const shankGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.44, 12));
  const shank = new THREE.Mesh(shankGeo, darkSteelMat);
  shank.position.set(0, -1.32, 0);
  hookBlockGroup.add(shank);
  const hookCurveGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.08, 10, 20, Math.PI * 1.45));
  const hookCurve = new THREE.Mesh(hookCurveGeo, darkSteelMat);
  hookCurve.position.set(0.04, -1.62, 0);
  hookCurve.rotation.z = Math.PI * 0.85;
  hookBlockGroup.add(hookCurve);

  const sheaveLocalExitY = -(girderH + 0.55);

  function update(kin: WhiteGantryKinematics) {
    const z = Math.max(
      WHITE_GANTRY_DIMS.minTrolleyZ,
      Math.min(WHITE_GANTRY_DIMS.maxTrolleyZ, kin.trolleyZ)
    );
    const drop = Math.max(
      WHITE_GANTRY_DIMS.minHoistDrop,
      Math.min(WHITE_GANTRY_DIMS.maxHoistDrop, kin.hoistDrop)
    );

    trolleyGroup.position.z = z;
    const hookTopLocalY = sheaveLocalExitY - drop;
    hookBlockGroup.position.y = hookTopLocalY;

    const ropeLen = Math.max(0.2, drop);
    const ropeMidY = sheaveLocalExitY - ropeLen * 0.5;
    for (let i = 0; i < ropeMeshes.length; i++) {
      ropeMeshes[i].position.y = ropeMidY;
      ropeMeshes[i].scale.y = ropeLen;
    }
  }

  // Initialize at clean standby pose
  update({ trolleyZ: 0.8, hoistDrop: 3.4 });

  function dispose() {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
  }

  return {
    root,
    trolleyGroup,
    hookBlockGroup,
    update,
    dispose,
  };
}
