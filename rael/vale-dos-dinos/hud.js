// hud.js — monta e atualiza o HUD sem texto do Vale dos Dinos (Etapa 1B).
// Regra D8: nenhuma palavra visível, só figura, número e nome da tecla.
import { alternarMudo, estaMudo } from '../../shared/sons.js';
import { FIGURA_ESTRELA, FIGURA_OVO, ORDEM_DINOS } from './dados.js';

const NOMES_DINOS = Object.freeze({
  rex: 'Tiranossauro',
  tri: 'Tricerátops',
  braq: 'Braquiossauro',
  ptero: 'Pteranodonte',
});

const BALAO_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 10C25 10 8 25 8 45c0 12 6 22 16 28l-6 19 24-12c3 .4 5 .6 8 .6 25 0 42-15 42-35S75 10 50 10z" fill="#fff"/><path d="M38 37c1-8 7-12 13-12 8 0 13 5 13 11 0 9-12 9-12 18" fill="none" stroke="#e06a12" stroke-width="8" stroke-linecap="round"/><circle cx="52" cy="66" r="5.2" fill="#e06a12"/></svg>';
const SOM_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 38h16l24-20v64L30 62H14z" fill="#fff"/><path d="M66 34c7 9 7 23 0 32M78 24c13 15 13 37 0 52" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>';
const MUDO_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 38h16l24-20v64L30 62H14z" fill="#fff"/><path d="M64 36l24 28M88 36L64 64" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/></svg>';
const PLAY_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M28 16l56 34-56 34z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/></svg>';
const CASA_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M12 50L50 16l38 34M24 44v40h52V44" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M43 84V62h14v22" fill="#fff"/></svg>';
const PAUSA_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M34 22v56M66 22v56" stroke="#21384d" stroke-width="17" stroke-linecap="round"/></svg>';

function tirarFoco(el) {
  if (el && typeof el.blur === 'function') el.blur();
}

