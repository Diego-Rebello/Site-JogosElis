// telas.js — as telas novas da Parte 3, em DOM/CSS, por cima da cena da referência.
// Usa as classes do jogo (ilhas-dos-dragoes.css) e só acrescenta o que é novo (parte3.css).
// ?tela=licao | bando | festa-noite | cartao-final | passeios | pedido | foto
// ?nivel=passeio | aventura | desafio · ?licao=1|2|3
//
// O HUD de fundo é uma cópia estática do HUD do jogo com os dados do dragão-coral da Elis.
// Os nomes dos filhotes são EXEMPLOS: Faísca e Neblina são os que ela deu (jogo salvo de
// 2026-12-16); os outros 5 ela ainda vai dar. O jogo usa os nomes do jogo salvo.

import { ENTRADA_POR_ID } from '../../../Games/ilhas-dos-dragoes/dados.js';
import { ORDEM_DOS_FILHOTES, PRIMEIRO_PODER } from './ilha-parte3.js';

const FIG = nome => `/figuras/dragoes/${nome}.svg`;
export const FIGURA_DA_ESPECIE = Object.freeze({
  brasa: 'fogo', nuvem: 'nuvem', folha: 'pinheiro', agua: 'gota', cristal: 'cristal', gelo: 'floco', lua: 'lua',
});
const NOME_DO_AMIGO = {
  brasa: 'Dragão-brasa', nuvem: 'Dragão-nuvem', folha: 'Dragão-folha', agua: 'Dragão-d’água',
  cristal: 'Dragão-cristal', gelo: 'Dragão-gelo', lua: 'Dragão-lua',
};
const NOMES = { brasa: 'Faísca', nuvem: 'Neblina', folha: 'Broto', agua: 'Marola', cristal: 'Brilhante', gelo: 'Pingo', lua: 'Sonequinha' };
const DIA_QUE_CHOCOU = { brasa: 27, nuvem: 27, folha: 33, agua: 38, cristal: 41, gelo: 45, lua: 49 };
const corCss = n => `#${n.toString(16).padStart(6, '0')}`;

/** A bolinha do filhote: a figura da espécie num círculo da cor do primeiro poder dele. */
function chip(esp, tamanho = 40) {
  return `<span class="chip-filhote" style="--cor:${corCss(PRIMEIRO_PODER[esp].cor)};--tam:${tamanho}px"><img src="${FIG(FIGURA_DA_ESPECIE[esp])}" alt=""></span>`;
}

const RUMOS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
const POR_EXTENSO = { N: 'norte', NE: 'nordeste', L: 'leste', SE: 'sudeste', S: 'sul', SO: 'sudoeste', O: 'oeste', NO: 'noroeste' };

