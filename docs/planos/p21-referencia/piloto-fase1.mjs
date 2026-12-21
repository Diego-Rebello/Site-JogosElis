// piloto-fase1.mjs — Piloto completo da Fase 1 do Vale dos Dinos (P21, Etapa 1F).
// JOGA COM TECLAS: nada de mover o dino por fora. O caminho sai do mesmo A* das pegadas da ajuda, e o piloto
// segura ↑ ← → como uma criança. Um gravador no navegador mede todos os quadros da partida.
// Verifica: 0 falas sem Enter, estrelas, Missões 1–3 com recarga no meio, fila lisa, nascimento do Tricerátops,
// ajuda (fala, cala e viagem da câmera), limites da seção 6.3 e modo offline.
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
import { obstaculosDoVale } from '../../../rael/vale-dos-dinos/andar.js';
import { calcularCaminho, criarGradeCaminho } from '../../../rael/vale-dos-dinos/caminho.js';
import * as V from '../../../rael/vale-dos-dinos/vale.js';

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
  // Gravador: maiores chamadas e triângulos, e a fila quadro a quadro.
  window.__grav = { quadros: 0, calls: 0, tri: 0, onde: null, trocas: 0, tranco: 0, seg: 0, camMin: 99 };
  (() => {
    const g = window.__grav; let ant = {}; let tAnt = 0;
    const passo = (agora) => {
      requestAnimationFrame(passo);
      const c = window.__cena; if (!c || !c.estadoAndar) return;
      if ((g.espera = (g.espera ?? 0) + 1) < 5) return; // os primeiros quadros ainda contam a tela inicial
      const dt = (agora - tAnt) / 1000; tAnt = agora; g.quadros += 1;
      const r = c.renderer.info.render;
      g.calls = Math.max(g.calls, r.calls);
      if (r.triangles > g.tri) { g.tri = r.triangles; g.onde = [Math.round(c.estadoAndar.x), Math.round(c.estadoAndar.z)]; }
      g.camMin = Math.min(g.camMin, c.camera.position.y - c.alturaChaoCamera());
      if (c.fila.ordem.length && dt < 0.03 && Math.abs(c.estadoAndar.velocidade) > 5) {
        g.seg += dt;
        for (const id of c.fila.ordem) { const f = c.fila.filhotes[id]; const a = ant[id];
          if (a && a.andando !== f.andando) g.trocas += 1;
          ant[id] = { andando: f.andando }; }
      } else ant = {};
    };
    requestAnimationFrame(passo);
  })();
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

const grade = criarGradeCaminho([...obstaculosDoVale(),
  ...['m2-arvore-1', 'm2-arvore-2', 'm2-arvore-3'].map(i => ({ ...V.PONTO_POR_ID[i], raio: 0.45 })),
  { ...V.NINHO, raio: 2.3 }]);
const TECLA = { frente: ['ArrowUp', 38], esquerda: ['ArrowLeft', 37], direita: ['ArrowRight', 39] };
const apertadas = new Set();
const segurar = async (nome, sim) => {
  if (apertadas.has(nome) === sim) return;
  apertadas[sim ? 'add' : 'delete'](nome);
  const [code, vk] = TECLA[nome];
  await cmd('Input.dispatchKeyEvent', { type: sim ? 'keyDown' : 'keyUp', code, key: code, windowsVirtualKeyCode: vk });
};
const soltarTudo = async () => { for (const n of [...apertadas]) await segurar(n, false); };
const lerDino = () => ev('(({ x, z, rumo, especie }) => ({ x, z, rumo, especie }))(window.__cena.estadoAndar)');

