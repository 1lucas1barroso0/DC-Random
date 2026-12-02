import { cp, mkdir, rm } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
await rm(dist, { force: true, recursive: true });
await mkdir(dist, { recursive: true });
for (const path of ['index.html', 'assets', 'app']) {
  await cp(new URL(path, root), new URL(path, dist), { recursive: true });
}
console.log('Site estático gerado em dist/.');
