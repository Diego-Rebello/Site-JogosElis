// fotografar.mjs — abre uma página do jogo num Chrome sem janela e fotografa. Uso: node fotografar.mjs <pasta> <página?consulta> … ; LARG, ALT, ESC e ESPERA (ms) pelo ambiente
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const RAIZ = path.resolve(import.meta.dirname, '../../..'), [PASTA, ...PAGINAS] = process.argv.slice(2), PORTA = Number(process.env.PORTA ?? 5391), E = process.env;
mkdirSync(PASTA, { recursive: true });
const vite = spawn('node', ['./node_modules/vite/bin/vite.js', '--port', String(PORTA), '--strictPort'], { cwd: RAIZ, stdio: 'ignore' }), perfil = mkdtempSync(path.join(tmpdir(), 'ceu-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--use-angle=metal', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const erros = new Set();
try {
  const url = await new Promise((ok, no) => { let t = ''; chrome.stderr.on('data', (d) => { t += d; const a = t.match(/ws:\/\/\S+/); if (a) ok(a[0]); }); setTimeout(() => no(new Error('Chrome não abriu')), 20000).unref(); });
  for (let i = 0; i < 100; i += 1) { try { if ((await fetch(`http://localhost:${PORTA}/`)).ok) break; } catch { /* abrindo */ } await esperar(100); }
  const alvo = (await (await fetch(`http://127.0.0.1:${new URL(url).port}/json`)).json()).find(a => a.type === 'page'), ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => { ws.addEventListener('open', r); });
  let id = 0; const fila = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { fila.get(m.id)?.(m); fila.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') erros.add(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled') { const t = m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 2500); if (['error', 'warning'].includes(m.params.type)) erros.add(t); else if (!t.includes('[vite]')) console.log('·', t); } });
  const cmd = (method, params = {}) => new Promise((r) => { id += 1; fila.set(id, r); ws.send(JSON.stringify({ id, method, params })); }), ev = async x => (await cmd('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result.result.value;
  await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: Number(E.LARG ?? 1200), height: Number(E.ALT ?? 675), deviceScaleFactor: Number(E.ESC ?? 1), mobile: false });
  let n = 0;
  for (const p of PAGINAS) {
    await cmd('Page.navigate', { url: `http://localhost:${PORTA}/Games/ceu-dos-dragoes/${p}` });
    for (let i = 0; i < 400; i += 1) { await esperar(100); if (await ev('window.pronto === true')) break; if (i > 20 && erros.size) break; }
    await esperar(Number(E.ESPERA ?? 200)); if (E.JS) console.log(p, '→', await ev(E.JS));
    n += 1; const f = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 91 }); writeFileSync(path.join(PASTA, `${String(n).padStart(2, '0')}-${p.replace(/^.*\?/, '').replace(/[^a-z0-9.]+/gi, '-')}.jpg`), Buffer.from(f.result.data, 'base64'));
  }
} finally { console.log(erros.size ? `ERROS:\n${[...erros].join('\n---\n').slice(0, 6000)}` : 'console limpo'); chrome.kill(); vite.kill(); await esperar(300); rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); }
process.exit(0);
