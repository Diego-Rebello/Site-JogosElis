// piloto-fase1.mjs — Piloto completo da Fase 1 do Vale dos Dinos (P21, Etapa 1F).
// Verifica: 0 falas sem Enter, coleta/persistência de estrelas, Missões 1–3, nascimento do Tricerátops,
// Enter fala/cala, limites da seção 6.3 (chamadas, triângulos, botões, CPU 4x) e modo offline (SW).
//
// Uso:
//   GPU=1 node docs/planos/p21-referencia/piloto-fase1.mjs

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../../..');
const DIST = path.join(RAIZ, 'dist');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CAPTURAS = path.join(RAIZ, 'docs/planos/p21-capturas');

const TIPOS = {
  '.html': 'text/html; charset=UTF-8', '.js': 'application/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.webmanifest': 'application/octet-stream', '.json': 'application/json',
};

function servirDist() {
  const srv = createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let arq = path.join(DIST, pathname);
    if (existsSync(arq) && statSync(arq).isDirectory()) arq = path.join(arq, 'index.html');
    if (!existsSync(arq)) { res.writeHead(404).end('404'); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' })
      .end(readFileSync(arq));
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

const vite = spawn('node', ['./node_modules/vite/bin/vite.js', '--port', '5211', '--strictPort'], { cwd: RAIZ, stdio: 'ignore' });
const srvDist = await servirDist();
const urlDist = `http://127.0.0.1:${srvDist.address().port}`;
await esperar(1800);

const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-p21-f1-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
  ...(process.env.GPU ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
  '--hide-scrollbars', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });

const wsBrowser = await new Promise((res, rej) => {
  let texto = '';
  chrome.stderr.on('data', (d) => { texto += d; const m = texto.match(/ws:\/\/\S+/); if (m) res(m[0]); });
  setTimeout(() => rej(new Error('Chrome não abriu')), 20000);
});
const porta = new URL(wsBrowser).port;
const alvos = await (await fetch(`http://127.0.0.1:${porta}/json`)).json();
const ws = new WebSocket(alvos.find(a => a.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));

let id = 0;
const pendentes = new Map();
const erros = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pendentes.has(m.id)) { pendentes.get(m.id)(m); pendentes.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') {
    erros.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  }
});
const cmd = (method, params = {}) => new Promise(r => { id += 1; pendentes.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async expr => JSON.parse((await cmd('Runtime.evaluate', { expression: `JSON.stringify(${expr})` })).result?.result?.value ?? 'null');
const evAsync = async expr => (await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const tecla = async (code, key, vk, holdMs = 80) => {
  await cmd('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: vk });
  await esperar(holdMs);
  await cmd('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk });
};

await cmd('Page.enable');
await cmd('Runtime.enable');
await cmd('Network.enable');
await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `
  window.__falas = [];
  window.__cancelados = 0;
  const synth = window.speechSynthesis || (window.speechSynthesis = { getVoices: () => [{ name: 'PT', lang: 'pt-BR' }], addEventListener() {}, removeEventListener() {} });
  synth.speak = (u) => {
    if (u && u.text && u.text.trim()) window.__falas.push(u.text);
    setTimeout(() => u && u.onstart && u.onstart(), 10);
    setTimeout(() => u && u.onend && u.onend(), 1200);
  };
  synth.cancel = () => { window.__cancelados += 1; };
  if (!window.SpeechSynthesisUtterance) window.SpeechSynthesisUtterance = function(t) { this.text = t; };
` });
await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
mkdirSync(CAPTURAS, { recursive: true });

let falhou = false;
const conferir = (cond, msg) => {
  console.log(cond ? 'OK  ' : 'FAIL', msg);
  if (!cond) falhou = true;
};

try {
  // 1. Tela inicial escolha -> 0 palavras -> Brincar
  await cmd('Page.navigate', { url: 'http://localhost:5211/rael/vale-dos-dinos/' });
  for (let i = 0; i < 60 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150);
  await ev('localStorage.clear()');
  await cmd('Page.navigate', { url: 'http://localhost:5211/rael/vale-dos-dinos/' });
  for (let i = 0; i < 60 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150);
  await esperar(250);
  const textoInicio = await ev('document.body.innerText.trim()');
  conferir(textoInicio === '', `Tela escolha sem palavras (obtido: "${textoInicio}")`);
  await ev('document.querySelector("[data-ref=comecar]").click()');
  await esperar(350);

  // 2. Anda com ArrowUp, pega >= 3 estrelas na clareira, recarrega e confere persistência
  await tecla('ArrowUp', 'ArrowUp', 38, 1900);
  await esperar(250);
  const estrelasAntes = await ev('window.__cena.estadoEstrelas.pegas.size');
  conferir(estrelasAntes >= 3, `Coletou ${estrelasAntes} estrelas andando com ArrowUp`);

  await cmd('Page.navigate', { url: 'http://localhost:5211/rael/vale-dos-dinos/' });
  for (let i = 0; i < 60 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150);
  await ev('document.querySelector("[data-ref=comecar]").click()');
  await esperar(300);
  const estrelasDepois = await ev('window.__cena.estadoEstrelas.pegas.size');
  conferir(estrelasDepois === estrelasAntes, `Estrelas preservadas após recarregar (${estrelasDepois})`);

  // 3. Missão 1 (Ovos perdidos) com reload no meio
  for (const [ox, oz] of [[-20, 22], [0, 6]]) {
    await ev(`window.__cena.moverPara(${ox}, ${oz}, 0)`);
    await esperar(220);
  }
  await cmd('Page.navigate', { url: 'http://localhost:5211/rael/vale-dos-dinos/' });
  for (let i = 0; i < 60 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150);
  await ev('document.querySelector("[data-ref=comecar]").click()');
  await esperar(300);
  const m1Parcial = await ev('window.__cena.estadoMissoes.atual?.itens?.[0] === true');
  conferir(m1Parcial, 'Missão 1 preserva ovo entregue após recarregar');

  for (const [ox, oz] of [[22, 18], [0, 6], [14, -14], [0, 6]]) {
    await ev(`window.__cena.moverPara(${ox}, ${oz}, 0)`);
    await esperar(220);
  }
  const m1Feita = await ev('Boolean(window.__cena.estadoMissoes.concluidas.m1?.feita)');
  conferir(m1Feita, 'Missão 1 concluída');

  // 4. Missão 2 (Frutas do alto com rugido) + estrela rugido
  await ev('window.__cena.moverPara(-60, -10, 0)');
  await esperar(120);
  await tecla('Space', ' ', 32, 80);
  await esperar(950);
  for (const [ax, az] of [[-52, -12], [-72, 7], [-58, 18]]) {
    await ev(`window.__cena.moverPara(${ax}, ${az + 3.2}, 0)`);
    await esperar(140);
    await tecla('Space', ' ', 32, 80);
    await esperar(950);
    const posFruta = await ev('Object.values(window.__cena.estadoMissoes.derrubados.m2 || {})[0]');
    if (posFruta) {
      await ev(`window.__cena.moverPara(${posFruta.x}, ${posFruta.z}, 0)`);
      await esperar(180);
    }
    await ev('window.__cena.moverPara(-62, -4, 0)');
    await esperar(220);
  }
  const m2Feita = await ev('Boolean(window.__cena.estadoMissoes.concluidas.m2?.feita)');
  conferir(m2Feita, 'Missão 2 concluída');

  // 5. Missão 3 (Filhotes na fila) + nascimento do Tricerátops
  for (const [fx, fz] of [[-84, -8], [-46, -20], [-30, -8], [-66, 22]]) {
    await ev(`window.__cena.moverPara(${fx}, ${fz}, 0)`);
    await esperar(180);
  }
  await ev('window.__cena.moverPara(-50, 14, 0)');
  await esperar(120);
  await tecla('Space', ' ', 32, 80); // sustinho no meio da entrega!
  await esperar(250);
  const m3Feita = await ev('Boolean(window.__cena.estadoMissoes.concluidas.m3?.feita)');
  const triNasceu = await ev('window.__cena.salvo.nascidos.includes("tri")');
  conferir(m3Feita, 'Missão 3 concluída (mesmo com sustinho)');
  conferir(triNasceu, 'Tricerátops nasceu após as 3 missões');

  // Espera ovo abrir e captura 1f-nascimento.jpg
  await esperar(2600);
  const fNasc = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(path.join(CAPTURAS, '1f-nascimento.jpg'), Buffer.from(fNasc.result.data, 'base64'));
  // Pula restante da eclosão e troca para Tricerátops
  await tecla('Space', ' ', 32, 80);
  await esperar(250);
  await tecla('Digit2', '2', 50, 80);
  await esperar(200);
  const souTri = await ev('window.__cena.estadoAndar.especie === "tri"');
  conferir(souTri, 'Trocou para Tricerátops com tecla 2');
  await tecla('Space', ' ', 32, 80);
  await esperar(200);

  // 6. REGRA DO SILÊNCIO: 0 falas até aqui!
  const falasSemEnter = await ev('window.__falas.length');
  conferir(falasSemEnter === 0, `Regra do silêncio: ${falasSemEnter} falas antes do Enter (esperado 0)`);

  // 7. Enter fala 1x, Enter falando cala
  await tecla('Enter', 'Enter', 13, 80);
  await esperar(150);
  const falasApos1 = await ev('window.__falas.length');
  conferir(falasApos1 === 1, `1º Enter falou 1 vez (total: ${falasApos1})`);
  await esperar(450);
  await tecla('Enter', 'Enter', 13, 80);
  await esperar(150);
  const falasCalar = await ev('window.__falas.length');
  conferir(falasCalar === 1, `2º Enter calou sem nova fala (total: ${falasCalar})`);

  // 8. Limites da seção 6.3 (chamadas, triângulos, botões e CPU 4x)
  const renderStats = await ev(`({
    calls: window.__cena.renderer.info.render.calls,
    tri: window.__cena.renderer.info.render.triangles,
    pequenos: [...document.querySelectorAll('#hud button')].filter(b => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (r.width < 63.5 || r.height < 63.5);
    }).length,
  })`);
  conferir(renderStats.calls <= 80, `Chamadas <= 80 (${renderStats.calls})`);
  conferir(renderStats.tri <= 250000, `Triângulos <= 250.000 (${renderStats.tri})`);
  conferir(renderStats.pequenos === 0, `Todos os botões visíveis >= 64 px (pequenos: ${renderStats.pequenos})`);

  await cmd('Emulation.setCPUThrottlingRate', { rate: 4 });
  const p95 = await evAsync(`new Promise(resolve => {
    const tempos = [];
    let ant = performance.now();
    const passo = () => {
      const agora = performance.now();
      tempos.push(agora - ant);
      ant = agora;
      if (tempos.length >= 60) {
        tempos.sort((a, b) => a - b);
        resolve(Number(tempos[Math.floor(tempos.length * 0.95)].toFixed(2)));
      } else {
        requestAnimationFrame(passo);
      }
    };
    requestAnimationFrame(passo);
  })`);
  await cmd('Emulation.setCPUThrottlingRate', { rate: 1 });
  console.log(`INFO p95 CPU 4x: ${p95} ms`);

  // 9. Teste offline contra dist/
  await cmd('Page.navigate', { url: `${urlDist}/rael/vale-dos-dinos/` });
  for (let i = 0; i < 60 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150);
  const swOk = await evAsync(`(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg && reg.active);
  })()`);
  conferir(swOk === true, `Service Worker ativo no dist (${swOk})`);
  await cmd('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await cmd('Page.navigate', { url: `${urlDist}/rael/vale-dos-dinos/` });
  for (let i = 0; i < 60 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150);
  const offlineOk = await ev('!!document.querySelector("[data-ref=comecar]") && !!document.getElementById("mundo")');
  conferir(offlineOk, `Abre offline depois da 1ª visita (${offlineOk})`);
  conferir(erros.length === 0, `Zero erros no console (${erros.length})`);
  if (erros.length) console.log('ERROS:', erros);
} finally {
  ws.close();
  chrome.kill();
  vite.kill();
  srvDist.close();
  await esperar(300);
  try { rmSync(perfil, { recursive: true, force: true }); } catch {}
}

process.exit(falhou ? 1 : 0);
