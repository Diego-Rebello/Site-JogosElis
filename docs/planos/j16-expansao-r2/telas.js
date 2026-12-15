// telas.js — as telas novas da Parte 2, em DOM/CSS, por cima da cena da referência.
// Usa as classes do jogo (ilhas-dos-dragoes.css) e só acrescenta o que é novo (parte2.css).
// ?tela=profundimetro | quem-come-quem | pergunta-sol | lua-cheia | termometro-frio
// ?nivel=passeio | aventura | desafio
//
// O HUD de fundo é o mesmo da R1 (cópia estática do HUD do jogo com os dados da Elis em 2026-12-13).

import { CADEIA, CADEIA_DESAFIO, FAIXA_DOS_CORAIS, LUGARES_DO_FRIO, TEMPERATURA_DA_CASINHA, proximaLuaCheia } from './ilha-parte2.js';

// As figuras do jogo (public/figuras/dragoes) e as 5 novas desta pasta (figuras/LICENCA.txt).
const NOVAS = new Set(['sol', 'gafanhoto', 'calango', 'gaviao', 'tartaruga']);
const FIG = nome => (NOVAS.has(nome) ? `./figuras/${nome}.svg` : `/figuras/dragoes/${nome}.svg`);

const PISTAS = {
  profundimetro: 'Mergulhe perto das bolhas e olhe o profundímetro. Os corais gostam de 2 a 6 metros.',
  'quem-come-quem': 'A ilha está quieta. Abra o caderno em “Quem come quem”.',
  'pergunta-sol': '',
  'lua-cheia': '',
  'termometro-frio': 'Meça o frio em cada lugar, de dia e de noite. Onde o ovo do gelo vai ficar?',
};

