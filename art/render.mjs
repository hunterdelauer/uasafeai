// Paints the site's artwork. Usage:
//   node art/render.mjs                 every scene at full size, into dist/art/
//   node art/render.mjs hero            one scene
//   node art/render.mjs hero --scale .5 --out some/dir     a quick half-size proof somewhere else
//
// The painting itself happens in a headless browser page (engine.js + scenes/*.js use Canvas 2D).
// Playwright is the only dependency. Point PLAYWRIGHT at an installed copy if it is not resolvable
// from here, e.g.  PLAYWRIGHT=C:/path/to/node_modules/playwright node art/render.mjs
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const scale = Number(flag('scale', 1));
const out = resolve(flag('out', join(here, '..', 'dist', 'art')));
const only = args;

let chromium;
for (const id of [process.env.PLAYWRIGHT, 'playwright', 'C:/Users/yakac/Desktop/SAFEAI/safeai-ui/.ds-sync/node_modules/playwright'].filter(Boolean)) {
  try { ({ chromium } = require(id)); break; } catch {}
}
if (!chromium) { console.error('Playwright not found. Set PLAYWRIGHT to its folder.'); process.exit(1); }

await mkdir(out, { recursive: true });
const sceneFiles = (await readdir(join(here, 'scenes'))).filter(f => f.endsWith('.js')).sort();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('console', m => console.log('  ' + m.text()));
  page.on('pageerror', e => console.error('  page error: ' + e.message));
  await page.setContent('<!doctype html><title>paint</title>');
  await page.addScriptTag({ content: await readFile(join(here, 'engine.js'), 'utf8') });
  await page.evaluate(() => { globalThis.Scenes = {}; });
  for (const f of sceneFiles) await page.addScriptTag({ content: await readFile(join(here, 'scenes', f), 'utf8') });
  const names = await page.evaluate(() => Object.keys(Scenes));
  for (const name of names) {
    if (only.length && !only.some(o => name === o || name.startsWith(o))) continue;
    const t = Date.now();
    const files = await page.evaluate(async ({ name, scale }) => {
      const outs = await Scenes[name]({ scale });
      const res = [];
      for (const o of outs) {
        const blob = await o.canvas.convertToBlob({ type: o.type || 'image/webp', quality: o.q ?? .82 });
        const buf = new Uint8Array(await blob.arrayBuffer()); let s = '';
        for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768));
        res.push({ file: o.file, b64: btoa(s), w: o.canvas.width, h: o.canvas.height });
      }
      return res;
    }, { name, scale });
    for (const f of files) {
      const buf = Buffer.from(f.b64, 'base64');
      await writeFile(join(out, f.file), buf);
      console.log(`${name}: ${f.file}  ${f.w}x${f.h}  ${(buf.length / 1024).toFixed(0)} KB`);
    }
    console.log(`${name} took ${((Date.now() - t) / 1000).toFixed(1)}s`);
  }
} finally {
  await browser.close();
}
