// Piloto com teclas da Fase C da Parte 4 (“As sete luzes”).
// Joga numa sessão só, com teclas e mouse de verdade, sem abrir passo pronto nem usar atalhos de cena:
//   Fase B pronta → Cristal (convite + tabuleiro com foco preservado + recarrega + pedido + luz + crescer + periscópio)
//   → Lua (de dia dorme até a noite + convite + luneta + recarrega em 'sul' e bússola volta + palitos com bússola oculta/restaurada + foto + pergunta + pedido + luz + crescer)
//   → Noite das sete luzes (voo real pela corrente de ar até ceu-4 + cena final + desenhar/nomear constelação + cartão final + recarrega + tecla V + refazer na luneta).
//
// Uso, com o Vite rodando (npm run dev):
//   node docs/planos/j16-parte4-r11/piloto-fase-c.mjs [http://localhost:5173] [passeio|aventura|desafio] [pasta-das-fotos]
import * as pedacoCasas from '../../../Games/ilhas-dos-dragoes/casas.js';
import { definirCasas } from '../../../Games/ilhas-dos-dragoes/casas-ponte.js';
import { definirExpansao } from '../../../Games/ilhas-dos-dragoes/expansao-ponte.js';
import * as pedacoExpansao from '../../../Games/ilhas-dos-dragoes/expansao.js';
import { CORRENTE_DE_AR } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarCasas, criarFixtureParte4 } from '../../../tests/apoio/ilhas-parte4.js';
import { abrirNoChrome } from '../j16-parte4-r9/no-chrome.mjs';

const [base = 'http://localhost:5173', nivel = 'desafio', fotos = ''] = process.argv.slice(2);
definirCasas(pedacoCasas);
definirExpansao(pedacoExpansao);
const { HISTORIA_DAS_CASAS: H, TABULEIROS_CRISTAL, pontoDaCasa } = pedacoCasas;

let falhas = 0;
const conferir = (nome, ok, extra = '') => {
  if (!ok) falhas += 1;
  console.log(`${ok ? 'ok   ' : 'FALHA'} [${nivel}] ${nome}${extra ? ` — ${extra}` : ''}`);
};

const j = await abrirNoChrome({ base, fotos });
const {
  apertar, ate, avaliar, clicar, esperar, estado, foto, irAte, prender, soltar, textoDe, visivel,
} = j;
const acaoNaTela = () => textoDe('.hud-acao-e');
const BOTAO_DO_BALAO = '.conversa-amigo .aviso-botao';
const comMouse = nivel === 'passeio';

async function falarCom(id) {
  const nome = pedacoCasas.nomeDoDono(await estado(), id);
  const serve = t => t.includes(`falar com ${nome}`) || t.includes('acender a luz');
  let achou = false;
  for (let i = 0; i < 6; i += 1) {
    const f = pedacoExpansao.lugarDoFilhote(await estado(), id);
    const ang = (f.giro ?? 0) + [0, 0.9, -0.9, 1.8, -1.8, 3.1][i];
    await irAte(f.x + Math.sin(ang) * 2.2, f.z + Math.cos(ang) * 2.2, { raio: 1.8 + (i % 2) * 0.4, teto: 45, limite: 90000 });
    await esperar(300);
    if (serve(await acaoNaTela())) { achou = true; break; }
  }
  conferir(`o E fala com ${nome}`, achou, await acaoNaTela());
  if (!achou) throw new Error(`não abriu conversa com ${nome}`);
  await apertar('KeyE');
  await esperar(250);
}

async function irAoPontoDaCasa(id, lx, lz, trecho, raio = 3.2) {
  const p = pontoDaCasa(id, lx, lz);
  await irAte(p.x, p.z, { raio, teto: 45, limite: 120000 });
  const ok = await ate(async () => (await acaoNaTela()).includes(trecho), 5000);
  conferir(`perto de ${trecho}`, ok, await acaoNaTela());
  if (!ok) throw new Error(`faltou ação: ${trecho}`);
  await apertar('KeyE');
  await esperar(300);
}

