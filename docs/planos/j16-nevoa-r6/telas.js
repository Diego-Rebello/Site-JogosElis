// telas.js — telas de referência da R6 (“Jardim Gigante”).
const FIG = nome => `./figuras/${nome}.svg`;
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

function criarDancaSvg({ angulo = 55, tempoSeg = 2.0, comRosa = true, comMetros = true } = {}) {
  const svg = svgEl('svg', { viewBox: '0 0 620 300', role: 'img' });
  svg.append(svgEl('rect', { x: 0, y: 0, width: 620, height: 300, rx: 14, fill: '#fffaf0' }));

  const cx = comRosa ? 210 : 310;
  const cy = 155;
  // Linha "direção do Sol" para cima
  svg.append(
    svgEl('line', { x1: cx, y1: 245, x2: cx, y2: 52, stroke: '#e0a21a', 'stroke-width': 3, 'stroke-dasharray': '7 6' }),
    svgEl('circle', { cx, cy: 36, r: 16, fill: '#ffd166', stroke: '#c07d10', 'stroke-width': 3 }),
    svgEl('text', { x: cx + 26, y: 43, 'font-size': 18, 'font-weight': 700, fill: '#8a5a2b' }, 'Sol'),
  );
  // Trajetória em 8 rotacionada no ângulo da dança
  const g8 = svgEl('g', { transform: `translate(${cx},${cy}) rotate(${angulo})` });
  g8.append(
    svgEl('path', { d: 'M0,-54 C62,-54 62,50 0,50 M0,-54 C-62,-54 -62,50 0,50', fill: 'none', stroke: '#c07d10', 'stroke-width': 4, 'stroke-dasharray': '7 5' }),
    svgEl('line', { x1: 0, y1: 48, x2: 0, y2: -54, stroke: '#e8504a', 'stroke-width': 5, 'stroke-linecap': 'round' }),
    svgEl('polygon', { points: '0,-68 -10,-48 10,-48', fill: '#e8504a' }),
    svgEl('circle', { cx: 0, cy: -8, r: 11, fill: '#ffd166', stroke: '#2b241c', 'stroke-width': 3 }),
  );
  svg.append(g8);
  svg.append(svgEl('text', { x: cx, y: 278, 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 700, fill: '#23405a' }, `Requebrado: ${tempoSeg.toFixed(1).replace('.', ',')} s${comMetros ? ` (${Math.round(tempoSeg * 40)} m)` : ''}`));

  if (comRosa) {
    const rx = 465;
    const ry = 155;
    svg.append(
      svgEl('circle', { cx: rx, cy: ry, r: 78, fill: '#fff3c4', stroke: '#8a5a2b', 'stroke-width': 3 }),
      svgEl('text', { x: rx, y: ry - 52, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#e8504a' }, 'N'),
      svgEl('text', { x: rx, y: ry + 66, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#23405a' }, 'S'),
      svgEl('text', { x: rx + 58, y: ry + 7, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#23405a' }, 'L'),
      svgEl('text', { x: rx - 58, y: ry + 7, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#23405a' }, 'O'),
      svgEl('circle', { cx: rx + 36, cy: ry - 36, r: 14, fill: '#ffd166', stroke: '#c07d10', 'stroke-width': 3 }),
      svgEl('text', { x: rx, y: 278, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, fill: '#5c3b1b' }, 'Sol no céu agora'),
    );
  }
  return svg;
}

export function montarTela(tela, nivel = 'aventura') {
  if (!tela) return;
  if (tela === 'danca') {
    const raiz = el('section', 'sobreposicao');
    const card = el('div', 'cartao-modal danca-modal');
    card.dataset.ref = 'danca-modal';
    const topo = el('div', 'danca-modal__topo');
    topo.append(el('h2', '', 'A dança da abelha'), el('button', 'fechar', '✕'));
    const palco = el('div', 'danca-palco');
    palco.append(criarDancaSvg({ angulo: nivel === 'desafio' ? 120 : 55, tempoSeg: 2.0, comRosa: nivel === 'aventura', comMetros: nivel !== 'desafio' }));
    const info = el('div', 'danca-info');
    const texto = nivel === 'passeio'
      ? 'Siga a seta dourada lá fora: ela mostra a flor com néctar!'
      : (nivel === 'aventura'
        ? 'Para cima é o lado do Sol. Cada segundo de requebrado vale 40 metros.'
        : 'Para cima é o lado do Sol: onde ele está no céu? Cada segundo vale 40 metros.');
    info.append(el('p', 'danca-texto', texto));
    const acoes = el('div', 'danca-acoes');
    const btnVer = el('button', 'aviso-botao', 'Ver de novo');
    const btnIr = el('button', 'botao-primario', 'Entendi!');
    acoes.append(btnVer, btnIr);
    info.append(acoes);
    card.append(topo, palco, info);
    raiz.append(card);
    document.body.append(raiz);
    return;
  }

  if (tela === 'fracao') {
    const raiz = el('section', 'sobreposicao');
    const card = el('div', 'cartao-modal fracao-modal');
    card.dataset.ref = 'fracao-modal';
    card.append(
      el('h2', '', 'Que parte do jardim abriu?'),
      el('p', 'fracao-pergunta', 'Você abriu 3 de 12 botões. 3 de 12 é que parte do jardim?'),
    );
    const ops = el('div', 'fracao-opcoes');
    for (const v of ['1/4', '1/3', '1/2']) ops.append(el('button', 'fracao-opcao', v));
    card.append(ops);
    raiz.append(card);
    document.body.append(raiz);
    return;
  }

  if (tela === 'pagina-danca') {
    const raiz = el('section', 'sobreposicao');
    const card = el('div', 'cartao-modal');
    card.style.width = 'min(780px, 92vw)';
    card.dataset.ref = 'pagina-danca';
    const box = el('div', 'danca-caderno');
    box.append(
      el('h2', '', 'A dança das abelhas'),
      el('p', '', 'Para cima é a direção do Sol. O ângulo da linha reta diz para que lado voar em relação ao Sol.'),
      el('p', '', 'No jardim, 1 segundo de requebrado = 40 metros. De verdade, as abelhas indicam lugares ainda mais longe!'),
    );
    const diag = el('div', 'danca-caderno__diagrama');
    diag.append(criarDancaSvg({ angulo: 45, tempoSeg: 1.0, comRosa: false }));
    const img = el('img');
    img.src = FIG('abelha');
    img.width = 48;
    img.height = 48;
    img.alt = '';
    box.append(diag, img);
    card.append(box);
    raiz.append(card);
    document.body.append(raiz);
  }
}
