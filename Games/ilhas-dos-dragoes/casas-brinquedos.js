// casas-brinquedos.js — as telas dos brinquedos das casas: o painel à direita, com a cena à vista.
//
// Cada brinquedo é `{ raiz, atualizar(dt), quadro(), tecla(e) }`. A conta e as regras moram no arquivo da casa
// (`casa-brasa.js`…); aqui só se desenha e se avisa. Tudo funciona só com o teclado e só com o mouse.

import {
  FALAS_BRASA, PLACAS, TEMPERATURA, apostar, derreter, dicaDoBrasa, geloQueResta, guardarBrinquedoBrasa,
  lerBrinquedoBrasa, placasDoNivel, porNaOrdem, recomecarOrdem, responderVezes,
} from './casa-brasa.js';
import { criarElemento as el } from './elementos.js';

const FIG = nome => `/figuras/dragoes/${nome}.svg`;
const NA_PLACA = Object.freeze({ cobre: 'no cobre', obsidiana: 'na obsidiana', pomes: 'na pedra-pomes' });

const dica = texto => (texto ? el('p', { class: 'mesa__dica', role: 'status' }, el('img', { src: FIG('coruja'), alt: '' }), el('span', { texto })) : null);
const paragrafo = (texto, classe = null) => el('p', { class: classe, texto });
const tecla = texto => el('kbd', { texto });
const numeroDaTecla = e => /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? null;

/** O campo de número com “Conferir”. Enter também confere. */
function digitar(rotulo, aoConferir) {
  const campo = el('input', { id: 'casa-resposta', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 3 });
  campo.addEventListener('input', () => { campo.value = campo.value.replace(/\D/g, ''); });
  const form = el('form', { class: 'casa-conta' }, el('label', { for: 'casa-resposta', texto: rotulo }), campo, el('button', { type: 'submit', class: 'botao-primario', texto: 'Conferir' }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (campo.value) aoConferir(campo.value);
    else campo.focus();
  });
  return form;
}

/** O painel com título, corpo e “Sair”. `mostrar(filhos)` troca o corpo e devolve o foco para onde ele estava. */
function criarPainelDaCasa(titulo, figura, aoSair) {
  const nome = el('span', { texto: titulo });
  const corpo = el('div', { class: 'casa-painel__corpo' });
  const raiz = el('section', { class: 'casa-painel painel', role: 'dialog', 'aria-label': titulo },
    el('h2', {}, el('img', { src: FIG(figura), alt: '' }), nome),
    corpo,
    el('button', { type: 'button', class: 'aviso-botao casa-painel__sair', fazer: aoSair }, 'Sair ', tecla('Esc')));
  const focaveis = () => [...corpo.querySelectorAll('button, input')];
  return {
    raiz,
    corpo,
    mostrar(novoTitulo, filhos, { manterFoco = false } = {}) {
      const antes = manterFoco ? focaveis().indexOf(document.activeElement) : -1;
      nome.textContent = novoTitulo;
      raiz.setAttribute('aria-label', novoTitulo);
      corpo.replaceChildren(...filhos.filter(Boolean));
      const lista = focaveis();
      (lista[antes] ?? lista[0] ?? raiz.querySelector('.casa-painel__sair'))?.focus();
    },
  };
}

// ------------------------------------------------------------------------------------------------- brasa

/** Uma linha de placa. `t`: o relógio, para a barra; sem ele, a placa está inteira e mostra a temperatura. */
function linhaDaPlaca(p, i, { t = null, fazer = null, fim = null, posta = false } = {}) {
  const partes = [];
  if (fazer) partes.push(tecla(String(i + 1)));
  partes.push(el('span', { class: `placa-amostra placa-amostra--${p.id}`, 'aria-hidden': 'true' }));
  const barra = t === null ? null : el('i');
  partes.push(el('span', { class: 'placa-nome' }, el('b', { texto: p.nome }), barra ? el('span', { class: 'placa-barra', role: 'img' }, barra) : el('small', { texto: p.de })));
  const direita = fim ?? el('span', { class: 'placa-grau', texto: `${TEMPERATURA} °C` });
  partes.push(direita);
  const linha = el(fazer ? 'button' : 'div', { ...(fazer ? { type: 'button', fazer } : {}), class: `placa-linha${posta ? ' placa-linha--posta' : ''}` }, ...partes);
  const atualizar = (tempo) => {
    if (!barra) return;
    const resta = geloQueResta(p.id, tempo);
    barra.style.width = `${Math.round(resta * 100)}%`;
    const leitura = resta > 0.66 ? 'resta quase todo o gelo' : (resta > 0.33 ? 'resta mais ou menos a metade do gelo' : (resta > 0 ? 'resta pouco gelo' : 'o gelo derreteu'));
    if (barra.parentElement.getAttribute('aria-label') !== leitura) barra.parentElement.setAttribute('aria-label', leitura);
    const texto = resta > 0 ? 'derretendo' : `${p.segundos} s`;
    if (direita.textContent !== texto) direita.textContent = texto;
  };
  if (t !== null) atualizar(t);
  return { li: el('li', {}, linha), linha, atualizar };
}

