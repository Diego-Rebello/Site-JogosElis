// Piloto com teclas da Fase 4 do “Além da névoa” (Buraco Azul).
// Joga a ilha inteira numa sessão só, com teclas reais (sem `?passo=` no meio):
//   Mesa do Mapa (M7, 1.000 m no Desafio) → dragão-d’água → descer no poço e ver as cores sumirem → caverna de 26 m e a
//   pergunta da estalactite → apagar a lanterna e seguir as 6 luzes → recarregar no fundo → guiar o filhote de baleia
//   com o Canto → o salto → moita do fujão → 3.º farol → a concha → o Canto grave → fim.
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-nevoa-r7/piloto-fase4.mjs [http://localhost:5173] [passeio|aventura|desafio] [pasta-das-fotos]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

// `parte` só serve para repetir um pedaço enquanto se conserta: `baleia` ou `farol` começam por um `?passo=`.
const [base = 'http://localhost:5173', nivel = 'aventura', fotos = '', parte = 'tudo'] = process.argv.slice(2);
const TETO_ABERTO = { chamadas: 330, triangulos: 280000 };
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

const TECLAS = {
  KeyW: ['w', 87], KeyA: ['a', 65], KeyD: ['d', 68], KeyS: ['s', 83], KeyE: ['e', 69], KeyR: ['r', 82],
  Enter: ['Enter', 13], Space: [' ', 32], Escape: ['Escape', 27],
  KeyP: ['p', 80], ArrowRight: ['ArrowRight', 39], ArrowLeft: ['ArrowLeft', 37], ArrowDown: ['ArrowDown', 40], ArrowUp: ['ArrowUp', 38],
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
const apertar = async (code) => { await tecla(code, 'keyDown'); await esperar(60); await tecla(code, 'keyUp'); await esperar(180); };
async function segurar(codes, ms) {
  for (const c of codes) await tecla(c, 'keyDown');
  await esperar(ms);
  for (const c of codes) await tecla(c, 'keyUp');
}
let maior = { chamadas: 0, triangulos: 0 };
async function estado() {
  const r = await avaliar('window.__cena?.obterEstado ? { s: window.__cena.obterEstado(), r: window.__cena.renderer?.info?.render } : null').catch(() => null);
  if (r?.r) {
    const p = r.s.posicao;
    const onde = `(${p.x.toFixed(0)}, ${p.y.toFixed(0)}, ${p.z.toFixed(0)}) rumo ${p.direcao.toFixed(0)}, ${r.s.alem?.ilhas?.azul?.etapa}`;
    if (r.r.calls > maior.chamadas) maior = { ...maior, chamadas: r.r.calls, ondeC: onde };
    if (r.r.triangles > maior.triangulos) maior = { ...maior, triangulos: r.r.triangles, ondeT: onde };
  }
  return r?.s ?? null;
}
const azul = async () => (await estado())?.alem?.ilhas?.azul ?? {};
const objeto = nome => avaliar(`(() => { const o = window.__cena.cena.getObjectByName(${JSON.stringify(nome)}); return o ? { x: o.position.x, y: o.position.y, z: o.position.z, visivel: o.visible } : null; })()`);
async function abrirJogo(busca) {
  await cmd('Page.navigate', { url: `${base}/Games/ilhas-dos-dragoes/?${busca}` });
  for (let i = 0; i < 300; i += 1) {
    if ((await estado())?.etapa === 'jogando') { await esperar(1000); return; }
    await esperar(200);
  }
  throw new Error(`o jogo não abriu: ${busca}`);
}
async function foto(nome) {
  if (!fotos) return;
  const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  if (r.result?.data) writeFileSync(path.join(fotos, `${nome}.jpg`), Buffer.from(r.result.data, 'base64'));
}
const rumoAte = (p, x, z) => ((Math.atan2(x - p.x, -(z - p.z)) * 180) / Math.PI + 360) % 360;
const diferenca = (a, b) => ((a - b + 540) % 360) - 180;
const visivel = seletor => avaliar(`(() => { const e = document.querySelector(${JSON.stringify(seletor)}); return Boolean(e && !e.hidden); })()`);
const textoDaTela = () => avaliar('document.body.innerText');

/** Teclas presas de um quadro para o outro: assim o voo e o nado são contínuos, como os da Elis. */
const presas = new Set();
async function prender(codes) {
  for (const c of [...presas]) if (!codes.includes(c)) { presas.delete(c); await tecla(c, 'keyUp'); }
  for (const c of codes) if (!presas.has(c)) { presas.add(c); await tecla(c, 'keyDown'); }
}
const soltar = () => prender([]);

/** Pelo ar ou pela água rasa até (x, z); pousa no fim. */
async function irAte(x, z, { raio = 5, aPe = false } = {}) {
  for (let i = 0; i < 700; i += 1) {
    const s = await estado();
    if (!s) { await esperar(100); continue; }
    const p = s.posicao;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d <= raio && p.modo !== 'voo') { await soltar(); return s; }
    const teclas = [];
    const dd = diferenca(rumoAte(p, x, z), p.direcao);
    if (Math.abs(dd) > 6) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
    if (p.modo === 'mergulho') {
      teclas.push('Space');
    } else if (p.modo === 'voo') {
      teclas.push(d > 26 ? 'KeyW' : 'KeyS');
      if (d < 34) teclas.push('ShiftLeft');
      else if (p.y < 26 && d > 45) teclas.push('Space');
    } else if (!aPe && d > 35) {
      teclas.push('Space', 'KeyW');
    } else if (Math.abs(dd) < 40) {
      teclas.push('KeyW');
    }
    await prender(teclas);
    await esperar(d < 10 ? 60 : 110);
  }
  await soltar();
  const p = (await estado()).posicao;
  throw new Error(`não chegou em (${x}, ${z}); parou em (${p.x.toFixed(0)}, ${p.y.toFixed(1)}, ${p.z.toFixed(0)}), ${p.modo}`);
}

/** Mergulha até (x, y, z), virando, subindo e descendo com as teclas. */
let maiorPulo = 0;
async function nadarAte(x, y, z, { raio = 5, limite = 420, ate = null } = {}) {
  let antes = null;
  for (let i = 0; i < limite; i += 1) {
    const s = await estado();
    if (!s) { await esperar(80); continue; }
    const p = s.posicao;
    if (antes) maiorPulo = Math.max(maiorPulo, Math.hypot(p.x - antes.x, p.y - antes.y, p.z - antes.z) / Math.max(0.05, s.tempoDeJogo - antes.t));
    antes = { x: p.x, y: p.y, z: p.z, t: s.tempoDeJogo };
    if (ate ? ate(s) : Math.hypot(x - p.x, y - p.y, z - p.z) <= raio) { await soltar(); return s; }
    const teclas = [];
    const dd = diferenca(rumoAte(p, x, z), p.direcao);
    if (Math.hypot(x - p.x, z - p.z) > 3 && Math.abs(dd) > 8) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
    if (p.y > y + 1) teclas.push('ShiftLeft');
    else if (p.y < y - 1) teclas.push('Space');
    await prender(teclas);
    await esperar(70);
  }
  await soltar();
  const p = (await estado()).posicao;
  throw new Error(`não nadou até (${x}, ${y}, ${z}); parou em (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}), ${p.modo}`);
}

/** Leva o foco com as setas até o botão que tem `texto` e aperta Enter. */
async function escolher(seletor, texto, seta = 'ArrowDown') {
  for (let i = 0; i < 6; i += 1) {
    if (await avaliar(`Boolean(document.activeElement?.matches?.(${JSON.stringify(seletor)}) && document.activeElement.textContent.includes(${JSON.stringify(texto)}))`)) break;
    await apertar(seta);
  }
  await apertar('Enter');
  await esperar(200);
}

/** Espera uma condição do estado, sem apertar nada. */
async function ate(cond, ms = 4000) {
  const fim = Date.now() + ms;
  for (;;) {
    const s = await estado();
    if (s && cond(s)) return true;
    if (Date.now() > fim) return false;
    await esperar(100);
  }
}

let falhas = 0;
function conferir(nome, ok, detalhe = '') {
  console.log(`${ok ? 'ok    ' : 'FALHOU'}  [${nivel}] ${nome}${detalhe ? ` (${detalhe})` : ''}`);
  if (!ok) falhas += 1;
}

try {
  await abrirJogo(`passo=n4.${{ tudo: 'mapa', baleia: 'baleia', farol: 'fujao' }[parte]}&nivel=${nivel}&qualidade=bonito&hora=10`);
  const D = await avaliar(`Promise.all([import('/Games/ilhas-dos-dragoes/buraco-azul.js'), import('/Games/ilhas-dos-dragoes/travessia.js'), import('/Games/ilhas-dos-dragoes/alem-fase4.js')])
    .then(([b, t, f]) => ({ L: b.LUGARES_AZUL, P: b.POCO_AZUL, C: b.CAVERNA_AZUL, amigo: t.PECAS_DO_ACAMPAMENTO.amigoAgua, luzes: f.gruposLuzesDoNivel('${nivel}'), falas: f.FALAS_FASE4 }))`);

  if (parte === 'tudo') {
  // 1. Mesa do Mapa: o Buraco Azul fica em M7 (a 1.000 m no Desafio)
  await apertar('KeyE');
  await esperar(350);
  for (let i = 0; i < 4; i += 1) await apertar('ArrowRight');
  for (let i = 0; i < 6; i += 1) await apertar('ArrowDown');
  await apertar('Enter');
  await esperar(300);
  if (nivel === 'desafio') await escolher('.mesa__resposta', '1000', 'ArrowRight');
  await apertar('Enter');
  await esperar(300);
  const mesa = await estado();
  conferir('a Mesa põe o Buraco Azul em M7', mesa.alem.mesa.includes('azul') && mesa.alem.ilhas.azul?.etapa === 'amigo', mesa.alem.mesa.join(','));
  if (!mesa.alem.mesa.includes('azul')) { await foto('piloto-f4-mesa'); throw new Error('o Buraco Azul não entrou no mapa'); }

  // 2. O dragão-d’água, no acampamento
  await irAte(D.amigo.x - 1, D.amigo.z + 3, { raio: 2.5, aPe: true });
  await apertar('KeyE');
  await esperar(500);
  conferir('E conversa com o dragão-d’água, e a fala é dele', (await azul()).etapa === 'cores' && /Dragão-d’água:/.test(await textoDaTela()));

  await foto('jogo-f4-0-amigo');

  // 3. As cores que somem
  await irAte(D.P.x, D.P.z, { raio: 14 });
  await foto('jogo-f4-0b-poco');
  if (nivel === 'passeio') {
    conferir('no Passeio não há E para as cores', !/vermelho sumiu|anotar a cor/.test(await textoDaTela()));
    await nadarAte(D.P.x, -17, D.P.z, { ate: s => s.alem.ilhas.azul.etapa === 'caverna' });
  } else if (nivel === 'aventura') {
    await nadarAte(D.P.x, -5, D.P.z, { ate: s => s.posicao.modo === 'mergulho' && s.posicao.y < -4 });
    await apertar('KeyE');
    await esperar(300);
    conferir('cedo demais dá dica, sem “errado”', (await azul()).etapa === 'cores' && /vermelho/i.test(await textoDaTela()) && !/errad/i.test(await textoDaTela()));
    await nadarAte(D.P.x, -13, D.P.z, { ate: s => s.posicao.y < -12 });
    await foto('jogo-f4-1-cores');
    await apertar('KeyE');
  } else {
    for (const [cor, fundo] of [['Vermelho', -12.5], ['Amarelo', -29], ['Verde', -41]]) {
      await nadarAte(D.P.x, fundo - 2, D.P.z, { ate: s => s.posicao.y < fundo });
      await apertar('KeyE');
      await esperar(250);
      await foto(`jogo-f4-1-cores-${cor}`);
      await escolher('.azul-btn', cor);
      if (cor !== 'Verde') await apertar('Escape');
    }
  }
  await esperar(300);
  const aposCores = await estado();
  conferir('as cores levam à caverna', aposCores.alem.ilhas.azul.etapa === 'caverna' && Boolean(aposCores.caderno['cores-que-somem']), JSON.stringify(aposCores.alem.ilhas.azul.dados));
  conferir('o profundímetro de 60 m está na tela', await visivel('#hud-prof60'));

  // 4. A caverna, a 26 m
  await nadarAte(D.C.x - 14, D.C.y, D.C.z, { raio: 4 });
  await foto('jogo-f4-2-caverna');
  await nadarAte(D.L.estalactites.x, D.C.y, D.C.z, { raio: 5 });
  await apertar('KeyE');
  await esperar(300);
  await escolher('.azul-btn', 'Um rio');
  conferir('resposta trocada ganha dica, sem “errado”', (await avaliar("document.querySelector('#tela-azul-estalactite .azul-dica')?.innerText.length > 10")) && !/errad/i.test(await textoDaTela()));
  await escolher('.azul-btn', 'Um lugar seco');
  conferir('a estalactite leva às luzes', (await azul()).etapa === 'luzes' && Boolean((await estado()).caderno.estalactite));

  // 5. Lanterna apagada, seis luzes
  await apertar('KeyE');
  await esperar(300);
  conferir('E apaga a lanterna', (await azul()).dados?.lanternaApagada === true);
  await nadarAte(D.C.x - 16, D.C.y, D.C.z, { raio: 5 }); // sai da caverna de frente
  for (let i = 0; i < 6; i += 1) {
    const g = D.luzes[i];
    await nadarAte(g.x, g.y, g.z, { ate: s => s.alem.ilhas.azul.etapa === 'baleia' || (s.alem.ilhas.azul.dados.luzAtual ?? 0) > i });
    if (i === 2) await foto('jogo-f4-3-luzes');
  }
  const aposLuzes = await estado();
  conferir('as 6 luzes levam à baleia', aposLuzes.alem.ilhas.azul.etapa === 'baleia' && Boolean(aposLuzes.caderno['bichos-que-brilham']));
  if (nivel === 'passeio') {
    await nadarAte(D.P.x, -40, D.P.z, { limite: 60, ate: s => s.posicao.y < -29.5 }).catch(() => {});
    conferir('no Passeio o fundo é 30 m', (await estado()).posicao.y >= -30.05, `y=${(await estado()).posicao.y.toFixed(1)}`);
    conferir('o Buraco Azul entra no caderno', Boolean((await estado()).caderno['buraco-azul']));
  } else {
    await nadarAte(D.P.x, -58, D.P.z, { limite: 200, ate: s => Boolean(s.caderno['buraco-azul']) });
    conferir('o Buraco Azul entra no caderno', true);
    await foto('jogo-f4-3b-fundo');
  }

  // 6. Recarregar no fundo: volta ao mesmo lugar, virada para o meio
  await apertar('KeyP');
  await esperar(300);
  const antes = (await estado()).posicao;
  await avaliar("(window.sessionStorage.setItem('ilhas-continuar', '1'), 1)");
  await abrirJogo('');
  const depois = (await estado()).posicao;
  conferir('recarregar no fundo volta ao fundo', depois.modo === 'mergulho' && Math.abs(depois.y - antes.y) < 3, `${antes.y.toFixed(1)} → ${depois.y.toFixed(1)}, ${depois.modo}`);

  // 7. O filhote de baleia: cantar cada vez mais perto da saída
  await nadarAte(D.P.x, 1, D.P.z, { ate: s => s.posicao.modo !== 'mergulho' });
  conferir('Espaço sobe até a superfície', true);
  }

  if (parte !== 'farol') {
  let cantos = 0;
  const ondaVista = [];
  for (let i = 0; i < 8 && (await azul()).etapa === 'baleia'; i += 1) {
    const b = (await azul()).dados?.filhote ?? D.L.filhoteBaleia;
    const falta = Math.hypot(D.L.abertura.x - b.x, D.L.abertura.z - b.z);
    const k = Math.min(1, 42 / falta);
    await irAte(b.x + (D.L.abertura.x - b.x) * k, b.z + (D.L.abertura.z - b.z) * k, { raio: 9 });
    if (i === 0) await foto('jogo-f4-4-baleia');
    await apertar('KeyE');
    cantos += 1;
    await esperar(1500);
    ondaVista.push(await avaliar("window.__cena.cena.getObjectByName('ondas-canto-azul')?.visible === true"));
    const n = (await azul()).dados?.ultimoCanto?.n;
    if (n !== cantos) break;
    await ate(s => s.alem.ilhas.azul.etapa !== 'baleia' || Math.hypot((s.alem.ilhas.azul.dados.filhote?.x ?? 1e9) - s.alem.ilhas.azul.dados.ultimoCanto.x, (s.alem.ilhas.azul.dados.filhote?.z ?? 1e9) - s.alem.ilhas.azul.dados.ultimoCanto.z) < 9, 14000);
    if (cantos >= 3) await ate(s => s.alem.ilhas.azul.etapa !== 'baleia', 9000);
  }
  conferir('o Canto leva o filhote até a mãe', (await azul()).etapa === 'fujao', `${cantos} cantos`);
  conferir('cada Canto mostra a onda da mãe', ondaVista.length > 0 && ondaVista.every(Boolean));
  conferir('o salto é uma cena', (await avaliar('window.__cena.obterCenaIlha()?.tipo ?? null')) === 'azul-salto');
  await ate(() => false, 1500);
  await foto('jogo-f4-4b-salto');
  if (nivel === 'aventura') await apertar('Escape');
  else for (let k = 0; k < 40 && await avaliar('Boolean(window.__cena.obterCenaIlha())'); k += 1) await esperar(200);
  await esperar(300);
  const aposSalto = await estado();
  conferir('a cena acaba (ou é pulada) e o jogo segue', (await avaliar('window.__cena.obterCenaIlha() === null')) && !(await visivel('#tela-pausa')) && Math.abs(aposSalto.relogio.hora - 17.5) < 0.3, `${aposSalto.relogio.hora.toFixed(2)} h`);
  conferir('as duas baleias no caderno', Boolean(aposSalto.caderno['baleia-jubarte'] && aposSalto.caderno['filhote-de-baleia']));

  }

  // 8. O fujão, o farol, a concha e o Canto grave
  await irAte(D.L.moita.x, D.L.moita.z + 2, { raio: 3.5 });
  await apertar('KeyE');
  await esperar(500);
  conferir('a moita solta o filhote d’água', (await azul()).etapa === 'farol');
  await irAte(D.L.farol.x - 7, D.L.farol.z + 4, { raio: 3 });
  await apertar('KeyE');
  await esperar(1500);
  const aposFarol = await estado();
  conferir('o 3.º farol acende', aposFarol.alem.farois.includes('azul') && Boolean(aposFarol.caderno['farol-do-buraco-azul']) && aposFarol.alem.ilhas.azul.etapa === 'canto');
  await foto('jogo-f4-5-farol');

  await irAte(D.P.x, D.P.z, { raio: 14 });
  await nadarAte(D.C.x - 14, D.C.y, D.C.z, { raio: 5 });
  await nadarAte(D.L.concha.x, D.L.concha.y, D.L.concha.z, { raio: 5 });
  await apertar('KeyE');
  await esperar(300);
  conferir('a concha fica guardada', (await estado()).alem.presentes?.concha === 'guardado');

  await nadarAte(D.C.x - 16, D.C.y, D.C.z, { raio: 5 });
  await nadarAte(D.P.x, 1, D.P.z, { ate: s => s.posicao.modo !== 'mergulho' });
  // Aqui o Canto é o sopro livre, longe de tudo o que tem E.
  await apertar('KeyE');
  await esperar(4600);
  await foto('jogo-f4-6-canto-grave');
  const fim = await estado();
  conferir('o Canto grave termina a ilha', fim.alem.ilhas.azul.etapa === 'fim' && fim.alem.ilhas.azul.feitos.includes('canto'));
  await esperar(1800);
  conferir('depois do grave, o dragão-d’água comenta', /Isso não é baleia/.test(await textoDaTela()));

  conferir('sem tranco no mergulho', maiorPulo < 16, `${maiorPulo.toFixed(1)} m/s no pior trecho`);
  await foto('jogo-f4-6-fim');
  conferir('nenhuma fala com "undefined"', !/undefined/i.test(await textoDaTela()));
  conferir('dentro do teto de desenho', maior.chamadas <= TETO_ABERTO.chamadas && maior.triangulos <= TETO_ABERTO.triangulos, `${maior.chamadas} chamadas em ${maior.ondeC}; ${maior.triangulos} triângulos em ${maior.ondeT}`);
  conferir('console sem erro', erros.length === 0, erros.slice(0, 3).join(' | '));
} catch (e) {
  await soltar();
  await foto('piloto-f4-parou');
  conferir('o piloto terminou', false, `${e.message} ${erros.slice(0, 2).join(' | ')}`);
} finally {
  ws.close();
  chrome.kill('SIGKILL');
  await esperar(300);
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* tmp */ }
}
console.log(falhas ? `\n[${nivel}] ${falhas} falha(s).` : `\n[${nivel}] Tudo certo.`);
process.exitCode = falhas ? 1 : 0;
