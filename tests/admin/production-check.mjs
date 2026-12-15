import { build } from 'vite';
import { readFile, readdir, access } from 'node:fs/promises';
import assert from 'node:assert/strict';
await assert.rejects(access('dist/admin-preview.html'), 'La entrada demo no debe formar parte del build principal');
const distFiles = await readdir('dist/assets');
for (const file of distFiles.filter(f => f.endsWith('.js'))) {
  const content = await readFile(`dist/assets/${file}`, 'utf8');
  assert.ok(!content.includes('Tu trabajo, en un lugar.'), `Contenido administrativo incluido en ${file}`);
}
// Even an explicit build of the preview cannot include the dev-only app.
const result = await build({ configFile: 'vite.config.ts', build: { write: false, rollupOptions: { input: 'admin-preview.html' } } });
const outputs = (Array.isArray(result) ? result : [result]).flatMap(r => 'output' in r ? r.output : []);
const js = outputs.filter(o => o.type === 'chunk').map(o => o.code).join('\n');
assert.ok(js.includes('solo está disponible en desarrollo'));
for (const text of ['Tu trabajo, en un lugar.', 'Casa Botánica', 'mc-admin-a-read-notices', 'mc-admin-session']) assert.ok(!js.includes(text), `Contenido no permitido en el probe: ${text}`);
console.log('OK: build principal sin entrada demo; build explícito excluye app, fixtures y cualquier acceso a sesión.');
