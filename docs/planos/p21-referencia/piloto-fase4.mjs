// piloto-fase4.mjs — Piloto completo da Fase 4 do Vale dos Dinos (P21, Etapa 4C): o céu.
// Joga SÓ com teclas reais (↑ ← → Espaço 1–4 Enter) e mede todos os quadros da partida.
//
// Verifica:
// - decola e pousa com Espaço; trocar de dino sobre o lago pousa na beira e só depois troca;
// - M10: passar por fora não conta; passa pelas 5 argolas e conclui; RECARREGA no meio e as feitas voltam feitas;
// - M11: pega a 1.ª pedra a pé e as outras voando, solta sozinho na cratera, e na 3.ª o vulcão acorda;
// - as 5 estrelas `voo`;
// - com movimento reduzido, a câmera não balança na erupção;
// - 0 falas antes do Enter; ajuda no ar; limites da seção 6.3.
//
// Uso:
//   GPU=1 node docs/planos/p21-referencia/piloto-fase4.mjs

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';
import * as V from '../../../rael/vale-dos-dinos/vale.js';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../../..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CAPTURAS = path.join(RAIZ, 'docs/planos/p21-capturas');

const vite = spawn('node', ['./node_modules/vite/bin/vite.js', '--port', '5217', '--strictPort'], { cwd: RAIZ, stdio: 'ignore' });
await esperar(1800);

const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-p21-f4-'));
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

const TECLA = { frente: ['ArrowUp', 38], esquerda: ['ArrowLeft', 37], direita: ['ArrowRight', 39] };
const apertadas = new Set();
const segurar = async (nome, sim) => {
  if (apertadas.has(nome) === sim) return;
  apertadas[sim ? 'add' : 'delete'](nome);
  const [code, vk] = TECLA[nome];
  await cmd('Input.dispatchKeyEvent', { type: sim ? 'keyDown' : 'keyUp', code, key: code, windowsVirtualKeyCode: vk });
};
const soltarTudo = async () => { for (const n of [...apertadas]) await segurar(n, false); };
const lerDino = () => ev('(({ x, y, z, rumo, especie, voo }) => ({ x, y, z, rumo, especie, voo: voo?.fase ?? null }))(window.__cena.estadoAndar)');
const P = V.PONTO_POR_ID;


/** Aponta para o alvo só com ↑ ← →, no chão ou no ar, até `chegou()`. */
async function irAte(alvoDe, chegou, maxMs = 30000) {
  const inicio = Date.now();
  while (Date.now() - inicio < maxMs) {
    if (await chegou()) { await soltarTudo(); return true; }
    const e = await lerDino();
    const alvo = alvoDe(e);
    const quer = (Math.atan2(alvo.x - e.x, -(alvo.z - e.z)) * 180) / Math.PI;
    const erro = ((quer - e.rumo + 540) % 360) - 180;
    await segurar('esquerda', erro < -7);
    await segurar('direita', erro > 7);
    await segurar('frente', Math.abs(erro) < 50);
    await esperar(12);
  }
  await soltarTudo();
  return false;
}
const perto = (alvo, raio) => async () => { const e = await lerDino(); return Math.hypot(alvo.x - e.x, alvo.z - e.z) <= raio; };

const pronto = async () => { for (let i = 0; i < 60 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150); };
const missoes = () => ev('(({ atual, parciais, concluidas, carregando }) => ({ atual, parciais, concluidas, carregando }))(window.__cena.estadoMissoes)');
const foto = async (nome) => {
  const f = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  writeFileSync(path.join(CAPTURAS, nome), Buffer.from(f.result.data, 'base64'));
};
const gravados = [];
const guardarGravacao = async () => gravados.push(await ev('window.__grav'));
const espaco = () => tecla('Space', ' ', 32, 60);
const enter = () => tecla('Enter', 'Enter', 13, 60);
const abrir = async () => {
  await cmd('Page.navigate', { url: 'http://localhost:5217/rael/vale-dos-dinos/' });
  await pronto();
  await esperar(300);
  await enter();
  for (let i = 0; i < 30 && !(await ev('!!window.__cena?.estadoAndar')); i += 1) await esperar(100);
  await esperar(250);
};
const argolas = V.ARGOLAS.map(([x, , z]) => ({ x, z }));
const feitas = async () => { const m = await missoes(); return m.concluidas.m10?.feita ? 5 : (m.parciais.m10 ?? []).filter(Boolean).length; };
const noChao = async () => (await lerDino()).voo === null;
const decolar = async () => { if (await noChao()) { await espaco(); await esperar(1500); } };
const pousar = async () => { if (!(await noChao())) await espaco(); for (let i = 0; i < 40 && !(await noChao()); i += 1) await esperar(100); };

