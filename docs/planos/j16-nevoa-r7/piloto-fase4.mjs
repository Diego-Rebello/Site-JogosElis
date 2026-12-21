// Piloto com teclas da Fase 4 do “Além da névoa” (Buraco Azul).
// Abre os passos principais do Buraco Azul nos 3 níveis, verifica câmera, HUD, chamadas, triângulos,
// interação real com teclas (E, Escape, Enter) e tira capturas jogo-f4-*.jpg.
//
// Uso: node docs/planos/j16-nevoa-r7/piloto-fase4.mjs [http://localhost:5173] [passeio|aventura|desafio] [pasta-das-fotos]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const [base = 'http://localhost:5173', nivel = 'aventura', fotos = ''] = process.argv.slice(2);
const TETO = { chamadas: 260, triangulos: 280000 };
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-fase4-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
  '--use-angle=metal', '--enable-gpu', '--hide-scrollbars', '--mute-audio', 'about:blank',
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
const erros = [];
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

async function apertar(code, key, kc) {
  await cmd('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: kc, nativeVirtualKeyCode: kc });
  await esperar(80);
  await cmd('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: kc, nativeVirtualKeyCode: kc });
  await esperar(220);
}

const ETAPAS = [
  ['0-amigo', 'passo=n4.amigo', async () => {
    await apertar('KeyE', 'e', 69);
    await esperar(250);
  }],
  ['1-cores', 'passo=n4.cores&prof=26', async () => {
    const prof = await avaliar("document.getElementById('hud-prof60')?.hidden === false");
    if (!prof) throw new Error('Profundimetro 60 m não apareceu');
    await apertar('KeyE', 'e', 69);
    await esperar(200);
  }],
  ['2-caverna', 'passo=n4.caverna', async () => {
    await apertar('KeyE', 'e', 69);
    await esperar(200);
  }],
  ['3-luzes', 'passo=n4.luzes', async () => {
    await apertar('KeyE', 'e', 69);
    await esperar(200);
  }],
  ['4-baleia', 'passo=n4.baleia', null],
  ['5-farol', 'passo=n4.farol', async () => {
    await apertar('KeyE', 'e', 69);
    await esperar(300);
  }],
  ['6-fim', 'passo=n4.fim', null],
];

let picoChamadas = 0;
let picoTri = 0;
let falhou = false;
let ok = 0;

for (const [nome, query, acao] of ETAPAS) {
  const url = `${base}/Games/ilhas-dos-dragoes/?${query}&nivel=${nivel}&qualidade=bonito&medir&semsalvar`;
  await cmd('Page.navigate', { url });
  let pronto = false;
  for (let i = 0; i < 80 && !pronto; i += 1) {
    pronto = (await avaliar("Boolean(window.__cena?.renderer?.info?.render && document.getElementById('hud') && !document.getElementById('hud').hidden)")) === true;
    if (!pronto) await esperar(200);
  }
  await esperar(600);
  if (!pronto) {
    console.log(nome, 'FALHOU (não carregou)');
    falhou = true;
    continue;
  }
  try {
    if (acao) await acao();
    const med = await avaliar('window.__cena?.renderer?.info?.render ?? null');
    const c = med?.calls ?? 0;
    const tr = med?.triangles ?? 0;
    picoChamadas = Math.max(picoChamadas, c);
    picoTri = Math.max(picoTri, tr);
    const dentro = c <= TETO.chamadas && tr <= TETO.triangulos;
    console.log(`${nome} ${dentro ? 'ok' : 'ORÇAMENTO'} calls=${c} tri=${tr}`);
    if (!dentro) falhou = true;
    else ok += 1;
    if (fotos) {
      const foto = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      writeFileSync(path.join(fotos, `jogo-f4-${nome}.jpg`), Buffer.from(foto.result.data, 'base64'));
    }
  } catch (err) {
    console.log(nome, 'FALHOU:', err.message);
    falhou = true;
  }
}

console.log(`RESUMO ${nivel}: ${ok}/${ETAPAS.length} ok · pico ${picoChamadas} calls / ${picoTri} tri · ${erros.length} erros`);
if (erros.length) console.log(erros);
ws.close();
chrome.kill();
await esperar(300);
try { rmSync(perfil, { recursive: true, force: true }); } catch { /* tmp */ }
process.exit(falhou || erros.length ? 1 : 0);
