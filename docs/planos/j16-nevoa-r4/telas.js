// telas.js — as telas da Fase 1, em DOM/CSS, por cima da cena da referência.
// Usa as classes do jogo (ilhas-dos-dragoes.css) e só acrescenta o que é novo (alem.css).
// ?tela=abertura | folha-rasgada | pista | cortina | chegada | acampamento | mesa | mesa-dica |
//       mesa-conta | mesa-pronta | mapa (&folha=1|2) | caderno | pausa · ?nivel=
// O HUD de fundo é uma cópia estática do HUD do jogo, com os dados do dragão-coral da Elis.

import { ruido } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { desenharMapa } from '../../../Games/ilhas-dos-dragoes/mapa-tela.js';
import { FOLHAS, centroDoQuadradoDasFolhas, origemDaFolha } from './folhas.js';
import { corDaIlhaDasPegadas, alturaDaIlhaDasPegadas, ILHA_DAS_PEGADAS } from './ilha-das-pegadas.js';
import {
  LUGARES_DA_MESA, dicaDoQuadrado, pedidoDaMesa, quadradoDoLugar, respostasDaConta, textoDaConta,
} from './travessia.js';

const NOVAS = new Set(['nevoa', 'barraca', 'pegada']);
const FIG = nome => (NOVAS.has(nome) ? `./figuras/${nome}.svg` : `/figuras/dragoes/${nome}.svg`);
const RUMOS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
const POR_EXTENSO = { N: 'norte', NE: 'nordeste', L: 'leste', SE: 'sudeste', S: 'sul', SO: 'sudoeste', O: 'oeste', NO: 'noroeste' };
const rumoDe = g => RUMOS[Math.round((((g % 360) + 360) % 360) / 45) % 8];