function hud(tela, quadrado = 'C7') {
  const poderes = [['pinheiro', 0], ['fogo', 0], ['floco', 0], ['gota', 1], ['cristal', 0], ['vento', 0], ['lua', 0]]
    .map(([f, escolhido]) => `<span class="poder poder--tem${escolhido ? ' poder--escolhido' : ''}"><img src="${FIG(f)}" alt=""></span>`).join('');
  const rumos = [['NO', 22, 1], ['N', 50, 0], ['NE', 78, 1]]
    .map(([r, x, meio]) => `<span class="bussola__rumo${meio ? ' bussola__rumo--meio' : ''}" style="left:${x}%">${r}</span>`).join('');
  const pista = PISTAS[tela];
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
        <span data-ref="contador-ilha"><img src="${FIG('ilha')}" alt="">13 de 26</span>
      </div>
    </section>
    <div class="bussola painel"><div class="bussola__faixa">${rumos}</div></div>
    <div class="onde painel">Quadrado <b>${quadrado}</b> · Ilha Misteriosa</div>
    <div class="hud-botoes" data-ref="botoes">
      <button class="botao-redondo painel" type="button"><img src="${FIG('mapa')}" alt=""><kbd>M</kbd></button>
      <button class="botao-redondo painel" type="button"><img src="${FIG('caderno')}" alt=""><kbd>C</kbd></button>
      <button class="botao-redondo painel" type="button"><img src="${FIG('pausa')}" alt=""><kbd>P</kbd></button>
    </div>
    ${pista ? `<div class="hud-pista painel" data-ref="pista"><img src="${FIG('coruja')}" alt=""><p><strong>Pista da Coruja:</strong> ${pista}</p></div>` : ''}
    <div class="hud-teclas painel" data-ref="teclas">
      <kbd>W</kbd><kbd>S</kbd> frente e freio · <kbd>A</kbd><kbd>D</kbd> virar<br>
      <kbd>Espaço</kbd> subir · <kbd>Shift</kbd> descer · <kbd>E</kbd> poder
    </div>
  </div>`;
}

// ---- Profundímetro (cap. 4): no lugar do termômetro, a mesma caixa. O 0 fica em cima (a superfície). ----
const FUNDO_DA_ESCALA = 10; // m

function profundimetro({ nivel, profundidade = 0 }) {
  const faixa = FAIXA_DOS_CORAIS[nivel] ?? FAIXA_DOS_CORAIS.aventura;
  const comCor = nivel === 'passeio';
  const pct = m => (Math.min(FUNDO_DA_ESCALA, Math.max(0, m)) / FUNDO_DA_ESCALA) * 100;
  const certo = profundidade >= faixa[0] && profundidade <= faixa[1];
  const cor = comCor ? (certo ? '#3fae5a' : (profundidade < faixa[0] ? '#f0b429' : '#3a5fb0')) : '#1d6f93';
  const marcas = [0, 2, 4, 6, 8, 10].map(m => `<span class="profundimetro__marca" style="top:${pct(m)}%">${m}</span>`).join('');
  const banda = comCor ? `<span class="profundimetro__faixa" style="top:${pct(faixa[0])}%;height:${pct(faixa[1]) - pct(faixa[0])}%"></span>` : '';
  const leitura = profundidade.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `
  <aside class="termometro profundimetro painel" data-ref="profundimetro" aria-label="Profundímetro: ${leitura} metros">
    <div class="termometro__titulo">Profundidade</div>
    <div class="profundimetro__corpo">
      <div class="profundimetro__agua">
        ${banda}
        <span class="profundimetro__superficie"></span>
        <span class="profundimetro__ponteiro" style="top:${pct(profundidade)}%;background:${cor}"></span>
      </div>
      <div class="profundimetro__escala">${marcas}</div>
    </div>
    <div class="termometro__leitura" style="${comCor ? `color:${cor}` : ''}">${leitura} m</div>
    <div class="termometro__onde">${profundidade > 0 ? 'até o fundo, aqui' : 'mergulhe para medir'}</div>
    <div class="termometro__alvo">Os corais:<br><b>${faixa[0]} a ${faixa[1]} m</b></div>
  </aside>`;
}

// ---- Termômetro do frio (cap. 6): a mesma caixa do cap. 1, escala de −10 a 40 °C, e as leituras anotadas ----
function termometroFrio({ nivel, temperatura = TEMPERATURA_DA_CASINHA }) {
  const ESC = [-10, 40];
  const pct = t => ((t - ESC[0]) / (ESC[1] - ESC[0])) * 100;
  const comCor = nivel === 'passeio';
  const cor = comCor ? (temperatura <= 6 ? '#4a90d9' : '#f08a24') : '#e8504a';
  const marcas = [-10, 0, 10, 20, 30, 40].map(t => `<span class="termometro__marca" style="bottom:${pct(t)}%">${t}</span>`).join('');
  const lugares = nivel === 'passeio' ? LUGARES_DO_FRIO.filter(l => l.id === 'praia' || l.id === 'sul') : LUGARES_DO_FRIO;
  const comNoite = nivel !== 'passeio';
  const linhas = lugares.map(l => `<tr><th>${l.nome}</th><td>${l.dia}</td>${comNoite ? `<td>${l.noite}</td>` : ''}</tr>`).join('');
  return `
  <aside class="termometro painel" data-ref="termometro" aria-label="Termômetro: ${temperatura} graus">
    <div class="termometro__titulo">Termômetro</div>
    <div class="termometro__corpo">
      <div class="termometro__tubo"><span class="termometro__liquido" style="height:${pct(temperatura)}%;background:${cor}"></span></div>
      <span class="termometro__bulbo" style="background:${cor}"></span>
      <div class="termometro__escala">${marcas}</div>
    </div>
    <div class="termometro__leitura" style="${comCor ? `color:${cor}` : ''}">${temperatura} °C</div>
    <div class="termometro__onde">dentro da casinha</div>
    <div class="termometro__alvo">O ovo do gelo:<br><b>uns 4 °C</b></div>
  </aside>
  <aside class="anotacoes painel" data-ref="anotacoes">
    <div class="anotacoes__titulo">O que eu medi (°C)</div>
    <table class="anotacoes__tabela">
      <thead><tr><th></th><th>dia</th>${comNoite ? '<th>noite</th>' : ''}</tr></thead>
      <tbody>${linhas}</tbody>
    </table>
  </aside>`;
}

// ---- Caderno: “Quem come quem” (cap. 5) ----
const ROTULO = { sol: 'Sol', capim: 'capim', gafanhoto: 'gafanhoto', calango: 'calango', gaviao: 'gavião', flor: 'flor', 'beija-flor': 'beija-flor' };
const FIGURA = { sol: 'sol', capim: 'erva', gafanhoto: 'gafanhoto', calango: 'calango', gaviao: 'gaviao', flor: 'flor' }; // o beija-flor usa o retrato do caderno (o jogo já tem)

function filaDaCadeia(lista, descobertos, { pequena = false } = {}) {
  return `<ol class="cadeia${pequena ? ' cadeia--pequena' : ''}">${lista.map((id, i) => {
    const tem = descobertos.includes(id);
    const seta = i < lista.length - 1 ? '<span class="cadeia__seta" aria-hidden="true">→</span>' : '';
    return `<li class="cadeia__elo${tem ? '' : ' cadeia__elo--vazio'}">
      ${tem ? `<img src="${FIG(FIGURA[id])}" alt="">` : '<span class="cadeia__interrogacao">?</span>'}
      <span class="cadeia__nome">${tem ? ROTULO[id] : (i === descobertos.length ? 'quem come?' : '')}</span>
    </li>${seta}`;
  }).join('')}</ol>`;
}

function quemComeQuem({ nivel }) {
  const descobertos = ['sol', 'capim', 'gafanhoto'];
  const desafio = nivel === 'desafio';
  const opcoes = nivel === 'passeio'
    ? `<div class="cadeia-opcoes"><p>Quem come gafanhoto?</p>${['calango', 'tartaruga', 'gaviao'].map(id => `<button type="button" class="cadeia-opcao"><img src="${FIG(id)}" alt=""><span>${id === 'tartaruga' ? 'tartaruga' : ROTULO[id]}</span></button>`).join('')}</div>`
    : '';
  return `
  <section class="tela tela--caderno" data-ref="caderno">
    <div class="folha">
      <button class="fechar" type="button" aria-label="Fechar o caderno">✕</button>
      <section class="pagina pagina--esquerda pagina--cadeia">
        <h2>Quem come quem</h2>
        <p class="cadeia-lead">A seta quer dizer <b>“serve de comida para”</b>. Cada um ganha a energia de quem ele come, e tudo começa no Sol.</p>
        ${filaDaCadeia(CADEIA, descobertos)}
        ${desafio ? `<h3 class="cadeia-sub">Outra fila</h3>${filaDaCadeia(CADEIA_DESAFIO, ['sol', 'flor'], { pequena: true })}` : ''}
        ${opcoes}
      </section>
      <section class="pagina entrada" data-ref="detalhe">
        <div class="entrada__foto"><img class="cadeia-foto" src="${FIG('gafanhoto')}" alt=""></div>
        <h3>Gafanhoto</h3>
        <p>Come capim e folhas. Pula longe com as pernas de trás, que são compridas e fortes.</p>
        <p class="curiosidade"><b>De verdade: </b>as plantas usam a luz do Sol para fazer o próprio alimento. Quem come planta ganha um pouco dessa energia, e quem come esse bicho também.</p>
        <div class="onde-achei"><span class="selo"><img src="${FIG('ilha')}" alt=""> Campo do Ninho</span><span class="selo"><img src="${FIG('mapa')}" alt=""> Quadrado E6</span></div>
      </section>
    </div>
  </section>`;
}

// ---- A pergunta da Coruja (cap. 5): 3 respostas, no lugar do balão de conversa ----
function perguntaSol() {
  const resp = [['sol', 'Do Sol'], ['gota', 'Da chuva'], ['ilha', 'Da terra']];
  return `
  <div class="hud-coruja-conversa painel conversa-amigo pergunta" data-ref="balao" role="dialog" aria-label="Pergunta da Coruja">
    <img src="${FIG('coruja')}" alt="">
    <div class="hud-coruja-conversa__corpo">
      <p><b>Coruja:</b> O capim não come nada… Então de onde ele tira energia para crescer?</p>
      <div class="pergunta__botoes">${resp.map(([f, t]) => `<button type="button" class="aviso-botao pergunta__botao"><img src="${FIG(f)}" alt="">${t}</button>`).join('')}</div>
    </div>
  </div>`;
}

// ---- A Lua cheia (cap. 7): a faixa de 8 dias do calendário e a pergunta do dragão-lua ----
function svgFase(f) {
  const disco = '<circle cx="32" cy="32" r="26" fill="#21294b" stroke="#8da0d8" stroke-width="2.5"/>';
  const luz = ['', '<path d="M 32 7 A 25 25 0 0 0 32 57 Z" fill="#fff0b3"/>', '<circle cx="32" cy="32" r="25" fill="#fff0b3"/>', '<path d="M 32 7 A 25 25 0 0 1 32 57 Z" fill="#fff0b3"/>'][f];
  return `<svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">${disco}${luz}</svg>`;
}
const faseDoDia = d => (Math.floor((d - 1) / 2) + 2) % 4;

