import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildTruckModel, cloneTruckForAnimation } from '../truck/buildTruckModel';
import { TRUCK_SPECS } from '../truck/specs';
import { buildTowerCrane, updateCraneKinematics } from '../crane/buildTowerCrane';
import { createCraneMaterials } from '../crane/materials';
import { buildLiftingRig } from '../animation/liftingRig';
import {
  computeEnvironmentImageRect,
  computeStage4EnvironmentImageRect,
  syncOrthoCamera,
  type IsoCameraState,
} from './isoProjection';
import {
  TRUCK_PARK_YAW_RAD,
  VEHICLE_VISUAL_SCALE,
  YARD_LAYOUT,
  type StoryFrameState,
} from './storyTimeline';
import {
  LOOP_TRUCK_DURATION_SEC,
  WAREHOUSE_DOOR_Z,
  evaluateLoopTruckAtPhase,
} from './loopTruckPath';
import {
  GIT_TRAIN_ASSET,
  TRAIN_TIMING,
  TRAIN_WORLD_SIZE,
  evaluateTrainAAtPhase,
  evaluateTrainBAtPhase,
  type TrainPoseState,
} from './railwayAnimation';
import {
  STAGE4_RAIL_TRACK_BOUNDS,
  STAGE4_VEHICLE_SCALE,
  YARD2_COIL_STORAGE_WORLD,
  YARD2_GANTRY_ANCHOR_WORLD,
  YARD2_LAYOUT,
  YARD2_ORIGIN,
} from './stage4Layout';
import { WHITE_GANTRY_DIMS, buildWhiteGantryCrane } from './buildWhiteGantryCrane';
import { getRenderPixelRatio } from '../utils/renderPixelRatio';
import { yieldToBrowser } from '../utils/yieldToBrowser';

export interface TruckLayerOptions {
  container: HTMLElement;
  /** Fired once the real 3D SANY LAULS truck, cranes, and coil have loaded and rendered */
  onTruckReady?: () => void;
  /** Fired when each external rail texture finishes loading or fails. */
  onRailTextureReady?: (texture: 'train-sprite' | 'train-shadow', loaded: boolean) => void;
  /** Reports progress while the first procedural truck scene is constructed. */
  onInitializationProgress?: (progress: number) => void;
  /** Fired right before WebGL draws so the environment canvas paints in exact lockstep */
  onBeforeRender?: (frame: StoryFrameState, cam: IsoCameraState) => void;
}

export interface TruckLayerController {
  syncFrame: (frame: StoryFrameState, cam: IsoCameraState) => void;
  resize: (width: number, height: number) => void;
  setReducedMotion: (reduced: boolean) => void;
  setPaused: (paused: boolean) => void;
  dispose: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Soft radial ground contact-shadow texture so 3D models anchor naturally on both environment images */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.14,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(10, 15, 28, 0.78)');
  grad.addColorStop(0.62, 'rgba(10, 15, 28, 0.44)');
  grad.addColorStop(1, 'rgba(10, 15, 28, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Applies a local Three.js clipping plane to every mesh material under an Object3D */
function applyLocalClippingPlane(root: THREE.Object3D, plane: THREE.Plane): void {
  const visited = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (visited.has(mat)) continue;
      visited.add(mat);
      mat.clippingPlanes = [plane];
      mat.clipShadows = true;
      mat.needsUpdate = true;
    }
  });
}

/**
 * Integrates the user's real 3D assets pixel-for-pixel across BOTH high-detail isometric
 * environments via a single transparent, sub-pixel-aligned OrthographicCamera:
 *  - Location 1 (`Isometric_Industrial_Logistics_Complex_0759c874.png`):
 *      Blue Tower Crane, Hero SANY LAULS Truck #1 + Steel Coil, Looping S->T Truck #2, Trains A & B
 *  - Stage 4 (`part_2_6672a6df.png`):
 *      3D White Industrial Gantry Crane (matching the reference gantry cranes!), Yellow Storage V-Cradle,
 *      Hero SANY LAULS Truck #1 + Steel Coil unloading & Open Outdoor Parking Bay, + Live Stage 4 Rail Train
 */
