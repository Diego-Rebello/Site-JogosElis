// telas.js — as telas novas da expansão, em DOM/CSS, por cima da cena da referência.
// Usa as classes do jogo (ilhas-dos-dragoes.css) e só acrescenta o que é novo (expansao.css).
// ?tela=termometro | nome-filhote | ovos | amigo   ·   ?nivel=passeio | aventura | desafio
//
// O HUD de fundo é uma cópia estática do index.html do jogo, com os dados da Elis em 2026-12-13
// (LUZ DA NOITE, adulto, 7 poderes), já com a ilha aberta. Serve para conferir que nada se sobrepõe.

import { ESPECIES } from '../../../Games/ilhas-dos-dragoes/cena/dragao.js';
import { FAIXA_DOS_OVOS } from './ilha-misteriosa.js';
import { ORDEM_DOS_OVOS } from './pecas-ilha.js';

// As figuras do jogo (public/figuras/dragoes) e as 3 novas desta pasta (figuras/LICENCA.txt).
const NOVAS = new Set(['nota', 'lua-cheia', 'erva']);
const FIG = nome => (NOVAS.has(nome) ? `./figuras/${nome}.svg` : `/figuras/dragoes/${nome}.svg`);
const hex = n => `#${n.toString(16).padStart(6, '0')}`;

/** O que cada ovo precisa (seção 2.4 da proposta) e a figura do sinal (OpenMoji que o jogo já tem). */
export const OVOS = Object.freeze({
  brasa: { amigo: 'dragão-brasa', precisa: 'areia quentinha, uns 33 °C', sinal: 'fogo', capitulo: 1 },
  nuvem: { amigo: 'dragão-nuvem', precisa: 'chuva', sinal: 'gota', capitulo: 2 },
  folha: { amigo: 'dragão-folha', precisa: 'folhas em volta', sinal: 'erva', capitulo: 3 },
  agua: { amigo: 'dragão-d’água', precisa: 'uma piscina natural com vida', sinal: 'peixe', capitulo: 4 },
  cristal: { amigo: 'dragão-cristal', precisa: 'a ilha cantando', sinal: 'nota', capitulo: 5 },
  gelo: { amigo: 'dragão-gelo', precisa: 'frio, uns 4 °C', sinal: 'floco', capitulo: 6 },
  lua: { amigo: 'dragão-lua', precisa: 'uma noite de Lua cheia', sinal: 'lua-cheia', capitulo: 7 },
});

/** 3 sugestões de nome por espécie (X5). Vazio vale a 1.ª. */
export const NOMES_DE_FILHOTE = Object.freeze({
  brasa: ['Fagulha', 'Pavio', 'Chispa'],
  nuvem: ['Garoa', 'Algodão', 'Neblina'],
  folha: ['Broto', 'Musgo', 'Semente'],
  agua: ['Marola', 'Pingo', 'Concha'],
  cristal: ['Quartzo', 'Ametista', 'Brilho'],
  gelo: ['Geada', 'Granizo', 'Floquinho'],
  lua: ['Luar', 'Crescente', 'Cometa'],
});

/** Desenho do ovo em SVG: casca na cor da barriga da espécie e pintas na cor do corpo (como pecas-ilha.js). */
export function svgDoOvo(especie, tamanho = 48) {
  const e = ESPECIES[especie];
  const casca = hex(e.barriga);
  const pinta = hex(e.corpo);
  const contorno = hex(e.detalhe === 0xe9f8ff || e.detalhe === 0xdfe6ff ? e.corpo : e.detalhe);
  return `<svg class="ovo-svg" width="${tamanho}" height="${Math.round(tamanho * 1.2)}" viewBox="0 0 40 48" aria-hidden="true">
    <path d="M20 2 C31 2 38 20 38 30 C38 41 30 46 20 46 C10 46 2 41 2 30 C2 20 9 2 20 2 Z" fill="${casca}" stroke="${contorno}" stroke-width="2.5"/>
    <ellipse cx="13" cy="22" rx="4" ry="3.2" fill="${pinta}"/>
    <ellipse cx="26" cy="15" rx="3" ry="2.4" fill="${pinta}"/>
    <ellipse cx="25" cy="33" rx="5" ry="3.8" fill="${pinta}"/>
    <ellipse cx="11" cy="36" rx="2.6" ry="2.1" fill="${pinta}"/>
    <ellipse cx="14" cy="11" rx="3.2" ry="5" fill="#ffffff" opacity="0.45" transform="rotate(-22 14 11)"/>
  </svg>`;
}