function luaCheia({ nivel, hoje = 12 }) {
  const dias = Array.from({ length: 8 }, (_, i) => hoje + i);
  const cheia = proximaLuaCheia(hoje);
  const passeio = nivel === 'passeio';
  const desafio = nivel === 'desafio';
  // Desafio: ela parte de uma Lua anotada em outro dia (a última cheia, 8 dias antes da próxima)
  const anotada = cheia - 8;
  const dica = desafio
    ? `No caderno: Lua cheia no dia ${anotada}. Cada fase dura 2 dias.`
    : 'Cada fase da Lua dura 2 dias.';
  const faixa = dias.map((d) => {
    const f = faseDoDia(d);
    const mostra = !desafio;
    const marca = passeio && d === cheia;
    return `<li class="faixa-lua__dia${d === hoje ? ' faixa-lua__dia--hoje' : ''}${marca ? ' faixa-lua__dia--cheia' : ''}">
      <span class="faixa-lua__num">${d === hoje ? 'hoje' : `dia ${d}`}</span>
      ${mostra ? svgFase(f) : '<span class="faixa-lua__vazio">?</span>'}
    </li>`;
  }).join('');
  const opcoes = [cheia - 3, cheia, cheia + 4];
  return `
  <section class="faixa-lua painel" data-ref="faixa-lua" aria-label="As próximas noites">
    <h3 class="faixa-lua__titulo">Calendário da Lua · hoje é o dia ${hoje}</h3>
    <ol class="faixa-lua__dias">${faixa}</ol>
  </section>
  <div class="hud-coruja-conversa painel conversa-amigo pergunta" data-ref="balao" role="dialog" aria-label="Pergunta do dragão-lua">
    <img src="${FIG('lua')}" alt="">
    <div class="hud-coruja-conversa__corpo">
      <p><b>Dragão-lua:</b> O meu ovo só choca em noite de Lua cheia. Em que dia vai ser? <small>${dica}</small></p>
      <div class="pergunta__botoes">${opcoes.map(d => `<button type="button" class="aviso-botao pergunta__botao">Dia ${d}</button>`).join('')}</div>
    </div>
  </div>`;
}

const TELAS = {
  profundimetro, 'quem-come-quem': quemComeQuem, 'pergunta-sol': perguntaSol, 'lua-cheia': luaCheia,
  'termometro-frio': termometroFrio,
};

/** Põe a tela `nome` por cima da cena. Marca document.body.dataset.tela para a captura. */
export function montarTela(nome, dados = {}) {
  const fazer = TELAS[nome];
  if (!fazer) return;
  const nivel = dados.nivel ?? 'aventura';
  const cheia = nome === 'quem-come-quem';
  const html = (cheia ? '' : hud(nome, dados.quadrado)) + fazer({ ...dados, nivel });
  const raiz = document.createElement('div');
  raiz.className = 'telas-referencia';
  raiz.innerHTML = html;
  document.body.append(raiz);
  document.body.dataset.tela = nome;
}
