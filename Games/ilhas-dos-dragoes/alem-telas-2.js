// alem-telas-2.js — tela da Régua de pegadas e página especial do caderno (Etapa N2B).

import { tocar } from '../../shared/sons.js';
import { PEGADONA, TRILHAS_PEGADAS } from './ilha-das-pegadas.js';
import {
  estadoPegadas, opcoesConta, opcoesDono, opcoesRegua,
  passoAtualRegua, temDedoDoMeio, tentarPassoRegua, trilhaPorId,
} from './alem-fase2.js';

const FIG = nome => `/figuras/dragoes/${nome}.svg`;

function el(tag, cls = '', texto = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (texto) n.textContent = texto;
  return n;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, atributos = {}, texto = '') {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(atributos)) n.setAttribute(k, String(v));
  if (texto) n.textContent = texto;
  return n;
}

const TERRA = '#c9a878';
const TERRA_FUNDA = '#a98c67';
const TERRA_CONTORNO = '#4a3b28';

/** Os dedos de cada pegada: `[y na palma, y na ponta, comprimento]`, com 1 = até a medida certa. */
const DEDOS = Object.freeze({
  fina: { grossura: 14, garra: 20, palma: 0.4, meiaPalma: 19, dedos: [[-10, -40, 0.86], [0, 0, 1], [10, 40, 0.86]] },
  gordinha: { grossura: 34, garra: 0, palma: 0.42, meiaPalma: 36, dedos: [[-14, -47, 0.84], [0, 0, 1], [14, 47, 0.84]] },
  pegadona: { grossura: 21, garra: 24, palma: 0.55, meiaPalma: 50, dedos: [[-40, -54, 0.88], [-14, -18, 1], [14, 18, 1], [40, 54, 0.88]] },
});

/** A pegada deitada na régua: o calcanhar em x0 e a ponta (do dedo ou da garra) exatamente em xMed. */
function desenharPegada(id, x0, xMed, y) {
  const g = svgEl('g');
  const comprimento = xMed - x0;
  if (id === 'redonda') {
    const cx = x0 + comprimento / 2;
    g.append(
      svgEl('ellipse', { cx, cy: y, rx: comprimento / 2 - 1.5, ry: 64, fill: TERRA, stroke: TERRA_CONTORNO, 'stroke-width': 3 }),
      svgEl('ellipse', { cx: cx - 10, cy: y, rx: comprimento / 2 - 40, ry: 45, fill: TERRA_FUNDA }),
    );
    // as unhas curtas e redondas do pescoçudo
    for (const dy of [-33, -11, 11, 33]) {
      const rx = (comprimento / 2) * Math.sqrt(1 - (dy / 64) ** 2);
      g.append(svgEl('ellipse', { cx: cx + rx - 17, cy: y + dy, rx: 11, ry: 8, fill: TERRA_CONTORNO }));
    }
    return g;
  }
  const { grossura, garra, palma, meiaPalma, dedos } = DEDOS[id];
  const rxPalma = (comprimento * palma) / 2;
  const cxPalma = x0 + rxPalma;
  const pontas = dedos.map(([yPalma, yPonta, ate]) => {
    const fim = x0 + comprimento * ate - (garra || 1.5);
    return { x1: cxPalma, y1: y + yPalma * 0.6, x2: fim - grossura / 2, y2: y + yPonta };
  });
  // o contorno é o mesmo desenho, um pouco mais gordo, por baixo
  for (const [cor, extra] of [[TERRA_CONTORNO, 3], [TERRA, 0]]) {
    g.append(svgEl('ellipse', { cx: cxPalma, cy: y, rx: rxPalma - 3 + extra, ry: meiaPalma + extra, fill: cor }));
    for (const p of pontas) g.append(svgEl('line', { ...p, stroke: cor, 'stroke-width': grossura + extra * 2, 'stroke-linecap': 'round' }));
  }
  g.append(svgEl('ellipse', { cx: cxPalma, cy: y, rx: rxPalma * 0.6, ry: meiaPalma * 0.58, fill: TERRA_FUNDA }));
  if (garra) {
    for (const p of pontas) {
      const raiz = p.x2 + grossura / 2 - 2;
      g.append(svgEl('path', { d: `M${raiz} ${p.y2 - 6}L${raiz + garra + 2} ${p.y2}L${raiz} ${p.y2 + 6}Z`, fill: TERRA_CONTORNO }));
    }
  }
  return g;
}

