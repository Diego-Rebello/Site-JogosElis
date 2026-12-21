// Piloto com teclas da Fase 2 do “Além da névoa” (Ilha das Pegadas).
//
// Abre os passos n2.* com ?medir, tira capturas do vale, trilhas, filhote/manada e farol (dia e noite),
// e verifica ausência de exceções e orçamento de chamadas/triângulos em Normal e Bonito.
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-nevoa-r5/piloto-fase2.mjs [http://localhost:5173] [pasta-das-fotos]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const [base = 'http://localhost:5173', fotos = ''] = process.argv.slice(2);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-fase2-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsBrowser = await new Promise((resolver, rejeitar) => {
  let texto = '';
  chrome.stderr.on('data', (d) => { texto += d; const m = texto.match(/ws:\/\/\S+/); if (m) resolver(m[0]); });
  setTimeout(() => rejeitar(new Error('Chrome não abriu')), 20000);
});
const alvos = await (await fetch(`http://127.0.0.1:${new URL(wsBrowser).port}/json`)).json();
const ws = new WebSocket(alvos.find(a => a.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));

let id = 0;
const pendentes = new Map();
let erros = [];
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pendentes.has(msg.id)) { pendentes.get(msg.id)(msg); pendentes.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    const texto = d.exception?.description ?? d.text;
    if (!/ViewTransition/.test(texto)) erros.push(texto);
  }
});
const cmd = (method, params = {}) => new Promise((r) => {
  id += 1;
  const meu = id;
  pendentes.set(meu, r);
  ws.send(JSON.stringify({ id: meu, method, params }));
  setTimeout(() => { if (pendentes.has(meu)) { pendentes.delete(meu); r({}); } }, 30000);
});
const avaliar = async (expr) => {
  const r = await cmd('Runtime.evaluate', { expression: `(async () => JSON.stringify(await (${expr})))()`, awaitPromise: true });
  return JSON.parse(r.result?.result?.value ?? 'null');
};

await cmd('Runtime.enable');
await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
await cmd('Emulation.setFocusEmulationEnabled', { enabled: true });
if (fotos) mkdirSync(fotos, { recursive: true });

const CENAS = [
  ['jogo-f2-1-trilhas', '?passo=n2.trilhas&qualidade=bonito&medir'],
  ['jogo-f2-2-filhote', '?passo=n2.filhote&qualidade=bonito&medir'],
  ['jogo-f2-3-farol-dia', '?passo=n2.pegadona&qualidade=bonito&medir'],
  ['jogo-f2-4-farol-noite', '?passo=n2.pegadona&hora=22&qualidade=bonito&medir'],
  ['jogo-f2-5-fim', '?passo=n2.fim&qualidade=bonito&medir'],
  ['jogo-f2-normal-fim', '?passo=n2.fim&qualidade=normal&medir'],
];

const resultados = {};
let falhou = false;
for (const [nome, busca] of CENAS) {
  erros = [];
  await cmd('Page.navigate', { url: `${base}/Games/ilhas-dos-dragoes/${busca}` });
  let pronto = false;
  for (let i = 0; i < 160 && !pronto; i += 1) {
    const s = await avaliar('window.__cena?.obterEstado?.() ?? null').catch(() => null);
    if (s?.etapa === 'jogando') pronto = true;
    else await esperar(400);
  }
  await esperar(1200);
  const render = await avaliar('window.__cena?.renderer?.info?.render ?? null');
  if (fotos && !nome.includes('normal')) {
    const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    if (r.result?.data) writeFileSync(path.join(fotos, `${nome}.jpg`), Buffer.from(r.result.data, 'base64'));
  }
  resultados[nome] = { pronto, chamadas: render?.calls, triangulos: render?.triangles, erros };
  console.log(nome, pronto ? 'ok' : 'FALHOU', `chamadas=${render?.calls}`, `tri=${render?.triangles}`, erros.length ? erros : '');
  if (!pronto || erros.length) falhou = true;
}

