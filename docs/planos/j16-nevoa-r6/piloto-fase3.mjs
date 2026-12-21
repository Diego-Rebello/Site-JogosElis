// Piloto com teclas da Fase 3 do “Além da névoa” (Jardim Gigante).
// Joga a ilha inteira numa sessão só, com teclas reais:
//   Mesa do Mapa (M3, 800 m no Desafio) → conversa com dragão-nuvem (ele voa ao posto) → colmeia (dança, relógio parado)
//   → flor falsa (dica + Sol na bússola no Desafio) → 3 flores boas → pólen + botões (+ Rajada em dupla e frações no Desafio)
//   → dormir até a noite → flor da noite (4 s com Luz da lua) → dormir até de manhã (frutos) → moita do fujão folha
//   → 2.º farol (névoa abre) → presente `flor` → voar alto sobre o rabo de 40 m → fim.
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-nevoa-r6/piloto-fase3.mjs [http://localhost:5173] [passeio|aventura|desafio] [pasta-das-fotos]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const [base = 'http://localhost:5173', nivel = 'aventura', fotos = ''] = process.argv.slice(2);
const TETO_ABERTO = { chamadas: 330, triangulos: 280000 };
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-fase3-'));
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
  ArrowRight: ['ArrowRight', 39], ArrowLeft: ['ArrowLeft', 37], ArrowDown: ['ArrowDown', 40], ArrowUp: ['ArrowUp', 38],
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
    const onde = `(${p.x.toFixed(0)}, ${p.y.toFixed(0)}, ${p.z.toFixed(0)}) rumo ${p.direcao.toFixed(0)}, ${r.s.alem?.ilhas?.jardim?.etapa}`;
    if (r.r.calls > maior.chamadas) maior = { ...maior, chamadas: r.r.calls, ondeC: onde };
    if (r.r.triangles > maior.triangulos) maior = { ...maior, triangulos: r.r.triangles, ondeT: onde };
  }
  return r?.s ?? null;
}
const jardim = async () => (await estado())?.alem?.ilhas?.jardim ?? {};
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
const fracaoAberta = () => avaliar("Boolean(document.getElementById('tela-fracao') && !document.getElementById('tela-fracao').hidden)");
const rumoAte = (p, x, z) => ((Math.atan2(x - p.x, -(z - p.z)) * 180) / Math.PI + 360) % 360;
const diferenca = (a, b) => ((a - b + 540) % 360) - 180;

async function irAte(x, z, { raio = 5, aPe = false, limite = 280, alto = false } = {}) {
  for (let i = 0; i < limite; i += 1) {
    const s = await estado();
    if (!s) { await esperar(200); continue; }
    // a pergunta da fração abre assim que ela encosta no botão, antes de chegar no meio dele
    if (nivel === 'desafio' && i % 3 === 0 && await fracaoAberta()) return s;
    const p = s.posicao;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d <= raio && (alto ? p.modo === 'voo' && p.y >= 32 : p.modo !== 'voo')) return s;
    if (alto && p.modo === 'chao') { await segurar(['Space', 'KeyW'], 900); continue; }
    if (!aPe && !alto && p.modo === 'chao' && d > 35) { await segurar(['Space', 'KeyW'], 900); continue; }
    const dd = diferenca(rumoAte(p, x, z), p.direcao);
    const teclas = [];
    if (Math.abs(dd) > 7) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
    if (p.modo === 'voo') {
      teclas.push(d > 24 ? 'KeyW' : 'KeyS');
      if (alto && p.y < 36) teclas.push('Space');
      else if (!alto && d < 32) teclas.push('ShiftLeft');
      else if (!alto && d > 45 && p.y < 32) teclas.push('Space');
    } else if (Math.abs(dd) < 38) {
      teclas.push('KeyW');
    }
    await segurar(teclas, p.modo === 'chao' ? Math.min(300, Math.max(120, d * 55)) : 220);
  }
  const s = await estado();
  throw new Error(`não chegou em (${x}, ${z}); parou em (${s?.posicao.x.toFixed(0)}, ${s?.posicao.z.toFixed(0)}), y=${s?.posicao.y.toFixed(1)}, ${s?.posicao.modo}`);
}

