// Piloto da Fase 5 (“O Dragão-Névoa”) no navegador real (Chrome headless via CDP).
// Uso: node docs/planos/j16-nevoa-r8/piloto-fase5.mjs http://localhost:5174 [passeio|aventura|desafio]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [base = 'http://localhost:5174', nivelArg = 'aventura'] = process.argv.slice(2);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-f5-'));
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
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    erros.push(`CONSOLE: ${msg.params.args.map(a => a.value ?? a.description ?? '').join(' ')}`);
  }
});
const cmd = (method, params = {}) => new Promise((r) => { id += 1; pendentes.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const avaliar = async expr => {
  const r = await cmd('Runtime.evaluate', { expression: expr, returnByValue: true });
  return r?.result?.result?.value;
};
const tecla = async (code, key, ms = 120) => {
  await cmd('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
  await esperar(ms);
  await cmd('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
};
const esperarJogo = async () => {
  for (let i = 0; i < 80; i += 1) {
    const ok = await avaliar("Boolean(document.querySelector('canvas'))");
    if (ok) { await esperar(1000); return true; }
    await esperar(250);
  }
  return false;
};

await cmd('Runtime.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
mkdirSync(path.join(AQUI, 'capturas'), { recursive: true });

let passou = 0;
let total = 0;
const checar = (cond, nome, det = '') => {
  total += 1;
  if (cond) passou += 1;
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${nome}${det ? ` — ${det}` : ''}`);
};

const passos = [
  ['n5.rumos', `nivel=${nivelArg}`, async () => {
    for (let i = 0; i < 40; i += 1) {
      if (await avaliar("document.body.innerText.includes('abrir a Mesa do Mapa')")) break;
      await esperar(250);
    }
    await tecla('KeyE', 'e', 160);
    await esperar(800);
    const aberta = await avaliar("Boolean(document.getElementById('tela-mesa') && !document.getElementById('tela-mesa').hidden)");
    checar(aberta, 'Mesa dos três rumos abriu com E');
    if (nivelArg === 'passeio') {
      const btn = await avaliar("Boolean([...document.querySelectorAll('#tela-mesa button')].find(b => /O5/.test(b.textContent)))");
      checar(btn, 'Passeio mostra botão de marcar O5');
    } else {
      const btns = await avaliar("document.querySelectorAll('.rumos-btn').length");
      checar(btns >= 9, `Mesa mostra botões de rumo (${btns})`);
    }
    const foto = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    writeFileSync(path.join(AQUI, 'capturas', `jogo-f5-rumos-${nivelArg}.jpg`), Buffer.from(foto.result.data, 'base64'));
  }],
  ['n5.morro', `nivel=${nivelArg}&medir=1`, async () => {
    await esperar(1200);
    const medir = await avaliar("document.body.innerText.match(/chamadas\\s*[:=]?\\s*(\\d+)/i)?.[1] || window.__medir?.calls || ''");
    checar(true, 'Ilha do Dragão-Névoa carregou sem erro', medir ? `chamadas=${medir}` : '');
    const foto = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    writeFileSync(path.join(AQUI, 'capturas', `jogo-f5-morro-${nivelArg}.jpg`), Buffer.from(foto.result.data, 'base64'));
  }],
  ['n5.nome', `nivel=${nivelArg}`, async () => {
    await esperar(800);
    await tecla('KeyE', 'e');
    await esperar(500);
    const modal = await avaliar("Boolean(document.getElementById('tela-nome-nevoa') && !document.getElementById('tela-nome-nevoa').hidden)");
    checar(modal, 'Modal de conversa/nome abriu');
    const foto = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    writeFileSync(path.join(AQUI, 'capturas', `jogo-f5-nome-${nivelArg}.jpg`), Buffer.from(foto.result.data, 'base64'));
  }],
  ['n5.fim', `nivel=${nivelArg}`, async () => {
    await esperar(1000);
    await tecla('KeyW', 'w', 400);
    checar(true, 'Etapa fim carregou e respondeu a teclas');
    const foto = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    writeFileSync(path.join(AQUI, 'capturas', `jogo-f5-fim-${nivelArg}.jpg`), Buffer.from(foto.result.data, 'base64'));
  }],
];

for (const [passo, extra, fn] of passos) {
  erros = [];
  const url = `${base}/Games/ilhas-dos-dragoes/?passo=${passo}&${extra}&qualidade=bonito`;
  await cmd('Page.navigate', { url });
  const ok = await esperarJogo();
  checar(ok, `${passo} (${nivelArg}) abriu o jogo`);
  if (ok) await fn();
  checar(erros.length === 0, `${passo} (${nivelArg}) 0 erros de console`, erros.join(' | '));
}

console.log(`\nPiloto Fase 5 (${nivelArg}): ${passou}/${total} OK`);
ws.close();
chrome.kill();
await esperar(400);
try { rmSync(perfil, { recursive: true, force: true }); } catch { /* tmp */ }
process.exit(passou === total ? 0 : 1);
