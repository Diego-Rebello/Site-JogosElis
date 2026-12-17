// Captura em lote da referência R3: abre o Chrome sem janela UMA vez e tira todas as capturas,
// medindo as caixas das telas (elementos com data-ref) e as chamadas de desenho de cada vista.
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-expansao-r3/capturar.mjs [http://localhost:5173] [só-este-nome]
// Um terceiro argumento é somado à URL (ex.: '&cam=1,2,3&mira=4,5,6', para enquadrar).
// Grava docs/planos/j16-expansao-r3/capturas/<nome>.jpg e capturas/medidas.json.
// Usa SwiftShader (igual em qualquer Mac). As partículas (Points) não aparecem aqui: a R3 só usa malhas.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [base = 'http://localhost:5173', so, extra = ''] = process.argv.slice(2);
const PAGINA = `${base}/docs/planos/j16-expansao-r3/`;

export const CAPTURAS = [
  ['licao-1', '?vista=licao-1'],
  ['licao-1-passeio', '?vista=licao-1&nivel=passeio'],
  ['licao-2', '?vista=licao-2'],
  ['licao-3', '?vista=licao-3'],
  ['cochilo', '?vista=cochilo'],
  ['voo-v', '?vista=voo-v'],
  ['chegada', '?vista=chegada'],
  ['festa', '?vista=festa'],
  ['santuario', '?vista=santuario'],
  ['tela-licao-1', '?vista=licao-1&tela=licao'],
  ['tela-licao-3', '?vista=licao-3&tela=licao&licao=3'],
  ['tela-bando', '?vista=voo-v&tela=bando'],
  ['tela-festa-noite', '?vista=chegada&tela=festa-noite'],
  ['tela-cartao-final', '?vista=festa&tela=cartao-final'],
  ['tela-passeios', '?vista=santuario&tela=passeios'],
  ['tela-pedido', '?vista=santuario&tela=pedido'],
  ['tela-pedido-passeio', '?vista=santuario&tela=pedido&nivel=passeio'],
  ['tela-foto', '?vista=santuario&tela=foto'],
].filter(([nome]) => !so || nome === so);

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'captura-r3-'));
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
  if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
    erros.push(`${msg.params.type}: ${msg.params.args.map(a => a.value ?? a.description).join(' ')}`);
  }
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
  await cmd('Page.navigate', { url: `${PAGINA}${busca}${extra}&parado` });
  let pronto = false;
  for (let i = 0; i < 200 && !pronto; i += 1) {
    pronto = (await avaliar("document.title === 'pronto'")) === true;
    if (!pronto) await esperar(200);
  }
  await esperar(300); // imagens das telas
  const desenho = await avaliar('window.__cena?.renderer?.info?.render ?? null');
  const caixas = await avaliar(`Object.fromEntries([...document.querySelectorAll('[data-ref]')].map(el => {
    const r = el.getBoundingClientRect();
    return [el.dataset.ref, { x: Math.round(r.x), y: Math.round(r.y), l: Math.round(r.width), a: Math.round(r.height),
      corta: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1 }];
  }))`);
  const foto = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(path.join(AQUI, 'capturas', `${nome}.jpg`), Buffer.from(foto.result.data, 'base64'));
  medidas[nome] = { busca, chamadas: desenho?.calls, triangulos: desenho?.triangles, caixas, erros };
  console.log(nome, pronto ? 'ok' : 'NÃO FICOU PRONTA', `chamadas=${desenho?.calls}`, erros.length ? erros : '');
  if (!pronto || erros.some(e => e.startsWith('EXCEÇÃO'))) falhou = true;
}
if (!so) writeFileSync(path.join(AQUI, 'capturas', 'medidas.json'), `${JSON.stringify(medidas, null, 2)}\n`);
ws.close();
chrome.kill();
await esperar(500);
try { rmSync(perfil, { recursive: true, force: true }); } catch { /* pasta temporária */ }
process.exit(falhou ? 1 : 0);