async function responderFracaoSeAberta() {
  for (let k = 0; k < 2; k += 1) {
    if (!await fracaoAberta()) return;
    const perg = await avaliar("document.getElementById('tela-fracao')?.innerText || ''");
    const certa = perg.includes('6 de 12') ? '1/2' : '1/4';
    // Testa 1 erro de propósito para conferir dica sem "errado"
    const errada = certa === '1/4' ? '1/2' : '1/4';
    for (const resp of [errada, certa]) {
      const idx = await avaliar(`[...document.querySelectorAll('.fracao-opcao')].findIndex(b => b.textContent === '${resp}')`);
      const foco = await avaliar(`[...document.querySelectorAll('.fracao-opcao')].indexOf(document.activeElement)`);
      const passos = (idx - foco + 3) % 3;
      for (let i = 0; i < passos; i += 1) await apertar('ArrowRight');
      await apertar('Enter');
      await esperar(220);
      if (resp === errada) {
        const dica = await avaliar("document.querySelector('.fracao-dica')?.innerText || ''");
        conferir('fração dá dica sem "errado"', dica.length > 0 && !/errad/i.test(dica), dica);
      }
    }
  }
}

async function dormirNaFogueira(fogueira) {
  await irAte(fogueira.x - 3, fogueira.z + 2, { raio: 5 });
  await apertar('KeyE');
  await esperar(400);
  await avaliar("document.getElementById('btn-dormir-confirmar')?.click() || 1");
  await esperar(2400);
}

let falhas = 0;
function conferir(nome, ok, detalhe = '') {
  console.log(`${ok ? 'ok    ' : 'FALHOU'}  [${nivel}] ${nome}${detalhe ? ` (${detalhe})` : ''}`);
  if (!ok) falhas += 1;
}

