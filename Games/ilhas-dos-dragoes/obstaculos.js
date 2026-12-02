// obstaculos.js — as árvores que o dragão contorna em vez de atravessar (PURO: sem three e sem DOM).
// Cada árvore é um perfil de círculos empilhados. O contato só empurra para o lado, nunca para cima
// ou para baixo: Espaço sempre tira o dragão de qualquer lugar e Shift sempre chega no chão.

import { ILHAS, ILHAS_DO_CEU, LUGARES, alturaDoTerreno } from './mundo.js';
import { espalharMundo } from './espalhamento.js';

/**
 * Perfis medidos nas peças de `cena/pecas.js`, em escala 1: `[altura, raio, desvio]`, de baixo para
 * cima. Embaixo vale o tronco. Na copa vale só o miolo: as folhas da ponta deixam passar. O raio
 * termina em 0 para quem desce em cima da árvore escorregar para o lado, sem pulo. `desvio` é o
 * quanto o tronco inclina para o +x da peça (só a palmeira).
 */
const REDONDA = [[0, 0.4], [2.2, 0.36], [3.4, 1.5], [5, 1.5], [6.5, 0]];
const PINHEIRO = [[0, 0.5], [0.8, 1.2], [3, 1], [5.5, 0]];
const SECA = [[0, 0.3], [2.6, 0.3], [3.3, 0]];
const cogumelo = h => [[0, 0.55], [h - 1, 0.55], [h - 0.2, 2], [h + 0.6, 1.8], [h + 1.4, 0]];

export const PERFIS = Object.freeze({
  arvore: REDONDA,
  arvore2: REDONDA,
  arvoreF: REDONDA,
  arvoreF2: REDONDA,
  arvoreV: REDONDA,
  arvoreC: REDONDA,
  ipe: REDONDA,
  pinheiro: PINHEIRO,
  pinheiroN: PINHEIRO,
  seca: SECA,
  secaC: SECA,
  palmeira: [[0, 0.3, 0], [2.5, 0.3, 0.4], [4.8, 0.5, 1.05], [5.8, 0, 1.2]],
  araucaria: [[0, 0.45], [6.2, 0.45], [7.2, 2], [7.9, 1.6], [8.6, 0]],
  mandacaru: [[0, 0.4], [1.5, 0.9], [3.8, 0.8], [4.9, 0]],
  cogumelo1: cogumelo(6),
  cogumelo2: cogumelo(7.5),
  cogumelo3: cogumelo(5),
  cogumeloBaixo: cogumelo(3.8),
  cogumeloAlto: cogumelo(4.9),
  jequitiba: [[0, 1.7], [2.8, 1.15], [8.5, 1], [10, 3], [12, 3.2], [14.8, 0]],
  barriguda: [[0, 0.7], [1.4, 1.2], [2.8, 1.35], [4.4, 0.8], [5.2, 1.5], [6.2, 1.6], [7.9, 0]],
  arvoreOca: [[0, 1.8], [5.6, 1.6], [7, 2.8], [8.8, 2.8], [11.4, 0]],
  casaDaCoruja: [[0, 2.1], [6.2, 1.6], [8.2, 3.4], [11, 3.6], [14.8, 0]],
});

/** Os 3 ipês-amarelos da Ilha do Ninho. */
export const IPES = Object.freeze([[12, 306], [58, 284], [50, 268]]);

/** As árvores que `ilhaFlutuante()` põe em cada Ilha do Céu: `[tipo, fx, fz, escala]`. */
const ARVORES_DO_CEU = [['arvore2', -0.35, 0.15, 1.1], ['arvore', 0.15, -0.45, 0.9], ['pinheiro', -0.55, -0.3, 0.8]];

const naTerra = (x, z) => Math.max(0, alturaDoTerreno(x, z)) - 0.15;

