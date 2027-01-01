// Three.js r180+. No Draco or Meshopt decoder required.
// Copy this file next to the GLBs, or pass the public folder as baseURL.
import { LOD } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

async function loadAsset(baseURL, file, castShadow, receiveShadow, manager) {
  const folder = String(baseURL).replace(/\/?$/, '/');
  const { scene } = await new GLTFLoader(manager).loadAsync(folder + file);
  scene.traverse((node) => {
    if (node.isMesh) {
      node.castShadow = castShadow;
      node.receiveShadow = receiveShadow;
    }
  });
  return scene;
}

export function loadSomoni({
  baseURL = new URL('.', import.meta.url),
  quality = 'game',
  castShadow = true,
  receiveShadow = true,
  manager,
} = {}) {
  if (!['game', 'far', 'HD', 'statue'].includes(quality))
    throw new Error('Unknown Somoni quality: ' + quality);
  return loadAsset(baseURL, 'Somoni-' + quality + '.glb', castShadow, receiveShadow, manager);
}

// Optional. Uses camera distance to the ground pivot. Distances are examples, in metres.
export async function loadSomoniLOD({
  baseURL = new URL('.', import.meta.url),
  useHD = false,
  near = 38,
  far = 125,
  hysteresis = 0.1,
  castShadow = true,
  receiveShadow = true,
  manager,
} = {}) {
  if (!(far > 0 && near > 0 && near < far && hysteresis >= 0 && hysteresis < 1))
    throw new RangeError('Invalid LOD distances');
  const levels = useHD
    ? [
        ['HD', 0],
        ['game', near],
        ['far', far],
      ]
    : [
        ['game', 0],
        ['far', far],
      ];
  const models = await Promise.all(
    levels.map(([quality]) =>
      loadSomoni({
        baseURL,
        quality,
        castShadow,
        receiveShadow,
        manager,
      }),
    ),
  );
  const lod = new LOD();
  lod.name = 'Somoni';
  levels.forEach(([, d], i) => lod.addLevel(models[i], d, hysteresis));
  return lod;
}

// For a static triangle-mesh collider. Raw vertex and index arrays, in the visual model's local space.
export async function loadSomoniCollider({ baseURL = new URL('.', import.meta.url), manager } = {}) {
  const asset = await loadAsset(baseURL, 'Somoni-collider.glb', false, false, manager);
  const mesh = asset.getObjectByName('Somoni_Collision');
  mesh.updateWorldMatrix(true, false);
  const geom = mesh.geometry.applyMatrix4(mesh.matrixWorld);
  const vertices = new Float32Array(geom.attributes.position.array);
  const indices = new Uint32Array(geom.index.array);
  geom.dispose();
  mesh.material.dispose();
  return { vertices, indices };
}
