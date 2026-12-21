// piloto-fase3.mjs — Piloto completo da Fase 3 do Vale dos Dinos (P21, Etapa 3D).
// Joga SÓ com teclas reais (↑ ← → Espaço 1–4 Enter) e mede todos os quadros da partida.
//
// Verifica:
// - M7 (Banho): enche a boca no lago, esguicha longe sem gastar, limpa os 3 filhotes e conclui M7;
// - M8 (Escorregador): resgata os 3 filhotes das pedras altas com Espaço e conclui M8;
// - M9 (Esqueleto gigante): entrega 3 ossos, RECARREGA a página, confirma que os 3 voltaram no lugar,
//   entrega os outros 2, conclui M9, Pteranodonte nasce, troca com tecla 4;
// - 0 falas antes do Enter, 1º Enter fala 1×, 2º Enter cala, 3º Enter viaja a câmera;
// - limites da seção 6.3 (calls <= 80, tri <= 250.000, camMin >= 1.3, botões >= 64 px, p95 CPU 4x, 0 erros).
//
// Uso:
//   GPU=1 node docs/planos/p21-referencia/piloto-fase3.mjs

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';
import { obstaculosDoVale } from '../../../rael/vale-dos-dinos/andar.js';
import { calcularCaminho, criarGradeCaminho } from '../../../rael/vale-dos-dinos/caminho.js';
import { OBSTACULOS_FASE3 } from '../../../rael/vale-dos-dinos/cena/fase3-3d.js';
import { OBSTACULOS_MISSOES } from '../../../rael/vale-dos-dinos/cena/missoes-3d.js';
import * as V from '../../../rael/vale-dos-dinos/vale.js';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../../..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CAPTURAS = path.join(RAIZ, 'docs/planos/p21-capturas');

const vite = spawn('node', ['./node_modules/vite/bin/vite.js', '--port', '5216', '--strictPort'], { cwd: RAIZ, stdio: 'ignore' });
await esperar(1800);

const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-p21-f3-'));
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
      g.camMin = Math.min(g.camMin, c.camera.position.y - Math.max(0, c.alturaChaoCamera()));
    };
    requestAnimationFrame(passo);
  })();
  window.__falas = [];
  const synth = window.speechSynthesis || (window.speechSynthesis = { getVoices: () => [{ name: 'PT', lang: 'pt-BR' }], addEventListener() {}, removeEventListener() {} });
  synth.speak = (u) => {
    if (u && u.text && u.text.trim()) window.__falas.push(u.text);
    setTimeout(() => u && u.onstart && u.onstart(), 10);
    setTimeout(() => u && u.onend && u.onend(), 1200);
  };
  synth.cancel = () => {};
  if (!window.SpeechSynthesisUtterance) window.SpeechSynthesisUtterance = function(t) { this.text = t; };