function hud({ quadrado = 'C7', onde = 'Ilha Misteriosa', pista = '', teclaFoto = true, rumo = 'N' } = {}) {
  const poderes = [['pinheiro', 0], ['fogo', 1], ['floco', 0], ['gota', 0], ['cristal', 0], ['vento', 0], ['lua', 0]]
    .map(([f, escolhido]) => `<span class="poder poder--tem${escolhido ? ' poder--escolhido' : ''}"><img src="${FIG(f)}" alt=""></span>`).join('');
  const i = Math.max(0, RUMOS.indexOf(rumo));
  const rumos = [[RUMOS[(i + 7) % 8], 22, 1], [rumo, 50, 0], [RUMOS[(i + 1) % 8], 78, 1]]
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
        <span data-ref="contador-ilha"><img src="${FIG('ilha')}" alt="">27 de 29</span>
      </div>
    </section>
    <div class="bussola painel"><div class="bussola__faixa">${rumos}</div></div>
    <div class="onde painel">Quadrado <b>${quadrado}</b> · ${onde}</div>
    <div class="hud-botoes" data-ref="botoes">
      <button class="botao-redondo painel" type="button"><img src="${FIG('mapa')}" alt=""><kbd>M</kbd></button>
      <button class="botao-redondo painel" type="button"><img src="${FIG('caderno')}" alt=""><kbd>C</kbd></button>
      <button class="botao-redondo painel" type="button"><img src="${FIG('pausa')}" alt=""><kbd>P</kbd></button>
    </div>
    ${pista ? `<div class="hud-pista painel" data-ref="pista"><img src="${FIG('coruja')}" alt=""><p><strong>Pista da Coruja:</strong> ${pista}</p></div>` : ''}
    <div class="hud-teclas painel" data-ref="teclas">
      <kbd>W</kbd><kbd>S</kbd> frente e freio · <kbd>A</kbd><kbd>D</kbd> virar<br>
      <kbd>Espaço</kbd> subir · <kbd>Shift</kbd> descer · <kbd>E</kbd> poder${teclaFoto ? ' · <kbd>F</kbd> foto' : ''}
    </div>
  </div>`;
}

// ---- Escola de voo: o painel da fila (no lugar do termômetro) e a pista de cada lição ----
const LICOES = {
  1: { titulo: 'Decolar e pousar', anel: 'o anel sobre o mar' },
  2: { titulo: 'Subir e descer', anel: 'os anéis da escada' },
  3: { titulo: 'Curvas', anel: 'os anéis da volta na ilha' },
};

function pistaDaLicao(licao, nivel, proximo = 'NO') {
  if (licao === 1) {
    return nivel === 'desafio'
      ? 'Passe pelo anel sobre o mar e pouse no círculo de areia clara. Ele é pequeno: chegue devagar, segurando Shift.'
      : 'Passe pelo anel sobre o mar e pouse no círculo de areia clara. Os filhotes copiam você!';
  }
  if (licao === 2) {
    return nivel === 'passeio'
      ? 'Suba e desça pelos 3 anéis em volta da cratera. Siga a seta!'
      : 'Suba e desça pelos anéis em volta da cratera. Faltam 2.';
  }
  return nivel === 'desafio'
    ? `Dê a volta na ilha pelos anéis. O próximo fica a ${POR_EXTENSO[proximo]}.`
    : 'Dê a volta na ilha pelos anéis e pouse no círculo. Faltam 3.';
}

function licao({ nivel, licao: n = 1 }) {
  const estado = {
    1: { brasa: 'pousou', nuvem: 'pousou', folha: 'pousou', agua: 'voando', cristal: 'voando', gelo: 'voando', lua: 'voando' },
    2: { brasa: 'voando', nuvem: 'voando', folha: 'voando', agua: 'voando', cristal: 'voando', gelo: 'voando', lua: 'voando' },
    3: { brasa: 'voando', nuvem: 'voando', folha: 'voando', agua: 'voando', cristal: 'voando', gelo: 'voando', lua: 'cochilando' },
  }[n];
  const ROTULO = { pousou: 'pousou!', voando: 'voando', cochilando: 'cochilando…' };
  const linhas = ORDEM_DOS_FILHOTES.map(esp => `
    <li class="escola__filhote escola__filhote--${estado[esp]}">${chip(esp, 32)}<span class="escola__nome">${NOMES[esp]}</span>
      <span class="escola__estado">${ROTULO[estado[esp]]}</span></li>`).join('');
  return `
  <aside class="escola painel" data-ref="escola" aria-label="Escola de voo">
    <div class="escola__titulo">Escola de voo</div>
    <div class="escola__licao">Lição ${n} de 3 · ${LICOES[n].titulo}</div>
    <ol class="escola__fila">${linhas}</ol>
  </aside>`;
}

// ---- O grande voo: quem está no bando e a fala de um filhote ----
function bando() {
  const cabecas = ORDEM_DOS_FILHOTES.map(esp => chip(esp, 30)).join('');
  return `
  <aside class="bando painel" data-ref="bando" aria-label="O bando">
    <div class="bando__titulo">O bando</div>
    <div class="bando__cabecas">${cabecas}</div>
    <div class="bando__conta">7 de 7 juntos</div>
  </aside>
  <div class="hud-coruja-conversa painel" data-ref="fala" role="status">
    <img src="${FIG('fogo')}" alt="">
    <div class="hud-coruja-conversa__corpo">
      <p><b>Faísca:</b> Devagar, a gente ainda é pequeno! A Rajada é rápida demais para nós.</p>
      <button class="aviso-botao" type="button">Entendi!</button>
    </div>
  </div>`;
}

function pistaDoBando(nivel) {
  if (nivel === 'passeio') return 'Leve o bando até o Santuário do Ninho. Siga a seta!';
  if (nivel === 'aventura') return 'Leve o bando até o Santuário: quadrado D6, a nordeste.';
  return 'Leve o bando até o Santuário, no quadrado D6.';
}

// ---- Chegou de dia: os pais pedem para esperar a noite (F7) ----
function festaNoite() {
  return `
  <div class="hud-coruja-conversa painel conversa-amigo" data-ref="balao" role="dialog" aria-label="O dragão-brasa">
    <img src="${FIG('fogo')}" alt="">
    <div class="hud-coruja-conversa__corpo">
      <p><b>Dragão-brasa:</b> Que voo lindo! Hoje tem Festa dos Filhotes, mas festa é quando escurecer.</p>
      <div class="conversa-amigo__botoes">
        <button type="button" class="aviso-botao aviso-botao--foco">Dormir até a noite</button>
        <button type="button" class="aviso-botao">Agora não</button>
      </div>
    </div>
  </div>`;
}

// ---- O cartão final (F8), na mesma moldura do cartão do Festival ----
function cartaoFinal() {
  const filhotes = ORDEM_DOS_FILHOTES.map(esp => `
    <li class="final__filhote">${chip(esp, 56)}<b>${NOMES[esp]}</b><small>dia ${DIA_QUE_CHOCOU[esp]}</small></li>`).join('');
  return `
  <section class="sobreposicao" data-ref="cartao-final" role="dialog" aria-modal="true" aria-labelledby="titulo-final">
    <div class="cartao-modal cartao-modal--festival cartao-modal--ilha">
      <div class="festival-estrelas" aria-hidden="true">
        <img src="${FIG('estrela')}" alt=""><img src="${FIG('ilha')}" alt=""><img src="${FIG('estrela')}" alt="">
      </div>
      <h2 id="titulo-final">Ilha Misteriosa</h2>
      <p>dragão-coral e Elis trouxeram a vida para a ilha nova, e os 7 filhotes aprenderam a voar!</p>
      <ol class="final__filhotes">${filhotes}</ol>
      <div class="festival-resumo">
        <div class="festival-dado"><span class="festival-dado__rotulo">Dias na ilha</span><strong>31</strong></div>
        <div class="festival-dado"><span class="festival-dado__rotulo">No caderno</span><strong>29 de 29</strong></div>
        <div class="festival-dado"><span class="festival-dado__rotulo">Tempo de jogo</span><strong>9 h 40 min</strong></div>
      </div>
      <div class="acoes-modal">
        <button class="aviso-botao" type="button"><img src="${FIG('brilho')}" alt=""> Tirar foto <kbd>F</kbd></button>
        <button class="botao-primario" type="button">Continuar explorando</button>
      </div>
    </div>
  </section>`;
}

// ---- A página “Passeios” do caderno (F10): os carimbos de cada filhote ----
const CARIMBOS = {
  brasa: ['pinguim', 'besouro-bombardeiro', 'coral'], nuvem: ['arvore-oca'], folha: [], agua: ['foca', 'circulo-de-cogumelos'],
  cristal: [], gelo: ['tatu-bola'], lua: [],
};
function passeios() {
  const linhas = ORDEM_DOS_FILHOTES.map((esp) => {
    const feitos = CARIMBOS[esp].map(id => {
      const e = ENTRADA_POR_ID[id];
      return `<span class="carimbo" title="${e.nome}"><img src="${FIG(e.figura)}" alt=""><small>${e.nome}</small></span>`;
    }).join('');
    const vazios = Array.from({ length: Math.max(0, 4 - CARIMBOS[esp].length) }, () => '<span class="carimbo carimbo--vazio"></span>').join('');
    return `<li class="passeios__linha">${chip(esp, 40)}<b class="passeios__nome">${NOMES[esp]}</b><span class="passeios__carimbos">${feitos}${vazios}</span></li>`;
  }).join('');
  const e = ENTRADA_POR_ID.pinguim;
  return `
  <section class="tela tela--caderno" data-ref="caderno">
    <div class="folha">
      <button class="fechar" type="button" aria-label="Fechar o caderno">✕</button>
      <section class="pagina pagina--esquerda pagina--passeios">
        <h2>Passeios</h2>
        <p class="passeios__lead">Cada manhã, um filhote pede um passeio. Levou, ganhou um carimbo!</p>
        <ol class="passeios__lista">${linhas}</ol>
      </section>
      <section class="pagina entrada" data-ref="detalhe">
        <div class="entrada__foto"><span class="carimbo carimbo--grande"><img src="${FIG(e.figura)}" alt=""></span></div>
        <h3>Faísca viu o ${e.nome.toLowerCase()}!</h3>
        <p>No dia 52, vocês voaram juntos até a Geleira. A Faísca soltou uma faisquinha de alegria, e o pinguim nem ligou.</p>
        <p class="curiosidade"><b>Pedido de hoje: </b>Neblina quer ver o ipê-amarelo.</p>
        <div class="onde-achei"><span class="selo"><img src="${FIG('ilha')}" alt=""> Picos Gelados</span><span class="selo"><img src="${FIG('mapa')}" alt=""> Quadrado G3</span></div>
      </section>
    </div>
  </section>`;
}

// ---- O pedido do dia, no balão do filhote no Santuário (F9, F10) ----
function pedido({ nivel }) {
  const onde = {
    passeio: 'Ele mora na Geleira. A seta mostra o caminho!',
    aventura: 'Ele mora no quadrado G3, a nordeste daqui.',
    desafio: 'Ele mora no quadrado G3.',
  }[nivel] ?? 'Ele mora no quadrado G3.';
  return `
  <div class="hud-coruja-conversa painel conversa-amigo" data-ref="balao" role="dialog" aria-label="A Faísca">
    ${chip('brasa', 64)}
    <div class="hud-coruja-conversa__corpo">
      <p><b>Faísca:</b> Quero ver um pinguim! ${onde}</p>
      <div class="conversa-amigo__botoes">
        <button type="button" class="aviso-botao aviso-botao--foco">Vamos passear!</button>
        <button type="button" class="aviso-botao">Agora não</button>
      </div>
    </div>
  </div>`;
}

// ---- A foto (F11): o clarão e o aviso; a interface some no quadro salvo e volta logo depois ----
function foto() {
  return `
  <div class="clarao-foto" data-ref="clarao" aria-hidden="true"></div>
  <div class="aviso-foto painel" data-ref="aviso-foto" role="status"><img src="${FIG('brilho')}" alt=""> Foto salva! Está na pasta Downloads.</div>`;
}

const TELAS = {
  licao: { fazer: licao, pista: d => pistaDaLicao(d.licao, d.nivel, d.rumoDoProximo) },
  bando: { fazer: bando, pista: d => pistaDoBando(d.nivel) },
  'festa-noite': { fazer: festaNoite },
  'cartao-final': { fazer: cartaoFinal, semHud: true },
  passeios: { fazer: passeios, semHud: true },
  pedido: { fazer: pedido, pista: () => 'Pedido do dia: a Faísca quer ver um pinguim.' },
  foto: { fazer: foto, pista: () => 'Os 7 filhotes nasceram e voam! Peça um passeio a um deles no Santuário.' },
};

/** Põe a tela `nome` por cima da cena. Marca document.body.dataset.tela para a captura. */
export function montarTela(nome, dados = {}) {
  const t = TELAS[nome];
  if (!t) return;
  const d = { nivel: 'desafio', licao: 1, ...dados };
  const pistaDaTela = t.pista ? t.pista(d) : '';
  const comBalao = ['bando', 'festa-noite', 'pedido'].includes(nome);
  const html = (t.semHud ? '' : hud({ ...d, pista: comBalao ? '' : pistaDaTela })) + t.fazer(d);
  const raiz = document.createElement('div');
  raiz.className = 'telas-referencia';
  raiz.innerHTML = html;
  document.body.append(raiz);
  document.body.dataset.tela = nome;
}
