import * as THREE from 'three';
import { createTruckTextures, type TruckTextureSet } from './textures';
import { createTruckMaterials, type TruckMaterialSet } from './materials';
import { buildWheelsAssembly, buildChassisAssembly } from './buildChassisAndWheels';
import { buildCabAssembly } from './buildCab';
import { buildCabinetAssembly, buildFlatbedAssembly } from './buildFlatbedAndCabinet';
import { buildSteelCoilAssembly, buildRiggingAssembly } from './buildCargoCoil';
import { ASSEMBLIES, type AssemblyId } from './specs';

export interface TruckModelController {
  root: THREE.Group;
  assemblies: Record<AssemblyId, THREE.Group>;
  textures: TruckTextureSet;
  materials: TruckMaterialSet;
  setExplodeFactor: (factor: number) => void;
  setWireframe: (enabled: boolean) => void;
  setAssemblyVisibility: (visibility: Record<AssemblyId, boolean>) => void;
  setHighlightedAssembly: (id: AssemblyId | null) => void;
  setDriveKinematics: (wheelSpinRad: number, steerAngleRad: number) => void;
  dispose: () => void;
}

export function buildTruckModel(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): TruckModelController {
  const textures = createTruckTextures(maxAnisotropy);
  const materials = createTruckMaterials(textures, isSoftwareGl);

  const root = new THREE.Group();
  root.name = 'SanyLaulsTruckModel';

  const wheels = buildWheelsAssembly(materials);
  const chassis = buildChassisAssembly(materials);
  const cab = buildCabAssembly(materials);
  const cabinet = buildCabinetAssembly(materials);
  const flatbed = buildFlatbedAssembly(materials);
  const coil = buildSteelCoilAssembly(materials);
  const rigging = buildRiggingAssembly(materials);

  const assemblies: Record<AssemblyId, THREE.Group> = {
    cab,
    cabinet,
    flatbed,
    coil,
    rigging,
    chassis,
    wheels,
  };

  Object.values(assemblies).forEach((grp) => root.add(grp));

  // Verify grounded tire contact at y = 0
  const box = new THREE.Box3().setFromObject(wheels);
  if (Math.abs(box.min.y) > 0.001) {
    root.position.y = -box.min.y;
  }

  // Optional CAD wireframe overlay built lazily on first toggle
  const wireOverlays: THREE.LineSegments[] = [];
  let wireBuilt = false;
  const wireMat = new THREE.LineBasicMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.28,
  });

  function ensureWireframeOverlays() {
    if (wireBuilt) return;
    wireBuilt = true;
    Object.values(assemblies).forEach((grp) => {
      const meshes: THREE.Mesh[] = [];
      grp.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && !(obj as THREE.InstancedMesh).isInstancedMesh) {
          meshes.push(obj as THREE.Mesh);
        }
      });
      for (const m of meshes) {
        const edgesGeo = new THREE.EdgesGeometry(m.geometry, 24);
        const lines = new THREE.LineSegments(edgesGeo, wireMat);
        lines.visible = false;
        lines.raycast = () => {};
        m.add(lines);
        wireOverlays.push(lines);
      }
    });
  }

  // Selection bounding box helper for CAD component inspection
  const selectionBox = new THREE.Box3Helper(
    new THREE.Box3(),
    new THREE.Color(0x0095cf)
  );
  selectionBox.visible = false;
  root.add(selectionBox);

  function setExplodeFactor(factor: number) {
    const t = THREE.MathUtils.clamp(factor, 0, 1);
    for (const meta of ASSEMBLIES) {
      const grp = assemblies[meta.id];
      grp.position.set(
        meta.explodeOffset[0] * t,
        meta.explodeOffset[1] * t,
        meta.explodeOffset[2] * t
      );
    }
    if (selectionBox.visible && highlightedId) {
      updateHighlightBox(highlightedId);
    }
  }

  function setWireframe(enabled: boolean) {
    if (enabled) ensureWireframeOverlays();
    for (const line of wireOverlays) {
      line.visible = enabled;
    }
  }

  function setAssemblyVisibility(visibility: Record<AssemblyId, boolean>) {
    (Object.keys(assemblies) as AssemblyId[]).forEach((id) => {
      assemblies[id].visible = visibility[id] ?? true;
    });
  }

  let highlightedId: AssemblyId | null = null;
  function updateHighlightBox(id: AssemblyId | null) {
    if (!id || !assemblies[id].visible) {
      selectionBox.visible = false;
      return;
    }
    root.updateMatrixWorld(true);
    const localBox = new THREE.Box3().setFromObject(assemblies[id]);
    // Convert world box into root local space if needed
    localBox.translate(root.position.clone().negate());
    selectionBox.box.copy(localBox);
    selectionBox.visible = true;
  }

  function setHighlightedAssembly(id: AssemblyId | null) {
    highlightedId = id;
    updateHighlightBox(id);
  }

  function dispose() {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
    wireOverlays.forEach((w) => w.geometry.dispose());
    wireMat.dispose();
    selectionBox.dispose();
    materials.dispose();
    textures.dispose();
  }

  const frontSteerPivots =
    (wheels.userData.frontSteerPivots as THREE.Group[] | undefined) ?? [];
  const spinningWheels =
    (wheels.userData.spinningWheels as THREE.Group[] | undefined) ?? [];

  function setDriveKinematics(wheelSpinRad: number, steerAngleRad: number) {
    const clampedSteer = THREE.MathUtils.clamp(steerAngleRad, -0.52, 0.52);
    for (let i = 0; i < frontSteerPivots.length; i++) {
      frontSteerPivots[i].rotation.y = clampedSteer;
    }
    // Forward motion along +X rolls wheels clockwise when viewed from +Z => negative rotation.z
    for (let i = 0; i < spinningWheels.length; i++) {
      spinningWheels[i].rotation.z = -wheelSpinRad;
    }
  }

  return {
    root,
    assemblies,
    textures,
    materials,
    setExplodeFactor,
    setWireframe,
    setAssemblyVisibility,
    setHighlightedAssembly,
    setDriveKinematics,
    dispose,
  };
}
