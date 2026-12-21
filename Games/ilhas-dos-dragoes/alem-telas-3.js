// alem-telas-3.js — telas da Fase 3 (“Jardim Gigante”): dança das abelhas, fração, HUD e página do caderno.

import { tocar } from '../../shared/sons.js';
import { CORES_FLORES } from './jardim-gigante.js';
import {
  anguloDaDanca, estadoJardim, florAlvoAtualDanca, fracaoDoJardim, perguntaFracaoPendente, posicaoNaDanca,
  rumoDoSol, tempoDaDanca, tentarRespostaFracao,
} from './alem-fase3.js';

const FIG = nome => `/figuras/dragoes/${nome}.svg`;
const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, cls = '', texto = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (texto) n.textContent = texto;
  return n;
}

function svgEl(tag, attrs = {}, texto = '') {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (texto) n.textContent = texto;
  return n;
}

const segundosPorExtenso = s => `${s.toFixed(1).replace('.', ',')} s`;

/** O desenho da dança. `svg.mover(t)` põe a abelha no instante `t`; parado, ela fica no meio do requebrado. */
function criarSvgDanca({ angulo = 0, tempoSeg = 1, rumoSolGraus = 90, comRosa = false, comMetros = true } = {}) {
  const svg = svgEl('svg', { viewBox: '0 0 620 300', role: 'img' });
  svg.append(svgEl('title', {}, `Dança da abelha: ${Math.round(angulo)} graus em relação ao Sol, requebrado de ${segundosPorExtenso(tempoSeg)}`));
  svg.append(svgEl('rect', { x: 0, y: 0, width: 620, height: 300, rx: 14, fill: '#fffaf0' }));

  const cx = comRosa ? 210 : 310;
  const cy = 155;
  svg.append(
    svgEl('line', { x1: cx, y1: 245, x2: cx, y2: 52, stroke: '#e0a21a', 'stroke-width': 3, 'stroke-dasharray': '7 6' }),
    svgEl('circle', { cx, cy: 36, r: 16, fill: '#ffd166', stroke: '#c07d10', 'stroke-width': 3 }),
    svgEl('text', { x: cx + 26, y: 43, 'font-size': 18, 'font-weight': 700, fill: '#8a5a2b' }, 'Sol'),
  );

  const g8 = svgEl('g', { transform: `translate(${cx},${cy}) rotate(${angulo.toFixed(1)})` });
  g8.append(
    svgEl('path', { d: 'M0,-54 C62,-54 62,50 0,50 M0,-54 C-62,-54 -62,50 0,50', fill: 'none', stroke: '#c07d10', 'stroke-width': 4, 'stroke-dasharray': '7 5' }),
    svgEl('line', { x1: 0, y1: 48, x2: 0, y2: -54, stroke: '#e8504a', 'stroke-width': 5, 'stroke-linecap': 'round' }),
    svgEl('polygon', { points: '0,-72 -11,-50 11,-50', fill: '#e8504a' }),
  );
  const abelha = svgEl('g', { class: 'danca-abelha' });
  abelha.append(
    svgEl('ellipse', { cx: -13, cy: -3, rx: 12, ry: 6, fill: '#eaf6ff', stroke: '#2b241c', 'stroke-width': 2, transform: 'rotate(24 -13 -3)' }),
    svgEl('ellipse', { cx: 13, cy: -3, rx: 12, ry: 6, fill: '#eaf6ff', stroke: '#2b241c', 'stroke-width': 2, transform: 'rotate(-24 13 -3)' }),
    svgEl('ellipse', { cx: 0, cy: 3, rx: 9, ry: 15, fill: '#ffd166', stroke: '#2b241c', 'stroke-width': 3 }),
    svgEl('path', { d: 'M-8,2 H8 M-7,9 H7', stroke: '#2b241c', 'stroke-width': 4 }),
    svgEl('circle', { cx: 0, cy: -14, r: 6, fill: '#2b241c' }),
  );
  g8.append(abelha);
  svg.append(g8);
  const contador = svgEl('text', { x: cx, y: 278, 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 700, fill: '#23405a' });
  svg.append(contador);
  const contar = (s) => {
    const fim = s >= tempoSeg ? (comMetros ? ` (${Math.round(tempoSeg * 40)} m)` : '') : '';
    contador.textContent = `Requebrado: ${segundosPorExtenso(s)}${fim}`;
  };
  contar(tempoSeg);
  svg.mover = (t) => {
    const a = posicaoNaDanca(t, tempoSeg);
    abelha.setAttribute('transform', `translate(${a.x.toFixed(1)},${a.y.toFixed(1)}) rotate(${a.giro.toFixed(1)})`);
    contar(a.segundos);
  };

  if (comRosa) {
    const rx = 465;
    const ry = 155;
    const rad = (rumoSolGraus * Math.PI) / 180;
    const sx = rx + Math.sin(rad) * 52;
    const sy = ry - Math.cos(rad) * 52;
    svg.append(
      svgEl('circle', { cx: rx, cy: ry, r: 78, fill: '#fff3c4', stroke: '#8a5a2b', 'stroke-width': 3 }),
      svgEl('text', { x: rx, y: ry - 52, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#e8504a' }, 'N'),
      svgEl('text', { x: rx, y: ry + 66, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#23405a' }, 'S'),
      svgEl('text', { x: rx + 58, y: ry + 7, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#23405a' }, 'L'),
      svgEl('text', { x: rx - 58, y: ry + 7, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#23405a' }, 'O'),
      svgEl('circle', { cx: sx.toFixed(1), cy: sy.toFixed(1), r: 14, fill: '#ffd166', stroke: '#c07d10', 'stroke-width': 3 }),
      svgEl('text', { x: rx, y: 278, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, fill: '#5c3b1b' }, 'Sol no céu agora'),
    );
  }
  return svg;
}

/** Modal acessível da dança das abelhas (N3B). Enquanto aberta, o relógio para (W10). */
export function criarDancaTela({ aoFechar } = {}) {
  let raiz = null;
  let card = null;
  let aberta = false;
  let estadoAtual = null;
  let horaFixa = 9;
  let btnEntendi = null;
  let svgDanca = null;
  let quadro = 0;

  function garantirDom() {
    if (raiz) return;
    raiz = el('section', 'sobreposicao');
    raiz.id = 'tela-danca';
    raiz.setAttribute('role', 'dialog');
    raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-labelledby', 'titulo-danca');
    raiz.hidden = true;
    card = el('div', 'cartao-modal danca-modal');
    raiz.append(card);
    document.body.append(raiz);
  }

  /** A abelha dança enquanto a tela está aberta. Com movimento reduzido, fica o desenho parado. */
  function animar(velocidade) {
    cancelAnimationFrame(quadro);
    if (estadoAtual?.opcoes?.movimentoReduzido || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let inicio = null;
    const andar = (agora) => {
      if (!aberta) return;
      inicio ??= agora;
      svgDanca?.mover(((agora - inicio) / 1000) * velocidade);
      quadro = requestAnimationFrame(andar);
    };
    quadro = requestAnimationFrame(andar);
  }

  function renderizar() {
    if (!aberta || !card || !estadoAtual) return;
    const nivel = estadoAtual.nivel ?? 'aventura';
    const flor = florAlvoAtualDanca(estadoAtual);
    const j = estadoJardim(estadoAtual);
    const hora = horaFixa;
    const angulo = flor ? anguloDaDanca(flor.rumo, hora) : 0;
    const tempo = flor ? tempoDaDanca(flor.distancia) : 1;
    const maisDevagar = nivel === 'aventura' && Boolean(j.dados?.enganoDanca);

    const topo = el('div', 'danca-modal__topo');
    const h2 = el('h2', '', 'A dança da abelha');
    h2.id = 'titulo-danca';
    const btnX = el('button', 'fechar', '✕');
    btnX.type = 'button';
    btnX.setAttribute('aria-label', 'Fechar a dança das abelhas');
    btnX.addEventListener('click', () => { tocar('clique'); fechar(); });
    topo.append(h2, btnX);

    const palco = el('div', 'danca-palco');
    palco.dataset.angulo = angulo.toFixed(1);
    palco.dataset.tempo = tempo.toFixed(2);
    palco.dataset.sol = rumoDoSol(hora).toFixed(1);
    palco.dataset.devagar = maisDevagar ? '1' : '0';
    svgDanca = criarSvgDanca({
      angulo,
      tempoSeg: tempo,
      rumoSolGraus: rumoDoSol(hora),
      comRosa: nivel === 'aventura',
      comMetros: nivel !== 'desafio',
    });
    palco.append(svgDanca);

    const info = el('div', 'danca-info');
    const msg = nivel === 'passeio'
      ? 'Siga a seta dourada lá fora: ela mostra a flor com néctar!'
      : (nivel === 'aventura'
        ? `Para cima é o lado do Sol. Cada segundo vale 40 metros.${maisDevagar ? ' Agora ela dança bem devagar!' : ''}`
        : 'Para cima é o lado do Sol: onde ele está no céu? Cada segundo vale 40 metros.');
    info.append(el('p', 'danca-texto', msg));

    const acoes = el('div', 'danca-acoes');
    const velocidade = maisDevagar ? 0.5 : 1;
    const btnVer = el('button', 'aviso-botao', 'Ver de novo');
    btnVer.type = 'button';
    btnVer.addEventListener('click', () => {
      tocar('clique');
      animar(velocidade);
    });
    btnEntendi = el('button', 'botao-primario', 'Entendi!');
    btnEntendi.type = 'button';
    btnEntendi.addEventListener('click', () => {
      tocar('clique');
      fechar();
    });
    acoes.append(btnVer, btnEntendi);
    info.append(acoes);

    card.replaceChildren(topo, palco, info);
    btnEntendi.focus();
    animar(velocidade);
  }

  function abrir(estado, hora = null) {
    garantirDom();
    estadoAtual = estado;
    horaFixa = Number.isFinite(hora) ? hora : (estado?.relogio?.hora ?? 9);
    aberta = true;
    raiz.hidden = false;
    renderizar();
  }

  function fechar() {
    if (!aberta) return;
    aberta = false;
    cancelAnimationFrame(quadro);
    if (raiz) raiz.hidden = true;
    aoFechar?.();
  }

  function tratarTecla(e) {
    if (!aberta) return false;
    if (e.code === 'Escape') {
      e.preventDefault();
      tocar('clique');
      fechar();
      return true;
    }
    if (e.code === 'Enter' && document.activeElement?.tagName === 'BUTTON' && raiz?.contains(document.activeElement)) {
      e.preventDefault();
      document.activeElement.click();
      return true;
    }
    if (e.code === 'Tab' && raiz) {
      const focaveis = [...raiz.querySelectorAll('button:not([disabled])')];
      if (focaveis.length > 0) {
        const i = focaveis.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          focaveis[focaveis.length - 1].focus();
        } else if (!e.shiftKey && (i === -1 || i >= focaveis.length - 1)) {
          e.preventDefault();
          focaveis[0].focus();
        }
      }
      return true;
    }
    return false;
  }

  return { abrir, fechar, tratarTecla, estaAberta: () => aberta };
}

/** Modal das perguntas de fração no Desafio (N3C: 3/12 = 1/4 e 6/12 = 1/2). */
export function criarFracaoTela({ aoAtualizarEstado, aoFechar } = {}) {
  let raiz = null;
  let card = null;
  let aberta = false;
  let estadoAtual = null;
  let pergunta = null;
  let dica = '';
  let tentativa = 0;

  function garantirDom() {
    if (raiz) return;
    raiz = el('section', 'sobreposicao');
    raiz.id = 'tela-fracao';
    raiz.setAttribute('role', 'dialog');
    raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-labelledby', 'titulo-fracao');
    raiz.hidden = true;
    card = el('div', 'cartao-modal fracao-modal');
    raiz.append(card);
    document.body.append(raiz);
  }

  function responder(valor) {
    if (!estadoAtual || !pergunta) return;
    tentativa += 1;
    const res = tentarRespostaFracao(estadoAtual, pergunta.id, valor, { tentativa, ultimaDica: dica });
    if (!res.acertou) {
      dica = res.dica;
      renderizar();
      return;
    }
    tocar('acerto');
    // Fecha antes de avisar: um dos eventos pode abrir a outra pergunta.
    fechar();
    aoAtualizarEstado?.(res.estado, res.eventos);
  }

  function renderizar() {
    if (!aberta || !card || !pergunta) return;
    const h2 = el('h2', '', 'Que parte do jardim abriu?');
    h2.id = 'titulo-fracao';
    const p = el('p', 'fracao-pergunta', pergunta.pergunta);
    const ops = el('div', 'fracao-opcoes');
    let primeiro = null;
    for (const v of pergunta.opcoes) {
      const btn = el('button', 'fracao-opcao', v);
      btn.type = 'button';
      btn.addEventListener('click', () => { tocar('clique'); responder(v); });
      ops.append(btn);
      if (!primeiro) primeiro = btn;
    }
    const filhos = [h2, p, ops];
    if (dica) {
      const pDica = el('p', 'fracao-dica');
      pDica.setAttribute('aria-live', 'polite');
      const img = document.createElement('img');
      img.src = FIG('nuvem');
      img.alt = '';
      pDica.append(img, el('span', '', dica));
      filhos.push(pDica);
    }
    card.replaceChildren(...filhos);
    primeiro?.focus();
  }

  function abrir(estado, perg) {
    garantirDom();
    estadoAtual = estado;
    pergunta = perg;
    dica = '';
    tentativa = 0;
    aberta = true;
    raiz.hidden = false;
    renderizar();
  }

  function fechar() {
    if (!aberta) return;
    aberta = false;
    if (raiz) raiz.hidden = true;
    aoFechar?.();
  }

  function tratarTecla(e) {
    if (!aberta) return false;
    if (e.code === 'Escape') {
      e.preventDefault();
      tocar('clique');
      fechar(); // a pergunta fica guardada: o dragão-nuvem faz de novo no posto dele
      return true;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code) && raiz) {
      const botoes = [...raiz.querySelectorAll('.fracao-opcao')];
      if (botoes.length) {
        e.preventDefault();
        const i = botoes.indexOf(document.activeElement);
        const dir = e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : 1;
        botoes[i === -1 ? 0 : (i + dir + botoes.length) % botoes.length]?.focus();
        return true;
      }
    }
    if (e.code === 'Enter' && document.activeElement?.tagName === 'BUTTON' && raiz?.contains(document.activeElement)) {
      e.preventDefault();
      document.activeElement.click();
      return true;
    }
    return false;
  }

  return { abrir, fechar, tratarTecla, estaAberta: () => aberta };
}

/** Atualiza o painel discreto do HUD durante a etapa `polen` do Jardim Gigante (N3C). */
let elHudJardim = null;
let chaveHudJardim = '';
import { atualizarHudAzul } from './alem-telas-4.js';

export function atualizarHudAlem(raizHud, estado) {
  atualizarHudAzul(raizHud, estado);
  if (!raizHud) return;
  const j = estadoJardim(estado);
  const ativo = Boolean(estado?.alem?.aberta && j.etapa === 'polen');
  if (!ativo) {
    if (elHudJardim) elHudJardim.hidden = true;
    chaveHudJardim = '';
    return;
  }
  if (!elHudJardim) {
    elHudJardim = el('aside', 'hud-jardim painel');
    elHudJardim.id = 'hud-jardim';
    raizHud.append(elHudJardim);
  }
  elHudJardim.hidden = false;
  const polen = j.dados?.polen ?? null;
  const nivel = estado?.nivel ?? 'aventura';
  const frac = fracaoDoJardim(estado);
  const perguntando = Boolean(perguntaFracaoPendente(estado)); // sem entregar a resposta
  const chave = `${nivel}|${polen ?? ''}|${frac.abertos}|${frac.total}|${perguntando}`;
  if (chave === chaveHudJardim) return;
  chaveHudJardim = chave;

  const corInfo = polen ? CORES_FLORES[polen] : null;
  const linhaPolen = el('div', 'hud-jardim__linha');
  const bolinha = el('span', 'hud-jardim__polen');
  if (corInfo) bolinha.style.background = corInfo.css;
  linhaPolen.append(bolinha, el('span', '', corInfo ? `Pólen ${corInfo.masc}` : 'Sem pólen'));

  const linhaFrac = el('div', 'hud-jardim__fracao');
  if (nivel === 'passeio') {
    const svg = svgEl('svg', { viewBox: '0 0 40 40', class: 'hud-jardim__flor', role: 'img', 'aria-label': `${frac.abertos} de ${frac.total} flores` });
    for (let i = 0; i < frac.total; i += 1) {
      const a = (i / frac.total) * Math.PI * 2 - Math.PI / 2;
      svg.append(svgEl('circle', {
        cx: (20 + Math.cos(a) * 11).toFixed(1),
        cy: (20 + Math.sin(a) * 11).toFixed(1),
        r: 6,
        fill: i < frac.abertos ? '#f26b9a' : '#dce6ec',
        stroke: '#23405a',
        'stroke-width': 1.5,
      }));
    }
    svg.append(svgEl('circle', { cx: 20, cy: 20, r: 5, fill: '#ffe066' }));
    linhaFrac.append(svg, el('span', '', `${frac.abertos} de ${frac.total}`));
  } else if (nivel === 'aventura') {
    linhaFrac.append(el('span', '', frac.marco ? `${frac.abertos}/${frac.total} = ${frac.marco}` : `${frac.abertos} de ${frac.total}`));
  } else {
    linhaFrac.append(el('span', '', frac.marco && !perguntando ? `${frac.abertos}/${frac.total} = ${frac.marco}` : `${frac.abertos}/${frac.total}`));
  }
  elHudJardim.replaceChildren(linhaPolen, linhaFrac);
}

/** Página especial “A dança das abelhas” dentro do caderno (fora da conta). */
export function renderizarDancaCaderno({ pagEsquerda, elDetalhe, aoVoltar } = {}) {
  if (!pagEsquerda || !elDetalhe) return;
  for (const filho of pagEsquerda.children) filho.hidden = true;
  pagEsquerda.querySelector('.danca-caderno-pag')?.remove();

  const pag = el('div', 'danca-caderno danca-caderno-pag');
  pag.append(
    el('h2', '', 'A dança das abelhas'),
    el('p', '', 'Para cima é a direção do Sol. O ângulo mostra para onde voar em relação ao Sol.'),
  );
  const diag = el('div', 'danca-caderno__diagrama');
  diag.append(criarSvgDanca({ angulo: 45, tempoSeg: 1.0, comRosa: false }));
  const voltar = el('button', 'aviso-botao', '← Voltar às abas');
  voltar.type = 'button';
  voltar.addEventListener('click', () => aoVoltar?.());
  pag.append(diag, voltar);
  pagEsquerda.classList.add('pagina--danca-caderno');
  pagEsquerda.append(pag);

  elDetalhe.replaceChildren(
    el('h3', '', 'Como ler a dança'),
    el('p', '', '1. Olhe para onde o Sol está no céu. Essa direção vale como “para cima” na dança.'),
    el('p', '', '2. Veja para que lado a abelha inclina o meio do oito.'),
    el('p', '', '3. Conte o tempo do requebrado: no jardim, 1 segundo vale 40 metros.'),
  );
}

export function limparDancaCaderno(pagEsquerda) {
  if (!pagEsquerda?.classList?.contains('pagina--danca-caderno')) return;
  pagEsquerda.classList.remove('pagina--danca-caderno');
  pagEsquerda.querySelector('.danca-caderno-pag')?.remove();
  for (const filho of pagEsquerda.children) filho.hidden = false;
}
