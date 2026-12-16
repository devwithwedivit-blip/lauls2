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
 * Builds a photorealistic commercial heavy-duty truck tire + multi-step sculpted 10-lug rim + hub.
 * Axle lies along local Z; outer face points toward +Z when side === 1, -Z when side === -1.
 */
function buildSingleWheel(
  materials: TruckMaterialSet,
  width: number,
  side: 1 | -1,
  isFront: boolean,
  isInnerDual: boolean
): THREE.Group {
  const { tireRadius, rimRadius, lugCount, lugCircleRadius } = TRUCK_SPECS.wheel;
  const group = new THREE.Group();

  // 1. Rounded commercial tire tread + sculpted sidewall profile + 3D shoulder tread lugs
  const halfW = width / 2;
  const shoulderR = tireRadius - 0.036;
  const treadCyl = new THREE.CylinderGeometry(tireRadius, tireRadius, width * 0.84, 44, 1, true);
  treadCyl.rotateX(Math.PI / 2);
  const treadMesh = new THREE.Mesh(treadCyl, materials.tireRubber);
  treadMesh.castShadow = true;
  treadMesh.receiveShadow = true;
  group.add(treadMesh);

  // 3D sculpted shoulder tread blocks around circumference (InstancedMesh for crisp silhouette & FPS!)
  const lugBlocksPerSide = 32;
  const treadBlockGeo = new THREE.BoxGeometry(0.034, 0.015, width * 0.14);
  const treadBlocks = new THREE.InstancedMesh(
    treadBlockGeo,
    materials.tireRubber,
    lugBlocksPerSide * 2
  );
  const dummy = new THREE.Object3D();
  let bIdx = 0;
  for (const edgeSide of [-1, 1] as const) {
    for (let i = 0; i < lugBlocksPerSide; i++) {
      const ang = (i / lugBlocksPerSide) * Math.PI * 2 + (edgeSide === 1 ? 0 : Math.PI / lugBlocksPerSide);
      const r = tireRadius - 0.002;
      dummy.position.set(Math.cos(ang) * r, Math.sin(ang) * r, edgeSide * (halfW * 0.72));
      dummy.rotation.set(0, 0, ang - Math.PI / 2);
      dummy.updateMatrix();
      treadBlocks.setMatrixAt(bIdx++, dummy.matrix);
    }
  }
  treadBlocks.instanceMatrix.needsUpdate = true;
  treadBlocks.computeBoundingSphere();
  group.add(treadBlocks);

  // Sidewall shoulders (Lathe profile with realistic rim-protector bead ridge and commercial bulge)
  const sidePts = [
    new THREE.Vector2(rimRadius - 0.012, -halfW * 0.86),
    new THREE.Vector2(rimRadius + 0.025, -halfW * 0.96),
    new THREE.Vector2(rimRadius + 0.095, -halfW),
    new THREE.Vector2(shoulderR - 0.01, -halfW * 0.965),
    new THREE.Vector2(tireRadius, -halfW * 0.84),
  ];
  const leftSideGeo = new THREE.LatheGeometry(sidePts, 44);
  leftSideGeo.rotateX(Math.PI / 2);
  const leftSide = new THREE.Mesh(leftSideGeo, materials.tireSidewall);
  leftSide.castShadow = true;
  leftSide.receiveShadow = true;
  group.add(leftSide);

  const rightSidePts = sidePts.map((p) => new THREE.Vector2(p.x, -p.y)).reverse();
  const rightSideGeo = new THREE.LatheGeometry(rightSidePts, 44);
  rightSideGeo.rotateX(Math.PI / 2);
  const rightSide = new THREE.Mesh(rightSideGeo, materials.tireSidewall);
  rightSide.castShadow = true;
  rightSide.receiveShadow = true;
  group.add(rightSide);

  // 2. Machined metallic rim barrel & sculpted multi-step outer lip
  const rimBarrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.80, 36);
  rimBarrelGeo.rotateX(Math.PI / 2);
  const rimBarrel = new THREE.Mesh(rimBarrelGeo, materials.wheelRim);
  group.add(rimBarrel);

  // Outer rolled rim flange lip
  const lipGeo = new THREE.TorusGeometry(rimRadius - 0.012, 0.019, 14, 36);
  const outerLip = new THREE.Mesh(lipGeo, materials.wheelRim);
  outerLip.position.z = side * (halfW * 0.76);
  group.add(outerLip);

  if (!isInnerDual) {
    // Deep realistic 3D rim cavity (front wheels shallow convex machined steel, rear duals deep-dished gunmetal)
    const dishFaceZ = isFront ? side * (halfW * 0.56) : side * (halfW * 0.14);

    // Outer recessed barrel interior wall visible inside deep rear duals
    if (!isFront) {
      const deepWellGeo = new THREE.CylinderGeometry(
        rimRadius - 0.026,
        rimRadius - 0.052,
        halfW * 0.64,
        36,
        1,
        true
      );
      deepWellGeo.rotateX(Math.PI / 2);
      const deepWell = new THREE.Mesh(deepWellGeo, materials.fuelTankMetal);
      deepWell.material.side = THREE.DoubleSide;
      deepWell.position.z = side * (halfW * 0.44);
      group.add(deepWell);

      const innerBead = new THREE.Mesh(
        new THREE.TorusGeometry(rimRadius - 0.036, 0.020, 12, 36),
        materials.wheelRim
      );
      innerBead.position.z = side * (halfW * 0.72);
      group.add(innerBead);
    }

    // Main wheel center spider disc
    const rimDiscGeo = new THREE.CylinderGeometry(
      rimRadius - 0.024,
      rimRadius - 0.038,
      0.038,
      36
    );
    rimDiscGeo.rotateX(Math.PI / 2);
    const rimDisc = new THREE.Mesh(
      rimDiscGeo,
      isFront ? materials.wheelRim : materials.fuelTankMetal
    );
    rimDisc.position.z = dishFaceZ;
    group.add(rimDisc);

    // 10 recessed cooling hand-holes proud of the disc outer surface
    const holeGeo = new THREE.CylinderGeometry(0.027, 0.027, 0.022, 14);
    holeGeo.rotateX(Math.PI / 2);
    const holeRimGeo = new THREE.TorusGeometry(0.028, 0.0045, 8, 14);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const hx = Math.cos(a) * (rimRadius - 0.078);
      const hy = Math.sin(a) * (rimRadius - 0.078);

      const hole = new THREE.Mesh(holeGeo, materials.chassisBlack);
      hole.position.set(hx, hy, dishFaceZ + side * 0.015);
      group.add(hole);

      const holeCollar = new THREE.Mesh(holeRimGeo, materials.wheelRim);
      holeCollar.position.set(hx, hy, dishFaceZ + side * 0.026);
      group.add(holeCollar);
    }

    // Central axle hub & planetary reduction cover with 8 radial mini hex bolts
    const hubRadius = isFront ? 0.112 : 0.124;
    const hubLen = isFront ? 0.11 : 0.15;
    const hubGeo = new THREE.CylinderGeometry(hubRadius * 0.86, hubRadius, hubLen, 28);
    hubGeo.rotateX(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, materials.wheelHubDark);
    hub.position.z = dishFaceZ + side * (hubLen * 0.50);
    group.add(hub);

    // Metallic hub cap accent ring + 8 radial mini flange bolts
    const capRingGeo = new THREE.CylinderGeometry(hubRadius * 0.64, hubRadius * 0.70, 0.030, 24);
    capRingGeo.rotateX(Math.PI / 2);
    const capRing = new THREE.Mesh(
      capRingGeo,
      isFront ? materials.wheelRim : materials.chassisBlack
    );
    capRing.position.z = dishFaceZ + side * (hubLen * 0.96);
    group.add(capRing);

    const miniBoltGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.022, 6);
    miniBoltGeo.rotateX(Math.PI / 2);
    for (let b = 0; b < 8; b++) {
      const ba = (b / 8) * Math.PI * 2;
      const mBolt = new THREE.Mesh(miniBoltGeo, materials.brushedAluminum);
      mBolt.position.set(
        Math.cos(ba) * (hubRadius * 0.78),
        Math.sin(ba) * (hubRadius * 0.78),
        dishFaceZ + side * (hubLen * 0.94)
      );
      group.add(mBolt);
    }

    // 10 Individual Hexagonal Lug Nuts with Washer Flanges & Stud Tips
    const washerGeo = new THREE.CylinderGeometry(0.021, 0.021, 0.012, 12);
    washerGeo.rotateX(Math.PI / 2);
    const lugGeo = new THREE.CylinderGeometry(0.015, 0.016, 0.036, 6);
    lugGeo.rotateX(Math.PI / 2);
    const studTipGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.048, 8);
    studTipGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2 + Math.PI / 10;
      const lx = Math.cos(a) * lugCircleRadius;
      const ly = Math.sin(a) * lugCircleRadius;

      const washer = new THREE.Mesh(washerGeo, materials.wheelHubDark);
      washer.position.set(lx, ly, dishFaceZ + side * 0.022);
      group.add(washer);

      const lug = new THREE.Mesh(lugGeo, materials.brushedAluminum);
      lug.position.set(lx, ly, dishFaceZ + side * 0.038);
      group.add(lug);

      const stud = new THREE.Mesh(studTipGeo, materials.wheelHubDark);
      stud.position.set(lx, ly, dishFaceZ + side * 0.042);
      group.add(stud);
    }

    // Brass tire inflation valve stem
    const valve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.045, 8),
      materials.chainBrassAlloy
    );
    valve.rotation.x = Math.PI / 2;
    valve.position.set(0, rimRadius - 0.04, side * (halfW * 0.68));
    group.add(valve);
  }

  return group;
}

