// alem-telas-5.js — telas da Fase 5 (“O Dragão-Névoa”): Três rumos, Caderno, Nome e Cartão final.

import { tocar } from '../../shared/sons.js';
import { origemDaFolha } from './folhas.js';
import {
  FALAS_CONVERSA_NEVOA, FALAS_FASE5, FAROIS_META, NOMES_RUMOS, RUMOS_CERTOS,
  RUMOS_OPCOES_AVENTURA, RUMOS_POSSIVEIS, SUGESTOES_NOME_NEVOA,
  avaliarTresRumos, definirRumoNaMesa,
} from './alem-fase5.js';

const FIG = nome => `/figuras/dragoes/${nome}.svg`;
/** As siglas da bússola do Desafio (a mesma faixa “N 0° · NE 45° …” fica em cima dos botões). */
const SIGLAS_RUMOS = Object.freeze({ 0: 'N', 45: 'NE', 90: 'L', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' });

function ptPct(x, z, folha = 2) {
  const o = origemDaFolha(folha);
  return [(x - o.x) / 16, (z - o.z) / 16];
}

/** Cria o overlay SVG com as linhas coloridas + traços distintos saindo dos 3 faróis. */
export function criarSvgTresRumos(rumos = {}) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'rumos-svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  for (const f of FAROIS_META) {
    // O farol aparece sempre, com a cor dele: é de lá que sai a linha (N5A, item 1).
    const [fx, fz] = ptPct(f.x, f.z, 2);
    const ponto = document.createElementNS(ns, 'circle');
    ponto.setAttribute('cx', fx.toFixed(2));
    ponto.setAttribute('cy', fz.toFixed(2));
    ponto.setAttribute('r', '2.2');
    ponto.setAttribute('fill', f.cor);
    ponto.setAttribute('stroke', '#ffffff');
    ponto.setAttribute('stroke-width', '0.8');
    svg.append(ponto);
    const g = rumos?.[f.id];
    if (g === undefined || g === null) continue;
    const rad = (g * Math.PI) / 180;
    const [x0, y0] = ptPct(f.x, f.z, 2);
    const x1 = x0 + Math.sin(rad) * 165;
    const y1 = y0 - Math.cos(rad) * 165;
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', x0.toFixed(2));
    line.setAttribute('y1', y0.toFixed(2));
    line.setAttribute('x2', x1.toFixed(2));
    line.setAttribute('y2', y1.toFixed(2));
    line.setAttribute('stroke', f.cor);
    line.setAttribute('stroke-width', '1.4');
    line.setAttribute('stroke-linecap', 'round');
    if (f.dash) line.setAttribute('stroke-dasharray', f.dash.replace(/(\d+)/g, n => String(Number(n) * 0.16)));
    svg.append(line);
  }
  return svg;
}

/**
 * Monta o painel lateral dos "Três rumos" dentro da Mesa do Mapa quando `alem.etapa === 'tres-rumos'`.
 */