function criarSvgRegua(trilhaId, { mostrarNumero = false } = {}) {
  const t = trilhaPorId(trilhaId) ?? TRILHAS_PEGADAS[0];
  const svg = svgEl('svg', { viewBox: '0 0 700 236', role: 'img' });
  const [max, passo, risco] = { redonda: [120, 15, 5], pegadona: [6, 1, 1] }[t.id] ?? [40, 5, 1];
  const med = t.id === 'pegadona' ? t.pegadaM : t.pegadaCm;
  svg.append(svgEl('title', {}, `${t.nome} deitada ao lado da régua em ${t.unidade}`));

  const x0 = 40;
  const xFim = 630;
  const emX = v => x0 + (v / max) * (xFim - x0);
  const xMed = emX(med);
  svg.append(desenharPegada(t.id, x0, xMed, 104));

  const corGuia = mostrarNumero ? '#23807a' : '#c07d10';
  for (const x of [x0, xMed]) {
    svg.append(svgEl('line', { x1: x, y1: 34, x2: x, y2: 176, stroke: corGuia, 'stroke-width': 3, 'stroke-dasharray': '6 6' }));
  }

  svg.append(svgEl('rect', { x: x0 - 22, y: 176, width: xFim - x0 + 82, height: 54, rx: 8, fill: '#ffe28a', stroke: '#8a5a2b', 'stroke-width': 3 }));
  for (let v = 0; v <= max; v += risco) {
    const comNumero = v % passo === 0;
    svg.append(svgEl('line', { x1: emX(v), y1: 177, x2: emX(v), y2: comNumero ? 195 : 185, stroke: '#5c3b1b', 'stroke-width': comNumero ? 3 : 1.5 }));
    if (comNumero) {
      svg.append(svgEl('text', { x: emX(v), y: 220, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700, fill: '#4a321a' }, String(v)));
    }
  }
  svg.append(svgEl('text', { x: xFim + 38, y: 220, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#5c3b1b' }, t.unidade));

  if (mostrarNumero) {
    svg.append(
      svgEl('rect', { x: xMed - 48, y: 2, width: 96, height: 32, rx: 16, fill: '#1f6f6a' }),
      svgEl('text', { x: xMed, y: 25, 'text-anchor': 'middle', 'font-size': 21, 'font-weight': 700, fill: '#fff' }, `${med} ${t.unidade}`),
    );
  }
  return svg;
}

/** Modal acessível da Régua de pegadas (N2B e N2E). */
export function criarReguaTela({ aoAtualizarEstado, aoFechar } = {}) {
  let raiz = null;
  let card = null;
  let aberta = false;
  let estadoAtual = null;
  let trilhaId = 'fina';
  let dica = '';
  let tentativa = 0;

  function garantirDom() {
    if (raiz) return;
    raiz = el('section', 'sobreposicao');
    raiz.id = 'tela-regua';
    raiz.setAttribute('role', 'dialog');
    raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-labelledby', 'titulo-regua');
    raiz.hidden = true;
    card = el('div', 'cartao-modal regua-modal');
    raiz.append(card);
    document.body.append(raiz);
  }

  function responder(valor) {
    if (!estadoAtual) return;
    const passo = passoAtualRegua(estadoAtual, trilhaId);
    tentativa += 1;
    const res = tentarPassoRegua(estadoAtual, trilhaId, passo, valor, { tentativa, ultimaDica: dica });
    if (!res.acertou) {
      dica = res.dica;
      renderizar({ focar: true });
      return;
    }
    tocar('acerto');
    dica = '';
    tentativa = 0;
    estadoAtual = res.estado;
    aoAtualizarEstado?.(estadoAtual, res.eventos);
    renderizar({ focar: true });
  }

  function renderizar({ focar = false } = {}) {
    if (!aberta || !card || !estadoAtual) return;
    const t = trilhaPorId(trilhaId) ?? TRILHAS_PEGADAS[0];
    const nivel = estadoAtual.nivel ?? 'aventura';
    const passo = passoAtualRegua(estadoAtual, trilhaId);
    const med = t.id === 'pegadona' ? t.pegadaM : t.pegadaCm;
    const perna = t.id === 'pegadona' ? t.pernaM : t.pernaCm;

    const topo = el('div', 'regua-modal__topo');
    const h2 = el('h2', '', t.id === 'pegadona' ? 'Pegada gigante' : `Régua · ${t.nome}`);
    h2.id = 'titulo-regua';
    const passosEl = el('div', 'regua-modal__passos');
    passosEl.append(
      el('span', `regua-passo ${passo === 'ler' ? 'regua-passo--ativo' : 'regua-passo--feito'}`, '1. Medir'),
      el('span', `regua-passo ${passo === 'conta' ? 'regua-passo--ativo' : (passo === 'dono' || passo === 'pronta' ? 'regua-passo--feito' : '')}`, '2. Perna × 4'),
      el('span', `regua-passo ${passo === 'dono' ? 'regua-passo--ativo' : (passo === 'pronta' ? 'regua-passo--feito' : '')}`, '3. Dono'),
    );
    const btnX = el('button', 'fechar', '✕');
    btnX.type = 'button';
    btnX.setAttribute('aria-label', 'Fechar a régua de pegadas');
    btnX.addEventListener('click', () => { tocar('clique'); fechar(); });
    topo.append(h2, passosEl, btnX);

    const desenho = el('div', 'regua-desenho');
    desenho.append(criarSvgRegua(trilhaId, { mostrarNumero: nivel === 'passeio' || passo !== 'ler' }));

    const filhos = [topo, desenho];
    let focoEl = btnX;

    if (passo === 'pronta') {
      const box = el('div', 'regua-pronta');
      box.append(el('p', '', t.id === 'pegadona'
        ? '4 metros de pegada → 16 metros de perna! Não é nenhum dinossauro da lista.'
        : `Anotado! ${t.nome}: ${med} ${t.unidade} → perna ${perna} ${t.unidade}. Dono: ${t.donoNome}.`));
      const btnOk = el('button', 'botao-primario', 'Pronto');
      btnOk.type = 'button';
      btnOk.addEventListener('click', () => { tocar('clique'); fechar(); });
      box.append(btnOk);
      filhos.push(box);
      focoEl = btnOk;
    } else if (passo === 'ler') {
      filhos.push(el('p', 'regua-pergunta', temDedoDoMeio(t.id)
        ? `A régua começa no calcanhar. Que número está na ponta do dedo do meio (em ${t.unidade})?`
        : `A régua começa no calcanhar. Em que número a pegada termina (em ${t.unidade})?`));
      if (nivel === 'desafio') {
        const form = el('form', 'regua-form');
        const lbl = el('label', '', `Medida (${t.unidade}):`);
        lbl.htmlFor = 'regua-input';
        const inp = el('input');
        inp.id = 'regua-input';
        inp.type = 'text';
        inp.inputMode = 'numeric';
        inp.autocomplete = 'off';
        if (dica) inp.setAttribute('aria-describedby', 'regua-dica-texto');
        const btn = el('button', 'botao-primario', 'Conferir');
        btn.type = 'submit';
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          tocar('clique');
          responder(inp.value);
        });
        form.append(lbl, inp, btn);
        filhos.push(form);
        focoEl = inp;
      } else {
        const ops = el('div', 'regua-opcoes');
        opcoesRegua(trilhaId).forEach((v, i) => {
          const btn = el('button', 'regua-opcao', `${v} ${t.unidade}`);
          btn.type = 'button';
          btn.addEventListener('click', () => { tocar('clique'); responder(v); });
          ops.append(btn);
          if (i === 0) focoEl = btn;
        });
        filhos.push(ops);
      }
    } else if (passo === 'conta') {
      filhos.push(el('p', 'regua-pergunta', `A perna é 4 × ${med} ${t.unidade}. Qual é o tamanho da perna?`));
      if (nivel === 'desafio') {
        const form = el('form', 'regua-form');
        const lbl = el('label', '', `Perna (${t.unidade}):`);
        lbl.htmlFor = 'regua-input';
        const inp = el('input');
        inp.id = 'regua-input';
        inp.type = 'text';
        inp.inputMode = 'numeric';
        inp.autocomplete = 'off';
        if (dica) inp.setAttribute('aria-describedby', 'regua-dica-texto');
        const btn = el('button', 'botao-primario', 'Conferir');
        btn.type = 'submit';
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          tocar('clique');
          responder(inp.value);
        });
        form.append(lbl, inp, btn);
        filhos.push(form);
        focoEl = inp;
      } else {
        const ops = el('div', 'regua-opcoes');
        opcoesConta(trilhaId).forEach((v, i) => {
          const btn = el('button', 'regua-opcao', `${v} ${t.unidade}`);
          btn.type = 'button';
          btn.addEventListener('click', () => { tocar('clique'); responder(v); });
          ops.append(btn);
          if (i === 0) focoEl = btn;
        });
        filhos.push(ops);
      }
    } else {
      // No Passeio ela começa aqui: a medida e a conta chegam prontas, para ela ver de onde veio a perna.
      filhos.push(el('p', 'regua-pergunta', `Esta pegada mede ${med} ${t.unidade}. A perna tem 4 × ${med} = ${perna} ${t.unidade}. ${
        t.id === 'pegadona' ? 'Quem tem um pé desse tamanho?' : 'Quem passou por aqui?'}`));
      const ops = el('div', 'regua-opcoes');
      opcoesDono(trilhaId, nivel).forEach((op, i) => {
        const btn = el('button', 'regua-opcao', op.nome);
        btn.type = 'button';
        btn.addEventListener('click', () => { tocar('clique'); responder(op.id); });
        ops.append(btn);
        if (i === 0) focoEl = btn;
      });
      filhos.push(ops);
    }

    if (dica) {
      const pDica = el('p', 'regua-dica');
      pDica.setAttribute('aria-live', 'polite');
      const img = el('img');
      img.src = FIG('pinheiro');
      img.alt = '';
      const span = el('span');
      span.id = 'regua-dica-texto';
      span.append(el('b', '', 'Dragão-folha: '), dica);
      pDica.append(img, span);
      filhos.push(pDica);
    }

    card.replaceChildren(...filhos);
    if (focar) focoEl?.focus();
  }

  function abrir(estado, id) {
    garantirDom();
    estadoAtual = estado;
    trilhaId = id;
    dica = '';
    tentativa = 0;
    aberta = true;
    raiz.hidden = false;
    renderizar({ focar: true });
    setTimeout(() => {
      if (aberta) card?.querySelector('#regua-input, .regua-opcao, .botao-primario')?.focus();
    }, 0);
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
      fechar();
      return true;
    }
    if (e.code === 'Enter' && document.activeElement?.id === 'regua-input') {
      e.preventDefault();
      tocar('clique');
      responder(document.activeElement.value);
      return true;
    }
    if (e.code === 'Enter' && document.activeElement?.tagName === 'BUTTON' && raiz?.contains(document.activeElement)) {
      e.preventDefault();
      document.activeElement.click();
      return true;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code) && raiz) {
      const botoes = [...raiz.querySelectorAll('.regua-opcao')];
      if (botoes.length > 0) {
        e.preventDefault();
        const i = botoes.indexOf(document.activeElement);
        const passo = e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : 1;
        const j = i === -1 ? 0 : (i + passo + botoes.length) % botoes.length;
        botoes[j]?.focus();
        return true;
      }
    }
    if (e.code === 'Tab' && raiz) {
      const focaveis = [...raiz.querySelectorAll('button:not([disabled]), input:not([disabled])')];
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

  return {
    abrir,
    fechar,
    tratarTecla,
    estaAberta: () => aberta,
  };
}

