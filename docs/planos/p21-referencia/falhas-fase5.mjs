// falhas-fase5.mjs — O Vale dos Dinos quando falta alguma coisa, no toque, e o tempo de quadro (P21, Etapa 5C).
//
// Som desligado, sem voz, voz que não responde, sem WebGL, sem armazenamento, sem internet (precisa de `npm run build`),
// setas na tela em quatro tamanhos e, por último e sozinho, o p95 com o processador 4 vezes mais lento.
//
// Uso (uns 70 s):  npm run build && GPU=1 node docs/planos/p21-referencia/falhas-fase5.mjs
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import * as V from '../../../rael/vale-dos-dinos/vale.js';
import { RAIZ, abrirChrome, abrirVite, criarPlacar } from './piloto-base.mjs';

const placar = criarPlacar();
const vite = await abrirVite(5219);
const JOGO = `${vite.url}/rael/vale-dos-dinos/`;
const inicio = Date.now();

const TIPOS = {
  '.html': 'text/html; charset=UTF-8', '.js': 'application/javascript; charset=UTF-8', '.css': 'text/css; charset=UTF-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/octet-stream', '.json': 'application/json',
};
const dist = createServer((req, res) => {
  let arq = path.join(RAIZ, 'dist', decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(arq) && statSync(arq).isDirectory()) arq = path.join(arq, 'index.html');
  if (!existsSync(arq)) { res.writeHead(404).end('404'); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' }).end(readFileSync(arq));
});
await new Promise(ok => dist.listen(0, '127.0.0.1', ok));

const feitas = n => Object.fromEntries(Array.from({ length: n }, (_, i) => [`m${i + 1}`, { feita: true, vezes: 1 }]));
const salvo = extra => `localStorage.setItem('jogos-elis:vale-dos-dinos', ${JSON.stringify(JSON.stringify({
  versao: 1, dino: 'rex', nascidos: ['rex', 'tri', 'braq', 'ptero'], estrelas: [], missoes: {}, parciais: {}, atual: null, posicao: null, ...extra,
}))});`;
const contarNotas = `window.__notas = 0; { const f = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { window.__notas += 1; return f.call(this); }; }`;

/** Cada caso tem o seu Chrome. */
async function caso(nome, opcoes, fazer) {
  const j = await abrirChrome(opcoes);
  const conferir = (cond, msg) => placar.conferir(cond, `${nome}: ${msg}`);
  try {
    await fazer(j, conferir);
    conferir(j.erros.length === 0, `zero erros no console (${j.erros.join(' | ') || 0})`);
  } catch (erro) {
    conferir(false, `parou: ${erro.stack}`);
  } finally {
    await j.fechar();
  }
}
const pegas = j => j.ev('__cena.estadoEstrelas.pegas.size');
/** As 3 primeiras estrelas e o 1.º ovo até o ninho. */
async function brincar(j, conferir) {
  await j.andarAte({ x: 0, z: 22 }, 2);
  conferir(await pegas(j) >= 3, 'anda e pega estrelas');
  await j.andarAte(V.PONTO_POR_ID['m1-ovo-1'], 2, { chegou: async () => Boolean((await j.missoes()).carregando) });
  await j.andarAte(V.NINHO, 4.4, { chegou: async () => (await j.missoes()).parciais.m1?.[0] === true });
  conferir((await j.missoes()).parciais.m1?.[0] === true, 'leva o ovo até o ninho');
}
const roteiro = j => j.ev('(e => (e.hidden ? "" : e.textContent))(document.querySelector("[data-bloco=roteiro]"))');

const CASOS = [
  () => caso('Som desligado', { antes: `localStorage.setItem('jogos-elis:mudo', '1'); ${contarNotas}` }, async (j, conferir) => {
    await j.abrir(JOGO);
    await brincar(j, conferir);
    await j.tecla('espaco');
    await j.tecla('enter');
    await j.esperar(600);
    conferir(await j.ev('__notas') === 0, 'nenhum som tocou');
    conferir(await j.ev('__falas.length') === 0, 'nem a ajuda fala');
  }),
  () => caso('Sem voz', { antes: 'Object.defineProperty(window, "speechSynthesis", { value: undefined }); Object.defineProperty(window, "SpeechSynthesisUtterance", { value: undefined });' }, async (j, conferir) => {
    await j.abrir(JOGO);
    await brincar(j, conferir);
    conferir(await roteiro(j) === '', 'sem pedir ajuda, nenhuma palavra na tela');
    await j.tecla('enter');
    await j.esperar(400);
    conferir((await roteiro(j)).length > 10, `a ajuda escreve a frase para o adulto (“${await roteiro(j)}”)`);
  }),
  () => caso('Voz que não responde', { antes: 'setTimeout(() => { speechSynthesis.speak = () => {}; }, 0);' }, async (j, conferir) => {
    await j.abrir(JOGO);
    await j.tecla('enter');
    conferir(await j.ate(async () => (await roteiro(j)).length > 10, 25000), 'depois de esperar a voz, a frase aparece');
    const antes = await j.dino();
    await j.tecla('frente', 700);
    conferir(j.dist(antes, await j.dino()) > 2, 'enquanto isso ele continua andando');
  }),
  () => caso('Sem WebGL', { antes: '{ const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : f.call(this, t, ...a); }; }' }, async (j, conferir) => {
    await j.cmd('Page.navigate', { url: JOGO });
    conferir(await j.ate(() => j.ev('document.getElementById("tela-sem-webgl")?.hidden === false'), 8000), 'aparece a tela com o dino e a casinha');
    conferir(await j.ev('document.body.innerText.trim() === "" && document.getElementById("hud").hidden'), 'sem palavras e sem botões do jogo');
    const casa = await j.ev('(r => Math.min(r.width, r.height))(document.querySelector(".sem-webgl__casa").getBoundingClientRect())');
    conferir(casa >= 64, `a casinha tem ${casa} px`);
    await j.ev('document.querySelector(".sem-webgl__casa").click()');
    conferir(await j.ate(() => j.ev('/\\/rael\\/(index.html)?$/.test(location.pathname)'), 6000), 'e volta para os Jogos do Rael');
  }),
  () => caso('Sem armazenamento', { antes: 'Object.defineProperty(window, "localStorage", { get() { throw new DOMException("bloqueado", "SecurityError"); } });' }, async (j, conferir) => {
    await j.abrir(JOGO);
    await brincar(j, conferir);
    conferir(await j.ev('__falas.length') === 0, 'continua em silêncio');
  }),
  () => caso('Sem internet', {}, async (j, conferir) => {
    const url = `http://127.0.0.1:${dist.address().port}/rael/vale-dos-dinos/`;
    await j.abrir(url, { comecar: false });
    conferir(await j.ev('navigator.serviceWorker.ready.then(r => Boolean(r.active))') === true, 'service worker pronto na 1.ª visita');
    dist.close();
    dist.closeAllConnections(); // o site some de verdade
    await j.cmd('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    j.semResposta.length = 0;
    await j.abrir(url);
    await j.segurar('frente', true);
    await j.esperar(3000);
    await j.segurar('frente', false);
    conferir(await j.ev('document.querySelectorAll(".estrelas .tem").length') > 0, 'abre, anda e pega estrelas');
    const quebradas = await j.ev('[...document.images].filter(i => i.complete && i.getAttribute("src") && !i.naturalWidth).map(i => i.src)');
    conferir(quebradas.length === 0, `nenhuma figura quebrada (${quebradas.join(', ') || 0})`);
    conferir(j.semResposta.length === 0, `nenhum pedido sem resposta (${j.semResposta.join(', ') || 0})`);
  }),
  ...[[1024, 768], [844, 390], [768, 1024], [390, 844]].map(([largura, altura]) => () => caso(`Toque ${largura}×${altura}`, {
    largura, altura, toque: true, antes: salvo({ missoes: feitas(3), estrelas: ['e01'], posicao: { x: 0, z: 34, rumo: 0 } }),
  }, async (j, conferir) => {
    const centro = s => j.ev(`(r => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 }))(document.querySelector('${s}').getBoundingClientRect())`);
    const dedos = (type, ...pontos) => j.cmd('Input.dispatchTouchEvent', { type, touchPoints: pontos.map((p, id) => ({ ...p, id })) });
    const encostar = async (s) => { await dedos('touchStart', await centro(s)); await j.esperar(60); await dedos('touchEnd'); };
    await j.abrir(JOGO, { comecar: false });
    await encostar('[data-ref=comecar]');
    await j.ate(() => j.ev('!!window.__cena?.estadoAndar'));
    await j.esperar(400);
    const [frente, direita] = [await centro('[data-seta=frente]'), await centro('[data-seta=direita]')];
    const a = await j.dino();
    await dedos('touchStart', frente);
    await j.esperar(700);
    const b = await j.dino();
    await dedos('touchStart', frente, direita);
    await j.esperar(500);
    const c = await j.dino();
    await dedos('touchEnd');
    await j.esperar(500);
    const d = await j.dino();
    await j.esperar(300);
    conferir(j.dist(a, b) > 2 && Math.abs(b.rumo - a.rumo) < 1, 'um dedo em ↑ anda reto');
    conferir(((c.rumo - b.rumo + 360) % 360) > 8 && j.dist(b, c) > 1, 'dois dedos, ↑ e →, andam virando');
    conferir(j.dist(d, await j.dino()) < 0.05, 'soltou, parou');
    // Missão na tela, 4 dinos e o botão da ação: é quando mais coisa disputa espaço.
    await encostar('[data-dino=tri]');
    await j.ev('(__cena.moverPara(-36, 55, 218), 1)');
    await j.esperar(900);
    const tela = await j.ev(`(() => {
      const v = [...document.querySelectorAll('#hud button, .estrelas, .missao')].map(b => [b.dataset.ref || b.dataset.seta || b.dataset.dino || b.className, b.getBoundingClientRect(), b.tagName]).filter(([, r]) => r.width > 0);
      const juntos = [];
      v.forEach(([n, a], i) => v.slice(i + 1).forEach(([m, b]) => { if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) juntos.push(n + ' e ' + m); }));
      return { quantos: v.length, juntos, menor: Math.min(...v.filter(x => x[2] === 'BUTTON').map(([, r]) => Math.min(r.width, r.height))), fora: v.filter(([, r]) => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).map(x => x[0]) };
    })()`);
    conferir(tela.quantos >= 10 && !tela.juntos.length && !tela.fora.length, `${tela.quantos} coisas na tela, nada em cima de nada nem para fora (${[...tela.juntos, ...tela.fora].join(', ') || 0})`);
    conferir(tela.menor >= 63.5, `menor botão com ${tela.menor.toFixed(0)} px`);
    if (largura === 1024) await j.foto('5c-toque-tablet.jpg');
    if (largura === 390) await j.foto('5c-toque-celular.jpg');
    await j.tecla('esquerda');
    conferir(await j.ev('!document.getElementById("hud").classList.contains("toque")'), 'com teclado, as setas somem');
  })),
];

/**
 * Com o processador 4 vezes mais lento: `conta`, o p95 do que o jogo gasta em cada quadro (o limite é 16,7 ms),
 * `entre`, o p95 do tempo entre dois quadros, que inclui a espera da tela, e `perdidos`, os que passaram de 25 ms.
 */
const quadros = j => j.ev(`new Promise((fim) => {
  const conta = [], entre = []; let ant = 0; const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = f => raf((t) => {
    const a = performance.now(); f(t); conta.push(performance.now() - a);
    if (ant) entre.push(a - ant); ant = a;
    if (entre.length === 300) { window.requestAnimationFrame = raf; const p = l => l.sort((x, y) => x - y)[Math.floor(l.length * 0.95)]; fim({ conta: p(conta), entre: p(entre), perdidos: entre.filter(x => x > 25).length / 3 }); }
  });
})`);

try {
  // De quatro em quatro, para não sobrecarregar o computador.
  const fila = [...CASOS];
  await Promise.all(Array.from({ length: 4 }, async () => { while (fila.length) await fila.shift()(); }));

  await caso('Tempo de quadro', { antes: salvo({ missoes: feitas(11), estrelas: V.ESTRELAS.map(e => e.id), posicao: { x: 2, z: 13, rumo: -14 } }) }, async (j, conferir) => {
    await j.abrir(JOGO);
    await j.cmd('Emulation.setCPUThrottlingRate', { rate: 4 });
    await j.segurar('direita', true); // roda no lugar: passa o vale inteiro pela tela
    const andando = await quadros(j);
    await j.segurar('direita', false);
    await j.cmd('Emulation.setCPUThrottlingRate', { rate: 1 });
    await j.abrir(JOGO);
    await j.andarAte(V.NINHO, 5.5);
    await j.tecla('espaco');
    await j.ate(() => j.ev('!__cena.emViagem() && __cena.festa().noite >= 1'), 15000);
    await j.cmd('Emulation.setCPUThrottlingRate', { rate: 4 });
    await j.tecla('espaco');
    const festa = await quadros(j);
    for (const [onde, q] of [['vale', andando], ['festa', festa]]) {
      conferir(q.conta <= 16.7, `${onde}: contas do quadro com CPU 4x, p95 ${q.conta.toFixed(1)} ms; entre quadros, p95 ${q.entre.toFixed(1)} ms; ${q.perdidos.toFixed(1)}% passaram de 25 ms`);
    }
  });
} finally {
  vite.fechar();
  dist.close();
}
console.log(`${placar.total - placar.falhas} de ${placar.total} em ${((Date.now() - inicio) / 1000).toFixed(0)} s`);
process.exit(placar.falhas ? 1 : 0);
