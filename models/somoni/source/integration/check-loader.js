import { loadSomoni, loadSomoniLOD, loadSomoniCollider } from './somoni.js';
import { Box3, Vector3, PerspectiveCamera, BufferGeometry, BufferAttribute, Raycaster, Mesh } from 'three';
async function test() {
  const baseURL = '/deliver/';
  const result = {};
  const lod = await loadSomoniLOD({ baseURL, useHD: true });
  const cam = new PerspectiveCamera(50, 1, 0.01, 1000);
  for (const [i, dist] of [20, 65, 190].entries()) {
    cam.position.set(0, 2, dist);
    cam.updateMatrixWorld();
    lod.update(cam);
    if (lod.getCurrentLevel() !== i) throw Error('LOD mismatch');
    if (lod.levels.filter((l) => l.object.visible).length !== 1) throw Error('LOD visibility mismatch');
    const obj = lod.levels[i].object;
    const box = new Box3().setFromObject(obj, true);
    const size = box.getSize(new Vector3());
    if (Math.abs(size.y - 43.08) > 0.035 || Math.abs(box.min.y) > 0.01) throw Error('invalid ground');
    result[dist] = { level: lod.getCurrentLevel(), size: size.toArray() };
  }
  const statue = await loadSomoni({ baseURL, quality: 'statue' });
  const b = new Box3().setFromObject(statue, true);
  if (Math.abs(b.min.y) > 0.0001 || Math.abs(b.max.y - 13.95) > 0.01) throw Error('Statue bounds');
  result.statue = b.getSize(new Vector3()).toArray();
  const { vertices, indices } = await loadSomoniCollider({ baseURL });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(vertices, 3));
  geo.setIndex(new BufferAttribute(indices, 1));
  const proxy = new Mesh(geo);
  const ray = new Raycaster();
  const at = (x, z) => {
    ray.set(new Vector3(x / 22, 50, z / 22), new Vector3(0, -1, 0));
    const hit = ray.intersectObject(proxy)[0];
    if (!hit) throw Error('Missing collision surface at ' + [x, z]);
    return hit.point.y * 22;
  };
  const rising = [197, 168, 128, 92].map((z) => at(143, z));
  if (!rising.every((n, i) => !i || n > rising[i - 1])) throw Error('Stair ramp');
  if (
    Math.abs(at(0, 300) - 87) > 0.04 ||
    Math.abs(at(0, -145) - 947.8) > 0.2 ||
    Math.abs(at(293, 248) - 237) > 0.06
  )
    throw Error('Collider heights');
  result.collider = { vertices: vertices.length / 3, triangles: indices.length / 3 };
  return result;
}
window.check = test();
