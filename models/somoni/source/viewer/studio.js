import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Floating point environment, generated locally, with luminous soft boxes.
function studioMap(renderer) {
  const width = 512,
    height = 256,
    a = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    for (let x = 0; x < width; x++) {
      const lon = ((x + 0.5) / width - 0.5) * Math.PI * 2;
      const X = Math.cos(lon) * Math.cos(lat),
        Y = Math.sin(lat),
        Z = Math.sin(lon) * Math.cos(lat);
      const t = Math.max(Y, 0),
        g = Math.max(-Y, 0);
      const box = (a, b, c, p, s) => s * Math.pow(Math.max(0, X * a + Y * b + Z * c), p);
      const key = box(-0.545, 0.705, 0.453, 48, 5.0);
      const rim = box(0.8, 0.48, -0.36, 80, 3.4);
      const reflect = box(0.43, 0.15, 0.89, 16, 0.6);
      const h = 0.48 + 0.39 * t - 0.28 * g + reflect;
      const cut = Math.abs(Y + 0.09) < 0.095 && X * X > 0.1 ? 0.48 : 1;
      const i = (y * width + x) * 4;
      a[i] = (h + 0.08 * g + key * 1.05 + rim * 0.96) * cut;
      a[i + 1] = (h + t * 0.08 + key * 1.01 + rim * 0.99) * cut;
      a[i + 2] = (h + t * 0.17 + key * 0.95 + rim) * cut;
      a[i + 3] = 1;
    }
  }
  const tex = new THREE.DataTexture(a, width, height, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const result = pmrem.fromEquirectangular(tex);
  tex.dispose();
  pmrem.dispose();
  return result.texture;
}

export function studio(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: !!opts.capture,
  });
  renderer.setPixelRatio(opts.ratio || 1);
  renderer.setSize(opts.width || 1280, opts.height || 960, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = opts.shadow !== false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xfdfdfd);
  scene.environment = studioMap(renderer);
  scene.environmentIntensity = 1.02;
  const camera = new THREE.PerspectiveCamera(36, (opts.width || 1280) / (opts.height || 960), 0.045, 1100);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.maxDistance = 700;
  controls.minDistance = 0.15;
  const hemi = new THREE.HemisphereLight(0xfffbf6, 0xf2eddf, 0.41);
  const sun = new THREE.DirectionalLight(0xfff4e8, 2.33);
  sun.castShadow = true;
  sun.target.position.set(0, 17, 0);
  sun.position.set(-42, 69, 43);
  sun.shadow.intensity = 0.83;
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 34, bottom: -34, near: 0.5, far: 170 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.setScalar(opts.res || 2048);
  sun.shadow.bias = -0.000095;
  sun.shadow.normalBias = 0.018;
  scene.add(sun, hemi, sun.target);
  const loader = new GLTFLoader();
  const presets = {
    front: [0, 40, 10000, 0, 467, 0, 962],
    back: [0, 40, -13000, 0, 467, 0, 983],
    high: [-1130, 919, 2190, 0, 330, 0, 1374],
    side: [2165, 548, 1057, 0, 359, 0, 1230],
    base: [-930, 755, 1950, 0, 87, 0, 920],
    crown: [-214, 937, 484, 0, 875, -133, 178],
    detail: [0, 211, 2300, 0, 359, 129, 343],
    face: [34, 410, 491, 0, 429, 133, 71],
    lion: [-151, 206, 542, -293, 177, 230, 156],
    reverse: [-923, 824, -1990, 0, 389, 0, 1338],
    arch: [-96, 308, 1067, 0, 682, -145, 612],
  };
  function shot(name) {
    const p = Array.isArray(name) ? name : presets[name] || presets.front;
    const [x, y, z, tx, ty, tz, h] = p;
    controls.target.set(tx / 22, ty / 22, tz / 22);
    camera.position.set(x / 22, y / 22, z / 22);
    const d = camera.position.distanceTo(controls.target);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 44 / d));
    camera.near = Math.max(0.055, d - 60);
    camera.far = d + 130;
    camera.updateProjectionMatrix();
    controls.update();
  }
  function render() {
    renderer.render(scene, camera);
  }
  async function add(data) {
    const gltf =
      typeof data === 'string' ? await loader.loadAsync(data) : await loader.parseAsync(data, '');
    const root = gltf.scene;
    root.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = m.receiveShadow = true;
      }
    });
    scene.add(root);
    renderer.shadowMap.needsUpdate = true;
    return root;
  }
  return { renderer, camera, controls, scene, sun, hemi, shot, render, add, presets };
}