async function esperarCrescer(id) {
  await ate(async () => Boolean((await estado())?.casaCena), 6000);
  await esperar(200);
  if (await visivel('.hud-festival-pular')) await apertar('Escape');
  const ok = await ate(async () => pedacoCasas.jaCresceu(await estado(), id), 18000);
  conferir(`${id} cresceu`, ok);
  if (await ate(() => visivel(BOTAO_DO_BALAO), 3000)) {
    await clicar(BOTAO_DO_BALAO);
    await esperar(250);
  }
}

/** Voa até perto de `(x, z)` sem exigir pouso (para entrar na corrente de ar). */
async function voarPerto(x, z, { raio = 14, teto = 45, limite = 120000 } = {}) {
  const rumoAte = (p) => ((Math.atan2(x - p.x, -(z - p.z)) * 180) / Math.PI + 360) % 360;
  const dif = (a, b) => ((a - b + 540) % 360) - 180;
  const fim = Date.now() + limite;
  while (Date.now() < fim) {
    const s = await estado();
    if (!s) { await esperar(80); continue; }
    const p = s.posicao;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d <= raio || (teto === 45 && p.y >= 166) || s.casaCena || await visivel('.constelacao-modal')) {
      await soltar();
      return s;
    }
    const dd = dif(rumoAte(p), p.direcao);
    const teclas = [];
    if (Math.abs(dd) > 7) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
    if (p.modo !== 'voo') teclas.push('Space', 'KeyW');
    else {
      teclas.push('KeyW');
      if (p.y < teto) teclas.push('Space');
    }
    await prender(teclas);
    await esperar(80);
  }
  await soltar();
  throw new Error(`não passou perto de (${x}, ${z})`);
}

/** Sobe pela corrente de ar até o topo de ceu-4 (-45, 165, -165). */
async function voarParaCeu4() {
  const s0 = await estado();
  if (s0.posicao.y < 166) {
    await voarPerto(CORRENTE_DE_AR.x, CORRENTE_DE_AR.z, { raio: 14, teto: 45, limite: 120000 });
    const fimSubida = Date.now() + 28000;
    while (Date.now() < fimSubida) {
      const s = await estado();
      if (s.posicao.y >= 168 || s.casaCena || await visivel('.constelacao-modal')) break;
      await prender(['Space']);
      await esperar(120);
    }
    await soltar();
  }
  await voarPerto(-45, -165, { raio: 24, teto: 174, limite: 120000 });
}

