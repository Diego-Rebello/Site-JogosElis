// telas.js — telas alvo da R5 (“Ilha das Pegadas”) para conferência visual em 1366×768.

function el(tag, cls = '', texto = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (texto) n.textContent = texto;
  return n;
}

function svgPegadaComRegua(tipo, { mostrarNumero = false } = {}) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 700 220');
  svg.setAttribute('role', 'img');
  const max = tipo === 'pegadona' ? 5 : (tipo === 'redonda' ? 90 : 40);
  const unidade = tipo === 'pegadona' ? 'm' : 'cm';
  const medida = tipo === 'fina' ? 15 : (tipo === 'gordinha' ? 30 : (tipo === 'redonda' ? 75 : 4));
  svg.setAttribute('aria-label', `Pegada junto da régua em ${unidade}`);

  const x0 = 60;
  const xFim = 640;
  const pxPorU = (xFim - x0) / max;
  const xMed = x0 + medida * pxPorU;

  // Pegada proporcional
  const peg = document.createElementNS(ns, 'g');
  peg.setAttribute('fill', '#a98c67');
  peg.setAttribute('stroke', '#4a3b28');
  peg.setAttribute('stroke-width', '3');
  const yMid = 84;
  if (tipo === 'redonda' || tipo === 'pegadona') {
    const r = Math.min(54, (xMed - x0) * 0.5);
    const c = document.createElementNS(ns, 'ellipse');
    c.setAttribute('cx', String(x0 + (xMed - x0) * 0.5));
    c.setAttribute('cy', String(yMid));
    c.setAttribute('rx', String((xMed - x0) * 0.5));
    c.setAttribute('ry', String(r));
    peg.append(c);
  } else {
    const ry = tipo === 'fina' ? 28 : 40;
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
      dedo.setAttribute('stroke-width', tipo === 'fina' ? '12' : '22');
      dedo.setAttribute('stroke-linecap', 'round');
      peg.append(dedo);
    }
  }
  svg.append(peg);

  // Guia tracejada da ponta
  const guia = document.createElementNS(ns, 'line');
  guia.setAttribute('x1', String(xMed));
  guia.setAttribute('y1', '26');
  guia.setAttribute('x2', String(xMed));
  guia.setAttribute('y2', '156');
  guia.setAttribute('stroke', mostrarNumero ? '#23807a' : '#d49b27');
  guia.setAttribute('stroke-width', '3');
  guia.setAttribute('stroke-dasharray', '6 6');
  svg.append(guia);

  // Régua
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

  const passo = tipo === 'pegadona' ? 1 : (tipo === 'redonda' ? 15 : 5);
  for (let v = 0; v <= max; v += passo) {
    const x = x0 + v * pxPorU;
    const t = document.createElementNS(ns, 'line');
    t.setAttribute('x1', String(x));
    t.setAttribute('y1', '142');
    t.setAttribute('x2', String(x));
    t.setAttribute('y2', '160');
    t.setAttribute('stroke', '#5c3b1b');
    t.setAttribute('stroke-width', '2.5');
    svg.append(t);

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
  uTxt.textContent = unidade;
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
    num.textContent = `${medida} ${unidade}`;
    svg.append(num);
  }
  return svg;
}