try {
  await abrirJogo(`passo=n3.mapa&nivel=${nivel}&qualidade=bonito&hora=10`);

  const D = await avaliar(`Promise.all([import('/Games/ilhas-dos-dragoes/jardim-gigante.js'), import('/Games/ilhas-dos-dragoes/travessia.js'), import('/Games/ilhas-dos-dragoes/alem-fase3.js')])
    .then(([j, t, f]) => ({
      L: j.LUGARES_JARDIM,
      danca: j.FLORES_DANCA,
      doadoras: j.FLORES_DOADORAS,
      botoes: j.BOTOES_JARDIM,
      amigoNuvem: t.PECAS_DO_ACAMPAMENTO.amigoNuvem,
      fogueira: t.PECAS_DO_ACAMPAMENTO.fogueira,
    }))`);

  // 1. Mesa do Mapa: colocar Jardim Gigante em M3 (col 4 = M, lin 2 = 3 a partir de I1)
  await apertar('KeyE');
  await esperar(350);
  for (let i = 0; i < 4; i += 1) await apertar('ArrowRight');
  for (let i = 0; i < 2; i += 1) await apertar('ArrowDown');
  await apertar('Enter');
  await esperar(300);
  if (nivel === 'desafio') {
    const idx = await avaliar("[...document.querySelectorAll('.mesa__resposta')].findIndex(b => b.textContent.includes('800'))");
    const foco = await avaliar("[...document.querySelectorAll('.mesa__resposta')].indexOf(document.activeElement)");
    for (let i = 0; i < (idx - foco + 3) % 3; i += 1) await apertar('ArrowRight');
    await apertar('Enter');
    await esperar(300);
  }
  // Desde a Fase 4, a Mesa pede também o Buraco Azul: aqui ela guarda o mapa só com o Jardim.
  await apertar('Escape');
  await esperar(300);
  const posMesa = await estado();
  conferir('Mesa põe Jardim Gigante em M3', posMesa.alem.mesa.includes('jardim') && posMesa.alem.ilhas.jardim?.etapa === 'amigo');

  // 2. Conversa com dragão-nuvem no acampamento (ele voa ao posto)
  await irAte(D.amigoNuvem.x - 1, D.amigoNuvem.z + 3, { raio: 2.5, aPe: true });
  await apertar('KeyE');
  await esperar(1800);
  conferir('conversa com dragão-nuvem leva à dança', (await jardim()).etapa === 'danca');
  if ((await jardim()).etapa !== 'danca') throw new Error('não iniciou a dança após falar com o dragão-nuvem');
  const nuvemNoAr = await objeto('alem-dragao-nuvem');
  conferir('dragão-nuvem voa ao posto sem sumir', nuvemNoAr && nuvemNoAr.y > 7, nuvemNoAr ? `y=${nuvemNoAr.y.toFixed(1)}` : 'sumiu');
  await foto('jogo-f3-0-amigo');

  // 3. Colmeia: tela da dança (relógio parado — W10), flor falsa e 3 flores boas
  await irAte(D.L.colmeia.x - 4, D.L.colmeia.z + 3, { raio: 3 });
  await apertar('KeyE');
  await esperar(350);
  const dancaAberta = await avaliar("!document.getElementById('tela-danca')?.hidden");
  const horaAntes = (await estado()).relogio.hora;
  await esperar(1000);
  const horaDepois = (await estado()).relogio.hora;
  conferir('E na colmeia abre a dança e para o relógio', dancaAberta === true && Math.abs(horaDepois - horaAntes) < 0.001);
  await foto('jogo-f3-1-danca');
  await apertar('Enter');
  await esperar(250);

  // Flor falsa primeiro
  const falsa = D.danca.find(f => !f.boa);
  await irAte(falsa.x, falsa.z, { raio: 4.5 });
  await apertar('KeyE');
  await esperar(350);
  if (nivel === 'desafio') {
    const temSol = await avaliar("Boolean(document.querySelector('.bussola__sol')) && !document.querySelector('.bussola__sol').hidden");
    conferir('1.º engano no Desafio liga o Sol na bússola', temSol === true);
  }
  for (const boa of D.danca.filter(f => f.boa).sort((a, b) => a.ordem - b.ordem)) {
    await irAte(boa.x, boa.z, { raio: 4.5 });
    await apertar('KeyE');
    await esperar(300);
  }
  const aposDanca = await estado();
  conferir('3 flores boas levam ao pólen', aposDanca.alem.ilhas.jardim.etapa === 'polen' && Boolean(aposDanca.caderno['danca-das-abelhas']));

  // 4. Pólen, botões, Rajada em dupla e frações
  const hudPolen = await avaliar("!document.getElementById('hud-jardim')?.hidden");
  conferir('HUD de pólen e fração visível', hudPolen === true);
  await foto('jogo-f3-2-polen');
  const petalas = await avaliar("(() => { let ok = true; window.__cena.cena.getObjectByName('jardim-flores-gigantes').traverse((m) => { if (m.isMesh && !(m.geometry.attributes.position?.count > 0)) ok = false; }); return ok; })()");
  conferir('as flores abertas têm pétalas', petalas === true);

  const req = nivel === 'passeio'
    ? D.botoes.filter(b => !b.espinhos && (b.cor === 'amarelo' || b.cor === 'rosa')).slice(0, 4)
    : (nivel === 'aventura' ? D.botoes.filter(b => !b.espinhos) : D.botoes);
  for (let rodada = 0; rodada < 3; rodada += 1) {
    const stP = await jardim();
    if (stP.etapa !== 'polen') break;
    const feitosP = new Set(stP.feitos ?? []);
    const pendentes = req.filter(b => !feitosP.has(b.id));
    if (pendentes.length === 0) break;
    for (const b of pendentes) {
      if ((await jardim()).etapa !== 'polen') break;
      const doadora = D.doadoras.find(f => f.cor === b.cor);
      if ((await jardim()).dados?.polen !== b.cor) {
        await irAte(doadora.x, doadora.z, { raio: 4.5 });
        for (let k = 0; k < 15 && (await jardim()).dados?.polen !== b.cor; k += 1) await esperar(150);
      }
      if (b.espinhos) {
        await irAte(D.L.posto.x, D.L.posto.z, { raio: 5 });
        await segurar(['KeyR'], 700);
      } else {
        await irAte(b.x, b.z, { raio: 4.5 });
      }
      await esperar(250);
      await responderFracaoSeAberta();
    }
  }
  await responderFracaoSeAberta();
  const stPolenFim = await jardim();
  const faltamB = req.filter(b => !(stPolenFim.feitos ?? []).includes(b.id)).map(b => b.id);
  conferir('botões do nível abertos levam à noite', stPolenFim.etapa === 'noite', `${stPolenFim.etapa}${faltamB.length ? ` faltam: ${faltamB.join(',')}` : ''}`);
  if (stPolenFim.etapa !== 'noite') throw new Error(`não concluiu pólen: faltam ${faltamB.join(',')}`);

  // 5. Dormir até a noite → flor da noite (4 s com Luz da lua) → dormir até de manhã (frutos)
  await dormirNaFogueira(D.fogueira);
  await irAte(D.L.florDaNoite.x - 4, D.L.florDaNoite.z + 4, { raio: 8 });
  await esperar(4600);
  const aposNoite = await estado();
  conferir('flor da noite concluída com mariposas', aposNoite.alem.ilhas.jardim.etapa === 'frutos' && Boolean(aposNoite.caderno['flor-da-noite']) && Boolean(aposNoite.caderno.mariposa));
  await foto('jogo-f3-3-flor-noite');

  await dormirNaFogueira(D.fogueira);
  const aposFrutos = await estado();
  conferir('dormir abre o jardim e mostra frutos', aposFrutos.alem.ilhas.jardim.etapa === 'fujao' && aposFrutos.alem.ilhas.jardim.dados.jardimAberto === true);

  // 6. Fujão folha, 2.º farol, presente `flor` e rabo de 40 m visto de cima
  await irAte(D.L.moita.x - 2, D.L.moita.z + 2, { raio: 3.5 });
  await foto('jogo-f3-3b-jardim-aberto');
  conferir('chegar no jardim aberto descobre o fruto', Boolean((await estado()).caderno['fruto-gigante']));
  await apertar('KeyE');
  await esperar(1000);
  conferir('moita solta o filhote folha', (await jardim()).etapa === 'farol' && (await objeto('alem-fujao-folha'))?.visivel === true);

  await irAte(D.L.farol.x - 6, D.L.farol.z + 4, { raio: 3.5 });
  await apertar('KeyE');
  await esperar(4500);
  const aposFarol = await estado();
  conferir('2.º farol acende e abre a névoa', aposFarol.alem.farois.includes('jardim') && Boolean(aposFarol.caderno['farol-do-jardim']) && await avaliar('window.__cena.cena.fog.far > 590'));
  await foto('jogo-f3-4-farol-aceso');

  await irAte(D.L.florPresente.x, D.L.florPresente.z, { raio: 3.5 });
  await apertar('KeyE');
  await esperar(300);
  conferir('flor caída fica guardada', (await estado()).alem.presentes?.flor === 'guardado');

  await irAte(D.L.rabo.x, D.L.rabo.z, { raio: 25, alto: true });
  await esperar(500);
  const fim = await estado();
  conferir('rabo de 40 m visto de cima termina a ilha', fim.alem.ilhas.jardim.etapa === 'fim' && fim.alem.ilhas.jardim.feitos.includes('rabo'));
  await foto('jogo-f3-5-fim');

  const corpo = await avaliar('document.body.innerText');
  conferir('nenhuma fala com "undefined:"', !/undefined:/i.test(corpo));
  conferir('dentro do teto de desenho', maior.chamadas <= TETO_ABERTO.chamadas && maior.triangulos <= TETO_ABERTO.triangulos, `${maior.chamadas} chamadas em ${maior.ondeC}; ${maior.triangulos} triângulos em ${maior.ondeT}`);
  conferir('console sem erro', erros.length === 0, erros.slice(0, 3).join(' | '));
} catch (e) {
  await foto('piloto-f3-parou');
  conferir('o piloto terminou', false, `${e.message} ${erros.slice(0, 2).join(' | ')}`);
} finally {
  ws.close();
  chrome.kill('SIGKILL');
  await esperar(300);
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* tmp */ }
}
console.log(falhas ? `\n[${nivel}] ${falhas} falha(s).` : `\n[${nivel}] Tudo certo.`);
process.exitCode = falhas ? 1 : 0;
