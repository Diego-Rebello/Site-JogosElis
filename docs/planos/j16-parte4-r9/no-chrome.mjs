// O jogo num Chrome sem janela, com teclas de verdade. Usado pelo piloto-fase-a.mjs e pelas capturas do jogo.
// O jogo salvo é sempre de teste (tests/apoio/ilhas-parte4.js), nunca o da Elis.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { CHAVE_SALVO, serializar } from '../../../Games/ilhas-dos-dragoes/salvar.js';

const TECLAS = {
  KeyW: ['w', 87], KeyA: ['a', 65], KeyD: ['d', 68], KeyS: ['s', 83], KeyE: ['e', 69], KeyF: ['f', 70], KeyR: ['r', 82], KeyQ: ['q', 81],
  KeyP: ['p', 80], KeyC: ['c', 67], KeyV: ['v', 86], Enter: ['Enter', 13], Space: [' ', 32], Escape: ['Escape', 27], Tab: ['Tab', 9], Backspace: ['Backspace', 8],
  ArrowRight: ['ArrowRight', 39], ArrowLeft: ['ArrowLeft', 37], ArrowDown: ['ArrowDown', 40], ArrowUp: ['ArrowUp', 38],
  ...Object.fromEntries([...'0123456789'].map(n => [`Digit${n}`, [n, 48 + Number(n)]])),
};