// ---- O HUD de fundo ----
function hud({ semPista = false } = {}) {
  const poderes = [['pinheiro', 0], ['fogo', 1], ['floco', 0], ['gota', 0], ['cristal', 0], ['vento', 0], ['lua', 0]]
    .map(([f, escolhido]) => `<span class="poder poder--tem${escolhido ? ' poder--escolhido' : ''}"><img src="${FIG(f)}" alt=""></span>`).join('');
  const rumos = [['SO', 22, 1], ['S', 50, 0], ['SE', 78, 1]]
    .map(([r, x, meio]) => `<span class="bussola__rumo${meio ? ' bussola__rumo--meio' : ''}" style="left:${x}%">${r}</span>`).join('');
  return `
  <div class="hud" data-ref="hud">
    <section class="hud-dragao painel" data-ref="cartao">
      <div class="hud-dragao__topo">
        <div class="hud-dragao__retrato" style="background:#eef2ff"><img src="${FIG('dragao')}" alt=""></div>
        <div><div class="hud-dragao__nome">LUZ DA NOITE</div><div class="hud-dragao__fase">Adulto</div></div>
      </div>
      <div class="poderes">${poderes}</div>
      <div class="contadores">
        <span><img src="${FIG('estrela')}" alt="">100 de 100</span>
        <span data-ref="contador-ilha"><img src="${FIG('ilha')}" alt="">4 de 13</span>
      </div>
    </section>
    <div class="bussola painel"><div class="bussola__faixa">${rumos}</div></div>
    <div class="onde painel">Quadrado <b>C7</b> · Ilha Misteriosa</div>
    <div class="hud-botoes" data-ref="botoes">
      <button class="botao-redondo painel" type="button"><img src="${FIG('mapa')}" alt=""><kbd>M</kbd></button>
      <button class="botao-redondo painel" type="button"><img src="${FIG('caderno')}" alt=""><kbd>C</kbd></button>
      <button class="botao-redondo painel" type="button"><img src="${FIG('pausa')}" alt=""><kbd>P</kbd></button>
    </div>
    ${semPista ? '' : `<div class="hud-pista painel" data-ref="pista"><img src="${FIG('coruja')}" alt="">
      <p><strong>Pista da Coruja:</strong> Pouse na areia preta e leia o termômetro. O dragão-brasa quer a areia nem quente nem fria.</p></div>`}
    <div class="hud-teclas painel" data-ref="teclas">
      <kbd>W</kbd><kbd>S</kbd> frente e freio · <kbd>A</kbd><kbd>D</kbd> virar<br>
      <kbd>Espaço</kbd> subir · <kbd>Shift</kbd> descer · <kbd>E</kbd> poder
    </div>
  </div>`;
}

// ---- Termômetro (cap. 1 e 6) ----
const ESCALA = [0, 70]; // °C do tubo

function corDaLeitura(t, [min, max]) {
  if (t < min) return '#4a90d9'; // frio
  if (t > max) return t > max + 15 ? '#e8504a' : '#f08a24'; // quente / muito quente
  return '#3fae5a'; // bom para os ovos
}