export function montarTela(tela, nivel = 'desafio') {
  if (!tela) return;
  if (tela === 'fujao' || tela === 'farol') {
    const b = el('div', 'hud-coruja-conversa');
    b.style.cssText = 'position:fixed;left:16px;bottom:16px;width:560px;z-index:20;';
    b.dataset.ref = 'balao';
    b.innerHTML = `<img src="/figuras/dragoes/dragao.svg" alt="" style="width:52px;height:52px;">
      <div><b>Fagulha</b><p style="margin:4px 0 0;font-size:19px;">${tela === 'fujao'
        ? 'Eu vim escondido na sua bagagem! Este farol está tão frio…'
        : 'Olhe! A névoa está correndo para algum lugar…'}</p></div>`;
    document.body.append(b);
    return;
  }

  if (tela === 'pagina-regua') {
    const sec = el('section', 'sobreposicao');
    const card = el('div', 'cartao-modal regua-caderno');
    card.dataset.ref = 'pagina-regua';
    card.append(
      el('h2', '', 'Régua de pegadas'),
      el('p', 'regua-caderno__lead', 'A perna do dinossauro é mais ou menos 4 vezes o tamanho da pegada.'),
    );
    const ul = el('ul', 'regua-caderno__lista');
    for (const [fig, nome, med] of [
      ['pegada-garra', 'Pegada fina', '15 cm → perna 60 cm'],
      ['pegada-gorda', 'Pegada gordinha', '30 cm → perna 120 cm'],
      ['pegada-redonda', 'Pegada redonda', '75 cm → perna 300 cm'],
      ['pegada', 'Pegada gigante', '4 m → perna 16 m'],
    ]) {
      const li = el('li', 'regua-caderno__item');
      const img = el('img');
      img.src = `./figuras/${fig}.svg`;
      img.alt = '';
      li.append(img, el('b', '', nome), el('span', 'regua-caderno__medida', med));
      ul.append(li);
    }
    card.append(ul);
    sec.append(card);
    document.body.append(sec);
    return;
  }

  const tipo = tela === 'regua-pegadona' ? 'pegadona' : 'fina';
  const sec = el('section', 'sobreposicao');
  const card = el('div', 'cartao-modal regua-modal');
  card.dataset.ref = 'regua-modal';

  const topo = el('div', 'regua-modal__topo');
  topo.append(el('h2', '', tipo === 'pegadona' ? 'Pegada gigante' : 'Régua de pegadas'));
  const passos = el('div', 'regua-modal__passos');
  passos.append(
    el('span', `regua-passo ${tela === 'regua-dono' ? 'regua-passo--feito' : 'regua-passo--ativo'}`, '1. Medir'),
    el('span', `regua-passo ${tela === 'regua-dono' ? 'regua-passo--feito' : ''}`, '2. Perna × 4'),
    el('span', `regua-passo ${tela === 'regua-dono' ? 'regua-passo--ativo' : ''}`, '3. Dono'),
  );
  topo.append(passos);

  const desenho = el('div', 'regua-desenho');
  desenho.append(svgPegadaComRegua(tipo, { mostrarNumero: nivel === 'passeio' || tela === 'regua-dono' || tela === 'regua-pegadona' }));

  card.append(topo, desenho);

  if (tela === 'regua-dono') {
    card.append(el('p', 'regua-pergunta', 'Quem deixou esta pegada fina de 15 cm?'));
    const ops = el('div', 'regua-opcoes');
    for (const nome of ['Caçador pequeno', 'Três-dedos', 'Pescoçudo']) {
      ops.append(el('button', 'regua-opcao', nome));
    }
    card.append(ops);
  } else if (nivel === 'desafio' && tela === 'regua') {
    card.append(el('p', 'regua-pergunta', 'Quantos centímetros mede a pegada da ponta do dedo do meio?'));
    const form = el('div', 'regua-form');
    const lbl = el('label', '', 'Medida:');
    lbl.htmlFor = 'r5-medida';
    const inp = el('input');
    inp.id = 'r5-medida';
    inp.value = '';
    inp.placeholder = 'ex: 15';
    const btn = el('button', 'botao-primario', 'Conferir');
    form.append(lbl, inp, btn);
    card.append(form);
  } else if (tela === 'regua-pegadona') {
    card.append(el('p', 'regua-pergunta', '4 metros de pegada. A perna dele tem 16 metros. Quem tem pé desse tamanho?'));
    const ops = el('div', 'regua-opcoes');
    ops.append(el('button', 'regua-opcao', 'Nenhum desses!'));
    card.append(ops);
  } else {
    card.append(el('p', 'regua-pergunta', nivel === 'passeio' ? 'Esta pegada mede 15 cm! A perna tem 4 × 15 = 60 cm.' : 'Escolha a medida que bate com a ponta do dedo do meio:'));
    const ops = el('div', 'regua-opcoes');
    for (const n of ['10 cm', '15 cm', '20 cm']) ops.append(el('button', 'regua-opcao', n));
    card.append(ops);
  }

  if (tela === 'regua-dica') {
    const dica = el('p', 'regua-dica');
    const img = el('img');
    img.src = '/figuras/dragoes/coruja.svg';
    img.alt = '';
    dica.append(img, el('span', '', 'Olhe o número bem na ponta do dedo do meio.'));
    card.append(dica);
  }

  sec.append(card);
  document.body.append(sec);
}
