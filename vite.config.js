import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

/* Phones on mobile data wait for the 3D files, and hosts do not compress .bin files. So the build adds a packed copy of each (.bin.z),
   and the page asks for the first one at once, without waiting for the script that uses it. */
const packed = {
  name: 'packed-3d-files', apply: 'build',
  generateBundle() { for (const f of ['murti.bin', 'gaon.bin']) this.emitFile({ type: 'asset', fileName: f + '.z', source: gzipSync(readFileSync('public/' + f), { level: 9 }) }); },
  transformIndexHtml: () => [{ tag: 'link', attrs: { rel: 'preload', href: './murti.bin.z', as: 'fetch', crossorigin: true }, injectTo: 'head-prepend' }],
};

// Relative paths, so the same build works on GitHub Pages (/repo-name/) and on a domain of its own.
export default { base: './', plugins: [packed] };
