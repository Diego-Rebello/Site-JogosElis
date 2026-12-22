// telas.js — as telas da Fase A, em DOM/CSS, por cima da cena da referência. Classes do jogo + casas.css.
// ?tela=chamado | desenhos | pista | problema | aposta | derretendo | ordem | vezes | vezes-dica | pedido |
//       cresceu | contagem | contagem-pilha | contagem-dica | construir | caderno · ?nivel= (padrão: desafio, o da Elis)
// Os nomes dos filhotes são EXEMPLOS: o jogo usa os do jogo salvo (até 12 letras). As falas não usam “o” nem “a”
// antes do nome, porque é a Elis quem escolhe.

import { quadradoDe } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { SANTUARIO } from '../../../Games/ilhas-dos-dragoes/ilha-parte3.js';
import { CASAS } from './casas-lugares.js';
import { DICAS_VEZES, FALAS_BRASA, PLACAS, TEMPERATURA, geloQueResta, placasDoNivel } from './casa-brasa.js';
import { ALTO, CORES_DE_BLOCO, DICAS_CONTA, FALAS_GELO, LUGARES_DE_BLOCO, PILHAS, camadaCheia, dicaDaConta, totalDaPilha } from './casa-gelo.js';
import { ENTRADAS_FASE_A, ENTRADAS_DAS_CASAS } from './entradas.js';
import { ORDEM_DOS_DESENHOS, desenharCasa } from './desenhos.js';

const NOVAS = new Set(['casa', 'iglu', 'lanterna', 'placas', 'blocos']);
const SANTUARIO_QUADRADO = quadradoDe(SANTUARIO.x, SANTUARIO.z);
const FIG = nome => (NOVAS.has(nome) ? `./figuras/${nome}.svg` : `/figuras/dragoes/${nome}.svg`);
const NOMES = { brasa: 'Faísca', nuvem: 'Neblina', folha: 'Broto', agua: 'Marola', cristal: 'Brilhante', gelo: 'Pingo', lua: 'Sonequinha' };
const RUMOS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];

function hud({ quadrado, onde, pista = '', direcao = 0, acao = '', luzes = 0, teclas = '' }) {
  const poderes = ['pinheiro', 'fogo', 'floco', 'gota', 'cristal', 'vento', 'lua']
    .map((f, i) => `<span class="poder poder--tem${i === 1 ? ' poder--escolhido' : ''}"><img src="${FIG(f)}" alt=""></span>`).join('');
  const i = Math.round((((direcao % 360) + 360) % 360) / 45) % 8;
  const rumos = [[RUMOS[(i + 7) % 8], 22, 1], [RUMOS[i], 50, 0], [RUMOS[(i + 1) % 8], 78, 1]]
    .map(([r, x, meio]) => `<span class="bussola__rumo${meio ? ' bussola__rumo--meio' : ''}" style="left:${x}%">${r}</span>`).join('');
  return `
  <div class="hud" data-ref="hud">
    <section class="hud-dragao painel" data-ref="cartao">
      <div class="hud-dragao__topo">
        <div class="hud-dragao__retrato" style="background:#e3f4fb"><img src="${FIG('dragao')}" alt=""></div>
        <div><div class="hud-dragao__nome">dragão-coral</div><div class="hud-dragao__fase">Dragão adulto</div></div>
      </div>
      <div class="poderes">${poderes}</div>
      <div class="contadores">
        <span><img src="${FIG('estrela')}" alt="">100 de 100</span>
        <span data-ref="contador-casas"><img src="${FIG('lanterna')}" alt="">${luzes} de 7</span>
      </div>
    </section>
    <div class="bussola painel"><div class="bussola__faixa">${rumos}</div></div>
    <div class="onde painel" data-ref="onde">Quadrado <b>${quadrado}</b> · ${onde}</div>
    <div class="hud-botoes">
      <button class="botao-redondo painel" type="button"><img src="${FIG('mapa')}" alt=""><kbd>M</kbd></button>
      <button class="botao-redondo painel" type="button"><img src="${FIG('caderno')}" alt=""><kbd>C</kbd></button>
      <button class="botao-redondo painel" type="button"><img src="${FIG('pausa')}" alt=""><kbd>P</kbd></button>
    </div>
    ${acao ? `<div class="hud-acao-e painel" data-ref="acao">${acao}</div>` : ''}
    ${pista ? `<div class="hud-pista painel" data-ref="pista"><img src="${FIG('coruja')}" alt=""><p><strong>Pista da Coruja:</strong> ${pista}</p></div>` : ''}
    ${teclas === null ? '' : `<div class="hud-teclas painel" data-ref="teclas">
      <kbd>W</kbd><kbd>S</kbd> frente e freio · <kbd>A</kbd><kbd>D</kbd> virar<br>
      <kbd>Espaço</kbd> subir · <kbd>Shift</kbd> descer · <kbd>E</kbd> poder · <kbd>F</kbd> foto
    </div>`}
  </div>`;
}
const balao = (figura, quem, texto, botoes) => `
  <div class="hud-coruja-conversa painel conversa-amigo" data-ref="balao" role="dialog" aria-label="${quem}">
    <img src="${FIG(figura)}" alt="">
    <div class="hud-coruja-conversa__corpo">
      <p><b>${quem}:</b> ${texto}</p>
      <div class="conversa-amigo__botoes">${botoes.map((b, i) => `<button type="button" class="aviso-botao${i ? '' : ' aviso-botao--foco'}">${b}</button>`).join('')}</div>
    </div>
  </div>`;
