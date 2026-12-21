// piloto-base.mjs — abre o jogo num Chrome sem janela e joga com teclas ou dedos de verdade. Usado pelos dois da Fase 5.
//
// `ritmo` acelera o relógio da página (performance.now, requestAnimationFrame e setTimeout) e solta o limite de quadros:
// com 8, uma partida de dez minutos leva uns 90 s, desde que o computador esteja livre. O jogo não sabe disso. Só `ritmo: 1` serve para medir tempo de quadro.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperarReal } from 'node:timers/promises';
import { calcularCaminho, criarGradeCaminho } from '../../../rael/vale-dos-dinos/caminho.js';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CAPTURAS = path.join(RAIZ, 'docs/planos/p21-capturas');
const TECLAS = {
  frente: ['ArrowUp', 'ArrowUp', 38], esquerda: ['ArrowLeft', 'ArrowLeft', 37], direita: ['ArrowRight', 'ArrowRight', 39],
  espaco: ['Space', ' ', 32], enter: ['Enter', 'Enter', 13],
  1: ['Digit1', '1', 49], 2: ['Digit2', '2', 50], 3: ['Digit3', '3', 51], 4: ['Digit4', '4', 52],
};

export function criarPlacar() {
  const placar = { falhas: 0, total: 0 };
  placar.conferir = (cond, msg) => {
    placar.total += 1;
    if (!cond) placar.falhas += 1;
    console.log(cond ? 'OK  ' : 'FAIL', msg);
    return cond;
  };
  return placar;
}

/** Vite de desenvolvimento, que é onde existe `window.__cena`. */
export async function abrirVite(porta) {
  const vite = spawn('node', ['./node_modules/vite/bin/vite.js', '--port', String(porta), '--strictPort'], { cwd: RAIZ, stdio: 'ignore' });
  const url = `http://localhost:${porta}`;
  for (let i = 0; i < 60; i += 1) {
    try { if ((await fetch(`${url}/rael/vale-dos-dinos/`)).ok) break; } catch { /* ainda abrindo */ }
    await esperarReal(100);
  }
  return { url, fechar: () => vite.kill() };
}

