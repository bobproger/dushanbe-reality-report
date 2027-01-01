import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import validator from 'gltf-validator';
const results = {};
const required = ['game', 'HD', 'far', 'statue', 'collider'].map((x) => 'Somoni-' + x + '.glb');
const files = readdirSync('deliver');
for (const name of required) {
  if (!files.includes(name)) throw Error('Missing required output ' + name);
}
for (const name of required) {
  const file = readFileSync('deliver/' + name);
  const r = await validator.validateBytes(new Uint8Array(file), { uri: name, maxIssues: 200 });
  const { numErrors, numWarnings, numInfos, numHints, messages } = r.issues;
  const { drawCallCount, materialCount, totalTriangleCount, totalVertexCount, hasTextures } = r.info;
  const doc = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
  if (doc.images?.some((x) => !Number.isInteger(x.bufferView)) || doc.buffers[0].uri)
    throw Error('External data ' + name);
  results[name] = {
    bytes: file.length,
    numErrors,
    numWarnings,
    numInfos,
    numHints,
    drawCallCount,
    materialCount,
    totalTriangleCount,
    totalVertexCount,
    hasTextures,
    extensions: doc.extensionsRequired || [],
    images: doc.images?.length || 0,
  };
  console.log(name, results[name]);
  if (numErrors || numWarnings) {
    console.error(messages.slice(0, 3));
    process.exitCode = 1;
  }
}
writeFileSync('deliver/validation.json', JSON.stringify(results, null, 2) + '\n');
