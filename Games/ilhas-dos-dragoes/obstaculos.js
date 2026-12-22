// obstaculos.js — árvores, pedras, cristais e construções que o dragão contorna em vez de
// atravessar (PURO: sem three e sem DOM). Cada um é um perfil de círculos empilhados. O contato só empurra para o lado, nunca para cima
// ou para baixo: Espaço sempre tira o dragão de qualquer lugar e Shift sempre chega no chão.

import {
  ILHAS_DO_CEU, LUGARES, alturaDoTerreno, ilhasDaFolha, ilhasExtras,
} from './mundo.js';
import { alem } from './alem-ponte.js';
import { folhaDe } from './folhas.js';
import { ALTURA_PEDRA_DA_FOCA, BICHO_POR_ID } from './bichos.js';
import { ENTRADA_POR_ID } from './dados.js';
import { espalharMundo } from './espalhamento.js';

/**
 * Perfis medidos nas peças de `cena/pecas.js`, em escala 1: `[altura, raio, desvio]`, de baixo para
 * cima. Embaixo vale o tronco. Na copa vale só o miolo: as folhas da ponta deixam passar. O raio
 * termina em 0 para quem desce em cima escorregar para o lado. `desvio` é o
 * quanto o tronco inclina para o +x da peça (só a palmeira).
 */
const REDONDA = [[0, 0.4], [2.2, 0.36], [3.4, 1.5], [5, 1.5], [6.5, 0]];
const PINHEIRO = [[0, 0.5], [0.8, 1.2], [3, 1], [5.5, 0]];
const SECA = [[0, 0.3], [2.6, 0.3], [3.3, 0]];
const ROCHA = [[0, 1.4], [0.8, 1.35], [1.3, 0.9], [1.7, 0]];
const CRISTAIS = [[0, 1.15], [1.5, 1], [2.3, 0.45], [3.2, 0]];
const pedraChata = (raio, h) => [[0, raio], [h, raio * 0.85], [h + 0.3, 0]];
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
  rocha: ROCHA,
  basalto: ROCHA,
  rochaF: ROCHA,
  rochaC: ROCHA,
  rochaP: ROCHA,
  rochaMenor: [[0, 0.7], [0.5, 0.65], [0.9, 0]],
  cristalR: CRISTAIS,
  cristalL: CRISTAIS,
  espinhos: [[0, 1.5], [1.2, 1.1], [2.5, 0.5], [4.5, 0]],
  mirante: [[0, 3.4], [1.2, 3.3], [1.6, 2.65], [11.2, 2.2], [12.1, 3], [13.9, 3.3], [16.8, 0]],
  braseiro: [[0, 0.6], [1.6, 0.6], [2.4, 1.2], [2.8, 0]],
  vara: [[0, 0.2], [4, 0.2], [4.3, 0]],
  farol: [[0, 1.8], [1, 1.7], [1.3, 1.3], [4, 0.95], [4.9, 1.15], [6, 0]],
  bau: [[0, 0.6], [1.2, 0.55], [1.5, 0]],
  pedraDoLago: [[0, 1.15], [0.7, 1.05], [1.2, 0]],
  grutaLado: [[0, 1.45], [2.6, 1.4], [4.1, 0]],
  grutaFundo: [[0, 0.8], [3.2, 0.8], [5, 0]],
  grutaTeto: [[2.2, 0], [2.6, 2.6], [4.2, 2.6], [5.3, 0]],
  pedraDaFoca: pedraChata(2.1, ALTURA_PEDRA_DA_FOCA),
  pedraDaFocaMenor: pedraChata(1.1, 0.5),
  // Objetos dos segredos (D1), medidos em cena/pecas-segredos.js
  grutaDeSegredo: [[0, 2.9], [2.6, 2.6], [4.2, 1.6], [5, 0]],
  bonecoDeNeve: [[0, 1], [2.4, 0.75], [4.2, 0]],
  cristalGigante: [[0, 2.2], [3, 1.9], [5, 1], [7.4, 0]],
  fumarola: [[0, 1.6], [1.6, 1.2], [1.9, 0]],
  geodo: [[0, 1.6], [1.6, 1.4], [2.3, 0]],
  cogumeloCantor: [[0, 0.4], [1.2, 0.45], [1.8, 1], [2.5, 0]],
  ossos: [[0, 1.9], [4.8, 1.8], [5.6, 0]],
  // Acampamento e Farol do Além da névoa (N1C / N2A)
  barraca: [[0, 3.2], [2.4, 2.2], [4.1, 0]],
  fogueira: [[0, 1.75], [0.9, 1.3], [1.4, 0]],
  mesaDoMapa: [[0, 2.3], [2.1, 2.0], [2.6, 0]],
  bandeiraAcamp: [[0, 0.28], [7.2, 0.28], [7.8, 0]],
  farolAlem: [[0, 4.9], [2.2, 4.2], [6.2, 3.3], [11.6, 2.75], [14.5, 3.1], [19.2, 0]],
  cauleGigante: [[0, 0.62], [4.5, 0.48], [6.5, 0.42], [8.5, 0]],
  colmeiaJardim: [[0, 1.3], [3.0, 2.6], [6.5, 2.2], [7.5, 0]],
  // A rocha pendurada embaixo da grama de cada Ilha do Céu, em × o raio dela. A altura 0 é a beirada:
  // daí para cima quem segura é a grama (`topoDaIlhaDoCeu`). Sobe sempre abrindo, então quem voa para
  // cima por baixo dela escorrega pela encosta até sair na beirada.
  ilhaDoCeu: [[-1.45, 0], [-1.38, 0.1], [-1.12, 0.32], [-0.95, 0.5], [-0.75, 0.66], [-0.5, 0.8], [-0.22, 0.94], [0, 1]],
});

