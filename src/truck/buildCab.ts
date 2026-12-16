import * as THREE from 'three';
import type { TruckMaterialSet } from './materials';
import { TRUCK_SPECS } from './specs';

function tagAssembly(root: THREE.Object3D, assemblyId: string) {
  root.userData.assemblyId = assemblyId;
  root.traverse((obj) => {
    obj.userData.assemblyId = assemblyId;
  });
}

/**
 * Builds the photorealistic blue SANY heavy-duty high-roof cab matching all 4 orthographic views:
 * - Sculpted turquoise-blue metallic cab lower hull + open upper greenhouse with real A/B/C pillars
 * - High-roof fairing with front white LAULS branding & top sunroof + ribs + white SANY text
 * - Black sun visor with corner white LED markers & fasteners
 * - Deeply recessed black hex-mesh trapezoidal grille with 3D louvers, 2 beveled chrome bars,
 *   raised SANY emblem, chrome-bezeled red badge & front aerodynamic corner strakes
 * - Diagonal yellow cheek stripes wrapping seamlessly into horizontal yellow side door stripes
 * - Deep dual-projector headlights with parabolic reflectors, L-shaped 3D LED DRL & detailed fog lamps
 * - Visible 3D interior (3-spoke LHD steering wheel, instrument binnacle, gear lever, bolstered seats)
 * - Recessed door shut-lines, sculpted handles with lock cylinders, wheel-well liners & serrated steps
 * - Bolted side mirrors, curb mirror, and forward-reaching right-side proximity mirror
 */