function termometro({ nivel, temperatura, noChao = true }) {
  const faixa = FAIXA_DOS_OVOS[nivel] ?? FAIXA_DOS_OVOS.aventura;
  const comCor = nivel === 'passeio'; // X10: só o Passeio mostra a cor junto
  const pct = t => ((t - ESCALA[0]) / (ESCALA[1] - ESCALA[0])) * 100;
  const cor = comCor ? corDaLeitura(temperatura, faixa) : '#e8504a'; // nos outros, o vermelho do termômetro de verdade
  const marcas = [0, 10, 20, 30, 40, 50, 60, 70]
    .map(t => `<span class="termometro__marca" style="bottom:${pct(t)}%">${t}</span>`).join('');
  // Só no Passeio: a faixa dos ovos, uma barra verde ao lado do tubo (dentro dele o líquido a cobriria).
  const banda = comCor
    ? `<div class="termometro__trilho"><span class="termometro__faixa" style="bottom:${pct(faixa[0])}%;height:${pct(faixa[1]) - pct(faixa[0])}%"></span></div>` : '';
  return `
  <aside class="termometro painel" data-ref="termometro" aria-label="Termômetro: ${noChao ? `${temperatura} graus` : 'pouse para medir'}">
    <div class="termometro__titulo">Termômetro</div>
    <div class="termometro__corpo">
      ${banda}
      <div class="termometro__tubo">
        <span class="termometro__liquido" style="height:${noChao ? pct(temperatura) : 4}%;background:${cor}"></span>
      </div>
      <span class="termometro__bulbo" style="background:${cor}"></span>
      <div class="termometro__escala">${marcas}</div>
    </div>
    <div class="termometro__leitura" style="${comCor ? `color:${cor}` : ''}">${noChao ? `${temperatura} °C` : '—'}</div>
    <div class="termometro__onde">${noChao ? 'na areia aqui' : 'pouse para medir'}</div>
    <div class="termometro__alvo">Os ovos:<br><b>${faixa[0]} a ${faixa[1]} °C</b></div>
  </aside>`;
}

// ---- Nome do filhote (X5) ----
function nomeFilhote({ especie = 'brasa' }) {
  const [primeiro, ...outros] = NOMES_DE_FILHOTE[especie];
  const amigo = OVOS[especie].amigo;
  return `
  <section class="painel-nome-wrap painel-nome-wrap--filhote" data-ref="nome-filhote">
    <div class="cartao-modal cartao-modal--nome cartao-modal--filhote">
      <div class="filhote-topo">${svgDoOvo(especie, 44)}<p>Nasceu o filhote do <b>${amigo}</b>!</p></div>
      <h2>Como ele vai se chamar?</h2>
      <div class="nome-entrada">
        <input class="campo-nome" type="text" maxlength="12" placeholder="${primeiro}" aria-label="Nome do filhote">
        <div class="sugestoes-nome">
          <button type="button" class="botao-sugestao botao-sugestao--ativo">${primeiro}</button>
          ${outros.map(n => `<button type="button" class="botao-sugestao">${n}</button>`).join('')}
        </div>
      </div>
      <div class="acoes-modal acoes-modal--esquerda"><button type="button" class="botao-primario">Pronto!</button></div>
    </div>
  </section>`;
}

// ---- Caderno: aba “Ilha Misteriosa” com o bloco “Os ovos” ----
const ABAS = [['Dragões', '8/8'], ['Lugares', '20/20'], ['Bichos', '18/18'], ['Plantas', '16/16'], ['Céu', '10/10'], ['Segredos', '24/24'], ['Ilha Misteriosa', '4/13']];

