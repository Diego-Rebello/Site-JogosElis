// parte3-telas.js — painéis e telas novas da Parte 3 em DOM (fica no pedaço expansao.js).

import { PRIMEIRO_PODER } from './ilha-parte3.js';
import {
  FIGURA_DA_ESPECIE, TITULOS_LICAO, estadoFilhotesEscola, obterParte3,
} from './parte3.js';

let elEscola = null;
let elEscolaLicao = null;
let elEscolaFila = null;
let assinaturaEscola = '';

const corCss = n => `#${Number(n).toString(16).padStart(6, '0')}`;

function criarChipFilhote(especie, tamanho = 32) {
  const chip = document.createElement('span');
  chip.className = 'chip-filhote';
  const cor = PRIMEIRO_PODER[especie]?.cor ?? 0xffffff;
  chip.style.setProperty('--cor', corCss(cor));
  chip.style.setProperty('--tam', `${tamanho}px`);
  const img = document.createElement('img');
  img.src = `/figuras/dragoes/${FIGURA_DA_ESPECIE[especie] ?? 'dragao'}.svg`;
  img.alt = '';
  chip.append(img);
  return chip;
}

function garantirPainelEscola(hudRaiz) {
  if (elEscola && elEscola.parentElement === hudRaiz) return elEscola;
  elEscola = document.createElement('aside');
  elEscola.id = 'hud-escola-parte3';
  elEscola.className = 'escola painel';
  elEscola.dataset.ref = 'escola';
  elEscola.setAttribute('aria-label', 'Escola de voo');
  elEscola.hidden = true;

  const titulo = document.createElement('div');
  titulo.className = 'escola__titulo';
  titulo.textContent = 'Escola de voo';

  elEscolaLicao = document.createElement('div');
  elEscolaLicao.className = 'escola__licao';

  elEscolaFila = document.createElement('ol');
  elEscolaFila.className = 'escola__fila';

  elEscola.append(titulo, elEscolaLicao, elEscolaFila);
  hudRaiz.append(elEscola);
  return elEscola;
}

/** Atualiza os widgets de HUD novos da Parte 3 (painel “Escola de voo” na 3B). */
export function atualizarHudParte3(hudRaiz, estado, opts = {}) {
  if (!hudRaiz) return;
  const p3 = obterParte3(estado?.ilhaNova);
  const forcada = opts.telaDev === 'licao';
  const ativa = forcada || (estado?.etapa === 'jogando' && p3.etapa === 'escola');

  if (!ativa && !elEscola) return;
  const painel = garantirPainelEscola(hudRaiz);
  painel.hidden = !ativa;
  if (!ativa) {
    assinaturaEscola = '';
    return;
  }

  const licao = forcada && opts.valorDev ? Math.max(1, Math.min(3, Math.floor(Number(opts.valorDev)))) : (p3.licao ?? 1);
  const linhas = estadoFilhotesEscola(estado);
  const ass = `${licao}|${linhas.map(l => `${l.especie}:${l.nome}:${l.estado}`).join(',')}`;
  if (ass === assinaturaEscola) return;
  assinaturaEscola = ass;

  elEscolaLicao.textContent = `Lição ${licao} de 3 · ${TITULOS_LICAO[licao] ?? TITULOS_LICAO[1]}`;
  elEscolaFila.replaceChildren(
    ...linhas.map((item) => {
      const li = document.createElement('li');
      li.className = `escola__filhote escola__filhote--${item.estado}`;

      const nome = document.createElement('span');
      nome.className = 'escola__nome';
      nome.textContent = item.nome;

      const est = document.createElement('span');
      est.className = 'escola__estado';
      est.textContent = item.rotulo;

      li.append(criarChipFilhote(item.especie, 32), nome, est);
      return li;
    }),
  );
}