/** O painel do brinquedo: à direita, para a cena continuar à vista. */
const painel = (titulo, figura, corpo) => `
  <section class="casa-painel painel" data-ref="painel" role="dialog" aria-label="${titulo}">
    <h2><img src="${FIG(figura)}" alt=""> ${titulo}</h2>${corpo}
  </section>`;
const dica = texto => `<p class="mesa__dica" data-ref="dica"><img src="${FIG('coruja')}" alt=""><span>${texto}</span></p>`;
const digitar = (rotulo, valor = '') => `
  <form class="casa-conta" data-ref="conta"><label for="casa-resposta">${rotulo}</label>
    <input id="casa-resposta" type="text" inputmode="numeric" autocomplete="off" maxlength="3" value="${valor}">
    <button type="submit" class="botao-primario">Conferir</button></form>`;
const botoesDeResposta = lista => `<div class="mesa__respostas" data-ref="respostas">${lista.map(r => `<button type="button" class="mesa__resposta">${r}</button>`).join('')}</div>`;

// ------------------------------------------------------------------------------------- brasa
const amostra = id => `<span class="placa-amostra placa-amostra--${id}" aria-hidden="true"></span>`;
function linhaDaPlaca(p, i, { t = null, botao = true } = {}) {
  const resta = t === null ? 1 : geloQueResta(p.id, t);
  const estado = t === null ? `<small>${p.de}</small>`
    : `<span class="placa-barra" role="img" aria-label="${resta > 0.66 ? 'resta quase todo o gelo' : resta > 0.33 ? 'resta mais ou menos a metade do gelo' : resta > 0 ? 'resta pouco gelo' : 'o gelo derreteu'}"><i style="width:${Math.round(resta * 100)}%"></i></span>`;
  const fim = t === null ? `<span class="placa-grau">${TEMPERATURA} °C</span>` : `<span class="placa-grau">${resta > 0 ? 'derretendo' : `${p.segundos} s`}</span>`;
  const tag = botao ? 'button type="button"' : 'div';
  return `<li><${tag} class="placa-linha">${botao ? `<kbd>${i + 1}</kbd>` : ''}${amostra(p.id)}<span class="placa-nome"><b>${p.nome}</b>${estado}</span>${fim}</${botao ? 'button' : 'div'}></li>`;
}
const aposta = ({ nivel }) => painel('O gelo que derrete', 'placas', `
  <p>${FALAS_BRASA.aposta}</p>
  <ol class="placas" data-ref="placas">${placasDoNivel(nivel).map((p, i) => linhaDaPlaca(p, i)).join('')}</ol>
  <p class="casa-nota">Aposta não tem certo nem errado. É só para ver depois!</p>`);
