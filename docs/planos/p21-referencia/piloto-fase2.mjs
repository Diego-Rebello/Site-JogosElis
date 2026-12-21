// piloto-fase2.mjs — Piloto completo da Fase 2 do Vale dos Dinos (P21, Etapa 2C).
// JOGA COM TECLAS: nada de mover o dino por fora. O caminho sai do mesmo A* das pegadas da ajuda, e o piloto
// segura ↑ ← → Espaço 1–3 Enter como uma criança. Um gravador no navegador mede todos os quadros da partida.
//
// Verifica:
// - troca para Tricerátops (2), cabeçada em pedra normal (boing), quebra de pedras rachadas e coleta de estrelas cabecada;
// - M4: quebra 1 pedra, recarrega e confirma persistência, conclui M4;
// - M5: acha os 3 filhotes escondidos e conclui M5;
// - M6: segue rastro errado (tchau sem falhar), segue rastro certo, conclui M6, nasce Braquiossauro, troca (3);
// - repetir M6 muda tipoCerto e fimCerto;
// - 0 falas antes do Enter, 1º Enter fala 1×, 2º Enter cala, 3º Enter viaja a câmera;
// - limites da seção 6.3 (calls <= 80, tri <= 250.000, camMin >= 1.3, botões >= 64 px, p95 CPU 4×, 0 erros).
//
// Uso:
//   GPU=1 node docs/planos/p21-referencia/piloto-fase2.mjs

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';
import { obstaculosDoVale } from '../../../rael/vale-dos-dinos/andar.js';
import { calcularCaminho, criarGradeCaminho } from '../../../rael/vale-dos-dinos/caminho.js';
import { OBSTACULOS_MISSOES } from '../../../rael/vale-dos-dinos/cena/missoes-3d.js';
import * as V from '../../../rael/vale-dos-dinos/vale.js';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../../..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CAPTURAS = path.join(RAIZ, 'docs/planos/p21-capturas');

const vite = spawn('node', ['./node_modules/vite/bin/vite.js', '--port', '5212', '--strictPort'], { cwd: RAIZ, stdio: 'ignore' });
await esperar(1800);

