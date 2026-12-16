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
 * Builds the tall white LAULS auxiliary equipment cabinet directly behind the cab,
 * with perimeter chamfered aluminum corner rails (leaving top branding 100% clear!),
 * quarter-turn latches, headboard rack, and detailed rear hydraulic manifold bay.
 */
export function buildCabinetAssembly(materials: TruckMaterialSet): THREE.Group {
  const cabinetGroup = new THREE.Group();
  cabinetGroup.name = 'LaulsEquipmentCabinet';

  const { minX, maxX, width, bottomY, topY } = TRUCK_SPECS.cabinet;
  const depthX = maxX - minX;
  const heightY = topY - bottomY;
  const centerX = (minX + maxX) / 2;
  const centerY = (bottomY + topY) / 2;
  const halfW = width / 2;

  const boltGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.016, 6);

  // Main powder-coated white cabinet with exact LAULS branding on +Z, -Z, and +Y faces
  const cabBoxGeo = new THREE.BoxGeometry(depthX, heightY, width);
  const cabMaterials = [
    materials.cabinetWhite, // +X (faces cab rear)
    materials.wheelHubDark, // -X (dark backing behind steel coil hollow bore for realistic Rear View depth!)
    materials.cabinetTopFace, // +Y (top face with blue L + LAULS + yellow band)
    materials.chassisBlack, // -Y (bottom)
    materials.cabinetSideFace, // +Z (right side visible in Side View)
    materials.cabinetSideFace, // -Z (left side)
  ];
  const mainCabinet = new THREE.Mesh(cabBoxGeo, cabMaterials);
  mainCabinet.position.set(centerX, centerY, 0);
  mainCabinet.castShadow = true;
  mainCabinet.receiveShadow = true;
  cabinetGroup.add(mainCabinet);

  // Perimeter-only brushed-aluminum vertical corner extrusions & bottom sill rail
  // (NEVER covers top +Y branding face!)
  for (const cx of [minX, maxX]) {
    for (const side of [1, -1] as const) {
      const cornerPost = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, heightY + 0.006, 0.028),
        materials.brushedAluminum
      );
      cornerPost.position.set(cx, centerY, side * halfW);
      cabinetGroup.add(cornerPost);
    }
  }

  // Thin perimeter edge trim along the 4 top edges ONLY (flush border, keeps LAULS top logo wide open!)
  for (const cx of [minX + 0.014, maxX - 0.014]) {
    const topEdgeZ = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.016, width + 0.012),
      materials.brushedAluminum
    );
    topEdgeZ.position.set(cx, topY + 0.004, 0);
    cabinetGroup.add(topEdgeZ);
  }
  for (const side of [1, -1] as const) {
    const topEdgeX = new THREE.Mesh(
      new THREE.BoxGeometry(depthX + 0.012, 0.016, 0.028),
      materials.brushedAluminum
    );
    topEdgeX.position.set(centerX, topY + 0.004, side * (halfW - 0.008));
    cabinetGroup.add(topEdgeX);

    // Bottom cabinet perimeter rail + stainless quarter-turn cam latches near lower corners
    const botEdgeX = new THREE.Mesh(
      new THREE.BoxGeometry(depthX + 0.016, 0.032, 0.030),
      materials.brushedAluminum
    );
    botEdgeX.position.set(centerX, bottomY + 0.012, side * (halfW - 0.002));
    cabinetGroup.add(botEdgeX);

    for (const lx of [minX + 0.14, maxX - 0.14]) {
      const latchPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.048, 0.016),
        materials.brushedAluminum
      );
      latchPlate.position.set(lx, bottomY + 0.10, side * (halfW + 0.006));
      cabinetGroup.add(latchPlate);

      const latchCam = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.028, 0.022),
        materials.wheelHubDark
      );
      latchCam.position.set(lx, bottomY + 0.10, side * (halfW + 0.012));
      cabinetGroup.add(latchCam);
    }

    // Subtle corner reinforcement hex bolts on top perimeter edge
    for (const bx of [minX + 0.06, maxX - 0.06]) {
      const tBolt = new THREE.Mesh(boltGeo, materials.wheelHubDark);
      tBolt.position.set(bx, topY + 0.010, side * (halfW - 0.06));
      cabinetGroup.add(tBolt);
    }
  }

  // Black Vertical Air-Intake / Exhaust Headboard Rack between Cab and Cabinet (Side & Top)
  const rackGroup = new THREE.Group();
  for (const rz of [-0.95, 0.95]) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 2.04, 0.125),
      materials.matteBlackTrim
    );
    post.position.set(maxX + 0.06, bottomY + 1.02, rz);
    post.castShadow = true;
    rackGroup.add(post);

    // Bolted steel flange gusset at rack base
    const baseBracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.12, 0.16),
      materials.chassisBlack
    );
    baseBracket.position.set(maxX + 0.06, bottomY + 0.04, rz);
    rackGroup.add(baseBracket);
  }

  // Upper horizontal headboard beam & vertical cross-braces
  const headBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.105, 0.145, 2.04),
    materials.matteBlackTrim
  );
  headBeam.position.set(maxX + 0.06, topY + 0.24, 0);
  rackGroup.add(headBeam);

  // Side air-intake snorkel housing on -Z side (visible as black rounded hood in Top View!)
  const snorkel = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.42, 0.28),
    materials.matteBlackTrim
  );
  snorkel.position.set(centerX, topY - 0.28, -(halfW + 0.12));
  snorkel.castShadow = true;
  rackGroup.add(snorkel);

  cabinetGroup.add(rackGroup);

  // Detailed Black Hydraulic / Pneumatic Auxiliary Bay directly behind cabinet (x: 0.68..1.04)
  const bayBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.24, width - 0.16),
    materials.chassisBlack
  );
  bayBase.position.set(minX - 0.18, bottomY + 0.12, 0);
  cabinetGroup.add(bayBase);

  // Horizontal black hydraulic reservoir cylinder with mounting straps & pressure gauge
  const hydroTankGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.92, 24);
  hydroTankGeo.rotateX(Math.PI / 2);
  const hydroTank = new THREE.Mesh(hydroTankGeo, materials.matteBlackTrim);
  hydroTank.position.set(minX - 0.18, bottomY + 0.28, 0.06);
  hydroTank.castShadow = true;
  cabinetGroup.add(hydroTank);

  for (const sz of [-0.26, 0.36]) {
    const hStrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.146, 0.146, 0.032, 24),
      materials.brushedAluminum
    );
    hStrap.rotation.x = Math.PI / 2;
    hStrap.position.set(minX - 0.18, bottomY + 0.28, sz);
    cabinetGroup.add(hStrap);
  }

  // Twin low hydraulic valve manifolds & black control box + braided hydraulic hoses
  const valveBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.32, 0.42),
    materials.matteBlackTrim
  );
  valveBox.position.set(minX - 0.18, bottomY + 0.22, 0.88);
  cabinetGroup.add(valveBox);

  const upperPiping = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.36, 0.50),
    materials.wheelHubDark
  );
  upperPiping.position.set(minX - 0.18, bottomY + 0.24, -0.82);
  cabinetGroup.add(upperPiping);

  // Curved braided hydraulic jumper hoses connecting reservoir to valve manifolds
  for (const [zStart, zEnd] of [
    [0.48, 0.72],
    [-0.36, -0.60],
  ] as const) {
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(minX - 0.18, bottomY + 0.36, zStart),
      new THREE.Vector3(minX - 0.14, bottomY + 0.46, (zStart + zEnd) / 2),
      new THREE.Vector3(minX - 0.18, bottomY + 0.34, zEnd),
    ]);
    const hose = new THREE.Mesh(
      new THREE.TubeGeometry(hoseCurve, 12, 0.015, 8, false),
      materials.chassisBlack
    );
    cabinetGroup.add(hose);

    // Brass hydraulic compression fittings at hose ends
    for (const fz of [zStart, zEnd]) {
      const fitting = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.032, 6),
        materials.chainBrassAlloy
      );
      fitting.position.set(minX - 0.18, bottomY + 0.35, fz);
      cabinetGroup.add(fitting);
    }
  }

  tagAssembly(cabinetGroup, 'cabinet');
  return cabinetGroup;
}

