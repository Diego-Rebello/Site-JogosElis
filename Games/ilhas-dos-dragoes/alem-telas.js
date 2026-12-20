// alem-telas.js — telas novas da Fase 1 do “Além da névoa” (DOM/CSS, pedaço dinâmico).

import { tocar } from '../../shared/sons.js';

/**
 * O cartão “A metade rasgada” (Etapa N1A). Mesma marcação da referência R4 (`folhaRasgada`).
 * Mostra a folha 1 com a beirada leste rasgada ao lado da metade que falta.
 */
export function criarFolhaRasgadaTela({ desenharMapa, aoConcluir, aoFechar } = {}) {
  let raiz = null;
  let aberta = false;
  let canvas = null;
  let btnPronto = null;

  function garantirDom() {
    if (raiz) return;
    raiz = document.createElement('section');
    raiz.id = 'tela-folha-rasgada';
    raiz.className = 'sobreposicao';
    raiz.setAttribute('role', 'dialog');
    raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-labelledby', 'titulo-rasgada');
    raiz.hidden = true;

    const cartao = document.createElement('div');
    cartao.className = 'cartao-modal rasgada';

    const h2 = document.createElement('h2');
    h2.id = 'titulo-rasgada';
    h2.textContent = 'A metade rasgada';

    const mapas = document.createElement('div');
    mapas.className = 'rasgada__mapas';

    const folha = document.createElement('div');
    folha.className = 'rasgada__folha';
    canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 320;
    canvas.setAttribute('aria-label', 'Metade esquerda do mapa, com a beirada rasgada');
    folha.append(canvas);

    const falta = document.createElement('div');
    falta.className = 'rasgada__falta';
    falta.setAttribute('aria-hidden', 'true');
    const interr = document.createElement('span');
    interr.textContent = '?';
    falta.append(interr);

    mapas.append(folha, falta);

    const p = document.createElement('p');
    const b = document.createElement('b');
    b.textContent = 'Coruja: ';
    p.append(
      b,
      document.createTextNode(
        'Minha avó desenhou o mapa inteiro. A outra metade sumiu na névoa. Ela dizia: “Quem faz a névoa não é mau. É só quietinho.”',
      ),
    );

    const acoes = document.createElement('div');
    acoes.className = 'acoes-modal';
    btnPronto = document.createElement('button');
    btnPronto.type = 'button';
    btnPronto.className = 'botao-primario';
    btnPronto.textContent = 'Vou procurar a outra metade!';
    btnPronto.addEventListener('click', () => {
      tocar('clique');
      fechar({ concluir: true });
    });
    acoes.append(btnPronto);

    cartao.append(h2, mapas, p, acoes);
    raiz.append(cartao);
    document.body.append(raiz);
  }

  function abrir() {
    garantirDom();
    if (canvas && desenharMapa) {
      desenharMapa(canvas);
    }
    aberta = true;
    raiz.hidden = false;
    btnPronto?.focus();
  }

  function fechar({ concluir = false } = {}) {
    if (!aberta) return;
    aberta = false;
    if (raiz) raiz.hidden = true;
    if (concluir) {
      aoConcluir?.();
    } else {
      aoFechar?.();
    }
  }

  function tratarTecla(e) {
    if (!aberta) return false;
    if (e.code === 'Escape') {
      e.preventDefault();
      tocar('clique');
      fechar({ concluir: false });
      return true;
    }
    if (e.code === 'Enter') {
      e.preventDefault();
      tocar('clique');
      fechar({ concluir: true });
      return true;
    }
    if (e.code === 'Tab') {
      e.preventDefault();
      btnPronto?.focus();
      return true;
    }
    return false;
  }

  return {
    abrir,
    fechar: () => fechar({ concluir: false }),
    tratarTecla,
    estaAberta: () => aberta,
  };
}