export function buildCabAssembly(materials: TruckMaterialSet): THREE.Group {
  const cabGroup = new THREE.Group();
  cabGroup.name = 'SanyCab';

  const { minX, maxX, width, bumperBottomY, beltlineY, roofBaseY, roofTopY } = TRUCK_SPECS.cab;
  const halfW = width / 2;
  const bevel = 0.04;
  // Front structural face X (accounting for bevel expansion so outer blue skin lands at x = 4.58)
  const frontSkinX = maxX - 0.07; // 4.58
  const profileFrontX = frontSkinX - bevel; // 4.54

  const boltGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.016, 6);

  // =========================================================================
  // 1. LOWER BLUE CAB BODY (Below windshield beltline, y = 0.52..2.14)
  // =========================================================================
  const lowerProfile = new THREE.Shape();
  lowerProfile.moveTo(minX + bevel, 1.14);
  lowerProfile.lineTo(2.30, 1.14);
  lowerProfile.lineTo(2.42, 1.20);
  lowerProfile.quadraticCurveTo(2.95, 1.26, 3.54, 1.18);
  lowerProfile.lineTo(3.64, 0.56);
  lowerProfile.lineTo(profileFrontX - 0.04, 0.52);
  lowerProfile.quadraticCurveTo(profileFrontX, 0.54, profileFrontX, 0.68);
  lowerProfile.lineTo(profileFrontX, beltlineY - bevel);
  lowerProfile.lineTo(minX + bevel, beltlineY - bevel);
  lowerProfile.closePath();

  const lowerCoreW = width - bevel * 2;
  const lowerShellGeo = new THREE.ExtrudeGeometry(lowerProfile, {
    depth: lowerCoreW,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
  });
  lowerShellGeo.translate(0, 0, -lowerCoreW / 2);
  const lowerShell = new THREE.Mesh(lowerShellGeo, materials.cabBlue);
  lowerShell.castShadow = true;
  lowerShell.receiveShadow = true;
  cabGroup.add(lowerShell);

  // Lower rear cab skirt behind wheel arch with bottom trim lip
  const rearSkirt = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.42, width - 0.04),
    materials.cabBlue
  );
  rearSkirt.position.set(minX + 0.18, 0.94, 0);
  rearSkirt.castShadow = true;
  rearSkirt.receiveShadow = true;
  cabGroup.add(rearSkirt);

  const rearSkirtLip = new THREE.Mesh(
    new THREE.BoxGeometry(0.37, 0.035, width - 0.02),
    materials.matteBlackTrim
  );
  rearSkirtLip.position.set(minX + 0.18, 0.74, 0);
  cabGroup.add(rearSkirtLip);

  // =========================================================================
  // 2. UPPER GREENHOUSE CAB STRUCTURE (Open front windshield bay so interior is visible!)
  // =========================================================================
  const upperH = roofBaseY - beltlineY + 0.04;
  const upperMidY = (roofBaseY + beltlineY) / 2;

  // Rear solid cab sleeper backwall (with real cutout window opening)
  const rearLeftWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, upperH, 0.72),
    materials.cabBlue
  );
  rearLeftWall.position.set(minX + 0.07, upperMidY, -0.88);
  rearLeftWall.castShadow = true;
  cabGroup.add(rearLeftWall);

  const rearRightWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, upperH, 0.72),
    materials.cabBlue
  );
  rearRightWall.position.set(minX + 0.07, upperMidY, 0.88);
  rearRightWall.castShadow = true;
  cabGroup.add(rearRightWall);

  const rearLowerHeader = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.24, 1.04),
    materials.cabBlue
  );
  rearLowerHeader.position.set(minX + 0.07, beltlineY + 0.12, 0);
  cabGroup.add(rearLowerHeader);

  const rearUpperHeader = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.24, 1.04),
    materials.cabBlue
  );
  rearUpperHeader.position.set(minX + 0.07, roofBaseY - 0.10, 0);
  cabGroup.add(rearUpperHeader);

  // Rear cab window rubber surround + subtle studio-tinted rear glass pane
  const rearWinRubber = new THREE.Mesh(
    new THREE.BoxGeometry(0.155, 0.48, 1.06),
    materials.matteBlackTrim
  );
  rearWinRubber.position.set(minX + 0.07, upperMidY + 0.02, 0);
  cabGroup.add(rearWinRubber);

  const rearCabWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.165, 0.42, 1.00),
    new THREE.MeshPhysicalMaterial({
      color: 0x3b4d5c,
      emissive: 0x263544,
      emissiveIntensity: 0.42,
      roughness: 0.12,
      metalness: 0.25,
      clearcoat: 1.0,
    })
  );
  rearCabWindow.position.set(minX + 0.07, upperMidY + 0.02, 0);
  cabGroup.add(rearCabWindow);

  // Left & Right Upper Cab Side Walls (Rear sleeper quarter + B-pillar + roof header + raked A-pillar)
  for (const side of [1, -1] as const) {
    const wallZ = side * (halfW - 0.06);

    // Rear sleeper corner pillar (C-pillar behind quarter window)
    const cPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, upperH, 0.12),
      materials.cabBlue
    );
    cPillar.position.set(minX + 0.16, upperMidY, wallZ);
    cPillar.castShadow = true;
    cabGroup.add(cPillar);

    // B-pillar between sleeper quarter window and main door window
    const bPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, upperH, 0.12),
      materials.cabBlue
    );
    bPillar.position.set(2.94, upperMidY, wallZ);
    bPillar.castShadow = true;
    cabGroup.add(bPillar);

    // Upper side door header bar above windows + black drip-rail gutter
    const sideHeader = new THREE.Mesh(
      new THREE.BoxGeometry(2.34, 0.16, 0.12),
      materials.cabBlue
    );
    sideHeader.position.set(3.18, roofBaseY - 0.06, wallZ);
    cabGroup.add(sideHeader);

    const dripRail = new THREE.Mesh(
      new THREE.BoxGeometry(2.32, 0.024, 0.03),
      materials.matteBlackTrim
    );
    dripRail.position.set(3.18, roofBaseY + 0.015, side * (halfW + 0.004));
    cabGroup.add(dripRail);

    // Raked A-pillar framing the windshield (angles from x=4.52 at beltline to x=4.30 at roofBaseY)
    const aPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, upperH + 0.06, 0.135),
      materials.cabBlue
    );
    aPillar.position.set(4.40, upperMidY, side * (halfW - 0.07));
    aPillar.rotation.z = 0.24;
    aPillar.castShadow = true;
    cabGroup.add(aPillar);

    // Black inner A-pillar trim cladding
    const aPillarTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, upperH + 0.04, 0.04),
      materials.matteBlackTrim
    );
    aPillarTrim.position.set(4.45, upperMidY, side * (halfW - 0.13));
    aPillarTrim.rotation.z = 0.24;
    cabGroup.add(aPillarTrim);

    // Inner dark pillar backing
    const innerSidePanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, upperH, 0.08),
      materials.interiorDark
    );
    innerSidePanel.position.set(2.58, upperMidY, side * (halfW - 0.11));
    cabGroup.add(innerSidePanel);
  }

  // Cab roof ceiling plate sealing top of greenhouse
  const ceilingPlate = new THREE.Mesh(
    new THREE.BoxGeometry(2.30, 0.10, width - 0.06),
    materials.cabBlue
  );
  ceilingPlate.position.set(3.17, roofBaseY, 0);
  cabGroup.add(ceilingPlate);

  // =========================================================================
  // 3. HIGH-ROOF AERODYNAMIC FAIRING + SUNROOF + ROOF RIBS + BRANDING
  // =========================================================================
  const fairingProfile = new THREE.Shape();
  fairingProfile.moveTo(minX + 0.08, roofBaseY - 0.02);
  fairingProfile.lineTo(4.24, roofBaseY - 0.02);
  fairingProfile.bezierCurveTo(4.22, roofBaseY + 0.34, 4.00, roofTopY - 0.03, 3.68, roofTopY - 0.02);
  fairingProfile.lineTo(minX + 0.24, roofTopY - 0.02);
  fairingProfile.quadraticCurveTo(minX + 0.08, roofTopY - 0.04, minX + 0.08, roofTopY - 0.20);
  fairingProfile.closePath();

  const fairingW = width - 0.28;
  const fairingGeo = new THREE.ExtrudeGeometry(fairingProfile, {
    depth: fairingW,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.055,
    bevelSegments: 6,
  });
  fairingGeo.translate(0, 0, -fairingW / 2);
  const fairingMesh = new THREE.Mesh(fairingGeo, materials.cabBlue);
  fairingMesh.castShadow = true;
  fairingMesh.receiveShadow = true;
  cabGroup.add(fairingMesh);

  // Subtle horizontal contour parting seam along the high-roof side (matches Side View!)
  for (const side of [1, -1] as const) {
    const roofCrease = new THREE.Mesh(
      new THREE.BoxGeometry(1.96, 0.016, 0.016),
      materials.cabBlueDark
    );
    roofCrease.position.set(3.12, roofBaseY + 0.22, side * (halfW - 0.062));
    cabGroup.add(roofCrease);
  }

  // Longitudinal roof stamping ribs with beveled profile (matches Top View!)
  for (const rz of [-0.74, -0.54, 0.54, 0.74]) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.024, 0.052),
      materials.cabBlue
    );
    rib.position.set(2.96, roofTopY + 0.036, rz);
    cabGroup.add(rib);

    const ribShadow = new THREE.Mesh(
      new THREE.BoxGeometry(1.44, 0.014, 0.064),
      materials.cabBlueDark
    );
    ribShadow.position.set(2.96, roofTopY + 0.028, rz);
    cabGroup.add(ribShadow);
  }
  for (const rz of [-0.20, 0.20]) {
    const rearRib = new THREE.Mesh(
      new THREE.BoxGeometry(0.60, 0.022, 0.052),
      materials.cabBlue
    );
    rearRib.position.set(2.50, roofTopY + 0.036, rz);
    cabGroup.add(rearRib);
  }

  // Dark Glass Sunroof Hatch with rubber gasket & dual front hinge lugs (matches Top View!)
  const sunroofGasket = new THREE.Mesh(
    new THREE.BoxGeometry(0.59, 0.026, 0.77),
    materials.matteBlackTrim
  );
  sunroofGasket.position.set(3.18, roofTopY + 0.032, 0);
  cabGroup.add(sunroofGasket);

  const sunroofFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.038, 0.72),
    materials.wheelHubDark
  );
  sunroofFrame.position.set(3.18, roofTopY + 0.036, 0);
  cabGroup.add(sunroofFrame);

  const sunroofPane = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.042, 0.64),
    materials.sunroofGlass
  );
  sunroofPane.position.set(3.18, roofTopY + 0.041, 0);
  cabGroup.add(sunroofPane);

  // Bold White "SANY" Logo on Cab Roof Crown (matches Top View!)
  const roofSanyGeo = new THREE.PlaneGeometry(1.06, 0.26);
  roofSanyGeo.rotateX(-Math.PI / 2);
  roofSanyGeo.rotateY(Math.PI / 2);
  const roofSanyMesh = new THREE.Mesh(roofSanyGeo, materials.sanyRoofDecal);
  roofSanyMesh.position.set(3.78, roofTopY + 0.037, 0);
  roofSanyMesh.rotation.z = -0.06;
  cabGroup.add(roofSanyMesh);

  // Front Roof Fairing White "LAULS PRIVATE LIMITED SINCE 1933" Branding (matches Front View!)
  const frontFairingDecalGeo = new THREE.PlaneGeometry(1.44, 0.46);
  frontFairingDecalGeo.rotateY(Math.PI / 2);
  const frontFairingDecal = new THREE.Mesh(frontFairingDecalGeo, materials.roofFairingDecal);
  frontFairingDecal.position.set(4.248, 3.38, 0);
  frontFairingDecal.rotation.z = 0.26;
  cabGroup.add(frontFairingDecal);

  // =========================================================================
  // 4. BLACK AERODYNAMIC SUN VISOR & WHITE CORNER MARKER LIGHTS (Front & Side Views)
  // =========================================================================
  const visorMain = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.165, width - 0.10),
    materials.matteBlackTrim
  );
  visorMain.position.set(4.36, 3.04, 0);
  visorMain.rotation.z = 0.20;
  visorMain.castShadow = true;
  cabGroup.add(visorMain);

  // Sculpted lower lip edge + 3 center mounting fastener brackets on visor
  const visorLip = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.025, width - 0.14),
    materials.wheelHubDark
  );
  visorLip.position.set(4.47, 2.97, 0);
  cabGroup.add(visorLip);

  for (const bz of [-0.62, 0, 0.62]) {
    const visorClip = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.04, 0.05),
      materials.wheelHubDark
    );
    visorClip.position.set(4.41, 3.10, bz);
    cabGroup.add(visorClip);
  }

  for (const side of [1, -1] as const) {
    const markerBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.062, 0.27),
      materials.matteBlackTrim
    );
    markerBezel.position.set(4.34, 3.13, side * 1.03);
    cabGroup.add(markerBezel);

    const markerLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.038, 0.21),
      materials.headlightLed
    );
    markerLamp.position.set(4.425, 3.13, side * 1.03);
    cabGroup.add(markerLamp);

    const markerGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.048, 0.23),
      materials.headlightLens
    );
    markerGlass.position.set(4.455, 3.13, side * 1.03);
    markerGlass.renderOrder = 3;
    cabGroup.add(markerGlass);
  }

  // =========================================================================
  // 5. RAKED WINDSHIELD, DETAILED 3D CAB INTERIOR & ARTICULATED WIPERS
  // =========================================================================
  const wsCenterX = 4.42;
  const wsCenterY = 2.58;
  const wsRake = 0.24;

  // Interior floor, sculpted multi-tier dashboard, instrument binnacle & center console
  const interiorFloor = new THREE.Mesh(
    new THREE.BoxGeometry(2.10, 0.08, 2.20),
    materials.interiorDark
  );
  interiorFloor.position.set(3.25, beltlineY - 0.02, 0);
  cabGroup.add(interiorFloor);

  const dash = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.24, 2.16),
    materials.interiorDark
  );
  dash.position.set(4.10, 2.24, 0);
  cabGroup.add(dash);

  // Driver instrument cluster binnacle hood (LHD = -Z)
  const binnacle = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.14, 0.56),
    materials.matteBlackTrim
  );
  binnacle.position.set(4.06, 2.38, -0.58);
  cabGroup.add(binnacle);

  // Center dashboard console + gear shift stalk
  const centerConsole = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.20, 0.36),
    materials.interiorDark
  );
  centerConsole.position.set(3.84, 2.22, 0);
  cabGroup.add(centerConsole);

  const gearStalk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.015, 0.26, 8),
    materials.wheelHubDark
  );
  gearStalk.position.set(3.76, 2.38, -0.06);
  gearStalk.rotation.z = -0.18;
  cabGroup.add(gearStalk);

  const gearKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 12, 10),
    materials.matteBlackTrim
  );
  gearKnob.position.set(3.79, 2.50, -0.06);
  cabGroup.add(gearKnob);

  // Overhead sun-visor console bar & interior rearview mirror mount
  const overheadConsole = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.08, 1.96),
    materials.interiorDark
  );
  overheadConsole.position.set(4.14, 2.94, 0);
  cabGroup.add(overheadConsole);

  // LHD 3-Spoke Steering Wheel + Center Hub + Column (Truck Left = -Z)
  const steeringGroup = new THREE.Group();
  const steeringRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.023, 12, 28),
    materials.matteBlackTrim
  );
  steeringGroup.add(steeringRim);

  const steeringHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.05, 16),
    materials.interiorDark
  );
  steeringHub.rotation.x = Math.PI / 2;
  steeringGroup.add(steeringHub);

  // 3 steering spokes
  for (const ang of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.19, 0.022),
      materials.wheelHubDark
    );
    spoke.position.set(Math.cos(ang) * 0.095, Math.sin(ang) * 0.095, 0);
    spoke.rotation.z = ang - Math.PI / 2;
    steeringGroup.add(spoke);
  }

  steeringGroup.position.set(3.84, 2.41, -0.58);
  steeringGroup.rotation.y = Math.PI / 2;
  steeringGroup.rotation.x = 0.38;
  cabGroup.add(steeringGroup);

  const steeringCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.04, 0.34, 12),
    materials.interiorDark
  );
  steeringCol.rotation.z = Math.PI / 2 - 0.38;
  steeringCol.position.set(3.96, 2.34, -0.58);
  cabGroup.add(steeringCol);

  // Driver & Passenger Contoured Bolstered High-Back Seats + Headrests
  for (const sz of [-0.58, 0.58]) {
    const seatBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.48, 0.44),
      materials.interiorSeat
    );
    seatBack.position.set(3.40, 2.44, sz);
    cabGroup.add(seatBack);

    // Side seat bolsters for sculpted silhouette through windshield
    for (const bSide of [-1, 1] as const) {
      const bolster = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.44, 0.08),
        materials.interiorDark
      );
      bolster.position.set(3.43, 2.43, sz + bSide * 0.22);
      cabGroup.add(bolster);
    }

    const headrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.22, 0.28),
      materials.interiorSeat
    );
    headrest.position.set(3.40, 2.79, sz);
    cabGroup.add(headrest);
  }

  // Black rubber windshield perimeter gasket frame (top, bottom, left, right)
  const wsTopTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.072, 2.28),
    materials.matteBlackTrim
  );
  wsTopTrim.position.set(4.32, 2.97, 0);
  cabGroup.add(wsTopTrim);

  const wsBotTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.085, 2.30),
    materials.matteBlackTrim
  );
  wsBotTrim.position.set(4.52, 2.18, 0);
  cabGroup.add(wsBotTrim);

  for (const side of [1, -1] as const) {
    const wsSideTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.85, 0.075),
      materials.matteBlackTrim
    );
    wsSideTrim.position.set(wsCenterX, wsCenterY, side * 1.11);
    wsSideTrim.rotation.z = wsRake;
    cabGroup.add(wsSideTrim);
  }

  // Translucent Reflective Raked Windshield Glass
  const wsGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.78, 2.16),
    materials.windshieldGlass
  );
  wsGlass.position.set(wsCenterX + 0.015, wsCenterY, 0);
  wsGlass.rotation.z = wsRake;
  wsGlass.renderOrder = 2;
  cabGroup.add(wsGlass);

  // Black cowl fascia directly below windshield + washer nozzles + recessed grab handles + articulated wipers
  const cowlPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.165, 2.26),
    materials.matteBlackTrim
  );
  cowlPanel.position.set(frontSkinX + 0.01, 2.10, 0);
  cabGroup.add(cowlPanel);

  // Twin articulated windshield wipers (pivot cap, hinged lower arm, blade spine & rubber blade)
  for (const wz of [-0.46, 0.44]) {
    const wiperPivot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.032, 0.065, 12),
      materials.matteBlackTrim
    );
    wiperPivot.rotation.z = Math.PI / 2;
    wiperPivot.position.set(frontSkinX + 0.02, 2.18, wz - 0.22);
    cabGroup.add(wiperPivot);

    const pivotNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.075, 6),
      materials.wheelHubDark
    );
    pivotNut.rotation.z = Math.PI / 2;
    pivotNut.position.set(frontSkinX + 0.022, 2.18, wz - 0.22);
    cabGroup.add(pivotNut);

    // Lower arm extending from pivot up to blade center
    const lowerArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.026, 0.42),
      materials.matteBlackTrim
    );
    lowerArm.position.set(frontSkinX + 0.004, 2.24, wz - 0.04);
    lowerArm.rotation.x = -0.24;
    cabGroup.add(lowerArm);

    // Main wiper blade beam + rubber squeegee edge pressing cleanly against raked glass
    const bladeSpine = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.028, 0.72),
      materials.matteBlackTrim
    );
    bladeSpine.position.set(frontSkinX - 0.014, 2.29, wz + 0.10);
    bladeSpine.rotation.x = -0.14;
    cabGroup.add(bladeSpine);

    const bladeRubber = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.014, 0.74),
      materials.wheelHubDark
    );
    bladeRubber.position.set(frontSkinX - 0.024, 2.285, wz + 0.10);
    bladeRubber.rotation.x = -0.14;
    cabGroup.add(bladeRubber);

    // Cowl windshield washer nozzle
    const nozzle = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.022, 0.03),
      materials.wheelHubDark
    );
    nozzle.position.set(frontSkinX + 0.04, 2.15, wz + 0.14);
    cabGroup.add(nozzle);
  }

  // Twin recessed grab handles with pocket recess & bolted end-caps below windshield (Front View)
  for (const gz of [-0.54, 0.54]) {
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.075, 0.40),
      materials.chassisBlack
    );
    pocket.position.set(frontSkinX + 0.042, 2.09, gz);
    cabGroup.add(pocket);

    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.032, 0.34),
      materials.wheelHubDark
    );
    handle.position.set(frontSkinX + 0.068, 2.09, gz);
    cabGroup.add(handle);

    for (const endZ of [-0.15, 0.15]) {
      const mount = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.042, 0.04),
        materials.matteBlackTrim
      );
      mount.position.set(frontSkinX + 0.056, 2.09, gz + endZ);
      cabGroup.add(mount);
    }
  }

  // =========================================================================
  // 6. DEEP FRONT GRILLE, 3D LOUVERS, BEVELED CHROME BARS, SANY EMBLEM & CHEEKS
  // =========================================================================
  // Tapered trapezoidal black upper grille surround proud of frontSkinX (4.58)
  const grilleShape = new THREE.Shape();
  grilleShape.moveTo(-0.70, 1.24);
  grilleShape.lineTo(0.70, 1.24);
  grilleShape.lineTo(0.86, 2.06);
  grilleShape.lineTo(-0.86, 2.06);
  grilleShape.closePath();

  const grilleGeo = new THREE.ExtrudeGeometry(grilleShape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
  });
  grilleGeo.rotateY(Math.PI / 2);
  const grilleMesh = new THREE.Mesh(grilleGeo, materials.hexGrille);
  grilleMesh.position.set(frontSkinX - 0.01, 0, 0);
  grilleMesh.castShadow = true;
  cabGroup.add(grilleMesh);

  // Outer 3D black trapezoidal perimeter surround molding aligned flush to V-taper
  for (const side of [1, -1] as const) {
    const sideBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.85, 0.036),
      materials.matteBlackTrim
    );
    sideBezel.position.set(frontSkinX + 0.048, 1.65, side * 0.78);
    sideBezel.rotation.x = side * 0.195;
    cabGroup.add(sideBezel);
  }
  const grilleBottomFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.045, 1.44),
    materials.matteBlackTrim
  );
  grilleBottomFrame.position.set(frontSkinX + 0.052, 1.24, 0);
  cabGroup.add(grilleBottomFrame);

  // 3D horizontal intake louver slats stepping across upper & mid grille bays
  const louverSpecs: [number, number][] = [
    [1.89, 1.60],
    [1.70, 1.54],
    [1.49, 1.46],
    [1.33, 1.40],
  ];
  for (const [ly, lw] of louverSpecs) {
    const louver = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.022, lw),
      materials.matteBlackTrim
    );
    louver.position.set(frontSkinX + 0.06, ly, 0);
    cabGroup.add(louver);
  }

  // Two sculpted gleaming brushed-chrome horizontal bars with beveled depth & tapered ends
  const buildChromeBar = (barW: number, yPos: number) => {
    const barGroup = new THREE.Group();
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(0.046, 0.076, barW + 0.02),
      materials.matteBlackTrim
    );
    backing.position.x = -0.008;
    barGroup.add(backing);

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.064, barW),
      materials.chrome
    );
    core.position.x = 0.004;
    barGroup.add(core);

    // Upper crisp specular chamfer ridge
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.018, barW - 0.04),
      materials.chrome
    );
    ridge.position.set(0.022, 0.014, 0);
    barGroup.add(ridge);

    barGroup.position.set(frontSkinX + 0.062, yPos, 0);
    return barGroup;
  };

  cabGroup.add(buildChromeBar(1.66, 1.99));
  cabGroup.add(buildChromeBar(1.54, 1.59));

  // Prominent Metallic "SANY" Grille Wordmark centered cleanly over hex mesh between chrome bars
  const grilleSanyGeo = new THREE.PlaneGeometry(0.86, 0.22);
  grilleSanyGeo.rotateY(Math.PI / 2);
  const grilleSany = new THREE.Mesh(grilleSanyGeo, materials.sanyGrilleDecal);
  grilleSany.position.set(frontSkinX + 0.088, 1.80, 0);
  cabGroup.add(grilleSany);

  // Lower grille red-and-silver manufacturer emblem plate inside raised chrome bezel (Front View!)
  const badgeBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, 0.165, 0.265),
    materials.chrome
  );
  badgeBezel.position.set(frontSkinX + 0.06, 1.42, 0);
  cabGroup.add(badgeBezel);

  const badgePlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.046, 0.145, 0.24),
    materials.frontBadge
  );
  badgePlate.position.set(frontSkinX + 0.068, 1.42, 0);
  cabGroup.add(badgePlate);

  // Lower black bumper intake grille (trapezoidal recess between headlights) with 3D louvers
  const lowerGrille = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.56, 1.24),
    materials.hexGrille
  );
  lowerGrille.position.set(frontSkinX + 0.015, 0.90, 0);
  cabGroup.add(lowerGrille);

  for (const ly of [1.08, 0.81, 0.69]) {
    const lowerLouver = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.022, 1.18),
      materials.matteBlackTrim
    );
    lowerLouver.position.set(frontSkinX + 0.048, ly, 0);
    cabGroup.add(lowerLouver);
  }

  // Horizontal sculpted matte black bumper crossbar + center ADAS radar sensor box + bevel frame
  const lowerBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.092, 0.10, 1.28),
    materials.matteBlackTrim
  );
  lowerBar.position.set(frontSkinX + 0.036, 0.92, 0);
  cabGroup.add(lowerBar);

  const radarBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.155, 0.24),
    materials.wheelHubDark
  );
  radarBezel.position.set(frontSkinX + 0.044, 0.72, 0);
  cabGroup.add(radarBezel);

  const radarBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.076, 0.135, 0.21),
    materials.matteBlackTrim
  );
  radarBox.position.set(frontSkinX + 0.048, 0.72, 0);
  cabGroup.add(radarBox);

  // Lower front blue chin bridge + black lower valence splitter + license plate bracket with bolts
  const chinBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.125, width - 0.12),
    materials.cabBlue
  );
  chinBridge.position.set(frontSkinX + 0.02, bumperBottomY + 0.09, 0);
  chinBridge.castShadow = true;
  cabGroup.add(chinBridge);

  const lowerSplitter = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.035, width - 0.24),
    materials.matteBlackTrim
  );
  lowerSplitter.position.set(frontSkinX + 0.015, bumperBottomY + 0.02, 0);
  cabGroup.add(lowerSplitter);

  const plateBracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.155, 0.54),
    materials.matteBlackTrim
  );
  plateBracket.position.set(frontSkinX + 0.068, bumperBottomY + 0.09, 0);
  cabGroup.add(plateBracket);

  // Stainless license plate bolts + tow hook covers
  for (const bz of [-0.19, 0.19]) {
    const pBolt = new THREE.Mesh(boltGeo, materials.brushedAluminum);
    pBolt.rotation.z = Math.PI / 2;
    pBolt.position.set(frontSkinX + 0.104, bumperBottomY + 0.10, bz);
    cabGroup.add(pBolt);
  }
  for (const side of [1, -1] as const) {
    const towCover = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.075, 0.09),
      materials.cabBlueDark
    );
    towCover.position.set(frontSkinX + 0.072, bumperBottomY + 0.09, side * 0.52);
    cabGroup.add(towCover);
  }

  // Diagonal Golden-Yellow Cheek Stripes + sculpted aerodynamic corner air-deflector fins (Front View!)
  for (const side of [1, -1] as const) {
    const stripeGeo = new THREE.BoxGeometry(0.06, 0.078, 0.46);
    const stripe = new THREE.Mesh(stripeGeo, materials.yellowAccent);
    stripe.position.set(frontSkinX + 0.032, 1.44, side * 0.98);
    stripe.rotation.x = side * -0.26;
    cabGroup.add(stripe);

    // Subtle upper & lower sculpted blue cheek aero-strakes (adds real 3D front corner highlights!)
    const upperStrake = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.048, 0.34),
      materials.cabBlue
    );
    upperStrake.position.set(frontSkinX + 0.024, 1.74, side * 1.03);
    upperStrake.rotation.x = side * -0.18;
    cabGroup.add(upperStrake);

    const upperStrakeShadow = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.018, 0.35),
      materials.cabBlueDark
    );
    upperStrakeShadow.position.set(frontSkinX + 0.022, 1.71, side * 1.03);
    upperStrakeShadow.rotation.x = side * -0.18;
    cabGroup.add(upperStrakeShadow);

    // Front-to-bumper panel shut-line across the blue cheek below the yellow stripe
    const bumperSeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.014, 0.54),
      materials.cabBlueDark
    );
    bumperSeam.position.set(frontSkinX + 0.026, 1.22, side * 0.96);
    bumperSeam.rotation.x = side * -0.16;
    cabGroup.add(bumperSeam);
  }

  // =========================================================================
  // 7. DEEP HEADLIGHT CLUSTERS (PARABOLIC REFLECTORS, PROJECTORS, 3D DRL) & FOG LAMPS
  // =========================================================================
  for (const side of [1, -1] as const) {
    const hlGroup = new THREE.Group();

    // Outer recessed matte-black headlight bucket
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.31, 0.43),
      materials.matteBlackTrim
    );
    hlGroup.add(housing);

    // Recessed dark-metallic internal optics tray
    const innerBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.26, 0.38),
      materials.wheelHubDark
    );
    innerBezel.position.x = 0.026;
    hlGroup.add(innerBezel);

    // Dual deep parabolic chrome reflectors + metallic projector shrouds + glass domes
    for (const [pz, pr] of [
      [side * 0.065, 0.062],
      [-side * 0.075, 0.048],
    ] as const) {
      // Flared parabolic reflector cone
      const coneGeo = new THREE.CylinderGeometry(pr + 0.018, pr * 0.58, 0.048, 22, 1, true);
      coneGeo.rotateZ(-Math.PI / 2);
      const cone = new THREE.Mesh(coneGeo, materials.chrome);
      cone.position.set(0.044, 0.028, pz);
      hlGroup.add(cone);

      // Polished outer projector halo shroud
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(pr + 0.008, 0.010, 12, 24),
        materials.chrome
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(0.064, 0.028, pz);
      hlGroup.add(ring);

      // Glowing high-intensity LED projector optic dome
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(pr * 0.84, 18, 14),
        materials.headlightLed
      );
      bulb.scale.set(0.48, 1, 1);
      bulb.position.set(0.056, 0.028, pz);
      hlGroup.add(bulb);
    }

    // Subtle amber outer upper turn-signal reflector block
    const amberCorner = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.06, 0.042),
      materials.amberLight
    );
    amberCorner.position.set(0.056, 0.095, side * 0.155);
    hlGroup.add(amberCorner);

    // Crisp 3D bright white L-shaped LED DRL light-guide bar along bottom & outer edge
    const drlBottom = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.036, 0.365),
      materials.headlightLed
    );
    drlBottom.position.set(0.062, -0.098, 0);
    drlBottom.rotation.x = side * 0.14;
    hlGroup.add(drlBottom);

    const drlOuter = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.215, 0.032),
      materials.headlightLed
    );
    drlOuter.position.set(0.062, -0.008, side * 0.178);
    hlGroup.add(drlOuter);

    // Outer curved polycarbonate clear headlight cover lens
    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.295, 0.41),
      materials.headlightLens
    );
    lens.position.x = 0.076;
    lens.renderOrder = 3;
    hlGroup.add(lens);

    hlGroup.position.set(frontSkinX + 0.015, 0.90, side * 0.93);
    cabGroup.add(hlGroup);

    // Detailed Lower Fog Lamp Assembly with recessed parabolic reflector & glass cover
    const fogGroup = new THREE.Group();
    const fogBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.12, 0.36),
      materials.matteBlackTrim
    );
    fogGroup.add(fogBezel);

    const fogPocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.082, 0.29),
      materials.wheelHubDark
    );
    fogPocket.position.x = 0.03;
    fogGroup.add(fogPocket);

    const fogReflector = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.022, 0.035, 16),
      materials.chrome
    );
    fogReflector.rotation.z = -Math.PI / 2;
    fogReflector.position.set(0.045, 0, side * 0.04);
    fogGroup.add(fogReflector);

    const fogBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 12, 10),
      materials.headlightLed
    );
    fogBulb.position.set(0.052, 0, side * 0.04);
    fogGroup.add(fogBulb);

    const fogLens = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.078, 0.28),
      materials.headlightLens
    );
    fogLens.position.x = 0.062;
    fogLens.renderOrder = 3;
    fogGroup.add(fogLens);

    fogGroup.position.set(frontSkinX + 0.015, 0.59, side * 0.93);
    cabGroup.add(fogGroup);
  }

  // =========================================================================
  // 8. SIDE DOORS, SHUT-LINES, HANDLES, HINGES, WHEEL ARCHES, STEPS & BRANDING
  // =========================================================================
  for (const side of [1, -1] as const) {
    const faceZ = side * (halfW + 0.004);

    // Continuous Horizontal Golden-Yellow Side Stripe along lower cab (matches Side View!)
    const sideStripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.48, 0.068, 0.022),
      materials.yellowAccent
    );
    sideStripe.position.set(3.28, 1.34, faceZ);
    cabGroup.add(sideStripe);

    // Sculpted subtle door character crease line below the window beltline
    const bodyCrease = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 0.014, 0.014),
      materials.cabBlueDark
    );
    bodyCrease.position.set(3.28, 2.04, faceZ);
    cabGroup.add(bodyCrease);

    // Main Side Door Window Frame, Rubber Seal & Tinted Glass
    const winShape = new THREE.Shape();
    winShape.moveTo(3.06, 2.24);
    winShape.lineTo(4.08, 2.16);
    winShape.lineTo(4.14, 2.86);
    winShape.lineTo(3.06, 2.86);
    winShape.closePath();

    const winFrameGeo = new THREE.ExtrudeGeometry(winShape, {
      depth: 0.028,
      bevelEnabled: false,
    });
    const winFrame = new THREE.Mesh(winFrameGeo, materials.matteBlackTrim);
    winFrame.position.z = side === 1 ? halfW - 0.012 : -halfW - 0.016;
    cabGroup.add(winFrame);

    const winPane = new THREE.Mesh(winFrameGeo, materials.windshieldGlass);
    winPane.scale.set(0.95, 0.91, 1);
    winPane.position.set(0.18, 0.22, side === 1 ? halfW - 0.002 : -halfW - 0.022);
    winPane.renderOrder = 2;
    cabGroup.add(winPane);

    // Lower rubber window weatherstrip sill
    const sillStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.032, 0.036),
      materials.matteBlackTrim
    );
    sillStrip.position.set(3.57, 2.20, faceZ);
    sillStrip.rotation.z = -0.075;
    cabGroup.add(sillStrip);

    // Rear Sleeper Quarter Window behind door (matches Side View!)
    const rearWinFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.49, 0.53, 0.030),
      materials.matteBlackTrim
    );
    rearWinFrame.position.set(2.58, 2.60, faceZ);
    cabGroup.add(rearWinFrame);

    const rearWinGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.40, 0.44, 0.036),
      materials.sunroofGlass
    );
    rearWinGlass.position.set(2.58, 2.60, faceZ);
    cabGroup.add(rearWinGlass);

    // Prominent Slanted White/Black-Outlined "SANY" Door Logo (matches Side View!)
    const doorSanyGeo = new THREE.PlaneGeometry(1.06, 0.265);
    if (side === -1) {
      doorSanyGeo.rotateY(Math.PI);
    }
    const doorSany = new THREE.Mesh(doorSanyGeo, materials.sanyDoorDecal);
    doorSany.position.set(3.42, 1.76, side * (halfW + 0.014));
    cabGroup.add(doorSany);

    // Sculpted 3D Recessed Vertical Door Handle + Pull Bar + Metallic Lock Cylinder
    const handlePocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.175, 0.026),
      materials.chassisBlack
    );
    handlePocket.position.set(3.08, 1.54, faceZ);
    cabGroup.add(handlePocket);

    const handleGrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.145, 0.044),
      materials.matteBlackTrim
    );
    handleGrip.position.set(3.05, 1.54, side * (halfW + 0.018));
    cabGroup.add(handleGrip);

    const lockCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.032, 12),
      materials.brushedAluminum
    );
    lockCyl.rotation.x = Math.PI / 2;
    lockCyl.position.set(3.12, 1.49, side * (halfW + 0.012));
    cabGroup.add(lockCyl);

    // Exterior Door Hinge Barrels along front door shut-line
    for (const hy of [1.46, 1.94]) {
      const hinge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.055, 8),
        materials.cabBlueDark
      );
      hinge.position.set(4.16, hy, faceZ);
      cabGroup.add(hinge);
    }

    // Red-and-White Technical Spec Sticker on Rear Cab Side (matches Side View!)
    const specGeo = new THREE.PlaneGeometry(0.20, 0.14);
    if (side === -1) {
      specGeo.rotateY(Math.PI);
    }
    const specMesh = new THREE.Mesh(specGeo, materials.specSticker);
    specMesh.position.set(2.34, 1.56, side * (halfW + 0.014));
    cabGroup.add(specMesh);

    // Amber Rectangular Side Turn Indicator with dark bezel above Front Wheel Arch
    const sideTurnBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.068, 0.026),
      materials.matteBlackTrim
    );
    sideTurnBezel.position.set(3.02, 1.24, faceZ);
    cabGroup.add(sideTurnBezel);

    const sideTurn = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.048, 0.038),
      materials.amberLight
    );
    sideTurn.position.set(3.02, 1.24, faceZ);
    cabGroup.add(sideTurn);

    // Deep Inner Wheel-Well Liner + Sculpted Matte Black Contoured Wheel Arch Flare over Front Tire
    const wellLinerGeo = new THREE.CylinderGeometry(0.61, 0.61, 0.42, 28, 1, true, 0, Math.PI);
    wellLinerGeo.rotateX(Math.PI / 2);
    const wellLiner = new THREE.Mesh(wellLinerGeo, materials.chassisBlack);
    wellLiner.position.set(TRUCK_SPECS.axles.frontX, 0.55, side * (halfW - 0.22));
    cabGroup.add(wellLiner);

    const archFlareGeo = new THREE.TorusGeometry(0.625, 0.038, 12, 32, Math.PI * 0.84);
    const archFlare = new THREE.Mesh(archFlareGeo, materials.matteBlackTrim);
    archFlare.position.set(TRUCK_SPECS.axles.frontX, 0.55, side * (halfW - 0.008));
    archFlare.rotation.z = Math.PI * 0.08;
    archFlare.castShadow = true;
    cabGroup.add(archFlare);

    // Deep Recessed Boarding Step-Well below Door with Anti-Slip Ribbed Aluminum Treads & Bolts
    const stepRecess = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.44, 0.14),
      materials.chassisBlack
    );
    stepRecess.position.set(4.02, 0.72, side * (halfW - 0.055));
    cabGroup.add(stepRecess);

    for (const sy of [0.56, 0.80]) {
      const grate = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.032, 0.15),
        materials.brushedAluminum
      );
      grate.position.set(4.02, sy, side * (halfW - 0.03));
      cabGroup.add(grate);

      // Serrated grip ribs on aluminum step edge
      for (let gx = -0.22; gx <= 0.22; gx += 0.088) {
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, 0.008, 0.12),
          materials.wheelHubDark
        );
        rib.position.set(4.02 + gx, sy + 0.018, side * (halfW - 0.025));
        cabGroup.add(rib);
      }
    }

    // Crisp Recessed Door Panel Shut-Lines (rear vertical, front vertical, lower horizontal sill)
    const seamRear = new THREE.Mesh(
      new THREE.BoxGeometry(0.013, 1.56, 0.014),
      materials.cabBlueDark
    );
    seamRear.position.set(2.94, 2.08, faceZ);
    cabGroup.add(seamRear);

    const seamFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.013, 1.56, 0.014),
      materials.cabBlueDark
    );
    seamFront.position.set(4.16, 1.48, faceZ);
    cabGroup.add(seamFront);

    const seamBottom = new THREE.Mesh(
      new THREE.BoxGeometry(0.70, 0.013, 0.014),
      materials.cabBlueDark
    );
    seamBottom.position.set(3.98, 1.00, faceZ);
    cabGroup.add(seamBottom);
  }

  // =========================================================================
  // 9. BOLTED SIDE MIRRORS, CURB MIRROR & FORWARD PROXIMITY MIRROR (All 4 Views!)
  // =========================================================================
  for (const side of [1, -1] as const) {
    const mirrorGroup = new THREE.Group();

    // Bolted A-pillar mounting flanges (top & bottom)
    for (const [mx, my] of [
      [4.24, 2.86],
      [4.26, 2.18],
    ] as const) {
      const mountPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.085, 0.028),
        materials.wheelHubDark
      );
      mountPlate.position.set(mx, my, side * (halfW - 0.002));
      mirrorGroup.add(mountPlate);

      for (const dy of [-0.024, 0.024]) {
        const mBolt = new THREE.Mesh(boltGeo, materials.brushedAluminum);
        mBolt.rotation.x = Math.PI / 2;
        mBolt.position.set(mx, my + dy, side * (halfW + 0.012));
        mirrorGroup.add(mBolt);
      }
    }

    // Curved tubular steel mirror arms
    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.24, 2.86, side * (halfW + 0.01)),
      new THREE.Vector3(4.25, 2.88, side * (halfW + 0.16)),
      new THREE.Vector3(4.25, 2.84, side * (halfW + 0.25)),
    ]);
    const upperArm = new THREE.Mesh(
      new THREE.TubeGeometry(upperCurve, 12, 0.020, 10, false),
      materials.matteBlackTrim
    );
    mirrorGroup.add(upperArm);

    const lowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.26, 2.18, side * (halfW + 0.01)),
      new THREE.Vector3(4.26, 2.17, side * (halfW + 0.16)),
      new THREE.Vector3(4.25, 2.21, side * (halfW + 0.25)),
    ]);
    const lowerArm = new THREE.Mesh(
      new THREE.TubeGeometry(lowerCurve, 12, 0.020, 10, false),
      materials.matteBlackTrim
    );
    mirrorGroup.add(lowerArm);

    const vertStrut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.020, 0.020, 0.68, 12),
      materials.matteBlackTrim
    );
    vertStrut.position.set(4.25, 2.52, side * (halfW + 0.24));
    mirrorGroup.add(vertStrut);

    // Main mirror aerodynamic housing + perimeter gasket + reflective glass
    const mainHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.44, 0.21),
      materials.matteBlackTrim
    );
    mainHousing.position.set(4.28, 2.62, side * (halfW + 0.26));
    mainHousing.castShadow = true;
    mirrorGroup.add(mainHousing);

    const mainRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.41, 0.19),
      materials.wheelHubDark
    );
    mainRim.position.set(4.225, 2.62, side * (halfW + 0.26));
    mirrorGroup.add(mainRim);

    const mainGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.38, 0.165),
      materials.mirrorGlass
    );
    mainGlass.position.set(4.216, 2.62, side * (halfW + 0.26));
    mirrorGroup.add(mainGlass);

    // Lower wide-angle mirror housing + reflective glass
    const lowerHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.18, 0.19),
      materials.matteBlackTrim
    );
    lowerHousing.position.set(4.28, 2.28, side * (halfW + 0.26));
    mirrorGroup.add(lowerHousing);

    const lowerGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.14, 0.15),
      materials.mirrorGlass
    );
    lowerGlass.position.set(4.222, 2.28, side * (halfW + 0.26));
    mirrorGroup.add(lowerGlass);

    cabGroup.add(mirrorGroup);
  }

  // Right (+Z) Side Forward-Projecting Front Proximity Mirror & Curb Mirror
  const proxCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4.28, 2.94, halfW + 0.02),
    new THREE.Vector3(4.56, 2.98, halfW + 0.06),
    new THREE.Vector3(4.80, 2.86, halfW - 0.16),
  ]);
  const proxArm = new THREE.Mesh(
    new THREE.TubeGeometry(proxCurve, 18, 0.02, 10, false),
    materials.matteBlackTrim
  );
  cabGroup.add(proxArm);

  const proxHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 20, 16),
    materials.matteBlackTrim
  );
  proxHead.scale.set(0.65, 1.1, 1.25);
  proxHead.position.set(4.80, 2.83, halfW - 0.18);
  proxHead.rotation.y = 0.45;
  proxHead.rotation.z = -0.35;
  cabGroup.add(proxHead);

  const kerbArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.035, 0.22),
    materials.matteBlackTrim
  );
  kerbArm.position.set(3.86, 2.90, halfW + 0.09);
  cabGroup.add(kerbArm);

  const kerbHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.09, 0.14),
    materials.matteBlackTrim
  );
  kerbHead.position.set(3.86, 2.86, halfW + 0.18);
  kerbHead.rotation.x = 0.55;
  cabGroup.add(kerbHead);

  const kerbGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.012, 0.11),
    materials.mirrorGlass
  );
  kerbGlass.position.set(3.86, 2.82, halfW + 0.16);
  kerbGlass.rotation.x = 0.55;
  cabGroup.add(kerbGlass);

  tagAssembly(cabGroup, 'cab');
  return cabGroup;
}
