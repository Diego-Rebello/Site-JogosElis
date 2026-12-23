// capturar.mjs — abre a caixa de areia num Chrome sem janela, joga e fotografa. Uso: node capturar.mjs [pasta] [roteiro]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const PASTA = path.resolve(process.argv[2] ?? path.dirname(fileURLToPath(import.meta.url)));
const QUAL = process.argv[3] ?? 'fotos';
const PORTA = Number(process.env.PORTA ?? 5262);
mkdirSync(PASTA, { recursive: true });

const vite = spawn('node', ['./node_modules/vite/bin/vite.js', '--port', String(PORTA), '--strictPort'], { cwd: RAIZ, stdio: 'ignore' });
const perfil = mkdtempSync(path.join(tmpdir(), 'p22-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--use-angle=metal', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const erros = [];
try {
  const wsUrl = await new Promise((ok, no) => { let t = ''; chrome.stderr.on('data', (d) => { t += d; const a = t.match(/ws:\/\/\S+/); if (a) ok(a[0]); }); setTimeout(() => no(new Error('Chrome não abriu')), 20000).unref(); });
  for (let i = 0; i < 80; i += 1) { try { if ((await fetch(`http://localhost:${PORTA}/rael/escavadeira/`)).ok) break; } catch { /* abrindo */ } await esperar(100); }
  const alvo = (await (await fetch(`http://127.0.0.1:${new URL(wsUrl).port}/json`)).json()).find(a => a.type === 'page');
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0;
  const espera = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { espera.get(m.id)?.(m); espera.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) erros.push(m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 1500));
  });
  const cmd = (method, params = {}) => new Promise((r) => { id += 1; espera.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (expression) => { const { result } = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text); return result.result.value; };
  const foto = async (nome) => { const f = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 90 }); writeFileSync(path.join(PASTA, `${nome}.jpg`), Buffer.from(f.result.data, 'base64')); };
  await cmd('Page.enable'); await cmd('Runtime.enable');
  const abrir = async (extra, w = 1440, h = 810, escala = 1) => {
    await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: escala, mobile: false });
    await cmd('Page.navigate', { url: `http://localhost:${PORTA}/rael/escavadeira/${extra}` });
    for (let i = 0; i < 100; i += 1) { await esperar(100); if (await ev('Boolean(window.__caixa)').catch(() => false)) return; }
    throw new Error(`o jogo não abriu: ${erros.join('\n')}`);
  };
  const vai = (s, x, z, ap) => ev(`__caixa.avancar(${s}, ${x}, ${z}, ${ap})`);
  const { default: roteiro } = await import(`./roteiro-${QUAL}.mjs`);
  await roteiro({ abrir, vai, ev, foto, cmd, esperar });
} finally {
  if (erros.length) console.log('ERROS NO CONSOLE:\n', [...new Set(erros)].join('\n---\n')); else console.log('console limpo');
  chrome.kill(); vite.kill();
  await esperar(300);
  rmSync(perfil, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(0);