try {
  // Começa com a Fase B concluída (5 casas prontas)
  const CINCO = ['brasa', 'gelo', 'folha', 'agua', 'nuvem'];
  const inicio = criarFixtureParte4({
    nivel,
    relogio: { dia: 72, hora: 10 },
    posicao: { x: 0, y: 12, z: 248, modo: 'chao', direcao: 0 },
    casas: criarCasas('casas', {
      daVez: 'cristal',
      luzes: CINCO,
      casa: Object.fromEntries(CINCO.map(id => [id, { etapa: 'pronta', feitos: [], dados: {} }])),
    }),
  });
  await j.comecarDe(inicio);
  await esperar(600);

  // ---------------- Cristal ----------------
  await falarCom('cristal');
  await clicar(BOTAO_DO_BALAO);
  await ate(async () => pedacoCasas.quemVai(await estado()) === 'cristal', 4000);
  const cAlvo = pontoDaCasa('cristal', 0, 9);
  await irAte(cAlvo.x, cAlvo.z, { raio: 12, teto: 65, limite: 140000 });
  const chegouCristal = await ate(async () => pedacoCasas.passoDaCasa(await estado(), 'cristal') === 'problema', 12000);
  conferir('chegou na casa do cristal', chegouCristal);
  await falarCom('cristal');
  await clicar(BOTAO_DO_BALAO);
  await ate(() => visivel('.cristal-rumos'), 4000);

  // Verifica preservação de foco ao trocar o rumo
  await clicar('[data-foco="r-N"]');
  const focoDepois = await avaliar('document.activeElement?.dataset?.foco ?? ""');
  conferir('foco preservado ao trocar rumo', focoDepois === 'r-N', focoDepois);

  // Recarrega no meio do tabuleiro
  await j.recarregar();
  await esperar(500);
  await irAoPontoDaCasa('cristal', H.cristal.brinquedo.x, H.cristal.brinquedo.z, 'alinhar os cristais', 4.5);
  await ate(() => visivel('.cristal-rumos'), 4000);

  // Resolve usando a solução do nível
  const sol = TABULEIROS_CRISTAL[nivel].solucao;
  for (let i = 0; i < sol.length; i += 1) {
    await clicar(`[data-foco="c-${i}"]`);
    await esperar(120);
    await clicar(`[data-foco="r-${sol[i]}"]`);
    await esperar(120);
  }
  if (fotos) await foto(`c-${nivel}-cristal-ok`);
  await ate(() => visivel('.casa-painel .botao-primario'), 4000);
  await clicar('.casa-painel .botao-primario');
  await esperar(400);
  await irAoPontoDaCasa('cristal', H.cristal.pedido.pe[0], H.cristal.pedido.pe[1], 'segurar a luz', 4.5);
  await ate(async () => pedacoCasas.passoDaCasa(await estado(), 'cristal') === 'luz', 15000);
  await irAoPontoDaCasa('cristal', pedacoCasas.PECAS.cristal.lanterna.x, pedacoCasas.PECAS.cristal.lanterna.z, 'acender a luz', 4.2);
  await clicar(BOTAO_DO_BALAO);
  await esperarCrescer('cristal');
  if (fotos) await foto(`c-${nivel}-cristal-cresceu`);

  // Periscópio depois de crescer
  await irAoPontoDaCasa('cristal', pedacoCasas.PECAS.cristal.periscopio.x, pedacoCasas.PECAS.cristal.periscopio.z, 'periscópio', 4.2);
  const abriuPeriscopio = await ate(() => visivel('.periscopio-acoes'), 4000);
  conferir('periscópio abriu', abriuPeriscopio);
  await clicar('.periscopio-acoes button:first-child');
  await esperar(120);
  await clicar('.periscopio-acoes button:last-child');
  await esperar(120);
  await apertar('Escape');
  await esperar(250);

  // ---------------- Lua ----------------
  // De dia, deve oferecer dormir até a noite
  await falarCom('lua');
  const txtDormir = await textoDe(BOTAO_DO_BALAO);
  conferir('lua de dia oferece dormir', /Dormir até a noite/i.test(txtDormir), txtDormir);
  await clicar(BOTAO_DO_BALAO);
  const virouNoite = await ate(async () => { const h = (await estado())?.relogio?.hora ?? 12; return h >= 19 || h < 5; }, 8000);
  conferir('dormiu até a noite', virouNoite);
  await esperar(1100);

  await falarCom('lua');
  await clicar(BOTAO_DO_BALAO);
  const lAlvo = pontoDaCasa('lua', 0, 9);
  await irAte(lAlvo.x, lAlvo.z, { raio: 12, teto: 40, limite: 140000 });
  const chegouLua = await ate(async () => pedacoCasas.passoDaCasa(await estado(), 'lua') === 'problema', 12000);
  conferir('chegou na casa da lua', chegouLua);
  await falarCom('lua');
  await clicar(BOTAO_DO_BALAO);
  await ate(() => visivel('.casa-painel .botao-primario'), 4000);
  // Monta o cristal polido
  await clicar('.casa-painel .botao-primario');
  await esperar(400);
  const bussolaSumiu = await avaliar('Boolean(document.getElementById("hud-bussola")?.hidden)');
  conferir('bússola some ao procurar o sul', bussolaSumiu);

  // Recarrega no meio do passo 'sul' e garante que a bússola volta visível!
  await j.recarregar();
  await esperar(600);
  const bussolaVoltouReload = await avaliar('!document.getElementById("hud-bussola")?.hidden');
  conferir('bússola volta visível ao recarregar', bussolaVoltouReload);

  // Reabre a luneta
  await irAoPontoDaCasa('lua', H.lua.brinquedo.x, H.lua.brinquedo.z, 'olhar na luneta', 4.5);
  await esperar(400);
  const bussolaSumiuDeNovo = await avaliar('Boolean(document.getElementById("hud-bussola")?.hidden)');
  conferir('bússola some de novo em sul', bussolaSumiuDeNovo);

  if (nivel !== 'passeio') {
    for (let k = 0; k < 5; k += 1) {
      await clicar('.casa-painel .aviso-botao');
      await esperar(100);
    }
  }
  if (nivel === 'desafio') {
    for (let k = 0; k < 3; k += 1) {
      await clicar('.lua-mira-acoes button:last-child');
      await esperar(100);
    }
  }
  await clicar('.casa-painel .botao-primario');
  await esperar(400);
  const bussolaVoltou = await avaliar('!document.getElementById("hud-bussola")?.hidden');
  conferir('bússola volta ao comparar', bussolaVoltou);
  await clicar('.casa-painel .botao-primario');

  // Foto das estrelas (12 s)
  const abriuPergunta = await ate(async () => {
    const b = (await estado())?.casas?.casa?.lua?.dados;
    return b?.f === 'pergunta';
  }, 16000);
  conferir('foto das estrelas concluiu', abriuPergunta);
  if (nivel === 'desafio') {
    await avaliar('(() => { const i = document.getElementById("casa-resposta"); i.value = "6"; i.dispatchEvent(new Event("input")); })()');
    await clicar('.casa-conta button[type="submit"]');
    await esperar(250);
    await clicar('.mesa__resposta:nth-child(2)');
  } else if (nivel === 'aventura') {
    await clicar('.mesa__resposta:nth-child(1)');
  } else {
    await clicar('.casa-painel .botao-primario');
  }
  await esperar(250);
  await clicar('.casa-painel .botao-primario');
  await esperar(400);
  await irAoPontoDaCasa('lua', H.lua.pedido.pe[0], H.lua.pedido.pe[1], 'apagar o lampião', 4.5);
  await ate(async () => pedacoCasas.passoDaCasa(await estado(), 'lua') === 'luz', 15000);
  await irAoPontoDaCasa('lua', pedacoCasas.PECAS.lua.lanterna.x, pedacoCasas.PECAS.lua.lanterna.z, 'acender a luz', 4.2);
  await clicar(BOTAO_DO_BALAO);
  await esperarCrescer('lua');
  conferir('etapa virou luzes', (await estado()).casas.etapa === 'luzes');

  // ---------------- Noite das sete luzes (voo REAL até ceu-4!) ----------------
  await voarParaCeu4();
  const abriuCenaOuModal = await ate(
    async () => (await estado())?.casaCena?.especie !== undefined || await visivel('.constelacao-modal'),
    12000,
  );
  conferir('voo real até ceu-4 disparou a cena sete-luzes', abriuCenaOuModal);
  // A cena inteira, sem pular: cada um dos 7 fala na hora da sua luz.
  const falaram = new Set();
  const abriuConstelacao = await ate(async () => {
    const quem = (await textoDe('#hud-coruja-conversa')).split(':')[0].trim();
    if (quem) falaram.add(quem);
    return visivel('.constelacao-modal');
  }, 45000);
  conferir('modal da constelação abriu após a cena', abriuConstelacao);
  const nomes = pedacoCasas.DONOS_DAS_CASAS ?? pedacoCasas.CASAS_PRONTAS;
  const agora = await estado();
  const mudos = nomes.map(id => pedacoCasas.nomeDoDono(agora, id)).filter(n => !falaram.has(n));
  conferir('os 7 falaram na cena', mudos.length === 0, mudos.length ? `faltou ${mudos.join(', ')}` : [...falaram].join(', '));
  const naTela = seletor => avaliar(`(() => { const r = document.querySelector(${JSON.stringify(seletor)})?.getBoundingClientRect(); return Boolean(r && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight); })()`);
  conferir('botão “Subir as estrelas!” cabe na tela', await naTela('.constelacao-modal .botao-primario'));

  if (comMouse) {
    await clicar('.constelacao-luzes button:nth-child(1)');
    await clicar('.constelacao-luzes button:nth-child(2)');
    await clicar('.constelacao-luzes button:nth-child(2)');
    await clicar('.constelacao-luzes button:nth-child(3)');
  } else {
    await apertar('Digit1');
    await apertar('Digit2');
    await apertar('Digit2');
    await apertar('Digit3');
  }
  const conta = await textoDe('.constelacao-conta');
  conferir('linhas desenhadas na constelação', conta.startsWith('2 de 12'), conta);
  if (fotos) await foto(`c-${nivel}-constelacao`);
  await clicar('.constelacao-modal .botao-primario');
  conferir('salvou o fim antes da cena das estrelas', await ate(async () => (await estado())?.casas?.etapa === 'fim', 2000));
  await esperar(7600);
  if (fotos) await foto(`c-${nivel}-luzes-sobem`);
  const abriuCartao = await ate(() => visivel('.sete-casas-cartao'), 12000);
  conferir('cartão As sete casas abriu', abriuCartao);
  conferir('etapa virou fim', (await estado()).casas.etapa === 'fim');
  conferir('cartão inteiro na tela', await naTela('#titulo-sete-casas') && await naTela('.sete-casas-cartao .botao-primario'));
  if (fotos) await foto(`c-${nivel}-cartao-final`);
  await apertar('KeyF');
  await esperar(500);
  conferir('F tira a foto sem fechar o cartão', await visivel('.sete-casas-cartao'));

  // Recarrega e testa tecla V + refazer constelação na luneta
  await j.recarregar();
  await esperar(600);
  conferir('constelação persistiu ao recarregar', Boolean((await estado())?.casas?.constelacao?.linhas?.length));
  // O V olha para cima do lado em que ela está virada: antes, sempre girava para o norte.
  await prender(['KeyV']);
  await esperar(1200);
  const olhar = await avaliar('(() => { const e = window.__cena.camera.matrixWorld.elements; return { x: -e[8], z: -e[10] }; })()');
  await soltar();
  const rumoDela = ((await estado()).posicao.direcao * Math.PI) / 180;
  const alinhado = (olhar.x * Math.sin(rumoDela) - olhar.z * Math.cos(rumoDela)) / (Math.hypot(olhar.x, olhar.z) || 1);
  conferir('o V olha para o lado em que ela está virada', alinhado > 0.6, alinhado.toFixed(2));

  await irAoPontoDaCasa('lua', pedacoCasas.PECAS.lua.luneta.x, pedacoCasas.PECAS.lua.luneta.z, 'refazer constelação', 3.2);
  const abriuRefazer = await ate(() => visivel('.constelacao-modal'), 4000);
  conferir('luneta abre refazer constelação', abriuRefazer);
  await avaliar('(() => { const i = document.getElementById("constelacao-nome"); i.value = "Estrela Guia"; i.dispatchEvent(new Event("input")); })()');
  await clicar('.constelacao-modal .botao-primario');
  await esperar(400);
  conferir('novo nome da constelação salvo', (await estado()).casas?.constelacao?.nome === 'Estrela Guia');

  conferir('sem erros de console', j.erros.length === 0, j.erros.slice(0, 3).join(' | '));
  console.log(falhas ? `${falhas} falha(s)` : 'tudo certo');
  process.exitCode = falhas ? 1 : 0;
} finally {
  await j.fechar();
}
