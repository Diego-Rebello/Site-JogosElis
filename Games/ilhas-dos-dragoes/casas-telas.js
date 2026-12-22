// casas-telas.js — as telas da Parte 4: os sete desenhos, a faixa “cresceu!” e a prova da parede.
//
// Só mostra e avisa: quem muda o jogo salvo é o casas-passos.js, pela página. O nome dos filhotes é a Elis quem
// escreve, então entra sempre como texto, nunca como HTML.

import { CASAS } from './casas-lugares.js';
import { FALAS_DAS_CASAS, TEMPO_DO_SOPRO, nomeDoDono } from './casas-passos.js';
import { ORDEM_DOS_DESENHOS, desenharCasa } from './desenhos.js';

const FIG = nome => `/figuras/dragoes/${nome}.svg`;
const TEMPO_DA_FAIXA = 9;
const TEMPO_DA_PROVA = 5;
/** Fora, a parede vai do ar da casa até onde o sopro leva; dentro, não muda. */
export const PROVA_DA_PAREDE = Object.freeze({ de: 25, ate: 60, dentro: 25 });
const ALTURA_DO_TUBO = grau => 14 + ((grau - 10) / 55) * 82;

/** `el('p', { class: 'x', texto: 'oi' }, filho…)`. */
export function criarElemento(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'texto') e.textContent = v;
    else if (k === 'fazer') e.addEventListener('click', v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...filhos.filter(f => f !== null && f !== undefined));
  return e;
}
const el = criarElemento;

/**
 * `obterEstado()`: o jogo agora. `aoVerDesenhos()`: ela escolheu começar pela primeira casa.
 * `aoFechar()`: uma tela que parava o jogo saiu da frente.
 */
export function criarTelasDasCasas({ obterEstado, aoVerDesenhos, aoFechar = () => {}, tocar = () => {} }) {
  let desenhos = null;
  let faixa = null;
  let faixaResta = 0;
  let prova = null;
  let provaResta = 0;

  function abrirDesenhos() {
    if (desenhos) return;
    const estado = obterEstado();
    const vez = ORDEM_DOS_DESENHOS[0];
    const lista = el('ol', { class: 'desenhos__lista' }, ...ORDEM_DOS_DESENHOS.map((e) => {
      const nome = nomeDoDono(estado, e);
      const tela = el('canvas', { width: 256, height: 256, role: 'img', 'aria-label': `Desenho da casa de ${nome}` });
      desenharCasa(tela.getContext('2d'), e);
      return el('li', { class: `desenho${e === vez ? ' desenho--vez' : ''}` }, tela, el('b', { texto: nome }), el('small', { texto: CASAS[e].lugar }));
    }));
    const botao = el('button', {
      type: 'button', class: 'botao-primario', texto: `Começar pela casa de ${nomeDoDono(estado, vez)}`,
      fazer: () => { fecharDesenhos(); aoVerDesenhos(); },
    });
    desenhos = el('section', { class: 'sobreposicao', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'titulo-desenhos' },
      el('div', { class: 'cartao-modal desenhos' },
        el('h2', { id: 'titulo-desenhos', texto: 'Sete desenhos na porta' }),
        lista,
        el('p', {}, el('b', { texto: 'Coruja: ' }), FALAS_DAS_CASAS.desenhos),
        el('div', { class: 'acoes-modal' }, botao)));
    document.body.append(desenhos);
    botao.focus();
  }
  function fecharDesenhos() {
    if (!desenhos) return;
    desenhos.remove();
    desenhos = null;
    aoFechar();
  }

  function mostrarCresceu(especie, luzes) {
    esconderCresceu();
    faixa = el('div', { class: 'casa-cresceu painel', role: 'status' },
      el('img', { src: FIG('lanterna'), alt: '' }),
      el('div', {},
        el('b', { texto: `${nomeDoDono(obterEstado(), especie)} cresceu!` }),
        el('span', { texto: luzes === 1 ? '1 de 7 luzes acesas' : `${luzes} de 7 luzes acesas` })));
    faixaResta = TEMPO_DA_FAIXA;
    document.body.append(faixa);
  }
  function esconderCresceu() {
    faixa?.remove();
    faixa = null;
  }

  function lado(nome, grau) {
    const nivel = el('i', { style: `height:${ALTURA_DO_TUBO(grau)}%` });
    const numero = el('b', { texto: `${grau} °C` });
    return { nivel, numero, raiz: el('div', {}, el('small', { texto: nome }), el('span', { class: 'casa-tubo' }, nivel), numero) };
  }
  function mostrarProva(grau) {
    if (!prova) {
      const fora = lado('Fora', PROVA_DA_PAREDE.de);
      const dentro = lado('Dentro', PROVA_DA_PAREDE.dentro);
      const raiz = el('aside', { class: 'casa-prova painel', 'aria-label': 'A prova da parede' },
        el('div', { class: 'casa-prova__titulo', texto: 'A prova da parede' }),
        el('div', { class: 'casa-prova__lados' }, fora.raiz, el('div', { class: 'casa-prova__parede', 'aria-hidden': 'true' }), dentro.raiz));
      prova = { raiz, fora };
      document.body.append(raiz);
    }
    prova.fora.nivel.style.height = `${ALTURA_DO_TUBO(grau)}%`;
    const texto = `${Math.round(grau)} °C`;
    if (prova.fora.numero.textContent !== texto) prova.fora.numero.textContent = texto;
  }
  function esconderProva() {
    prova?.raiz.remove();
    prova = null;
    provaResta = 0;
  }

  /** Um quadro, com o jogo andando. */
  function atualizar(dt, estado) {
    if (faixa) {
      faixaResta -= dt;
      if (faixaResta <= 0) esconderCresceu();
    }
    const ped = estado.casaPedido?.especie === 'brasa' ? estado.casaPedido : null;
    if (ped && ped.fase !== 'volta') {
      const u = ped.fase === 'sopra' ? Math.min(1, ped.t / TEMPO_DO_SOPRO) : 0;
      mostrarProva(PROVA_DA_PAREDE.de + (PROVA_DA_PAREDE.ate - PROVA_DA_PAREDE.de) * u);
      provaResta = TEMPO_DA_PROVA;
    } else if (prova) {
      provaResta -= dt;
      if (ped) mostrarProva(PROVA_DA_PAREDE.ate);
      if (provaResta <= 0 || estado.casaCena) esconderProva();
    }
  }

  return {
    abrirDesenhos,
    mostrarCresceu,
    esconderCresceu,
    temFaixa: () => Boolean(faixa),
    atualizar,
    /** Com uma destas aberta, o mundo fica parado. */
    estaAberta: () => Boolean(desenhos),
    /** O que a tela aberta quer mostrar na cena, ou `null`. */
    quadro: () => null,
    /** Devolve `true` se a tecla era da tela. */
    tratarTecla(e) {
      if (!desenhos) return false;
      if (e.code === 'Escape') { e.preventDefault(); tocar('clique'); fecharDesenhos(); }
      if (e.code === 'Tab') { e.preventDefault(); desenhos.querySelector('button')?.focus(); }
      if (e.code === 'KeyE') { e.preventDefault(); desenhos.querySelector('button')?.click(); }
      return true;
    },
    fechar() {
      fecharDesenhos();
      esconderCresceu();
      esconderProva();
    },
  };
}