function arvoresDosLugares() {
  const lista = [];
  const por = (tipo, x, z, extra = {}) => lista.push({ tipo, x, y: naTerra(x, z), z, giro: 0, escala: 1, ...extra });
  const lugar = id => LUGARES.find(l => l.id === id);

  for (const [x, z] of IPES) por('ipe', x, z);
  por('jequitiba', -395, 45);
  por('barriguda', -495, -285);
  por('arvoreOca', lugar('arvore-oca').x, lugar('arvore-oca').z);
  por('casaDaCoruja', lugar('casa-da-coruja').x, lugar('casa-da-coruja').z);
  const circulo = lugar('circulo-de-cogumelos');
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    por(i % 2 ? 'cogumeloAlto' : 'cogumeloBaixo', circulo.x + Math.cos(a) * 7.2, circulo.z + Math.sin(a) * 7.2, {
      y: naTerra(circulo.x, circulo.z),
    });
  }

  for (const ic of ILHAS_DO_CEU) {
    const giro = ic.x * 0.05;
    const c = Math.cos(giro);
    const s = Math.sin(giro);
    for (const [tipo, fx, fz, e] of ARVORES_DO_CEU) {
      const d = Math.hypot(fx, fz);
      const escala = e * Math.max(0.6, ic.raio / 20);
      const ladeira = (0.12 * d) / Math.sqrt(1 - d * d);
      lista.push({
        tipo,
        x: ic.x + (fx * c + fz * s) * ic.raio,
        y: ic.y + ic.raio * 0.12 * Math.sqrt(1 - d * d) + 0.1 - (0.3 + 1.6 * ladeira) * escala,
        z: ic.z + (fz * c - fx * s) * ic.raio,
        giro,
        escala,
      });
    }
  }
  return lista;
}

/**
 * Todas as árvores sólidas do arquipélago. `noLeve` é falso nas que o modo Leve não desenha (ele
 * mostra só a primeira metade de cada tipo em cada ilha): árvore invisível não pode segurar ninguém.
 */
export function criarObstaculos() {
  const { porIlha } = espalharMundo();
  const lista = [];
  const por = (item, noLeve) => {
    const perfil = PERFIS[item.tipo];
    const alcance = Math.max(...perfil.map(([, raio, desvio = 0]) => raio + desvio)) * item.escala;
    lista.push(Object.freeze({
      tipo: item.tipo,
      x: item.x,
      y: item.y,
      z: item.z,
      escala: item.escala,
      cos: Math.cos(item.giro),
      sen: Math.sin(item.giro),
      perfil,
      alcance,
      topo: item.y + perfil[perfil.length - 1][0] * item.escala,
      noLeve,
    }));
  };
  for (const ilha of ILHAS) {
    const porTipo = new Map();
    for (const item of porIlha[ilha.id]) {
      if (!PERFIS[item.tipo]) continue;
      if (!porTipo.has(item.tipo)) porTipo.set(item.tipo, []);
      porTipo.get(item.tipo).push(item);
    }
    for (const itens of porTipo.values()) {
      const mostradas = Math.max(1, Math.ceil(itens.length * 0.5));
      itens.forEach((item, i) => por(item, i < mostradas));
    }
  }
  for (const item of arvoresDosLugares()) por(item, true);
  return lista;
}

/** Tamanho da casa da grade e folga para o corpo do dragão adulto (nariz a 2,6 m do meio). */
const CASA = 16;
const FOLGA_CORPO = 3.5;
const NENHUM = Object.freeze([]);
const chave = (i, j) => i * 4096 + j;

function criarGrade(lista) {
  const grade = new Map();
  for (const o of lista) {
    const r = o.alcance + FOLGA_CORPO;
    for (let i = Math.floor((o.x - r) / CASA); i <= Math.floor((o.x + r) / CASA); i += 1) {
      for (let j = Math.floor((o.z - r) / CASA); j <= Math.floor((o.z + r) / CASA); j += 1) {
        const k = chave(i, j);
        if (!grade.has(k)) grade.set(k, []);
        grade.get(k).push(o);
      }
    }
  }
  return grade;
}

let grades = null;

/** As árvores que podem encostar num dragão com o meio do corpo em (x, z). */
export function obstaculosPerto(x, z, { leve = false } = {}) {
  if (!grades) {
    const todos = criarObstaculos();
    grades = { normal: criarGrade(todos), leve: criarGrade(todos.filter(o => o.noLeve)) };
  }
  const grade = leve ? grades.leve : grades.normal;
  return grade.get(chave(Math.floor(x / CASA), Math.floor(z / CASA))) ?? NENHUM;
}

/** O círculo `{ x, z, raio }` da árvore na altura `y` do mundo, ou null fora dela. */
export function circuloNaAltura(o, y) {
  const h = (y - o.y) / o.escala;
  const { perfil } = o;
  // um palmo abaixo do pé ainda é a árvore (chão inclinado); mais que isso é estar debaixo da ilha
  if (h < -1.5 || y >= o.topo) return null;
  let i = 1;
  while (i < perfil.length - 1 && h > perfil[i][0]) i += 1;
  const [h0, r0, d0 = 0] = perfil[i - 1];
  const [h1, r1, d1 = 0] = perfil[i];
  const t = Math.min(1, Math.max(0, (h - h0) / (h1 - h0)));
  const desvio = (d0 + (d1 - d0) * t) * o.escala;
  return { x: o.x + o.cos * desvio, z: o.z - o.sen * desvio, raio: (r0 + (r1 - r0) * t) * o.escala };
}
