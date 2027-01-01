import { build } from 'esbuild';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const js = await build({
  entryPoints: ['viewer/main.js'],
  bundle: true,
  minify: true,
  write: false,
  platform: 'browser',
  target: 'es2020',
  legalComments: 'inline',
});
const read = (p) => readFileSync(p, 'utf8');
const models = ['game', 'HD', 'far']
  .map((tag) => {
    const data = readFileSync('deliver/Somoni-' + tag + '.glb');
    return (
      '<script type="application/octet-stream" id="data-' +
      tag +
      '">' +
      gzipSync(data, { level: 5, mtime: 0 }).toString('base64') +
      '</script>'
    );
  })
  .join('\n');
const html = read('viewer/index.html')
  .replace('%%MANIFEST%%', () => read('deliver/models.json'))
  .replace('%%BUNDLE%%', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace('%%MODELS%%', () => models)
  .replace(
    '</html>',
    () =>
      '</html>\n<!--\n' +
      read('node_modules/three/LICENSE') +
      '\n' +
      read('node_modules/fflate/LICENSE') +
      '\n-->',
  );
const dest = 'deliver/Somoni-viewer.html';
writeFileSync(dest, html);
console.log(dest, (statSync(dest).size / 1e6).toFixed(2), 'MB');