/** Página especial “Régua de pegadas” dentro do caderno (fora da conta). */
export function renderizarReguaCaderno({ pagEsquerda, elDetalhe, estado, aoVoltar } = {}) {
  if (!pagEsquerda || !elDetalhe) return;
  for (const filho of pagEsquerda.children) filho.hidden = true;
  pagEsquerda.querySelector('.regua-caderno-pag')?.remove();

  const ip = estadoPegadas(estado);
  const med = ip.dados?.regua ?? {};

  const pag = el('div', 'regua-caderno regua-caderno-pag');
  pag.append(
    el('h2', '', 'Régua de pegadas'),
    el('p', 'regua-caderno__lead', 'A perna do dinossauro é mais ou menos 4 vezes a pegada.'),
  );
  const ul = el('ul', 'regua-caderno__lista');
  const todas = [...TRILHAS_PEGADAS, PEGADONA];
  for (const t of todas) {
    const feito = Boolean(med[t.id]) || ip.feitos.includes(t.id);
    const li = el('li', 'regua-caderno__item');
    const img = el('img');
    img.src = FIG(t.figura);
    img.alt = '';
    const v = t.id === 'pegadona' ? `${t.pegadaM} m → ${t.pernaM} m` : `${t.pegadaCm} cm → ${t.pernaCm} cm`;
    li.append(
      img,
      el('b', '', feito ? t.nome : '???'),
      el('span', 'regua-caderno__medida', feito ? v : 'falta medir'),
    );
    ul.append(li);
  }
  const voltar = el('button', 'aviso-botao', '← Voltar às abas');
  voltar.type = 'button';
  voltar.addEventListener('click', () => aoVoltar?.());
  pag.append(ul, voltar);
  pagEsquerda.classList.add('pagina--regua-caderno');
  pagEsquerda.append(pag);

  elDetalhe.replaceChildren(
    el('h3', '', 'Como funciona a régua'),
    el('p', '', '1. Coloque o zero no calcanhar e leia o número onde a pegada termina: na ponta do dedo do meio, se ela tiver dedos.'),
    el('p', '', '2. Multiplique por 4 para estimar o tamanho da perna.'),
    el('p', '', '3. Dedos finos com garra costumam ser de carnívoro; largos e redondos, de herbívoro; redonda e enorme, de pescoçudo.'),
  );
}

export function limparReguaCaderno(pagEsquerda) {
  if (!pagEsquerda?.classList?.contains('pagina--regua-caderno')) return;
  pagEsquerda.classList.remove('pagina--regua-caderno');
  pagEsquerda.querySelector('.regua-caderno-pag')?.remove();
  for (const filho of pagEsquerda.children) filho.hidden = false;
}