` });
await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
mkdirSync(CAPTURAS, { recursive: true });

let falhou = false;
const conferir = (cond, msg) => {
  console.log(cond ? 'OK  ' : 'FAIL', msg);
  if (!cond) falhou = true;
};

const gradeAgua = criarGradeCaminho([...obstaculosDoVale(), ...OBSTACULOS_MISSOES, ...OBSTACULOS_FASE3], { podeAgua: true });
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

async function andarAte(alvo, raio = 2.0, maxMs = 26000, { pararQuando = null } = {}) {
  const inicio = Date.now();
  let e = await lerDino();
  const rota = calcularCaminho(gradeAgua, e, alvo);
  let i = Math.min(1, rota.length - 1);
  while (Date.now() - inicio < maxMs) {
    if (pararQuando && await pararQuando()) { await soltarTudo(); return true; }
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

const pronto = async () => { for (let i = 0; i < 60 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150); };
const abrir = async () => { await cmd('Page.navigate', { url: 'http://localhost:5216/rael/vale-dos-dinos/' }); await pronto(); await esperar(300); };
const missoes = () => ev('(({ atual, parciais, concluidas, aguaNaBoca }) => ({ atual, parciais, concluidas, aguaNaBoca }))(window.__cena.estadoMissoes)');
const foto = async (nome) => {
  const f = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  writeFileSync(path.join(CAPTURAS, nome), Buffer.from(f.result.data, 'base64'));
};
const gravados = [];
const guardarGravacao = async () => gravados.push(await ev('window.__grav'));
const espaco = () => tecla('Space', ' ', 32, 80);
const enter = () => tecla('Enter', 'Enter', 13, 80);
/** Espera o gesto do Braquiossauro (banho ou escorregador) acabar. */
const livre = async () => { for (let i = 0; i < 60 && await ev('window.__cena.fase3().ocupado'); i += 1) await esperar(100); await esperar(150); };

try {
  const salvoF2 = {
    versao: 1,
    dino: 'braq',
    nascidos: ['rex', 'tri', 'braq'],
    estrelas: [],
    missoes: {
      m1: { feita: true, vezes: 1 }, m2: { feita: true, vezes: 1 }, m3: { feita: true, vezes: 1 },
      m4: { feita: true, vezes: 1 }, m5: { feita: true, vezes: 1 }, m6: { feita: true, vezes: 1 },
    },
    parciais: {},
    atual: null,
    posicao: { x: 46, z: 4, rumo: 90 },
  };
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (!sessionStorage.getItem('p21-f3-seed')) {
      sessionStorage.setItem('p21-f3-seed', '1');
      localStorage.setItem('jogos-elis:vale-dos-dinos', ${JSON.stringify(JSON.stringify(salvoF2))});
    }
  ` });
  await abrir();
  await enter();
  for (let i = 0; i < 30 && !(await ev('!!window.__cena?.estadoAndar')); i += 1) await esperar(100);
  await esperar(250);

  // 1. Lago e M7 (Banho)
  conferir(await andarAte({ x: 54, z: 3 }, 2.0), 'Entrou no lago e encheu a boca');
  await esperar(150);
  conferir((await missoes()).aguaNaBoca === 3, 'Boca cheia com 3 cargas');
  await espaco(); // longe de filhote: não gasta água
  await esperar(750);
  conferir((await missoes()).aguaNaBoca === 3, 'Esguichar sem filhote por perto não gastou água');

  for (const idF of ['m7-filhote-1', 'm7-filhote-2', 'm7-filhote-3']) {
    conferir(await andarAte(P[idF], 5.5, 22000), `Aproximou de ${idF}`);
    await espaco();
    await livre();
  }
  conferir((await missoes()).concluidas.m7?.feita === true, 'Missão 7 concluída só com teclas');

  // 2. M8 (Escorregador)
  // 1.ª pedra: Espaço correndo, sem soltar a seta. 2.ª: tenta trocar de dino no meio. 3.ª: encostado na pedra.
  for (const [i, p] of V.PEDRAS_ESCORREGADOR.entries()) {
    conferir(await andarAte(p, [5.6, 4.6, 3.2][i], 28000), `Aproximou de ${p.id}`);
    if (i === 0) await segurar('frente', true);
    await espaco();
    await esperar(1300);
    const meio = await lerDino();
    if (i === 1) await tecla('Digit1', '1', 49, 60);
    await esperar(300);
    const depois = await lerDino();
    if (i === 0) {
      conferir(Math.hypot(depois.x - meio.x, depois.z - meio.z) < 0.05, 'Correndo: ele freia e fica parado embaixo do filhote');
      await segurar('frente', false);
    }
    if (i === 1) conferir(depois.especie === 'braq', 'Não troca de dino com o filhote nas costas');
    await livre();
  }
  conferir((await missoes()).concluidas.m8?.feita === true, 'Missão 8 concluída só com teclas');

  // 3. M9 (Esqueleto gigante): entrega 3 ossos, recarrega, confere persistência e conclui
  const dest = P['m9-esqueleto'];
  const ossos = ['m9-osso-1', 'm9-osso-2', 'm9-osso-3', 'm9-osso-4', 'm9-osso-5'];
  for (let i = 0; i < 3; i += 1) {
    conferir(await andarAte(P[ossos[i]], 2.1, 28000), `Pegou ${ossos[i]}`);
    conferir(await andarAte(dest, 5.2, 28000), `Entregou ${ossos[i]}`);
    await esperar(250);
  }
  await guardarGravacao();
  await abrir();
  await enter();
  for (let i = 0; i < 30 && !(await ev('!!window.__cena?.estadoAndar')); i += 1) await esperar(100);
  await esperar(250);
  const posRec = await ev('({ atual: window.__cena.estadoMissoes.atual, montados: window.__cena.fase3().ossosMontadosM9 })');
  conferir(posRec.atual?.id === 'm9' && posRec.atual.itens.filter(Boolean).length === 3, 'Salvo com 3 ossos voltou com 3 no lugar');
  conferir(posRec.montados.filter(Boolean).length === 3, '3 peças do esqueleto estão montadas na cena após recarga');

  for (let i = 3; i < 5; i += 1) {
    conferir(await andarAte(P[ossos[i]], 2.1, 28000), `Pegou ${ossos[i]}`);
    if (i === 4) {
      conferir(
        await andarAte(dest, 6.2, 28000, { pararQuando: () => ev('window.__cena.salvo.nascidos.includes("ptero")') }),
        `Entregou ${ossos[i]}`,
      );
    } else {
      conferir(await andarAte(dest, 5.2, 28000), `Entregou ${ossos[i]}`);
    }
    await esperar(250);
  }
  conferir((await missoes()).concluidas.m9?.feita === true, 'Missão 9 concluída só com teclas');
  conferir(await ev('window.__cena.salvo.nascidos.includes("ptero")'), 'Pteranodonte nasceu após as 9 missões');
  await esperar(1500);
  await foto('3d-esqueleto.jpg'); // montado e abanando o rabo, antes de a câmera ir ao ninho
  await esperar(3900);
  await foto('3d-nascimento-ptero.jpg');
  await espaco(); // pula o resto da eclosão
  await esperar(300);
  await tecla('Digit4', '4', 52, 80);
  await esperar(250);
  conferir((await lerDino()).especie === 'ptero', 'Trocou para Pteranodonte com a tecla 4');

  // 4. Regra do silêncio + ajuda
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

  // 5. Limites da seção 6.3
  const max = c => Math.max(...gravados.map(g => g[c]));
  const pior = gravados.reduce((a, b) => (b.tri > a.tri ? b : a));
  console.log('INFO gravação', JSON.stringify(gravados));
  conferir(max('calls') <= 80, `Chamadas <= 80 na partida inteira (${max('calls')})`);
  conferir(pior.tri <= 250000, `Triângulos <= 250.000 na partida inteira (${pior.tri} em ${pior.onde})`);
  conferir(Math.min(...gravados.map(g => g.camMin)) >= 1.3, 'A câmera nunca entrou no chão nem na água');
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
} finally {
  ws.close();
  chrome.kill();
  vite.kill();
  await esperar(300);
  try { rmSync(perfil, { recursive: true, force: true }); } catch {}
}

process.exit(falhou ? 1 : 0);