export function buildWheelsAssembly(materials: TruckMaterialSet): THREE.Group {
  const wheelsGroup = new THREE.Group();
  wheelsGroup.name = 'WheelsAndAxles';

  const { tireRadius, frontTireWidth, rearTireWidth, frontTrackHalf, rearOuterHalf, rearInnerHalf } =
    TRUCK_SPECS.wheel;
  const { frontX, tandemFrontX, tandemRearX } = TRUCK_SPECS.axles;
  const axleY = tireRadius;

  const frontSteerPivots: THREE.Group[] = [];
  const spinningWheels: THREE.Group[] = [];

  // 1. Front Steer Axle (2 single wheels) + Dropped I-Beam + Knuckles + Tie Rod + Front Springs
  for (const side of [1, -1] as const) {
    const steerPivot = new THREE.Group();
    steerPivot.name = side === 1 ? 'FrontSteerPivot_Right' : 'FrontSteerPivot_Left';
    steerPivot.userData.laulsFrontSteerPivot = true;
    steerPivot.position.set(frontX, axleY, side * frontTrackHalf);

    const w = buildSingleWheel(materials, frontTireWidth, side, true, false);
    w.name = side === 1 ? 'FrontWheel_Right' : 'FrontWheel_Left';
    w.userData.laulsSpinningWheel = true;
    steerPivot.add(w);
    wheelsGroup.add(steerPivot);

    frontSteerPivots.push(steerPivot);
    spinningWheels.push(w);

    // Steering knuckle & kingpin housing
    const knuckle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.22, 12),
      materials.wheelHubDark
    );
    knuckle.position.set(frontX, axleY, side * (frontTrackHalf - 0.22));
    wheelsGroup.add(knuckle);

    // Front telescopic shock absorber
    const frontShock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.028, 0.42, 12),
      materials.wheelHubDark
    );
    frontShock.position.set(frontX - 0.14, axleY + 0.18, side * 0.56);
    frontShock.rotation.z = 0.22;
    wheelsGroup.add(frontShock);
  }

  const frontAxleBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.13, frontTrackHalf * 1.92),
    materials.chassisBlack
  );
  frontAxleBeam.position.set(frontX, axleY - 0.03, 0);
  wheelsGroup.add(frontAxleBeam);

  const tieRodGeo = new THREE.CylinderGeometry(0.025, 0.025, frontTrackHalf * 1.75, 12);
  tieRodGeo.rotateX(Math.PI / 2);
  const tieRod = new THREE.Mesh(tieRodGeo, materials.chassisBlack);
  tieRod.position.set(frontX - 0.16, axleY - 0.08, 0);
  wheelsGroup.add(tieRod);

  // 2. Rear Tandem Drive Axles (2 axles × 4 dual wheels = 8 rear tires)
  const tandemXs = [tandemFrontX, tandemRearX];
  const diffBoltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.024, 6);
  diffBoltGeo.rotateZ(Math.PI / 2);

  for (const ax of tandemXs) {
    for (const side of [1, -1] as const) {
      // Outer dual wheel
      const outerW = buildSingleWheel(materials, rearTireWidth, side, false, false);
      outerW.userData.laulsSpinningWheel = true;
      outerW.position.set(ax, axleY, side * rearOuterHalf);
      wheelsGroup.add(outerW);
      spinningWheels.push(outerW);

      // Inner dual wheel
      const innerW = buildSingleWheel(materials, rearTireWidth, side, false, true);
      innerW.userData.laulsSpinningWheel = true;
      innerW.position.set(ax, axleY, side * rearInnerHalf);
      wheelsGroup.add(innerW);
      spinningWheels.push(innerW);

      // Finned heavy brake drum inside inner wheel
      const drumGeo = new THREE.CylinderGeometry(0.245, 0.245, 0.18, 24);
      drumGeo.rotateX(Math.PI / 2);
      const drum = new THREE.Mesh(drumGeo, materials.wheelHubDark);
      drum.position.set(ax, axleY, side * (rearInnerHalf - 0.14));
      wheelsGroup.add(drum);

      // Air brake booster chamber canister mounted inboard on axle housing
      const brakeCanGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.14, 16);
      brakeCanGeo.rotateZ(Math.PI / 2);
      const brakeCan = new THREE.Mesh(brakeCanGeo, materials.matteBlackTrim);
      brakeCan.position.set(ax + 0.16, axleY - 0.04, side * 0.44);
      wheelsGroup.add(brakeCan);
    }

    // Heavy drive axle housing tube
    const housingGeo = new THREE.BoxGeometry(0.18, 0.18, rearInnerHalf * 2.02);
    const housing = new THREE.Mesh(housingGeo, materials.chassisBlack);
    housing.position.set(ax, axleY, 0);
    wheelsGroup.add(housing);

    // Cast-iron central differential pumpkin (prominent in Rear View!)
    const diffSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.245, 28, 20),
      materials.chassisBlack
    );
    diffSphere.scale.set(1.15, 1.0, 1.05);
    diffSphere.position.set(ax, axleY, 0);
    wheelsGroup.add(diffSphere);

    // Rear differential cover plate + 8 perimeter flange bolts (sharp mechanical detail in Rear View!)
    const diffCoverGeo = new THREE.CylinderGeometry(0.175, 0.21, 0.06, 24);
    diffCoverGeo.rotateZ(Math.PI / 2);
    const diffCover = new THREE.Mesh(diffCoverGeo, materials.wheelHubDark);
    diffCover.position.set(ax - 0.23, axleY, 0);
    wheelsGroup.add(diffCover);

    for (let b = 0; b < 8; b++) {
      const ang = (b / 8) * Math.PI * 2;
      const dBolt = new THREE.Mesh(diffBoltGeo, materials.brushedAluminum);
      dBolt.position.set(
        ax - 0.255,
        axleY + Math.sin(ang) * 0.155,
        Math.cos(ang) * 0.155
      );
      wheelsGroup.add(dBolt);
    }
  }

  // 3. Multi-Leaf Stacked Tandem Bogie Springs, U-Bolts, Trunnion & Torque Rods (left & right)
  const tandemMidX = (tandemFrontX + tandemRearX) / 2;
  const tandemSpan = tandemFrontX - tandemRearX;
  for (const side of [1, -1] as const) {
    // 5-leaf inverted elliptical tandem spring stack
    for (let l = 0; l < 5; l++) {
      const leafLen = tandemSpan + 0.14 - l * 0.14;
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(leafLen, 0.022, 0.10),
        materials.chassisBlack
      );
      leaf.position.set(tandemMidX, axleY + 0.10 + l * 0.025, side * 0.48);
      wheelsGroup.add(leaf);
    }

    // Center trunnion saddle bracket + U-bolt clamp plates
    const trunnion = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.18),
      materials.wheelHubDark
    );
    trunnion.position.set(tandemMidX, axleY + 0.14, side * 0.48);
    wheelsGroup.add(trunnion);

    for (const ux of [-0.075, 0.075]) {
      const uBolt = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.19, 0.13),
        materials.brushedAluminum
      );
      uBolt.position.set(tandemMidX + ux, axleY + 0.15, side * 0.48);
      wheelsGroup.add(uBolt);
    }

    // Lower V-torque rods stabilizing tandem axles
    for (const ax of tandemXs) {
      const rodDir = ax > tandemMidX ? 1 : -1;
      const torqueRod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.56, 10),
        materials.wheelHubDark
      );
      torqueRod.rotation.z = Math.PI / 2;
      torqueRod.position.set(tandemMidX + rodDir * 0.36, axleY - 0.05, side * 0.44);
      wheelsGroup.add(torqueRod);
    }
  }

  // 4. Longitudinal Driveshafts + Universal Joint Yokes
  const mainShaftLen = 3.45;
  const mainShaftGeo = new THREE.CylinderGeometry(0.048, 0.048, mainShaftLen, 16);
  mainShaftGeo.rotateZ(Math.PI / 2);
  const mainShaft = new THREE.Mesh(mainShaftGeo, materials.wheelHubDark);
  mainShaft.position.set(tandemFrontX + mainShaftLen / 2 + 0.18, axleY + 0.08, 0);
  wheelsGroup.add(mainShaft);

  const interShaftGeo = new THREE.CylinderGeometry(0.045, 0.045, tandemSpan - 0.35, 16);
  interShaftGeo.rotateZ(Math.PI / 2);
  const interShaft = new THREE.Mesh(interShaftGeo, materials.wheelHubDark);
  interShaft.position.set(tandemMidX, axleY + 0.05, 0);
  wheelsGroup.add(interShaft);

  // Universal joint flange collars
  for (const ux of [tandemFrontX + 0.24, tandemMidX - 0.42, tandemMidX + 0.42]) {
    const yoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.06, 14),
      materials.brushedAluminum
    );
    yoke.rotation.z = Math.PI / 2;
    yoke.position.set(ux, axleY + 0.065, 0);
    wheelsGroup.add(yoke);
  }

  tagAssembly(wheelsGroup, 'wheels');
  wheelsGroup.userData.frontSteerPivots = frontSteerPivots;
  wheelsGroup.userData.spinningWheels = spinningWheels;
  return wheelsGroup;
}

