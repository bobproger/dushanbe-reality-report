import { studio } from './studio.js';
import { MeshBasicMaterial, Vector3, Box3 } from 'three';
import { gunzipSync } from 'fflate';

const $ = (id) => document.getElementById(id);
const canvas = document.querySelector('canvas');
const stage = canvas.parentElement;
const manifest = JSON.parse($('manifest').textContent);
const allViews = [...document.querySelectorAll('[data-shot]')];
let v,
  model,
  modelData,
  current = 'front',
  quality = 'game',
  version = 0,
  raf = 0,
  last = 0,
  lighting = 0;
let spinning = false,
  wire = false,
  free = false,
  changing = false,
  statusTimer;
const sizes = {
  front: 1.29,
  high: 1.1,
  side: 1.12,
  back: 1.28,
  detail: 0.52,
  face: 0.88,
  lion: 0.92,
  arch: 1.01,
  crown: 1.06,
};
const line = new MeshBasicMaterial({ color: 0x49391d, wireframe: true });
const nameOf = (type) => 'Somoni-' + type;
function message(text) {
  clearTimeout(statusTimer);
  $('status').textContent = text;
  statusTimer = setTimeout(() => {
    $('status').textContent = '';
  }, 2100);
}
function fail(error) {
  console.error(error);
  $('loading').hidden = false;
  $('loading').classList.add('invalid');
  $('loading').firstElementChild.textContent =
    'Не удалось открыть модель. Скачай HTML и открой его в браузере с поддержкой WebGL 2.';
}
function unpack(type) {
  const encoded = $('data-' + type).textContent.trim();
  const zipped =
    typeof Uint8Array.fromBase64 === 'function'
      ? Uint8Array.fromBase64(encoded)
      : Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  const raw = gunzipSync(zipped);
  return raw.buffer;
}
function release(root) {
  if (!root) return;
  v.scene.remove(root);
  const seen = new Set();
  root.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry.dispose();
    const list = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of list) {
      if (seen.has(mat)) continue;
      seen.add(mat);
      for (const item of Object.values(mat)) {
        if (item?.isTexture && !seen.has(item)) {
          item.dispose();
          seen.add(item);
          if (item.image?.close) item.image.close();
        }
      }
      mat.dispose();
    }
  });
}
function measure() {
  const distance = v.camera.position.distanceTo(v.controls.target);
  v.camera.near = Math.max(0.036, distance - 63);
  v.camera.far = distance + 135;
  v.camera.updateProjectionMatrix();
}
function paint(time) {
  raf = 0;
  if (spinning && !document.hidden) {
    const dt = last ? Math.min(0.06, (time - last) * 0.001) : 0;
    last = time;
    const point = v.controls.target;
    v.camera.position
      .sub(point)
      .applyAxisAngle(new Vector3(0, 1, 0), dt * 0.196)
      .add(point);
    changing = true;
    v.controls.update();
    changing = false;
    requestDraw();
  }
  measure();
  v.render();
}
function requestDraw() {
  if (!raf) raf = requestAnimationFrame(paint);
}
function place(key) {
  current = key;
  free = false;
  const p = v.presets[key].slice();
  p[6] *= Math.max(1.04, (sizes[key] + 0.09) / v.camera.aspect);
  if (innerWidth <= 720 && key !== 'front') p[6] *= 1.1;
  changing = true;
  v.controls.maxDistance = 3200;
  v.shot(p);
  v.controls.maxDistance = Math.max(64, 2.2 * v.camera.position.distanceTo(v.controls.target));
  v.controls.minDistance = 0.28;
  changing = false;
  for (const b of allViews) b.setAttribute('aria-pressed', String(b.dataset.shot === key));
  $('view-name').textContent = allViews.find((b) => b.dataset.shot === key).textContent;
  const focus = key === 'face' || key === 'detail' || key === 'lion' || key === 'crown';
  const half = focus ? (key === 'face' || key === 'lion' ? 5.7 : 10.7) : 38;
  const old = v.sun.position.clone().sub(v.sun.target.position);
  v.sun.target.position.copy(focus ? v.controls.target : new Vector3(0, 17, 0));
  v.sun.position.copy(old).add(v.sun.target.position);
  Object.assign(v.sun.shadow.camera, { top: half, bottom: -half, left: -half, right: half });
  v.sun.shadow.camera.updateProjectionMatrix();
  v.sun.shadow.normalBias = focus ? 0.0052 : 0.019;
  v.sun.shadow.bias = focus ? -0.000022 : -0.000092;
  v.renderer.shadowMap.needsUpdate = true;
  requestDraw();
}
function markFree() {
  if (free) return;
  free = true;
  $('view-name').textContent = 'Свободный вид';
  for (const b of allViews) b.setAttribute('aria-pressed', 'false');
}
function spin(set) {
  spinning = set;
  last = 0;
  $('spin').setAttribute('aria-pressed', String(set));
  document.querySelector('.label-spin').textContent = set ? 'Остановить' : 'Вращать';
  if (set) markFree();
  requestDraw();
}
function resize() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (w < 2 || h < 2) return;
  v.renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.max(1, 2050 / Math.max(w, h))));
  v.renderer.setSize(w, h, false);
  v.camera.aspect = w / h;
  if (!free) place(current);
  else requestDraw();
}
async function load(type) {
  const seq = ++version;
  $('loading').hidden = false;
  $('loading').classList.remove('invalid');
  $('loading').firstElementChild.textContent = 'Загрузка модели…';
  $('download').disabled = true;
  spin(false);
  await new Promise((resolve) => requestAnimationFrame(resolve));
  const data = unpack(type);
  const next = await v.add(data);
  if (seq !== version) {
    release(next);
    return;
  }
  const stats = manifest[nameOf(type)];
  const box = new Box3().setFromObject(next, true);
  const dim = box.getSize(new Vector3());
  if (!Number.isFinite(dim.y) || dim.y < 42 || dim.y > 44) throw new Error('Unexpected asset dimensions');
  release(model);
  model = next;
  modelData = data;
  quality = type;
  $('triangles').textContent = stats.triangleCount.toLocaleString('ru-RU') + ' треугольников';
  $('quality').value = type;
  stage.dataset.size = dim
    .toArray()
    .map((x) => x.toFixed(3))
    .join(' ');
  stage.dataset.model = type;
  v.renderer.shadowMap.needsUpdate = true;
  measure();
  v.render();
  stage.dataset.triangles = String(v.renderer.info.render.triangles);
  $('loading').hidden = true;
  $('download').disabled = false;
  requestDraw();
}
function zoom(factor) {
  spin(false);
  markFree();
  const cam = v.camera,
    t = v.controls.target;
  cam.position.sub(t).multiplyScalar(factor).add(t);
  v.controls.update();
  requestDraw();
}
function save(blob, name) {
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 25000);
}
function relight(initial = false) {
  lighting = initial ? 0 : (lighting + 1) % 4;
  const [key, sky, h, shade, color, name, pos, exposure = 1.03] = [
    [2.0, 1.26, 0.61, 0.55, 0xfff9f1, 'Светлый день', [-19, 55, 44], 1.1],
    [2.33, 1.02, 0.41, 0.83, 0xfff4e8, 'Дневной свет', [-42, 52, 43]],
    [2.7, 0.63, 0.32, 0.86, 0xffc489, 'Закат', [53, 22, 46]],
    [1.55, 1.22, 0.69, 0.42, 0xf0f6ff, 'Мягкий свет', [-9, 32, 63]],
  ][lighting];
  v.sun.intensity = key;
  v.sun.color.setHex(color);
  v.sun.shadow.intensity = shade;
  v.sun.position.fromArray(pos).add(v.sun.target.position);
  v.scene.environmentIntensity = sky;
  v.hemi.intensity = h;
  v.renderer.shadowMap.needsUpdate = true;
  v.renderer.toneMappingExposure = exposure;
  if (!initial) message(name);
  requestDraw();
}
function init() {
  v = studio(canvas, {
    width: stage.clientWidth,
    height: stage.clientHeight,
    res: innerWidth > 1000 ? 3072 : 2048,
    capture: true,
  });
  v.controls.zoomSpeed = 1.36;
  v.controls.maxPolarAngle = Math.PI * 0.6;
  v.controls.addEventListener('change', () => {
    if (!changing) markFree();
    requestDraw();
  });
  v.controls.addEventListener('start', () => {
    if (spinning) spin(false);
  });
  $('closer').onclick = () => zoom(0.78);
  $('further').onclick = () => zoom(1 / 0.78);
  $('reset').onclick = () => {
    spin(false);
    place('front');
    allViews[0].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  $('spin').onclick = () => spin(!spinning);
  $('wire').onclick = () => {
    wire = !wire;
    v.scene.overrideMaterial = wire ? line : null;
    $('wire').setAttribute('aria-pressed', String(wire));
    requestDraw();
  };
  $('light').onclick = () => relight();
  $('photo').onclick = () => {
    measure();
    v.render();
    canvas.toBlob((blob) => save(blob, 'Somoni-' + (free ? 'view' : current) + '.png'), 'image/png');
  };
  $('download').onclick = () =>
    save(new Blob([modelData], { type: 'model/gltf-binary' }), nameOf(quality) + '.glb');
  $('quality').onchange = (e) => load(e.target.value).catch(fail);
  $('help').onclick = $('help2').onclick = () => {
    $('info').showModal();
  };
  $('close').onclick = () => $('info').close();
  $('info').onclick = (e) => {
    if (e.target === $('info')) $('info').close();
  };
  for (const b of allViews)
    b.onclick = () => {
      spin(false);
      place(b.dataset.shot);
      b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
  document.addEventListener('visibilitychange', () => {
    last = 0;
    requestDraw();
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || $('info').open || e.target.tagName === 'SELECT') return;
    if (/^[1-9]$/.test(e.key)) allViews[+e.key - 1].click();
    if (e.key === '0') $('reset').click();
    if (e.key === '+' || e.key === '=') zoom(0.8);
    if (e.key === '-') zoom(1.25);
  });
  new ResizeObserver(resize).observe(stage);
  resize();
  relight(true);
  load(quality).catch(fail);
}
try {
  init();
} catch (err) {
  fail(err);
}
