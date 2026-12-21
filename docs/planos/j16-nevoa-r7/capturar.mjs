// Captura em lote da referência R7 (“Buraco Azul”).
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [base = 'http://localhost:5173', so] = process.argv.slice(2);
const PAGINA = `${base}/docs/planos/j16-nevoa-r7/`;

const CAPTURAS = [
  ['anel-cima', '?vista=anel-cima'],
  ['borda-cima', '?vista=borda-cima'],
  ['borda-baixo', '?vista=borda-baixo'],
  ['prof-5', '?vista=prof-5'],
  ['prof-15', '?vista=prof-15'],
  ['prof-26-com', '?vista=prof-26-com'],
  ['prof-26-sem', '?vista=prof-26-sem'],
  ['prof-40-com', '?vista=prof-40-com'],
  ['prof-40-sem', '?vista=prof-40-sem'],
  ['prof-58-com', '?vista=prof-58-com'],
  ['prof-58-sem', '?vista=prof-58-sem'],
  ['parede-frente', '?vista=parede-frente'],
  ['caverna', '?vista=caverna'],
  ['caminho-luzes', '?vista=caminho-luzes'],
  ['filhote-anel', '?vista=filhote-anel'],
  ['abertura-recife', '?vista=abertura-recife'],
  ['salto-por-do-sol', '?vista=salto-por-do-sol'],
  ['tela-profundimetro', '?vista=prof-26-com&tela=profundimetro'],
  ['tela-cores', '?vista=prof-26-com&tela=cores'],
  ['tela-estalactite', '?vista=caverna&tela=estalactite'],
].filter(([nome]) => !so || nome === so);

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'captura-r7-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsBrowser = await new Promise((resolver, rejeitar) => {
  let texto = '';
  chrome.stderr.on('data', d => { texto += d; const m = texto.match(/ws:\/\/\S+/); if (m) resolver(m[0]); });
  setTimeout(() => rejeitar(new Error('Chrome não abriu')), 20000);
});
const porta = new URL(wsBrowser).port;
const alvos = await (await fetch(`http://127.0.0.1:${porta}/json`)).json();
const ws = new WebSocket(alvos.find(a => a.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));

let id = 0;
const pendentes = new Map();
let erros = [];
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pendentes.has(msg.id)) { pendentes.get(msg.id)(msg); pendentes.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') {
    erros.push(`EXCEÇÃO: ${msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text}`);
  }
});
const cmd = (method, params = {}) => new Promise((r) => { id += 1; pendentes.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const avaliar = async expr => JSON.parse((await cmd('Runtime.evaluate', { expression: `JSON.stringify(${expr})` })).result?.result?.value ?? 'null');

await cmd('Runtime.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
mkdirSync(path.join(AQUI, 'capturas'), { recursive: true });
const medidas = {};
let falhou = false;
for (const [nome, busca] of CAPTURAS) {
  erros = [];
  await cmd('Page.navigate', { url: `${PAGINA}${busca}&parado` });
  let pronto = false;
  for (let i = 0; i < 200 && !pronto; i += 1) {
    pronto = (await avaliar("document.title === 'pronto'")) === true;
    if (!pronto) await esperar(200);
  }
  await esperar(200);
  const desenho = await avaliar('window.__cena?.renderer?.info?.render ?? null');
  const caixas = await avaliar(`Object.fromEntries([...document.querySelectorAll('[data-ref]')].map(el => {
    const r = el.getBoundingClientRect();
    return [el.dataset.ref, { x: Math.round(r.x), y: Math.round(r.y), l: Math.round(r.width), a: Math.round(r.height),
      corta: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1 }];
  }))`);
  const foto = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(path.join(AQUI, 'capturas', `${nome}.jpg`), Buffer.from(foto.result.data, 'base64'));
  medidas[nome] = { busca, chamadas: desenho?.calls, triangulos: desenho?.triangles, caixas, erros };
  console.log(nome, pronto ? 'ok' : 'FALHOU', `chamadas=${desenho?.calls}`, `tri=${desenho?.triangles}`, erros.length ? erros : '');
  if (!pronto || erros.length) falhou = true;
}
if (!so) writeFileSync(path.join(AQUI, 'capturas', 'medidas.json'), `${JSON.stringify(medidas, null, 2)}\n`);
ws.close();
chrome.kill();
await esperar(400);
try { rmSync(perfil, { recursive: true, force: true }); } catch { /* tmp */ }
process.exit(falhou ? 1 : 0);
