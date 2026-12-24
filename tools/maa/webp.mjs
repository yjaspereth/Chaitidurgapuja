// turns the pictures from maa.py and mahishasur.py into webp with Chrome. Run it inside tools/maa/photos.
import { spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const out = new URL('../../public/maa/', import.meta.url), dir = mkdtempSync(join(tmpdir(), 'webp-')), port = 10601, wait = (t) => new Promise((r) => setTimeout(r, t));
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let page; for (let i = 0; i < 60 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch { /* not up yet */ } if (!page) await wait(150); }
const ws = new WebSocket(page.webSocketDebuggerUrl), open = new Map(); let n = 0; await new Promise((r) => { ws.onopen = r; }); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) open.get(d.id)(d.result); };
const run = (expression) => new Promise((r) => { open.set(++n, r); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
for (const [f, q] of [['maa', .84], ['maa-alpha', .7], ['mahishasur', .82], ['mahishasur-alpha', .7]]) {
  const r = await run(`(async()=>{const i=new Image();i.src='data:image/png;base64,${readFileSync(f + '.png').toString('base64')}';await i.decode();const k=document.createElement('canvas');k.width=i.width;k.height=i.height;k.getContext('2d').drawImage(i,0,0);return k.toDataURL('image/webp',${q})})()`);
  const b = Buffer.from(r.result.value.split(',')[1], 'base64'); writeFileSync(new URL(f + '.webp', out), b); console.log(f, b.length);
}
ws.close(); chrome.once('exit', () => rmSync(dir, { recursive: true, force: true })); chrome.kill();