try {
  const nove = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`m${i + 1}`, { feita: true, vezes: 1 }]));
  const semear = (salvo, chave) => cmd('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (!sessionStorage.getItem('${chave}')) {
      sessionStorage.setItem('${chave}', '1');
      localStorage.setItem('jogos-elis:vale-dos-dinos', ${JSON.stringify(JSON.stringify(salvo))});
    }
  ` });
  const base = { versao: 1, dino: 'rex', nascidos: ['rex', 'tri', 'braq', 'ptero'], estrelas: [], missoes: nove, parciais: {}, atual: null, posicao: { x: 40, z: 4, rumo: 90 } };
  await semear(base, 'p21-f4-seed');
  await abrir();

  // 1. Voar, pousar e trocar de dino em cima do lago
  await tecla('Digit4', '4', 52, 60);
  await esperar(200);
  conferir((await lerDino()).especie === 'ptero', 'Trocou para o Pteranodonte com a tecla 4');
  await decolar();
  let e = await lerDino();
  conferir(e.voo === 'voando' && e.y - V.alturaDoChao(e.x, e.z) > 9, `Espaço decola (${(e.y - V.alturaDoChao(e.x, e.z)).toFixed(1)} m do chão)`);
  conferir(await irAte(() => ({ x: 70, z: -2 }), perto({ x: 70, z: -2 }, 3)), 'Voou até o meio do lago');
  await tecla('Digit1', '1', 49, 60);
  await esperar(150);
  conferir((await lerDino()).especie === 'ptero', 'Sobre o lago, a troca espera o pouso');
  for (let i = 0; i < 45 && !(await noChao()); i += 1) await esperar(100);
  await esperar(150);
  e = await lerDino();
  conferir(e.especie === 'rex' && V.alturaDoChao(e.x, e.z) > -0.9, `Pousou na beira e virou Tiranossauro (chão a ${V.alturaDoChao(e.x, e.z).toFixed(1)} m)`);
  await tecla('Digit4', '4', 52, 60);
  await esperar(200);

  // 2. M10 (Argolas)
  await decolar();
  const lado = { x: argolas[0].x + 7, z: argolas[0].z };
  conferir(await irAte(() => lado, perto(lado, 2)), 'Passou por fora da 1.ª argola');
  await esperar(200);
  conferir(await feitas() === 0, 'Por fora não conta, e a argola espera');
  // volta uns passos para entrar de frente
  await irAte(() => ({ x: -6, z: -24 }), perto({ x: -6, z: -24 }, 4), 12000);
  for (let i = 0; i < 5; i += 1) {
    if (i === 1) await foto('4b-argolas.jpg');
    if (i === 3) {
      await guardarGravacao();
      await abrir();
      conferir(await feitas() === 3, 'Recarregou, e as 3 argolas continuam feitas');
      conferir(await noChao(), 'Recarregou no chão');
      await decolar();
    }
    conferir(await irAte(() => argolas[i], async () => await feitas() > i, 45000), `Passou pela argola ${i + 1}`);
  }
  await esperar(200);
  conferir((await missoes()).concluidas.m10?.feita === true, 'Missão 10 concluída só com teclas');

  // 3. As 5 estrelas `voo`
  for (const s of V.ESTRELAS.filter(x => x.como === 'voo')) {
    const pegou = () => ev(`window.__cena.estadoEstrelas.pegas.has('${s.id}')`);
    conferir(await irAte(() => s, pegou, 30000), `Pegou a estrela do céu ${s.id}`);
    if (s.id === 'e57') await foto('4a-voo.jpg');
  }

  // 4. M11 (Vulcão dorminhoco): a 1.ª pedra a pé, as outras voando
  for (const [i, idP] of ['m11-pedra-2', 'm11-pedra-1', 'm11-pedra-3'].entries()) {
    if (i === 0) {
      await irAte(() => P[idP], perto(P[idP], 9));
      await pousar();
    }
    const comigo = async () => Boolean((await missoes()).carregando);
    if (!(await comigo())) conferir(await irAte(() => P[idP], comigo, 40000), `Pegou ${idP} ${i ? 'voando, sem pousar' : 'a pé'}`);
    if (i) conferir(!(await noChao()), 'Continuou no ar');
    await decolar();
    if (i === 1) await foto('4c-brasa.jpg');
    conferir(await irAte(() => ({ x: V.CRATERA.x, z: V.CRATERA.z }), async () => !(await comigo()), 40000), `Soltou ${idP} na cratera`);
    await esperar(1300);
  }
  conferir((await missoes()).concluidas.m11?.feita === true, 'Missão 11 concluída só com teclas');
  await esperar(1900);
  conferir((await ev('window.__cena.fase4().sopros')) > 30, 'O vulcão espirra confete e estrelinhas');
  await foto('4c-erupcao.jpg');
  await esperar(4200);

  // 5. Regra do silêncio + ajuda no ar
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
  await esperar(1300);
  await enter();
  await esperar(500);
  conferir(await ev('!!window.__cena.emViagem()'), 'No 3º nível a câmera viaja até o alvo');
  await esperar(3200);
  await guardarGravacao();

  // 6. Movimento reduzido: a erupção não balança a tela
  await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await semear({ ...base, dino: 'ptero', missoes: { ...nove, m10: { feita: true, vezes: 1 } }, parciais: { m11: [true, false, true] }, atual: { id: 'm11', itens: [true, false, true] }, posicao: { x: 0, z: -34, rumo: 0 } }, 'p21-f4-reduzido');
  await abrir();
  await decolar();
  conferir(await irAte(() => ({ x: V.CRATERA.x, z: V.CRATERA.z }), async () => (await missoes()).concluidas.m11?.feita === true, 30000), 'Movimento reduzido: a 3.ª pedra acordou o vulcão');
  for (let i = 0; i < 40 && !(await ev('window.__cena.emViagem()')); i += 1) await esperar(50);
  await esperar(100);
  const balanco = await evAsync(`new Promise((fim) => {
    const ys = [];
    const passo = () => { ys.push(window.__cena.camera.position.y); if (ys.length < 90) requestAnimationFrame(passo); else fim(Math.max(...ys) - Math.min(...ys)); };
    requestAnimationFrame(passo);
  })`);
  conferir(balanco < 1e-6, `Movimento reduzido: a tela não treme (${balanco})`);
  await guardarGravacao();

  // 7. Limites da seção 6.3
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
