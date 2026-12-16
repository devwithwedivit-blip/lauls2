import * as THREE from 'three';
import type { TruckMaterialSet } from './materials';
import { TRUCK_SPECS, computeChainSegments, sampleChainPoint } from './specs';

function tagAssembly(root: THREE.Object3D, assemblyId: string) {
  root.userData.assemblyId = assemblyId;
  root.traverse((obj) => {
    obj.userData.assemblyId = assemblyId;
  });
}

/**
 * Creates a ring geometry with planar [0..1] UVs centered at (0.5, 0.5)
 * so the concentric wound steel sheet texture aligns seamlessly with R_in and R_out.
 */
function createPlanarAnnulusGeometry(
  innerR: number,
  outerR: number,
  segments: number
): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerR, outerR, segments, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, x / (outerR * 2) + 0.5, y / (outerR * 2) + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds the large hollow cold-rolled metallic steel coil with:
 * - Solid 3D outer barrel, deep inner hollow tunnel, and concentric laminated end faces
 * - Multi-step chamfered inner & outer edge bevel rings
 * - 4 black circumferential retaining bands with crimped steel tensioner buckles & folded strap tabs
 */
export function buildSteelCoilAssembly(materials: TruckMaterialSet): THREE.Group {
  const coilGroup = new THREE.Group();
  coilGroup.name = 'SteelCoilCargo';

  const { centerX, centerY, centerZ, length, outerRadius, innerRadius, bandXs, bandWidth } =
    TRUCK_SPECS.coil;
  const halfLen = length / 2;

  const coilBody = new THREE.Group();
  coilBody.position.set(centerX, centerY, centerZ);

  // 1. Outer Cold-Rolled Metallic Barrel (aligned along X, 72 smooth circumferential segments)
  const outerBarrelGeo = new THREE.CylinderGeometry(
    outerRadius,
    outerRadius,
    length,
    72,
    1,
    true
  );
  outerBarrelGeo.rotateZ(Math.PI / 2);
  const outerBarrel = new THREE.Mesh(outerBarrelGeo, materials.coilOuterSteel);
  outerBarrel.castShadow = true;
  outerBarrel.receiveShadow = true;
  coilBody.add(outerBarrel);

  // 2. Inner Hollow Bore Cylinder (deeply shaded interior visible through Rear & Front views!)
  const innerBoreGeo = new THREE.CylinderGeometry(
    innerRadius,
    innerRadius,
    length,
    56,
    1,
    true
  );
  innerBoreGeo.rotateZ(Math.PI / 2);
  const innerBore = new THREE.Mesh(innerBoreGeo, materials.coilInnerSteel);
  coilBody.add(innerBore);

  // 3. Rear (-X) and Front (+X) Concentric Wound End Faces
  const endFaceGeo = createPlanarAnnulusGeometry(innerRadius, outerRadius, 72);

  const rearFace = new THREE.Mesh(endFaceGeo, materials.coilEndSteel);
  rearFace.rotation.y = -Math.PI / 2;
  rearFace.position.x = -halfLen;
  rearFace.castShadow = true;
  rearFace.receiveShadow = true;
  coilBody.add(rearFace);

  const frontFace = new THREE.Mesh(endFaceGeo, materials.coilEndSteel);
  frontFace.rotation.y = Math.PI / 2;
  frontFace.position.x = halfLen;
  frontFace.castShadow = true;
  frontFace.receiveShadow = true;
  coilBody.add(frontFace);

  // Crisp metallic chamfer rings along outer, mid-step, and inner lips for photoreal specular highlights
  const outerLipGeo = new THREE.TorusGeometry(outerRadius - 0.004, 0.009, 12, 72);
  outerLipGeo.rotateY(Math.PI / 2);
  const outerStepGeo = new THREE.TorusGeometry(outerRadius - 0.022, 0.005, 8, 72);
  outerStepGeo.rotateY(Math.PI / 2);
  const innerLipGeo = new THREE.TorusGeometry(innerRadius + 0.005, 0.009, 12, 56);
  innerLipGeo.rotateY(Math.PI / 2);

  for (const endX of [-halfLen, halfLen]) {
    const oLip = new THREE.Mesh(outerLipGeo, materials.brushedAluminum);
    oLip.position.x = endX;
    coilBody.add(oLip);

    const oStep = new THREE.Mesh(outerStepGeo, materials.wheelRim);
    oStep.position.x = endX + (endX > 0 ? 0.003 : -0.003);
    coilBody.add(oStep);

    const iLip = new THREE.Mesh(innerLipGeo, materials.wheelHubDark);
    iLip.position.x = endX;
    coilBody.add(iLip);
  }

  coilGroup.add(coilBody);

  // 4. Four Black Circumferential Retaining Bands + 3D Crimped Steel Tensioner Buckles (Top & Side!)
  const bandRadius = outerRadius + 0.010;
  const bandGeo = new THREE.CylinderGeometry(bandRadius, bandRadius, bandWidth, 72, 1, true);
  bandGeo.rotateZ(Math.PI / 2);

  const buckleBodyGeo = new THREE.BoxGeometry(bandWidth + 0.024, 0.022, 0.095);
  const crimpNotchGeo = new THREE.BoxGeometry(bandWidth + 0.030, 0.010, 0.018);

  for (const bx of bandXs) {
    const band = new THREE.Mesh(bandGeo, materials.coilStrapBlack);
    band.position.set(bx, centerY, centerZ);
    band.castShadow = true;
    coilGroup.add(band);

    // Metallic crimped tensioner seal buckle seated at 12 o'clock crown (visible in Top View!)
    const buckle = new THREE.Mesh(buckleBodyGeo, materials.brushedAluminum);
    buckle.position.set(bx, centerY + bandRadius + 0.008, centerZ);
    coilGroup.add(buckle);

    for (const cz of [-0.026, 0.026]) {
      const crimp = new THREE.Mesh(crimpNotchGeo, materials.wheelHubDark);
      crimp.position.set(bx, centerY + bandRadius + 0.016, centerZ + cz);
      coilGroup.add(crimp);
    }

    // Folded overlapping black strapping tail tucked past the seal
    const strapTail = new THREE.Mesh(
      new THREE.BoxGeometry(bandWidth - 0.004, 0.008, 0.14),
      materials.coilStrapBlack
    );
    strapTail.position.set(bx, centerY + bandRadius + 0.005, centerZ + 0.09);
    strapTail.rotation.x = 0.08;
    coilGroup.add(strapTail);

    // Side crimps at 3 & 9 o'clock (subtle detail visible in Side View)
    for (const side of [1, -1] as const) {
      const sideClip = new THREE.Mesh(
        new THREE.BoxGeometry(bandWidth + 0.016, 0.064, 0.020),
        materials.brushedAluminum
      );
      sideClip.position.set(bx, centerY, side * (bandRadius + 0.005));
      coilGroup.add(sideClip);
    }
  }

  tagAssembly(coilGroup, 'coil');
  return coilGroup;
}

