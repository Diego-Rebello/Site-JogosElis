// alem-telas-4.js — telas e HUD da Fase 4 (“Buraco Azul”): profundímetro 60 m, anotação de cor e estalactite.

import { tocar } from '../../shared/sons.js';
import {
  BURACO_AZUL, CORES_ABSORCAO, POCO_AZUL, fatorCorNaProfundidade,
} from './buraco-azul.js';
import {
  FUNDO_MAXIMO_PASSEIO, anotarCorAzul, coresAnotadasAzul, estadoAzul, lanternaAcesaAzul, responderEstalactite,
} from './alem-fase4.js';
import { folhaDe } from './folhas.js';

let elProf60 = null;
let elProf60Ponteiro = null;
let elProf60Leitura = null;
let elProf60Lanterna = null;
let elProf60Limite = null;
let elsCorais = [];

function garantirProf60(hudRaiz) {
  if (elProf60 && elProf60.parentElement === hudRaiz) return elProf60;
  elProf60 = document.createElement('aside');
  elProf60.id = 'hud-prof60';
  elProf60.className = 'prof60';
  elProf60.hidden = true;

  const tit = document.createElement('div');
  tit.className = 'prof60__titulo';
  tit.textContent = 'Profundidade';

  const corpo = document.createElement('div');
  corpo.className = 'prof60__corpo';

  const tubo = document.createElement('div');
  tubo.className = 'prof60__tubo';

  elProf60Limite = document.createElement('div');
  elProf60Limite.className = 'prof60__limite-passeio';
  elProf60Limite.title = `Limite do Passeio (${FUNDO_MAXIMO_PASSEIO} m)`;

  elProf60Ponteiro = document.createElement('div');
  elProf60Ponteiro.className = 'prof60__ponteiro';
  tubo.append(elProf60Limite, elProf60Ponteiro);

  const escala = document.createElement('div');
  escala.className = 'prof60__escala';
  for (const m of ['0m', '15m', '30m', '45m', '60m']) {
    const sp = document.createElement('span');
    sp.textContent = m;
    escala.append(sp);
  }
  corpo.append(tubo, escala);

  elProf60Leitura = document.createElement('div');
  elProf60Leitura.className = 'prof60__leitura';
  elProf60Leitura.textContent = '0 m';

  const coraisWrap = document.createElement('div');
  coraisWrap.className = 'prof60__corais';
  elsCorais = CORES_ABSORCAO.map((c) => {
    const sp = document.createElement('span');
    sp.className = 'prof60__coral';
    sp.style.background = c.css;
    sp.title = c.nome;
    coraisWrap.append(sp);
    return { info: c, el: sp };
  });

  elProf60Lanterna = document.createElement('div');
  elProf60Lanterna.className = 'prof60__lanterna';

  elProf60.append(tit, corpo, elProf60Leitura, coraisWrap, elProf60Lanterna);
  hudRaiz.append(elProf60);
  return elProf60;
}

/** Atualiza o profundímetro de 60 m na folha 2, perto do Buraco Azul (mede onde ELA está). */
export function atualizarHudAzul(hudRaiz, estado) {
  if (!hudRaiz) return;
  const p = estado?.posicao;
  const perto = p && folhaDe(p.x) === 2
    && Math.hypot(p.x - BURACO_AZUL.x, p.z - BURACO_AZUL.z) <= BURACO_AZUL.raio + 25;
  const ativo = Boolean(perto && p.modo === 'mergulho' && Math.hypot(p.x - POCO_AZUL.x, p.z - POCO_AZUL.z) <= POCO_AZUL.raio + 20);
  if (!ativo && !elProf60) return;
  const el = garantirProf60(hudRaiz);
  el.hidden = !ativo;
  if (!ativo) return;

  const prof = Math.max(0, -p.y);
  const pct = Math.min(100, Math.max(0, (prof / 60) * 100));
  const lanterna = lanternaAcesaAzul(estado);
  elProf60Ponteiro.style.top = `${pct}%`;
  elProf60Leitura.textContent = `${Math.round(prof)} m`;
  elProf60Limite.hidden = estado?.nivel !== 'passeio';
  for (const { info, el: bolinha } of elsCorais) {
    // Na placa do HUD mostramos a cor ambiente do mar (sem lanterna) para ela ver as cores sumindo.
    const f = fatorCorNaProfundidade(info.id, prof, false);
    bolinha.style.opacity = (0.25 + f * 0.75).toFixed(2);
    bolinha.style.filter = `saturate(${f.toFixed(2)})`;
  }
  elProf60Lanterna.textContent = lanterna ? 'Lanterna acesa' : (prof >= 8 ? 'Lanterna apagada' : 'Placa de corais');
  el.setAttribute('aria-label', `Profundímetro: ${Math.round(prof)} metros`);
}

