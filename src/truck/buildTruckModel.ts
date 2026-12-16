import * as THREE from 'three';
import { createTruckTextures, type TruckTextureSet } from './textures';
import { createTruckMaterials, type TruckMaterialSet } from './materials';
import { buildWheelsAssembly, buildChassisAssembly } from './buildChassisAndWheels';
import { buildCabAssembly } from './buildCab';
import { buildCabinetAssembly, buildFlatbedAssembly } from './buildFlatbedAndCabinet';
import { buildSteelCoilAssembly, buildRiggingAssembly } from './buildCargoCoil';
import { ASSEMBLIES, type AssemblyId } from './specs';
import { yieldToBrowser } from '../utils/yieldToBrowser';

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

export interface TruckAnimationClone {
  root: THREE.Group;
  assemblies: Record<AssemblyId, THREE.Group>;
  setDriveKinematics: (wheelSpinRad: number, steerAngleRad: number) => void;
  dispose: () => void;
}

/** Clone a truck's scene graph while sharing its geometry and materials. */
export function cloneTruckForAnimation(source: TruckModelController): TruckAnimationClone {
  const root = source.root.clone(true);
  const selectionHelpers: THREE.Object3D[] = [];
  const assemblies = {} as Record<AssemblyId, THREE.Group>;
  const frontSteerPivots: THREE.Group[] = [];
  const spinningWheels: THREE.Group[] = [];
  const instanceMaterials = new Map<THREE.Material, THREE.Material>();
  const getInstanceMaterial = (sourceMaterial: THREE.Material) => {
    const existingMaterial = instanceMaterials.get(sourceMaterial);
    if (existingMaterial) return existingMaterial;
    const instanceMaterial = sourceMaterial.clone();
    instanceMaterials.set(sourceMaterial, instanceMaterial);
    return instanceMaterial;
  };

  root.traverse((obj) => {
    if (obj.type === 'Box3Helper') {
      selectionHelpers.push(obj);
      return;
    }

    const group = obj as THREE.Group;
    const assemblyId = group.userData.laulsTruckAssembly as AssemblyId | undefined;
    if (assemblyId) assemblies[assemblyId] = group;
    if (group.userData.laulsFrontSteerPivot) frontSteerPivots.push(group);
    if (group.userData.laulsSpinningWheel) spinningWheels.push(group);

    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(getInstanceMaterial);
      } else {
        mesh.material = getInstanceMaterial(mesh.material);
      }
    }
  });
  selectionHelpers.forEach((helper) => helper.removeFromParent());

  function setDriveKinematics(wheelSpinRad: number, steerAngleRad: number) {
    const clampedSteer = THREE.MathUtils.clamp(steerAngleRad, -0.52, 0.52);
    for (const pivot of frontSteerPivots) pivot.rotation.y = clampedSteer;
    for (const wheel of spinningWheels) wheel.rotation.z = -wheelSpinRad;
  }

  return {
    root,
    assemblies,
    setDriveKinematics,
    dispose: () => {
      root.removeFromParent();
      root.clear();
      instanceMaterials.forEach((material) => material.dispose());
    },
  };
}

export async function buildTruckModel(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  onProgress?: (progress: number) => void
): Promise<TruckModelController> {
  const textures = await createTruckTextures(maxAnisotropy, (progress) =>
    onProgress?.(progress * 0.68)
  );
  const materials = createTruckMaterials(textures, isSoftwareGl);
  onProgress?.(0.7);
  await yieldToBrowser();

  const root = new THREE.Group();
  root.name = 'SanyLaulsTruckModel';

  const wheels = buildWheelsAssembly(materials);
  onProgress?.(0.74);
  await yieldToBrowser();
  const chassis = buildChassisAssembly(materials);
  onProgress?.(0.79);
  await yieldToBrowser();
  const cab = buildCabAssembly(materials);
  onProgress?.(0.84);
  await yieldToBrowser();
  const cabinet = buildCabinetAssembly(materials);
  onProgress?.(0.89);
  await yieldToBrowser();
  const flatbed = buildFlatbedAssembly(materials);
  onProgress?.(0.93);
  await yieldToBrowser();
  const coil = buildSteelCoilAssembly(materials);
  onProgress?.(0.97);
  await yieldToBrowser();
  const rigging = buildRiggingAssembly(materials);
  onProgress?.(1);

  const assemblies: Record<AssemblyId, THREE.Group> = {
    cab,
    cabinet,
    flatbed,
    coil,
    rigging,
    chassis,
    wheels,
  };

  for (const [id, group] of Object.entries(assemblies) as [AssemblyId, THREE.Group][]) {
    group.userData.laulsTruckAssembly = id;
    root.add(group);
  }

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