const derretendo = ({ nivel }) => painel('O gelo que derrete', 'placas', `
  <div class="casa-relogio" data-ref="relogio"><b>10 s</b><span>relógio acelerado</span></div>
  <ol class="placas" data-ref="placas">${placasDoNivel(nivel).map((p, i) => linhaDaPlaca(p, i, { t: 10, botao: false })).join('')}</ol>
  <p class="casa-nota">Você apostou na pedra-pomes. ${FALAS_BRASA.aposta_outra}</p>`);
const ordem = () => painel('Quem derreteu primeiro?', 'placas', `
  <p>Clique nas placas, da mais rápida para a mais lenta.</p>
  <ol class="placas" data-ref="placas">${[PLACAS[2], PLACAS[0], PLACAS[1]].map((p, i) => `<li><button type="button" class="placa-linha${p.id === 'cobre' ? ' placa-linha--posta' : ''}"><kbd>${i + 1}</kbd>${amostra(p.id)}<span class="placa-nome"><b>${p.nome}</b><small>${p.de}</small></span><span class="placa-lugar">${p.id === 'cobre' ? '1.º' : ''}</span></button></li>`).join('')}</ol>
  <button type="button" class="aviso-botao">Começar de novo</button>`);
const vezes = ({ comDica = false }) => painel('Quantas vezes?', 'placas', `
  <ol class="placas" data-ref="placas">${PLACAS.map((p, i) => linhaDaPlaca(p, i, { t: 60, botao: false })).join('')}</ol>
  <p>O tempo do gelo na pedra-pomes foi quantas vezes o tempo no cobre?</p>
  ${digitar('Vezes:', comDica ? '24' : '')}${comDica ? dica(DICAS_VEZES[0]) : ''}`);
const prova = () => `
  <aside class="casa-prova painel" data-ref="prova" aria-label="A prova da parede">
    <div class="casa-prova__titulo">A prova da parede</div>
    <div class="casa-prova__lados"><div><small>Fora</small><span class="casa-tubo"><i style="height:88%"></i></span><b>60 °C</b></div>
    <div class="casa-prova__parede" aria-hidden="true"></div>
    <div><small>Dentro</small><span class="casa-tubo"><i style="height:36%"></i></span><b>25 °C</b></div></div>
  </aside>`;
const cresceu = () => `
  <div class="casa-cresceu painel" data-ref="cresceu" role="status"><img src="${FIG('lanterna')}" alt=""><div><b>${NOMES.brasa} cresceu!</b><span>1 de 7 luzes acesas</span></div></div>
  ${balao('fogo', NOMES.brasa, FALAS_BRASA.cresceu, ['Que lindo!'])}`;