/** Modal de anotação das cores que somem (Desafio / Aventura). */
export function criarTelaCores({ aoAtualizarEstado, aoFechar } = {}) {
  let raiz = null;
  let aberta = false;
  let estadoAtual = null;
  let elOpcoes = null;
  let elDica = null;
  let tentativas = 0;

  function garantirDom() {
    if (raiz) return;
    raiz = document.createElement('div');
    raiz.id = 'tela-azul-cores';
    raiz.className = 'azul-modal';
    raiz.setAttribute('role', 'dialog');
    raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-label', 'Cores que somem');
    raiz.hidden = true;

    const card = document.createElement('section');
    card.className = 'azul-cartao';
    const h2 = document.createElement('h2');
    h2.textContent = 'Cores que somem';
    const p = document.createElement('p');
    p.textContent = 'Neste mar, cada cor some numa profundidade. Anote onde você viu cada uma ficar cinza!';
    elOpcoes = document.createElement('div');
    elOpcoes.className = 'azul-opcoes';
    elDica = document.createElement('div');
    elDica.className = 'azul-dica';
    const btnFechar = document.createElement('button');
    btnFechar.type = 'button';
    btnFechar.className = 'azul-btn';
    btnFechar.textContent = 'Fechar';
    btnFechar.addEventListener('click', () => { tocar('clique'); fechar(); });
    card.append(h2, p, elOpcoes, elDica, btnFechar);
    raiz.append(card);
    document.body.append(raiz);
  }

  function renderizar() {
    if (!estadoAtual || !elOpcoes) return;
    const prof = Math.max(0, Math.round(-(estadoAtual.posicao?.y ?? 0)));
    const anotadas = coresAnotadasAzul(estadoAtual);
    const ids = estadoAtual.nivel === 'desafio' ? ['vermelho', 'amarelo', 'verde'] : ['vermelho'];
    elOpcoes.replaceChildren(
      ...ids.map((id) => {
        const info = CORES_ABSORCAO.find(c => c.id === id);
        const btn = document.createElement('button');
        btn.type = 'button';
        const feito = Number.isFinite(anotadas[id]);
        btn.className = `azul-btn${feito ? ' azul-btn--feito' : ''}`;
        const left = document.createElement('span');
        const sw = document.createElement('span');
        sw.className = 'azul-swatch';
        sw.style.display = 'inline-block';
        sw.style.background = info.css;
        sw.style.verticalAlign = 'middle';
        sw.style.marginRight = '10px';
        left.append(sw, document.createTextNode(info.nome));
        const right = document.createElement('span');
        right.textContent = feito ? `${anotadas[id]} m` : `Anotar aqui (${prof} m)`;
        btn.append(left, right);
        btn.addEventListener('click', () => {
          tocar('clique');
          if (feito) return;
          const res = anotarCorAzul(estadoAtual, id, { tentativa: tentativas });
          estadoAtual = res.estado;
          if (!res.acertou) {
            tentativas += 1;
            elDica.textContent = res.dica;
          } else {
            elDica.textContent = `Anotado: ${info.nome} aos ${prof} m!`;
            aoAtualizarEstado?.(res.estado, res.eventos);
            if (res.pronto) fechar();
            else renderizar();
          }
        });
        return btn;
      }),
    );
  }

  function abrir(estado) {
    garantirDom();
    estadoAtual = estado;
    tentativas = 0;
    elDica.textContent = 'A lanterna traz todas as cores de volta de perto!';
    renderizar();
    aberta = true;
    raiz.hidden = false;
    elOpcoes.querySelector('button')?.focus();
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
      fechar();
      return true;
    }
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
      e.preventDefault();
      const btns = [...(raiz?.querySelectorAll('button') ?? [])];
      if (btns.length === 0) return true;
      const idx = btns.indexOf(document.activeElement);
      const prox = e.code === 'ArrowDown' ? (idx + 1) % btns.length : (idx - 1 + btns.length) % btns.length;
      btns[prox]?.focus();
      return true;
    }
    return false;
  }

  return { abrir, fechar, tratarTecla, estaAberta: () => aberta };
}

