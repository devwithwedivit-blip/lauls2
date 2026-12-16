import * as THREE from 'three';
import { TRUCK_SPECS } from '../truck/specs';

export interface LiftingRigController {
  root: THREE.Group;
  update: (slingSlack: number, coilSwayZRad: number, coilSwayXRad: number) => void;
  dispose: () => void;
}

/**
 * Builds the heavy-duty industrial spreader beam, master lifting ring,
 * and dual braided wire-rope basket slings that hang from the crane's forged hook
 * and cradle the steel coil between its retaining bands.
 */
export function buildLiftingRig(): LiftingRigController {
  const root = new THREE.Group();
  root.name = 'Coil_Lifting_Spreader_Rig';

  const spreaderYellowMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.42,
    metalness: 0.35,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.78,
  });

  const wireRopeMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.38,
    metalness: 0.85,
  });

  const slingWebMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.65,
    metalness: 0.12,
  });

  // 1. Master Forged Lifting Ring (sits directly inside the crane's forged hook throat at y = 0)
  const masterRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.026, 12, 28),
    darkSteelMat
  );
  masterRing.castShadow = true;
  root.add(masterRing);

  // Pivot group below master ring for subtle cargo sway
  const rigBody = new THREE.Group();
  root.add(rigBody);

  // Upper 2-leg wire rope bridle from master ring (0,0,0) to spreader beam (x = ±0.55, y = -0.44)
  const bridleSpanX = 0.55;
  const spreaderY = -0.44;
  for (const sx of [-bridleSpanX, bridleSpanX]) {
    const start = new THREE.Vector3(0, -0.06, 0);
    const end = new THREE.Vector3(sx, spreaderY + 0.07, 0);
    const len = start.distanceTo(end);
    const legGeo = new THREE.CylinderGeometry(0.018, 0.018, len, 10);
    const leg = new THREE.Mesh(legGeo, wireRopeMat);
    leg.position.copy(start).add(end).multiplyScalar(0.5);
    leg.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      end.clone().sub(start).normalize()
    );
    leg.castShadow = true;
    rigBody.add(leg);
  }

  // 2. Heavy-Duty Spreader Beam (aligned along X, matching coil longitudinal axis)
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.12, 0.16),
    spreaderYellowMat
  );
  beam.position.set(0, spreaderY, 0);
  beam.castShadow = true;
  beam.receiveShadow = true;
  rigBody.add(beam);

  // End pad-eyes & shackles on spreader beam
  for (const sx of [-bridleSpanX, bridleSpanX]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.09), darkSteelMat);
    lug.position.set(sx, spreaderY + 0.07, 0);
    rigBody.add(lug);

    const lowerLug = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.09), darkSteelMat);
    lowerLug.position.set(sx, spreaderY - 0.07, 0);
    rigBody.add(lowerLug);
  }

  // 3. Dual Basket Slings cradling the steel coil (at x = ±0.55, clear of retaining bands at ±0.27 & ±0.82)
  const slingGroup = new THREE.Group();
  rigBody.add(slingGroup);

  const coilCenterRelY = -1.65; // Relative to hook saddle
  const r = TRUCK_SPECS.coil.outerRadius + 0.025;

  const verticalLegs: THREE.Mesh[] = [];
  const underCradles: THREE.Mesh[] = [];

  for (const sx of [-bridleSpanX, bridleSpanX]) {
    for (const sz of [-r, r]) {
      // Vertical sling leg from spreader beam down to coil equator
      const topY = spreaderY - 0.07;
      const botY = coilCenterRelY;
      const legLen = Math.abs(topY - botY);
      const legGeo = new THREE.CylinderGeometry(0.017, 0.017, legLen, 10);
      const leg = new THREE.Mesh(legGeo, wireRopeMat);
      leg.position.set(sx, (topY + botY) * 0.5, sz);
      leg.castShadow = true;
      slingGroup.add(leg);
      verticalLegs.push(leg);

      // Spreader-to-equator angled transition at top
      const angleStart = new THREE.Vector3(sx, topY, 0);
      const angleEnd = new THREE.Vector3(sx, topY - 0.25, sz);
      const aLen = angleStart.distanceTo(angleEnd);
      const aLeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, aLen, 10),
        wireRopeMat
      );
      aLeg.position.copy(angleStart).add(angleEnd).multiplyScalar(0.5);
      aLeg.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        angleEnd.clone().sub(angleStart).normalize()
      );
      // Adjust vertical leg to start below angled section
      leg.scale.y = (Math.abs(topY - 0.25 - botY)) / legLen;
      leg.position.y = (topY - 0.25 + botY) * 0.5;
      slingGroup.add(aLeg);
      verticalLegs.push(aLeg);
    }

    // Bottom half-wrap basket sling hugging the lower half of the coil barrel
    const cradleGeo = new THREE.TorusGeometry(r, 0.022, 10, 32, Math.PI);
    cradleGeo.rotateY(Math.PI / 2);
    cradleGeo.rotateX(Math.PI); // Lower semicircle
    const cradle = new THREE.Mesh(cradleGeo, slingWebMat);
    cradle.position.set(sx, coilCenterRelY, 0);
    cradle.castShadow = true;
    slingGroup.add(cradle);
    underCradles.push(cradle);
  }

  function update(slingSlack: number, coilSwayZRad: number, coilSwayXRad: number) {
    rigBody.rotation.z = coilSwayZRad;
    rigBody.rotation.x = coilSwayXRad;
    // When released in Step 5, retract the lower basket slings cleanly into the spreader
    // so they don't clip through the seated coil as the hook lifts away
    const retract = THREE.MathUtils.clamp(slingSlack, 0, 1);
    slingGroup.scale.y = Math.max(0.18, 1 - retract * 0.82);
    slingGroup.position.y = spreaderY * retract * 0.82;
    for (const c of underCradles) {
      c.visible = retract < 0.45;
    }
  }

  function dispose() {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    spreaderYellowMat.dispose();
    darkSteelMat.dispose();
    wireRopeMat.dispose();
    slingWebMat.dispose();
  }

  return { root, update, dispose };
}
