// Piloto com teclas da Fase 1 do “Além da névoa” (revisão do Claude, 2026-12-20).
//
// Joga numa sessão só, salvando de verdade: dorme no Ninho na noite da festa → a Coruja → a folha rasgada →
// voa até a parede → atravessa → pousa no acampamento → “Vamos!” → a Mesa no Desafio, errando de propósito
// uma vez no quadrado e uma na conta → “Guardar o mapa” → volta pela névoa até a folha 1.
// Os robôs dos testes chamam as funções puras e não passam pelo tela.js: foi assim que o congelamento na
// névoa e o erro da página nova passaram. Rodar este piloto depois de mexer na travessia, na cortina ou na Mesa.
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-nevoa-r4/piloto-fase1.mjs [http://localhost:5173] [pasta-das-fotos]
// Leva uns 6 minutos: o Chrome sem janela desenha a 3–5 quadros por segundo.
//
// Duas manhas do Chrome sem janela: com a emulação de foco desligada, a página fica “escondida” (e o jogo
// para) depois de certos eventos; e o Shift vindo do protocolo também a esconde. Por isso a emulação de foco
// fica ligada e o Shift vai como evento da própria página.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const [base = 'http://localhost:5173', fotos = ''] = process.argv.slice(2);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-fase1-'));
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
const erros = [];
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pendentes.has(msg.id)) { pendentes.get(msg.id)(msg); pendentes.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    const texto = d.exception?.description ?? d.text;
    if (!/ViewTransition/.test(texto)) erros.push(texto); // a transição entre páginas do site, abortada no recarregar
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

const TECLAS = {
  KeyW: ['w', 87], KeyA: ['a', 65], KeyD: ['d', 68], KeyS: ['s', 83], KeyE: ['e', 69], KeyM: ['m', 77],
  Enter: ['Enter', 13], Space: [' ', 32], Escape: ['Escape', 27], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40],
  ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39],
};
async function tecla(code, tipo) {
  if (code === 'ShiftLeft') {
    await avaliar(`window.dispatchEvent(new KeyboardEvent('${tipo === 'keyDown' ? 'keydown' : 'keyup'}', { code: 'ShiftLeft', key: 'Shift', shiftKey: ${tipo === 'keyDown'} })) && 1`);
    return;
  }
  const [key, kc] = TECLAS[code];
  const texto = tipo === 'keyDown' && (key.length === 1 || code === 'Enter') ? { text: code === 'Enter' ? '\r' : key } : {};
  await cmd('Input.dispatchKeyEvent', { type: tipo, code, key, windowsVirtualKeyCode: kc, nativeVirtualKeyCode: kc, ...texto });
}
const apertar = async (code) => { await tecla(code, 'keyDown'); await esperar(60); await tecla(code, 'keyUp'); await esperar(150); };
async function segurar(codes, ms) {
  for (const c of codes) await tecla(c, 'keyDown');
  await esperar(ms);
  for (const c of codes) await tecla(c, 'keyUp');
}
async function clicarEm(seletor) {
  const r = await avaliar(`(() => { const b = document.querySelector(${JSON.stringify(seletor)})?.getBoundingClientRect(); return b && b.width ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null; })()`);
  if (!r) throw new Error(`não achei ${seletor}`);
  for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 });
  await esperar(200);
}
const estado = () => avaliar('window.__cena?.obterEstado?.() ?? null').catch(() => null);
async function esperarJogo(ms = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await estado();
    if (s?.etapa === 'jogando') return s;
    await esperar(400);
  }
  throw new Error('o jogo não abriu');
}
async function foto(nome) {
  if (!fotos) return;
  const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  if (r.result?.data) writeFileSync(path.join(fotos, `${nome}.jpg`), Buffer.from(r.result.data, 'base64'));
}
const rumoAte = (p, x, z) => ((Math.atan2(x - p.x, -(z - p.z)) * 180) / Math.PI + 360) % 360;
const diferenca = (a, b) => ((a - b + 540) % 360) - 180;

