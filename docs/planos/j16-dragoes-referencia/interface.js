// interface.js — a parte de HTML/CSS da referência (HUD, mapa e caderno).
// NÃO desenha interface em canvas: só o MAPA é um <canvas>, e ele é calculado a partir de
// mundo.js (pixel por pixel), nunca desenhado à mão por coordenadas.
//
//   ?vista=jogo&hud   HUD por cima do jogo
//   ?vista=mapa       tela do mapa (M)
//   ?vista=caderno    tela do Caderno da Exploradora (C)

import { ILHAS, LUGARES, GRADE, alturaDoTerreno, corDoChao, inclinacao, ruido, quadradoDe, rumoDe } from './mundo.js';

const url = new URLSearchParams(location.search);
const vista = url.get('vista') || 'jogo';

// ---------------- bússola (faixa no alto) ----------------
// O jogo chama montarBussola(direcaoEmGraus) a cada quadro; 0 = norte, 90 = leste.
export function montarBussola(el, direcao) {
  const faixa = el.querySelector('.bussola__faixa');
  faixa.replaceChildren();
  const largura = el.clientWidth || 420;
  const pxPorGrau = largura / 140; // a faixa mostra 140° de horizonte
  for (let g = -180; g <= 540; g += 15) {
    const delta = ((g - direcao + 540) % 360) - 180;
    if (Math.abs(delta) > 70) continue;
    const x = largura / 2 + delta * pxPorGrau;
    const span = document.createElement('span');
    const grau = ((g % 360) + 360) % 360;
    if (grau % 45 === 0) {
      span.className = `bussola__rumo${grau === 0 ? ' bussola__rumo--norte' : ''}${grau % 90 ? ' bussola__rumo--meio' : ''}`;
      span.textContent = rumoDe(grau);
    } else {
      span.className = 'bussola__tique';
    }
    span.style.left = `${x}px`;
    faixa.append(span);
  }
}

// ---------------- mapa calculado do relevo ----------------
function hexParaRgb(h) { return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; }

export function desenharMapa(canvas, { explorado = () => 1 } = {}) {
  const N = canvas.width; // 1 px = 1600/N metros
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(N, N);
  const raso = [96, 214, 224];
  const fundo = [38, 110, 170];
  const nevoa = [241, 236, 224];
  for (let py = 0; py < N; py += 1) {
    for (let px = 0; px < N; px += 1) {
      const x = GRADE.origem + (px + 0.5) * (1600 / N);
      const z = GRADE.origem + (py + 0.5) * (1600 / N);
      const y = alturaDoTerreno(x, z);
      let rgb;
      if (y < 0) {
        const t = Math.min(1, -y / 8);
        rgb = raso.map((c, i) => c + (fundo[i] - c) * t);
      } else {
        rgb = hexParaRgb(corDoChao(x, y, z, inclinacao(x, z, 4), ruido(x / 9, z / 9, 5)));
        // sombreado de relevo: luz vinda do noroeste
        const dh = alturaDoTerreno(x - 4, z - 4) - y;
        const luz = Math.max(0.72, Math.min(1.18, 1 + dh * 0.05));
        rgb = rgb.map(c => c * luz);
      }
      const visto = explorado(x, z); // 0 = névoa, 1 = explorado (com borda suave)
      if (visto < 1) {
        const n = ruido(x / 140, z / 140, 3) * 0.06 + ruido(x / 55, z / 55, 8) * 0.03;
        const cor = nevoa.map(c => c * (0.95 + n));
        rgb = rgb.map((c, i) => c * visto + cor[i] * (1 - visto));
      }
      const k = (py * N + px) * 4;
      img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** Converte (x, z) do mundo em % da largura/altura do mapa (para posicionar ícones em HTML). */
export const noMapa = (x, z) => ({ left: `${((x - GRADE.origem) / 1600) * 100}%`, top: `${((z - GRADE.origem) / 1600) * 100}%` });

// ---------------- montagem das telas da referência ----------------

function iconeNoMapa(camada, { x, z, figura, rotulo, classe = '' }) {
  const el = document.createElement('div');
  el.className = `mapa__marca ${classe}`;
  Object.assign(el.style, noMapa(x, z));
  el.innerHTML = `<img src="./figuras/${figura}.svg" alt="">${rotulo ? `<span>${rotulo}</span>` : ''}`;
  camada.append(el);
}

if (document.body.classList.contains('com-hud') || vista === 'jogo') {
  const b = document.querySelector('.bussola');
  if (b) montarBussola(b, 0); // voando para o norte
}

if (vista === 'mapa') {
  document.body.classList.add('com-mapa');
  const canvas = document.querySelector('.mapa__canvas');
  // na referência: Ninho, Floresta e Lagoa exploradas; o resto coberto de névoa
  const conhecidas = ['ninho', 'floresta', 'lagoa'];
  const suave = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  const explorado = (x, z) => Math.max(
    ...ILHAS.filter(i => conhecidas.includes(i.id)).map(i => 1 - suave(i.raio * 1.1, i.raio * 1.35, Math.hypot(x - i.x, z - i.z))),
  );
  desenharMapa(canvas, { explorado });
  const camada = document.querySelector('.mapa__marcas');
  for (const l of LUGARES) {
    if (!['ninho', 'floresta', 'lagoa'].includes(l.ilha)) continue;
    if (l.tipo === 'mirante') iconeNoMapa(camada, { x: l.x, z: l.z, figura: 'bussola', classe: 'mapa__marca--mirante' });
    if (l.tipo === 'ninho') iconeNoMapa(camada, { x: l.x, z: l.z, figura: 'ovo' });
    if (l.tipo === 'coruja') iconeNoMapa(camada, { x: l.x, z: l.z, figura: 'coruja' });
  }
  for (const i of ILHAS) {
    if (!conhecidas.includes(i.id)) continue;
    const el = document.createElement('div');
    el.className = 'mapa__nome';
    Object.assign(el.style, noMapa(i.x, i.z + i.raio * 0.62));
    el.textContent = i.nome;
    camada.append(el);
  }
  iconeNoMapa(camada, { x: -355, z: 145, figura: 'dragao', classe: 'mapa__marca--pista', rotulo: 'C5 ?' });
  const voce = document.createElement('div');
  voce.className = 'mapa__voce';
  Object.assign(voce.style, noMapa(-6, 175));
  camada.append(voce);
  document.querySelector('.mapa__onde').textContent = `Você está no quadrado ${quadradoDe(-6, 175)}, voando para o ${'norte'}.`;
}

if (vista === 'caderno') document.body.classList.add('com-caderno');