export function renderizarPainelTresRumos({
  container, estado, aoTrocarEstado, dicaQuadrado = '',
}) {
  // A tela é refeita a cada escolha: o foco volta para o mesmo botão, senão o teclado se perde.
  const focado = container?.contains?.(document.activeElement) ? document.activeElement?.dataset?.rumo : null;
  const nivel = estado?.nivel ?? 'aventura';
  const rumos = nivel === 'passeio'
    ? { ...RUMOS_CERTOS, ...(estado?.alem?.rumos ?? {}) }
    : (estado?.alem?.rumos ?? {});
  const av = avaliarTresRumos(rumos);

  const wrap = document.createElement('div');
  wrap.className = 'rumos-painel';

  const h3 = document.createElement('h3');
  h3.style.margin = '0';
  h3.textContent = 'Os três rumos';
  wrap.append(h3);

  const pIntro = document.createElement('p');
  pIntro.style.margin = '0';
  pIntro.textContent = nivel === 'passeio'
    ? 'As três linhas já estão traçadas. Clique no quadrado onde elas se cruzam!'
    : 'A névoa dos três faróis corre para a ilha escondida. Escolha o lado de cada linha até as três se cruzarem no mesmo lugar.';
  wrap.append(pIntro);

  // A dica (ou o “se cruzam”) vem logo depois do título: embaixo dos faróis, no Desafio, ela ficava fora da tela.
  // No Desafio, a bússola é a rosa dos ventos do mapa, e cada botão traz a sigla (“45° NE”).
  const aviso = document.createElement('div');
  wrap.append(aviso);

  if (nivel !== 'passeio') {
    for (const f of FAROIS_META) {
      const box = document.createElement('div');
      box.className = 'rumos-farol';

      const cab = document.createElement('div');
      cab.className = 'rumos-farol__cabeca';
      const amostra = document.createElement('span');
      amostra.className = 'rumos-farol__amostra';
      amostra.style.background = f.cor;
      cab.append(amostra, document.createTextNode(f.nome));
      box.append(cab);
      // No Desafio são 8 botões por farol: sem esta linha, os três faróis cabem na tela sem rolar.
      if (nivel === 'aventura') {
        const lembra = document.createElement('div');
        lembra.className = 'rumos-farol__lembra';
        lembra.textContent = 'Daqui, a névoa corria para…';
        box.append(lembra);
      }

      const botoes = document.createElement('div');
      botoes.className = `rumos-botoes${nivel === 'desafio' ? ' rumos-botoes--oito' : ''}`;
      const opcoes = nivel === 'aventura' ? RUMOS_OPCOES_AVENTURA[f.id] : RUMOS_POSSIVEIS;
      for (const g of opcoes) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `rumos-btn${rumos[f.id] === g ? ' rumos-btn--ativo' : ''}`;
        btn.setAttribute('aria-pressed', rumos[f.id] === g ? 'true' : 'false');
        btn.dataset.rumo = `${f.id}:${g}`;
        btn.textContent = nivel === 'desafio' ? `${g}° ${SIGLAS_RUMOS[g]}` : `${g}° ${NOMES_RUMOS[g]}`;
        btn.setAttribute('aria-label', `${g} graus, ${NOMES_RUMOS[g]}`);
        btn.addEventListener('click', () => {
          tocar('clique');
          const prox = definirRumoNaMesa(estado, f.id, g);
          aoTrocarEstado?.(prox);
        });
        botoes.append(btn);
      }
      box.append(botoes);
      wrap.append(box);
    }
  }

  // Com as três certas, ela mesma acha o cruzamento no mapa: a tela não diz qual é o quadrado (N5A, item 3).
  aviso.className = av.ok && !dicaQuadrado ? 'rumos-ok' : 'rumos-dica';
  if (!aviso.classList.contains('rumos-ok')) {
    const img = document.createElement('img');
    img.src = FIG('coruja');
    img.alt = '';
    aviso.append(img);
  }
  const sp = document.createElement('span');
  sp.setAttribute('role', 'status');
  sp.textContent = dicaQuadrado || (av.ok
    ? `${av.dica} Agora clique no quadrado onde elas se encontram (ou use as setas e o Enter).`
    : av.dica);
  aviso.append(sp);

  container.replaceChildren(wrap);
  if (focado) container.querySelector(`[data-rumo="${focado}"]`)?.focus();
}

/** Página especial "Os três rumos" no caderno (fora da conta das entradas). */
export function renderizarTresRumosCaderno({ container, estado, aoVoltar, desenharFolha2 }) {
  if (!container) return;
  limparTresRumosCaderno(container);
  const el = document.createElement('div');
  el.className = 'caderno-rumos';
  el.dataset.paginaEspecial = 'tres-rumos';

  const cab = document.createElement('div');
  cab.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;';
  const h3 = document.createElement('h3');
  h3.style.margin = '0';
  h3.textContent = 'Os três rumos';
  const btnVoltar = document.createElement('button');
  btnVoltar.type = 'button';
  btnVoltar.className = 'caderno__voltar';
  btnVoltar.textContent = '← Voltar';
  btnVoltar.addEventListener('click', () => {
    tocar('clique');
    aoVoltar?.();
  });
  cab.append(h3, btnVoltar);

  const mapaBox = document.createElement('div');
  mapaBox.className = 'caderno-rumos__mapa';
  const cv = document.createElement('canvas');
  cv.width = 240;
  cv.height = 240;
  desenharFolha2?.(cv, estado?.alem?.mesa ?? ['pegadas', 'jardim', 'azul']);
  const rumos = Object.keys(estado?.alem?.rumos ?? {}).length === 3
    ? estado.alem.rumos
    : RUMOS_CERTOS;
  mapaBox.append(cv, criarSvgTresRumos(rumos));

  const ul = document.createElement('ul');
  ul.className = 'caderno-rumos__lista';
  for (const f of FAROIS_META) {
    const li = document.createElement('li');
    li.className = 'caderno-rumos__item';
    const g = rumos[f.id];
    li.innerHTML = `<span class="rumos-farol__amostra" style="background:${f.cor}"></span><span>${f.nome}: ${g !== undefined ? `${g}° (${NOMES_RUMOS[g]})` : '—'}</span>`;
    ul.append(li);
  }

  el.append(cab, mapaBox, ul);
  container.append(el);
}