/** Metros a mais em volta da rocha das Ilhas do Céu, para a asa não entrar nela. */
const FOLGA_DA_ASA = 2;

/** A pedra menor que vem encostada em cada rocha: `[tipo, x, z]` na medida da peça. */
const ENCOSTADA = ['rochaMenor', 1.2, 0.6];
const TEM_ENCOSTADA = new Set(['rocha', 'basalto', 'rochaF', 'rochaC']);

/** As pedras chatas da costa dos Picos, em volta da foca: `[dx, dz, raio]`; a primeira é a dela. */
export const PEDRAS_DA_FOCA = Object.freeze([[0, 0, 2.1], [-2.6, 1.5, 1.2], [2.2, 2.2, 1], [1.1, -2.7, 1.1]]);

/** Os 5 grupos dos Cristais Cantantes: `[x, z, escala]`. */
export const CRISTAIS_CANTANTES = Object.freeze([[0, 0, 1.6], [6, 3, 1.2], [-5, 4, 1.3], [2, -6, 1], [-4, -4, 0.9]]);

/** Onde fica o baú do Armário, ao lado do Ninho (Etapa B3), e o giro dele. */
export const BAU_ARMARIO = Object.freeze({ x: -11, z: 264 });
export const GIRO_DO_BAU = 0.55;

/** Os segredos que são pedra, cristal ou tronco. O resto é baixinho, fica na água ou já tem perfil. */
const SEGREDOS_QUE_SEGURAM = Object.freeze({
  'toca-sob-o-ninho': 'grutaDeSegredo',
  'gruta-de-obsidiana': 'grutaDeSegredo',
  'pinturas-na-pedra': 'grutaDeSegredo',
  'boneco-de-neve-antigo': 'bonecoDeNeve',
  'cristal-de-gelo-gigante': 'cristalGigante',
  'fumarola-que-assobia': 'fumarola',
  geodo: 'geodo',
  'cogumelo-cantor': 'cogumeloCantor',
});

/** Os 3 ipês-amarelos da Ilha do Ninho. */
export const IPES = Object.freeze([[12, 306], [58, 284], [50, 268]]);

/** As árvores e pedras que `ilhaFlutuante()` põe em cada Ilha do Céu: `[tipo, fx, fz, escala]`. */
const COISAS_DO_CEU = [
  ['arvore2', -0.35, 0.15, 1.1], ['arvore', 0.15, -0.45, 0.9], ['pinheiro', -0.55, -0.3, 0.8],
  ['rocha', 0.62, 0.05, 0.7], ['rocha', -0.7, 0.45, 0.6],
];

const naTerra = (x, z) => Math.max(0, alturaDoTerreno(x, z)) - 0.15;

