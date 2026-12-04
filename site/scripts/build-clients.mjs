// Build the same app entries that ship in the downloadable starter projects.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';
import { build } from 'vite';

const site = fileURLToPath(new URL('../', import.meta.url));
const examples = join(site, '../examples');
const staging = join(site, '.astro/client-sources');
const out = join(site, 'public/clients');
const catalog = JSON.parse(await readFile(join(examples, 'catalog.json'), 'utf8'));
await rm(staging, { recursive: true, force: true });
await mkdir(staging, { recursive: true });
await cp(join(examples, 'shared'), join(staging, 'shared'), { recursive: true });
for (const { id } of catalog) {
  await cp(join(examples, 'apps', id), join(staging, 'apps', id), { recursive: true });
}

await build({
  configFile: false,
  root: staging,
  base: './',
  publicDir: false,
  resolve: { alias: { '@shared': join(staging, 'shared') } },
  build: {
    outDir: out,
    emptyOutDir: true,
    rollupOptions: { input: catalog.map(({ id }) => join(staging, 'apps', id, 'index.html')) },
  },
});

async function filesIn(dir, prefix = '') {
  const result = {};
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (entry.isDirectory()) Object.assign(result, await filesIn(join(dir, entry.name), name + '/'));
    else if (entry.isFile()) result[name] = new Uint8Array(await readFile(join(dir, entry.name)));
  }
  return result;
}
const common = await filesIn(join(examples, 'shared'), 'shared/');
for (const name of ['package.json', 'package-lock.json', 'vite.config.js']) {
  common[name] = new Uint8Array(await readFile(join(examples, name)));
}
common['LICENSE'] = new Uint8Array(await readFile(join(examples, '../LICENSE')));
await mkdir(join(out, 'source'), { recursive: true });
for (const { id } of catalog) {
  const files = { ...common, ...(await filesIn(join(examples, 'apps', id))) };
  const entries = Object.fromEntries(Object.entries(files).map(([name, bytes]) => [id + '/' + name, bytes]));
  await writeFile(
    join(out, 'source', id + '.zip'),
    zipSync(entries, { level: 6, mtime: new Date('2024-01-01T00:00:00Z') }),
  );
}
console.log('Built ' + catalog.length + ' clients and standalone source archives.');