export function limparTresRumosCaderno(container) {
  container?.querySelector?.('[data-pagina-especial="tres-rumos"]')?.remove();
}

/** Modal de conversa (3 frases) + escolha do nome do Dragão-Névoa (Sereno, Nimbo, Vovô). */
export function criarTelaNomeNevoa({ aoConfirmar, aoFechar } = {}) {
  let raiz = null;
  let aberta = false;
  let passoFala = 0;
  let input = null;

  function fechar() {
    aberta = false;
    if (raiz) raiz.hidden = true;
    aoFechar?.();
  }

  function garantirRaiz() {
    if (raiz) return;
    raiz = document.createElement('div');
    raiz.id = 'tela-nome-nevoa';
    raiz.className = 'nevoa-modal';
    raiz.setAttribute('role', 'dialog');
    raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-label', 'Conversa com o Dragão-Névoa');
    raiz.hidden = true;
    document.body.append(raiz);
  }

  function avancarConversa() {
    tocar('clique');
    passoFala += 1;
    renderizar();
  }

  function confirmar() {
    tocar('acerto');
    const valor = input?.value ?? SUGESTOES_NOME_NEVOA[0];
    aberta = false;
    raiz.hidden = true;
    aoConfirmar?.(valor);
  }

  function renderizar() {
    garantirRaiz();
    const card = document.createElement('section');
    card.className = 'nevoa-cartao';

    if (passoFala < FALAS_CONVERSA_NEVOA.length) {
      const h2 = document.createElement('h2');
      h2.textContent = 'O Dragão-Névoa';
      const p = document.createElement('p');
      p.textContent = `“${FALAS_CONVERSA_NEVOA[passoFala]}”`;
      const acoes = document.createElement('div');
      acoes.className = 'nevoa-acoes';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nevoa-btn';
      btn.textContent = passoFala < FALAS_CONVERSA_NEVOA.length - 1 ? 'Continuar' : 'Dar um nome';
      btn.addEventListener('click', avancarConversa);
      acoes.append(btn);
      card.append(h2, p, acoes);
      raiz.replaceChildren(card);
      btn.focus();
      return;
    }

    const h2 = document.createElement('h2');
    h2.textContent = 'Um nome para ele';
    const p = document.createElement('p');
    p.textContent = 'Escolha um nome ou escreva o seu favorito:';
    const sugs = document.createElement('div');
    sugs.className = 'nevoa-sugestoes';
    input = document.createElement('input');
    input.className = 'nevoa-input';
    input.type = 'text';
    input.maxLength = 12; // a regra dos nomes do jogo (`normalizarNome`): até 12 letras
    input.value = SUGESTOES_NOME_NEVOA[0];
    input.setAttribute('aria-label', 'Nome do Dragão-Névoa');

    for (const s of SUGESTOES_NOME_NEVOA) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nevoa-sugestao';
      b.textContent = s;
      b.addEventListener('click', () => {
        tocar('clique');
        if (input) input.value = s;
        input?.focus();
      });
      sugs.append(b);
    }

    const acoes = document.createElement('div');
    acoes.className = 'nevoa-acoes';
    const btnOk = document.createElement('button');
    btnOk.type = 'button';
    btnOk.className = 'nevoa-btn';
    btnOk.textContent = 'Chamar ele assim!';
    btnOk.addEventListener('click', confirmar);
    acoes.append(btnOk);

    card.append(h2, p, sugs, input, acoes);
    raiz.replaceChildren(card);
    input.focus();
    input.select();
  }

  return {
    abrir({ pularConversa = false } = {}) {
      passoFala = pularConversa ? FALAS_CONVERSA_NEVOA.length : 0;
      aberta = true;
      // Visível antes de montar: o foco não entra num elemento escondido, e sem foco o Enter não andava.
      garantirRaiz();
      raiz.hidden = false;
      renderizar();
    },
    fechar,
    estaAberta: () => aberta,
    tratarTecla(e) {
      if (!aberta) return false;
      if (e.code === 'Escape') {
        e.preventDefault();
        tocar('clique');
        fechar();
        return true;
      }
      if (passoFala < FALAS_CONVERSA_NEVOA.length) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          avancarConversa();
        }
        // Enquanto ele fala, nenhuma tecla vai para o jogo.
        return true;
      }
      if (e.code === 'Enter') {
        const foco = document.activeElement;
        // Enter numa sugestão escolhe a sugestão; no campo ou no botão, confirma.
        if (foco?.classList?.contains('nevoa-sugestao')) return false;
        e.preventDefault();
        confirmar();
        return true;
      }
      return false;
    },
  };
}