const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-p21-f2-'));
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
await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `
  window.__grav = { quadros: 0, calls: 0, tri: 0, onde: null, camMin: 99 };
  (() => {
    const g = window.__grav;
    const passo = () => {
      requestAnimationFrame(passo);
      const c = window.__cena; if (!c || !c.estadoAndar) return;
      if ((g.espera = (g.espera ?? 0) + 1) < 5) return;
      g.quadros += 1;
      const r = c.renderer.info.render;
      g.calls = Math.max(g.calls, r.calls);
      if (r.triangles > g.tri) { g.tri = r.triangles; g.onde = [Math.round(c.estadoAndar.x), Math.round(c.estadoAndar.z)]; }
      g.camMin = Math.min(g.camMin, c.camera.position.y - c.alturaChaoCamera());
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

const gradeBase = criarGradeCaminho([...obstaculosDoVale(), ...OBSTACULOS_MISSOES]);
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
const P = V.PONTO_POR_ID;

async function andarAte(alvo, raio = 2.0, maxMs = 28000) {
  const inicio = Date.now();
  let e = await lerDino();
  const rota = calcularCaminho(gradeBase, e, alvo);
  let i = Math.min(1, rota.length - 1);
  while (Date.now() - inicio < maxMs) {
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

async function virarPara(alvo) {
  const inicio = Date.now();
  while (Date.now() - inicio < 4000) {
    const e = await lerDino();
    const quer = (Math.atan2(alvo.x - e.x, -(alvo.z - e.z)) * 180) / Math.PI;
    const erro = ((quer - e.rumo + 540) % 360) - 180;
    if (Math.abs(erro) < 9) { await soltarTudo(); return true; }
    await segurar('esquerda', erro < 0);
    await segurar('direita', erro > 0);
    await esperar(12);
  }
  await soltarTudo();
  return false;
}

const pronto = async () => { for (let i = 0; i < 60 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150); };
const abrir = async () => { await cmd('Page.navigate', { url: 'http://localhost:5212/rael/vale-dos-dinos/' }); await pronto(); await esperar(350); };
const missoes = () => ev('(({ atual, parciais, concluidas, carregando }) => ({ atual, parciais, concluidas, carregando }))(window.__cena.estadoMissoes)');
const foto = async (nome) => {
  const f = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(path.join(CAPTURAS, nome), Buffer.from(f.result.data, 'base64'));
};
const gravados = [];
const guardarGravacao = async () => gravados.push(await ev('window.__grav'));
const espaco = () => tecla('Space', ' ', 32, 80);
const enter = () => tecla('Enter', 'Enter', 13, 80);

async function quebrarPedraAlvo(p) {
  for (let t = 0; t < 4; t += 1) {
    await andarAte(p, 3.6, 20000);
    await virarPara(p);
    await espaco();
    await esperar(480);
    const ainda = await ev(`window.__cena.obstaculos.some(o => o.tipo === 'pedraRachada' && Math.hypot(o.x - ${p.x}, o.z - ${p.z}) < 0.5)`);
    if (!ainda) return true;
  }
  return false;
}

try {
  const salvoF1 = {
    versao: 1,
    dino: 'rex',
    nascidos: ['rex', 'tri'],
    estrelas: [],
    missoes: {
      m1: { feita: true, vezes: 1 },
      m2: { feita: true, vezes: 1 },
      m3: { feita: true, vezes: 1 },
    },
    parciais: {},
    atual: null,
    posicao: { x: -24, z: 38, rumo: 215 },
  };
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (!sessionStorage.getItem('p21-f2-seed')) {
      sessionStorage.setItem('p21-f2-seed', '1');
      localStorage.setItem('jogos-elis:vale-dos-dinos', ${JSON.stringify(JSON.stringify(salvoF1))});
    }
  ` });
  await abrir();
  await enter();
  for (let i = 0; i < 30 && !(await ev('!!window.__cena?.estadoAndar')); i += 1) await esperar(100);
  await esperar(250);

  // 1. Troca para Tricerátops (tecla 2) e testa cabeçada em pedra normal (boing)
  await tecla('Digit2', '2', 50, 80);
  await esperar(250);
  conferir((await lerDino()).especie === 'tri', `Trocou para Tricerátops com a tecla 2 (obtido: ${(await lerDino()).especie}, nascidos: ${JSON.stringify(await ev('window.__cena.salvo.nascidos'))})`);

  const pedraNormal = await ev('window.__cena.obstaculos.find(o => o.tipo === "pedra" && Math.hypot(o.x + 24, o.z - 38) < 35) ?? null');
  if (pedraNormal) {
    await andarAte(pedraNormal, pedraNormal.raio + 2.4, 20000);
    await virarPara(pedraNormal);
    await espaco();
    await esperar(450);
    const ePos = await lerDino();
    conferir(Math.hypot(ePos.x - pedraNormal.x, ePos.z - pedraNormal.z) >= pedraNormal.raio + 0.85, 'Cabeçada em pedra normal deu boing sem atravessar');
  }

  // 2. Missão 4: quebra pedra 1, recarrega e confirma persistência, depois conclui M4
  conferir(await quebrarPedraAlvo(P['m4-pedra-1']), 'Quebrou a 1ª pedra rachada da M4');
  await guardarGravacao();
  await abrir();
  await enter();
  for (let i = 0; i < 30 && !(await ev('!!window.__cena?.estadoAndar')); i += 1) await esperar(100);
  await esperar(250);
  let m = await missoes();
  conferir(m.atual?.id === 'm4' && m.atual.itens[0] === true, 'Pedra da M4 continua quebrada após recarregar');
  conferir(await quebrarPedraAlvo(P['m4-pedra-2']), 'Quebrou a 2ª pedra rachada da M4');
  conferir(await quebrarPedraAlvo(P['m4-pedra-3']), 'Quebrou a 3ª pedra rachada da M4');
  m = await missoes();
  conferir(m.concluidas.m4?.feita === true, 'Missão 4 concluída só com teclas');

  // 3. Quebra uma estrela cabecada no Campo das Pedras e coleta
  const estCab = V.ESTRELAS.find(e => e.como === 'cabecada' && e.regiao === 'pedras');
  conferir(await quebrarPedraAlvo(estCab), 'Quebrou pedra de estrela cabecada');
  await esperar(550);
  await andarAte(estCab, 1.8, 12000);
  conferir(await ev(`window.__cena.estadoEstrelas.pegas.has("${estCab.id}")`), `Coletou estrela cabecada (${estCab.id})`);

  // 4. Missão 5: acha os 3 filhotes escondidos
  conferir(await andarAte(P['m5-mae'], 6.5), 'Chegou na mamãe da M5');
  // Grava onde cada filhote pisa a caminho da mamãe: nenhum pode atravessar pedra ou tronco.
  await ev(`(() => { window.__m5 = { pior: 99, passos: 0 }; const f = () => {
    if (!window.__m5) return; requestAnimationFrame(f);
    for (const p of window.__cena.lugarDosFilhotesM5()) if (p.andando) { window.__m5.passos += 1;
      for (const o of window.__cena.obstaculos) window.__m5.pior = Math.min(window.__m5.pior, Math.hypot(o.x - p.x, o.z - p.z) - o.raio); }
  }; f(); return 1; })()`);
  for (const [i, pedra] of V.PEDRAS_ESCONDERIJO.entries()) {
    if (i === 0) {
      await andarAte({ x: pedra.x - 9, z: pedra.z + 2 }, 2);
      await virarPara(pedra);
      await esperar(500);
      await foto('2b-esconde.jpg');
    }
    await andarAte({ x: pedra.filhoteX, z: pedra.filhoteZ }, 2.4, 22000);
  }
  for (let i = 0; i < 80 && (await ev('window.__cena.lugarDosFilhotesM5().some(p => p.andando)')); i += 1) await esperar(100);
  const m5 = await ev('window.__m5');
  conferir(m5.passos > 60 && m5.pior > 0.2, `Filhotes voltam à mamãe sem atravessar nada (folga mínima ${m5.pior.toFixed(2)} m em ${m5.passos} posições)`);
  conferir((await missoes()).concluidas.m5?.feita === true, 'Missão 5 concluída só com teclas');

  // 5. Missão 6: chega no amigo, captura 2c-pegadas.jpg, visita fim errado, depois fim certo -> Braquiossauro nasce!
  conferir(await andarAte(P['m6-amigo'], 5.0, 28000), 'Chegou em m6-amigo');
  const cfg0 = await ev('window.__cena.configuracaoM6()');
  await virarPara(P[cfg0.fimCerto]);
  await esperar(250);
  await foto('2c-pegadas.jpg');

  const errado = cfg0.rastros.find(r => !r.certo);
  conferir(await andarAte(P[errado.fimId], 2.8, 25000), 'Visitou um rastro errado da M6 (bichinho dá tchau)');
  conferir(!(await missoes()).concluidas.m6?.feita, 'Seguir rastro errado não falha nem encerra a M6');

  conferir(await andarAte(P[cfg0.fimCerto], 2.8, 25000), 'Chegou no fim certo da M6');
  await esperar(180);
  conferir((await missoes()).concluidas.m6?.feita === true, 'Missão 6 concluída só com teclas');
  conferir(await ev('window.__cena.salvo.nascidos.includes("braq")'), 'Braquiossauro nasceu após as 6 missões');
  await esperar(2700);
  await foto('2c-nascimento-braq.jpg');
  await espaco(); // pula o resto da eclosão
  await esperar(250);
  const achado = await ev('window.__cena.lugarDoAmigoM6()');
  conferir(Math.hypot(achado.x - P[cfg0.fimCerto].x, achado.z - P[cfg0.fimCerto].z) < 0.1, 'O amigo achado continua ali depois do nascimento');
  await tecla('Digit3', '3', 51, 80);
  await esperar(200);
  conferir((await lerDino()).especie === 'braq', 'Trocou para Braquiossauro com a tecla 3');

  // 6. Repetir M6: volta para m6-amigo e confirma nova pegada/destino
  const cfg1 = await ev('window.__cena.configuracaoM6()');
  conferir(cfg1.tipoCerto !== cfg0.tipoCerto && cfg1.fimCerto !== cfg0.fimCerto, `M6 mudou ao repetir (${cfg0.tipoCerto}/${cfg0.fimCerto} -> ${cfg1.tipoCerto}/${cfg1.fimCerto})`);
  conferir(await andarAte(P['m6-amigo'], 5.0, 28000), 'Voltou em m6-amigo para repetir M6');
  if ((await missoes()).carregando) { // o caminho passa por um osso da M9: com ele na mão a M6 espera
    conferir((await missoes()).atual?.id !== 'm6', 'Com um osso na mão, a M6 não recomeça');
    conferir(await andarAte(P['m9-esqueleto'], 5.5, 40000), 'Levou o osso ao esqueleto');
    await esperar(300);
    conferir(!(await missoes()).carregando, 'O osso ficou no lugar');
    conferir(await andarAte(P['m6-amigo'], 5.0, 40000), 'Voltou em m6-amigo de mãos livres');
  }
  conferir((await missoes()).atual?.id === 'm6', 'M6 reiniciou em repetição');
  await esperar(100);
  const naTela = await ev('window.__cena.rodadaM6()');
  conferir(naTela.vezes === 1 && naTela.fimCerto === cfg1.fimCerto, 'Pegadas e amigo da tela já são os da repetição');

  // 7. Regra do silêncio + ajuda
  const falasAntes = await ev('window.__falas.length');
  conferir(falasAntes === 0, `Regra do silêncio: ${falasAntes} falas antes da ajuda (esperado 0)`);
  await enter();
  await esperar(150);
  conferir(await ev('window.__falas.length') === 1, '1º Enter falou 1 vez');
  await esperar(450);
  await enter();
  await esperar(150);
  conferir(await ev('window.__falas.length') === 1, '2º Enter calou, sem nova fala');
  await esperar(450);
  await enter();
  await esperar(1200);
  await enter();
  await esperar(500);
  conferir(await ev('!!window.__cena.emViagem()'), 'No 3º nível a câmera viaja até o alvo');
  await guardarGravacao();

  // 8. Limites da seção 6.3
  const max = c => Math.max(...gravados.map(g => g[c]));
  const pior = gravados.reduce((a, b) => (b.tri > a.tri ? b : a));
  console.log('INFO gravação', JSON.stringify(gravados));
  conferir(max('calls') <= 80, `Chamadas <= 80 na partida inteira (${max('calls')})`);
  conferir(pior.tri <= 250000, `Triângulos <= 250.000 na partida inteira (${pior.tri} em ${pior.onde})`);
  conferir(Math.min(...gravados.map(g => g.camMin)) >= 1.3, 'A câmera nunca entrou no chão');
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

  conferir(erros.length === 0, `Zero erros no console (${erros.length})`);
  if (erros.length) console.log('ERROS:', erros);
} finally {
  ws.close();
  chrome.kill();
  vite.kill();
  await esperar(300);
  try { rmSync(perfil, { recursive: true, force: true }); } catch {}
}

process.exit(falhou ? 1 : 0);