/** Leva o dino até `alvo` só com ↑ ← →. Devolve false se ficar 25 s sem chegar. */
async function andarAte(alvo, raio = 1.6) {
  const inicio = Date.now();
  let e = await lerDino();
  const rota = calcularCaminho(grade, e, alvo);
  let i = Math.min(1, rota.length - 1);
  while (Date.now() - inicio < 25000) {
    e = await lerDino();
    if (Math.hypot(alvo.x - e.x, alvo.z - e.z) <= raio) { await soltarTudo(); return true; }
    while (i < rota.length - 1 && Math.hypot(rota[i].x - e.x, rota[i].z - e.z) < 3) i += 1;
    const p = rota[i];
    const quer = (Math.atan2(p.x - e.x, -(p.z - e.z)) * 180) / Math.PI;
    const erro = ((quer - e.rumo + 540) % 360) - 180;
    await segurar('esquerda', erro < -7);
    await segurar('direita', erro > 7);
    await segurar('frente', Math.abs(erro) < 55);
    await esperar(12);
  }
  await soltarTudo();
  return false;
}
const P = V.PONTO_POR_ID;
const pronto = async () => { for (let i = 0; i < 60 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150); };
const abrir = async () => { await cmd('Page.navigate', { url: 'http://localhost:5211/rael/vale-dos-dinos/' }); await pronto(); await esperar(400); };
const missoes = () => ev('(({ atual, parciais, concluidas, carregando, seguindo }) => ({ atual, parciais, concluidas, carregando, seguindo }))(window.__cena.estadoMissoes)');
const foto = async (nome) => {
  const f = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(path.join(CAPTURAS, nome), Buffer.from(f.result.data, 'base64'));
};
const gravados = [];
const guardarGravacao = async () => gravados.push(await ev('window.__grav'));
const espaco = () => tecla('Space', ' ', 32, 80);
const enter = () => tecla('Enter', 'Enter', 13, 80);

