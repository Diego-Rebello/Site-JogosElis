// desenhos.js — os 7 desenhos que os filhotes deixaram na porta da Coruja, a giz de cera.
// O mesmo desenho serve para o papel na cena (um atlas, 1 chamada) e para as telas. Vai para a 4B.

const T = 256;
const LINHA = '#3a3a48';

function riscos(c, cor, pontos, largura = 9, fechar = false) {
  // duas passadas meio tortas: parece giz, e sai sempre igual
  for (let k = 0; k < 2; k += 1) {
    c.beginPath();
    pontos.forEach(([x, y], i) => {
      const t = Math.sin(i * 7.3 + k * 4.1) * 2.6;
      if (i === 0) c.moveTo(x + t, y - t); else c.lineTo(x + t, y + Math.cos(i * 5.1 + k * 3) * 2.6);
    });
    if (fechar) c.closePath();
    c.strokeStyle = cor;
    c.lineWidth = largura * (k ? 0.55 : 1);
    c.globalAlpha = k ? 1 : 0.55;
    c.stroke();
  }
  c.globalAlpha = 1;
}
/** Pintura a giz: linhas paralelas dentro de uma forma. */
function pintar(c, cor, pontos, alfa = 0.8) {
  c.save();
  c.beginPath();
  pontos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.globalAlpha = 0.35 * alfa;
  c.fillStyle = cor;
  c.fill();
  c.clip();
  c.globalAlpha = alfa;
  c.strokeStyle = cor;
  c.lineWidth = 5;
  for (let d = -T; d < T * 2; d += 8.5) {
    c.beginPath();
    c.moveTo(d + Math.sin(d) * 3, -4);
    c.lineTo(d - 110 + Math.cos(d) * 3, T + 4);
    c.stroke();
  }
  c.restore();
}
const arco = (cx, cy, rx, ry, a0 = Math.PI, a1 = Math.PI * 2, n = 16) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / n;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
});
const bola = (cx, cy, rx, ry = rx) => arco(cx, cy, rx, ry, 0, Math.PI * 2, 18);
function luz(c, x, y) {
  pintar(c, '#ffd23f', bola(x, y, 11), 1);
  for (let i = 0; i < 6; i += 1) {
    const a = i * 1.047 + 0.3;
    riscos(c, '#ffb42e', [[x + Math.cos(a) * 17, y + Math.sin(a) * 17], [x + Math.cos(a) * 26, y + Math.sin(a) * 26]], 4);
  }
}
const porta = (c, x, y, w = 24, h = 40) => { const p = [[x - w, y], ...arco(x, y - h + w, w, w), [x + w, y]]; pintar(c, '#8a5a3b', p); riscos(c, LINHA, p, 6); };