export function criarBrinquedoBrasa({ nivel, dados, aoGuardar, aoConcluir, aoSair, tocar }) {
  const painel = criarPainelDaCasa('O gelo que derrete', 'placas', aoSair);
  let b = lerBrinquedoBrasa(dados, nivel);
  let linhas = [];
  let relogio = null;
  /** O que as teclas 1, 2 e 3 fazem agora. */
  let teclas = [];

  function mudar(novo, { som = null, manterFoco = false } = {}) {
    const guardar = novo !== b;
    b = novo;
    if (guardar) aoGuardar(guardarBrinquedoBrasa(b));
    if (som) tocar(som);
    desenhar({ manterFoco });
  }
  const lista = itens => el('ol', { class: 'placas' }, ...itens.map(i => i.li));

  function desenhar(opcoes = {}) {
    teclas = [];
    relogio = null;
    linhas = [];
    if (b.fase === 'aposta') {
      const placas = placasDoNivel(nivel);
      teclas = placas.map(p => () => mudar(apostar(b, p.id, nivel), { som: 'clique' }));
      painel.mostrar('O gelo que derrete', [
        paragrafo(FALAS_BRASA.aposta),
        lista(placas.map((p, i) => linhaDaPlaca(p, i, { fazer: teclas[i] }))),
        paragrafo('Aposta não tem certo nem errado. É só para ver depois!', 'casa-nota'),
      ]);
      return;
    }
    if (b.fase === 'derrete') {
      relogio = el('b', { texto: `${Math.floor(b.t)} s` });
      linhas = placasDoNivel(nivel).map((p, i) => linhaDaPlaca(p, i, { t: b.t }));
      painel.mostrar('O gelo que derrete', [
        el('div', { class: 'casa-relogio' }, relogio, el('span', { texto: 'relógio acelerado' })),
        lista(linhas),
        paragrafo(`Você apostou ${NA_PLACA[b.aposta]}. ${b.aposta === 'cobre' ? FALAS_BRASA.aposta_certa : FALAS_BRASA.aposta_outra}`, 'casa-nota'),
      ]);
      return;
    }
    if (b.fase === 'pergunta' && nivel === 'desafio') {
      painel.mostrar('Quantas vezes?', [
        lista(PLACAS.map((p, i) => linhaDaPlaca(p, i, { t: b.t }))),
        paragrafo('O tempo do gelo na pedra-pomes foi quantas vezes o tempo no cobre?'),
        digitar('Vezes:', texto => mudar(responderVezes(b, texto))),
        dica(dicaDoBrasa(b, nivel)),
      ]);
      return;
    }
    if (b.fase === 'pergunta') {
      const misturadas = [PLACAS[2], PLACAS[0], PLACAS[1]];
      teclas = misturadas.map(p => () => mudar(porNaOrdem(b, p.id), { manterFoco: true }));
      painel.mostrar('Quem derreteu primeiro?', [
        paragrafo('Clique nas placas, da mais rápida para a mais lenta.'),
        lista(misturadas.map((p, i) => {
          const lugar = PLACAS.indexOf(p);
          const posta = lugar < b.postas;
          return linhaDaPlaca({ ...p, de: `derreteu em ${p.segundos} s` }, i, { fazer: teclas[i], posta, fim: el('span', { class: 'placa-lugar', texto: posta ? `${lugar + 1}.º` : '' }) });
        })),
        dica(dicaDoBrasa(b, nivel)),
        el('button', { type: 'button', class: 'aviso-botao', texto: 'Começar de novo', fazer: () => mudar(recomecarOrdem(b)) }),
      ], opcoes);
      return;
    }
    painel.mostrar('Achamos a parede!', [
      lista(placasDoNivel(nivel).map((p, i) => linhaDaPlaca(p, i, { t: b.t }))),
      paragrafo(FALAS_BRASA.surpresa),
      el('button', { type: 'button', class: 'botao-primario', texto: 'Fazer a parede', fazer: aoConcluir }),
    ]);
  }
  desenhar();

  return {
    raiz: painel.raiz,
    atualizar(dt) {
      if (b.fase !== 'derrete') return;
      const antes = b;
      const novo = derreter(b, dt, nivel);
      for (const p of placasDoNivel(nivel)) if (geloQueResta(p.id, antes.t) > 0 && geloQueResta(p.id, novo.t) <= 0) tocar('respingo');
      if (novo.fase !== 'derrete') { mudar(novo, { som: 'acerto' }); return; }
      b = novo;
      relogio.textContent = `${Math.floor(b.t)} s`;
      linhas.forEach(l => l.atualizar(b.t));
    },
    /** O que a cena mostra: quanto resta de cada cubo. */
    quadro: () => ({ especie: 'brasa', resta: Object.fromEntries(PLACAS.map(p => [p.id, geloQueResta(p.id, b.t)])) }),
    /** Fechar no meio guarda o relógio onde ele parou. */
    aoFechar() { if (b.fase === 'derrete') aoGuardar(guardarBrinquedoBrasa(b)); },
    tecla(e) {
      const n = numeroDaTecla(e);
      if (n && teclas[n - 1]) { e.preventDefault(); teclas[n - 1](); }
    },
  };
}