try {
  // 1. Tela inicial sem palavras; Enter começa
  await cmd('Page.navigate', { url: 'http://localhost:5211/rael/vale-dos-dinos/' });
  await pronto();
  await ev('localStorage.clear()');
  await abrir();
  const textoInicio = await ev('document.body.innerText.trim()');
  conferir(textoInicio === '', `Tela escolha sem palavras (obtido: "${textoInicio}")`);
  await enter();
  await esperar(350);

  // 2. Missão 1, com estrelas no caminho, troca de missão e recarga no meio
  const levarOvo = async (n) => (await andarAte(P[`m1-ovo-${n}`])) && andarAte(V.NINHO, 4.6);
  conferir(await andarAte({ x: 0, z: 22 }), 'Andou da largada até perto do ninho');
  const estrelasAntes = await ev('window.__cena.estadoEstrelas.pegas.size');
  conferir(estrelasAntes >= 3, `Pegou ${estrelasAntes} estrelas andando`);
  conferir(await levarOvo(1), 'Levou o 1.º ovo até o ninho');
  await andarAte(P['m2-filhote'], 7);
  conferir((await missoes()).atual?.id === 'm2', 'Passar pelo filhote troca a missão do alto da tela');
  await guardarGravacao();
  await abrir();
  await enter();
  await esperar(300);
  let m = await missoes();
  conferir(m.parciais.m1?.[0] === true, 'O ovo entregue continua entregue depois de trocar de missão e recarregar');
  conferir(await ev('window.__cena.estadoEstrelas.pegas.size') >= estrelasAntes, 'Estrelas preservadas após recarregar');

  // 3. Missão 2: ruge perto de cada árvore, pega a fruta no chão e leva
  for (const n of [1, 2, 3]) {
    await andarAte(P[`m2-arvore-${n}`], 5);
    await espaco();
    await esperar(750);
    const fruta = await ev(`window.__cena.estadoMissoes.derrubados.m2?.[${n - 1}] ?? null`);
    if (fruta && (await missoes()).carregando === null) await andarAte(fruta, 1.8);
    if (n === 1) await foto('1e-fruta.jpg');
    await andarAte(P['m2-filhote'], 4.5);
    await esperar(80);
  }
  m = await missoes();
  conferir(m.concluidas.m2?.feita === true, 'Missão 2 concluída só com teclas');
  const casas = await ev('document.querySelectorAll(".missao__casa--feita").length');
  conferir(casas === 3, `As 3 casinhas aparecem cheias no fim da missão (${casas})`);

  // 4. Missão 3: os 4 filhotes em fila, com um rugido perto da mamãe no meio da entrega
  for (const n of [4, 3, 1, 2]) await andarAte(P[`m3-filhote-${n}`], 2.2);
  conferir((await missoes()).seguindo.length === 4, '4 filhotes na fila');
  for (const alvo of [{ x: -62, z: 26 }, { x: -76, z: 14 }, { x: -64, z: 10 }]) await andarAte(alvo, 2.5);
  await segurar('frente', true);
  await esperar(500);
  await foto('1e-fila.jpg');
  await soltarTudo();
  await andarAte(P['m3-mae'], 9);
  await espaco();
  await andarAte(P['m3-mae'], 5.2);
  await esperar(200);
  conferir((await missoes()).concluidas.m3?.feita === true, 'Missão 3 concluída, mesmo rugindo perto da mamãe');

  // 5. Falta a Missão 1: termina os ovos e o Tricerátops nasce. Com ↑ apertado, o dino espera parado.
  await levarOvo(2);
  await andarAte(P['m1-ovo-3']);
  await andarAte(V.NINHO, 4.6);
  await esperar(120);
  conferir(await ev('window.__cena.salvo.nascidos.includes("tri")'), 'Tricerátops nasceu após as 3 missões');
  const antesDoNascimento = await lerDino();
  await segurar('frente', true);
  await esperar(2700);
  await foto('1f-nascimento.jpg');
  const duranteONascimento = await lerDino();
  conferir(Math.hypot(antesDoNascimento.x - duranteONascimento.x, antesDoNascimento.z - duranteONascimento.z) < 1.2, 'O dino não sai andando sozinho durante o nascimento');
  await soltarTudo();
  await espaco(); // pula o resto
  await esperar(250);
  conferir(await ev('document.querySelector(\'[data-dino="tri"]\').classList.contains("chamar")'), 'O botão do Tricerátops fica aceso');
  await tecla('Digit2', '2', 50, 80);
  await esperar(200);
  conferir((await lerDino()).especie === 'tri', 'Trocou para Tricerátops com a tecla 2');
  conferir(await ev('!document.querySelector(".dinos .chamar")'), 'O botão apaga depois que ele troca');

  // 6. REGRA DO SILÊNCIO: a partida inteira sem uma palavra
  const falasSemEnter = await ev('window.__falas.length');
  conferir(falasSemEnter === 0, `Regra do silêncio: ${falasSemEnter} falas antes da ajuda (esperado 0)`);

  // 7. Ajuda: fala, cala, e no 3.º nível a câmera vai e volta com o dino parado
  await enter();
  await esperar(150);
  conferir(await ev('window.__falas.length') === 1, '1.º Enter falou 1 vez');
  await esperar(450);
  await enter();
  await esperar(150);
  conferir(await ev('window.__falas.length') === 1, '2.º Enter calou, sem nova fala');
  await esperar(450);
  await enter();                 // nível 2
  await esperar(1400);
  await enter();                 // nível 3
  await esperar(500);
  conferir(await ev('window.__cena.emViagem()'), 'No 3.º nível a câmera viaja até o alvo');
  await segurar('frente', true);
  await esperar(100);
  conferir(!(await ev('window.__cena.emViagem()')), 'Apertar ↑ traz a câmera de volta');
  await esperar(1400);
  const longe = await ev('(({ x, z }) => Math.hypot(x - window.__cena.estadoAndar.x, z - window.__cena.estadoAndar.z))(window.__cena.camera.position)');
  conferir(longe < 11, `A câmera voltou para trás do dino (a ${longe.toFixed(1)} m)`);
  await soltarTudo();
  await guardarGravacao();

  // 8. Limites da seção 6.3, na partida inteira
  const max = c => Math.max(...gravados.map(g => g[c]));
  const pior = gravados.reduce((a, b) => (b.tri > a.tri ? b : a));
  console.log('INFO gravação', JSON.stringify(gravados));
  conferir(max('calls') <= 80, `Chamadas <= 80 na partida inteira (${max('calls')})`);
  conferir(pior.tri <= 250000, `Triângulos <= 250.000 na partida inteira (${pior.tri} em ${pior.onde})`);
  conferir(Math.min(...gravados.map(g => g.camMin)) >= 1.3, 'A câmera nunca entrou no chão');
  const seg = gravados.reduce((n, g) => n + g.seg, 0);
  const trocas = gravados.reduce((n, g) => n + g.trocas, 0);
  conferir(seg > 10 && trocas / seg < 0.6, `Fila lisa: ${trocas} trocas de pose em ${seg.toFixed(0)} s de fila com o dino andando`);
  const pequenos = await ev(`[...document.querySelectorAll('#hud button')].filter(b => {
    const r = b.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && (r.width < 63.5 || r.height < 63.5);
  }).length`);
  conferir(pequenos === 0, `Todos os botões visíveis >= 64 px (pequenos: ${pequenos})`);

  await cmd('Emulation.setCPUThrottlingRate', { rate: 4 });
  const p95 = await evAsync(`new Promise(resolve => {
    const tempos = [];
    let ant = performance.now();
    const passo = () => {
      const agora = performance.now();
      tempos.push(agora - ant);
      ant = agora;
      if (tempos.length >= 240) {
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