/** Cartão final “O mapa inteiro” (duas folhas coladas, 3 faróis, nome dele, dia, Tirar foto). */
export function criarCartaoMapaInteiroTela({ desenharFolha1, desenharFolha2, aoTirarFoto, aoFechar } = {}) {
  let raiz = null;
  let aberta = false;

  function fechar() {
    if (!aberta) return;
    aberta = false;
    if (raiz) raiz.hidden = true;
    aoFechar?.();
  }

  return {
    abrir(estado) {
      if (!raiz) {
        raiz = document.createElement('div');
        raiz.id = 'tela-mapa-inteiro';
        raiz.className = 'nevoa-modal';
        raiz.setAttribute('role', 'dialog');
        raiz.setAttribute('aria-modal', 'true');
        raiz.setAttribute('aria-label', 'O mapa inteiro');
        raiz.hidden = true;
        document.body.append(raiz);
      }
      const nome = estado?.alem?.nome || 'Sereno';
      const dia = Math.max(1, Math.floor(estado?.relogio?.dia ?? 1));
      const card = document.createElement('section');
      card.className = 'mapa-inteiro-cartao';

      const h2 = document.createElement('h2');
      h2.textContent = 'O mapa inteiro';

      const folhas = document.createElement('div');
      folhas.className = 'mapa-inteiro-folhas';

      const f1 = document.createElement('div');
      f1.className = 'mapa-inteiro-folha';
      const c1 = document.createElement('canvas');
      c1.width = 240; c1.height = 240;
      desenharFolha1?.(c1);
      f1.append(c1);

      const f2 = document.createElement('div');
      f2.className = 'mapa-inteiro-folha';
      const c2 = document.createElement('canvas');
      c2.width = 240; c2.height = 240;
      desenharFolha2?.(c2, ['passagem', 'acampamento', 'pegadas', 'jardim', 'azul', 'nevoa']);
      f2.append(c2, criarSvgTresRumos(RUMOS_CERTOS));
      folhas.append(f1, f2);

      const farois = document.createElement('div');
      farois.className = 'mapa-inteiro-farois';
      farois.innerHTML = '<span>🔴 Pegadas (90°)</span><span>🟢 Jardim (135°)</span><span>🔵 Buraco Azul (45°)</span>';

      const p = document.createElement('p');
      p.className = 'mapa-inteiro-frase';
      const bNome = document.createElement('b');
      bNome.textContent = nome;
      p.append(document.createTextNode(`${FALAS_FASE5.cartaoFinal} `), bNome, document.createTextNode(` · Dia ${dia}.`));

      const acoes = document.createElement('div');
      acoes.className = 'nevoa-acoes';
      acoes.style.justifyContent = 'center';
      const btnFoto = document.createElement('button');
      btnFoto.type = 'button';
      btnFoto.className = 'nevoa-btn nevoa-btn--sec';
      btnFoto.textContent = 'Tirar foto (F)';
      btnFoto.addEventListener('click', () => {
        tocar('clique');
        aoTirarFoto?.();
      });
      const btnOk = document.createElement('button');
      btnOk.type = 'button';
      btnOk.className = 'nevoa-btn';
      btnOk.textContent = 'Continuar explorando';
      btnOk.addEventListener('click', () => {
        tocar('clique');
        fechar();
      });
      acoes.append(btnFoto, btnOk);

      card.append(h2, folhas, farois, p, acoes);
      raiz.replaceChildren(card);
      aberta = true;
      raiz.hidden = false;
      btnOk.focus();
    },
    fechar,
    estaAberta: () => aberta,
    tratarTecla(e) {
      if (!aberta) return false;
      if (e.code === 'Escape') {
        e.preventDefault();
        tocar('clique');
        fechar();
        return true;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        // Enter aperta o botão que tem o foco: com o foco em “Tirar foto”, fechava o cartão em vez de fotografar.
        e.preventDefault();
        const foco = document.activeElement;
        if (foco?.tagName === 'BUTTON' && raiz?.contains(foco)) foco.click();
        else fechar();
        return true;
      }
      return false;
    },
  };
}
