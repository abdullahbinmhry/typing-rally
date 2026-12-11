import { mkdir, readFile, writeFile, readdir, cp } from 'node:fs/promises';

const read = path => readFile(path, 'utf8');
await mkdir('dist/server', { recursive: true });
await mkdir('dist/.openai', { recursive: true });
const assets = Object.fromEntries(await Promise.all((await readdir('public')).map(async name =>
  [name === 'index.html' ? '/' : '/' + name, await read('public/' + name)])));
const qrFiles = await readdir('vendor/QRCode');
const modules = await Promise.all(qrFiles.filter(name => name.endsWith('.js')).map(async name =>
  JSON.stringify('./' + name.slice(0, -3)) + ': (require, module, exports) => {\n' + await read('vendor/QRCode/' + name) + '\n}'));
const qrLoader = `const qrModules = {${modules.join(',\n')}};
const qrCache = {};
function qrRequire(name) {
  if (!qrCache[name]) {
    const module = { exports: {} };
    qrCache[name] = module;
    qrModules[name](qrRequire, module, module.exports);
  }
  return qrCache[name].exports;
}
const QRCode = qrRequire('./index');
`;
const source = await read('worker/index.js');
await writeFile('dist/server/index.js', qrLoader + 'const assets = ' + JSON.stringify(assets) + ';\n' +
  await read('worker/game.js') + '\n' + source.replace("import { game } from './game.js';\n", ''));
try { await cp('.openai/hosting.json', 'dist/.openai/hosting.json'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
await cp('drizzle', 'dist/drizzle', { recursive: true });