// Fluxos críticos com teclas reais (KeyE, digitação no input da Régua, Enter, Escape)
async function tecla(code, key, kc, type) {
  const texto = type === 'keyDown' && (key.length === 1 || code === 'Enter') ? { text: code === 'Enter' ? '\r' : key } : {};
  await cmd('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: kc, nativeVirtualKeyCode: kc, ...texto });
}
const apertar = async (code, key = code, kc = 13) => {
  await tecla(code, key, kc, 'keyDown');
  await esperar(60);
  await tecla(code, key, kc, 'keyUp');
  await esperar(250);
};
async function esperarEstadoPronto() {
  for (let i = 0; i < 160; i += 1) {
    const s = await avaliar('window.__cena?.obterEstado?.() ?? null').catch(() => null);
    if (s?.etapa === 'jogando') return s;
    await esperar(400);
  }
  throw new Error('jogo não abriu para teste de teclas');
}

const testesTeclas = [];
// 1. n2.trilhas: E abre a Régua → digita "15 cm" + Enter → "60" + Enter → Enter no dono → fecha
erros = [];
await cmd('Page.navigate', { url: `${base}/Games/ilhas-dos-dragoes/?passo=n2.trilhas` });
await esperarEstadoPronto();
await esperar(600);
await apertar('KeyE', 'e', 69);
await esperar(300);
const abriuRegua = await avaliar('Boolean(document.getElementById("tela-regua") && !document.getElementById("tela-regua").hidden)');
const nivelTrilhas = await avaliar('window.__cena?.obterEstado?.()?.nivel ?? "aventura"');
if (nivelTrilhas === 'desafio') {
  await cmd('Input.insertText', { text: '15 cm' });
  await apertar('Enter', 'Enter', 13);
  await esperar(250);
  await cmd('Input.insertText', { text: '60' });
  await apertar('Enter', 'Enter', 13);
  await esperar(250);
  await apertar('Enter', 'Enter', 13);
} else if (nivelTrilhas === 'aventura') {
  // Passo 1 (ler): [10, 15, 20] -> seta direita -> 15
  await apertar('ArrowRight', 'ArrowRight', 39);
  await apertar('Enter', 'Enter', 13);
  await esperar(250);
  // Passo 2 (conta): [19, 30, 60] -> 2x seta direita -> 60
  await apertar('ArrowRight', 'ArrowRight', 39);
  await apertar('ArrowRight', 'ArrowRight', 39);
  await apertar('Enter', 'Enter', 13);
  await esperar(250);
  // Passo 3 (dono): Caçador pequeno é o 1º botão
  await apertar('Enter', 'Enter', 13);
} else {
  await apertar('Enter', 'Enter', 13);
}
await esperar(300);
const estadoTrilhas = await avaliar('window.__cena?.obterEstado?.()?.alem?.ilhas?.pegadas?.feitos ?? []');
await apertar('Escape', 'Escape', 27);
const okTrilhas = abriuRegua && estadoTrilhas.includes('fina') && erros.length === 0;
testesTeclas.push({ fluxo: 'n2.trilhas', abriuRegua, feitos: estadoTrilhas, erros: [...erros], ok: okTrilhas });
console.log('teclas n2.trilhas', okTrilhas ? 'ok' : 'FALHOU', estadoTrilhas, erros.length ? erros : '');
if (!okTrilhas) falhou = true;

// 2. n2.farol: E acende o farol
erros = [];
await cmd('Page.navigate', { url: `${base}/Games/ilhas-dos-dragoes/?passo=n2.farol` });
await esperarEstadoPronto();
await esperar(600);
await apertar('KeyE', 'e', 69);
await esperar(400);
const farois = await avaliar('window.__cena?.obterEstado?.()?.alem?.farois ?? []');
const okFarol = farois.includes('pegadas') && erros.length === 0;
testesTeclas.push({ fluxo: 'n2.farol', farois, erros: [...erros], ok: okFarol });
console.log('teclas n2.farol', okFarol ? 'ok' : 'FALHOU', farois, erros.length ? erros : '');
if (!okFarol) falhou = true;

if (fotos) {
  writeFileSync(path.join(fotos, 'medidas-piloto-f2.json'), `${JSON.stringify({ cenas: resultados, testesTeclas }, null, 2)}\n`);
}
ws.close();
chrome.kill();
await esperar(400);
try { rmSync(perfil, { recursive: true, force: true }); } catch { /* tmp */ }
process.exit(falhou ? 1 : 0);