/** Abre um Chrome novo, com perfil próprio. `antes` é código que roda na página antes de tudo. */
export async function abrirChrome({ ritmo = 1, antes = '', largura = 1366, altura = 768, toque = false } = {}) {
  const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-p21-f5-'));
  const chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
    ...(process.env.GPU ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
    ...(ritmo > 1 ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : []),
    '--hide-scrollbars', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsBrowser = await new Promise((res, rej) => {
    let texto = '';
    chrome.stderr.on('data', (d) => { texto += d; const m = texto.match(/ws:\/\/\S+/); if (m) res(m[0]); });
    setTimeout(() => rej(new Error('Chrome não abriu')), 20000).unref();
  });
  const alvos = await (await fetch(`http://127.0.0.1:${new URL(wsBrowser).port}/json`)).json();
  const ws = new WebSocket(alvos.find(a => a.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));

  let id = 0;
  const pendentes = new Map();
  const erros = [];
  const semResposta = []; // pedidos de rede que falharam
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pendentes.has(m.id)) { pendentes.get(m.id)(m); pendentes.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') erros.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Network.loadingFailed' && !m.params.canceled) semResposta.push(m.params.errorText);
  });
  const cmd = (method, params = {}) => new Promise(r => { id += 1; pendentes.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (expression) => {
    const { result } = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result?.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`);
    return result?.result?.value;
  };
  const esperar = ms => esperarReal(ms / ritmo);

  await cmd('Page.enable');
  await cmd('Runtime.enable');
  await cmd('Network.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: toque });
  if (toque) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (${ritmo} > 1) {
      const agora = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), st = setTimeout.bind(window);
      performance.now = () => agora() * ${ritmo};
      window.requestAnimationFrame = f => raf(t => f(t * ${ritmo}));
      window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / ${ritmo}, ...a);
    }
    window.__falas = [];
    window.__grav = { quadros: 0, calls: 0, callsFesta: 0, tri: 0, onde: null, camMin: 99, pequenos: 0 };
    (() => {
      const g = window.__grav;
      let espera = 0;
      const passo = () => {
        requestAnimationFrame(passo);
        const c = window.__cena;
        if (!c || !c.estadoAndar || (espera += 1) < 5) return; // os primeiros quadros ainda contam a tela inicial
        g.quadros += 1;
        const r = c.renderer.info.render, e = c.estadoAndar;
        const chave = c.festa().noite > 0 || c.festa().ativa ? 'callsFesta' : 'calls';
        g[chave] = Math.max(g[chave], r.calls);
        if (r.triangles > g.tri) { g.tri = r.triangles; g.onde = [Math.round(e.x), Math.round(e.z), e.especie]; }
        g.camMin = Math.min(g.camMin, c.camera.position.y - Math.max(0, c.alturaChaoCamera()));
        if (g.quadros % 120 === 0) for (const b of document.querySelectorAll('#hud button')) {
          const q = b.getBoundingClientRect();
          if (q.width > 0 && (q.width < 63.5 || q.height < 63.5)) g.pequenos += 1;
        }
      };
      requestAnimationFrame(passo);
      if (!window.speechSynthesis) return;
      speechSynthesis.speak = (u) => {
        if (u?.text?.trim()) window.__falas.push(u.text);
        setTimeout(() => u?.onstart?.(), 10);
        setTimeout(() => u?.onend?.(), 1200);
      };
      speechSynthesis.cancel = () => {};
    })();
    ${antes}
  ` });

  // ------------------------------------------------------------------------------------------ teclas
  const apertadas = new Set();
  const segurar = async (nome, sim) => {
    if (apertadas.has(nome) === sim) return;
    apertadas[sim ? 'add' : 'delete'](nome);
    const [code, key, vk] = TECLAS[nome];
    await cmd('Input.dispatchKeyEvent', { type: sim ? 'keyDown' : 'keyUp', code, key, windowsVirtualKeyCode: vk });
  };
  const soltarTudo = async () => { for (const n of [...apertadas]) await segurar(n, false); };
  const tecla = async (nome, ms = 60) => { await segurar(nome, true); await esperar(ms); await segurar(nome, false); };

  // ------------------------------------------------------------------------------------------ andar e voar
  const dino = () => ev('(({ x, y, z, rumo, especie, voo }) => ({ x, y, z, rumo, especie, voo: voo?.fase ?? null }))(__cena.estadoAndar)');
  const erroDeRumo = (e, p) => (((Math.atan2(p.x - e.x, -(p.z - e.z)) * 180) / Math.PI - e.rumo + 540) % 360) - 180;
  const mirar = async (e, p, anda = true) => {
    const erro = erroDeRumo(e, p);
    await segurar('esquerda', erro < -7);
    await segurar('direita', erro > 7);
    await segurar('frente', anda && Math.abs(erro) < 55);
    return Math.abs(erro);
  };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  /** Vai até `alvo` só com ↑ ← →, pelo mesmo caminho das pegadas da ajuda. `chegou` pode parar antes. */
  async function andarAte(alvo, raio = 2, { chegou = null, maxMs = 60000 } = {}) {
    const inicio = Date.now();
    const maxReal = maxMs / ritmo;
    let rota = [];
    let i = 0;
    let marco = null; // { x, z, quando }: parado no mesmo lugar, refaz o caminho
    while (Date.now() - inicio < maxReal) {
      const e = await dino();
      if (chegou ? await chegou(e) : dist(alvo, e) <= raio) { await soltarTudo(); return true; }
      if (!marco || dist(marco, e) > 1.5) marco = { x: e.x, z: e.z, quando: Date.now() };
      if (!rota.length || Date.now() - marco.quando > 2500 / ritmo) {
        const obstaculos = await ev('__cena.obstaculos.map(({ x, z, raio }) => ({ x, z, raio }))');
        rota = calcularCaminho(criarGradeCaminho(obstaculos, { podeAgua: e.especie === 'braq' }), e, alvo);
        i = Math.min(1, rota.length - 1);
        marco = null;
      }
      while (i < rota.length - 1 && dist(rota[i], e) < 3) i += 1;
      await mirar(e, i >= rota.length - 1 ? alvo : rota[i]);
      await esperarReal(4);
    }
    await soltarTudo();
    return false;
  }
  /** Em linha reta, no ar. */
  async function voarAte(alvo, chegou, maxMs = 60000) {
    const inicio = Date.now();
    while (Date.now() - inicio < maxMs / ritmo) {
      const e = await dino();
      if (await chegou(e)) { await soltarTudo(); return true; }
      await mirar(e, alvo);
      await esperarReal(4);
    }
    await soltarTudo();
    return false;
  }
  async function virarPara(alvo) {
    for (const inicio = Date.now(); Date.now() - inicio < 5000 / ritmo;) {
      if (await mirar(await dino(), alvo, false) < 9) break;
      await esperarReal(4);
    }
    await soltarTudo();
  }
  const ate = async (cond, maxMs = 10000) => {
    for (const inicio = Date.now(); Date.now() - inicio < maxMs / ritmo;) { if (await cond()) return true; await esperarReal(20); }
    return false;
  };

  return {
    cmd, ev, esperar, erros, semResposta, tecla, segurar, soltarTudo, dino, dist, andarAte, voarAte, virarPara, ate,
    /** Abre a página e espera a tela inicial; `comecar` aperta Enter e espera o dino. */
    async abrir(url, { comecar = true } = {}) {
      await cmd('Page.navigate', { url });
      await esperarReal(200);
      await ate(() => ev('!!document.querySelector("[data-ref=comecar]")'), 15000 * ritmo);
      await esperar(300);
      if (!comecar) return;
      await tecla('enter');
      await ate(() => ev('!document.querySelector("[data-bloco=jogo]")?.hidden && (!window.__cena || !!__cena.estadoAndar)'), 8000 * ritmo);
      await esperar(300);
    },
    missoes: () => ev('(({ atual, parciais, concluidas, carregando, seguindo, aguaNaBoca, derrubados }) => JSON.parse(JSON.stringify({ atual, parciais, concluidas, carregando, seguindo, aguaNaBoca, derrubados })))(__cena.estadoMissoes)'),
    async foto(nome) {
      const f = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
      mkdirSync(CAPTURAS, { recursive: true });
      writeFileSync(path.join(process.env.FOTOS || CAPTURAS, nome), Buffer.from(f.result.data, 'base64'));
    },
    async fechar() {
      ws.close();
      chrome.kill();
      await esperarReal(300);
      try { rmSync(perfil, { recursive: true, force: true }); } catch { /* o Chrome ainda solta arquivos */ }
    },
  };
}
