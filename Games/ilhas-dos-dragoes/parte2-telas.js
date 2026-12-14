// parte2-telas.js — telas novas da Parte 2 em DOM (fica no pedaço expansao.js).

import { FAIXA_DOS_CORAIS } from './ilha-parte2.js';
import { leituraProfundimetro } from './parte2.js';

const FUNDO_ESCALA_PROF = 10;

let elProf = null;
let elProfFaixa = null;
let elProfPonteiro = null;
let elProfLeitura = null;
let elProfOnde = null;
let elProfAlvo = null;

function garantirProfundimetro(hudRaiz) {
  if (elProf && elProf.parentElement === hudRaiz) return elProf;
  elProf = document.createElement('aside');
  elProf.id = 'hud-profundimetro';
  elProf.className = 'termometro profundimetro painel';
  elProf.hidden = true;

  const titulo = document.createElement('div');
  titulo.className = 'termometro__titulo';
  titulo.textContent = 'Profundidade';

  const corpo = document.createElement('div');
  corpo.className = 'profundimetro__corpo';

  const agua = document.createElement('div');
  agua.className = 'profundimetro__agua';

  elProfFaixa = document.createElement('span');
  elProfFaixa.className = 'profundimetro__faixa';
  elProfFaixa.hidden = true;

  const sup = document.createElement('span');
  sup.className = 'profundimetro__superficie';

  elProfPonteiro = document.createElement('span');
  elProfPonteiro.className = 'profundimetro__ponteiro';

  agua.append(elProfFaixa, sup, elProfPonteiro);

  const escala = document.createElement('div');
  escala.className = 'profundimetro__escala';
  escala.setAttribute('aria-hidden', 'true');
  for (const m of [0, 2, 4, 6, 8, 10]) {
    const marca = document.createElement('span');
    marca.className = 'profundimetro__marca';
    marca.style.top = `${(m / FUNDO_ESCALA_PROF) * 100}%`;
    marca.textContent = String(m);
    escala.append(marca);
  }

  corpo.append(agua, escala);

  elProfLeitura = document.createElement('div');
  elProfLeitura.className = 'termometro__leitura';

  elProfOnde = document.createElement('div');
  elProfOnde.className = 'termometro__onde';

  const alvo = document.createElement('div');
  alvo.className = 'termometro__alvo';
  alvo.append('Os corais:', document.createElement('br'));
  elProfAlvo = document.createElement('b');
  alvo.append(elProfAlvo);

  elProf.append(titulo, corpo, elProfLeitura, elProfOnde, alvo);
  hudRaiz.append(elProf);
  return elProf;
}

/** Atualiza os widgets de HUD novos da Parte 2 (atualmente o profundímetro no Cap. 4). */
export function atualizarHudParte2(hudRaiz, estado, opts = {}) {
  if (!hudRaiz) return;
  const forcado = Boolean(opts.profundimetroForcado);
  const info = leituraProfundimetro(estado);
  const ativo = forcado || info.ativo;

  if (!ativo && !elProf) return;
  const caixa = garantirProfundimetro(hudRaiz);
  caixa.hidden = !ativo;
  if (!ativo) return;

  const nivel = estado?.nivel ?? 'aventura';
  const faixa = FAIXA_DOS_CORAIS[nivel] ?? FAIXA_DOS_CORAIS.aventura;
  const prof = opts.profundidadeForcada !== null && opts.profundidadeForcada !== undefined
    ? Math.max(0, Number(opts.profundidadeForcada))
    : info.profundidade;
  const pct = m => (Math.min(FUNDO_ESCALA_PROF, Math.max(0, m)) / FUNDO_ESCALA_PROF) * 100;
  const comCor = nivel === 'passeio';
  const certo = prof >= faixa[0] && prof <= faixa[1];
  const cor = comCor ? (certo ? '#3fae5a' : (prof < faixa[0] ? '#f0b429' : '#3a5fb0')) : '#1d6f93';

  elProfFaixa.hidden = !comCor;
  if (comCor) {
    elProfFaixa.style.top = `${pct(faixa[0])}%`;
    elProfFaixa.style.height = `${pct(faixa[1]) - pct(faixa[0])}%`;
  }
  elProfPonteiro.style.top = `${pct(prof)}%`;
  elProfPonteiro.style.background = cor;

  const leitura = prof.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  elProfLeitura.textContent = `${leitura} m`;
  elProfLeitura.style.color = comCor ? cor : '';
  elProfOnde.textContent = prof > 0 ? 'até o fundo, aqui' : 'mergulhe para medir';
  elProfAlvo.textContent = `${faixa[0]} a ${faixa[1]} m`;
  caixa.setAttribute('aria-label', `Profundímetro: ${leitura} metros`);
}
