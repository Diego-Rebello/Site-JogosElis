// telas.js — marcação-alvo do HUD em cada vista. Nenhuma palavra: só figura, número e tecla.
import { alvos, desenhar, naTela, retrato, vista } from './cena.js';

const F = '/figuras/dragoes';
const tela = new URLSearchParams(location.search).get('tela');
const BALAO = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 10C25 10 8 25 8 45c0 12 6 22 16 28l-6 19 24-12c3 .4 5 .6 8 .6 25 0 42-15 42-35S75 10 50 10z" fill="#fff"/><path d="M38 37c1-8 7-12 13-12 8 0 13 5 13 11 0 9-12 9-12 18" fill="none" stroke="#e06a12" stroke-width="8" stroke-linecap="round"/><circle cx="52" cy="66" r="5.2" fill="#e06a12"/></svg>';
const SOM = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 38h16l24-20v64L30 62H14z" fill="#fff"/><path d="M66 34c7 9 7 23 0 32M78 24c13 15 13 37 0 52" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>';
const PLAY = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M28 16l56 34-56 34z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/></svg>';
const CASA = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M12 50L50 16l38 34M24 44v40h52V44" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M43 84V62h14v22" fill="#fff"/></svg>';

const estrelas = (n, nova = 0) => `<div class="estrelas placa" data-ref="estrelas" role="img" aria-label="${n} de 10 estrelas">${Array.from({ length: 10 }, (_, i) => `<img src="${F}/estrela.svg" alt="" class="${i < n ? 'tem' : ''} ${i === nova - 1 ? 'nova' : ''}">`).join('')}</div>`;
const missao = (quem, figura, feitas, total) => `<div class="missao placa" data-ref="missao"><span class="missao__quem"><img src="${quem}" alt=""></span>${Array.from({ length: total }, (_, i) => `<span class="missao__casa ${i < feitas ? 'missao__casa--feita' : ''}" data-ref="${i ? '' : 'casa'}"><img src="${figura}" alt=""></span>`).join('')}</div>`;
const pausa = `<button class="redondo placa pausa" data-ref="pausa" aria-label="Pausa"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M34 22v56M66 22v56" stroke="#21384d" stroke-width="17" stroke-linecap="round"/></svg></button>`;
const ajuda = (estado = '') => `<button class="redondo ajuda ${estado && `ajuda--${estado}`}" data-ref="ajuda" aria-label="Ajuda">${estado === 'falando' ? SOM : BALAO}<span class="tecla">Enter</span></button>`;
const acao = img => `<button class="redondo placa acao" data-ref="acao" aria-label="Fazer"><img src="${img}" alt=""><span class="tecla tecla--espaco"></span></button>`;
const R = Object.fromEntries(['rex', 'tri', 'braq', 'ptero'].map(e => [e, retrato(e)]));
const dinos = (sou, tem) => `<div class="dinos">${['rex', 'tri', 'braq', 'ptero'].map((e, i) => (i < tem ? `<button class="${e === sou ? 'sou' : ''}" data-ref="${i ? '' : 'dino'}" aria-label="Dino ${i + 1}"><img src="${R[e]}" alt=""><span class="tecla">${i + 1}</span></button>` : `<button class="ovo" disabled><img src="${OVO}" alt=""></button>`)).join('')}</div>`;
const OVO = './figuras/ovo-pintado.svg';

const HUD = {
  jogo: () => estrelas(3, 3) + missao(R.tri, OVO, 1, 3) + pausa + dinos('rex', 1) + ajuda(),
  ovos: () => estrelas(8) + missao(R.tri, OVO, 2, 3) + pausa + dinos('rex', 1) + acao(OVO) + ajuda(),
  ajuda: () => estrelas(5) + missao(R.tri, OVO, 1, 3) + pausa + dinos('rex', 1) + ajuda('falando'),
  rugido: () => estrelas(7) + missao(R.braq, `${F}/fruto.svg`, 1, 3) + pausa + dinos('rex', 1) + acao(`${F}/som.svg`) + ajuda('chamando'),
  lago: () => estrelas(4) + pausa + dinos('braq', 3) + ajuda(),
  pedras: () => estrelas(4) + missao(R.tri, `./figuras/pedra.svg`, 1, 3) + pausa + dinos('tri', 2) + ajuda(),
  ossos: () => estrelas(6) + pausa + dinos('tri', 2) + ajuda(),
  voo: () => estrelas(6) + pausa + dinos('ptero', 4) + ajuda(),
  escolha: () => `<div class="comeco"><button data-ref="comecar" aria-label="Brincar">${PLAY}</button></div>`,
};
const TELAS = {
  pausa: () => `<div class="veu"><div class="menu placa"><button class="ir" data-ref="continuar" aria-label="Continuar">${PLAY}</button><button aria-label="Som">${SOM}</button><button aria-label="Início">${CASA}</button></div></div>`,
};
desenhar();
document.getElementById('hud').innerHTML = (HUD[vista]?.() ?? '') + (TELAS[tela]?.() ?? '');
if (alvos.mae) {
  const b = document.createElement('div'); const p = naTela(alvos.mae); b.className = 'balao'; b.dataset.ref = 'balao'; b.style.left = `${p.x}px`; b.style.top = `${p.y}px`;
  b.innerHTML = `<img src="${OVO}" alt="">`.repeat(vista === 'ovos' ? 1 : 2); document.getElementById('hud').prepend(b);
}
await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
await document.fonts.ready;
desenhar();
document.title = 'pronto';
