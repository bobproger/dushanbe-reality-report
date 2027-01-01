import { studio } from './studio.js';
const qs = new URLSearchParams(location.search);
const v = studio(document.querySelector('canvas'), {
  width: innerWidth,
  height: innerHeight,
  capture: true,
  res: +qs.get('res') || 2048,
  shadow: qs.get('shadow') !== '0',
});
window.v = v;
window.ready = v.add(qs.get('file') || 'work/test.glb').then((m) => {
  window.monument = m;
  return true;
});
window.renderShot = (name) => {
  v.shot(name);
  v.render();
  return v.renderer.info.render;
};