export async function createTruckLayer(
  options: TruckLayerOptions
): Promise<TruckLayerController> {
  const {
    container,
    onTruckReady,
    onRailTextureReady,
    onInitializationProgress,
    onBeforeRender,
  } = options;
  const isSoftwareGl = detectSoftwareWebGL();

  // 1. Transparent WebGLRenderer with PBR color pipeline, local clipping, and crisp shadows
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(isSoftwareGl ? 1 : getRenderPixelRatio());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const initW = Math.max(1, container.clientWidth);
  const initH = Math.max(1, container.clientHeight);
  renderer.setSize(initW, initH);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.setAttribute('data-testid', 'three-truck-canvas');
  container.appendChild(renderer.domElement);
  await yieldToBrowser();

  const maxAnisotropy = isSoftwareGl
    ? 1
    : Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // 2. Scene & Studio PMREM Environment Map
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmrem.dispose();
  await yieldToBrowser();

  // 3. Isometric Orthographic Camera (synced every frame via `syncOrthoCamera`)
  const camera = new THREE.OrthographicCamera(-40, 40, 25, -25, 1, 460);

  // 4. Sunlit Daylight Lighting calibrated to the upper-left sun of both isometric environments
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x6b8e23, 0.92);
  scene.add(hemiLight);

  const sunKey = new THREE.DirectionalLight(0xfff7e6, 2.75);
  sunKey.position.set(-28, 50, 10);
  sunKey.target.position.set(4, 0, -4);
  scene.add(sunKey.target);
  sunKey.castShadow = true;
  const shadowSize = isSoftwareGl ? 1024 : 2048;
  sunKey.shadow.mapSize.set(shadowSize, shadowSize);
  sunKey.shadow.camera.near = 6;
  sunKey.shadow.camera.far = 200;
  sunKey.shadow.camera.left = -75;
  sunKey.shadow.camera.right = 65;
  sunKey.shadow.camera.top = 75;
  sunKey.shadow.camera.bottom = -65;
  sunKey.shadow.bias = -0.0005;
  sunKey.shadow.normalBias = 0.03;
  scene.add(sunKey);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
  fillLight.position.set(32, 24, 24);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xfef3c7, 0.45);
  rimLight.position.set(14, 18, -32);
  scene.add(rimLight);

  // 5. Transparent Ground Shadow Catchers (Location 1 + Stage 4) & Soft Contact Shadows
  const shadowCatcherGeo = new THREE.PlaneGeometry(340, 340);
  const shadowCatcherMat = new THREE.ShadowMaterial({ opacity: 0.34 });

  const shadowCatcherY1 = new THREE.Mesh(shadowCatcherGeo, shadowCatcherMat);
  shadowCatcherY1.rotation.x = -Math.PI / 2;
  shadowCatcherY1.position.set(0, 0.008, 0);
  shadowCatcherY1.receiveShadow = true;
  scene.add(shadowCatcherY1);

  const shadowCatcherY2 = new THREE.Mesh(shadowCatcherGeo, shadowCatcherMat);
  shadowCatcherY2.rotation.x = -Math.PI / 2;
  shadowCatcherY2.position.set(YARD2_ORIGIN.x, 0.008, YARD2_ORIGIN.z);
  shadowCatcherY2.receiveShadow = true;
  scene.add(shadowCatcherY2);

  const contactTex = createContactShadowTexture();
  const makeContactShadow = (w: number, d: number, opacity: number) => {
    const mat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.015;
    return { mesh, mat };
  };

  const truckShadow = makeContactShadow(
    11.4 * VEHICLE_VISUAL_SCALE,
    4.3 * VEHICLE_VISUAL_SCALE,
    0.88
  );
  scene.add(truckShadow.mesh);

  const loopTruckShadow = makeContactShadow(
    11.4 * VEHICLE_VISUAL_SCALE,
    4.3 * VEHICLE_VISUAL_SCALE,
    0.84
  );
  scene.add(loopTruckShadow.mesh);

  const craneShadow = makeContactShadow(7.8, 7.8, 0.64);
  craneShadow.mesh.position.set(
    YARD_LAYOUT.craneBaseX + 0.5,
    0.014,
    YARD_LAYOUT.craneBaseZ - 0.25
  );
  scene.add(craneShadow.mesh);

  const coilShadow = makeContactShadow(
    3.6 * VEHICLE_VISUAL_SCALE,
    2.7 * VEHICLE_VISUAL_SCALE,
    0.76
  );
  scene.add(coilShadow.mesh);

  // 6. Location 1 Asset #1: Existing 3D Blue Industrial Tower Crane (`src/crane/buildTowerCrane.ts`)
  const craneMats = createCraneMaterials(maxAnisotropy, isSoftwareGl);
  const craneRig = buildTowerCrane(craneMats);
  craneRig.root.position.set(YARD_LAYOUT.craneBaseX, 0, YARD_LAYOUT.craneBaseZ);
  scene.add(craneRig.root);
  onInitializationProgress?.(0.08);
  await yieldToBrowser();

  // Stage 4 machinery is built when the story reaches the outbound chapter.
  let whiteGantryRig: ReturnType<typeof buildWhiteGantryCrane> | null = null;
  let liftingRig2: ReturnType<typeof buildLiftingRig> | null = null;
  let stage4PropsGroup: THREE.Group | null = null;
  let stage4BuildPromise: Promise<void> | null = null;
  const gantryShadows: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  const stage4PropGeos: THREE.BufferGeometry[] = [];
  const stage4PropMats: THREE.Material[] = [];

  // 7. Hero Asset #2: Scroll-driven SANY LAULS Truck #1 (`src/truck/buildTruckModel.ts`)
  const truckCtrl = await buildTruckModel(
    maxAnisotropy,
    isSoftwareGl,
    (progress) => onInitializationProgress?.(0.1 + progress * 0.72)
  );
  const loopTruckCtrl = cloneTruckForAnimation(truckCtrl);
  const truckGroundOffsetY = truckCtrl.root.position.y;
  truckCtrl.root.scale.setScalar(VEHICLE_VISUAL_SCALE);
  scene.add(truckCtrl.root);
  await yieldToBrowser();

  // 8. Hero Asset #3: Existing 3D Steel Coil extracted from truck assembly + Location 1 Lifting Rig
  const coilAssembly = truckCtrl.assemblies.coil;
  truckCtrl.root.remove(coilAssembly);

  const coilWorldPivot = new THREE.Group();
  coilWorldPivot.name = 'HeroSteelCoilWorldPivot';
  coilWorldPivot.scale.setScalar(VEHICLE_VISUAL_SCALE);
  coilAssembly.position.set(
    -TRUCK_SPECS.coil.centerX,
    -TRUCK_SPECS.coil.centerY,
    -TRUCK_SPECS.coil.centerZ
  );
  coilWorldPivot.add(coilAssembly);
  scene.add(coilWorldPivot);

  const tieDownChainObjects: THREE.Object3D[] = [];
  const riggingChildren = truckCtrl.assemblies.rigging.children;
  const chainStartIndex = Math.max(0, riggingChildren.length - 9);
  for (let i = chainStartIndex; i < riggingChildren.length; i++) {
    tieDownChainObjects.push(riggingChildren[i]);
    riggingChildren[i].visible = false;
  }

  const liftingRig = buildLiftingRig();
  liftingRig.root.scale.setScalar(VEHICLE_VISUAL_SCALE);
  liftingRig.root.rotation.y = TRUCK_PARK_YAW_RAD;
  scene.add(liftingRig.root);
  onInitializationProgress?.(0.86);
  await yieldToBrowser();

  // 9. Location 1 Asset #4: Continuously Looping SANY LAULS Truck #2 (S-path -> Warehouse Dock Bay T)
  const warehousePortalPlane = new THREE.Plane(
    new THREE.Vector3(0, 0, 1),
    -WAREHOUSE_DOOR_Z
  );
  const loopTruckGroundOffsetY = loopTruckCtrl.root.position.y;
  loopTruckCtrl.root.scale.setScalar(VEHICLE_VISUAL_SCALE);
  loopTruckCtrl.assemblies.coil.visible = false;
  loopTruckCtrl.assemblies.rigging.visible = false;
  applyLocalClippingPlane(loopTruckCtrl.root, warehousePortalPlane);
  scene.add(loopTruckCtrl.root);
  await yieldToBrowser();

  loopTruckShadow.mat.clippingPlanes = [warehousePortalPlane];
  loopTruckShadow.mat.needsUpdate = true;

  // 10. Existing Git Repository Train Asset (`train/assets/train.webp` + shadow)
  // Shared across Location 1 Trains A & B + Stage 4 Live Background Freight Train
  const texLoader = new THREE.TextureLoader();
  const trainSpriteTex = texLoader.load(
    GIT_TRAIN_ASSET.spriteUrl,
    () => {
      if (disposed) return;
      onRailTextureReady?.('train-sprite', true);
      if (!renderBusy) scheduleNextFrame();
    },
    undefined,
    () => {
      if (disposed) return;
      onRailTextureReady?.('train-sprite', false);
      if (!renderBusy) scheduleNextFrame();
    }
  );
  trainSpriteTex.colorSpace = THREE.SRGBColorSpace;
  trainSpriteTex.anisotropy = maxAnisotropy;
  trainSpriteTex.generateMipmaps = true;
  trainSpriteTex.minFilter = THREE.LinearMipmapLinearFilter;
  trainSpriteTex.magFilter = THREE.LinearFilter;

  const trainShadowTex = texLoader.load(
    GIT_TRAIN_ASSET.shadowUrl,
    () => {
      if (disposed) return;
      onRailTextureReady?.('train-shadow', true);
      if (!renderBusy) scheduleNextFrame();
    },
    undefined,
    () => {
      if (disposed) return;
      onRailTextureReady?.('train-shadow', false);
      if (!renderBusy) scheduleNextFrame();
    }
  );
  trainShadowTex.colorSpace = THREE.SRGBColorSpace;
  trainShadowTex.anisotropy = maxAnisotropy;
  trainShadowTex.generateMipmaps = true;
  trainShadowTex.minFilter = THREE.LinearMipmapLinearFilter;
  trainShadowTex.magFilter = THREE.LinearFilter;

  const sharedTrainBodyGeo = new THREE.PlaneGeometry(
    TRAIN_WORLD_SIZE.bodyWidth,
    TRAIN_WORLD_SIZE.bodyHeight
  );
  const sharedTrainShadowGeo = new THREE.PlaneGeometry(
    TRAIN_WORLD_SIZE.shadowWidth,
    TRAIN_WORLD_SIZE.shadowHeight
  );
  const sharedTrainBodyMat = new THREE.MeshBasicMaterial({
    map: trainSpriteTex,
    transparent: true,
    toneMapped: false,
    depthWrite: false,
    depthTest: false,
  });
  const sharedTrainShadowMat = new THREE.MeshBasicMaterial({
    map: trainShadowTex,
    transparent: true,
    opacity: GIT_TRAIN_ASSET.shadowAlpha,
    toneMapped: false,
    depthWrite: false,
    depthTest: false,
  });

  const createTrainInstance = (name: string, baseOrder: number, scale = 1.0) => {
    const root = new THREE.Group();
    root.name = name;
    root.scale.setScalar(scale);

    const orientPivot = new THREE.Group();
    root.add(orientPivot);

    const shadowMesh = new THREE.Mesh(sharedTrainShadowGeo, sharedTrainShadowMat);
    shadowMesh.position.set(
      TRAIN_WORLD_SIZE.shadowOffsetRight,
      TRAIN_WORLD_SIZE.bodyLiftUp - TRAIN_WORLD_SIZE.shadowOffsetDown,
      -0.05
    );
    shadowMesh.renderOrder = baseOrder;
    orientPivot.add(shadowMesh);

    const bodyMesh = new THREE.Mesh(sharedTrainBodyGeo, sharedTrainBodyMat);
    bodyMesh.position.set(0, TRAIN_WORLD_SIZE.bodyLiftUp, 0.05);
    bodyMesh.renderOrder = baseOrder + 1;
    orientPivot.add(bodyMesh);

    scene.add(root);
    return { root, orientPivot };
  };

  const trainBInstance = createTrainInstance('LAULS_TrainB_Outgoing_Track5', 2);
  const trainAInstance = createTrainInstance('LAULS_TrainA_Incoming_Track3', 4);
  const stage4TrainInstance = createTrainInstance(
    'LAULS_Stage4_BackgroundTrain',
    1,
    STAGE4_RAIL_TRACK_BOUNDS.trainScale
  );
  onInitializationProgress?.(0.94);

  // 11. Render Scheduler with Continuous Loop + Software-WebGL `afterDraw()` Fence Guard
  let disposed = false;
  let notifiedReady = false;
  let reducedMotion = false;
  let paused = false;
  let renderBusy = false;
  let pendingFrameId = 0;
  let pendingTimerId = 0;

  const INITIAL_LOOP_PHASE = 0.16;
  const initNow = performance.now();
  const loopStartMs = initNow - INITIAL_LOOP_PHASE * LOOP_TRUCK_DURATION_SEC * 1000;
  const trainAStartMs =
    initNow - TRAIN_TIMING.trainAInitialPhase * TRAIN_TIMING.trainADurationSec * 1000;
  const trainBStartMs =
    initNow - TRAIN_TIMING.trainBInitialPhase * TRAIN_TIMING.trainBDurationSec * 1000;

  let latestFrame: StoryFrameState | null = null;
  let latestCam: IsoCameraState | null = null;

  function ensureStage4Scene(): Promise<void> {
    if (stage4BuildPromise) return stage4BuildPromise;

    stage4BuildPromise = (async () => {
      await yieldToBrowser();
      if (disposed) return;

      whiteGantryRig = buildWhiteGantryCrane(isSoftwareGl);
      whiteGantryRig.root.position.set(
        YARD2_GANTRY_ANCHOR_WORLD.x,
        0,
        YARD2_GANTRY_ANCHOR_WORLD.z
      );
      whiteGantryRig.root.visible = false;
      scene.add(whiteGantryRig.root);

      for (const legZ of [WHITE_GANTRY_DIMS.legNorthZ, WHITE_GANTRY_DIMS.legSouthZ]) {
        const shadow = makeContactShadow(9.4, 2.2, 0.62);
        shadow.mesh.position.set(
          YARD2_GANTRY_ANCHOR_WORLD.x + 0.4,
          0.014,
          YARD2_GANTRY_ANCHOR_WORLD.z + legZ - 0.2
        );
        shadow.mesh.visible = false;
        scene.add(shadow.mesh);
        gantryShadows.push(shadow);
      }
      await yieldToBrowser();
      if (disposed) return;

      const props = new THREE.Group();
      props.name = 'Stage4YardAccents';
      props.visible = false;
      stage4PropsGroup = props;

      const cradleYellowMat = new THREE.MeshStandardMaterial({
        color: 0xe59c08,
        roughness: 0.44,
        metalness: 0.34,
      });
      const bayWhiteLineMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.65,
        metalness: 0.04,
      });
      const wheelStopMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.82,
        metalness: 0.06,
      });
      stage4PropMats.push(cradleYellowMat, bayWhiteLineMat, wheelStopMat);

      const storageCradleGroup = new THREE.Group();
      storageCradleGroup.position.set(
        YARD2_COIL_STORAGE_WORLD.x,
        0,
        YARD2_COIL_STORAGE_WORLD.z
      );
      storageCradleGroup.rotation.y = YARD2_LAYOUT.truckUnloadYawRad;
      const beamGeo = new THREE.BoxGeometry(0.22, 0.16, 2.35);
      const chockGeo = new THREE.BoxGeometry(0.24, 0.36, 0.22);
      stage4PropGeos.push(beamGeo, chockGeo);
      for (const dx of [-0.88, 0.88]) {
        const beam = new THREE.Mesh(beamGeo, cradleYellowMat);
        beam.position.set(dx, 0.08, 0);
        beam.castShadow = !isSoftwareGl;
        beam.receiveShadow = true;
        storageCradleGroup.add(beam);
        for (const side of [-1, 1]) {
          const chock = new THREE.Mesh(chockGeo, cradleYellowMat);
          chock.position.set(dx, 0.22, side * 0.84);
          chock.rotation.x = side * 0.32;
          chock.castShadow = !isSoftwareGl;
          storageCradleGroup.add(chock);
        }
      }
      props.add(storageCradleGroup);

      const outdoorBayGroup = new THREE.Group();
      outdoorBayGroup.position.set(
        YARD2_LAYOUT.outdoorParkWorldX,
        0.018,
        YARD2_LAYOUT.outdoorParkWorldZ
      );
      outdoorBayGroup.rotation.y = YARD2_LAYOUT.outdoorParkYawRad;
      const sideLineGeo = new THREE.BoxGeometry(14.0, 0.012, 0.18);
      const endLineGeo = new THREE.BoxGeometry(0.18, 0.012, 4.4);
      const stopBlockGeo = new THREE.BoxGeometry(0.32, 0.18, 2.4);
      stage4PropGeos.push(sideLineGeo, endLineGeo, stopBlockGeo);

      for (const sideZ of [-2.2, 2.2]) {
        const line = new THREE.Mesh(sideLineGeo, bayWhiteLineMat);
        line.position.set(0, 0, sideZ);
        outdoorBayGroup.add(line);
      }
      const frontLine = new THREE.Mesh(endLineGeo, cradleYellowMat);
      frontLine.position.set(7.0, 0, 0);
      outdoorBayGroup.add(frontLine);
      const stopBlock = new THREE.Mesh(stopBlockGeo, wheelStopMat);
      stopBlock.position.set(6.2, 0.09, 0);
      stopBlock.castShadow = !isSoftwareGl;
      outdoorBayGroup.add(stopBlock);
      props.add(outdoorBayGroup);
      scene.add(props);

      liftingRig2 = buildLiftingRig();
      liftingRig2.root.scale.setScalar(STAGE4_VEHICLE_SCALE);
      liftingRig2.root.rotation.y = YARD2_LAYOUT.truckUnloadYawRad;
      liftingRig2.root.visible = false;
      scene.add(liftingRig2.root);

      await yieldToBrowser();
      if (!disposed && latestFrame && latestCam) scheduleNextFrame();
    })();

    return stage4BuildPromise;
  }

  function applySceneState(frame: StoryFrameState, cam: IsoCameraState, nowMs: number) {
    syncOrthoCamera(camera, cam);

    const inYard2 = frame.activeLocation === 'yard2';

    // Keep directional sun shadow frustum centered around active viewport
    sunKey.target.position.set(cam.targetX, 0, cam.targetZ);
    sunKey.position.set(cam.targetX - 32, 54, cam.targetZ + 12);
    sunKey.target.updateMatrixWorld();

    // Clip WebGL output strictly to the active environment image rect so off-edge vehicles
    // and trains emerge/disappear cleanly right at the image borders
    const activeRect = inYard2
      ? computeStage4EnvironmentImageRect(cam)
      : computeEnvironmentImageRect(cam);
    const scX = Math.max(0, Math.floor(activeRect.x));
    const scTop = Math.max(0, Math.floor(activeRect.y));
    const scRight = Math.min(cam.viewportWidth, Math.ceil(activeRect.x + activeRect.width));
    const scBottom = Math.min(cam.viewportHeight, Math.ceil(activeRect.y + activeRect.height));
    const scW = Math.max(1, scRight - scX);
    const scH = Math.max(1, scBottom - scTop);
    renderer.setScissorTest(true);
    renderer.setScissor(scX, Math.max(0, cam.viewportHeight - scBottom), scW, scH);

    // Toggle site-specific roots cleanly
    shadowCatcherY1.visible = !inYard2;
    craneRig.root.visible = !inYard2;
    craneShadow.mesh.visible = !inYard2;
    liftingRig.root.visible = !inYard2;

    shadowCatcherY2.visible = inYard2;
    if (whiteGantryRig) whiteGantryRig.root.visible = inYard2;
    if (liftingRig2) liftingRig2.root.visible = inYard2;
    if (stage4PropsGroup) stage4PropsGroup.visible = inYard2;
    for (const s of gantryShadows) s.mesh.visible = inYard2;

    // Active Hero SANY LAULS Truck #1 (Location 1 <-> Stage 4)
    const activeScale = inYard2 ? STAGE4_VEHICLE_SCALE : VEHICLE_VISUAL_SCALE;
    const activeTruck = inYard2 ? frame.stage4.truck : frame.truck;
    truckCtrl.root.scale.setScalar(activeScale);
    truckCtrl.root.position.set(
      activeTruck.x,
      truckGroundOffsetY * activeScale,
      activeTruck.z
    );
    truckCtrl.root.rotation.set(0, activeTruck.yawRad, 0);
    truckCtrl.setDriveKinematics(activeTruck.wheelSpinRad, activeTruck.steerRad);

    truckShadow.mesh.position.set(activeTruck.x + 0.42, 0.016, activeTruck.z - 0.18);
    truckShadow.mesh.rotation.set(-Math.PI / 2, 0, activeTruck.yawRad);

    // Location 1 Looping SANY LAULS Truck #2 + Trains A & B
    if (!inYard2) {
      const loopPhase = reducedMotion
        ? INITIAL_LOOP_PHASE
        : ((nowMs - loopStartMs) / (LOOP_TRUCK_DURATION_SEC * 1000)) % 1;
      const loopState = evaluateLoopTruckAtPhase(loopPhase);

      loopTruckCtrl.root.visible = loopState.visible;
      loopTruckShadow.mesh.visible = loopState.visible && loopState.doorFade < 0.98;
      if (loopState.visible) {
        loopTruckCtrl.root.position.set(
          loopState.x,
          loopTruckGroundOffsetY * VEHICLE_VISUAL_SCALE,
          loopState.z
        );
        loopTruckCtrl.root.rotation.set(0, loopState.yawRad, 0);
        loopTruckCtrl.setDriveKinematics(loopState.wheelSpinRad, loopState.steerRad);

        loopTruckShadow.mesh.position.set(loopState.x + 0.42, 0.016, loopState.z - 0.18);
        loopTruckShadow.mesh.rotation.set(-Math.PI / 2, 0, loopState.yawRad);
        loopTruckShadow.mat.opacity = 0.84 * (1 - loopState.doorFade);
      }

      const syncTrainInstance = (
        inst: { root: THREE.Group; orientPivot: THREE.Group },
        state: TrainPoseState
      ) => {
        inst.root.visible = state.visible;
        if (!state.visible) return;
        inst.root.position.copy(state.position);
        inst.root.quaternion.copy(camera.quaternion);
        inst.orientPivot.rotation.set(0, 0, state.inPlaneRotationRad);
      };

      const trainAPhase = reducedMotion
        ? 0.48
        : ((nowMs - trainAStartMs) / (TRAIN_TIMING.trainADurationSec * 1000)) % 1;
      const trainBPhase = reducedMotion
        ? 0.24
        : ((nowMs - trainBStartMs) / (TRAIN_TIMING.trainBDurationSec * 1000)) % 1;

      syncTrainInstance(trainAInstance, evaluateTrainAAtPhase(trainAPhase));
      syncTrainInstance(trainBInstance, evaluateTrainBAtPhase(trainBPhase));
      stage4TrainInstance.root.visible = false;

      // Location 1 Blue Tower Crane & Spreader Lifting Rig
      updateCraneKinematics(craneRig, {
        slewDeg: frame.crane.slewDeg,
        trolleyRatio: frame.crane.trolleyRatio,
        hookDrop: frame.crane.hookDrop,
      });
      liftingRig.root.position.set(
        frame.crane.hookSaddleWorld.x,
        frame.crane.hookSaddleWorld.y,
        frame.crane.hookSaddleWorld.z
      );
      liftingRig.update(
        frame.rigging.slingSlack,
        frame.coil.swayZRad,
        frame.coil.swayXRad
      );
    } else {
      loopTruckCtrl.root.visible = false;
      loopTruckShadow.mesh.visible = false;
      trainAInstance.root.visible = false;
      trainBInstance.root.visible = false;

      // Stage 4 White Industrial Gantry Crane Trolley + Hoist + Lifting Rig
      const s4 = frame.stage4;
      if (whiteGantryRig && liftingRig2) {
        whiteGantryRig.update({
          trolleyZ: s4.gantry.trolleyZ,
          hoistDrop: s4.gantry.hoistDrop,
        });
        liftingRig2.root.position.set(
          s4.gantry.hookSaddleWorld.x,
          s4.gantry.hookSaddleWorld.y,
          s4.gantry.hookSaddleWorld.z
        );
        liftingRig2.update(s4.rigging.slingSlack, s4.coil.swayZRad, s4.coil.swayXRad);
      }

      // Stage 4 Scroll-Synchronized Freight Train strictly clamped within Track 6 sleepers
      const s4Train = s4.train;
      stage4TrainInstance.root.visible = true;
      stage4TrainInstance.root.position.set(
        s4Train.position.x,
        s4Train.position.y,
        s4Train.position.z
      );
      stage4TrainInstance.root.quaternion.copy(camera.quaternion);
      stage4TrainInstance.orientPivot.rotation.set(0, 0, s4Train.inPlaneRotationRad);
    }

    // Active Hero 3D Steel Coil (Location 1 staging/loading -> Stage 4 unloading/storage)
    const activeCoil = inYard2 ? frame.stage4.coil : frame.coil;
    const activeRigging = inYard2 ? frame.stage4.rigging : frame.rigging;

    coilWorldPivot.scale.setScalar(activeScale);
    coilWorldPivot.position.set(
      activeCoil.x,
      activeCoil.y + (activeCoil.seatedOnTruck ? truckGroundOffsetY * activeScale : 0),
      activeCoil.z
    );
    coilWorldPivot.rotation.set(
      activeCoil.swayXRad,
      activeCoil.yawRad,
      activeCoil.swayZRad
    );

    if (activeCoil.seatedOnTruck) {
      coilShadow.mesh.visible = false;
    } else {
      coilShadow.mesh.visible = true;
      const heightAboveGround = Math.max(
        0,
        activeCoil.y - TRUCK_SPECS.coil.outerRadius * activeScale
      );
      const spread = 1 + heightAboveGround * 0.14;
      coilShadow.mesh.position.set(activeCoil.x + 0.25, 0.015, activeCoil.z - 0.1);
      coilShadow.mesh.rotation.set(-Math.PI / 2, 0, activeCoil.yawRad);
      coilShadow.mesh.scale.set(spread, spread, 1);
      coilShadow.mat.opacity = Math.max(0.16, 0.76 - heightAboveGround * 0.075);
    }

    for (let i = 0; i < tieDownChainObjects.length; i++) {
      tieDownChainObjects[i].visible = activeRigging.tieDownChainsVisible;
    }
  }

  function afterDraw(cb: () => void) {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      pendingTimerId = window.setTimeout(cb, 55);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        pendingTimerId = window.setTimeout(poll, 10);
      } else {
        if (sync) gl.deleteSync(sync);
        pendingTimerId = window.setTimeout(cb, 55);
      }
    };
    pendingTimerId = window.setTimeout(poll, 10);
  }

  function scheduleNextFrame() {
    if (disposed || renderBusy || paused) return;
    renderBusy = true;
    pendingFrameId = requestAnimationFrame((nowMs) => {
      pendingFrameId = 0;
      if (disposed) return;
      if (paused) {
        renderBusy = false;
        return;
      }
      if (latestFrame && latestCam) {
        onBeforeRender?.(latestFrame, latestCam);
        applySceneState(latestFrame, latestCam, nowMs);
        renderer.render(scene, camera);
        if (!notifiedReady) {
          notifiedReady = true;
          onTruckReady?.();
        }
      }
      const finish = () => {
        renderBusy = false;
        if (!disposed && !reducedMotion && !paused) {
          scheduleNextFrame();
        }
      };
      if (isSoftwareGl) {
        afterDraw(finish);
      } else {
        finish();
      }
    });
  }

  function syncFrame(frame: StoryFrameState, cam: IsoCameraState) {
    latestFrame = frame;
    latestCam = cam;
    if (frame.chapter.index >= 3) {
      void ensureStage4Scene().catch(() => {});
    }
    if (!renderBusy && !paused) {
      scheduleNextFrame();
    }
  }

  function resize(width: number, height: number) {
    if (disposed) return;
    const safeW = Math.max(1, Math.floor(width));
    const safeH = Math.max(1, Math.floor(height));
    renderer.setSize(safeW, safeH, false);
    if (latestCam) {
      latestCam = { ...latestCam, viewportWidth: safeW, viewportHeight: safeH };
      if (!renderBusy && !paused) {
        scheduleNextFrame();
      }
    }
  }

  function setReducedMotion(next: boolean) {
    reducedMotion = next;
    if (!disposed && !renderBusy && !paused) {
      scheduleNextFrame();
    }
  }

  function setPaused(next: boolean) {
    paused = next;
    if (!disposed && !paused && !renderBusy) {
      scheduleNextFrame();
    }
  }

  function dispose() {
    disposed = true;
    if (pendingFrameId) {
      cancelAnimationFrame(pendingFrameId);
      pendingFrameId = 0;
    }
    if (pendingTimerId) {
      clearTimeout(pendingTimerId);
      pendingTimerId = 0;
    }

    if (coilAssembly.parent !== truckCtrl.root) {
      coilWorldPivot.remove(coilAssembly);
      truckCtrl.root.add(coilAssembly);
    }

    loopTruckCtrl.dispose();
    truckCtrl.dispose();
    craneRig.dispose();
    whiteGantryRig?.dispose();
    craneMats.dispose();
    liftingRig.dispose();
    liftingRig2?.dispose();

    for (const g of stage4PropGeos) g.dispose();
    for (const m of stage4PropMats) m.dispose();
    for (const s of gantryShadows) {
      s.mesh.geometry.dispose();
      s.mat.dispose();
    }

    sharedTrainBodyGeo.dispose();
    sharedTrainShadowGeo.dispose();
    sharedTrainBodyMat.dispose();
    sharedTrainShadowMat.dispose();
    trainSpriteTex.dispose();
    trainShadowTex.dispose();

    shadowCatcherGeo.dispose();
    shadowCatcherMat.dispose();
    truckShadow.mesh.geometry.dispose();
    truckShadow.mat.dispose();
    loopTruckShadow.mesh.geometry.dispose();
    loopTruckShadow.mat.dispose();
    craneShadow.mesh.geometry.dispose();
    craneShadow.mat.dispose();
    coilShadow.mesh.geometry.dispose();
    coilShadow.mat.dispose();
    contactTex.dispose();
    envTarget.dispose();

    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return {
    syncFrame,
    resize,
    setReducedMotion,
    setPaused,
    dispose,
  };
}