export function buildChassisAssembly(materials: TruckMaterialSet): THREE.Group {
  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'ChassisAndUnderbody';

  const { railHalfZ, railWidth, railHeight, railBottomY, minX, maxX } = TRUCK_SPECS.chassis;
  const railLen = maxX - minX;
  const railCenterX = (minX + maxX) / 2;
  const railCenterY = railBottomY + railHeight / 2;

  const boltGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.018, 6);

  // 1. Twin Longitudinal C-Channel Steel Frame Rails with Top & Bottom Flanges
  for (const side of [1, -1] as const) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(railLen, railHeight, railWidth),
      materials.chassisBlack
    );
    rail.position.set(railCenterX, railCenterY, side * railHalfZ);
    rail.castShadow = true;
    rail.receiveShadow = true;
    chassisGroup.add(rail);

    // Top & bottom channel flanges
    for (const fy of [railBottomY + railHeight, railBottomY]) {
      const flange = new THREE.Mesh(
        new THREE.BoxGeometry(railLen, 0.026, railWidth + 0.045),
        materials.chassisBlack
      );
      flange.position.set(railCenterX, fy, side * (railHalfZ - side * 0.01));
      chassisGroup.add(flange);
    }
  }

  // Structural cross-members spanning frame rails
  const crossXs = [-4.45, -3.55, -2.90, -2.22, -1.55, -0.55, 0.55, 1.55, 2.55, 3.65, 4.35];
  for (const cx of crossXs) {
    const cross = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, railHeight * 0.85, railHalfZ * 2),
      materials.chassisBlack
    );
    cross.position.set(cx, railCenterY, 0);
    chassisGroup.add(cross);
  }

  // Engine / Transmission Sump tucked beneath Cab
  const engineBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.62, 0.72),
    materials.wheelHubDark
  );
  engineBlock.position.set(2.90, 0.82, 0);
  chassisGroup.add(engineBlock);

  // 2. Detailed Cylindrical Metallic Fuel Tank on Right (+Z) Side (Exact Match to Side View!)
  const tankGroup = new THREE.Group();
  const tankLen = 1.24;
  const tankRadius = 0.305;
  const tankX = 0.56;
  const tankY = 0.76;
  const tankZ = 0.90;

  // Main tank cylinder
  const tankBodyGeo = new THREE.CylinderGeometry(tankRadius, tankRadius, tankLen - 0.12, 36);
  tankBodyGeo.rotateZ(Math.PI / 2);
  const tankBody = new THREE.Mesh(tankBodyGeo, materials.fuelTankMetal);
  tankBody.castShadow = true;
  tankBody.receiveShadow = true;
  tankGroup.add(tankBody);

  // Rounded end domes + welded circumferential end-cap seam rings
  const weldRingGeo = new THREE.TorusGeometry(tankRadius + 0.004, 0.007, 8, 36);
  weldRingGeo.rotateY(Math.PI / 2);

  for (const endSide of [-1, 1] as const) {
    const capGeo = new THREE.SphereGeometry(tankRadius, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    capGeo.rotateZ(endSide === 1 ? -Math.PI / 2 : Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, materials.fuelTankMetal);
    cap.scale.set(0.28, 1, 1);
    cap.position.x = endSide * ((tankLen - 0.12) / 2);
    tankGroup.add(cap);

    const weldRing = new THREE.Mesh(weldRingGeo, materials.wheelHubDark);
    weldRing.position.x = endSide * ((tankLen - 0.12) / 2);
    tankGroup.add(weldRing);
  }

  // Two bright stainless mounting straps with rubber anti-chafe liners & T-bolt tensioners
  const rubberPadGeo = new THREE.CylinderGeometry(tankRadius + 0.006, tankRadius + 0.006, 0.075, 36);
  rubberPadGeo.rotateZ(Math.PI / 2);
  const strapGeo = new THREE.CylinderGeometry(tankRadius + 0.014, tankRadius + 0.014, 0.052, 36);
  strapGeo.rotateZ(Math.PI / 2);

  for (const sx of [-0.36, 0.36]) {
    const pad = new THREE.Mesh(rubberPadGeo, materials.matteBlackTrim);
    pad.position.x = sx;
    tankGroup.add(pad);

    const strap = new THREE.Mesh(strapGeo, materials.brushedAluminum);
    strap.position.x = sx;
    tankGroup.add(strap);

    // Lower T-bolt tensioner lug & threaded bolt
    const ear = new THREE.Mesh(
      new THREE.BoxGeometry(0.062, 0.092, 0.092),
      materials.brushedAluminum
    );
    ear.position.set(sx, -tankRadius - 0.03, 0.08);
    tankGroup.add(ear);

    const tensionBolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.10, 6),
      materials.wheelHubDark
    );
    tensionBolt.position.set(sx, -tankRadius - 0.06, 0.08);
    tankGroup.add(tensionBolt);

    // Mounting J-bracket to chassis frame rail
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.45, 0.48),
      materials.chassisBlack
    );
    bracket.position.set(sx, 0.14, -0.24);
    tankGroup.add(bracket);
  }

  // Machined aluminum locking filler neck + cap + fuel-level sender flange
  const fillerNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.062, 0.055, 20),
    materials.brushedAluminum
  );
  fillerNeck.position.set(0.05, tankRadius + 0.022, 0.04);
  tankGroup.add(fillerNeck);

  const fillerCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.066, 0.066, 0.032, 20),
    materials.matteBlackTrim
  );
  fillerCap.position.set(0.05, tankRadius + 0.052, 0.04);
  tankGroup.add(fillerCap);

  const senderFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.018, 16),
    materials.brushedAluminum
  );
  senderFlange.position.set(-0.18, tankRadius + 0.008, -0.02);
  tankGroup.add(senderFlange);

  tankGroup.position.set(tankX, tankY, tankZ);
  chassisGroup.add(tankGroup);

  // 3. Detailed Black Battery / Urea Enclosure behind Front Right Wheel (Side View!)
  const battBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.50, 0.54, 0.46),
    materials.matteBlackTrim
  );
  battBox.position.set(1.56, 0.77, 0.92);
  battBox.castShadow = true;
  battBox.receiveShadow = true;
  chassisGroup.add(battBox);

  // Chamfered top lid rim + recessed inspection door + twin stainless toggle latches
  const battLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.53, 0.045, 0.49),
    materials.wheelHubDark
  );
  battLid.position.set(1.56, 1.04, 0.92);
  chassisGroup.add(battLid);

  const battDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.44, 0.032),
    materials.chassisBlack
  );
  battDoor.position.set(1.56, 0.76, 1.15);
  chassisGroup.add(battDoor);

  for (const lx of [1.40, 1.72]) {
    const latch = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.075, 0.025),
      materials.brushedAluminum
    );
    latch.position.set(lx, 0.94, 1.168);
    chassisGroup.add(latch);
  }

  // 4. Left-Side (-Z) Underbody Exhaust DPF Aftertreatment Box, Exhaust Pipe & Air Tanks
  const dpfCanister = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.52, 0.46),
    materials.fuelTankMetal
  );
  dpfCanister.position.set(1.36, 0.78, -0.88);
  dpfCanister.castShadow = true;
  chassisGroup.add(dpfCanister);

  // Stainless DPF heat-shield band clamps
  for (const dx of [1.14, 1.58]) {
    const dpfStrap = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.54, 0.48),
      materials.brushedAluminum
    );
    dpfStrap.position.set(dx, 0.78, -0.88);
    chassisGroup.add(dpfStrap);
  }

  // Exhaust routing pipe from engine into DPF & tailpipe outlet
  const exhaustCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.40, 0.72, -0.32),
    new THREE.Vector3(1.98, 0.72, -0.78),
    new THREE.Vector3(1.72, 0.76, -0.88),
  ]);
  const exhaustPipe = new THREE.Mesh(
    new THREE.TubeGeometry(exhaustCurve, 16, 0.048, 12, false),
    materials.fuelTankMetal
  );
  chassisGroup.add(exhaustPipe);

  for (const ty of [0.64, 0.90]) {
    const airTankGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.88, 20);
    airTankGeo.rotateZ(Math.PI / 2);
    const airTank = new THREE.Mesh(airTankGeo, materials.chassisBlack);
    airTank.position.set(0.32, ty, -0.84);
    chassisGroup.add(airTank);

    // Silver mounting straps on air reservoirs
    for (const sx of [0.06, 0.58]) {
      const aStrap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.116, 0.116, 0.032, 20),
        materials.brushedAluminum
      );
      aStrap.rotation.z = Math.PI / 2;
      aStrap.position.set(sx, ty, -0.84);
      chassisGroup.add(aStrap);
    }
  }

  // 5. Detailed Brushed-Aluminum Vertical Access Ladder with Yellow Bottom Rung (+Z side)
  const ladderGroup = new THREE.Group();
  const ladderW = 0.44;
  const ladderH = 0.74;
  const stileGeo = new THREE.BoxGeometry(0.034, ladderH, 0.044);

  for (const lx of [-ladderW / 2, ladderW / 2]) {
    const stile = new THREE.Mesh(stileGeo, materials.brushedAluminum);
    stile.position.set(lx, 0, 0);
    stile.castShadow = true;
    ladderGroup.add(stile);

    // Top bolted mounting flange to flatbed sub-rail
    const flange = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.055, 0.05),
      materials.wheelHubDark
    );
    flange.position.set(lx, ladderH / 2 - 0.02, -0.01);
    ladderGroup.add(flange);

    const fBolt = new THREE.Mesh(boltGeo, materials.brushedAluminum);
    fBolt.rotation.x = Math.PI / 2;
    fBolt.position.set(lx, ladderH / 2 - 0.02, 0.022);
    ladderGroup.add(fBolt);
  }

  // Upper two serrated metallic steps
  for (const ry of [0.18, -0.08]) {
    const rung = new THREE.Mesh(
      new THREE.BoxGeometry(ladderW, 0.034, 0.092),
      materials.brushedAluminum
    );
    rung.position.set(0, ry, -0.02);
    ladderGroup.add(rung);

    // Serrated dark traction ribs across top of each rung
    for (let gx = -0.16; gx <= 0.16; gx += 0.08) {
      const treadRib = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.008, 0.075),
        materials.wheelHubDark
      );
      treadRib.position.set(gx, ry + 0.019, -0.02);
      ladderGroup.add(treadRib);
    }
  }

  // Signature beveled golden-yellow bottom step bar (exact match to Side View!)
  const yellowStep = new THREE.Mesh(
    new THREE.BoxGeometry(ladderW + 0.024, 0.052, 0.105),
    materials.yellowAccent
  );
  yellowStep.position.set(0, -ladderH / 2 + 0.026, -0.02);
  ladderGroup.add(yellowStep);

  ladderGroup.position.set(-0.54, 0.88, 1.18);
  chassisGroup.add(ladderGroup);

  // 6. Sculpted Twin-Arch Black Rear Tandem Mudguards with Mounting Stays (Both sides)
  const { tandemFrontX, tandemRearX } = TRUCK_SPECS.axles;
  const archShape = new THREE.Shape();
  const rInner = 0.61;
  const archTopY = 1.19;
  const archBotY = 0.72;
  const t = 0.055;

  archShape.moveTo(tandemRearX - rInner - 0.04, archBotY);
  archShape.lineTo(tandemRearX - 0.44, archTopY + t);
  archShape.lineTo(tandemRearX + 0.44, archTopY + t);
  archShape.lineTo((tandemRearX + tandemFrontX) / 2, archBotY + 0.24);
  archShape.lineTo(tandemFrontX - 0.44, archTopY + t);
  archShape.lineTo(tandemFrontX + 0.44, archTopY + t);
  archShape.lineTo(tandemFrontX + rInner + 0.04, archBotY);

  archShape.lineTo(tandemFrontX + rInner - 0.02, archBotY);
  archShape.lineTo(tandemFrontX + 0.40, archTopY);
  archShape.lineTo(tandemFrontX - 0.40, archTopY);
  archShape.lineTo((tandemRearX + tandemFrontX) / 2, archBotY + 0.17);
  archShape.lineTo(tandemRearX + 0.40, archTopY);
  archShape.lineTo(tandemRearX - 0.40, archTopY);
  archShape.lineTo(tandemRearX - rInner + 0.02, archBotY);
  archShape.closePath();

  const mudguardWidth = 0.68;
  const mudguardGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: mudguardWidth,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 3,
  });

  for (const side of [1, -1] as const) {
    const guard = new THREE.Mesh(mudguardGeo, materials.matteBlackTrim);
    guard.position.z = side === 1 ? 0.56 : -0.56 - mudguardWidth;
    guard.castShadow = true;
    guard.receiveShadow = true;
    chassisGroup.add(guard);

    // Tubular steel mudguard support stays anchored into chassis rail
    for (const sx of [tandemRearX - 0.54, (tandemRearX + tandemFrontX) / 2, tandemFrontX + 0.54]) {
      const stay = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.62, 10),
        materials.chassisBlack
      );
      stay.rotation.x = Math.PI / 2;
      stay.position.set(sx, 0.96, side * 0.78);
      chassisGroup.add(stay);
    }
  }

  // Front mudflaps tucked behind front steer tires with mounting strip
  for (const side of [1, -1] as const) {
    const frontFlap = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.52, 0.36),
      materials.matteBlackTrim
    );
    frontFlap.position.set(2.26, 0.48, side * 1.05);
    chassisGroup.add(frontFlap);

    const flapClamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.04, 0.36),
      materials.brushedAluminum
    );
    flapClamp.position.set(2.26, 0.72, side * 1.05);
    chassisGroup.add(flapClamp);
  }

  // Rear structural bumper support brackets with gussets
  for (const side of [1, -1] as const) {
    const rearStrut = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.68, 0.10),
      materials.chassisBlack
    );
    rearStrut.position.set(-4.35, 0.72, side * 0.44);
    chassisGroup.add(rearStrut);
  }

  tagAssembly(chassisGroup, 'chassis');
  return chassisGroup;
}
