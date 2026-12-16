import * as THREE from 'three';

/**
 * Generates a procedural HDR equirectangular automotive studio environment map
 * inspired by professional Blender Cycles studio lighting setups:
 * - Deep charcoal-grey negative-fill walls for strong automotive body contrast
 * - Giant overhead softbox bank for sweeping roof, hood & steel coil reflections
 * - Left & right horizontal flank strip softboxes for crisp body-side highlights
 * - Warm-key / cool-rim color-temperature contrast
 *
 * Pre-filtered via PMREMGenerator once at startup so it works with zero extra
 * render passes on both GPU and Software WebGL.
 */
export function createAutomotiveStudioEnvMap(
  renderer: THREE.WebGLRenderer
): THREE.Texture {
  const width = 512;
  const height = 256;
  const data = new Float32Array(width * height * 4);

  const smoothstep = (edge0: number, edge1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  for (let y = 0; y < height; y++) {
    // v = 0 at zenith (+Y), v = 1 at nadir (-Y)
    const v = (y + 0.5) / height;
    const phi = v * Math.PI; // 0 = top, PI = bottom
    const elevation = Math.PI / 2 - phi; // +PI/2 top, 0 horizon, -PI/2 bottom

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const theta = u * Math.PI * 2; // azimuth [0, 2PI]

      // 1. Base dark charcoal cyclorama studio ambient gradient
      let r = 0.08;
      let g = 0.095;
      let b = 0.115;

      // Subtle cool studio horizon glow band so dark tires & black chassis never crush to pure black
      const horizonBand = Math.exp(-Math.pow((elevation - 0.06) / 0.24, 2));
      r += 0.20 * horizonBand;
      g += 0.22 * horizonBand;
      b += 0.26 * horizonBand;

      // Dark polished studio floor bounce below horizon
      if (elevation < 0) {
        const floorFade = smoothstep(-0.02, -0.45, elevation);
        r = THREE.MathUtils.lerp(r, 0.075, floorFade);
        g = THREE.MathUtils.lerp(g, 0.085, floorFade);
        b = THREE.MathUtils.lerp(b, 0.10, floorFade);
      }

      // 2. Giant Overhead Automotive Softbox Bank (high-luminance HDR core)
      const overheadMask = smoothstep(0.68, 1.05, elevation);
      // Elongated along truck longitudinal axis (cos(theta))
      const overheadShape = 0.72 + 0.28 * Math.pow(Math.abs(Math.cos(theta)), 1.5);
      const overheadLum = 3.8 * overheadMask * overheadShape;
      r += overheadLum * 1.0;
      g += overheadLum * 0.99;
      b += overheadLum * 0.97;

      // 3. Front-Right Warm Key Softbox Strip (creates dramatic highlight sweep on cab & coil)
      const keyAzDist = Math.abs(Math.atan2(Math.sin(theta - 0.85), Math.cos(theta - 0.85)));
      const keyElDist = Math.abs(elevation - 0.42);
      const keyMask =
        (1 - smoothstep(0.32, 0.58, keyAzDist)) * (1 - smoothstep(0.14, 0.28, keyElDist));
      const keyLum = 4.6 * keyMask;
      r += keyLum * 1.05;
      g += keyLum * 0.98;
      b += keyLum * 0.90;

      // 4. Rear-Left Cool Rim Softbox Strip (sharp metallic rim separation on steel coil & cab roof)
      const rimAzDist = Math.abs(Math.atan2(Math.sin(theta - 3.95), Math.cos(theta - 3.95)));
      const rimElDist = Math.abs(elevation - 0.36);
      const rimMask =
        (1 - smoothstep(0.28, 0.52, rimAzDist)) * (1 - smoothstep(0.12, 0.24, rimElDist));
      const rimLum = 3.6 * rimMask;
      r += rimLum * 0.88;
      g += rimLum * 0.96;
      b += rimLum * 1.12;

      // 5. Low Side Horizon Specular Accent Strip (makes brushed steel coil & blue door curve pop)
      const sideStripA =
        (1 - smoothstep(0.55, 0.95, Math.abs(Math.atan2(Math.sin(theta - 1.55), Math.cos(theta - 1.55))))) *
        (1 - smoothstep(0.05, 0.14, Math.abs(elevation - 0.16)));
      const sideStripB =
        (1 - smoothstep(0.55, 0.95, Math.abs(Math.atan2(Math.sin(theta + 1.55), Math.cos(theta + 1.55))))) *
        (1 - smoothstep(0.05, 0.14, Math.abs(elevation - 0.16)));
      const stripLum = 1.85 * Math.max(sideStripA, sideStripB);
      r += stripLum * 0.96;
      g += stripLum * 0.98;
      b += stripLum * 1.04;

      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 1.0;
    }
  }

  const hdrTex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  hdrTex.mapping = THREE.EquirectangularReflectionMapping;
  hdrTex.minFilter = THREE.LinearFilter;
  hdrTex.magFilter = THREE.LinearFilter;
  hdrTex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTexture = pmrem.fromEquirectangular(hdrTex).texture;
  hdrTex.dispose();
  pmrem.dispose();

  return envTexture;
}