/** Voa ou anda até perto de (x, z) com W, A, D e Shift. `pousar`: perto do alvo, freia e desce. */
async function irAte(x, z, { raio = 5, pousar = false, limite = 150 } = {}) {
  for (let i = 0; i < limite; i += 1) {
    const s = await estado();
    if (!s) { await esperar(400); continue; } // a página pode estar ocupada (um sono, um recarregar)
    const d = Math.hypot(x - s.posicao.x, z - s.posicao.z);
    if (d <= raio && (!pousar || s.posicao.modo === 'chao')) return s;
    const dd = diferenca(rumoAte(s.posicao, x, z), s.posicao.direcao);
    const teclas = [];
    if (Math.abs(dd) > 8) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
    if (pousar && s.posicao.modo === 'voo') teclas.push(d > 25 ? 'KeyW' : 'KeyS', ...(d < 70 || s.posicao.y > 22 ? ['ShiftLeft'] : []));
    else if (Math.abs(dd) < 30) teclas.push('KeyW');
    await segurar(teclas, s.posicao.modo === 'chao' ? 300 : 600);
  }
  throw new Error(`não chegou em (${x}, ${z})`);
}
/** Voa num rumo até passar de `xAlvo`; a travessia para o estado, e a página recarrega. */
async function voarAteAParede(rumo, xAlvo) {
  for (let i = 0; i < 200; i += 1) {
    const s = await estado();
    if (s && (rumo === 90 ? s.posicao.x >= xAlvo : s.posicao.x <= xAlvo)) return;
    if (!s) { await esperar(300); continue; }
    const dd = diferenca(rumo, s.posicao.direcao);
    const teclas = Math.abs(dd) > 4 ? ['KeyW', dd > 0 ? 'KeyD' : 'KeyA'] : ['KeyW'];
    if (s.posicao.y < 20) teclas.push('Space');
    await segurar(teclas, 400);
  }
  throw new Error('não chegou à parede');
}
async function esperarOutraFolha(folha, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await estado();
    if (s?.etapa === 'jogando' && (folha === 2 ? s.posicao.x >= 800 : s.posicao.x < 800)) return s;
    await esperar(500);
  }
  throw new Error(`não chegou à folha ${folha}: a travessia congelou?`);
}
const mesa = () => avaliar(`(() => { const m = document.getElementById('tela-mesa'); if (!m || m.hidden) return null;
  return { pedido: m.querySelector('.mesa__pedido')?.innerText ?? '', dica: m.querySelector('.mesa__dica')?.innerText ?? '', foco: document.activeElement?.textContent ?? '' }; })()`);

let falhas = 0;
function conferir(nome, ok, detalhe = '') {
  console.log(`${ok ? 'ok    ' : 'FALHOU'}  ${nome}${detalhe ? ` (${detalhe})` : ''}`);
  if (!ok) falhas += 1;
}