const DESENHOS = {
  brasa(c) {
    const m = [[8, 222], [62, 96], [104, 60], [150, 60], [194, 98], [248, 222]];
    pintar(c, '#8d5a4a', m); riscos(c, '#5a3a34', m);
    pintar(c, '#ff6a1a', [[104, 60], [150, 60], [140, 100], [128, 84], [116, 108]], 1);
    const casa = [[84, 222], ...arco(128, 178, 46, 44), [174, 222]];
    pintar(c, '#efe4cc', casa, 1); riscos(c, LINHA, casa, 7);
    porta(c, 128, 222, 17, 36); luz(c, 200, 186);
  },
  gelo(c) {
    const m = [[4, 200], [60, 92], [92, 140], [150, 40], [252, 200]];
    pintar(c, '#b9d9ee', m, 0.7); riscos(c, '#6fa6c9', m);
    const casa = [[62, 222], ...arco(128, 190, 66, 62), [194, 222]];
    pintar(c, '#e6f6ff', casa, 1); riscos(c, '#3f86b5', casa, 8);
    for (const y of [168, 196]) riscos(c, '#3f86b5', [[70, y], [186, y]], 5);
    for (const [x, y] of [[100, 140], [152, 140], [84, 182], [172, 182]]) riscos(c, '#3f86b5', [[x, y], [x, y + 24]], 5);
    porta(c, 128, 222, 20, 38); luz(c, 220, 176);
  },
  folha(c) {
    const tronco = [[104, 226], [112, 120], [146, 120], [154, 226]];
    pintar(c, '#a8754d', tronco, 1); riscos(c, '#6b4a33', tronco);
    const copa = bola(128, 88, 84, 56); pintar(c, '#4fae4a', copa, 1); riscos(c, '#2f7a3a', copa, 8);
    porta(c, 129, 224, 13, 34); luz(c, 190, 150);
    for (const x of [30, 58, 188, 220]) { riscos(c, '#2f8a46', [[x, 226], [x, 206]], 5); pintar(c, '#ff6fa8', bola(x, 200, 8), 1); }
  },
  agua(c) {
    pintar(c, '#39a7ff', [[0, 176], [256, 176], [256, 250], [0, 250]], 0.8);
    for (const y of [190, 216]) riscos(c, '#1f6fb0', Array.from({ length: 13 }, (_, i) => [i * 21, y + (i % 2 ? 7 : -7)]), 5);
    const concha = [[56, 180], ...arco(128, 170, 72, 88), [200, 180]];
    pintar(c, '#ffc2a6', concha, 1); riscos(c, '#d0705a', concha, 8);
    for (const x of [88, 128, 168]) riscos(c, '#d0705a', [[128, 180], [x, 100]], 5);
    porta(c, 128, 180, 15, 32); luz(c, 218, 120);
  },
  nuvem(c) {
    for (const [x, y, r] of [[70, 178, 42], [128, 186, 52], [186, 178, 42]]) { pintar(c, '#cfe6f7', bola(x, y, r, r * 0.72), 1); riscos(c, '#6fa6c9', bola(x, y, r, r * 0.72), 5); }
    const casa = [[88, 160], [88, 104], [168, 104], [168, 160]];
    pintar(c, '#fff6d8', casa, 1); riscos(c, LINHA, casa, 6, true);
    const t = [[74, 106], [128, 52], [182, 106]]; pintar(c, '#ff8f7e', t, 1); riscos(c, LINHA, t, 7, true);
    porta(c, 128, 160, 13, 32); luz(c, 206, 92);
    for (const y of [36, 60]) riscos(c, '#8fc4e8', [[14, y], [50, y - 6], [66, y + 4]], 5);
  },
  cristal(c) {
    for (const [x, w, h, k] of [[70, 26, 110, '#ff8fd0'], [128, 36, 170, '#b79bff'], [188, 26, 126, '#7fd3ff']]) {
      const p = [[x - w, 224], [x - w, 224 - h * 0.7], [x, 224 - h], [x + w, 224 - h * 0.7], [x + w, 224]];
      pintar(c, k, p, 1); riscos(c, '#6a4a9a', p, 6, true);
    }
    porta(c, 128, 224, 15, 36); luz(c, 224, 74);
  },
  lua(c) {
    pintar(c, '#2f3f78', [[0, 0], [256, 0], [256, 256], [0, 256]], 0.75);
    const casa = [[74, 226], [74, 142], [182, 142], [182, 226]];
    pintar(c, '#e9e3ff', casa, 1); riscos(c, '#f4f1dc', casa, 6, true);
    const dom = arco(128, 142, 54, 52); pintar(c, '#9aa6e8', dom, 1); riscos(c, '#f4f1dc', dom, 7);
    riscos(c, '#ffd84d', [[128, 116], [186, 62]], 13);
    porta(c, 128, 226, 15, 36); luz(c, 212, 176);
    pintar(c, '#fff0a8', bola(54, 56, 22), 1);
    for (const [x, y] of [[104, 28], [222, 34], [26, 122], [150, 60]]) riscos(c, '#fff0a8', [[x - 7, y], [x + 7, y], [x, y], [x, y - 8], [x, y + 8]], 4);
  },
};
export const ORDEM_DOS_DESENHOS = Object.freeze(['brasa', 'nuvem', 'folha', 'agua', 'cristal', 'gelo', 'lua']);

export function desenharCasa(ctx, especie, { x = 0, y = 0, tamanho = T } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(tamanho / T, tamanho / T);
  ctx.beginPath();
  ctx.rect(0, 0, T, T);
  ctx.clip();
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, T, T);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  DESENHOS[especie](ctx);
  ctx.restore();
}
/** Os 7 lado a lado: 1792 × 256. */
export function atlasDosDesenhos(tamanho = T) {
  const tela = document.createElement('canvas');
  tela.width = tamanho * 7;
  tela.height = tamanho;
  const c = tela.getContext('2d');
  ORDEM_DOS_DESENHOS.forEach((e, i) => desenharCasa(c, e, { x: i * tamanho, tamanho }));
  return tela;
}