// ------------------------------------------------------------------------------------- gelo
/** A planta de uma camada, vista de cima. O quadradinho que falta fica tracejado. */
function camada(nivel, y) {
  const p = PILHAS[nivel];
  const cel = [];
  for (let z = 0; z < p.z; z += 1) for (let x = 0; x < p.x; x += 1) cel.push(y === p.y - 1 && z === p.z - 1 && x >= p.x - p.falta ? '<i class="falta"></i>' : '<i></i>');
  return `<span class="camada__planta" style="grid-template-columns:repeat(${p.x},1fr)">${cel.join('')}</span>`;
}
function contagem({ nivel, passo = 1, errou = null }) {
  const p = PILHAS[nivel];
  const total = totalDaPilha(nivel);
  let corpo = `<p>${nivel === 'desafio' ? (passo === 1 ? FALAS_GELO.conta_camada : FALAS_GELO.conta_pilha) : FALAS_GELO.conta}</p>`;
  if (nivel === 'passeio') {
    corpo += `<ul class="camadas" data-ref="camadas">${[1, 0].map(y => `<li>${camada(nivel, y)}<b>${p.x * p.z}</b><small>camada ${y ? 'de cima' : 'de baixo'}</small></li>`).join('')}</ul>
      <p class="casa-soma">${p.x * p.z} + ${p.x * p.z} = <b>${total} blocos</b></p><button type="button" class="botao-primario">Levar os ${total} blocos</button>`;
  } else if (nivel === 'aventura') {
    corpo += `<p class="casa-nota">Cada camada é igual. Quantas camadas você vê?</p>${botoesDeResposta([14, 18, 9])}`;
  } else {
    // Desafio: um passo por vez. O segundo só aparece com a camada certa.
    if (passo === 2) corpo += `<p class="casa-soma" data-ref="camada">1 camada cheia = <b>${camadaCheia(nivel)} blocos</b></p>`;
    corpo += digitar(passo === 1 ? 'Na camada:' : 'Na pilha:', errou ?? '');
  }
  if (errou) corpo += dica(passo === 1 && nivel === 'desafio' ? DICAS_CONTA.camada : dicaDaConta(nivel, errou));
  corpo += '<p class="casa-nota"><kbd>Q</kbd> gira a pilha</p>';
  return painel('A pilha de blocos', 'blocos', corpo);
}
function construir({ blocos = 0 }) {
  const cores = CORES_DE_BLOCO.map((c, i) => (c ? `<button type="button" class="cor-bloco cor-bloco--${c.desenho}${i === 2 ? ' cor-bloco--ativa' : ''}" aria-pressed="${i === 2}"><i></i><b>${c.nome}</b><kbd>${i}</kbd></button>` : '')).join('');
  return `
  <section class="construir painel" data-ref="construir" role="toolbar" aria-label="Construir com gelo">
    <div class="construir__cores" data-ref="cores">${cores}</div>
    <p class="construir__teclas"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> andar · <kbd>E</kbd> pôr · <kbd>Apagar</kbd> tirar · <kbd>Q</kbd> girar</p>
    <button type="button" class="botao-primario" data-ref="pronto">Pronto <kbd>Esc</kbd></button>
  </section>
  <aside class="construir-conta painel" data-ref="construir-conta"><b>${blocos}</b> de ${LUGARES_DE_BLOCO} blocos<span>até ${ALTO} de altura</span></aside>`;
}

// ------------------------------------------------------------------------------------- chamado e caderno
function desenhosNaMesa() {
  const vez = 'brasa';
  return `
  <section class="sobreposicao" data-ref="desenhos" role="dialog" aria-modal="true" aria-labelledby="titulo-desenhos">
    <div class="cartao-modal desenhos">
      <h2 id="titulo-desenhos">Sete desenhos na porta</h2>
      <ol class="desenhos__lista" data-ref="lista">${ORDEM_DOS_DESENHOS.map(e => `<li class="desenho${e === vez ? ' desenho--vez' : ''}"><canvas width="256" height="256" data-casa="${e}"></canvas><b>${NOMES[e]}</b><small>${CASAS[e].lugar}</small></li>`).join('')}</ol>
      <p><b>Coruja:</b> Eles querem crescer! E dragão só cresce de verdade quando acende a luz da própria casa.</p>
      <div class="acoes-modal"><button type="button" class="botao-primario">Começar pela casa de ${NOMES[vez]}</button></div>
    </div>
  </section>`;
}
function caderno() {
  const abas = ['Dragões', 'Lugares', 'Bichos', 'Plantas', 'Céu', 'Segredos', 'Ilha Misteriosa', 'Além da Névoa', 'As Sete Casas']
    .map((a, i) => `<button type="button" class="aba${i === 8 ? ' aba--ativa' : ''}">${a}</button>`).join('');
  const cartoes = ENTRADAS_DAS_CASAS.map((id) => {
    const e = ENTRADAS_FASE_A[id];
    return e ? `<button type="button" class="cartao${id === 'gelo-que-derrete' ? ' cartao--ativo' : ''}"><span class="retrato"><img class="retrato__svg" src="${FIG(e.figura)}" alt=""></span>${e.nome}</button>`
      : '<button type="button" class="cartao cartao--vazio">?<small>ainda não</small></button>';
  }).join('');
  const e = ENTRADAS_FASE_A['gelo-que-derrete'];
  return `
  <section class="tela tela--caderno" data-ref="caderno">
    <div class="folha">
      <button class="fechar" type="button" aria-label="Fechar o caderno">✕</button>
      <section class="pagina pagina--esquerda" data-ref="pagina"><h2>Caderno da Exploradora</h2><div class="abas" data-ref="abas">${abas}</div><div class="cartoes">${cartoes}</div></section>
      <section class="pagina entrada" data-ref="detalhe">
        <div class="entrada__foto"><img class="entrada__svg" src="${FIG(e.figura)}" alt=""></div>
        <h3>${e.nome}</h3><p>${e.texto}</p>
        <p class="curiosidade"><b>De verdade: </b>${e.deVerdade}</p>
        <div class="onde-achei"><span class="selo"><img src="${FIG('vulcao')}" alt=""> Monte Brasa</span><span class="selo"><img src="${FIG('mapa')}" alt=""> Quadrado E3</span></div>
      </section>
    </div>
  </section>`;
}

