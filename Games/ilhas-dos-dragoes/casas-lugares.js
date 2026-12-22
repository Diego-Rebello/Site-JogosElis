// casas-lugares.js — onde ficam as 7 casas e as peças de cada uma (sem three.js: dá para testar no Node).
// Vai para Games/ilhas-dos-dragoes/casas-lugares.js (4A e 4B), trocando só o import.
// Cada casa é desenhada com a porta para +z local; `giro` vira a porta para o lado certo do mundo.

import { ILHAS_DO_CEU, alturaDoTerreno, topoDaIlhaDoCeu } from './mundo.js';

/** Os 7 pontos (seção 5 do plano). `cor` é a da luz da lanterna. */
export const CASAS = Object.freeze({
  brasa: Object.freeze({ x: 161.5, z: -324.5, quadrado: 'E3', piso: 10.7, raio: 5.8, giro: Math.PI * 0.34, cor: 0xff8a3a, lugar: 'Monte Brasa' }),
  gelo: Object.freeze({ x: 312.5, z: -288.5, quadrado: 'F3', piso: 26.8, raio: 4.8, giro: Math.PI * 0.2, cor: 0x9fe4ff, lugar: 'Picos Gelados' }),
  folha: Object.freeze({ x: -393, z: 87, quadrado: 'C5', piso: 38.2, raio: 5.8, giro: -1.78, cor: 0x9be07a, lugar: 'Floresta dos Cogumelos' }),
  agua: Object.freeze({ x: 349, z: 169, quadrado: 'F5', piso: 9.75, raio: 5.8, giro: Math.PI * 0.25, cor: 0x58b8ff, lugar: 'Lagoa de Cristal' }),
  nuvem: Object.freeze({ x: -45, z: -165, quadrado: 'D4', piso: 163.3, raio: 5.5, giro: -Math.PI * 0.12, cor: 0xe6f1ff, lugar: 'Ilhas do Céu' }),
  cristal: Object.freeze({ x: -319, z: -381, quadrado: 'C3', piso: 26.5, raio: 5.8, giro: 0, cor: 0xe0a6ff, lugar: 'Cânion Cantante' }),
  lua: Object.freeze({ x: -97, z: 217, quadrado: 'D6', piso: 12.9, raio: 5.6, giro: 0, cor: 0xfff0a8, lugar: 'Ilha do Ninho' }),
});

// A do cristal e a da lua olham reto para o sul: o tabuleiro da mesa fica igual à bússola, e a cúpula não tapa o céu
// onde fica o Cruzeiro do Sul.
/** As casas que já estão no ar (cresce uma fase por vez). */
export const CASAS_PRONTAS = Object.freeze(['brasa', 'gelo', 'folha', 'agua', 'nuvem', 'cristal', 'lua']);
export const PASSOS = Object.freeze(['convite', 'problema', 'brinquedo', 'luz', 'pronta']);

/** Ponto local (x para o lado, z para a frente da porta) → mundo. */
export function pontoDaCasa(id, lx, lz) {
  const c = CASAS[id];
  const s = Math.sin(c.giro);
  const k = Math.cos(c.giro);
  return { x: c.x + lx * k + lz * s, z: c.z - lx * s + lz * k };
}

/** Peças de cada casa, em metros locais. */
export const PECAS = Object.freeze({
  brasa: Object.freeze({
    cupula: { x: 0, z: -1.9, raio: 3.5 },
    lanterna: { x: -4.3, z: 2.2 },
    bancada: { x: 0.5, z: 3.9 }, // as 3 placas, na varanda, de frente para o mar
  }),
  gelo: Object.freeze({
    cupula: { x: 0, z: 0, raio: 3.5 },
    lanterna: { x: 3.7, z: 3 },
  }),
  folha: Object.freeze({
    cupula: { x: 0, z: -1.6, raio: 3.4 },
    lanterna: { x: -4.2, z: 2.4 },
    rampas: { x: 1.95, z: 3.2 }, // na varanda, de frente para o jardim
    jardim: { x: 0, z: 11.6 }, // o meio dos 20 canteiros, depois dos degraus
  }),
  agua: Object.freeze({
    cupula: { x: 0, z: -1.6, raio: 3.4 },
    lanterna: { x: -4.2, z: 2.3 },
    latoes: { x: 0, z: 13.4 }, // num tablado acima da areia, virados para a casa
  }),
  nuvem: Object.freeze({
    cupula: { x: 0, z: -1.4, raio: 3.3 },
    lanterna: { x: -3.9, z: 2.3 },
    doca: { x: 9.8, z: -1 }, // onde a nuvem de carona fica parada, longe da porta
  }),
  cristal: Object.freeze({
    cupula: { x: 0, z: -1.6, raio: 3.4 },
    lanterna: { x: -4.2, z: 2.3 },
    pedestais: { x: 0.4, z: 4.1 },
    periscopio: { x: 3.4, z: 2.6 },
  }),
  lua: Object.freeze({
    cupula: { x: 0, z: -1.5, raio: 3.3 },
    lanterna: { x: -4.0, z: 2.2 },
    luneta: { x: 1.6, z: 3.6 },
    lampiao: { x: 4.5, z: -0.9 }, // o da obra: apagá-lo é o pedido
  }),
});

const CEU_4 = ILHAS_DO_CEU.find(ic => ic.id === 'ceu-4');

/** O chão de blocos do gelo: 8 × 8 lugares de 1 m, ao lado do iglu. `x, z` é o meio dele. */
export const LAJE = Object.freeze({ x: 307.5, z: -277.5, lado: 8, topo: 27.35, giro: 0 });

/** Altura em que se pisa: o relevo, a base da casa ou a laje. */
export function pisoEm(x, z) {
  let y = Math.max(0, alturaDoTerreno(x, z));
  if (CEU_4) y = Math.max(y, topoDaIlhaDoCeu(CEU_4, x, z));
  for (const c of Object.values(CASAS)) {
    if (c.piso && Math.hypot(x - c.x, z - c.z) <= c.raio) y = Math.max(y, c.piso);
  }
  if (Math.abs(x - LAJE.x) <= 4.4 && Math.abs(z - LAJE.z) <= 4.4) y = Math.max(y, LAJE.topo);
  return y;
}
