// alem-telas-2.js — tela da Régua de pegadas e página especial do caderno (Etapa N2B).

import { tocar } from '../../shared/sons.js';
import { PEGADONA, TRILHAS_PEGADAS } from './ilha-das-pegadas.js';
import {
  estadoPegadas, opcoesConta, opcoesDono, opcoesRegua,
  passoAtualRegua, tentarPassoRegua, trilhaPorId,
} from './alem-fase2.js';

const FIG = nome => `/figuras/dragoes/${nome}.svg`;

function el(tag, cls = '', texto = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (texto) n.textContent = texto;
  return n;
}

function criarSvgRegua(trilhaId, { mostrarNumero = false } = {}) {
  const ns = 'http://www.w3.org/2000/svg';
  const t = trilhaPorId(trilhaId) ?? TRILHAS_PEGADAS[0];
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 700 220');
  svg.setAttribute('role', 'img');
  const titulo = document.createElementNS(ns, 'title');
  const max = t.id === 'pegadona' ? 5 : (t.id === 'redonda' ? 90 : 40);
  const med = t.id === 'pegadona' ? t.pegadaM : t.pegadaCm;
  titulo.textContent = `Pegada ${t.nome} junto da régua em ${t.unidade}`;
  svg.append(titulo);

  const x0 = 60;
  const xFim = 640;
  const pxPorU = (xFim - x0) / max;
  const xMed = x0 + med * pxPorU;

  const peg = document.createElementNS(ns, 'g');
  peg.setAttribute('fill', '#a98c67');
  peg.setAttribute('stroke', '#4a3b28');
  peg.setAttribute('stroke-width', '3');
  const yMid = 84;
  if (t.id === 'redonda' || t.id === 'pegadona') {
    const r = Math.min(54, (xMed - x0) * 0.5);
    const c = document.createElementNS(ns, 'ellipse');
    c.setAttribute('cx', String(x0 + (xMed - x0) * 0.5));
    c.setAttribute('cy', String(yMid));
    c.setAttribute('rx', String((xMed - x0) * 0.5));
    c.setAttribute('ry', String(r));
    peg.append(c);
  } else {
    const ry = t.id === 'fina' ? 28 : 40;
    const body = document.createElementNS(ns, 'ellipse');
    body.setAttribute('cx', String(x0 + (xMed - x0) * 0.45));
    body.setAttribute('cy', String(yMid));
    body.setAttribute('rx', String((xMed - x0) * 0.42));
    body.setAttribute('ry', String(ry));
    peg.append(body);
    for (const dy of [-ry * 0.65, 0, ry * 0.65]) {
      const dedo = document.createElementNS(ns, 'line');
      dedo.setAttribute('x1', String(x0 + (xMed - x0) * 0.55));
      dedo.setAttribute('y1', String(yMid + dy * 0.4));
      dedo.setAttribute('x2', String(xMed));
      dedo.setAttribute('y2', String(yMid + dy * 0.7));
      dedo.setAttribute('stroke', '#4a3b28');
      dedo.setAttribute('stroke-width', t.id === 'fina' ? '12' : '22');
      dedo.setAttribute('stroke-linecap', 'round');
      peg.append(dedo);
    }
  }
  svg.append(peg);

  const guia = document.createElementNS(ns, 'line');
  guia.setAttribute('x1', String(xMed));
  guia.setAttribute('y1', '26');
  guia.setAttribute('x2', String(xMed));
  guia.setAttribute('y2', '156');
  guia.setAttribute('stroke', mostrarNumero ? '#23807a' : '#d49b27');
  guia.setAttribute('stroke-width', '3');
  guia.setAttribute('stroke-dasharray', '6 6');
  svg.append(guia);

  const bar = document.createElementNS(ns, 'rect');
  bar.setAttribute('x', String(x0));
  bar.setAttribute('y', '142');
  bar.setAttribute('width', String(xFim - x0));
  bar.setAttribute('height', '48');
  bar.setAttribute('rx', '8');
  bar.setAttribute('fill', '#ffe28a');
  bar.setAttribute('stroke', '#8a5a2b');
  bar.setAttribute('stroke-width', '3');
  svg.append(bar);

  const passo = t.id === 'pegadona' ? 1 : (t.id === 'redonda' ? 15 : 5);
  for (let v = 0; v <= max; v += passo) {
    const x = x0 + v * pxPorU;
    const tk = document.createElementNS(ns, 'line');
    tk.setAttribute('x1', String(x));
    tk.setAttribute('y1', '142');
    tk.setAttribute('x2', String(x));
    tk.setAttribute('y2', '160');
    tk.setAttribute('stroke', '#5c3b1b');
    tk.setAttribute('stroke-width', '2.5');
    svg.append(tk);

    const lbl = document.createElementNS(ns, 'text');
    lbl.setAttribute('x', String(x));
    lbl.setAttribute('y', '181');
    lbl.setAttribute('text-anchor', 'middle');
    lbl.setAttribute('font-size', '18');
    lbl.setAttribute('font-weight', '700');
    lbl.setAttribute('fill', '#4a321a');
    lbl.textContent = String(v);
    svg.append(lbl);
  }
  const uTxt = document.createElementNS(ns, 'text');
  uTxt.setAttribute('x', String(xFim + 18));
  uTxt.setAttribute('y', '175');
  uTxt.setAttribute('font-size', '20');
  uTxt.setAttribute('font-weight', '700');
  uTxt.setAttribute('fill', '#5c3b1b');
  uTxt.textContent = t.unidade;
  svg.append(uTxt);

  if (mostrarNumero) {
    const badge = document.createElementNS(ns, 'rect');
    badge.setAttribute('x', String(xMed - 44));
    badge.setAttribute('y', '6');
    badge.setAttribute('width', '88');
    badge.setAttribute('height', '30');
    badge.setAttribute('rx', '15');
    badge.setAttribute('fill', '#23807a');
    svg.append(badge);
    const num = document.createElementNS(ns, 'text');
    num.setAttribute('x', String(xMed));
    num.setAttribute('y', '27');
    num.setAttribute('text-anchor', 'middle');
    num.setAttribute('font-size', '18');
    num.setAttribute('font-weight', '700');
    num.setAttribute('fill', '#fff');
    num.textContent = `${med} ${t.unidade}`;
    svg.append(num);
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
      filhos.push(el('p', 'regua-pergunta', `Quanto mede a pegada até a ponta do dedo do meio (em ${t.unidade})?`));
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
      filhos.push(el('p', 'regua-pergunta', t.id === 'pegadona'
        ? '4 metros de pegada. A perna dele tem 16 metros. Quem tem pé desse tamanho?'
        : `Quem deixou esta pegada de ${med} ${t.unidade}?`));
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
      img.src = FIG('coruja');
      img.alt = '';
      const span = el('span', '', dica);
      span.id = 'regua-dica-texto';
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
    el('p', '', '1. Coloque o zero no começo da pegada e leia o número na ponta do dedo do meio.'),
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