function obstaculosDosLugares() {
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

  // O Ninho fica aberto (é onde ele descansa), e no Relógio de Sol só a vara do meio segura: a
  // atividade pede para pousar nos marcos.
  for (const l of LUGARES) {
    if (l.tipo === 'mirante') por('mirante', l.x, l.z);
    if (l.tipo === 'relogio') por('vara', l.x, l.z);
    if (l.tipo === 'ilhota') por('farol', l.x, l.z);
    if (l.tipo === 'cristais') {
      for (const [x, z, escala] of CRISTAIS_CANTANTES) por('cristalR', l.x + x, l.z + z, { escala, y: naTerra(l.x, l.z) });
    }
    if (l.tipo === 'braseiros') {
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        por('braseiro', l.x + Math.sin(a) * 10, l.z - Math.cos(a) * 10);
      }
    }
    if (l.tipo === 'lago-congelado') {
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        por('pedraDoLago', l.x + Math.cos(a) * 9.8, l.z + Math.sin(a) * 9.8, { y: naTerra(l.x, l.z) });
      }
    }
    if (l.tipo === 'gruta-fria') {
      const y = naTerra(l.x, l.z);
      for (const x of [-2.8, 2.8]) for (const z of [-0.8, 0.8]) por('grutaLado', l.x + x, l.z + z, { y });
      for (const x of [-1.2, 0, 1.2]) por('grutaFundo', l.x + x, l.z - 1.8, { y });
      por('grutaTeto', l.x, l.z - 0.4, { y });
    }
  }
  for (const lado of [-0.45, 0.45]) {
    por('bau', BAU_ARMARIO.x + Math.cos(GIRO_DO_BAU) * lado, BAU_ARMARIO.z - Math.sin(GIRO_DO_BAU) * lado);
  }
  for (const [id, tipo] of Object.entries(SEGREDOS_QUE_SEGURAM)) {
    const { x, z } = ENTRADA_POR_ID[id].onde;
    por(tipo, x, z);
  }
  // o paredão com o dragão de pedra é comprido: três círculos lado a lado, atrás dos ossos
  const ossos = ENTRADA_POR_ID['ossos-de-pedra'].onde;
  const g = (ossos.giro * Math.PI) / 180;
  for (const lado of [-3, 0, 3]) {
    por('ossos', ossos.x + Math.cos(g) * lado - Math.sin(g) * 1.6, ossos.z - Math.sin(g) * lado - Math.cos(g) * 1.6, { y: naTerra(ossos.x, ossos.z) });
  }
  const { foca } = BICHO_POR_ID;
  for (const [i, [dx, dz]] of PEDRAS_DA_FOCA.entries()) {
    por(i === 0 ? 'pedraDaFoca' : 'pedraDaFocaMenor', foca.x + dx, foca.z + dz);
  }

  for (const ic of ILHAS_DO_CEU) {
    lista.push({ tipo: 'ilhaDoCeu', x: ic.x, y: ic.y, z: ic.z, giro: 0, escala: ic.raio, folga: FOLGA_DA_ASA });
    const giro = ic.x * 0.05;
    const c = Math.cos(giro);
    const s = Math.sin(giro);
    for (const [tipo, fx, fz, e] of COISAS_DO_CEU) {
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

let mudasAtivas = [];

/** Atualiza a lista de mudas plantadas na Ilha Misteriosa para geração de obstáculos (fase ≥ 3). */
export function definirMudasObstaculos(mudas = []) {
  mudasAtivas = Array.isArray(mudas)
    ? mudas
      .filter(m => m && typeof m.tipo === 'string' && Number.isFinite(m.x) && Number.isFinite(m.z))
      .map(m => ({ tipo: m.tipo, x: m.x, z: m.z }))
    : [];
}

let casasAtivas = [];
let assinaturaCasas = '';

/**
 * As casas da Parte 4: a base, a cúpula, a lanterna e a laje, cada uma com o próprio `perfil`. É uma lista à parte,
 * como a das mudas: os obstáculos de sempre não mudam.
 */
export function definirCasasObstaculos(lista = []) {
  casasAtivas = Object.freeze([...lista]);
  assinaturaCasas = casasAtivas.map(o => `${o.tipo}:${o.x.toFixed(2)},${o.z.toFixed(2)}`).join(';');
}

/**
 * Tudo que segura o dragão numa folha do mapa. `noLeve` é falso no que o modo Leve não desenha (ele
 * mostra só a primeira metade de cada tipo em cada ilha): pedra invisível não pode segurar ninguém.
 */
export function criarObstaculos(folha = 1) {
  const { porIlha } = espalharMundo(mudasAtivas, folha);
  const lista = [];
  const por = (item, noLeve) => {
    const perfil = item.perfil ?? PERFIS[item.tipo];
    const folga = item.folga ?? 0;
    const alcance = Math.max(...perfil.map(([, raio, desvio = 0]) => raio + desvio)) * item.escala + folga;
    lista.push(Object.freeze({
      tipo: item.tipo,
      x: item.x,
      y: item.y,
      z: item.z,
      escala: item.escala,
      cos: Math.cos(item.giro),
      sen: Math.sin(item.giro),
      perfil,
      folga,
      alcance,
      topo: item.y + perfil[perfil.length - 1][0] * item.escala,
      noLeve,
    }));
    if (!TEM_ENCOSTADA.has(item.tipo)) return;
    const [tipo, dx, dz] = ENCOSTADA;
    const c = Math.cos(item.giro) * item.escala;
    const s = Math.sin(item.giro) * item.escala;
    por({ ...item, tipo, x: item.x + dx * c + dz * s, z: item.z + dz * c - dx * s }, noLeve);
  };
  for (const ilha of ilhasDaFolha(folha)) {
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
  if (folha === 1) {
    for (const item of obstaculosDosLugares()) por(item, true);
    for (const item of casasAtivas) por(item, true);
  } else if (folha === 2) {
    for (const item of alem()?.obstaculosDoAlem?.() ?? []) por(item, true);
  }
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

const BEIRADA = 0.5;

let grades = {}; // uma por folha, feita na primeira vez que alguém pergunta
let assinaturaGrades = null;

function assinaturaIlhasExtras() {
  const ilhas = ilhasExtras().map(i => `${i.id}:${i.fase ?? 0}`).join(',');
  const mudas = mudasAtivas.map(m => `${m.tipo}:${m.x},${m.z}`).join(';');
  const temAlem = alem()?.obstaculosDoAlem ? '1' : '0';
  return `${ilhas}|${mudas}|${temAlem}|${assinaturaCasas}`;
}

/** O que pode encostar num dragão com o meio do corpo em (x, z). */
export function obstaculosPerto(x, z, { leve = false } = {}) {
  const assinatura = assinaturaIlhasExtras();
  if (assinaturaGrades !== assinatura) {
    assinaturaGrades = assinatura;
    grades = {};
  }
  const folha = folhaDe(x);
  if (!grades[folha]) {
    const todos = criarObstaculos(folha);
    grades[folha] = { normal: criarGrade(todos), leve: criarGrade(todos.filter(o => o.noLeve)) };
  }
  const grade = leve ? grades[folha].leve : grades[folha].normal;
  return grade.get(chave(Math.floor(x / CASA), Math.floor(z / CASA))) ?? NENHUM;
}

/**
 * O círculo `{ x, z, raio }` mais largo entre as alturas `yBaixo` e `yAlto` do mundo, ou null se o
 * obstáculo não passa por ali. `fator` (0 a 1) encolhe a folga do corpo nos últimos `BEIRADA`
 * metros do topo, para ele passar rente a uma pedra baixa sem tranco. `paredao` avisa que a coisa é
 * grande demais para só escorregar em volta: voando, ele também vira para o lado dela.
 */
export function circuloNaFaixa(o, yBaixo, yAlto) {
  const baixo = (yBaixo - o.y) / o.escala;
  const alto = (yAlto - o.y) / o.escala;
  const { perfil } = o;
  // um palmo abaixo do pé ainda conta (chão inclinado); mais que isso é estar debaixo da ilha
  if (alto < -1.5 || yBaixo >= o.topo) return null;
  let raio = 0;
  let desvio = 0;
  const olhar = (r, d) => {
    if (r > raio) { raio = r; desvio = d; }
  };
  for (let i = 1; i < perfil.length; i += 1) {
    const [h0, r0, d0 = 0] = perfil[i - 1];
    const [h1, r1, d1 = 0] = perfil[i];
    if (alto < h0 && i > 1) break;
    if (baixo > h1) continue;
    for (const h of [baixo, alto]) {
      const t = Math.min(1, Math.max(0, (h - h0) / (h1 - h0)));
      olhar(r0 + (r1 - r0) * t, d0 + (d1 - d0) * t);
    }
  }
  if (raio <= 0) return null;
  const fator = Math.min(1, (o.topo - yBaixo) / BEIRADA);
  return {
    x: o.x + o.cos * desvio * o.escala,
    z: o.z - o.sen * desvio * o.escala,
    raio: raio * o.escala + o.folga * fator,
    fator,
    paredao: o.tipo === 'ilhaDoCeu',
  };
}
