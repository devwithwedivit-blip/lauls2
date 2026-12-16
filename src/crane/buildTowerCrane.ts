import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  CRANE_DIMS,
  CraneKinematicsState,
  DEFAULT_KINEMATICS,
  computeHookKinematics,
  degToRad,
  getJibLocalPoint,
} from './craneSpecs';
import { CraneMaterialLibrary } from './materials';

export interface TowerCraneRig {
  root: THREE.Group;
  upperRotatingGroup: THREE.Group;
  trolleyGroup: THREE.Group;
  hoistDropGroup: THREE.Group;
  leftCableMesh: THREE.Mesh;
  rightCableMesh: THREE.Mesh;
  hookAssemblyGroup: THREE.Group;
  assembliesById: Map<string, THREE.Group>;
  stats: {
    meshCount: number;
    triangleCount: number;
    assemblyCount: number;
  };
  dispose: () => void;
}

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scaleOne = new THREE.Vector3(1, 1, 1);

/** Normalizes any BufferGeometry so mergeGeometries never fails on mismatched attributes/indexing */
function prepGeo(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const count = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  // Remove tangent or extra attributes so all merged geometries match identically
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  geo.dispose();
  return g;
}

/** Creates a box geometry pre-transformed to span cleanly between p1 and p2 */
function makeBoxStrutGeo(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  width: number,
  depth: number,
): THREE.BufferGeometry {
  _dir.subVectors(p2, p1);
  const len = _dir.length();
  if (len < 1e-4) return prepGeo(new THREE.BoxGeometry(width, 0.01, depth));
  _mid.addVectors(p1, p2).multiplyScalar(0.5);
  _dir.normalize();
  _quat.setFromUnitVectors(_up, _dir);
  _mat4.compose(_mid, _quat, _scaleOne);
  const g = new THREE.BoxGeometry(width, len, depth);
  g.applyMatrix4(_mat4);
  return prepGeo(g);
}

/** Creates a cylindrical rod/tube geometry spanning cleanly between p1 and p2 */
function makeCylStrutGeo(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  radialSegments = 10,
): THREE.BufferGeometry {
  _dir.subVectors(p2, p1);
  const len = _dir.length();
  if (len < 1e-4) return prepGeo(new THREE.CylinderGeometry(radius, radius, 0.01, radialSegments));
  _mid.addVectors(p1, p2).multiplyScalar(0.5);
  _dir.normalize();
  _quat.setFromUnitVectors(_up, _dir);
  _mat4.compose(_mid, _quat, _scaleOne);
  const g = new THREE.CylinderGeometry(radius, radius, len, radialSegments);
  g.applyMatrix4(_mat4);
  return prepGeo(g);
}

/** Creates a translated/rotated BoxGeometry ready for batch merging */
function makePlacedBox(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx !== 0) g.rotateX(rx);
  if (ry !== 0) g.rotateY(ry);
  if (rz !== 0) g.rotateZ(rz);
  g.translate(x, y, z);
  return prepGeo(g);
}

/** Creates a translated/rotated CylinderGeometry ready for batch merging */
function makePlacedCyl(
  rTop: number,
  rBot: number,
  h: number,
  segs: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, segs);
  if (rx !== 0) g.rotateX(rx);
  if (ry !== 0) g.rotateY(ry);
  if (rz !== 0) g.rotateZ(rz);
  g.translate(x, y, z);
  return prepGeo(g);
}

/** Merges an array of geometries into a single clean Mesh with shadow flags enabled */
function createMergedMesh(
  name: string,
  geos: THREE.BufferGeometry[],
  material: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  if (!merged) {
    throw new Error(`Failed to merge geometry for ${name}`);
  }
  const mesh = new THREE.Mesh(merged, material);
  mesh.name = name;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

/** Builds a beveled rectangular slab (centered on X/Z, bottom at Y = 0) */
function makeBeveledSlab(
  width: number,
  height: number,
  depth: number,
  bevel = 0.035,
): THREE.BufferGeometry {
  const hw = width * 0.5 - bevel;
  const hd = depth * 0.5 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, height - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  return prepGeo(geo);
}

/** Builds a perimeter guardrail set of geometries along a list of 2D/3D corner points */
function addGuardrailSegments(
  railGeos: THREE.BufferGeometry[],
  kickGeos: THREE.BufferGeometry[],
  points: THREE.Vector3[],
  height: number,
  closed: boolean,
  postSpacing = 1.15,
) {
  const segCount = closed ? points.length : points.length - 1;
  for (let i = 0; i < segCount; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const topA = a.clone().add(new THREE.Vector3(0, height, 0));
    const topB = b.clone().add(new THREE.Vector3(0, height, 0));
    const midA = a.clone().add(new THREE.Vector3(0, height * 0.52, 0));
    const midB = b.clone().add(new THREE.Vector3(0, height * 0.52, 0));

    railGeos.push(makeCylStrutGeo(topA, topB, 0.024, 8));
    railGeos.push(makeCylStrutGeo(midA, midB, 0.019, 8));

    // Bottom toe kickboard plate
    const kickMid = a.clone().add(b).multiplyScalar(0.5);
    const segLen = a.distanceTo(b);
    const angle = Math.atan2(b.z - a.z, b.x - a.x);
    kickGeos.push(
      makePlacedBox(segLen, 0.12, 0.024, kickMid.x, kickMid.y + 0.07, kickMid.z, 0, -angle, 0),
    );

    // Vertical stanchion posts
    const steps = Math.max(1, Math.round(segLen / postSpacing));
    for (let s = 0; s <= steps; s++) {
      if (s === steps && (closed || i < segCount - 1)) continue;
      const t = s / steps;
      const px = THREE.MathUtils.lerp(a.x, b.x, t);
      const py = THREE.MathUtils.lerp(a.y, b.y, t);
      const pz = THREE.MathUtils.lerp(a.z, b.z, t);
      railGeos.push(
        makePlacedBox(0.042, height, 0.042, px, py + height * 0.5, pz),
      );
    }
  }
}

/**
 * Builds a true 3D forged lifting hook with variable cross-section along its C-profile curve
 * (thick neck shank -> full load saddle -> gracefully tapering tip).
 */
function buildForgedHookGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0),
    new THREE.Vector3(0, -0.18, 0),
    new THREE.Vector3(0.08, -0.32, 0),
    new THREE.Vector3(0.22, -0.48, 0),
    new THREE.Vector3(0.21, -0.70, 0),
    new THREE.Vector3(0.03, -0.84, 0),
    new THREE.Vector3(-0.18, -0.78, 0),
    new THREE.Vector3(-0.27, -0.61, 0),
    new THREE.Vector3(-0.23, -0.46, 0),
  ]);

  const tubularSegments = 36;
  const radialSegments = 14;
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const points = curve.getSpacedPoints(tubularSegments);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    // Variable radius: sturdy shank -> thick load-bearing saddle -> tapered tip
    let r = 0.068;
    if (t < 0.25) {
      r = THREE.MathUtils.lerp(0.062, 0.072, t / 0.25);
    } else if (t < 0.68) {
      r = 0.072 + Math.sin(((t - 0.25) / 0.43) * Math.PI) * 0.028;
    } else {
      r = THREE.MathUtils.lerp(0.072, 0.018, (t - 0.68) / 0.32);
    }

    const p = points[i];
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      // Slightly oval cross-section (thicker in load plane, narrower laterally)
      const rx = r * 1.12;
      const rz = r * 0.85;
      const vx = p.x + rx * cos * N.x + rz * sin * B.x;
      const vy = p.y + rx * cos * N.y + rz * sin * B.y;
      const vz = p.z + rx * cos * N.z + rz * sin * B.z;
      positions.push(vx, vy, vz);
      uvs.push(t, j / radialSegments);
    }
  }

  const ringStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Cap the tip cleanly
  const tipCenterIdx = positions.length / 3;
  const tipPoint = points[tubularSegments];
  positions.push(tipPoint.x, tipPoint.y, tipPoint.z);
  uvs.push(1, 0.5);
  const lastRingStart = tubularSegments * ringStride;
  for (let j = 0; j < radialSegments; j++) {
    indices.push(lastRingStart + j, tipCenterIdx, lastRingStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Normalizes planar X-Y UVs on an ExtrudeGeometry so hazard stripe textures map cleanly 0..1.
 */
function applyPlanarXYUVs(geo: THREE.BufferGeometry) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const sizeX = Math.max(0.001, bb.max.x - bb.min.x);
  const sizeY = Math.max(0.001, bb.max.y - bb.min.y);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) - bb.min.x) / sizeX;
    uvs[i * 2 + 1] = (pos.getY(i) - bb.min.y) / sizeY;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

