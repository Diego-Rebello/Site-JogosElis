// alem-telas-5.js — telas da Fase 5 (“O Dragão-Névoa”): Três rumos, Caderno, Nome e Cartão final.

import { tocar } from '../../shared/sons.js';
import { origemDaFolha } from './folhas.js';
import {
  FALAS_CONVERSA_NEVOA, FALAS_FASE5, FAROIS_META, NOMES_RUMOS, RUMOS_CERTOS,
  RUMOS_OPCOES_AVENTURA, RUMOS_POSSIVEIS, SUGESTOES_NOME_NEVOA,
  avaliarTresRumos, definirRumoNaMesa, quadradoDaIlhaNevoa, tentarQuadradoTresRumos,
} from './alem-fase5.js';

const FIG = nome => `/figuras/dragoes/${nome}.svg`;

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
  container, estado, aoTrocarEstado, aoConcluir,
}) {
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
    : 'Para onde a névoa corria em cada farol?';
  wrap.append(pIntro);

  if (nivel === 'desafio') {
    const bus = document.createElement('div');
    bus.className = 'rumos-bussola';
    bus.textContent = 'N 0° · NE 45° · L 90° · SE 135° · S 180° · SO 225° · O 270° · NO 315°';
    wrap.append(bus);
  }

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

      const botoes = document.createElement('div');
      botoes.className = 'rumos-botoes';
      const opcoes = nivel === 'aventura' ? RUMOS_OPCOES_AVENTURA[f.id] : RUMOS_POSSIVEIS;
      for (const g of opcoes) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `rumos-btn${rumos[f.id] === g ? ' rumos-btn--ativo' : ''}`;
        btn.setAttribute('aria-pressed', rumos[f.id] === g ? 'true' : 'false');
        btn.textContent = `${g}° ${NOMES_RUMOS[g]}`;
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

  if (av.ok) {
    const ok = document.createElement('div');
    ok.className = 'rumos-ok';
    ok.textContent = `${av.dica} Clique no quadrado ${quadradoDaIlhaNevoa()}.`;
    wrap.append(ok);

    const btnIr = document.createElement('button');
    btnIr.type = 'button';
    btnIr.className = 'botao-primario';
    btnIr.textContent = `Marcar ${quadradoDaIlhaNevoa()} no mapa`;
    btnIr.addEventListener('click', () => {
      tocar('acerto');
      const res = tentarQuadradoTresRumos(estado, quadradoDaIlhaNevoa());
      if (res.acertou) aoConcluir?.(res);
    });
    wrap.append(btnIr);
  } else {
    const dica = document.createElement('div');
    dica.className = 'rumos-dica';
    const img = document.createElement('img');
    img.src = FIG('coruja');
    img.alt = '';
    const sp = document.createElement('span');
    sp.textContent = av.dica;
    dica.append(img, sp);
    wrap.append(dica);
  }

  container.replaceChildren(wrap);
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

  function renderizar() {
    if (!raiz) {
      raiz = document.createElement('div');
      raiz.id = 'tela-nome-nevoa';
      raiz.className = 'nevoa-modal';
      raiz.setAttribute('role', 'dialog');
      raiz.setAttribute('aria-modal', 'true');
      raiz.hidden = true;
      document.body.append(raiz);
    }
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
      btn.addEventListener('click', () => {
        tocar('clique');
        passoFala += 1;
        renderizar();
      });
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
    input.maxLength = 18;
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
    btnOk.addEventListener('click', () => {
      tocar('acerto');
      const valor = input?.value ?? SUGESTOES_NOME_NEVOA[0];
      aberta = false;
      raiz.hidden = true;
      aoConfirmar?.(valor);
    });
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
      renderizar();
      raiz.hidden = false;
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
      if (e.code === 'Enter' && passoFala >= FALAS_CONVERSA_NEVOA.length) {
        e.preventDefault();
        tocar('acerto');
        const valor = input?.value ?? SUGESTOES_NOME_NEVOA[0];
        aberta = false;
        raiz.hidden = true;
        aoConfirmar?.(valor);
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
      if (e.code === 'Escape' || e.code === 'Enter') {
        e.preventDefault();
        tocar('clique');
        fechar();
        return true;
      }
      return false;
    },
  };
}