function hud({ quadrado, onde, pista = '', direcao = 90, acao = '', contaAlem = null } = {}) {
  const poderes = ['pinheiro', 'fogo', 'floco', 'gota', 'cristal', 'vento', 'lua']
    .map((f, i) => `<span class="poder poder--tem${i === 1 ? ' poder--escolhido' : ''}"><img src="${FIG(f)}" alt=""></span>`).join('');
  const i = RUMOS.indexOf(rumoDe(direcao));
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
        ${contaAlem ? `<span data-ref="contador-alem"><img src="${FIG('nevoa')}" alt="">${contaAlem}</span>` : `<span><img src="${FIG('ilha')}" alt="">29 de 29</span>`}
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
    <div class="hud-teclas painel" data-ref="teclas">
      <kbd>W</kbd><kbd>S</kbd> frente e freio · <kbd>A</kbd><kbd>D</kbd> virar<br>
      <kbd>Espaço</kbd> subir · <kbd>Shift</kbd> descer · <kbd>E</kbd> poder · <kbd>F</kbd> foto
    </div>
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

// ---------------------------------------------------------------- o mapa
const GRADE_HTML = '<span></span>'.repeat(64);
const letras = f => `<div class="mapa__letras">${[...FOLHAS[f].colunas].map(l => `<span>${l}</span>`).join('')}</div>
  <div class="mapa__numeros">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<span>${n}</span>`).join('')}</div>`;
const ROSA = `<svg class="mapa__rosa" viewBox="-50 -50 100 100" aria-label="Rosa dos ventos">
  <circle r="44" fill="#fffaf0" stroke="#8a5a2b" stroke-width="3"/>
  <polygon points="0,-40 7,-7 40,0 7,7 0,40 -7,7 -40,0 -7,-7" fill="#c9b48c" stroke="#8a5a2b" stroke-width="2"/>
  <polygon points="0,-40 7,-7 -7,-7" fill="#e8504a"/>
  <text y="-28" text-anchor="middle" font-family="Fredoka One" font-size="15" fill="#e8504a">N</text>
  <text y="38" text-anchor="middle" font-family="Fredoka One" font-size="13" fill="#23405a">S</text>
  <text x="31" y="5" text-anchor="middle" font-family="Fredoka One" font-size="13" fill="#23405a">L</text>
  <text x="-31" y="5" text-anchor="middle" font-family="Fredoka One" font-size="13" fill="#23405a">O</text></svg>`;
const noMapa = (x, z, f) => { const o = origemDaFolha(f); return `left:${((x - o.x) / 16).toFixed(2)}%;top:${((z - o.z) / 16).toFixed(2)}%`; };
const centro = (q) => centroDoQuadradoDasFolhas(q);

/**
 * A folha 2 começa como papel em branco. O que ela pôs na Mesa aparece desenhado: a ilha com o relevo e o mar em
 * volta dela, e a passagem como um risco de névoa na beira. O resto continua papel, e não névoa: papel quer dizer
 * “ninguém desenhou ainda”.
 */
function desenharFolha2(canvas, feitos) {
  const N = canvas.width;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(N, N);
  const I = ILHA_DAS_PEGADAS;
  const o = origemDaFolha(2);
  for (let py = 0; py < N; py += 1) {
    for (let px = 0; px < N; px += 1) {
      const x = o.x + (px + 0.5) * (1600 / N);
      const z = o.z + (py + 0.5) * (1600 / N);
      const grao = 1 + ruido(x / 9, z / 9, 5) * 0.012 + ruido(x / 130, z / 130, 3) * 0.02;
      let rgb = [252, 245, 226].map(c => c * grao);
      if (feitos.includes('pegadas')) {
        const d = Math.hypot(x - I.x, z - I.z) + ruido(x / 40, z / 40, 9) * 14;
        const tinta = Math.max(0, Math.min(1, (I.raio * 1.42 - d) / 40));
        if (tinta > 0) {
          const y = alturaDaIlhaDasPegadas(x, z);
          let cor;
          if (y < 0) {
            const t = Math.min(1, -y / 8);
            cor = [96, 214, 224].map((c, i) => c + ([120, 176, 205][i] - c) * t);
          } else {
            const h = corDaIlhaDasPegadas(x, y, z, 0.3, ruido(x / 9, z / 9, 5));
            const luz = Math.max(0.74, Math.min(1.16, 1 + (alturaDaIlhaDasPegadas(x - 4, z - 4) - y) * 0.05));
            cor = [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(c => c * luz);
          }
          rgb = rgb.map((c, i) => c + (cor[i] - c) * tinta);
        }
      }
      const k = (py * N + px) * 4;
      img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

const marcaDoLugar = (id, classe = '') => {
  const l = LUGARES_DA_MESA.find(v => v.id === id);
  const c = centro(quadradoDoLugar(id));
  return `<div class="mapa__marca mapa__marca--feita ${classe}" style="${noMapa(c.x, c.z, 2)}"><img src="${FIG(l.figura)}" alt="${l.nome}"></div>`;
};

/** A régua da escala, embaixo do mapa: o comprimento dela é o de um quadrado na tela. */
const ESCALA = `<div class="mapa__escala" data-ref="escala"><i></i><span>1 quadrado = 200 metros</span></div>`;

function mesa({ nivel, etapa = 2, clicado = null, modo = 'pedido' }) {
  const feitos = LUGARES_DA_MESA.slice(0, modo === 'pronta' ? 3 : etapa).map(l => l.id);
  const vez = LUGARES_DA_MESA[etapa];
  const certo = vez ? quadradoDoLugar(vez.id) : null;
  const jaPos = modo === 'conta' ? [...feitos, vez.id] : feitos;
  const marcas = jaPos.map(id => marcaDoLugar(id)).join('');
  const pisca = modo === 'pedido' && nivel === 'passeio' ? `<div class="mesa__quadrado mesa__quadrado--pisca" data-ref="quadrado" style="${noMapa(centro(certo).x, centro(certo).z, 2)}"></div>` : '';
  const foco = clicado ? `<div class="mesa__quadrado mesa__quadrado--foco" data-ref="quadrado" style="${noMapa(centro(clicado).x, centro(clicado).z, 2)}"></div>` : '';
  const conta = vez ? textoDaConta(vez.id) : null;
  const legenda = LUGARES_DA_MESA.map((l) => {
    const pronto = jaPos.includes(l.id);
    const agora = !pronto && l.id === vez?.id;
    return `<li class="mesa__item${pronto ? ' mesa__item--pronto' : ''}${agora ? ' mesa__item--vez' : ''}">
      <img src="${FIG(l.figura)}" alt=""><b>${l.nome}</b><span>${pronto ? quadradoDoLugar(l.id) : (agora ? 'agora' : '')}</span></li>`;
  }).join('');
  let pedido;
  if (modo === 'conta') {
    pedido = `<div class="mesa__pedido" data-ref="pedido"><h3>Que distância é essa?</h3><p>${conta.pergunta}</p>
      <div class="mesa__respostas" data-ref="respostas">${respostasDaConta(vez.id).map(r => `<button type="button" class="mesa__resposta">${r} m</button>`).join('')}</div></div>`;
  } else if (modo === 'pronta') {
    pedido = `<div class="mesa__pedido mesa__pedido--pronto" data-ref="pedido"><h3>O mapa começou!</h3>
      <p>Antes era só papel. Agora tem uma ilha, e foi você quem desenhou.</p>
      <p class="mesa__conta">${textoDaConta('pegadas').resumo}</p>
      <button type="button" class="botao-primario">Guardar o mapa</button></div>`;
  } else {
    pedido = `<div class="mesa__pedido" data-ref="pedido"><h3><img src="${FIG(vez.figura)}" alt=""> ${vez.nome}</h3><p>${pedidoDaMesa(vez.id, nivel)}</p></div>
      ${clicado ? `<p class="mesa__dica" data-ref="dica"><img src="${FIG('coruja')}" alt=""> <span>${dicaDoQuadrado(clicado, vez.id, { nivel })}</span></p>` : ''}`;
  }
  return `
  <section class="tela tela--mapa tela--mesa" data-ref="mesa" role="dialog" aria-label="Mesa do Mapa">
    <div class="folha">
      <button class="fechar" type="button" aria-label="Fechar a Mesa do Mapa">✕</button>
      <div class="mapa" data-ref="mapa"><canvas class="mapa__canvas" width="320" height="320" data-feitos="${jaPos.join(',')}"></canvas>
        <div class="mapa__grade">${GRADE_HTML}</div>${letras(2)}<div class="mapa__marcas">${pisca}${foco}${marcas}</div>${ROSA}</div>
      <div class="mapa__lado">
        <h2>Mesa do Mapa</h2>
        <ul class="mesa__legenda" data-ref="legenda">${legenda}</ul>
        ${pedido}
        ${ESCALA}
      </div>
    </div>
  </section>`;
}

const ILHAS_1 = [['ovo', 'Ilha do Ninho', 100], ['cogumelo', 'Floresta dos Cogumelos', 100], ['vulcao', 'Monte Brasa', 100], ['montanha-neve', 'Picos Gelados', 100], ['ilha', 'Lagoa de Cristal', 100], ['deserto', 'Cânion Cantante', 100], ['ilha', 'Ilha Misteriosa', 100], ['nuvem', 'Ilhas do Céu', 100]];
const NOMES_1 = [['Ilha do Ninho', 0, 352], ['Floresta dos Cogumelos', -395, 195], ['Monte Brasa', 25, -225], ['Picos Gelados', 425, -138], ['Lagoa de Cristal', 435, 333], ['Cânion Cantante', -405, -222], ['Ilha Misteriosa', -330, 544]];
function mapa({ folha, voce }) {
  const aqui = voce.x >= 800 ? 2 : 1;
  const abas = [1, 2].map(f => `<button type="button" class="mapa__folha${f === folha ? ' mapa__folha--ativa' : ''}" data-ref="folha-${f}"><b>${FOLHAS[f].colunas[0]}–${FOLHAS[f].colunas[7]}</b> ${f === 1 ? 'Arquipélago' : 'Além da Névoa'}</button>`).join('');
  const marcas = folha === 1
    ? `${NOMES_1.map(([n, x, z]) => `<div class="mapa__nome" style="${noMapa(x, z, 1)}">${n}</div>`).join('')}
       <div class="mapa__marca mapa__marca--feita" style="${noMapa(700, 100, 1)}"><img src="${FIG('nevoa')}" alt="A passagem"></div>`
    : `${['passagem', 'acampamento', 'pegadas'].map(id => marcaDoLugar(id)).join('')}
       <div class="mapa__nome" style="${noMapa(1200, 205, 2)}">Ilha das Pegadas</div>`;
  const seta = aqui === folha ? `<div class="mapa__voce" style="${noMapa(voce.x, voce.z, folha)};transform:translate(-50%,-50%) rotate(${voce.direcao}deg)"></div>` : '';
  const lista = folha === 1
    ? ILHAS_1.map(([f, n, p]) => `<li><img src="${FIG(f)}" alt=""><b>${n}</b><span class="barrinha"><i style="width:${p}%"></i></span></li>`).join('')
    : `<li><img src="${FIG('pegada')}" alt=""><b>Ilha das Pegadas</b><span class="barrinha"><i style="width:8%"></i></span></li>
       ${['Outra ilha', 'Mais uma ilha'].map(() => `<li class="nevoa"><img src="${FIG('nevoa')}" alt=""><b>???</b><span>ainda tem névoa demais</span></li>`).join('')}`;
  const onde = aqui === folha
    ? `Você está no quadrado ${voce.quadrado}, no chão para o ${POR_EXTENSO[rumoDe(voce.direcao)]}.`
    : 'Você não está nesta folha. A passagem é a nuvem na beirada.';
  return `
  <section class="tela tela--mapa" data-ref="tela-mapa">
    <div class="folha">
      <button class="fechar" type="button" aria-label="Fechar o mapa">✕</button>
      <div class="mapa" data-ref="mapa"><canvas class="mapa__canvas" width="320" height="320" ${folha === 2 ? 'data-feitos="passagem,acampamento,pegadas"' : 'data-folha1'}></canvas>
        <div class="mapa__grade">${GRADE_HTML}</div>${letras(folha)}<div class="mapa__marcas">${marcas}${seta}</div>${ROSA}</div>
      <div class="mapa__lado">
        <div class="mapa__folhas" data-ref="folhas" role="tablist" aria-label="Folhas do mapa">${abas}</div>
        <h2>${FOLHAS[folha].nome}</h2>
        <p class="mapa__onde">${onde}</p>
        <ul class="ilhas-lista">${lista}</ul>
        ${ESCALA}
      </div>
    </div>
  </section>`;
}

function folhaRasgada() {
  return `
  <section class="sobreposicao" data-ref="rasgada" role="dialog" aria-modal="true" aria-labelledby="titulo-rasgada">
    <div class="cartao-modal rasgada">
      <h2 id="titulo-rasgada">A metade rasgada</h2>
      <div class="rasgada__mapas" data-ref="mapas">
        <div class="rasgada__folha"><canvas width="320" height="320" data-folha1></canvas></div>
        <div class="rasgada__falta" aria-hidden="true"><span>?</span></div>
      </div>
      <p><b>Coruja:</b> Minha avó desenhou o mapa inteiro. A outra metade sumiu na névoa. Ela dizia: “Quem faz a névoa não é mau. É só quietinho.”</p>
      <div class="acoes-modal"><button type="button" class="botao-primario">Vou procurar a outra metade!</button></div>
    </div>
  </section>`;
}

const cortina = () => `
  <div class="cortina-nevoa cortina-nevoa--ativa" data-ref="cortina" role="status">
    <span class="cortina-nevoa__vulto"></span><span class="cortina-nevoa__vulto"></span><span class="cortina-nevoa__vulto"></span>
    <p data-ref="fala-cortina">Tudo ficou branquinho… e morninho, como um sopro.</p>
  </div>`;

function caderno() {
  const abas = ['Dragões', 'Lugares', 'Bichos', 'Plantas', 'Céu', 'Segredos', 'Ilha Misteriosa', 'Além da Névoa']
    .map(a => `<button type="button" class="aba${a === 'Além da Névoa' ? ' aba--ativa' : ''}">${a}</button>`).join('');
  const cartoes = [['nevoa', 'Névoa do mar', 1], ['bussola', 'A passagem', 0], ['barraca', 'O acampa&shy;mento', 0]]
    .map(([f, n, ativo]) => `<button type="button" class="cartao${ativo ? ' cartao--ativo' : ''}"><span class="retrato"><img class="retrato__svg" src="${FIG(f)}" alt=""></span>${n}</button>`).join('');
  return `
  <section class="tela tela--caderno" data-ref="caderno">
    <div class="folha">
      <button class="fechar" type="button" aria-label="Fechar o caderno">✕</button>
      <section class="pagina pagina--esquerda"><h2>Caderno da Exploradora</h2><div class="abas" data-ref="abas">${abas}</div><div class="cartoes">${cartoes}</div></section>
      <section class="pagina entrada" data-ref="detalhe">
        <div class="entrada__foto"><img class="entrada__svg" src="${FIG('nevoa')}" alt=""></div>
        <h3>Névoa do mar</h3>
        <p>Uma parede branca em cima do mar, que nunca sai do lugar. Por dentro ela é morninha. Que estranho…</p>
        <p class="curiosidade"><b>De verdade: </b>A névoa do mar é uma nuvem encostada na água. Ela nasce quando um ar quente e úmido passa por cima de um mar mais frio.</p>
        <div class="onde-achei"><span class="selo"><img src="${FIG('mapa')}" alt=""> Quadrado H5</span></div>
      </section>
    </div>
  </section>`;
}

const linha = (rotulo, pills) => `<div class="linha-opcao"><span class="linha-opcao__rotulo">${rotulo}</span><div class="grupo-pills">${pills.map(([t, a]) => `<button type="button" class="pill-opcao${a ? ' pill-opcao--ativo' : ''}" ${a ? 'aria-pressed="true"' : ''}>${t}</button>`).join('')}</div></div>`;
const pausa = () => `
  <section class="sobreposicao" data-ref="pausa" role="dialog" aria-modal="true" aria-labelledby="titulo-pausa">
    <div class="cartao-modal cartao-modal--pausa">
      <h2 id="titulo-pausa">Jogo pausado</h2>
      <div class="opcoes-pausa">
        ${linha('Nível', [['Passeio'], ['Aventura'], ['Desafio', 1]])}
        ${linha('Qualidade', [['Automática'], ['Leve'], ['Normal'], ['Bonito', 1]])}
        ${linha('Mais opções', [['🔊 Som: ligado'], ['Movimento reduzido: não'], ['Mostrar teclas: sim']])}
        <div class="linha-opcao" data-ref="linha-voltar"><span class="linha-opcao__rotulo">Além da névoa</span><div class="grupo-pills"><button type="button" class="pill-opcao" data-ref="voltar-ninho">Voltar para o Ninho</button></div></div>
        ${linha('Seu mundo', [['Guardar uma cópia'], ['Abrir uma cópia']])}
      </div>
      <div class="acoes-modal"><button class="botao-primario" type="button">Continuar</button><a class="aviso-botao" href="#">← Início</a></div>
    </div>
  </section>`;

const PISTA_PASSAGEM = {
  passeio: 'A passagem fica a leste, no meio do mar. Siga a seta até a parede branca!',
  aventura: 'A passagem fica a leste, no quadrado H5.',
  desafio: 'A passagem fica no quadrado H5.',
};
const TELAS = {
  abertura: { fazer: () => balao('coruja', 'Coruja', 'Elis, venha ver uma coisa. Olhe a beirada deste mapa… ele está rasgado!', ['Ver o mapa']) },
  'folha-rasgada': { fazer: folhaRasgada },
  pista: { fazer: () => '', pista: d => PISTA_PASSAGEM[d.nivel] },
  cortina: { fazer: cortina, semHud: true },
  chegada: { fazer: () => '', pista: () => 'Uma ilha que não está em mapa nenhum! Pouse na praia, perto da barraca.', conta: '2 de 3' },
  acampamento: { fazer: () => balao('pinheiro', 'Dragão-folha', 'Cheguei antes e armei a barraca! E olhe só: tem uma mesa com papel em branco. Vamos desenhar a metade que falta?', ['Vamos!', 'Agora não']), conta: '3 de 3', acao: '' },
  mesa: { fazer: d => mesa(d) },
  'mesa-dica': { fazer: d => mesa({ ...d, clicado: 'K4' }) },
  'mesa-conta': { fazer: d => mesa({ ...d, modo: 'conta' }) },
  'mesa-pronta': { fazer: d => mesa({ ...d, modo: 'pronta' }) },
  mapa: { fazer: mapa },
  caderno: { fazer: caderno, semHud: true },
  pausa: { fazer: pausa, conta: '3 de 3' },
};

/** Põe a tela `nome` por cima da cena. Marca document.body.dataset.tela para a captura. */
export function montarTela(nome, dados = {}) {
  const t = TELAS[nome];
  if (!t) return;
  const d = { nivel: 'desafio', ...dados, voce: { ...dados.voce, quadrado: dados.quadrado } };
  const raiz = document.createElement('div');
  raiz.className = 'telas-referencia';
  raiz.innerHTML = (t.semHud ? '' : hud({ ...d, pista: t.pista?.(d) ?? '', contaAlem: t.conta, acao: t.acao })) + t.fazer(d);
  document.body.append(raiz);
  for (const c of raiz.querySelectorAll('canvas[data-feitos]')) desenharFolha2(c, c.dataset.feitos.split(','));
  for (const c of raiz.querySelectorAll('canvas[data-folha1]')) desenharMapa(c);
  document.body.dataset.tela = nome;
}