const PISTA_DA_CASA = {
  passeio: `Passe no Santuário e fale com ${NOMES.brasa}. A seta mostra o caminho!`,
  aventura: `Passe no Santuário, no quadrado ${SANTUARIO_QUADRADO}, e fale com ${NOMES.brasa}.`,
  desafio: `${NOMES.brasa} quer mostrar um lugar. Procure no Santuário.`,
};
const TELAS = {
  chamado: { fazer: () => balao('coruja', 'Coruja', 'Elis, olhe o que apareceu na minha porta! Sete desenhos. São desenhos de casas…', ['Ver os desenhos']) },
  desenhos: { fazer: desenhosNaMesa },
  pista: { fazer: () => '', pista: d => PISTA_DA_CASA[d.nivel] },
  problema: { fazer: () => balao('fogo', NOMES.brasa, FALAS_BRASA.problema, ['Vamos descobrir!', 'Agora não']) },
  aposta: { fazer: aposta, teclas: null },
  derretendo: { fazer: derretendo, teclas: null },
  ordem: { fazer: ordem, teclas: null },
  vezes: { fazer: vezes, teclas: null },
  'vezes-dica': { fazer: d => vezes({ ...d, comDica: true }), teclas: null },
  pedido: { fazer: prova, acao: `<kbd>E</kbd> Pedir a ${NOMES.brasa}: esquentar aqui` },
  cresceu: { fazer: cresceu, luzes: 1 },
  contagem: { fazer: contagem, teclas: null, luzes: 1 },
  'contagem-pilha': { fazer: d => contagem({ ...d, passo: 2 }), teclas: null, luzes: 1 },
  'contagem-dica': { fazer: d => contagem({ ...d, passo: 2, errou: 22 }), teclas: null, luzes: 1 },
  construir: { fazer: construir, semHud: true },
  caderno: { fazer: caderno, semHud: true },
};
/** Põe a tela `nome` por cima da cena. Marca document.body.dataset.tela para a captura. */
export function montarTela(nome, dados = {}) {
  const t = TELAS[nome];
  if (!t) return;
  const d = { nivel: 'desafio', ...dados };
  const raiz = document.createElement('div');
  raiz.className = 'telas-referencia';
  raiz.innerHTML = (t.semHud ? '' : hud({ ...d, pista: t.pista?.(d) ?? '', acao: t.acao, teclas: t.teclas, luzes: t.luzes ?? 0 })) + t.fazer(d);
  document.body.append(raiz);
  for (const c of raiz.querySelectorAll('canvas[data-casa]')) desenharCasa(c.getContext('2d'), c.dataset.casa);
  document.body.dataset.tela = nome;
}