export function criarHud(raiz, {
  retratos = {},
  aoComecar = null,
  aoTrocarDino = null,
  aoAcao = null,
  aoAjuda = null,
  aoPausa = null,
  aoContinuar = null,
  aoAlternarSom = null,
} = {}) {
  if (!raiz) return null;
  raiz.hidden = false;

  raiz.innerHTML = `
    <div class="comeco" data-bloco="escolha" hidden>
      <button type="button" data-ref="comecar" aria-label="Brincar">${PLAY_SVG}</button>
    </div>
    <div class="hud-jogo" data-bloco="jogo" hidden>
      <div class="balao" data-ref="balao" hidden></div>
      <div class="estrelas placa" data-ref="estrelas" role="img" aria-label="0 de 10 estrelas"></div>
      <div class="missao placa" data-ref="missao" hidden></div>
      <button type="button" class="redondo placa pausa" data-ref="pausa" aria-label="Pausa">${PAUSA_SVG}</button>
      <div class="dinos" data-bloco="dinos"></div>
      <button type="button" class="redondo placa acao" data-ref="acao" aria-label="Fazer" hidden>
        <img src="${FIGURA_OVO}" alt="">
        <span class="tecla tecla--espaco"></span>
      </button>
      <button type="button" class="redondo ajuda" data-ref="ajuda" aria-label="Ajuda">
        ${BALAO_SVG}
        <span class="tecla">Enter</span>
      </button>
      <div class="aviso-dino" data-bloco="aviso-dino" hidden><img src="${FIGURA_OVO}" alt=""></div>
      <div class="figurinha-premio" data-bloco="figurinha" hidden><img src="${FIGURA_OVO}" alt=""></div>
      <p class="roteiro" data-bloco="roteiro" aria-live="polite" hidden></p>
    </div>
    <div class="veu" data-bloco="pausa" role="dialog" aria-modal="true" aria-label="Pausa" hidden>
      <div class="menu placa">
        <button type="button" class="ir" data-ref="continuar" aria-label="Continuar">${PLAY_SVG}</button>
        <button type="button" data-ref="som" aria-label="Som" aria-pressed="false">${SOM_SVG}</button>
        <button type="button" data-ref="inicio" aria-label="Início">${CASA_SVG}</button>
      </div>
    </div>
  `;

  const elEscolha = raiz.querySelector('[data-bloco="escolha"]');
  const elJogo = raiz.querySelector('[data-bloco="jogo"]');
  const elPausa = raiz.querySelector('[data-bloco="pausa"]');
  const elEstrelas = raiz.querySelector('[data-ref="estrelas"]');
  const elMissao = raiz.querySelector('[data-ref="missao"]');
  const elDinos = raiz.querySelector('[data-bloco="dinos"]');
  const elAcao = raiz.querySelector('[data-ref="acao"]');
  const elAcaoImg = elAcao.querySelector('img');
  const elAjuda = raiz.querySelector('[data-ref="ajuda"]');
  const elBalao = raiz.querySelector('[data-ref="balao"]');
  const elAviso = raiz.querySelector('[data-bloco="aviso-dino"]');
  const elAvisoImg = elAviso.querySelector('img');
  const elFigurinha = raiz.querySelector('[data-bloco="figurinha"]');
  const elFigurinhaImg = elFigurinha.querySelector('img');
  const elRoteiro = raiz.querySelector('[data-bloco="roteiro"]');

  const btnComecar = raiz.querySelector('[data-ref="comecar"]');
  const btnPausa = raiz.querySelector('[data-ref="pausa"]');
  const btnContinuar = raiz.querySelector('[data-ref="continuar"]');
  const btnSom = raiz.querySelector('[data-ref="som"]');
  const btnInicio = raiz.querySelector('[data-ref="inicio"]');

  let timerAviso = 0;
  const premios = [];
  let ultimaEstrelaKey = '';
  let regiaoDasEstrelas = null;
  let ultimaMissaoKey = '';
  let ultimosDinosKey = '';
  let estadoAjudaAtual = '';

  function atualizarBotaoSom() {
    const mudo = estaMudo();
    btnSom.setAttribute('aria-pressed', String(mudo));
    btnSom.innerHTML = mudo ? MUDO_SVG : SOM_SVG;
  }
  atualizarBotaoSom();

  btnComecar.addEventListener('click', () => {
    tirarFoco(btnComecar);
    aoComecar?.();
  });

  btnPausa.addEventListener('click', () => {
    tirarFoco(btnPausa);
    aoPausa?.();
  });

  btnContinuar.addEventListener('click', () => {
    tirarFoco(btnContinuar);
    aoContinuar?.();
  });

  btnSom.addEventListener('click', () => {
    const mudo = alternarMudo();
    atualizarBotaoSom();
    aoAlternarSom?.(mudo);
  });

  btnInicio.addEventListener('click', () => {
    window.location.href = '../index.html';
  });

  elAcao.addEventListener('click', () => {
    tirarFoco(elAcao);
    aoAcao?.();
  });

  elAjuda.addEventListener('click', () => {
    tirarFoco(elAjuda);
    aoAjuda?.();
  });

  function mostrarTela(tela) {
    elEscolha.hidden = tela !== 'escolha';
    elJogo.hidden = tela === 'escolha';
    const pausado = tela === 'pausa';
    elPausa.hidden = !pausado;
    elJogo.inert = pausado;
    if (pausado) {
      atualizarBotaoSom();
      btnContinuar.focus();
    } else if (tela === 'jogo') {
      tirarFoco(document.activeElement);
    }
  }

  /** As casas só são refeitas quando muda a região ou o total: refazer a cada estrela cortava a festa das 10. */
  function atualizarEstrelas({ regiao = '', pegas = 0, total = 10, nova = false } = {}) {
    const chave = `${regiao}/${pegas}/${total}/${nova ? 1 : 0}`;
    if (chave === ultimaEstrelaKey) return;
    ultimaEstrelaKey = chave;
    elEstrelas.setAttribute('aria-label', `${pegas} de ${total} estrelas`);
    if (elEstrelas.children.length !== total || regiao !== regiaoDasEstrelas) {
      const vira = regiaoDasEstrelas !== null && regiao !== regiaoDasEstrelas;
      regiaoDasEstrelas = regiao;
      elEstrelas.innerHTML = `<img src="${FIGURA_ESTRELA}" alt=""${vira ? ' class="vira"' : ''}>`.repeat(total);
    }
    [...elEstrelas.children].forEach((img, i) => {
      img.classList.toggle('tem', i < pegas);
      img.classList.toggle('nova', nova && i === pegas - 1);
    });
  }

  function celebrarEstrelas() {
    elEstrelas.querySelectorAll('img.tem').forEach((img, i) => {
      img.classList.remove('onda', 'vira');
      setTimeout(() => {
        img.classList.add('onda');
        setTimeout(() => img.classList.remove('onda'), 1100);
      }, i * 70);
    });
  }

  function atualizarMissao(dados) {
    if (!dados) {
      if (ultimaMissaoKey !== 'none') {
        ultimaMissaoKey = 'none';
        elMissao.hidden = true;
        elMissao.innerHTML = '';
      }
      return;
    }
    const { quem, figura, feitas = 0, total = 0 } = dados;
    const chave = `${quem}|${figura}|${feitas}|${total}`;
    if (chave === ultimaMissaoKey) return;
    ultimaMissaoKey = chave;
    elMissao.hidden = false;
    const srcQuem = retratos[quem] ?? quem ?? '';
    elMissao.innerHTML = `<span class="missao__quem"><img src="${srcQuem}" alt=""></span>${Array.from({ length: total }, (_, i) => `<span class="missao__casa ${i < feitas ? 'missao__casa--feita' : ''}"${i ? '' : ' data-ref="casa"'}><img src="${figura}" alt=""></span>`).join('')}`;
  }

  function atualizarDinos({ sou = 'rex', nascidos = ['rex'], chamar = null } = {}) {
    const chave = `${sou}|${nascidos.join(',')}|${chamar || ''}`;
    if (chave === ultimosDinosKey) return;
    ultimosDinosKey = chave;
    elDinos.innerHTML = ORDEM_DINOS.map((esp, i) => {
      const nasceu = nascidos.includes(esp);
      const ref = i === 0 ? ' data-ref="dino"' : '';
      if (!nasceu) {
        return `<button type="button" class="ovo" disabled${ref} aria-label="Ovo"><img src="${FIGURA_OVO}" alt=""></button>`;
      }
      const classes = [];
      if (esp === sou) classes.push('sou');
      if (chamar === esp && esp !== sou) classes.push('chamar');
      return `<button type="button" class="${classes.join(' ')}" data-dino="${esp}"${ref} aria-label="${NOMES_DINOS[esp]}"><img src="${retratos[esp] ?? ''}" alt=""><span class="tecla">${i + 1}</span></button>`;
    }).join('');
    elDinos.querySelectorAll('button[data-dino]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tirarFoco(btn);
        aoTrocarDino?.(btn.dataset.dino);
      });
    });
  }

  function atualizarAcao(src = null) {
    if (!src) {
      elAcao.hidden = true;
      return;
    }
    if (elAcaoImg.getAttribute('src') !== src) elAcaoImg.setAttribute('src', src);
    elAcao.hidden = false;
  }

  function atualizarAjuda(estado = '') {
    if (estado === estadoAjudaAtual) return;
    estadoAjudaAtual = estado;
    elAjuda.classList.toggle('ajuda--falando', estado === 'falando');
    elAjuda.classList.toggle('ajuda--chamando', estado === 'chamando');
    elAjuda.innerHTML = `${estado === 'falando' ? SOM_SVG : BALAO_SVG}<span class="tecla">Enter</span>`;
  }

  function atualizarBalao(dados) {
    if (!dados || !dados.visivel) {
      elBalao.hidden = true;
      return;
    }
    const { x, y, figura, quantidade = 1 } = dados;
    elBalao.hidden = false;
    elBalao.style.left = `${Math.round(x)}px`;
    elBalao.style.top = `${Math.round(y)}px`;
    const html = `<img src="${figura}" alt="">`.repeat(Math.max(1, Math.min(5, quantidade)));
    if (elBalao.innerHTML !== html) elBalao.innerHTML = html;
  }

  function mostrarAvisoDino(especie, nascido = false) {
    clearTimeout(timerAviso);
    elAvisoImg.src = nascido && retratos[especie] ? retratos[especie] : FIGURA_OVO;
    elAviso.hidden = false;
    timerAviso = setTimeout(() => { elAviso.hidden = true; }, 2000);
  }

  /** Uma de cada vez, em silêncio. `conquista` ganha a moldura de medalha. */
  function mostrarFigurinha(src, { conquista = false } = {}) {
    if (!src) return;
    premios.push({ src, conquista });
    if (premios.length === 1) mostrarPremio();
  }

  function mostrarPremio() {
    const [premio] = premios;
    elFigurinha.hidden = !premio;
    if (!premio) return;
    elFigurinhaImg.src = premio.src;
    elFigurinha.classList.toggle('figurinha-premio--conquista', premio.conquista);
    setTimeout(() => {
      premios.shift();
      elFigurinha.hidden = true;
      setTimeout(mostrarPremio, 250); // some e volta: dá para ver que é outra
    }, 2800);
  }

  function mostrarRoteiro(texto) {
    if (!texto) {
      elRoteiro.hidden = true;
      elRoteiro.textContent = '';
      return;
    }
    elRoteiro.textContent = texto;
    elRoteiro.hidden = false;
  }

  return {
    mostrarTela,
    atualizarEstrelas,
    celebrarEstrelas,
    atualizarMissao,
    atualizarDinos,
    atualizarAcao,
    atualizarAjuda,
    atualizarBalao,
    mostrarAvisoDino,
    mostrarFigurinha,
    mostrarRoteiro,
    atualizarBotaoSom,
  };
}
