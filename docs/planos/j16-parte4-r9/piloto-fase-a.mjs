// Piloto com teclas da Fase A da Parte 4 (“As primeiras casas”).
// Joga numa sessão só, com teclas e mouse de verdade, sem abrir passo pronto:
//   Casa da Coruja → os sete desenhos → Santuário → ida com o dono do brasa → as placas (recarrega no meio) → o pedido →
//   a lanterna e a cena de crescer → o mesmo com a casa do gelo (a pilha) → a construção livre (recarrega com ela aberta).
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-parte4-r9/piloto-fase-a.mjs [http://localhost:5173] [passeio|aventura|desafio] [pasta-das-fotos] [tudo|brasa|gelo]
// `brasa` para depois da primeira casa; `gelo` começa com a do brasa já pronta. Servem para rodar as duas metades juntas.
import * as pedacoCasas from '../../../Games/ilhas-dos-dragoes/casas.js';
import { definirCasas } from '../../../Games/ilhas-dos-dragoes/casas-ponte.js';
import { definirExpansao } from '../../../Games/ilhas-dos-dragoes/expansao-ponte.js';
import * as pedacoExpansao from '../../../Games/ilhas-dos-dragoes/expansao.js';
import { criarFixtureCasa, criarFixtureParte4 } from '../../../tests/apoio/ilhas-parte4.js';
import { abrirNoChrome } from './no-chrome.mjs';

const [base = 'http://localhost:5173', nivel = 'desafio', fotos = '', parte = 'tudo'] = process.argv.slice(2);
definirCasas(pedacoCasas);
definirExpansao(pedacoExpansao);
const { HISTORIA_DAS_CASAS: H, pontoDaCasa } = pedacoCasas;

let falhas = 0;
const conferir = (nome, ok, extra = '') => {
  if (!ok) falhas += 1;
  console.log(`${ok ? 'ok   ' : 'FALHA'} [${nivel}] ${nome}${extra ? ` — ${extra}` : ''}`);
};
const j = await abrirNoChrome({ base, fotos });
const {
  apertar, ate, avaliar, clicar, esperar, estado, foto, irAte, textoDe, visivel,
} = j;
const passoDe = (s, id) => pedacoCasas.passoDaCasa(s, id);
const acaoNaTela = () => textoDe('.hud-acao-e');
/** O Passeio usa o mouse; os outros dois, só o teclado. */
const comMouse = nivel === 'passeio';
const confirmar = async (seletor) => { if (comMouse) await clicar(seletor); else await apertar('Enter'); };
const BOTAO_DO_BALAO = '.conversa-amigo .aviso-botao';

/** Chega perto do dono da casa, onde ele estiver agora, até o E falar com ele. */
async function falarCom(id) {
  const nome = pedacoCasas.nomeDoDono(await estado(), id);
  // Perto da lanterna, o E da lanterna abre a mesma conversa.
  const serve = texto => texto.includes(`falar com ${nome}`) || texto.includes('acender a luz');
  const saida = Date.now();
  for (let i = 0; i < 6; i += 1) {
    const f = pedacoExpansao.lugarDoFilhote(await estado(), id);
    // Um pouco à frente dele, nunca em cima.
    const s = Math.sin(f.giro ?? 0);
    const k = Math.cos(f.giro ?? 0);
    await irAte(f.x + s * 2.6, f.z + k * 2.6, { raio: 1.8 + i * 0.4, limite: 150000 }); // inclui o voo de uma ilha à outra
    await esperar(300);
    if (serve(await acaoNaTela())) break;
  }
  conferir(`o E fala com ${nome}`, serve(await acaoNaTela()), `${await acaoNaTela()} (${Math.round((Date.now() - saida) / 1000)} s)`);
  await apertar('KeyE');
  await esperar(200);
}
/** Acaba o que o brinquedo pedir, com enganos de propósito. */
async function brincarComAsPlacas() {
  conferir('o painel abre com o foco numa placa', await avaliar("document.activeElement.classList.contains('placa-linha')"));
  if (comMouse) await clicar('.placa-linha', 1); else await apertar(nivel === 'desafio' ? 'Digit3' : 'Digit1');
  await esperar(2000);
  const antes = (await estado()).posicao;
  await j.prender(['KeyW']);
  await esperar(400);
  await j.soltar();
  const depois = (await estado()).posicao;
  conferir('com o painel aberto, ela não anda', antes.x === depois.x && antes.z === depois.z);
  await foto(`a-${nivel}-3-derretendo`);
  await apertar('Escape');
  await esperar(300);
  const t = (await estado()).casas.casa.brasa.dados.t;
  await j.recarregar();
  const s = await estado();
  conferir('recarregar no meio guarda o relógio', t > 0 && s.casas.casa.brasa.dados.t === t && passoDe(s, 'brasa') === 'brinquedo', `${t} s`);
  if (!/ver as placas/.test(await acaoNaTela())) await irAte(pontoDaCasa('brasa', 0.5, 5.6).x, pontoDaCasa('brasa', 0.5, 5.6).z, { raio: 2 });
  await esperar(300);
  await apertar('KeyE');
  await esperar(300);
  if (await visivel('.conversa-amigo')) await confirmar(BOTAO_DO_BALAO);
  conferir('o painel volta', await visivel('.casa-painel'));
  await ate(async () => !/O gelo que derrete/.test(await textoDe('.casa-painel h2')), 16000);
  if (nivel === 'aventura') {
    const dicas = [];
    for (const n of [1, 3, 1]) { await apertar(`Digit${n}`); dicas.push(await textoDe('.casa-painel .mesa__dica')); }
    conferir('cada engano tem outra dica', dicas.every(Boolean) && dicas[0] !== dicas[1] && dicas[1] !== dicas[2]);
    for (const n of [2, 3, 1]) await apertar(`Digit${n}`);
  }
  if (nivel === 'desafio') {
    for (const r of ['3', '24']) {
      for (const n of r) await apertar(`Digit${n}`);
      await apertar('Enter');
    }
    conferir('o engano tem dica', Boolean(await textoDe('.casa-painel .mesa__dica')));
    await apertar('Digit4');
    await apertar('Enter');
  }
  await esperar(300);
  conferir('a surpresa aparece', /pedra-pomes, demorou/.test(await textoDe('.casa-painel')));
  await foto(`a-${nivel}-4-surpresa`);
  await confirmar('.casa-painel .botao-primario');
}
/** Escreve o número e confere. */
async function responder(r) {
  for (const n of String(r)) await apertar(`Digit${n}`);
  await apertar('Enter');
  await esperar(150);
}
/** A pilha: gira, erra de propósito, recarrega no meio e acaba. */
async function contarAPilha() {
  const dica = () => textoDe('.casa-painel .mesa__dica');
  await apertar('KeyQ');
  await esperar(700);
  await foto(`b-${nivel}-3-pilha`);
  const dicas = [];
  if (nivel === 'aventura') {
    for (const n of [0, 2]) { await clicarOuSeta(n); dicas.push(await dica()); }
  }
  if (nivel === 'desafio') {
    await responder(10);
    dicas.push(await dica());
    await responder(12);
    conferir('a camada certa abre o segundo passo', /pilha inteira/.test(await textoDe('.casa-painel')));
    for (const n of [22, 40]) { await responder(n); dicas.push(await dica()); }
  }
  conferir('cada engano tem outra dica', dicas.every((d, i) => d && d !== dicas[i - 1]));
  const antes = JSON.stringify((await estado()).casas.casa.gelo.dados);
  await j.recarregar();
  conferir('recarregar no meio guarda a conta', JSON.stringify((await estado()).casas.casa.gelo.dados) === antes, antes);
  if (!/contar os blocos/.test(await acaoNaTela())) { const p = pontoDaCasa('gelo', H.gelo.brinquedo.x, H.gelo.brinquedo.z); await irAte(p.x, p.z, { raio: 6 }); }
  await esperar(300);
  await apertar('KeyE');
  await esperar(300);
  if (await visivel('.conversa-amigo')) await confirmar(BOTAO_DO_BALAO);
  await esperar(300);
  conferir('o painel volta', await visivel('.casa-painel'), await acaoNaTela());
  if (nivel === 'passeio') await clicar('.casa-painel__corpo .botao-primario');
  if (nivel === 'aventura') await clicarOuSeta(1);
  if (nivel === 'desafio') await responder(34);
}
/** Na Aventura, as setas levam o foco até a resposta. */
async function clicarOuSeta(indice) {
  const foco = "[...document.querySelectorAll('.mesa__resposta')].indexOf(document.activeElement)";
  for (let i = 0; i < 4 && (await avaliar(foco)) !== indice; i += 1) await apertar('ArrowRight');
  await apertar('Enter');
  await esperar(150);
}
const BRINCAR = { brasa: brincarComAsPlacas, gelo: contarAPilha };

/** A construção livre: põe, troca de cor, tira, gira, recarrega com ela aberta e sai com o Esc. */
async function construir() {
  const p = pontoDaCasa('gelo', -6, 8);
  await irAte(p.x, p.z, { raio: 2.5, aPe: true });
  await esperar(300);
  conferir('o E constrói ao lado da laje', /construir com gelo/.test(await acaoNaTela()), await acaoNaTela());
  await apertar('KeyE');
  await esperar(400);
  const conta = async () => Number(await textoDe('.construir-conta b'));
  const antes = (await estado()).posicao;
  await j.prender(['KeyW', 'KeyD']);
  await esperar(400);
  await j.soltar();
  const depois = (await estado()).posicao;
  conferir('com a construção aberta, ela não anda', antes.x === depois.x && antes.z === depois.z && antes.direcao === depois.direcao);
  if (comMouse) {
    for (let i = 0; i < 6; i += 1) {
      await clicar('.cor-bloco', i % 3);
      await clicar('[aria-label="Pôr um bloco"]');
      await clicar(`[aria-label="${i % 2 ? 'Para trás' : 'Para a direita'}"]`);
    }
    await clicar('[aria-label="Girar"]');
    await clicar('[aria-label="Para a esquerda"]');
    await clicar('[aria-label="Pôr um bloco"]');
    conferir('com o mouse, 7 blocos', (await conta()) === 7, String(await conta()));
    await clicar('[aria-label="Tirar um bloco"]');
  } else {
    for (let i = 0; i < 6; i += 1) {
      await apertar(`Digit${1 + (i % 3)}`);
      await apertar(i % 2 ? 'Enter' : 'KeyE');
      await apertar(i % 2 ? 'ArrowUp' : 'ArrowRight');
    }
    for (let i = 0; i < 5; i += 1) await apertar('KeyE'); // o 5.º não cabe na coluna
    conferir('com o teclado, 10 blocos (até 4 de altura)', (await conta()) === 10, String(await conta()));
    await apertar('KeyQ');
    await apertar('Backspace');
  }
  const n = await conta();
  conferir('o bloco sai', n === (comMouse ? 6 : 9), String(n));
  await esperar(600);
  await foto(`c-${nivel}-construir`);
  const obra = (await estado()).casas.blocos;
  await j.recarregar();
  await esperar(300);
  const contar = t => pedacoCasas.quantosBlocos(pedacoCasas.lerObra(t));
  conferir('recarregar com ela aberta guarda a obra', (await estado()).casas.blocos === obra && contar(obra) === n, `${obra?.length} letras`);
  await apertar('KeyE');
  await esperar(300);
  conferir('a obra volta na tela', (await conta()) === n);
  await apertar('Escape');
  await esperar(400);
  conferir('o Esc sai', !(await visivel('.construir')));
  await foto(`c-${nivel}-obra`);
}

async function fazerCasa(id, numero) {
  const nome = pedacoCasas.nomeDoDono(await estado(), id);
  await falarCom(id);
  await foto(`${numero}-${nivel}-1-convite`);
  await confirmar(BOTAO_DO_BALAO);
  await esperar(500);
  conferir(`${nome} sai voando junto`, pedacoCasas.quemVai(await estado()) === id);
  const chegada = pontoDaCasa(id, ...H[id].obra);
  await irAte(chegada.x, chegada.z, { raio: 6 });
  conferir('os dois chegam à obra', await ate(s => passoDe(s, id) === 'problema', 15000), JSON.stringify((await estado()).casas.casa[id]));
  await esperar(1500);
  await falarCom(id);
  await foto(`${numero}-${nivel}-2-problema`);
  await confirmar(BOTAO_DO_BALAO);
  await esperar(700);
  await BRINCAR[id]();
  await esperar(500);
  conferir('a parede sobe e falta o pedido', pedacoCasas.paredePronta(await estado(), id));
  const alvo = pedacoCasas.pedidoEsperando(await estado());
  if (!(await acaoNaTela()).includes('pedir a')) await irAte(alvo.pe.x, alvo.pe.z, { raio: 5, aPe: true });
  await esperar(200);
  conferir('o E faz o pedido', (await acaoNaTela()).includes(`pedir a ${nome}`), await acaoNaTela());
  await apertar('KeyE');
  await ate(s => s.casaPedido?.fase === 'sopra', 8000);
  await esperar(700);
  await foto(`${numero}-${nivel}-5-pedido`);
  conferir('ele sopra, e a casa fica pronta', await ate(s => passoDe(s, id) === 'luz' && !s.casaPedido, 14000));
  await falarCom(id);
  await confirmar(BOTAO_DO_BALAO);
  conferir('a cena de crescer começa', await ate(async () => avaliar("window.__cena.obterCenaIlha()?.tipo === 'casa-cresce'"), 3000));
  if (id === 'brasa') {
    await esperar(1500);
    await j.recarregar();
    conferir('recarregar no meio toca a cena de novo', await ate(async () => avaliar("window.__cena.obterCenaIlha()?.tipo === 'casa-cresce'"), 6000));
  }
  await ate(async () => (await avaliar('window.__cena.obterCenaIlha()?.t ?? 0')) > 5.8, 9000);
  await foto(`${numero}-${nivel}-6-cresceu`);
  // Na casa do gelo, ela pula o resto da cena.
  if (id === 'gelo') await apertar('Escape');
  conferir(`${nome} cresceu`, await ate(s => pedacoCasas.jaCresceu(s, id), 9000));
  await esperar(500);
  conferir('a faixa e o balão aparecem', (await visivel('.casa-cresceu')) && (await visivel('.conversa-amigo')));
  await foto(`${numero}-${nivel}-7-jovem`);
  await confirmar(BOTAO_DO_BALAO);
  await esperar(300);
  conferir('a faixa sai com o botão', !(await visivel('.casa-cresceu')));
  const cad = (await estado()).caderno;
  conferir('as 3 entradas do caderno', [...H[id].entradas, H[id].entradaDoBrinquedo].every(e => cad[e]));
}

try {
  if (parte === 'gelo') {
    await j.comecarDe(criarFixtureCasa('brasa', 'pronta', { nivel, luzes: ['brasa'], posicao: { x: 6, z: 246, modo: 'chao', direcao: 0 }, relogio: { hora: 8 } }));
  } else {
    await j.comecarDe(criarFixtureParte4({ nivel, posicao: { x: 6, z: 246, modo: 'chao', direcao: 0 }, relogio: { hora: 8 } }));
    conferir('a pista chama para a Casa da Coruja', /minha/.test(await textoDe('.hud-pista')), await textoDe('.hud-pista'));
    await irAte(33, 277, { raio: 4, aPe: true });
    await apertar('KeyE');
    await esperar(300);
    conferir('a Coruja mostra os desenhos', /Sete desenhos/.test(await textoDe('.conversa-amigo')));
    await confirmar(BOTAO_DO_BALAO);
    await esperar(400);
    conferir('os 7 desenhos na tela', (await avaliar("document.querySelectorAll('.desenho canvas').length")) === 7);
    await foto(`0-${nivel}-desenhos`);
    await confirmar('.desenhos .botao-primario');
    await esperar(400);
    conferir('as casas aparecem no mundo', (await estado()).casas.etapa === 'casas');
    await fazerCasa('brasa', 'a');
  }
  if (parte !== 'brasa') {
    await fazerCasa('gelo', 'b');
    await construir();
  }

  conferir('nenhuma fala estranha', !/undefined|NaN|\{\w+\}/.test(await avaliar('document.body.innerText')));
  conferir('console sem erro', j.erros.length === 0, j.erros.slice(0, 3).join(' | '));
  console.log(`      desenho: até ${j.maior.chamadas} chamadas em ${j.maior.ondeC}; ${j.maior.triangulos} triângulos em ${j.maior.ondeT}`);
} catch (e) {
  await j.soltar();
  await foto(`parou-${nivel}`);
  conferir('o piloto terminou', false, `${e.message} ${j.erros.slice(0, 2).join(' | ')}`);
} finally {
  await j.fechar();
}
console.log(falhas ? `\n[${nivel}] ${falhas} falha(s).` : `\n[${nivel}] Tudo certo.`);
process.exit(falhas ? 1 : 0);