/** Modal da pergunta da estalactite dentro da caverna a 26 m (N4C). */
export function criarTelaEstalactite({ aoAtualizarEstado, aoFechar } = {}) {
  let raiz = null;
  let aberta = false;
  let estadoAtual = null;
  let elOpcoes = null;
  let elDica = null;
  let tentativas = 0;

  function garantirDom() {
    if (raiz) return;
    raiz = document.createElement('div');
    raiz.id = 'tela-azul-estalactite';
    raiz.className = 'azul-modal';
    raiz.setAttribute('role', 'dialog');
    raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-label', 'A caverna de pedra');
    raiz.hidden = true;

    const card = document.createElement('section');
    card.className = 'azul-cartao';
    const h2 = document.createElement('h2');
    h2.textContent = 'A caverna de pedra';
    const p = document.createElement('p');
    p.textContent = 'Estalactite só cresce pingando, no ar. Então, antes, aqui era…';
    elOpcoes = document.createElement('div');
    elOpcoes.className = 'azul-opcoes';
    const opcoes = [
      ['seco', 'Um lugar seco'],
      ['rio', 'Um rio'],
      ['mar', 'O fundo do mar'],
    ];
    for (const [val, label] of opcoes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'azul-btn';
      btn.textContent = label;
      btn.addEventListener('click', () => {
        tocar('clique');
        const res = responderEstalactite(estadoAtual, val, { tentativa: tentativas });
        if (!res.acertou) {
          tentativas += 1;
          elDica.textContent = res.dica;
        } else {
          estadoAtual = res.estado;
          aoAtualizarEstado?.(res.estado, res.eventos);
          fechar();
        }
      });
      elOpcoes.append(btn);
    }
    elDica = document.createElement('div');
    elDica.className = 'azul-dica';
    card.append(h2, p, elOpcoes, elDica);
    raiz.append(card);
    document.body.append(raiz);
  }

  function abrir(estado) {
    garantirDom();
    estadoAtual = estado;
    tentativas = 0;
    elDica.textContent = 'Olhe as pontas de pedra no teto da caverna.';
    aberta = true;
    raiz.hidden = false;
    elOpcoes.querySelector('button')?.focus();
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
      fechar();
      return true;
    }
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
      e.preventDefault();
      const btns = [...(raiz?.querySelectorAll('button') ?? [])];
      if (btns.length === 0) return true;
      const idx = btns.indexOf(document.activeElement);
      const prox = e.code === 'ArrowDown' ? (idx + 1) % btns.length : (idx - 1 + btns.length) % btns.length;
      btns[prox]?.focus();
      return true;
    }
    return false;
  }

  return { abrir, fechar, tratarTecla, estaAberta: () => aberta };
}