try {
  // 1. A metade rasgada: dormir na noite da festa e ir à Coruja
  await cmd('Page.navigate', { url: `${base}/Games/ilhas-dos-dragoes/?passo=p3.fim&hora=22&dia=50&nivel=desafio&qualidade=leve` });
  await esperarJogo();
  await esperar(1500);
  await segurar(['KeyW'], 700);
  await apertar('KeyE');
  await esperar(500);
  await clicarEm('#btn-dormir-confirmar');
  await esperar(5000);
  let s = await esperarJogo();
  conferir('dormir abre a névoa às 6 h do dia seguinte', s.alem?.aberta && s.alem.etapa === 'chamado' && s.relogio.dia === 51, `${s.alem?.etapa}, dia ${s.relogio.dia}`);
  await irAte(30, 280, { raio: 5 });
  await apertar('KeyE');
  await esperar(800);
  await apertar('Enter'); // “Ver o mapa”
  await esperar(800);
  await foto('f1-1-folha-rasgada');
  await apertar('Enter'); // “Vou procurar a outra metade!”
  await esperar(1200);
  s = await estado();
  conferir('a folha rasgada leva à passagem', s.alem.etapa === 'passagem', s.alem.etapa);

  // 2. A passagem, salvando de verdade: perto da parede, para não voar 700 m
  await cmd('Page.navigate', { url: `${base}/Games/ilhas-dos-dragoes/?passo=n1.passagem&nivel=desafio&qualidade=leve&em=640,30,30&direcao=90` });
  await esperarJogo();
  await esperar(1000);
  await voarAteAParede(90, 701);
  const t0 = Date.now();
  s = await esperarOutraFolha(2);
  conferir('atravessa e acorda do outro lado', s.alem.etapa === 'acampamento' && Boolean(s.caderno['a-passagem']), `x ${s.posicao.x.toFixed(0)}, ${((Date.now() - t0) / 1000).toFixed(1)} s sem CPU lenta`);
  conferir('sai voando, na faixa, entre 14 e 60 m', s.posicao.modo === 'voo' && Math.abs(s.posicao.z) <= 160 && s.posicao.y >= 14 && s.posicao.y <= 60);
  await esperar(5000);
  await foto('f1-2-chegada');

  // 3. O acampamento
  await irAte(1094, 20, { raio: 12, pousar: true });
  await esperar(1000);
  s = await estado();
  const balao = await avaliar(`document.getElementById('tela-amigo')?.hidden === false ? document.getElementById('tela-amigo').innerText : ''`);
  conferir('pousar perto da fogueira abre o balão do dragão-folha', s.alem.etapa === 'mesa' && /armei a barraca/.test(balao));
  await foto('f1-3-acampamento');

  // 4. A Mesa, no Desafio, só com o teclado
  await apertar('Enter'); // “Vamos!”
  await esperar(800);
  conferir('“Vamos!” abre a Mesa', Boolean(await mesa()));
  for (let i = 0; i < 4; i += 1) await apertar('ArrowDown'); // do I1 ao I5
  await apertar('ArrowRight'); // J5: errado de propósito
  await apertar('Enter');
  let m = await mesa();
  conferir('o quadrado errado dá dica, sem “errado”', m.dica.length > 0 && !/errad/i.test(m.dica), m.dica);
  await apertar('ArrowLeft');
  await apertar('Enter'); // I5
  await apertar('ArrowRight');
  await apertar('Enter'); // J5
  await apertar('ArrowRight');
  await apertar('Enter'); // K5
  m = await mesa();
  conferir('a Ilha das Pegadas pede a conta, com o foco nas respostas', /Quantos metros/.test(m.pedido) && /m$/.test(m.foco.trim()), m.foco);
  await apertar('Enter'); // 200 m: errado de propósito
  m = await mesa();
  conferir('a conta errada dá dica e a Mesa continua aberta', m && m.dica.length > 0, m?.dica);
  await apertar('ArrowRight');
  await apertar('Enter'); // 400 m
  m = await mesa();
  conferir('o mapa fica pronto, com o foco no “Guardar o mapa”', /O mapa começou/.test(m.pedido) && /Guardar/.test(m.foco));
  await foto('f1-4-mesa-pronta');
  await apertar('Enter');
  s = await estado();
  conferir('guardar o mapa leva à etapa pegadas', s.alem.etapa === 'pegadas' && s.alem.mesa.length === 3 && !(await mesa()));

  // 5. A volta pela névoa: decola (Espaço) e voa para oeste
  await segurar(['Space', 'KeyW'], 2500);
  s = await estado();
  conferir('decola do acampamento', s.posicao.modo === 'voo', s.posicao.modo);
  await voarAteAParede(270, 899);
  s = await esperarOutraFolha(1);
  conferir('volta pela névoa até a folha 1', s.posicao.x < 700 && s.alem.etapa === 'pegadas', `x ${s.posicao.x.toFixed(0)}`);
  await esperar(4000);
  await foto('f1-5-volta');

  conferir('console sem erro', erros.length === 0, erros.slice(0, 3).join(' | '));
} catch (e) {
  conferir('o piloto terminou', false, e.message);
} finally {
  ws.close();
  chrome.kill('SIGKILL');
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* o Chrome pode ainda estar saindo */ }
}
console.log(falhas ? `\n${falhas} falha(s).` : '\nTudo certo.');
process.exitCode = falhas ? 1 : 0;