/**
 * Builds the heavy-duty bolted V-cradle brackets with timber/rubber coil-contact pads,
 * forged D-ring shackles with pivot pins, 3D interlocking brass-alloy securing chains,
 * forged ratchet load binders (turnbuckles), and coil bore grab hooks.
 */
export function buildRiggingAssembly(materials: TruckMaterialSet): THREE.Group {
  const riggingGroup = new THREE.Group();
  riggingGroup.name = 'CradlesAndChains';

  const { flatbed, coil, rigging } = TRUCK_SPECS;
  const deckY = flatbed.deckTopY;
  const anchorBoltGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.024, 6);

  // =========================================================================
  // 1. BOLTED V-CRADLE BRACKETS WITH HARDWOOD/RUBBER CONTACT LINERS
  // =========================================================================
  for (const cx of coil.cradleXs) {
    // Transverse heavy steel sleeper beam resting flush under coil
    const crossTimber = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.055, 2.18),
      materials.cradleBronzeSteel
    );
    crossTimber.position.set(cx, deckY + 0.028, 0);
    crossTimber.castShadow = true;
    crossTimber.receiveShadow = true;
    riggingGroup.add(crossTimber);

    for (const side of [1, -1] as const) {
      // Bolted base mounting plate extending outward to z = ±1.04 (visible in Top View!)
      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(0.195, 0.042, 0.35),
        materials.cradleBronzeSteel
      );
      foot.position.set(cx, deckY + 0.021, side * 0.90);
      foot.castShadow = true;
      riggingGroup.add(foot);

      // 4 hex deck anchor bolts per cradle foot
      for (const [bx, bz] of [
        [-0.065, 0.80],
        [0.065, 0.80],
        [-0.065, 1.00],
        [0.065, 1.00],
      ] as const) {
        const bolt = new THREE.Mesh(anchorBoltGeo, materials.brushedAluminum);
        bolt.position.set(cx + bx, deckY + 0.048, side * bz);
        riggingGroup.add(bolt);
      }

      // Angled V-chock structural steel support arm hugging coil curvature
      const chockArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.145, 0.50, 0.115),
        materials.cradleBronzeSteel
      );
      chockArm.position.set(cx, deckY + 0.23, side * 0.72);
      chockArm.rotation.x = side * 0.34;
      chockArm.castShadow = true;
      riggingGroup.add(chockArm);

      // Bevel-cut dark hardwood/rubber protective coil-contact liner strip on inner face of V-chock!
      const contactPad = new THREE.Mesh(
        new THREE.BoxGeometry(0.155, 0.44, 0.032),
        materials.cradleTimberPad
      );
      contactPad.position.set(cx, deckY + 0.245, side * 0.655);
      contactPad.rotation.x = side * 0.34;
      riggingGroup.add(contactPad);

      // Outer triangular steel gusset web bracing the chock arm + welded rib
      const gusset = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.31, 0.25),
        materials.wheelHubDark
      );
      gusset.position.set(cx, deckY + 0.16, side * 0.84);
      gusset.rotation.x = side * -0.45;
      riggingGroup.add(gusset);
    }
  }

  // =========================================================================
  // 2. FORGED D-RING DECK SHACKLES WITH CLEVIS BRACKETS & BOLTS (Top, Side, Rear!)
  // =========================================================================
  const dRingPositions: [number, number][] = [
    [rigging.rearDRingX, rigging.dRingHalfZ],
    [rigging.rearDRingX, -rigging.dRingHalfZ],
    [rigging.frontDRingX, rigging.dRingHalfZ],
    [rigging.frontDRingX, -rigging.dRingHalfZ],
    // Additional rear-most tie-down D-rings visible near rear corners in Top View
    [-4.42, 0.99],
    [-4.42, -0.99],
  ];

  const basePlateGeo = new THREE.BoxGeometry(0.145, 0.024, 0.145);
  const clevisBracketGeo = new THREE.BoxGeometry(0.085, 0.042, 0.045);
  const pinGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.10, 10);
  pinGeo.rotateZ(Math.PI / 2);
  const shackleGeo = new THREE.TorusGeometry(0.058, 0.015, 12, 24);

  for (const [dx, dz] of dRingPositions) {
    const base = new THREE.Mesh(basePlateGeo, materials.brushedAluminum);
    base.position.set(dx, deckY + 0.012, dz);
    riggingGroup.add(base);

    const clevis = new THREE.Mesh(clevisBracketGeo, materials.wheelHubDark);
    clevis.position.set(dx, deckY + 0.032, dz);
    riggingGroup.add(clevis);

    const pin = new THREE.Mesh(pinGeo, materials.brushedAluminum);
    pin.position.set(dx, deckY + 0.038, dz);
    riggingGroup.add(pin);

    const ring = new THREE.Mesh(shackleGeo, materials.brushedAluminum);
    ring.position.set(dx, deckY + 0.048, dz);
    ring.rotation.x = Math.PI / 2;
    riggingGroup.add(ring);

    for (const [bx, bz] of [
      [-0.048, -0.048],
      [0.048, -0.048],
      [-0.048, 0.048],
      [0.048, 0.048],
    ] as const) {
      const dBolt = new THREE.Mesh(anchorBoltGeo, materials.wheelHubDark);
      dBolt.scale.set(0.7, 0.7, 0.7);
      dBolt.position.set(dx + bx, deckY + 0.026, dz + bz);
      riggingGroup.add(dBolt);
    }
  }

  // =========================================================================
  // 3. TRUE 3D INTERLOCKING ALLOY LINK CHAINS + FORGED RATCHET LOAD BINDERS
  // =========================================================================
  const segments = computeChainSegments();
  const linkPitch = 0.062;

  // Elongated oval forged chain link geometry
  const linkGeo = new THREE.TorusGeometry(0.032, 0.0115, 10, 18);
  linkGeo.scale(1.40, 0.78, 1.0);

  const allLinkMatrices: THREE.Matrix4[] = [];
  const upVec = new THREE.Vector3(0, 1, 0);
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const twistQuat = new THREE.Quaternion();
  const xAxis = new THREE.Vector3(1, 0, 0);
  const scaleVec = new THREE.Vector3(1, 1, 1);

  for (const seg of segments) {
    pA.set(...seg.start);
    pB.set(...seg.end);
    const segLen = pA.distanceTo(pB);
    const linkCount = Math.max(8, Math.floor(segLen / linkPitch));

    // Place a forged 3D ratchet load binder (turnbuckle) cleanly at t ~ 0.32 along each chain!
    const binderStartIdx = Math.floor(linkCount * 0.26);
    const binderEndIdx = binderStartIdx + 3;

    for (let i = 0; i < linkCount; i++) {
      // Leave crisp gap for the forged ratchet load binder barrel
      if (i >= binderStartIdx && i <= binderEndIdx) {
        continue;
      }

      const t0 = i / linkCount;
      const t1 = (i + 1) / linkCount;
      const pt0 = sampleChainPoint(seg.start, seg.end, seg.sag, t0);
      const pt1 = sampleChainPoint(seg.start, seg.end, seg.sag, t1);

      pA.set(...pt0);
      pB.set(...pt1);
      mid.addVectors(pA, pB).multiplyScalar(0.5);
      dir.subVectors(pB, pA).normalize();

      quat.setFromUnitVectors(xAxis, dir);
      if (i % 2 === 1) {
        twistQuat.setFromAxisAngle(dir, Math.PI / 2);
        quat.premultiply(twistQuat);
      } else {
        const projUp = upVec.clone().addScaledVector(dir, -upVec.dot(dir));
        if (projUp.lengthSq() > 1e-4) {
          projUp.normalize();
          const curY = new THREE.Vector3(0, 1, 0).applyQuaternion(quat);
          const angle = Math.atan2(
            new THREE.Vector3().crossVectors(curY, projUp).dot(dir),
            curY.dot(projUp)
          );
          twistQuat.setFromAxisAngle(dir, angle);
          quat.premultiply(twistQuat);
        }
      }

      const mat = new THREE.Matrix4().compose(mid, quat, scaleVec);
      allLinkMatrices.push(mat);
    }

    // Build Forged 3D Ratchet Load Binder (Turnbuckle Barrel + Threaded Rods + Ratchet Handle)
    const bPt0 = sampleChainPoint(seg.start, seg.end, seg.sag, binderStartIdx / linkCount);
    const bPt1 = sampleChainPoint(seg.start, seg.end, seg.sag, (binderEndIdx + 1) / linkCount);
    pA.set(...bPt0);
    pB.set(...bPt1);
    mid.addVectors(pA, pB).multiplyScalar(0.5);
    dir.subVectors(pB, pA).normalize();
    quat.setFromUnitVectors(xAxis, dir);

    const binderGroup = new THREE.Group();
    const barrelLen = pA.distanceTo(pB);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, barrelLen * 0.62, 12),
      materials.wheelHubDark
    );
    barrel.rotation.z = Math.PI / 2;
    binderGroup.add(barrel);

    const screwRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, barrelLen * 1.05, 10),
      materials.chainBrassAlloy
    );
    screwRod.rotation.z = Math.PI / 2;
    binderGroup.add(screwRod);

    // Center ratchet gear collar & forged handle arm
    const gearCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.032, 12),
      materials.chainBrassAlloy
    );
    gearCollar.rotation.z = Math.PI / 2;
    binderGroup.add(gearCollar);

    const handleArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.010, 0.012, 0.19, 8),
      materials.wheelHubDark
    );
    handleArm.position.set(0.02, 0.095, 0);
    handleArm.rotation.z = -0.25;
    binderGroup.add(handleArm);

    binderGroup.position.copy(mid);
    binderGroup.quaternion.copy(quat);
    riggingGroup.add(binderGroup);

    // Forged Clevis Grab Hook gripping the coil hollow bore rim
    const hookGroup = new THREE.Group();
    const hookLoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.054, 0.017, 12, 20, Math.PI * 1.65),
      materials.chainBrassAlloy
    );
    hookGroup.add(hookLoop);

    const clevisCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.05, 10),
      materials.wheelHubDark
    );
    clevisCollar.position.set(-0.042, 0.02, 0);
    hookGroup.add(clevisCollar);

    hookGroup.position.set(...seg.end);
    hookGroup.rotation.y = Math.PI / 4;
    riggingGroup.add(hookGroup);
  }

  const chainsInstanced = new THREE.InstancedMesh(
    linkGeo,
    materials.chainBrassAlloy,
    allLinkMatrices.length
  );
  allLinkMatrices.forEach((mat, idx) => {
    chainsInstanced.setMatrixAt(idx, mat);
  });
  chainsInstanced.instanceMatrix.needsUpdate = true;
  chainsInstanced.computeBoundingSphere();
  chainsInstanced.castShadow = true;
  chainsInstanced.receiveShadow = true;
  riggingGroup.add(chainsInstanced);

  tagAssembly(riggingGroup, 'rigging');
  return riggingGroup;
}