function caderno({ chocados = { brasa: 'Fagulha' }, prontos = [], escolhido = 'nuvem' }) {
  const abas = ABAS.map(([t, c], i) => `<button type="button" class="aba${i === ABAS.length - 1 ? ' aba--ativa' : ''}">${t} ${c}</button>`).join('');
  const cartoesOvos = ORDEM_DOS_OVOS.map((esp) => {
    const nome = chocados[esp];
    const pronto = prontos.includes(esp);
    const estado = nome ? 'chocou' : (pronto ? 'pronto' : 'esperando');
    const rotulo = nome ?? { folha: 'Folha', brasa: 'Brasa', gelo: 'Gelo', agua: 'Água', cristal: 'Cristal', nuvem: 'Nuvem', lua: 'Lua' }[esp];
    return `<button type="button" class="cartao cartao-ovo cartao-ovo--${estado}${esp === escolhido ? ' cartao--ativo' : ''}">
      ${nome ? `<img class="cartao-ovo__filhote" src="${FIG('dragao')}" alt="">` : svgDoOvo(esp, 40)}
      <span class="cartao-ovo__nome">${rotulo}</span>
      <img class="cartao-ovo__sinal" src="${FIG(OVOS[esp].sinal)}" alt="">
    </button>`;
  }).join('');
  const entradas = [['Erupção no mar', 'vulcao'], ['Areia preta', 'ilha'], ['Fumarola', 'nuvem'], ['Ilha Misteriosa', 'ilha']]
    .map(([n, f]) => `<button type="button" class="cartao"><div class="retrato"><img class="retrato__svg" src="${FIG(f)}" alt=""></div><span>${n}</span></button>`)
    .join('');
  const vazios = ['no fundo da cratera', 'desce do lago'].map(d => `<button type="button" class="cartao cartao--vazio">?<small>${d}</small></button>`).join('');
  const o = OVOS[escolhido];
  return `
  <section class="tela tela--caderno" data-ref="caderno">
    <div class="folha">
      <button class="fechar" type="button" aria-label="Fechar o caderno">✕</button>
      <section class="pagina pagina--esquerda">
        <h2>Caderno da Exploradora</h2>
        <div class="abas">${abas}</div>
        <div class="cartoes">
          <section class="ovos" data-ref="ovos"><h3 class="ovos__titulo">Os ovos</h3><div class="ovos__grade">${cartoesOvos}</div></section>
          ${entradas}${vazios}
        </div>
      </section>
      <section class="pagina entrada" data-ref="detalhe">
        <div class="entrada__foto entrada__foto--ovo">${svgDoOvo(escolhido, 120)}</div>
        <h3>Ovo do ${o.amigo}</h3>
        <p class="ovo-precisa"><img src="${FIG(o.sinal)}" alt=""> Precisa de <b>${o.precisa}</b>.</p>
        <p>Ainda está esperando. Ovo de dragão não esfria nem estraga: ele só espera a hora dele.</p>
        <p class="curiosidade"><b>De verdade: </b>a água do mar esquentada pelo sol vira vapor, sobe, esfria e vira nuvem. Quando as gotinhas da nuvem ficam pesadas, chove.</p>
        <div class="onde-achei"><span class="selo"><img src="${FIG('ilha')}" alt=""> Ilha Misteriosa</span><span class="selo"><img src="${FIG('mapa')}" alt=""> Quadrado C7</span></div>
      </section>
    </div>
  </section>`;
}

// ---- Balão do amigo no Santuário: Brincar ou Voar comigo ----
function amigo({ especie = 'brasa' }) {
  const figura = { brasa: 'fogo', nuvem: 'nuvem', folha: 'pinheiro', gelo: 'floco', agua: 'gota', cristal: 'cristal', lua: 'lua' }[especie];
  return `
  <div class="hud-coruja-conversa painel conversa-amigo" data-ref="balao" role="dialog" aria-label="O ${OVOS[especie].amigo}">
    <img src="${FIG(figura)}" alt="">
    <div class="hud-coruja-conversa__corpo">
      <p><b>Dragão-brasa:</b> Oi, LUZ DA NOITE! Vamos brincar aqui ou voar juntos?</p>
      <div class="conversa-amigo__botoes">
        <button type="button" class="aviso-botao">Brincar</button>
        <button type="button" class="aviso-botao aviso-botao--foco">Voar comigo</button>
      </div>
    </div>
  </div>`;
}

const TELAS = { termometro, 'nome-filhote': nomeFilhote, ovos: caderno, amigo };

/**
 * Põe a tela `nome` por cima da cena. `dados`: { nivel, temperatura, noChao, especie }.
 * Marca document.body.dataset.tela para a captura saber o que conferir.
 */
export function montarTela(nome, dados = {}) {
  const fazer = TELAS[nome];
  if (!fazer) return;
  const nivel = dados.nivel ?? 'desafio';
  const cheia = nome === 'ovos';
  const html = (cheia ? '' : hud({ semPista: nome === 'amigo' })) + fazer({ ...dados, nivel });
  const raiz = document.createElement('div');
  raiz.className = 'telas-referencia';
  raiz.innerHTML = html;
  document.body.append(raiz);
  document.body.dataset.tela = nome;
}