/**
 * Builds the black industrial diamond-plate flatbed platform, sculpted side protective rails,
 * stake pockets, red/white reflective strips, yellow edge accents, amber side markers,
 * bolted rear LAULS plate with overhead lamps, 3D LED tail lights, SANY mudflaps, and chevron bar.
 */
export function buildFlatbedAssembly(materials: TruckMaterialSet): THREE.Group {
  const flatbedGroup = new THREE.Group();
  flatbedGroup.name = 'IndustrialFlatbed';

  const { minX, maxX, width, deckTopY, fasciaHeight, sideRailHeight } = TRUCK_SPECS.flatbed;
  const length = maxX - minX;
  const centerX = (minX + maxX) / 2;
  const halfW = width / 2;

  const boltGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.020, 6);

  // =========================================================================
  // 1. MAIN BLACK DIAMOND-PLATE PLATFORM DECK & STRUCTURAL CROSS-MEMBERS
  // =========================================================================
  const deckThickness = 0.07;
  const deckGeo = new THREE.BoxGeometry(length, deckThickness, width - 0.08);
  const deckMats = [
    materials.chassisBlack,
    materials.chassisBlack,
    materials.diamondDeck, // +Y top surface with black diamond checker-plate
    materials.chassisBlack,
    materials.chassisBlack,
    materials.chassisBlack,
  ];
  const deckMesh = new THREE.Mesh(deckGeo, deckMats);
  deckMesh.position.set(centerX, deckTopY - deckThickness / 2, 0);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  flatbedGroup.add(deckMesh);

  // Structural transverse I-beam cross-members under flatbed deck
  for (let cx = minX + 0.35; cx <= maxX - 0.25; cx += 0.56) {
    const crossBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.12, width - 0.12),
      materials.chassisBlack
    );
    crossBeam.position.set(cx, deckTopY - deckThickness - 0.06, 0);
    flatbedGroup.add(crossBeam);
  }

  // Raised Inner Black Steel Side Protective Bed Rails with End Caps & Gusset Stiffeners
  const innerRailLen = 4.54;
  for (const side of [1, -1] as const) {
    const railZ = side * (halfW - 0.13);
    const innerRail = new THREE.Mesh(
      new THREE.BoxGeometry(innerRailLen, sideRailHeight, 0.09),
      materials.matteBlackTrim
    );
    innerRail.position.set(-1.90, deckTopY + sideRailHeight / 2, railZ);
    innerRail.castShadow = true;
    innerRail.receiveShadow = true;
    flatbedGroup.add(innerRail);

    // Top flange cap along inner rail for crisp specular rim
    const railTopCap = new THREE.Mesh(
      new THREE.BoxGeometry(innerRailLen + 0.02, 0.018, 0.102),
      materials.wheelHubDark
    );
    railTopCap.position.set(-1.90, deckTopY + sideRailHeight + 0.006, railZ);
    flatbedGroup.add(railTopCap);

    // Welded vertical stiffener ribs along inner bed rail
    for (let rx = -3.85; rx <= 0.15; rx += 0.80) {
      const stiffener = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, sideRailHeight, 0.024),
        materials.wheelHubDark
      );
      stiffener.position.set(rx, deckTopY + sideRailHeight / 2, side * (halfW - 0.08));
      flatbedGroup.add(stiffener);
    }
  }

  // =========================================================================
  // 2. OUTER PERIMETER FASCIA, STAKE POCKETS, REFLECTIVE TAPE & YELLOW ACCENTS
  // =========================================================================
  const fasciaCenterY = deckTopY - fasciaHeight / 2 + 0.02;

  for (const side of [1, -1] as const) {
    const sideFascia = new THREE.Mesh(
      new THREE.BoxGeometry(length, fasciaHeight, 0.065),
      materials.chassisBlack
    );
    sideFascia.position.set(centerX, fasciaCenterY, side * (halfW - 0.02));
    sideFascia.castShadow = true;
    flatbedGroup.add(sideFascia);

    // Brushed-aluminum lower structural side-rail rub-strip lip
    const sideLowerLip = new THREE.Mesh(
      new THREE.BoxGeometry(length, 0.030, 0.072),
      materials.brushedAluminum
    );
    sideLowerLip.position.set(centerX, fasciaCenterY - fasciaHeight / 2 + 0.015, side * (halfW - 0.02));
    flatbedGroup.add(sideLowerLip);

    // Underside tie-down rope hooks / stake pocket brackets spaced along the side rail
    for (let px = minX + 0.50; px <= maxX - 0.45; px += 0.72) {
      const pocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.045, 0.035),
        materials.wheelHubDark
      );
      pocket.position.set(px, deckTopY - fasciaHeight - 0.004, side * (halfW - 0.055));
      flatbedGroup.add(pocket);
    }

    // Alternating Red & White Conspicuity Reflective Strip along outer side rail
    const sideReflective = new THREE.Mesh(
      new THREE.BoxGeometry(length - 0.42, 0.068, 0.022),
      materials.reflectiveStrip
    );
    sideReflective.position.set(centerX - 0.14, deckTopY - 0.028, side * (halfW + 0.010));
    flatbedGroup.add(sideReflective);

    // Top-facing Red & White Reflective Strip along side deck lip (prominent in Top View!)
    const topSideReflective = new THREE.Mesh(
      new THREE.BoxGeometry(length - 0.68, 0.016, 0.075),
      materials.reflectiveStrip
    );
    topSideReflective.position.set(centerX - 0.14, deckTopY + 0.012, side * (halfW - 0.036));
    flatbedGroup.add(topSideReflective);

    // Bright Golden-Yellow Corner & Front Edge Accents (exact match to Top & Side Views!)
    const frontYellowTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.022, 0.085),
      materials.yellowAccent
    );
    frontYellowTop.position.set(maxX - 0.23, deckTopY + 0.014, side * (halfW - 0.038));
    flatbedGroup.add(frontYellowTop);

    const frontYellowSide = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.072, 0.024),
      materials.yellowAccent
    );
    frontYellowSide.position.set(maxX - 0.22, deckTopY - 0.028, side * (halfW + 0.010));
    flatbedGroup.add(frontYellowSide);

    const rearYellowTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.022, 0.085),
      materials.yellowAccent
    );
    rearYellowTop.position.set(minX + 0.14, deckTopY + 0.014, side * (halfW - 0.038));
    flatbedGroup.add(rearYellowTop);

    // 4 Detailed Amber Side Marker Lamps with mounting stalks suspended underneath side fascia
    for (const mx of [-4.12, -3.52, -0.96, 0.44]) {
      const markerHousing = new THREE.Mesh(
        new THREE.BoxGeometry(0.115, 0.058, 0.044),
        materials.matteBlackTrim
      );
      markerHousing.position.set(mx, deckTopY - fasciaHeight - 0.022, side * (halfW - 0.03));
      flatbedGroup.add(markerHousing);

      const markerLens = new THREE.Mesh(
        new THREE.BoxGeometry(0.086, 0.036, 0.022),
        materials.amberLight
      );
      markerLens.position.set(mx, deckTopY - fasciaHeight - 0.022, side * (halfW - 0.005));
      flatbedGroup.add(markerLens);
    }

    // Rubber rear corner dock bumpers protecting flatbed rear corners
    const cornerBumper = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.16, 0.055),
      materials.matteBlackTrim
    );
    cornerBumper.position.set(minX - 0.005, deckTopY - 0.075, side * (halfW + 0.008));
    flatbedGroup.add(cornerBumper);
  }

  // Rear Flatbed Lip: Top Yellow Trim + Rear Red/White Reflective Strip + Lower Yellow Bar
  const rearTopYellow = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.026, width),
    materials.yellowAccent
  );
  rearTopYellow.position.set(minX + 0.04, deckTopY + 0.015, 0);
  flatbedGroup.add(rearTopYellow);

  const rearFasciaBacking = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.195, width + 0.02),
    materials.matteBlackTrim
  );
  rearFasciaBacking.position.set(minX + 0.02, deckTopY - 0.08, 0);
  flatbedGroup.add(rearFasciaBacking);

  // Upper Rear Red/White Conspicuity Bar (exact match to Rear View!)
  const rearReflective = new THREE.Mesh(
    new THREE.BoxGeometry(0.026, 0.068, width - 0.08),
    materials.reflectiveStrip
  );
  rearReflective.position.set(minX - 0.016, deckTopY - 0.035, 0);
  flatbedGroup.add(rearReflective);

  // Lower Rear Solid Bright Yellow Trim Bar directly under Red/White strip (Rear View!)
  const rearLowerYellow = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.065, width - 0.02),
    materials.yellowAccent
  );
  rearLowerYellow.position.set(minX - 0.016, deckTopY - 0.112, 0);
  flatbedGroup.add(rearLowerYellow);

  // =========================================================================
  // 3. REAR BUMPER, BOLTED WHITE LAULS PLATE, 3D LED TAIL LIGHTS, MUDFLAPS & CHEVRON BAR
  // =========================================================================
  const rearCrossFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.48, width - 0.16),
    materials.chassisBlack
  );
  rearCrossFrame.position.set(minX + 0.14, 0.96, 0);
  flatbedGroup.add(rearCrossFrame);

  // Center White LAULS PRIVATE LIMITED SINCE 1933 Rear Panel + 4 Corner Stainless Bolts + Overhead Lamps
  const rearPlateGeo = new THREE.BoxGeometry(0.038, 0.42, 1.12);
  const rearPlateMats = [
    materials.cabinetWhite,
    materials.rearLaulsPlate, // -X face pointing directly rearward!
    materials.cabinetWhite,
    materials.cabinetWhite,
    materials.cabinetWhite,
    materials.cabinetWhite,
  ];
  const rearLaulsMesh = new THREE.Mesh(rearPlateGeo, rearPlateMats);
  rearLaulsMesh.position.set(minX + 0.04, 1.00, 0);
  flatbedGroup.add(rearLaulsMesh);

  for (const [py, pz] of [
    [1.18, -0.52],
    [1.18, 0.52],
    [0.82, -0.52],
    [0.82, 0.52],
  ] as const) {
    const plateBolt = new THREE.Mesh(boltGeo, materials.brushedAluminum);
    plateBolt.rotation.z = Math.PI / 2;
    plateBolt.position.set(minX + 0.018, py, pz);
    flatbedGroup.add(plateBolt);
  }

  // Twin plate illumination hood lamps tucked beneath rear yellow bar
  for (const lz of [-0.28, 0.28]) {
    const lampHood = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.028, 0.075),
      materials.matteBlackTrim
    );
    lampHood.position.set(minX + 0.01, 1.225, lz);
    flatbedGroup.add(lampHood);
  }

  // Left & Right 3-Chamber LED Tail Light Assemblies with Protective Bezels & Individual LED Diodes
  for (const side of [1, -1] as const) {
    const tlGroup = new THREE.Group();

    // Recessed matte-black protective housing bezel
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.105, 0.18, 0.49),
      materials.matteBlackTrim
    );
    tlGroup.add(housing);

    // Chrome inner reflector tray behind lenses
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.135, 0.43),
      materials.chrome
    );
    tray.position.x = -0.04;
    tlGroup.add(tray);

    // Outer chamber: Amber Turn Signal (at side * 0.165)
    const amberChamber = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.125, 0.12),
      materials.amberLight
    );
    amberChamber.position.set(-0.048, 0, side * 0.165);
    tlGroup.add(amberChamber);

    // Middle chamber: Red Brake/Tail Light (centered)
    const redChamber = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.125, 0.17),
      materials.redTailLight
    );
    redChamber.position.set(-0.048, 0, 0);
    tlGroup.add(redChamber);

    // Inner chamber: White Reverse Lamp (at -side * 0.165)
    const whiteChamber = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.125, 0.12),
      materials.whiteReverseLight
    );
    whiteChamber.position.set(-0.048, 0, -side * 0.165);
    tlGroup.add(whiteChamber);

    // Crisp vertical black chamber dividers framing vivid 3-chamber tail lights
    for (const dz of [-0.095, 0.095]) {
      const divider = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.14, 0.014),
        materials.matteBlackTrim
      );
      divider.position.set(-0.05, 0, dz);
      tlGroup.add(divider);
    }

    tlGroup.position.set(minX + 0.06, 0.96, side * 0.92);
    flatbedGroup.add(tlGroup);

    // Black Rubber Rear Mudflap with Crisp White "SANY" Branding cleanly centered between tail lights & chevron bar
    const flapBacking = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.44, 0.56),
      materials.matteBlackTrim
    );
    flapBacking.position.set(minX + 0.125, 0.56, side * 0.90);
    flatbedGroup.add(flapBacking);

    const flapRetainer = new THREE.Mesh(
      new THREE.BoxGeometry(0.030, 0.024, 0.56),
      materials.brushedAluminum
    );
    flapRetainer.position.set(minX + 0.120, 0.77, side * 0.90);
    flatbedGroup.add(flapRetainer);

    const flapGeo = new THREE.PlaneGeometry(0.56, 0.34);
    flapGeo.rotateY(-Math.PI / 2); // Normal points -X (rearward)
    const flapMesh = new THREE.Mesh(flapGeo, materials.sanyMudflap);
    flapMesh.position.set(minX + 0.110, 0.61, side * 0.90);
    flatbedGroup.add(flapMesh);
  }

  // Heavy-Duty Rear Underride Protection Bar with Red/Yellow Chevrons & 2 White Center Reflectors
  const underrideGeo = new THREE.BoxGeometry(0.095, 0.138, width - 0.12);
  const underrideMats = [
    materials.chassisBlack,
    materials.rearChevron, // -X rear face with exact chevron pattern & 2 white reflectors!
    materials.chassisBlack,
    materials.chassisBlack,
    materials.yellowAccent, // +Z end cap visible as yellow tip in Side View!
    materials.yellowAccent, // -Z end cap
  ];
  const underrideBar = new THREE.Mesh(underrideGeo, underrideMats);
  underrideBar.position.set(minX + 0.08, 0.46, 0);
  underrideBar.castShadow = true;
  flatbedGroup.add(underrideBar);

  // Rear vertical steel hanger struts + diagonal gusset braces + flange bolts
  for (const side of [1, -1] as const) {
    const hanger = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.46, 0.085),
      materials.chassisBlack
    );
    hanger.position.set(minX + 0.16, 0.68, side * 0.48);
    flatbedGroup.add(hanger);

    const diagBrace = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.065, 0.06),
      materials.chassisBlack
    );
    diagBrace.position.set(minX + 0.30, 0.60, side * 0.48);
    diagBrace.rotation.z = 0.68;
    flatbedGroup.add(diagBrace);

    for (const hy of [0.56, 0.72]) {
      const hBolt = new THREE.Mesh(boltGeo, materials.brushedAluminum);
      hBolt.rotation.z = Math.PI / 2;
      hBolt.position.set(minX + 0.10, hy, side * 0.48);
      flatbedGroup.add(hBolt);
    }
  }

  tagAssembly(flatbedGroup, 'flatbed');
  return flatbedGroup;
}
