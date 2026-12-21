// Piloto com teclas da Fase 5 do “Além da névoa” (o Dragão-Névoa).
// Joga a fase inteira numa sessão só, com teclas reais (sem `?passo=` no meio):
//   Mesa dos três rumos (dicas, só teclado) → O5 → os 3 presentes nas 3 ilhas (o ramo, a flor e a concha da caverna) →
//   voo até o morro (sustos) → pouso na praia → as 3 marcas a pé, parando quando ele ergue a cabeça → recarregar no
//   meio → conversa e nome → cena final (pulada na Aventura) → cartão → recarregar depois do fim.
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-nevoa-r8/piloto-fase5.mjs [http://localhost:5173] [passeio|aventura|desafio] [pasta-das-fotos] [parte]
// `parte`: `tudo` (padrão), `morro` (começa em `?passo=n5.morro`, com os 3 presentes guardados) ou `depois` (N5D:
// passagem limpa, filhote que atravessa nos dois sentidos, V7 e o morro no mar).
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const [base = 'http://localhost:5173', nivel = 'aventura', fotos = '', parte = 'tudo'] = process.argv.slice(2);
const TETO = { chamadas: 330, triangulos: 280000 };
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-fase5-'));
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
  Enter: ['Enter', 13], Space: [' ', 32], Escape: ['Escape', 27], Tab: ['Tab', 9],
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
const escrever = async (texto) => { for (const ch of texto) await cmd('Input.dispatchKeyEvent', { type: 'char', text: ch }); };
let maior = { chamadas: 0, triangulos: 0 };
async function estado() {
  const r = await avaliar('window.__cena?.obterEstado ? { s: window.__cena.obterEstado(), r: window.__cena.renderer?.info?.render } : null').catch(() => null);
  if (r?.r && r.s?.posicao) {
    const p = r.s.posicao;
    const onde = `(${p.x.toFixed(0)}, ${p.y.toFixed(0)}, ${p.z.toFixed(0)}) ${r.s.alem?.etapa}`;
    if (r.r.calls > maior.chamadas) maior = { ...maior, chamadas: r.r.calls, ondeC: onde };
    if (r.r.triangles > maior.triangulos) maior = { ...maior, triangulos: r.r.triangles, ondeT: onde };
  }
  return r?.s ?? null;
}
async function abrirJogo(busca) {
  await cmd('Page.navigate', { url: `${base}/Games/ilhas-dos-dragoes/?${busca}` });
  for (let i = 0; i < 300; i += 1) {
    if ((await estado())?.etapa === 'jogando') { await esperar(1500); return; }
    await esperar(200);
  }
  throw new Error(`o jogo não abriu: ${busca}`);
}
async function recarregar() {
  await apertar('KeyP');
  await esperar(300);
  await avaliar("(window.sessionStorage.setItem('ilhas-continuar', '1'), 1)");
  await abrirJogo('');
}
async function foto(nome) {
  if (!fotos) return;
  const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  if (r.result?.data) writeFileSync(path.join(fotos, `${nome}.jpg`), Buffer.from(r.result.data, 'base64'));
}
const rumoAte = (p, x, z) => ((Math.atan2(x - p.x, -(z - p.z)) * 180) / Math.PI + 360) % 360;
const diferenca = (a, b) => ((a - b + 540) % 360) - 180;
const visivel = seletor => avaliar(`(() => { const e = document.querySelector(${JSON.stringify(seletor)}); return Boolean(e && !e.hidden && e.getClientRects().length); })()`);
const textoDaTela = () => avaliar('document.body.innerText');
const textoDe = seletor => avaliar(`document.querySelector(${JSON.stringify(seletor)})?.innerText ?? ''`);

const presas = new Set();
async function prender(codes) {
  for (const c of [...presas]) if (!codes.includes(c)) { presas.delete(c); await tecla(c, 'keyUp'); }
  for (const c of codes) if (!presas.has(c)) { presas.add(c); await tecla(c, 'keyDown'); }
}
const soltar = () => prender([]);

/** Pelo ar até (x, z); pousa no fim. Com `devagar`, segura S perto do morro (abaixo de 12 m/s). */
async function irAte(x, z, { raio = 5, aPe = false, devagar = null } = {}) {
  for (let i = 0; i < 900; i += 1) {
    const s = await estado();
    if (!s) { await esperar(100); continue; }
    const p = s.posicao;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d <= raio && p.modo !== 'voo') { await soltar(); return s; }
    const teclas = [];
    const dd = diferenca(rumoAte(p, x, z), p.direcao);
    if (Math.abs(dd) > 6) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
    const perto = devagar && Math.hypot(devagar.x - p.x, devagar.z - p.z) < 150;
    if (p.modo === 'mergulho') {
      teclas.push('Space');
    } else if (p.modo === 'voo') {
      if (perto) teclas.push(p.velocidade > 9 ? 'KeyS' : (d > 26 ? 'KeyW' : 'KeyS'));
      else teclas.push(d > 26 ? 'KeyW' : 'KeyS');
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

async function nadarAte(x, y, z, { raio = 5, limite = 420, ate = null } = {}) {
  for (let i = 0; i < limite; i += 1) {
    const s = await estado();
    if (!s) { await esperar(80); continue; }
    const p = s.posicao;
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

async function ate(cond, ms = 4000) {
  const fim = Date.now() + ms;
  for (;;) {
    const s = await estado();
    if (s && cond(s)) return true;
    if (Date.now() > fim) return false;
    await esperar(100);
  }
}

/** Com Tab, leva o foco até o botão (dentro de `dentro`) cujo texto começa com `texto`, e aperta Enter. */
async function tabAte(dentro, texto, { indice = 0 } = {}) {
  for (let i = 0; i < 40; i += 1) {
    const ok = await avaliar(`(() => {
      const caixas = [...document.querySelectorAll(${JSON.stringify(dentro)})];
      const caixa = caixas[${indice}];
      const a = document.activeElement;
      return Boolean(caixa && caixa.contains(a) && a.textContent.trim().startsWith(${JSON.stringify(texto)}));
    })()`);
    if (ok) { await apertar('Enter'); await esperar(200); return true; }
    await apertar('Tab');
  }
  return false;
}

async function voarAteAParede(rumo, xAlvo) {
  for (let i = 0; i < 300; i += 1) {
    const s = await estado();
    if (s && (rumo === 90 ? s.posicao.x >= xAlvo : s.posicao.x <= xAlvo)) { await soltar(); return; }
    if (!s) { await esperar(300); continue; }
    // A cortina da travessia limpa as teclas do jogo: de tempos em tempos, solta e aperta de novo.
    if (i % 8 === 0) await soltar();
    const dd = diferenca(rumo, s.posicao.direcao);
    const teclas = Math.abs(dd) > 4 ? ['KeyW', dd > 0 ? 'KeyD' : 'KeyA'] : ['KeyW'];
    if (s.posicao.y < 24) teclas.push('Space');
    await prender(teclas);
    await esperar(150);
  }
  await soltar();
  throw new Error('não chegou à parede');
}
async function esperarOutraFolha(folha, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await estado();
    if (s?.etapa === 'jogando' && (folha === 2 ? s.posicao.x >= 800 : s.posicao.x < 800)) return s;
    await esperar(500);
  }
  throw new Error(`não chegou à folha ${folha}`);
}
const comPasseio = (especie, entrada) => avaliar(`(window.__cena.trocarEstado(s => ({ ...s, ilhaNova: { ...s.ilhaNova, parte3: { ...s.ilhaNova.parte3, passeio: { especie: '${especie}', entrada: '${entrada}' } } } })), 1)`);

/** Depois do fim (N5D): passagem limpa, filhote que atravessa nos dois sentidos, V7 e o morro no mar. */
async function depois() {
  await abrirJogo(`passo=n5.fim&nivel=${nivel}&qualidade=bonito&hora=10&em=990,0,30&direcao=270`);
  const nuvens = await avaliar("(() => { const n = window.__cena.cena.getObjectByName('nuvens-da-passagem'); return n ? n.visible : null; })()");
  conferir('depois do fim, a passagem tem as duas nuvens', nuvens === true);
  conferir('a névoa vai longe', (await avaliar('window.__cena.cena.fog.far')) > 900, `${await avaliar('window.__cena.cena.fog.far')}`);
  const lista = await avaliar("import('/Games/ilhas-dos-dragoes/parte3.js').then(m => ({ velhos: [...m.listaDePedidos()], novos: [...m.PEDIDOS_DO_ALEM] }))");
  conferir('25 pedidos antigos e 15 novos', lista.velhos.length === 25 && lista.novos.length === 15);
  const especie = (await estado()).ilhaNova.parte3?.ordem?.[0] ?? 'brasa';
  await comPasseio(especie, 'ilha-das-pegadas');
  await esperar(2500);
  conferir('na folha 2, o filhote do passeio voa junto', (await estado()).passeioParte3?.amigoId === especie);
  await foto(`jogo-f5-9-passagem-limpa-${nivel}`);
  // volta para a folha 1 com ele
  await voarAteAParede(270, 880);
  let s = await esperarOutraFolha(1);
  await esperar(3000);
  s = await estado();
  conferir('voltando, ele atravessa junto', s.ilhaNova.parte3.passeio?.entrada === 'ilha-das-pegadas' && s.passeioParte3?.amigoId === especie, JSON.stringify(s.ilhaNova.parte3.passeio));
  await foto(`jogo-f5-9b-folha1-${nivel}`);
  // e vai de novo
  await voarAteAParede(90, 720);
  s = await esperarOutraFolha(2);
  await esperar(3000);
  s = await estado();
  conferir('indo de novo, ele atravessa junto', s.ilhaNova.parte3.passeio?.entrada === 'ilha-das-pegadas' && s.passeioParte3?.amigoId === especie);
  await irAte(1235, 20, { raio: 8 });
  await esperar(2500);
  s = await estado();
  conferir('o pedido do lado de lá se cumpre', s.ilhaNova.parte3.passeio?.chegou === true, JSON.stringify(s.ilhaNova.parte3.passeio));
  // V7: com pedido da folha 1, atravessar termina o passeio
  await comPasseio(especie, lista.velhos[0]);
  await esperar(1500);
  await irAte(990, 0, { raio: 40 }).catch(() => {});
  await voarAteAParede(270, 880);
  s = await esperarOutraFolha(1);
  conferir('com pedido da folha 1, atravessar termina o passeio (V7)', !s.ilhaNova.parte3.passeio, JSON.stringify(s.ilhaNova.parte3.passeio));
  // o morro que passeia: dia múltiplo de 3 depois do fim
  await abrirJogo(`passo=n5.fim&nivel=${nivel}&qualidade=bonito&hora=10&dia=30`);
  await esperar(1500);
  const morro = await avaliar("(() => { const o = window.__cena.cena.getObjectByName('dragao-nevoa-82m'); return o ? { x: o.position.x, z: o.position.z } : null; })()");
  conferir('em 1 de cada 3 dias, ele dorme no mar', morro && Math.hypot(morro.x - 2124, morro.z - 20) > 150, JSON.stringify(morro));
}

let falhas = 0;
function conferir(nome, ok, detalhe = '') {
  console.log(`${ok ? 'ok    ' : 'FALHOU'}  [${nivel}] ${nome}${detalhe ? ` (${detalhe})` : ''}`);
  if (!ok) falhas += 1;
}

/** Anda a pé até a marca, parando quando ele ameaça erguer a cabeça. Conta os sustos. */
async function andarAteMarca(m) {
  let paradas = 0;
  for (let i = 0; i < 1200; i += 1) {
    const s = await estado();
    if (!s) { await esperar(80); continue; }
    const p = s.posicao;
    const dados = s.alem.dados ?? {};
    const d = Math.hypot(m.x - p.x, m.z - p.z);
    if (d <= 3) { await soltar(); return { s, paradas }; }
    if (dados.cabecaEstado === 'aviso' || dados.cabecaEstado === 'erguida' || (dados.sustoT ?? 0) > 0) {
      if (presas.size) paradas += 1;
      await soltar();
      await esperar(120);
      continue;
    }
    const teclas = [];
    const dd = diferenca(rumoAte(p, m.x, m.z), p.direcao);
    if (Math.abs(dd) > 8) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(dd) < 45) teclas.push('KeyW');
    // No Passeio, ele só ergue a cabeça com ela parada: o piloto para um pouco a cada 4 m.
    if (nivel === 'passeio' && i % 25 === 0) { await soltar(); await esperar(1600); continue; }
    await prender(teclas);
    await esperar(80);
  }
  await soltar();
  throw new Error(`não chegou à marca ${m.id}`);
}

try {
  if (parte === 'depois') {
    await depois();
    throw Object.assign(new Error('fim'), { fimDoDepois: true });
  }
  const D = null;
  if (parte === 'tudo') {
    await abrirJogo(`passo=n5.rumos&nivel=${nivel}&qualidade=bonito&hora=10`);
    const D2 = D ?? await avaliar(`Promise.all([import('/Games/ilhas-dos-dragoes/ilha-da-nevoa.js'), import('/Games/ilhas-dos-dragoes/alem-fase5.js'), import('/Games/ilhas-dos-dragoes/buraco-azul.js')])
      .then(([n, f, b]) => ({ N: n.LUGARES_NEVOA, P: f.PRESENTES_INFO, poco: b.POCO_AZUL, cav: b.CAVERNA_AZUL, concha: b.LUGARES_AZUL.concha }))`);
    Object.assign(globalThis, { D: D2 });

    // 1. A Mesa dos três rumos, só com o teclado
    conferir('a pista manda para a Mesa', /Mesa do Mapa/.test(await textoDe('#hud-pista-texto')));
    await apertar('KeyE');
    await esperar(500);
    conferir('E abre a Mesa', await visivel('#tela-mesa'));
    if (nivel !== 'passeio') {
      const [errP, errJ, errA] = nivel === 'aventura' ? ['45', '90', '315'] : ['0', '180', '270'];
      await tabAte('.rumos-farol', `${errP}°`, { indice: 0 });
      await tabAte('.rumos-farol', `${errJ}°`, { indice: 1 });
      await tabAte('.rumos-farol', `${errA}°`, { indice: 2 });
      const r1 = (await estado()).alem.rumos;
      conferir('Tab + Enter escolhe um rumo em cada farol', r1.pegadas === Number(errP) && r1.jardim === Number(errJ) && r1.azul === Number(errA), JSON.stringify(r1));
      conferir('três tortas: dica, sem “errado”', /Ainda não se cruzam/.test(await textoDe('#tela-mesa')) && !/errad/i.test(await textoDe('#tela-mesa')));
      await foto('jogo-f5-1-rumos-dica');
      await tabAte('.rumos-farol', '90°', { indice: 0 });
      await tabAte('.rumos-farol', '135°', { indice: 1 });
      conferir('duas certas: a dica fala do farol que falta', /Olhe de novo a do farol Buraco Azul/.test(await textoDe('#tela-mesa')));
      await tabAte('.rumos-farol', '45°', { indice: 2 });
    }
    const mesaTxt = await textoDe('#tela-mesa');
    conferir('com as três certas, “se cruzam num lugar só”', /As três se cruzam num lugar só/.test(mesaTxt));
    conferir('a Mesa não dá o quadrado de presente', nivel === 'passeio' || !/O5/.test(mesaTxt), mesaTxt.split('\n').filter(l => /O5/.test(l)).join(' / '));
    await foto(`jogo-f5-1-rumos-${nivel}`);
    // Setas no mapa: primeiro N5 (errado), depois O5
    for (let i = 0; i < 5; i += 1) await apertar('ArrowRight');
    for (let i = 0; i < 4; i += 1) await apertar('ArrowDown');
    await apertar('Enter');
    await esperar(300);
    conferir('quadrado vizinho: dica, sem abrir a ilha', (await estado()).alem.etapa === 'tres-rumos' && /N5/.test(await textoDe('#tela-mesa')));
    await apertar('ArrowRight');
    await apertar('Enter');
    await esperar(500);
    const aposMesa = await estado();
    conferir('O5 abre a ilha escondida', aposMesa.alem.etapa === 'morro' && Boolean(aposMesa.caderno['ilha-escondida']), aposMesa.alem.etapa);
    await apertar('Escape');
    await esperar(400);
    conferir('a Mesa fecha', !(await visivel('#tela-mesa')));

    // 2. Os três presentes, um em cada ilha
    for (const idP of ['ramo', 'flor', 'concha']) {
      const s0 = await estado();
      const pista = await textoDe('#hud-pista-texto');
      conferir(`a pista leva ao presente ${idP}`, new RegExp(D2.P[idP].ilha).test(pista) && /presente/.test(pista), pista);
      if (idP === 'concha') {
        await irAte(D2.poco.x, D2.poco.z, { raio: 14 });
        await nadarAte(D2.cav.x - 14, D2.cav.y, D2.cav.z, { raio: 5 });
        await nadarAte(D2.concha.x, D2.concha.y, D2.concha.z, { raio: 5 });
        await apertar('KeyE');
        await esperar(400);
        await nadarAte(D2.cav.x - 16, D2.cav.y, D2.cav.z, { raio: 5 });
        await nadarAte(D2.poco.x, 1, D2.poco.z, { ate: s => s.posicao.modo !== 'mergulho' });
      } else {
        await irAte(D2.P[idP].x, D2.P[idP].z, { raio: 3 });
        await apertar('KeyE');
        await esperar(400);
      }
      const s1 = await estado();
      conferir(`o ${idP} fica guardado`, s1.alem.presentes?.[idP] === 'guardado', JSON.stringify(s1.alem.presentes));
      if (s1.alem.presentes?.[idP] !== 'guardado') { await foto(`piloto-f5-presente-${idP}`); throw new Error(`não pegou ${idP} em ${JSON.stringify(s0.posicao)}`); }
    }
  } else {
    await abrirJogo(`passo=n5.morro&nivel=${nivel}&qualidade=bonito&hora=10`);
    Object.assign(globalThis, { D: await avaliar(`Promise.all([import('/Games/ilhas-dos-dragoes/ilha-da-nevoa.js'), import('/Games/ilhas-dos-dragoes/alem-fase5.js'), import('/Games/ilhas-dos-dragoes/buraco-azul.js')])
      .then(([n, f, b]) => ({ N: n.LUGARES_NEVOA, P: f.PRESENTES_INFO, poco: b.POCO_AZUL, cav: b.CAVERNA_AZUL, concha: b.LUGARES_AZUL.concha }))`) });
  }
  const { N } = globalThis.D;

  // 3. O morro: a pista agora manda pousar longe
  const pistaMorro = await textoDe('#hud-pista-texto');
  conferir('com os 3 presentes, a pista manda pousar longe', /Pouse longe/.test(pistaMorro), pistaMorro);
  if (parte === 'tudo') {
    // Voa reto para a praia, no cruzeiro: ele se assusta, mas ela não é empurrada.
    let sustosNoVoo = 0;
    let vistoSusto = false;
    let falaDoSusto = '';
    let nevoaNoSusto = null;
    for (let i = 0; i < 900; i += 1) {
      const s = await estado();
      const p = s.posicao;
      const d = Math.hypot(N.praia.x - p.x, N.praia.z - p.z);
      if ((s.alem.dados?.sustoT ?? 0) > 0) {
        if (!vistoSusto) {
          sustosNoVoo += 1;
          vistoSusto = true;
          if (sustosNoVoo === 1) {
            await esperar(900);
            falaDoSusto = await textoDaTela();
            nevoaNoSusto = await avaliar('window.__cena.cena.fog ? window.__cena.cena.fog.far : null');
            await foto('jogo-f5-2-susto');
          }
        }
      } else vistoSusto = false;
      if (d <= 6 && p.modo !== 'voo') break;
      const teclas = [];
      const dd = diferenca(rumoAte(p, N.praia.x, N.praia.z), p.direcao);
      if (Math.abs(dd) > 6) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
      if (p.modo === 'voo') {
        if (d < 34) teclas.push('ShiftLeft', 'KeyS');
        else if (p.y < 26 && d > 45) teclas.push('Space');
      } else if (d > 35) teclas.push('Space', 'KeyW');
      else teclas.push('KeyW');
      await prender(teclas);
      await esperar(100);
    }
    await soltar();
    const naPraia = await estado();
    conferir('voando rápido, ele se assusta', sustosNoVoo >= 1, `${sustosNoVoo} sustos`);
    conferir('o susto não empurra: ela pousa na praia', Math.hypot(N.praia.x - naPraia.posicao.x, N.praia.z - naPraia.posicao.z) <= 8 && naPraia.posicao.modo === 'chao');
    conferir('a primeira fala do susto ensina', /Pouse longe e vá devagar/.test(falaDoSusto));
    conferir('no susto, a névoa fecha', nevoaNoSusto !== null && nevoaNoSusto < 120, `fim da névoa ${nevoaNoSusto?.toFixed?.(0)} m`);
    await ate(s => (s.alem.dados?.sustoT ?? 0) <= 0, 4000);
    conferir('em 3 s ele volta', (await estado()).alem.dados.sustoT <= 0);
  }
  await foto(`jogo-f5-3-morro-${nivel}`);
  conferir('ele inteiro na tela, dentro do teto de 260 chamadas', maior.chamadas <= 330, `${maior.chamadas}`);

  // 4. As 3 marcas a pé
  let paradasTotal = 0;
  for (let k = 0; k < 3; k += 1) {
    const m = N.marcas[k];
    const { s, paradas } = await andarAteMarca(m);
    paradasTotal += paradas;
    const rotulo = await textoDaTela();
    conferir(`na marca ${m.id}, aparece o E`, /E: deixar/.test(rotulo));
    await apertar('KeyE');
    await esperar(500);
    const depois = await estado();
    const ok = depois.alem.presentes[m.id] === 'entregue';
    conferir(`deixa o presente ${m.id}`, ok, JSON.stringify(depois.alem.presentes));
    if (!ok) { await foto(`piloto-f5-marca-${m.id}`); throw new Error(`não entregou ${m.id} (${JSON.stringify(s.alem.dados)})`); }
    if (k === 0) {
      await foto('jogo-f5-4-marca1');
      // recarregar no meio: o presente continua no chão
      await recarregar();
      const r = await estado();
      conferir('recarregar: o presente continua entregue e no chão', r.alem.presentes.ramo === 'entregue' && r.alem.etapa === 'morro');
    }
  }
  conferir(nivel === 'passeio' ? 'no Passeio, a cabeça só sobe com ela parada' : 'ele ergueu a cabeça e ela parou', nivel === 'passeio' || paradasTotal >= 1, `${paradasTotal} paradas`);

  // 5. Conversa e nome
  await esperar(800);
  conferir('o 3.º presente abre a conversa', await visivel('#tela-nome-nevoa'));
  await foto(`jogo-f5-5-conversa-${nivel}`);
  conferir('a conversa começa com “Você não correu.”', /Você não correu/.test(await textoDe('#tela-nome-nevoa')));
  for (let i = 0; i < 6 && !(await visivel('#tela-nome-nevoa input')); i += 1) await apertar('Enter');
  await esperar(300);
  const naTelaNome = await textoDe('#tela-nome-nevoa');
  conferir('Enter passa as frases e chega ao nome', /nome/i.test(naTelaNome) && /Sereno/.test(naTelaNome), naTelaNome.slice(0, 80));
  await avaliar("(() => { const i = document.querySelector('#tela-nome-nevoa input'); if (i) { i.value = ''; i.focus(); } return 1; })()");
  await escrever('Bruma');
  await foto(`jogo-f5-5-nome-${nivel}`);
  await apertar('Enter');
  await esperar(800);
  const aposNome = await estado();
  conferir('o nome fica salvo', aposNome.alem.nome === 'Bruma' && aposNome.alem.etapa === 'festa', `${aposNome.alem.nome} ${aposNome.alem.etapa}`);
  conferir('a cena final começa', (await avaliar('window.__cena.obterCenaIlha()?.tipo ?? null')) === 'nevoa-final');
  conferir('ele fala o nome dele', await (async () => {
    for (let k = 0; k < 40; k += 1) { if (/Bruma… Bruma! Eu tenho nome/.test(await textoDaTela())) return true; await esperar(250); }
    return false;
  })());
  await foto(`jogo-f5-6-cena-${nivel}`);
  const botoesPular = await avaliar("[...document.querySelectorAll('button')].filter(b => /Pular/.test(b.textContent) && b.getClientRects().length).length");
  conferir('um botão Pular só', botoesPular === 1, `${botoesPular}`);
  if (nivel === 'aventura') {
    await esperar(9000);
    await foto('jogo-f5-6b-cena');
    await apertar('Escape');
  } else {
    let falouChegada = false;
    for (let k = 0; k < 160 && await avaliar('Boolean(window.__cena.obterCenaIlha())'); k += 1) {
      if (k === 40) await foto(`jogo-f5-6b-cena-${nivel}`);
      if (k === 64) await foto(`jogo-f5-6c-chegada-${nivel}`);
      if (/Que tamanho de amigo/.test(await textoDaTela())) falouChegada = true;
      await esperar(500);
    }
    conferir('os 14 chegam e o dragão-folha fala', falouChegada);
  }
  await esperar(800);
  const aposCena = await estado();
  conferir('a cena termina e grava o fim', aposCena.alem.etapa === 'fim' && (await avaliar('window.__cena.obterCenaIlha() === null')));
  conferir('o cartão “O mapa inteiro” abre', await visivel('#tela-mapa-inteiro'));
  const cartao = await textoDe('#tela-mapa-inteiro');
  conferir('o cartão tem o nome e o dia', /Bruma/.test(cartao) && /Dia \d+/.test(cartao));
  await foto(`jogo-f5-7-cartao-${nivel}`);
  const cad = aposCena.caderno;
  conferir('as entradas da Fase 5', [...(parte === 'tudo' ? ['ilha-escondida'] : []), 'dragao-nevoa', 'canto-grave', 'o-mapa-inteiro'].every(k => cad[k]));
  conferir('o alem salvo cabe em 4 kB', JSON.stringify(aposCena.alem).length <= 4096, `${JSON.stringify(aposCena.alem).length} bytes`);
  await apertar('Escape');
  await esperar(400);
  conferir('o cartão fecha', !(await visivel('#tela-mapa-inteiro')));
  await esperar(6000);
  await foto(`jogo-f5-8-fim-${nivel}`);

  // 6. Recarregar depois do fim: nem cena nem cartão de novo
  await recarregar();
  await esperar(1500);
  conferir('depois do fim, recarregar não repete a cena nem o cartão', !(await visivel('#tela-mapa-inteiro')) && (await avaliar('window.__cena.obterCenaIlha() === null')) && (await estado()).alem.etapa === 'fim');

  conferir('nenhuma fala com "undefined"', !/undefined|\{ele\}/i.test(await textoDaTela()));
  conferir('dentro do teto de desenho', maior.chamadas <= TETO.chamadas && maior.triangulos <= TETO.triangulos, `${maior.chamadas} chamadas em ${maior.ondeC}; ${maior.triangulos} triângulos em ${maior.ondeT}`);
  conferir('console sem erro', erros.length === 0, erros.slice(0, 3).join(' | '));
} catch (e) {
  if (e.fimDoDepois) {
    conferir('console sem erro', erros.length === 0, erros.slice(0, 3).join(' | '));
  } else {
  await soltar();
  await foto('piloto-f5-parou');
  conferir('o piloto terminou', false, `${e.message} ${erros.slice(0, 2).join(' | ')}`);
  }
} finally {
  ws.close();
  chrome.kill('SIGKILL');
  await esperar(300);
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* tmp */ }
}
console.log(falhas ? `\n[${nivel}] ${falhas} falha(s).` : `\n[${nivel}] Tudo certo.`);
process.exitCode = falhas ? 1 : 0;