export async function abrirNoChrome({ base = 'http://localhost:5173', fotos = '', largura = 1366, altura = 768 } = {}) {
  const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-j16-'));
  const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
    '--use-angle=metal', '--enable-gpu', '--hide-scrollbars', '--mute-audio', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsBrowser = await new Promise((resolver, rejeitar) => {
    let texto = '';
    chrome.stderr.on('data', (d) => { texto += d; const m = texto.match(/ws:\/\/\S+/); if (m) resolver(m[0]); });
    setTimeout(() => rejeitar(new Error('Chrome não abriu')), 20000).unref();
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
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') erros.push(msg.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
  });
  const cmd = (method, params = {}) => new Promise((r) => {
    id += 1;
    const meu = id;
    pendentes.set(meu, r);
    ws.send(JSON.stringify({ id: meu, method, params }));
    setTimeout(() => { if (pendentes.has(meu)) { pendentes.delete(meu); r({}); } }, 30000).unref();
  });
  const avaliar = async (expr) => {
    const r = await cmd('Runtime.evaluate', { expression: `(async () => JSON.stringify(await (${expr})))()`, awaitPromise: true });
    return JSON.parse(r.result?.result?.value ?? 'null');
  };
  await cmd('Runtime.enable');
  await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: false });
  await cmd('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (fotos) mkdirSync(fotos, { recursive: true });

  async function tecla(code, tipo) {
    if (code === 'ShiftLeft') {
      await avaliar(`window.dispatchEvent(new KeyboardEvent('${tipo === 'keyDown' ? 'keydown' : 'keyup'}', { code: 'ShiftLeft', key: 'Shift', shiftKey: ${tipo === 'keyDown'} })) && 1`);
      return;
    }
    const [key, kc] = TECLAS[code];
    const texto = tipo === 'keyDown' && (key.length === 1 || code === 'Enter') ? { text: code === 'Enter' ? '\r' : key } : {};
    await cmd('Input.dispatchKeyEvent', { type: tipo, code, key, windowsVirtualKeyCode: kc, nativeVirtualKeyCode: kc, ...texto });
  }
  const apertar = async (code) => { await tecla(code, 'keyDown'); await esperar(50); await tecla(code, 'keyUp'); await esperar(140); };
  const presas = new Set();
  async function prender(codes) {
    for (const c of [...presas]) if (!codes.includes(c)) { presas.delete(c); await tecla(c, 'keyUp'); }
    for (const c of codes) if (!presas.has(c)) { presas.add(c); await tecla(c, 'keyDown'); }
  }
  const soltar = () => prender([]);

  const maior = { chamadas: 0, triangulos: 0 };
  async function estado() {
    const r = await avaliar('window.__cena?.obterEstado ? { s: window.__cena.obterEstado(), r: window.__cena.renderer?.info?.render } : null').catch(() => null);
    if (r?.r && r.s?.posicao) {
      const p = r.s.posicao;
      const onde = `(${p.x.toFixed(0)}, ${p.y.toFixed(0)}, ${p.z.toFixed(0)})`;
      if (r.r.calls > maior.chamadas) { maior.chamadas = r.r.calls; maior.ondeC = onde; }
      if (r.r.triangles > maior.triangulos) { maior.triangulos = r.r.triangles; maior.ondeT = onde; }
    }
    return r?.s ?? null;
  }
  async function ate(cond, ms = 4000) {
    const fim = Date.now() + ms;
    for (;;) {
      const s = await estado();
      if (s && await cond(s)) return true;
      if (Date.now() > fim) return false;
      await esperar(80);
    }
  }
  /** Abre o jogo com o que já está salvo, como o botão Continuar. */
  async function continuar(busca = '') {
    await avaliar("(window.sessionStorage.setItem('ilhas-continuar', '1'), 1)");
    await cmd('Page.navigate', { url: `${base}/Games/ilhas-dos-dragoes/?${busca}` });
    await esperar(400);
    if (!await ate(s => s.etapa === 'jogando', 40000)) throw new Error('o jogo não abriu');
    await esperar(1200);
  }
  /** Troca o jogo salvo por um de teste e continua dele. */
  async function comecarDe(jogo, busca = '') {
    // Uma página do mesmo endereço que não é o jogo: o `pagehide` do jogo salvaria por cima.
    await cmd('Page.navigate', { url: `${base}/figuras/dragoes/coruja.svg` });
    await esperar(300);
    await avaliar(`(localStorage.setItem(${JSON.stringify(CHAVE_SALVO)}, ${JSON.stringify(serializar(jogo))}), 1)`);
    await continuar(busca);
  }
  async function recarregar() {
    await soltar();
    await continuar();
  }
  async function foto(nome) {
    if (!fotos) return;
    const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    if (r.result?.data) writeFileSync(path.join(fotos, `${nome}.jpg`), Buffer.from(r.result.data, 'base64'));
  }
  const visivel = seletor => avaliar(`(() => { const e = document.querySelector(${JSON.stringify(seletor)}); return Boolean(e && !e.hidden && e.getClientRects().length); })()`);
  const textoDe = seletor => avaliar(`document.querySelector(${JSON.stringify(seletor)})?.innerText ?? ''`);
  const clicar = async (seletor, indice = 0) => {
    const p = await avaliar(`(() => { const e = document.querySelectorAll(${JSON.stringify(seletor)})[${indice}]; if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    if (!p) throw new Error(`não achei ${seletor} [${indice}]`);
    for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
    await esperar(180);
  };

  const rumoAte = (p, x, z) => ((Math.atan2(x - p.x, -(z - p.z)) * 180) / Math.PI + 360) % 360;
  const diferenca = (a, b) => ((a - b + 540) % 360) - 180;
  /** Voa (ou anda) até (x, z) com as teclas e pousa. `teto`: altura mínima no caminho. */
  async function irAte(x, z, { raio = 5, aPe = false, teto = 45, limite = 90000 } = {}) {
    const fim = Date.now() + limite;
    let parado = { x: 0, z: 0, desde: Date.now() };
    let lado = 'KeyA';
    while (Date.now() < fim) {
      const s = await estado();
      if (!s) { await esperar(100); continue; }
      const p = s.posicao;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d <= raio && p.modo !== 'voo') { await soltar(); return s; }
      // Encostou numa árvore ou numa pedra: dá a volta, cada vez por um lado.
      if (Math.hypot(p.x - parado.x, p.z - parado.z) > 1) parado = { x: p.x, z: p.z, desde: Date.now() };
      else if (p.modo === 'chao' && Date.now() - parado.desde > 1800) {
        await prender([lado]);
        await esperar(650);
        await prender(['KeyW']);
        await esperar(900);
        lado = lado === 'KeyA' ? 'KeyD' : 'KeyA';
        parado = { ...parado, desde: Date.now() };
      }
      const teclas = [];
      const dd = diferenca(rumoAte(p, x, z), p.direcao);
      if (Math.abs(dd) > 6) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
      if (p.modo === 'mergulho') teclas.push('Space');
      else if (p.modo === 'voo') {
        teclas.push(d > 30 ? 'KeyW' : (d > 8 && p.velocidade < 5 ? 'KeyW' : 'KeyS'));
        if (d < 30) teclas.push('ShiftLeft');
        else if (p.y < teto && d > 60) teclas.push('Space');
      } else if (!aPe && d > 35) teclas.push('Space', 'KeyW');
      else if (Math.abs(dd) < 40) teclas.push('KeyW');
      await prender(teclas);
      await esperar(d < 10 ? 50 : 90);
    }
    await soltar();
    const p = (await estado()).posicao;
    throw new Error(`não chegou em (${x.toFixed(0)}, ${z.toFixed(0)}); parou em (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}), ${p.modo}`);
  }

  async function fechar() {
    ws.close();
    chrome.kill('SIGKILL');
    chrome.stderr.destroy();
    await esperar(300);
    try { rmSync(perfil, { recursive: true, force: true }); } catch { /* pasta temporária */ }
  }
  return {
    apertar, ate, avaliar, clicar, cmd, comecarDe, continuar, erros, esperar, estado, fechar, foto, irAte, maior, prender, recarregar, soltar, tecla, textoDe, visivel,
  };
}