export function buildTowerCrane(materials: CraneMaterialLibrary): TowerCraneRig {
  const root = new THREE.Group();
  root.name = 'TowerCrane_Root';

  const assembliesById = new Map<string, THREE.Group>();
  const registerAssembly = (id: string, parent: THREE.Group): THREE.Group => {
    const g = new THREE.Group();
    g.name = id;
    parent.add(g);
    assembliesById.set(id, g);
    return g;
  };

  // =========================================================================
  // 1. CONCRETE FOUNDATION & HEAVY STEEL ANCHOR FOOTINGS
  // =========================================================================
  const foundationGroup = registerAssembly('Concrete_Foundation', root);
  {
    const f = CRANE_DIMS.foundation;
    const concreteGeos: THREE.BufferGeometry[] = [];

    // Lower wider beveled concrete pad (Y = 0 to 0.34)
    const lowerSlab = makeBeveledSlab(f.lowerSlabWidth, f.lowerSlabHeight, f.lowerSlabDepth, 0.04);
    concreteGeos.push(lowerSlab);

    // Upper concrete plinth block (Y = 0.34 to 0.96)
    const upperPlinth = makeBeveledSlab(
      f.upperPlinthWidth,
      f.upperPlinthHeight,
      f.upperPlinthDepth,
      0.045,
    );
    upperPlinth.translate(0, f.lowerSlabHeight, 0);
    concreteGeos.push(upperPlinth);

    foundationGroup.add(
      createMergedMesh('Foundation_Concrete_Plinth', concreteGeos, materials.concreteFoundation),
    );

    // Anchor plates, flared diagonal base gussets & anchor bolts
    const hw = CRANE_DIMS.mast.width * 0.5;
    const steelBaseGeos: THREE.BufferGeometry[] = [];
    const boltGeos: THREE.BufferGeometry[] = [];
    const corners: [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];

    for (const [sx, sz] of corners) {
      const cx = sx * hw;
      const cz = sz * hw;
      // Primary column baseplate
      steelBaseGeos.push(makePlacedBox(0.56, 0.08, 0.56, cx, f.topY + 0.04, cz));
      // Outer gusset anchor footplate (flared diagonally outward as in reference image)
      const ox = sx * (hw + 0.54);
      const oz = sz * (hw + 0.54);
      steelBaseGeos.push(makePlacedBox(0.42, 0.075, 0.42, ox, f.topY + 0.038, oz));
      // Heavy inclined gusset leg brace
      steelBaseGeos.push(
        makeBoxStrutGeo(
          new THREE.Vector3(ox, f.topY + 0.07, oz),
          new THREE.Vector3(cx, f.topY + 1.05, cz),
          0.16,
          0.16,
        ),
      );
      // Connecting horizontal tie plate between column and outer foot
      steelBaseGeos.push(
        makeBoxStrutGeo(
          new THREE.Vector3(cx, f.topY + 0.07, cz),
          new THREE.Vector3(ox, f.topY + 0.07, oz),
          0.14,
          0.08,
        ),
      );

      // Anchor bolts around both plates
      for (const bx of [-0.18, 0.18]) {
        for (const bz of [-0.18, 0.18]) {
          boltGeos.push(makePlacedCyl(0.026, 0.026, 0.11, 6, cx + bx, f.topY + 0.09, cz + bz));
        }
      }
      boltGeos.push(makePlacedCyl(0.03, 0.03, 0.11, 6, ox, f.topY + 0.09, oz));
    }

    // Side concrete tie-down lugs visible along plinth perimeter
    for (const side of [-1, 1]) {
      for (const offset of [-1.25, 0, 1.25]) {
        boltGeos.push(
          makePlacedBox(0.14, 0.10, 0.06, offset, f.lowerSlabHeight + 0.30, side * (f.upperPlinthDepth * 0.5 + 0.01)),
        );
      }
    }

    foundationGroup.add(
      createMergedMesh('Foundation_Steel_Footings', steelBaseGeos, materials.blueSteel),
    );
    foundationGroup.add(
      createMergedMesh('Foundation_Anchor_Bolts', boltGeos, materials.bareSteel),
    );
  }

  // =========================================================================
  // 2. VERTICAL LATTICE MAST (9 X-BRACED BAYS + BOLTED SPLICE FLANGES)
  // =========================================================================
  const mastGroup = registerAssembly('Vertical_Mast_Assembly', root);
  {
    const m = CRANE_DIMS.mast;
    const totalBays = m.baysBelowPlatform + m.baysAbovePlatform;
    const totalHeight = totalBays * m.bayHeight;
    const hw = m.width * 0.5;

    const columnGeos: THREE.BufferGeometry[] = [];
    const braceGeos: THREE.BufferGeometry[] = [];
    const flangeGeos: THREE.BufferGeometry[] = [];
    const boltGeos: THREE.BufferGeometry[] = [];

    const cornerCoords: [number, number][] = [
      [-hw, -hw],
      [hw, -hw],
      [hw, hw],
      [-hw, hw],
    ];

    // 4 Continuous Main Corner Columns
    for (const [cx, cz] of cornerCoords) {
      columnGeos.push(
        makePlacedBox(m.columnSize, totalHeight, m.columnSize, cx, m.baseY + totalHeight * 0.5, cz),
      );
    }

    // Horizontal frames & X-bracing on all 4 faces per bay
    for (let b = 0; b < totalBays; b++) {
      const y0 = m.baseY + b * m.bayHeight;
      const y1 = y0 + m.bayHeight;

      // 4 faces around the perimeter
      for (let f = 0; f < 4; f++) {
        const [xA, zA] = cornerCoords[f];
        const [xB, zB] = cornerCoords[(f + 1) % 4];
        const pBL = new THREE.Vector3(xA, y0 + 0.08, zA);
        const pBR = new THREE.Vector3(xB, y0 + 0.08, zB);
        const pTL = new THREE.Vector3(xA, y1 - 0.08, zA);
        const pTR = new THREE.Vector3(xB, y1 - 0.08, zB);

        // Top horizontal beam of bay
        braceGeos.push(makeBoxStrutGeo(new THREE.Vector3(xA, y1, zA), new THREE.Vector3(xB, y1, zB), 0.085, 0.085));
        // Bottom horizontal beam on first bay
        if (b === 0) {
          braceGeos.push(makeBoxStrutGeo(new THREE.Vector3(xA, y0 + 0.1, zA), new THREE.Vector3(xB, y0 + 0.1, zB), 0.085, 0.085));
        }

        // Full X-Bracing diagonals (offset slightly along normal by 0.015 so bars interlock cleanly)
        braceGeos.push(makeBoxStrutGeo(pBL, pTR, 0.068, 0.068));
        braceGeos.push(makeBoxStrutGeo(pBR, pTL, 0.068, 0.068));

        // Central X-intersection gusset plate
        const xMid = new THREE.Vector3((xA + xB) * 0.5, (y0 + y1) * 0.5, (zA + zB) * 0.5);
        flangeGeos.push(makePlacedBox(0.14, 0.14, 0.11, xMid.x, xMid.y, xMid.z));
      }

      // Internal horizontal plan bracing every 2nd bay
      if (b % 2 === 1) {
        braceGeos.push(
          makeBoxStrutGeo(
            new THREE.Vector3(-hw, y1, -hw),
            new THREE.Vector3(hw, y1, hw),
            0.055,
            0.055,
          ),
        );
      }

      // Bolted Mast Section Splice Flanges every 2 bays (signature mast detail in reference!)
      if (b > 0 && b % 2 === 0) {
        for (const [cx, cz] of cornerCoords) {
          flangeGeos.push(makePlacedBox(0.25, 0.065, 0.25, cx, y0 - 0.036, cz));
          flangeGeos.push(makePlacedBox(0.25, 0.065, 0.25, cx, y0 + 0.036, cz));
          // 4 protruding hex bolts per column joint
          for (const bx of [-0.095, 0.095]) {
            for (const bz of [-0.095, 0.095]) {
              boltGeos.push(makePlacedCyl(0.018, 0.018, 0.18, 6, cx + bx, y0, cz + bz));
            }
          }
        }
      }
    }

    mastGroup.add(createMergedMesh('Mast_Corner_Columns', columnGeos, materials.blueSteel));
    mastGroup.add(createMergedMesh('Mast_Cross_Bracing', braceGeos, materials.blueSteel));
    mastGroup.add(createMergedMesh('Mast_Splice_Plates', flangeGeos, materials.blueSteelDark));
    mastGroup.add(createMergedMesh('Mast_Joint_Bolts', boltGeos, materials.bareSteel));
  }

  // =========================================================================
  // 3. ACCESS LADDER (LEFT SIDE OF MAST WITH STANDOFF BRACKETS)
  // =========================================================================
  const ladderGroup = registerAssembly('Access_Ladder_Assembly', root);
  {
    const hw = CRANE_DIMS.mast.width * 0.5;
    const ladderX = -(hw + 0.34);
    const ladderZ1 = 0.02;
    const ladderZ2 = 0.50;
    const yStart = CRANE_DIMS.mast.baseY + 3.4 * CRANE_DIMS.mast.bayHeight; // starts cleanly mid-mast as in reference
    const yEnd = CRANE_DIMS.mast.topY + 0.35;
    const ladderLen = yEnd - yStart;

    const railGeos: THREE.BufferGeometry[] = [];
    const rungGeos: THREE.BufferGeometry[] = [];

    // Twin vertical stringer rails
    railGeos.push(makePlacedBox(0.044, ladderLen, 0.044, ladderX, yStart + ladderLen * 0.5, ladderZ1));
    railGeos.push(makePlacedBox(0.044, ladderLen, 0.044, ladderX, yStart + ladderLen * 0.5, ladderZ2));

    // Horizontal rungs every 0.33m
    const rungStep = 0.33;
    for (let y = yStart + 0.2; y < yEnd - 0.1; y += rungStep) {
      rungGeos.push(
        makeCylStrutGeo(
          new THREE.Vector3(ladderX, y, ladderZ1),
          new THREE.Vector3(ladderX, y, ladderZ2),
          0.016,
          8,
        ),
      );
    }

    // Standoff brackets attaching ladder back to -X mast columns every bay
    for (let y = yStart + 0.45; y <= yEnd; y += CRANE_DIMS.mast.bayHeight) {
      railGeos.push(
        makeBoxStrutGeo(
          new THREE.Vector3(ladderX, y, ladderZ1),
          new THREE.Vector3(-hw, y, ladderZ1),
          0.042,
          0.042,
        ),
      );
      railGeos.push(
        makeBoxStrutGeo(
          new THREE.Vector3(ladderX, y, ladderZ2),
          new THREE.Vector3(-hw, y, ladderZ2),
          0.042,
          0.042,
        ),
      );
    }

    ladderGroup.add(createMergedMesh('Ladder_Rails_And_Brackets', railGeos, materials.blueSteel));
    ladderGroup.add(createMergedMesh('Ladder_Rungs', rungGeos, materials.blueSteelDark));
  }

  // =========================================================================
  // 4. MID-MAST MAINTENANCE PLATFORM (WRAP-AROUND BALCONY + KNEE BRACES)
  // =========================================================================
  const midPlatGroup = registerAssembly('Maintenance_Platform_Mid', root);
  {
    const py = CRANE_DIMS.mast.platformY;
    const p = CRANE_DIMS.midPlatform;
    const hw = CRANE_DIMS.mast.width * 0.5;
    const pw = p.width * 0.5;
    const pd = p.depth * 0.5;

    const frameGeos: THREE.BufferGeometry[] = [];
    const deckGeos: THREE.BufferGeometry[] = [];
    const railGeos: THREE.BufferGeometry[] = [];
    const kickGeos: THREE.BufferGeometry[] = [];

    // 4 perimeter walkway deck panels surrounding the central mast opening
    const stripW = pw - hw;
    // Front (+Z) & Back (-Z) full-width strips
    deckGeos.push(makePlacedBox(p.width, p.deckThickness, stripW, 0, py, hw + stripW * 0.5));
    deckGeos.push(makePlacedBox(p.width, p.deckThickness, stripW, 0, py, -(hw + stripW * 0.5)));
    // Left (-X) & Right (+X) side strips
    deckGeos.push(makePlacedBox(stripW, p.deckThickness, CRANE_DIMS.mast.width, -(hw + stripW * 0.5), py, 0));
    deckGeos.push(makePlacedBox(stripW, p.deckThickness, CRANE_DIMS.mast.width, hw + stripW * 0.5, py, 0));

    // Perimeter outer fascia I-beams
    frameGeos.push(makePlacedBox(p.width + 0.08, 0.16, 0.07, 0, py - 0.02, pd));
    frameGeos.push(makePlacedBox(p.width + 0.08, 0.16, 0.07, 0, py - 0.02, -pd));
    frameGeos.push(makePlacedBox(0.07, 0.16, p.depth + 0.08, pw, py - 0.02, 0));
    frameGeos.push(makePlacedBox(0.07, 0.16, p.depth + 0.08, -pw, py - 0.02, 0));

    // 8 diagonal knee-brace struts supporting cantilevered corners down to mast columns
    const kneeCoords: [number, number, number, number][] = [
      [-hw, -hw, -pw + 0.15, -hw],
      [-hw, -hw, -hw, -pd + 0.15],
      [hw, -hw, pw - 0.15, -hw],
      [hw, -hw, hw, -pd + 0.15],
      [hw, hw, pw - 0.15, hw],
      [hw, hw, hw, pd - 0.15],
      [-hw, hw, -pw + 0.15, hw],
      [-hw, hw, -hw, pd - 0.15],
    ];
    for (const [mx, mz, ox, oz] of kneeCoords) {
      frameGeos.push(
        makeBoxStrutGeo(
          new THREE.Vector3(mx, py - 1.15, mz),
          new THREE.Vector3(ox, py - 0.06, oz),
          0.075,
          0.075,
        ),
      );
    }

    // Wrap-around safety guardrails
    const railCorners = [
      new THREE.Vector3(-pw, py + 0.05, -pd),
      new THREE.Vector3(pw, py + 0.05, -pd),
      new THREE.Vector3(pw, py + 0.05, pd),
      new THREE.Vector3(-pw, py + 0.05, pd),
    ];
    addGuardrailSegments(railGeos, kickGeos, railCorners, p.railingHeight, true, 0.85);

    midPlatGroup.add(createMergedMesh('MidPlatform_Support_Frame', frameGeos, materials.blueSteel));
    midPlatGroup.add(createMergedMesh('MidPlatform_Grating_Deck', deckGeos, materials.steelGrating));
    midPlatGroup.add(createMergedMesh('MidPlatform_Guardrails', railGeos, materials.blueSteel));
    midPlatGroup.add(createMergedMesh('MidPlatform_Kickboards', kickGeos, materials.blueSteelDark));
  }

  // =========================================================================
  // 5. SLEWING RING & UPPER SERVICE BALCONY (STATIONARY BASE)
  // =========================================================================
  const slewingGroup = registerAssembly('Slewing_Ring_Assembly', root);
  {
    const s = CRANE_DIMS.slewing;
    const blueGeos: THREE.BufferGeometry[] = [];
    const darkMetalGeos: THREE.BufferGeometry[] = [];
    const bareMetalGeos: THREE.BufferGeometry[] = [];
    const deckGeos: THREE.BufferGeometry[] = [];

    // Upper mast cap transition box
    blueGeos.push(makePlacedBox(1.88, 0.24, 1.88, 0, s.baseY + 0.12, 0));

    // Heavy cylindrical blue slewing support drum/collar
    blueGeos.push(makePlacedCyl(0.86, 0.90, s.collarHeight, 24, 0, s.baseY + 0.24 + s.collarHeight * 0.5, 0));

    // Vertical stiffening gusset ribs around the slewing drum
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rx = Math.cos(ang) * 0.90;
      const rz = Math.sin(ang) * 0.90;
      blueGeos.push(
        makePlacedBox(0.18, s.collarHeight * 0.78, 0.06, rx, s.baseY + 0.24 + s.collarHeight * 0.45, rz, 0, -ang, 0),
      );
    }

    // Compact wrap-around upper service platform directly beneath cabin & counter-jib root
    const spY = s.baseY + 0.36;
    const spW = s.servicePlatformWidth * 0.5;
    const spD = s.servicePlatformDepth * 0.5;
    deckGeos.push(makePlacedBox(s.servicePlatformWidth, 0.09, s.servicePlatformDepth, -0.15, spY, 0.05));
    const railGeos: THREE.BufferGeometry[] = [];
    const kickGeos: THREE.BufferGeometry[] = [];
    const spCorners = [
      new THREE.Vector3(-spW - 0.15, spY + 0.04, -spD + 0.05),
      new THREE.Vector3(spW - 0.15, spY + 0.04, -spD + 0.05),
      new THREE.Vector3(spW - 0.15, spY + 0.04, spD + 0.05),
      new THREE.Vector3(-spW - 0.15, spY + 0.04, spD + 0.05),
    ];
    addGuardrailSegments(railGeos, kickGeos, spCorners, 0.96, true, 0.9);
    blueGeos.push(...railGeos, ...kickGeos);

    // Exposed Machined Slewing Ring Bearing & Ring Gear Teeth
    const ringY = s.baseY + 0.24 + s.collarHeight + s.ringHeight * 0.5;
    darkMetalGeos.push(makePlacedCyl(s.ringRadius, s.ringRadius, s.ringHeight, 32, 0, ringY, 0));
    // Ring gear teeth around slewing bearing
    const teethCount = 28;
    for (let i = 0; i < teethCount; i++) {
      const ang = (i / teethCount) * Math.PI * 2;
      darkMetalGeos.push(
        makePlacedBox(
          0.08,
          s.ringHeight * 0.65,
          0.055,
          Math.cos(ang) * (s.ringRadius + 0.025),
          ringY,
          Math.sin(ang) * (s.ringRadius + 0.025),
          0,
          -ang,
          0,
        ),
      );
    }
    // Slewing flange ring bolts
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      bareMetalGeos.push(
        makePlacedCyl(
          0.022,
          0.022,
          s.ringHeight + 0.12,
          6,
          Math.cos(ang) * (s.ringRadius - 0.08),
          ringY,
          Math.sin(ang) * (s.ringRadius - 0.08),
        ),
      );
    }

    // Electric Slewing Drive Motor & Vertical Gearbox
    darkMetalGeos.push(makePlacedCyl(0.18, 0.18, 0.68, 14, -0.96, ringY - 0.15, -0.55));
    blueGeos.push(makePlacedCyl(0.21, 0.21, 0.42, 14, -0.96, ringY + 0.34, -0.55));

    slewingGroup.add(createMergedMesh('Slewing_Collar_And_Balcony', blueGeos, materials.blueSteel));
    slewingGroup.add(createMergedMesh('Slewing_Deck_Grating', deckGeos, materials.steelGrating));
    slewingGroup.add(createMergedMesh('Slewing_Turntable_Gear', darkMetalGeos, materials.darkSteel));
    slewingGroup.add(createMergedMesh('Slewing_Flange_Bolts', bareMetalGeos, materials.bareSteel));
  }

  // =========================================================================
  // UPPER ROTATING ASSEMBLY (ROTATES AROUND Y FOR SLEWING)
  // =========================================================================
  const upperRotatingGroup = new THREE.Group();
  upperRotatingGroup.name = 'Upper_Rotating_Assembly';
  root.add(upperRotatingGroup);

  // =========================================================================
  // 6. TOWER HEAD / CATHEAD (TAPERED STEEL A-FRAME + CROWN SHEAVE)
  // =========================================================================
  const towerHeadGroup = registerAssembly('Tower_Head_Cathead', upperRotatingGroup);
  {
    const th = CRANE_DIMS.towerHead;
    const blueGeos: THREE.BufferGeometry[] = [];
    const darkBlueGeos: THREE.BufferGeometry[] = [];
    const metalGeos: THREE.BufferGeometry[] = [];
    const darkMetalGeos: THREE.BufferGeometry[] = [];

    // Heavy rotating turntable chassis sitting on top of the slewing ring
    blueGeos.push(makePlacedBox(2.15, 0.56, 1.88, 0.0, th.baseY + 0.28, 0.0));
    darkBlueGeos.push(makePlacedBox(2.25, 0.12, 1.96, 0.0, th.baseY + 0.04, 0.0));

    // 4 Inclined Corner Legs of the Tapered A-Frame Apex
    const bHW = th.baseWidth * 0.5;
    const bHD = th.baseDepth * 0.5;
    const cHW = th.crownWidth * 0.5;
    const cHD = th.crownDepth * 0.5;
    const yBot = th.baseY + 0.48;
    const yTop = th.crownY - 0.42;

    const botCorners = [
      new THREE.Vector3(-bHW, yBot, -bHD),
      new THREE.Vector3(bHW, yBot, -bHD),
      new THREE.Vector3(bHW, yBot, bHD),
      new THREE.Vector3(-bHW, yBot, bHD),
    ];
    const topCorners = [
      new THREE.Vector3(-cHW, yTop, -cHD),
      new THREE.Vector3(cHW, yTop, -cHD),
      new THREE.Vector3(cHW, yTop, cHD),
      new THREE.Vector3(-cHW, yTop, cHD),
    ];

    for (let i = 0; i < 4; i++) {
      blueGeos.push(makeBoxStrutGeo(botCorners[i], topCorners[i], 0.145, 0.145));
    }

    // 4 Tapered Lattice Bays of X-Bracing inside the Tower Head A-Frame
    const headLevels = 4;
    for (let lv = 0; lv < headLevels; lv++) {
      const t0 = lv / headLevels;
      const t1 = (lv + 1) / headLevels;

      for (let f = 0; f < 4; f++) {
        const nextF = (f + 1) % 4;
        const p00 = new THREE.Vector3().lerpVectors(botCorners[f], topCorners[f], t0);
        const p01 = new THREE.Vector3().lerpVectors(botCorners[nextF], topCorners[nextF], t0);
        const p10 = new THREE.Vector3().lerpVectors(botCorners[f], topCorners[f], t1);
        const p11 = new THREE.Vector3().lerpVectors(botCorners[nextF], topCorners[nextF], t1);

        blueGeos.push(makeBoxStrutGeo(p10, p11, 0.072, 0.072));
        blueGeos.push(makeBoxStrutGeo(p00, p11, 0.058, 0.058));
        blueGeos.push(makeBoxStrutGeo(p01, p10, 0.058, 0.058));
      }
    }

    // Top Crown Head Block (Pendant Anchor Clevises + Hoist Sheave Pulley)
    const crownY = th.crownY - 0.12;
    blueGeos.push(makePlacedBox(th.crownWidth + 0.16, 0.62, th.crownDepth + 0.14, 0, crownY, 0));

    // Twin forward & rear heavy steel clevis ear plates for pendant rods
    for (const sz of [-0.36, 0.36]) {
      // Forward clevis lugs (+X)
      darkBlueGeos.push(makePlacedBox(0.36, 0.34, 0.075, 0.48, crownY + 0.08, sz));
      // Rear clevis lugs (-X)
      darkBlueGeos.push(makePlacedBox(0.36, 0.34, 0.075, -0.48, crownY + 0.08, sz));
      // Horizontal anchor pins
      metalGeos.push(makePlacedCyl(0.055, 0.055, 0.22, 12, 0.56, crownY + 0.10, sz, Math.PI / 2, 0, 0));
      metalGeos.push(makePlacedCyl(0.055, 0.055, 0.22, 12, -0.56, crownY + 0.10, sz, Math.PI / 2, 0, 0));
    }

    // Crown top maintenance rail & hoist sheave pulley wheel
    darkMetalGeos.push(makePlacedCyl(0.28, 0.28, 0.12, 20, 0, crownY + 0.32, 0, Math.PI / 2, 0, 0));
    metalGeos.push(makePlacedCyl(0.045, 0.045, 0.45, 10, 0, crownY + 0.32, 0, Math.PI / 2, 0, 0));
    blueGeos.push(makePlacedBox(0.10, 0.34, 0.34, 0, crownY + 0.36, 0.16));
    blueGeos.push(makePlacedBox(0.10, 0.34, 0.34, 0, crownY + 0.36, -0.16));

    // Aviation warning beacon mast at apex
    metalGeos.push(makePlacedCyl(0.02, 0.025, 0.42, 8, -0.18, crownY + 0.52, 0));
    const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), materials.beaconRed);
    beaconMesh.name = 'TowerHead_Aviation_Beacon';
    beaconMesh.position.set(-0.18, crownY + 0.74, 0);
    towerHeadGroup.add(beaconMesh);

    towerHeadGroup.add(createMergedMesh('TowerHead_AFrame_Lattice', blueGeos, materials.blueSteel));
    towerHeadGroup.add(createMergedMesh('TowerHead_Clevis_Plates', darkBlueGeos, materials.blueSteelDark));
    towerHeadGroup.add(createMergedMesh('TowerHead_Anchor_Pins', metalGeos, materials.bareSteel));
    towerHeadGroup.add(createMergedMesh('TowerHead_Crown_Sheave', darkMetalGeos, materials.darkSteel));
  }

  // =========================================================================
  // 7. WHITE OPERATOR CABIN (SCULPTED AERODYNAMIC NOSE + TINTED GLASS + INTERIOR)
  // =========================================================================
  const cabinGroup = registerAssembly('Operator_Cabin_Assembly', upperRotatingGroup);
  {
    const c = CRANE_DIMS.cabin;
    // Sub-group positioned at cabin mount center
    const cabLocal = new THREE.Group();
    cabLocal.name = 'Cabin_Local_Frame';
    cabLocal.position.set(c.centerX, c.baseY, c.centerZ);
    cabinGroup.add(cabLocal);

    // Blue steel cantilevered support beams connecting cabin cleanly to the slewing chassis
    const supportGeos: THREE.BufferGeometry[] = [];
    supportGeos.push(makePlacedBox(1.85, 0.18, 1.38, -0.1, -0.10, 0));
    // Structural outrigger arms back into slewing base (-Z direction)
    supportGeos.push(makePlacedBox(0.24, 0.24, 1.15, -0.65, -0.12, -0.75));
    supportGeos.push(makePlacedBox(0.24, 0.24, 1.15, 0.45, -0.12, -0.75));
    // Angled knee strut under cabin floor
    supportGeos.push(
      makeBoxStrutGeo(
        new THREE.Vector3(-0.35, -0.82, -1.12),
        new THREE.Vector3(-0.15, -0.12, 0.35),
        0.14,
        0.14,
      ),
    );
    cabLocal.add(createMergedMesh('Cabin_Support_Outriggers', supportGeos, materials.blueSteel));

    // Sculpted white cabin shell built with real ExtrudeGeometry matching the reference profile!
    // Profile in X-Y plane:
    // Rear vertical edge at x = -1.22, roof up to y = 2.15, forward upper brow at (x = 1.24, y = 1.72),
    // inward-sloping chin down to (x = 0.78, y = 0.04), flat bottom back to x = -1.22.
    const cabShape = new THREE.Shape();
    cabShape.moveTo(-1.22, 0.04);
    cabShape.lineTo(0.76, 0.04);
    cabShape.quadraticCurveTo(0.92, 0.06, 0.98, 0.22);
    cabShape.lineTo(1.30, 1.50);
    cabShape.quadraticCurveTo(1.33, 1.66, 1.18, 1.78);
    cabShape.lineTo(0.58, 2.14);
    cabShape.lineTo(-1.14, 2.14);
    cabShape.quadraticCurveTo(-1.22, 2.14, -1.22, 2.04);
    cabShape.closePath();

    const shellDepth = c.width - 0.12;
    const shellGeo = new THREE.ExtrudeGeometry(cabShape, {
      depth: shellDepth,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.055,
      bevelSegments: 3,
      curveSegments: 10,
    });
    shellGeo.translate(0, 0, -shellDepth * 0.5);
    const cabinShellMesh = new THREE.Mesh(shellGeo, materials.cabinWhite);
    cabinShellMesh.name = 'Cabin_White_Body_Shell';
    cabinShellMesh.castShadow = true;
    cabinShellMesh.receiveShadow = true;
    cabLocal.add(cabinShellMesh);

    // Dark lower chassis skirt & roof trim cap
    const trimGeos: THREE.BufferGeometry[] = [];
    trimGeos.push(makePlacedBox(2.05, 0.14, c.width * 0.96, -0.22, 0.02, 0));
    // Roof AC / ventilation unit
    trimGeos.push(makePlacedBox(0.68, 0.14, 0.78, -0.62, 2.24, 0));

    // ---- WINDOW ASSEMBLIES (MATCHING REFERENCE EXACTLY!) ----
    // 1. Front panoramic angled windshield (+X sloped face from (0.98, 0.22) up to (1.30, 1.50))
    // Outward normal of this slope points along (+1.28, -0.32), so tilt around Z is +atan2(dx, dy)!
    const frontGlassGeos: THREE.BufferGeometry[] = [];
    const frontDx = 1.30 - 0.98;
    const frontDy = 1.50 - 0.22;
    const frontWinAngle = -Math.atan2(frontDx, frontDy); // leans top forward toward +X cleanly!
    const winCenterX = 1.155;
    const winCenterY = 0.89;
    // Rubber surround bezel flush on front windshield face
    trimGeos.push(
      makePlacedBox(0.06, 1.24, c.width * 0.82, winCenterX + 0.032, winCenterY - 0.008, 0, 0, 0, frontWinAngle),
    );
    frontGlassGeos.push(
      makePlacedBox(0.04, 1.12, c.width * 0.72, winCenterX + 0.056, winCenterY - 0.014, 0, 0, 0, frontWinAngle),
    );

    // 2. Outer (+Z) Side Windows (signature two-pane layout: vertical rear window + white pillar + shaped front panoramic window!)
    const sideZ = c.width * 0.5 + 0.004;
    // Rear vertical side window bezel + glass
    trimGeos.push(makePlacedBox(0.58, 1.24, 0.05, -0.74, 1.26, sideZ - 0.01));
    frontGlassGeos.push(makePlacedBox(0.48, 1.12, 0.055, -0.74, 1.26, sideZ + 0.008));

    // Large shaped front-side panoramic window (ExtrudeGeometry matching the slanted nose!)
    const sidePanShape = new THREE.Shape();
    sidePanShape.moveTo(-0.24, 0.42);
    sidePanShape.lineTo(0.76, 0.42);
    sidePanShape.lineTo(1.08, 1.54);
    sidePanShape.lineTo(0.54, 1.88);
    sidePanShape.lineTo(-0.24, 1.88);
    sidePanShape.closePath();

    const sideBezelGeo = prepGeo(
      new THREE.ExtrudeGeometry(sidePanShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.035, bevelSegments: 2 }),
    );
    sideBezelGeo.translate(0, 0, sideZ - 0.025);
    trimGeos.push(sideBezelGeo);

    const sideGlassGeo = prepGeo(
      new THREE.ExtrudeGeometry(sidePanShape, { depth: 0.045, bevelEnabled: false }),
    );
    sideGlassGeo.translate(0, 0, sideZ - 0.005);
    frontGlassGeos.push(sideGlassGeo);

    // 3. Inner (-Z) Side Door & Window (complete 360° CAD modeling!)
    const innerZ = -(c.width * 0.5 + 0.004);
    trimGeos.push(makePlacedBox(0.84, 1.72, 0.04, -0.58, 1.06, innerZ + 0.008)); // Door frame seam
    trimGeos.push(makePlacedBox(0.62, 0.92, 0.05, -0.58, 1.38, innerZ - 0.006)); // Door window gasket
    frontGlassGeos.push(makePlacedBox(0.52, 0.80, 0.055, -0.58, 1.38, innerZ - 0.014)); // Door window glass
    // Front inner side window
    const innerFrontGlass = sideGlassGeo.clone();
    innerFrontGlass.translate(0, 0, -(sideZ * 2 + 0.025));
    frontGlassGeos.push(innerFrontGlass);
    const innerFrontBezel = sideBezelGeo.clone();
    innerFrontBezel.translate(0, 0, -(sideZ * 2 - 0.005));
    trimGeos.push(innerFrontBezel);

    // Door handle & windshield wiper aligned to front slope
    const bareCabGeos: THREE.BufferGeometry[] = [];
    bareCabGeos.push(makePlacedBox(0.18, 0.045, 0.06, -0.26, 0.96, innerZ - 0.04)); // Door handle
    bareCabGeos.push(makePlacedBox(0.024, 0.54, 0.024, 1.225, 0.86, 0.04, 0, 0, frontWinAngle)); // Wiper

    // ---- REALISTIC INTERIOR DEPTH (Operator seat, twin joystick consoles, front dash) ----
    const interiorGeos: THREE.BufferGeometry[] = [];
    // Seat base pedestal & cushion
    interiorGeos.push(makePlacedBox(0.52, 0.14, 0.50, -0.25, 0.56, 0));
    interiorGeos.push(makePlacedBox(0.14, 0.68, 0.48, -0.48, 0.94, 0, 0, 0, 0.14)); // Backrest
    interiorGeos.push(makePlacedBox(0.12, 0.22, 0.26, -0.54, 1.38, 0)); // Headrest
    // Twin joystick control armrest pods
    interiorGeos.push(makePlacedBox(0.56, 0.34, 0.16, -0.04, 0.72, 0.36));
    interiorGeos.push(makePlacedBox(0.56, 0.34, 0.16, -0.04, 0.72, -0.36));
    // Front instrument dashboard
    interiorGeos.push(makePlacedBox(0.36, 0.42, 0.86, 0.62, 0.46, 0, 0, 0, -0.25));

    cabLocal.add(createMergedMesh('Cabin_Window_Frames_And_Trim', trimGeos, materials.rubberTrim));
    const glassMesh = createMergedMesh('Cabin_Tinted_Glass_Windows', frontGlassGeos, materials.cabinGlass, false, false);
    glassMesh.renderOrder = 4;
    cabLocal.add(glassMesh);
    cabLocal.add(createMergedMesh('Cabin_Interior_Console', interiorGeos, materials.cabinInterior, false, true));
    cabLocal.add(createMergedMesh('Cabin_Hardware_Details', bareCabGeos, materials.bareSteel, false, false));
  }

  // =========================================================================
  // 8. COUNTER-JIB (LEFT-FACING BOOM, WINCH MACHINERY, WALKWAY & RAILINGS)
  // =========================================================================
  const counterJibGroup = registerAssembly('Counter_Jib_Assembly', upperRotatingGroup);
  {
    const cj = CRANE_DIMS.counterJib;
    const xStart = cj.rootX;
    const xEnd = cj.rootX - cj.length; // -10.77
    const hw = cj.width * 0.5;
    const yBeam = cj.rootY;

    const beamGeos: THREE.BufferGeometry[] = [];
    const darkBlueGeos: THREE.BufferGeometry[] = [];
    const gratingGeos: THREE.BufferGeometry[] = [];
    const railGeos: THREE.BufferGeometry[] = [];
    const kickGeos: THREE.BufferGeometry[] = [];
    const winchMetalGeos: THREE.BufferGeometry[] = [];

    // Twin heavy longitudinal blue side box/I-beams running left from tower head
    for (const sz of [-hw, hw]) {
      // Main web
      beamGeos.push(makePlacedBox(cj.length, cj.beamHeight, 0.14, (xStart + xEnd) * 0.5, yBeam, sz));
      // Top & bottom flanges for authentic I-beam profile
      beamGeos.push(makePlacedBox(cj.length, 0.065, 0.24, (xStart + xEnd) * 0.5, yBeam + cj.beamHeight * 0.5, sz));
      beamGeos.push(makePlacedBox(cj.length, 0.065, 0.24, (xStart + xEnd) * 0.5, yBeam - cj.beamHeight * 0.5, sz));
    }

    // End cap beam + transverse cross-beams along the counter-jib
    beamGeos.push(makePlacedBox(0.22, cj.beamHeight, cj.width + 0.18, xEnd, yBeam, 0));
    const crossCount = 8;
    for (let i = 0; i <= crossCount; i++) {
      const cx = THREE.MathUtils.lerp(xStart, xEnd, i / crossCount);
      beamGeos.push(makePlacedBox(0.12, 0.28, cj.width, cx, yBeam - 0.08, 0));
      if (i < crossCount) {
        const nextX = THREE.MathUtils.lerp(xStart, xEnd, (i + 1) / crossCount);
        beamGeos.push(
          makeBoxStrutGeo(
            new THREE.Vector3(cx, yBeam - 0.16, -hw),
            new THREE.Vector3(nextX, yBeam - 0.16, hw),
            0.06,
            0.06,
          ),
        );
      }
    }

    // Steel grating maintenance walkway along the full top deck of the counter-jib
    gratingGeos.push(makePlacedBox(cj.length - 0.25, 0.06, cj.width - 0.12, (xStart + xEnd) * 0.5, yBeam + cj.beamHeight * 0.5 + 0.04, 0));

    // Hoist Winch Machinery Cabinet near tower head (prominent blue box in reference!)
    const winchX = xStart - 1.25;
    const winchW = 1.95;
    const winchH = 1.24;
    const winchD = cj.width - 0.08;
    const deckTopY = yBeam + cj.beamHeight * 0.5 + 0.06;
    beamGeos.push(makePlacedBox(winchW, winchH, winchD, winchX, deckTopY + winchH * 0.5, 0));
    // Louvered inspection panel & cooling vents on winch cabinet
    darkBlueGeos.push(makePlacedBox(winchW * 0.65, winchH * 0.62, winchD + 0.04, winchX, deckTopY + winchH * 0.52, 0));
    // Exposed cable hoist drum & motor gearbox adjacent to winch housing
    winchMetalGeos.push(
      makePlacedCyl(0.36, 0.36, 0.72, 18, winchX - winchW * 0.5 - 0.42, deckTopY + 0.44, 0, Math.PI / 2, 0, 0),
    );
    winchMetalGeos.push(
      makePlacedCyl(0.22, 0.22, 0.54, 14, winchX - winchW * 0.5 - 0.42, deckTopY + 0.44, 0.58, Math.PI / 2, 0, 0),
    );

    // Reinforced Pendant Anchor Brackets on both sides of the counter-jib
    for (const sz of [-hw, hw]) {
      darkBlueGeos.push(makePlacedBox(0.52, 0.42, 0.14, cj.pendantAnchorX, deckTopY + 0.20, sz));
    }

    // Full Maintenance Walkway Safety Guardrails (extending left from winch cabinet to end)
    const railStartX = winchX - winchW * 0.5;
    const railPoints = [
      new THREE.Vector3(railStartX, deckTopY, -hw - 0.04),
      new THREE.Vector3(xEnd - 0.04, deckTopY, -hw - 0.04),
      new THREE.Vector3(xEnd - 0.04, deckTopY, hw + 0.04),
      new THREE.Vector3(railStartX, deckTopY, hw + 0.04),
    ];
    addGuardrailSegments(railGeos, kickGeos, railPoints, cj.railingHeight, false, 1.05);

    // Raised ballast loading guardrail frame at far left end (exact match to reference!)
    const endCageStartX = xEnd + 2.65;
    const endCagePoints = [
      new THREE.Vector3(endCageStartX, deckTopY + 0.22, -hw - 0.08),
      new THREE.Vector3(xEnd - 0.08, deckTopY + 0.22, -hw - 0.08),
      new THREE.Vector3(xEnd - 0.08, deckTopY + 0.22, hw + 0.08),
      new THREE.Vector3(endCageStartX, deckTopY + 0.22, hw + 0.08),
    ];
    addGuardrailSegments(railGeos, kickGeos, endCagePoints, cj.railingHeight * 0.92, false, 1.15);

    counterJibGroup.add(createMergedMesh('CounterJib_Main_Girders_And_Winch', beamGeos, materials.blueSteel));
    counterJibGroup.add(createMergedMesh('CounterJib_Brackets_And_Vents', darkBlueGeos, materials.blueSteelDark));
    counterJibGroup.add(createMergedMesh('CounterJib_Walkway_Grating', gratingGeos, materials.steelGrating));
    counterJibGroup.add(createMergedMesh('CounterJib_Guardrails', railGeos, materials.blueSteel));
    counterJibGroup.add(createMergedMesh('CounterJib_Kickboards', kickGeos, materials.blueSteelDark));
    counterJibGroup.add(createMergedMesh('CounterJib_Winch_Drum', winchMetalGeos, materials.darkSteel));
  }

  // =========================================================================
  // 9. CONCRETE COUNTERWEIGHT BALLAST BLOCKS (4 VERTICAL PRECAST SLABS)
  // =========================================================================
  const ballastGroup = registerAssembly('Counterweight_Ballast_Blocks', upperRotatingGroup);
  {
    const cj = CRANE_DIMS.counterJib;
    const xEnd = cj.rootX - cj.length;
    const totalBallastSpan =
      cj.ballastCount * cj.ballastBlockWidth + (cj.ballastCount - 1) * cj.ballastGap;
    const startX = xEnd + 0.36 + cj.ballastBlockWidth * 0.5;
    const topY = cj.rootY - cj.beamHeight * 0.5 - 0.03;

    const cradleGeos: THREE.BufferGeometry[] = [];
    const lugGeos: THREE.BufferGeometry[] = [];

    // Blue steel ballast retainer frame rails under the counter-jib
    cradleGeos.push(
      makePlacedBox(totalBallastSpan + 0.24, 0.14, 0.14, startX + (totalBallastSpan - cj.ballastBlockWidth) * 0.5, topY + 0.04, cj.ballastBlockDepth * 0.5 + 0.04),
    );
    cradleGeos.push(
      makePlacedBox(totalBallastSpan + 0.24, 0.14, 0.14, startX + (totalBallastSpan - cj.ballastBlockWidth) * 0.5, topY + 0.04, -(cj.ballastBlockDepth * 0.5 + 0.04)),
    );

    // 4 Separate Named Concrete Ballast Slabs (individual meshes for CAD inspection!)
    for (let i = 0; i < cj.ballastCount; i++) {
      const bx = startX + i * (cj.ballastBlockWidth + cj.ballastGap);
      const blockGeo = makeBeveledSlab(
        cj.ballastBlockWidth,
        cj.ballastBlockHeight,
        cj.ballastBlockDepth,
        0.025,
      );
      blockGeo.translate(bx, topY - cj.ballastBlockHeight, 0);

      const blockMesh = new THREE.Mesh(blockGeo, materials.concrete);
      blockMesh.name = `Counterweight_Concrete_Slab_${i + 1}`;
      blockMesh.castShadow = true;
      blockMesh.receiveShadow = true;
      ballastGroup.add(blockMesh);

      // Steel hanging hooks / lifting lugs pinning each concrete block into the counter-jib frame
      for (const sz of [-0.62, 0.62]) {
        lugGeos.push(makePlacedBox(0.14, 0.28, 0.08, bx, topY + 0.08, sz));
      }
      // Subtle dark recessed steel seam bar between concrete slabs for crisp slab separation
      if (i < cj.ballastCount - 1) {
        const gapX = bx + (cj.ballastBlockWidth + cj.ballastGap) * 0.5;
        cradleGeos.push(
          makePlacedBox(0.02, cj.ballastBlockHeight * 0.96, cj.ballastBlockDepth * 0.96, gapX, topY - cj.ballastBlockHeight * 0.5, 0),
        );
      }
    }

    ballastGroup.add(createMergedMesh('Counterweight_Steel_Cradle', cradleGeos, materials.blueSteelDark));
    ballastGroup.add(createMergedMesh('Counterweight_Lifting_Lugs', lugGeos, materials.bareSteel));
  }

  // =========================================================================
  // 10. MAIN JIB (UPWARD-SLOPING 7.5° TRIANGULAR LATTICE BOOM)
  // =========================================================================
  const mainJibGroup = registerAssembly('Main_Jib_Truss_Assembly', upperRotatingGroup);
  {
    const jb = CRANE_DIMS.mainJib;
    const jibPivot = new THREE.Group();
    jibPivot.name = 'MainJib_Sloped_Pivot';
    jibPivot.position.set(jb.rootX, jb.rootY, 0);
    jibPivot.rotation.z = degToRad(jb.pitchDeg);
    mainJibGroup.add(jibPivot);

    const chordGeos: THREE.BufferGeometry[] = [];
    const webGeos: THREE.BufferGeometry[] = [];
    const spliceGeos: THREE.BufferGeometry[] = [];
    const pulleyGeos: THREE.BufferGeometry[] = [];

    const halfZ = jb.lowerChordSpacing * 0.5;
    const bayLen = jb.length / jb.bayCount;

    // 2 Continuous Lower Trolley-Rail Chords (box/I-rail beams along +X_local)
    for (const sz of [-halfZ, halfZ]) {
      chordGeos.push(makePlacedBox(jb.length + 0.35, 0.135, 0.125, jb.length * 0.5, 0, sz));
      // Lower flange lip where trolley wheels track cleanly
      chordGeos.push(makePlacedBox(jb.length + 0.35, 0.035, 0.175, jb.length * 0.5, -0.055, sz));
    }

    // 1 Continuous Upper Apex Chord (starts at bay 0.5 transition so root tapers into tower head!)
    const upperStartX = bayLen * 0.45;
    const upperLen = jb.length - upperStartX;
    chordGeos.push(
      makePlacedBox(upperLen, 0.138, 0.138, upperStartX + upperLen * 0.5, jb.trussHeight, 0),
    );

    // Reinforced Root Transition Struts connecting sloped jib base cleanly into Tower Head A-frame
    for (const sz of [-halfZ, halfZ]) {
      // Lower root pin lugs
      spliceGeos.push(makePlacedBox(0.38, 0.24, 0.16, -0.14, 0, sz));
      // Diagonal root struts from lower root node up to upper chord start
      chordGeos.push(
        makeBoxStrutGeo(
          new THREE.Vector3(-0.08, 0, sz),
          new THREE.Vector3(upperStartX, jb.trussHeight, 0),
          0.115,
          0.115,
        ),
      );
    }

    // 17 Crisp Triangular Warren Truss Bays!
    for (let i = 0; i < jb.bayCount; i++) {
      const x0 = i * bayLen;
      const x1 = (i + 1) * bayLen;
      const xMid = (x0 + x1) * 0.5;

      // Bottom horizontal cross-tie connecting +Z and -Z lower chords
      webGeos.push(
        makeBoxStrutGeo(
          new THREE.Vector3(x0, 0, -halfZ),
          new THREE.Vector3(x0, 0, halfZ),
          0.072,
          0.072,
        ),
      );

      // Bottom horizontal wind-bracing diagonal between lower chords
      webGeos.push(
        makeBoxStrutGeo(
          new THREE.Vector3(x0, 0, i % 2 === 0 ? -halfZ : halfZ),
          new THREE.Vector3(x1, 0, i % 2 === 0 ? halfZ : -halfZ),
          0.048,
          0.048,
        ),
      );

      // Inclined Side Plane Warren V-Diagonals on BOTH +Z and -Z faces
      const apexX = i === 0 ? Math.max(upperStartX, xMid) : xMid;
      const topNode = new THREE.Vector3(apexX, jb.trussHeight, 0);

      for (const sz of [-halfZ, halfZ]) {
        const botLeft = new THREE.Vector3(x0, 0, sz);
        const botRight = new THREE.Vector3(x1, 0, sz);

        if (i > 0) {
          webGeos.push(makeBoxStrutGeo(botLeft, topNode, 0.068, 0.068));
        }
        webGeos.push(makeBoxStrutGeo(botRight, topNode, 0.068, 0.068));
      }

      // Bolted Jib Section Splice Pins every 4 bays
      if (i > 0 && i % 4 === 0) {
        spliceGeos.push(makePlacedCyl(0.048, 0.048, 0.24, 10, x0, jb.trussHeight, 0, Math.PI / 2, 0, 0));
        for (const sz of [-halfZ, halfZ]) {
          spliceGeos.push(makePlacedCyl(0.044, 0.044, 0.24, 10, x0, 0, sz, Math.PI / 2, 0, 0));
        }
      }
    }

    // Final cross-tie at the tip
    webGeos.push(
      makeBoxStrutGeo(
        new THREE.Vector3(jb.length, 0, -halfZ),
        new THREE.Vector3(jb.length, 0, halfZ),
        0.085,
        0.085,
      ),
    );

    // Reinforced Pendant Anchor Clevis Yoke mounted on upper chord (at ~70.6% jib length!)
    const pendantDist = jb.length * jb.pendantAnchorRatio;
    chordGeos.push(makePlacedBox(0.58, 0.34, 0.36, pendantDist, jb.trussHeight + 0.16, 0));
    spliceGeos.push(makePlacedCyl(0.058, 0.058, 0.56, 12, pendantDist, jb.trussHeight + 0.22, 0, Math.PI / 2, 0, 0));

    // Detailed Jib Tip End Nose Assembly + Trolley Return Sheave Pulley
    const tipX = jb.length;
    for (const sz of [-halfZ, halfZ]) {
      // Sloped end cap struts from upper apex down to nose tip
      chordGeos.push(
        makeBoxStrutGeo(
          new THREE.Vector3(tipX - 0.18, jb.trussHeight, 0),
          new THREE.Vector3(tipX + 0.62, 0.06, sz * 0.65),
          0.082,
          0.082,
        ),
      );
      chordGeos.push(
        makeBoxStrutGeo(
          new THREE.Vector3(tipX, 0, sz),
          new THREE.Vector3(tipX + 0.62, 0.06, sz * 0.65),
          0.082,
          0.082,
        ),
      );
    }
    // End bumper bar & sheave housing
    chordGeos.push(makePlacedBox(0.14, 0.26, jb.lowerChordSpacing * 0.72, tipX + 0.62, 0.06, 0));
    pulleyGeos.push(makePlacedCyl(0.22, 0.22, 0.10, 18, tipX + 0.45, 0.06, 0, Math.PI / 2, 0, 0));
    spliceGeos.push(makePlacedCyl(0.036, 0.036, 0.34, 10, tipX + 0.45, 0.06, 0, Math.PI / 2, 0, 0));

    jibPivot.add(createMergedMesh('MainJib_Primary_Chords', chordGeos, materials.blueSteel));
    jibPivot.add(createMergedMesh('MainJib_Lattice_Web_Struts', webGeos, materials.blueSteel));
    jibPivot.add(createMergedMesh('MainJib_Splice_Pins', spliceGeos, materials.bareSteel));
    jibPivot.add(createMergedMesh('MainJib_Tip_Sheave', pulleyGeos, materials.darkSteel));
  }

  // =========================================================================
  // 11. PENDANT TENSION CABLES & TURNBUCKLE COUPLERS (FORWARD & REAR)
  // =========================================================================
  const pendantGroup = registerAssembly('Pendant_Tension_Cables', upperRotatingGroup);
  {
    const th = CRANE_DIMS.towerHead;
    const jb = CRANE_DIMS.mainJib;
    const cj = CRANE_DIMS.counterJib;
    const crownPinY = th.crownY - 0.02;

    const rodGeos: THREE.BufferGeometry[] = [];
    const couplerGeos: THREE.BufferGeometry[] = [];
    const wireGeos: THREE.BufferGeometry[] = [];

    // Forward pendant target point on sloped main jib upper chord
    const fwdAnchor = getJibLocalPoint(
      jb.length * jb.pendantAnchorRatio,
      jb.trussHeight + 0.22,
      0,
    );

    // Twin forward high-tensile steel tie-bars (blue painted steel bars with machined couplers!)
    for (const sz of [-0.36, 0.36]) {
      const pStart = new THREE.Vector3(0.56, crownPinY, sz);
      const pEnd = new THREE.Vector3(fwdAnchor.x, fwdAnchor.y, sz * 0.48);
      rodGeos.push(makeCylStrutGeo(pStart, pEnd, 0.044, 10));

      // Mid-span clevis turnbuckle coupler (distinctive thickened joint visible in reference!)
      const pMid1 = new THREE.Vector3().lerpVectors(pStart, pEnd, 0.47);
      const pMid2 = new THREE.Vector3().lerpVectors(pStart, pEnd, 0.51);
      couplerGeos.push(makeCylStrutGeo(pMid1, pMid2, 0.072, 10));
    }

    // Twin rear counter-jib tension tie-bars from crown to counter-jib anchor lugs
    const cjDeckY = cj.rootY + cj.beamHeight * 0.5 + 0.26;
    const cjHW = cj.width * 0.5;
    for (const side of [-1, 1]) {
      const pStart = new THREE.Vector3(-0.56, crownPinY, side * 0.36);
      const pEnd = new THREE.Vector3(cj.pendantAnchorX, cjDeckY, side * cjHW);
      rodGeos.push(makeCylStrutGeo(pStart, pEnd, 0.044, 10));

      const pMid1 = new THREE.Vector3().lerpVectors(pStart, pEnd, 0.48);
      const pMid2 = new THREE.Vector3().lerpVectors(pStart, pEnd, 0.53);
      couplerGeos.push(makeCylStrutGeo(pMid1, pMid2, 0.070, 10));
    }

    // Hoist & Trolley haulage wire ropes along winch -> crown -> jib tip
    const winchDrumTop = new THREE.Vector3(cj.rootX - 2.65, cj.rootY + 0.96, 0);
    const crownSheaveTop = new THREE.Vector3(0, th.crownY + 0.44, 0);
    const jibTipSheave = getJibLocalPoint(jb.length + 0.45, 0.06, 0);
    const jibRootSheave = getJibLocalPoint(0.25, 0.14, 0);

    wireGeos.push(makeCylStrutGeo(winchDrumTop, crownSheaveTop, 0.018, 6));
    wireGeos.push(makeCylStrutGeo(crownSheaveTop, new THREE.Vector3(jibRootSheave.x, jibRootSheave.y + 0.3, 0), 0.018, 6));
    wireGeos.push(
      makeCylStrutGeo(
        new THREE.Vector3(jibRootSheave.x, jibRootSheave.y, 0.18),
        new THREE.Vector3(jibTipSheave.x, jibTipSheave.y, 0.18),
        0.014,
        6,
      ),
    );
    wireGeos.push(
      makeCylStrutGeo(
        new THREE.Vector3(jibRootSheave.x, jibRootSheave.y, -0.18),
        new THREE.Vector3(jibTipSheave.x, jibTipSheave.y, -0.18),
        0.014,
        6,
      ),
    );

    pendantGroup.add(createMergedMesh('Pendant_Tension_TieBars', rodGeos, materials.blueSteel));
    pendantGroup.add(createMergedMesh('Pendant_Turnbuckle_Couplers', couplerGeos, materials.blueSteelDark));
    pendantGroup.add(createMergedMesh('Hoist_Haulage_Wire_Ropes', wireGeos, materials.wireRope));
  }

  // =========================================================================
  // 12. HOIST TROLLEY CARRIAGE (SLOPED RAIL-MOUNTED TRAVELING TROLLEY)
  // =========================================================================
  const trolleyGroup = registerAssembly('Hoist_Trolley_Assembly', upperRotatingGroup);
  {
    const jb = CRANE_DIMS.mainJib;
    const halfZ = jb.lowerChordSpacing * 0.5;
    const trolleyBody = new THREE.Group();
    trolleyBody.name = 'Trolley_Sloped_Carriage';
    trolleyBody.rotation.z = degToRad(jb.pitchDeg);
    trolleyGroup.add(trolleyBody);

    const frameGeos: THREE.BufferGeometry[] = [];
    const rollerGeos: THREE.BufferGeometry[] = [];
    const sheaveGeos: THREE.BufferGeometry[] = [];

    // Outer blue steel side carriage frames straddling both lower chords
    for (const sz of [-halfZ - 0.12, halfZ + 0.12]) {
      frameGeos.push(makePlacedBox(1.52, 0.24, 0.10, 0, -0.12, sz));
    }
    // Cross-beams tying the trolley chassis underneath the rails
    frameGeos.push(makePlacedBox(0.24, 0.22, jb.lowerChordSpacing + 0.34, -0.56, -0.26, 0));
    frameGeos.push(makePlacedBox(0.24, 0.22, jb.lowerChordSpacing + 0.34, 0.56, -0.26, 0));
    frameGeos.push(makePlacedBox(1.32, 0.14, jb.lowerChordSpacing - 0.14, 0, -0.34, 0));

    // Underslung pulley cheek brackets
    for (const sx of [-CRANE_DIMS.hoist.cableSpreadX * 0.5, CRANE_DIMS.hoist.cableSpreadX * 0.5]) {
      frameGeos.push(makePlacedBox(0.32, 0.42, 0.07, sx, -0.46, 0.14));
      frameGeos.push(makePlacedBox(0.32, 0.42, 0.07, sx, -0.46, -0.14));
      // Grooved steel hoist pulley wheel
      sheaveGeos.push(makePlacedCyl(0.18, 0.18, 0.10, 18, sx, -0.50, 0, Math.PI / 2, 0, 0));
      rollerGeos.push(makePlacedCyl(0.038, 0.038, 0.38, 10, sx, -0.50, 0, Math.PI / 2, 0, 0));
    }

    // 4 Flanged steel guide rollers riding directly on top of the lower jib rails
    for (const sx of [-0.52, 0.52]) {
      for (const sz of [-halfZ, halfZ]) {
        rollerGeos.push(makePlacedCyl(0.12, 0.12, 0.11, 16, sx, 0.12, sz, Math.PI / 2, 0, 0));
        rollerGeos.push(makePlacedCyl(0.15, 0.15, 0.025, 16, sx, 0.12, sz + 0.06, Math.PI / 2, 0, 0));
        rollerGeos.push(makePlacedCyl(0.15, 0.15, 0.025, 16, sx, 0.12, sz - 0.06, Math.PI / 2, 0, 0));
      }
    }

    trolleyBody.add(createMergedMesh('Trolley_Carriage_Frame', frameGeos, materials.blueSteel));
    trolleyBody.add(createMergedMesh('Trolley_Guide_Rollers', rollerGeos, materials.bareSteel));
    trolleyBody.add(createMergedMesh('Trolley_Hoist_Sheaves', sheaveGeos, materials.darkSteel));
  }

  // =========================================================================
  // 13. VERTICAL HOIST CABLES, HAZARD HOOK BLOCK & FORGED LIFTING HOOK
  // =========================================================================
  const hoistDropGroup = registerAssembly('Hoist_Cables_And_Hook_Block', upperRotatingGroup);
  const cableGeo = new THREE.CylinderGeometry(0.028, 0.028, 1.0, 10);
  // Shift cable origin to top (Y = 0 down to Y = -1) so scaling Y extends purely downward!
  cableGeo.translate(0, -0.5, 0);

  const leftCableMesh = new THREE.Mesh(cableGeo, materials.wireRope);
  leftCableMesh.name = 'Hoist_Vertical_Cable_Left';
  leftCableMesh.castShadow = true;
  leftCableMesh.position.set(-CRANE_DIMS.hoist.cableSpreadX * 0.5, 0, 0);
  hoistDropGroup.add(leftCableMesh);

  const rightCableMesh = new THREE.Mesh(cableGeo.clone(), materials.wireRope);
  rightCableMesh.name = 'Hoist_Vertical_Cable_Right';
  rightCableMesh.castShadow = true;
  rightCableMesh.position.set(CRANE_DIMS.hoist.cableSpreadX * 0.5, 0, 0);
  hoistDropGroup.add(rightCableMesh);

  // Hook Block & Forged Hook Sub-Assembly (origin at top of hook block!)
  const hookAssemblyGroup = new THREE.Group();
  hookAssemblyGroup.name = 'Hook_Block_Assembly';
  hoistDropGroup.add(hookAssemblyGroup);
  {
    const hbH = CRANE_DIMS.hoist.hookBlockHeight; // 1.22m

    // Signature chamfered diamond/shield-shaped hook block body (matches reference silhouette!)
    const shieldShape = new THREE.Shape();
    shieldShape.moveTo(-0.36, 0.0);
    shieldShape.lineTo(0.36, 0.0);
    shieldShape.lineTo(0.56, -0.26);
    shieldShape.lineTo(0.54, -0.56);
    shieldShape.lineTo(0.22, -hbH);
    shieldShape.lineTo(-0.22, -hbH);
    shieldShape.lineTo(-0.54, -0.56);
    shieldShape.lineTo(-0.56, -0.26);
    shieldShape.closePath();

    // Front & back hazard-striped cheek plates
    const cheekDepth = 0.065;
    const cheekGeoFront = new THREE.ExtrudeGeometry(shieldShape, {
      depth: cheekDepth,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 2,
    });
    applyPlanarXYUVs(cheekGeoFront);
    cheekGeoFront.translate(0, 0, 0.13);

    const cheekGeoBack = cheekGeoFront.clone();
    cheekGeoBack.translate(0, 0, -(0.26 + cheekDepth));

    const hazardCheeks = createMergedMesh(
      'HookBlock_Hazard_Cheek_Plates',
      [prepGeo(cheekGeoFront), prepGeo(cheekGeoBack)],
      materials.hazardStripes,
    );
    hookAssemblyGroup.add(hazardCheeks);

    // Center structural housing core (safety yellow side spacer housing)
    const coreGeo = new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.25,
      bevelEnabled: false,
    });
    coreGeo.scale(0.95, 0.96, 1);
    coreGeo.translate(0, -0.02, -0.125);
    const coreMesh = new THREE.Mesh(coreGeo, materials.hazardYellow);
    coreMesh.name = 'HookBlock_Housing_Core';
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;
    hookAssemblyGroup.add(coreMesh);

    // Exposed twin upper pulley sheaves, heavy center axle bolt pins, & swivel collar
    const darkHookParts: THREE.BufferGeometry[] = [];
    const bareHookParts: THREE.BufferGeometry[] = [];

    // Twin sheaves recessed at top shoulders where vertical cables enter
    darkHookParts.push(makePlacedCyl(0.21, 0.21, 0.11, 18, -0.25, -0.26, 0, Math.PI / 2, 0, 0));
    darkHookParts.push(makePlacedCyl(0.21, 0.21, 0.11, 18, 0.25, -0.26, 0, Math.PI / 2, 0, 0));

    // Heavy machined central sheave axle pins protruding through cheek plates
    bareHookParts.push(makePlacedCyl(0.085, 0.085, 0.48, 12, -0.24, -0.32, 0, Math.PI / 2, 0, 0));
    bareHookParts.push(makePlacedCyl(0.085, 0.085, 0.48, 12, 0.24, -0.32, 0, Math.PI / 2, 0, 0));
    bareHookParts.push(makePlacedCyl(0.065, 0.065, 0.46, 12, 0, -0.82, 0, Math.PI / 2, 0, 0));

    // Bottom swivel trunnion thrust collar
    darkHookParts.push(makePlacedCyl(0.14, 0.16, 0.18, 16, 0, -hbH - 0.06, 0));
    bareHookParts.push(makePlacedCyl(0.095, 0.095, 0.14, 14, 0, -hbH - 0.18, 0));

    hookAssemblyGroup.add(createMergedMesh('HookBlock_Pulley_Sheaves', darkHookParts, materials.darkSteel));
    hookAssemblyGroup.add(createMergedMesh('HookBlock_Axle_Pins', bareHookParts, materials.bareSteel));

    // Sculpted 3D Forged Metallic Lifting Hook
    const forgedHookGeo = buildForgedHookGeometry();
    const forgedHookMesh = new THREE.Mesh(forgedHookGeo, materials.forgedHookSteel);
    forgedHookMesh.name = 'Forged_Metallic_Lifting_Hook';
    forgedHookMesh.position.set(0, -hbH - 0.18, 0);
    forgedHookMesh.castShadow = true;
    forgedHookMesh.receiveShadow = true;
    hookAssemblyGroup.add(forgedHookMesh);

    // Spring-loaded Steel Safety Latch closing the hook throat
    const latchGeo = makeBoxStrutGeo(
      new THREE.Vector3(-0.04, -hbH - 0.36, 0),
      new THREE.Vector3(-0.22, -hbH - 0.65, 0),
      0.036,
      0.055,
    );
    const latchMesh = new THREE.Mesh(latchGeo, materials.bareSteel);
    latchMesh.name = 'Hook_Safety_Latch';
    latchMesh.castShadow = true;
    hookAssemblyGroup.add(latchMesh);
  }

  // Compute exact mesh & triangle statistics for CAD readout
  let meshCount = 0;
  let triangleCount = 0;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount += 1;
      const geo = obj.geometry;
      if (geo.index) {
        triangleCount += Math.round(geo.index.count / 3);
      } else if (geo.attributes.position) {
        triangleCount += Math.round(geo.attributes.position.count / 3);
      }
    }
  });

  const rig: TowerCraneRig = {
    root,
    upperRotatingGroup,
    trolleyGroup,
    hoistDropGroup,
    leftCableMesh,
    rightCableMesh,
    hookAssemblyGroup,
    assembliesById,
    stats: {
      meshCount,
      triangleCount,
      assemblyCount: assembliesById.size,
    },
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    },
  };

  // Apply initial default pose matching the exact reference image!
  updateCraneKinematics(rig, DEFAULT_KINEMATICS);

  return rig;
}

/**
 * Updates slewing angle, trolley travel along the 7.5° sloped jib, and strictly vertical
 * hoist cable length + hook block altitude with zero per-frame object allocations.
 */
export function updateCraneKinematics(rig: TowerCraneRig, state: CraneKinematicsState): void {
  rig.upperRotatingGroup.rotation.y = degToRad(state.slewDeg);

  const kin = computeHookKinematics(state.trolleyRatio, state.hookDrop);

  // Move trolley along the sloped jib chords
  rig.trolleyGroup.position.set(kin.trolley.x, kin.trolley.y, kin.trolley.z);

  // Keep hoist cable top anchored directly beneath trolley sheaves and strictly vertical
  rig.hoistDropGroup.position.set(kin.trolley.x, kin.sheaveExitY, kin.trolley.z);

  const cableLen = Math.max(0.5, kin.effectiveDrop + 0.14);
  rig.leftCableMesh.scale.set(1, cableLen, 1);
  rig.rightCableMesh.scale.set(1, cableLen, 1);

  // Position hook block cleanly at the bottom of the vertical cables
  rig.hookAssemblyGroup.position.set(0, -kin.effectiveDrop, 0);
}
