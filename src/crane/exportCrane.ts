import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

export interface ExportResult {
  format: 'glb' | 'gltf' | 'blender-py' | 'png';
  filename: string;
  bytes: number;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Exports the full 3D tower crane hierarchy (all named assemblies, geometry,
 * PBR materials, and embedded CanvasTexture maps) as binary .GLB or JSON .GLTF.
 */
export async function exportTowerCraneGLTF(
  craneRoot: THREE.Object3D,
  binary: boolean,
): Promise<ExportResult> {
  const exporter = new GLTFExporter();
  const filename = binary ? 'blue_tower_crane_3d.glb' : 'blue_tower_crane_3d.gltf';

  return new Promise<ExportResult>((resolve, reject) => {
    exporter.parse(
      craneRoot,
      (result) => {
        if (binary && result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          triggerDownload(blob, filename);
          resolve({ format: 'glb', filename, bytes: blob.size });
        } else {
          const jsonText = JSON.stringify(result, null, 2);
          const blob = new Blob([jsonText], { type: 'model/gltf+json' });
          triggerDownload(blob, filename);
          resolve({ format: 'gltf', filename, bytes: blob.size });
        }
      },
      (error) => {
        reject(error instanceof Error ? error : new Error('GLTF export failed'));
      },
      {
        binary,
        onlyVisible: true,
        embedImages: true,
      },
    );
  });
}

/**
 * Generates a ready-to-run Blender 4.x Python script that imports `blue_tower_crane_3d.glb`,
 * configures Cycles 4K path tracing, neutral dark studio 3-point lighting, all 5 elevation
 * cameras, and saves a native `blue_tower_crane_cycles.blend` project file.
 */
export function exportBlenderCyclesScript(): ExportResult {
  const script = `"""
Blue Tower Crane — Blender 4.x Cycles Studio Setup Script
Usage:
  1. Place 'blue_tower_crane_3d.glb' in the same folder as this script.
  2. Run: blender --background --python setup_blue_tower_crane_cycles.py
     (or open in Blender Scripting workspace and click Run Script).
  3. Saves native 'blue_tower_crane_cycles.blend' with Cycles 4K studio rig & all 5 cameras.
"""
import os
import math
import bpy
from mathutils import Vector

# Reset default scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Configure Cycles Path Tracing (4K output)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 256
scene.cycles.use_denoising = True
scene.render.resolution_x = 3840
scene.render.resolution_y = 2160
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'

# Import exported GLB with full hierarchy & embedded PBR textures
script_dir = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else os.getcwd()
glb_path = os.path.join(script_dir, 'blue_tower_crane_3d.glb')
if os.path.exists(glb_path):
    bpy.ops.import_scene.gltf(filepath=glb_path)
else:
    print(f"[INFO] Place blue_tower_crane_3d.glb next to this script: {glb_path}")

# Dark neutral industrial studio world background
world = bpy.data.worlds.new('StudioWorld')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get('Background')
if bg:
    bg.inputs[0].default_value = (0.015, 0.022, 0.036, 1.0)
    bg.inputs[1].default_value = 0.45

# Ground shadow catcher / matte studio cyclorama floor
bpy.ops.mesh.primitive_plane_add(size=180.0, location=(0, 0, 0))
floor = bpy.context.active_object
floor.name = 'Studio_Cyclorama_Floor'
floor_mat = bpy.data.materials.new('MAT_Studio_Floor')
floor_mat.use_nodes = True
bsdf = floor_mat.node_tree.nodes.get('Principled BSDF')
bsdf.inputs['Base Color'].default_value = (0.018, 0.024, 0.035, 1.0)
bsdf.inputs['Roughness'].default_value = 0.78
floor.data.materials.append(floor_mat)

def add_area_light(name, loc, target, energy, size, color):
    light_data = bpy.data.lights.new(name=name, type='AREA')
    light_data.energy = energy
    light_data.size = size
    light_data.color = color
    light_obj = bpy.data.objects.new(name=name, object_data=light_data)
    scene.collection.objects.link(light_obj)
    light_obj.location = loc
    direction = Vector(target) - Vector(loc)
    light_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return light_obj

# 3-Point Industrial Studio Lighting Rig (Z-up in Blender; glTF import auto-converts Y-up -> Z-up)
add_area_light('Key_Softbox', (22.0, -34.0, 32.0), (6.0, 0.0, 14.0), 160000, 14.0, (1.0, 0.96, 0.90))
add_area_light('Fill_Cool', (-26.0, -24.0, 18.0), (5.0, 0.0, 13.0), 48000, 18.0, (0.76, 0.88, 1.0))
add_area_light('Rim_Backlight', (14.0, 30.0, 28.0), (4.0, 0.0, 15.0), 95000, 12.0, (0.85, 0.93, 1.0))

# All 5 CAD & Presentation Cameras (Blender Z-up coordinates)
cameras = [
    ('Cam_01_ThreeQuarter', (11.8, -42.5, 15.2), (7.4, 0.0, 13.6), 50),
    ('Cam_02_FrontElevation', (7.8, -46.0, 13.6), (7.8, 0.0, 13.6), 55),
    ('Cam_03_SideElevation', (48.0, -0.01, 14.0), (4.0, 0.0, 13.5), 50),
    ('Cam_04_RearElevation', (7.8, 46.0, 14.0), (7.8, 0.0, 13.6), 55),
    ('Cam_05_TopView', (7.8, -0.5, 54.0), (7.8, 0.0, 14.0), 45),
]

for idx, (name, loc, target, lens) in enumerate(cameras):
    cam_data = bpy.data.cameras.new(name)
    cam_data.lens = lens
    cam_data.clip_end = 500.0
    cam_obj = bpy.data.objects.new(name, cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = loc
    direction = Vector(target) - Vector(loc)
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    if idx == 0:
        scene.camera = cam_obj

blend_out = os.path.join(script_dir, 'blue_tower_crane_cycles.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend_out)
print(f"Saved Blender Cycles project: {blend_out}")
`;

  const filename = 'setup_blue_tower_crane_cycles.py';
  const blob = new Blob([script], { type: 'text/x-python' });
  triggerDownload(blob, filename);
  return { format: 'blender-py', filename, bytes: blob.size };
}
