// estrelas.js — as 100 estrelas douradas e os 10 enfeites do Armário (PURO: sem three, sem DOM).
// Posições determinísticas (congeladas no teste de ouro). Regra de 1.12 e Etapa B3 do plano J16.

import { ILHAS, ILHAS_DO_CEU, CORRENTE_DE_AR, alturaDoTerreno, criarSorteio } from './mundo.js';

export const RAIO_COLETA_ESTRELA = 2.5;
export const DISTANCIA_MINIMA_ESTRELAS = 25;

export const ENFEITES = Object.freeze([
  Object.freeze({ id: 'lenco', nome: 'Lenço', estrelas: 10, no: 'pescoco' }),
  Object.freeze({ id: 'chapeu', nome: 'Chapéu de explorador', estrelas: 20, no: 'cabeca' }),
  Object.freeze({ id: 'oculos', nome: 'Óculos de aviador', estrelas: 30, no: 'cabeca' }),
  Object.freeze({ id: 'mochila', nome: 'Mochila', estrelas: 40, no: 'corpo' }),
  Object.freeze({ id: 'cachecol', nome: 'Cachecol listrado', estrelas: 50, no: 'pescoco' }),
  Object.freeze({ id: 'coroa-flores', nome: 'Coroa de flores', estrelas: 60, no: 'cabeca' }),
  Object.freeze({ id: 'rastro-asas', nome: 'Rastro de brilho nas asas', estrelas: 70, no: 'asas' }),
  Object.freeze({ id: 'pintas-brilho', nome: 'Pintas que brilham', estrelas: 80, no: 'corpo' }),
  Object.freeze({ id: 'asas-arco-iris', nome: 'Asas de arco-íris', estrelas: 90, no: 'asas' }),
  Object.freeze({ id: 'coroa-estrelas', nome: 'Coroa de estrelas', estrelas: 100, no: 'cabeca' }),
]);

export const DISTRIBUICAO_ESTRELAS = Object.freeze({
  ninho: 12,
  floresta: 14,
  vulcao: 14,
  gelo: 14,
  lagoa: 14,
  canion: 14,
  ceu: 18,
});

export function enfeitesDesbloqueados(qtdEstrelas = 0) {
  return ENFEITES.filter(e => qtdEstrelas >= e.estrelas).map(e => e.id);
}

function longeDeTodas(estrelas, x, y, z, minDist = DISTANCIA_MINIMA_ESTRELAS) {
  for (const e of estrelas) {
    if (Math.hypot(x - e.x, y - e.y, z - e.z) < minDist) return false;
  }
  return true;
}

function tentarAdicionar(estrelas, item) {
  if (!longeDeTodas(estrelas, item.x, item.y, item.z)) return false;
  estrelas.push(Object.freeze({ indice: estrelas.length, ...item }));
  return true;
}

function alturaDoCeuEm(x, z) {
  let topo = -Infinity;
  for (const ic of ILHAS_DO_CEU) {
    if (Math.hypot(x - ic.x, z - ic.z) <= ic.raio * 0.92) {
      if (ic.y + 0.6 > topo) topo = ic.y + 0.6;
    }
  }
  return topo;
}

function gerarEstrelasDaIlha(estrelas, ilha, spec, sorteio) {
  const { chao = 0, alto = 0, submersas = 0, trilhas = 0 } = spec;

  // 1. Submersas (apenas Lagoa, entre -8 e -3 m)
  let postasSub = 0;
  for (let t = 0; t < 400 && postasSub < submersas; t += 1) {
    const a = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * ilha.raio * 0.56;
    const x = Math.round((ilha.x + Math.cos(a) * r) * 100) / 100;
    const z = Math.round((ilha.z + Math.sin(a) * r) * 100) / 100;
    const h = alturaDoTerreno(x, z);
    if (h > -4.6) continue;
    const y = Math.round(Math.max(-7.5, Math.min(-3.0, h + 2.2)) * 100) / 100;
    if (tentarAdicionar(estrelas, { x, y, z, lugar: ilha.id, tipo: 'chao', submersa: true })) {
      postasSub += 1;
    }
  }

  // 2. Trilhas de 3 estrelas no ar (cada estrela >= 25 m das outras)
  let trilhasFeitas = 0;
  for (let t = 0; t < 400 && trilhasFeitas < trilhas; t += 1) {
    const a0 = sorteio() * Math.PI * 2;
    const r0 = (0.35 + sorteio() * 0.5) * ilha.raio;
    const dir = a0 + Math.PI * 0.5 + (sorteio() - 0.5) * 0.6;
    const pts = [];
    let valida = true;
    for (let k = -1; k <= 1; k += 1) {
      const step = 28;
      const px = Math.round((ilha.x + Math.cos(a0) * r0 + Math.cos(dir) * k * step) * 100) / 100;
      const pz = Math.round((ilha.z + Math.sin(a0) * r0 + Math.sin(dir) * k * step) * 100) / 100;
      const h = alturaDoTerreno(px, pz);
      const yMax = ilha.id === 'ninho' ? 46 : 112;
      const py = Math.round(Math.min(yMax, Math.max(14, h + 11 + k * 2.5)) * 100) / 100;
      if (py < h + 1.8 || !longeDeTodas(estrelas, px, py, pz)) {
        valida = false;
        break;
      }
      pts.push({ x: px, y: py, z: pz, lugar: ilha.id, tipo: 'trilha', submersa: false });
    }
    if (valida) {
      for (const p of pts) tentarAdicionar(estrelas, p);
      trilhasFeitas += 1;
    }
  }

  // 3. No alto de morros e mirantes
  let postasAlto = 0;
  for (let t = 0; t < 600 && postasAlto < alto; t += 1) {
    const a = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * ilha.raio * 0.85;
    const x = Math.round((ilha.x + Math.cos(a) * r) * 100) / 100;
    const z = Math.round((ilha.z + Math.sin(a) * r) * 100) / 100;
    const h = alturaDoTerreno(x, z);
    if (h < 4) continue;
    const yMax = ilha.id === 'ninho' ? 48 : 114;
    if (h > yMax - 3) continue;
    const elev = 7 + sorteio() * 9;
    const y = Math.round(Math.min(yMax, h + elev) * 100) / 100;
    if (tentarAdicionar(estrelas, { x, y, z, lugar: ilha.id, tipo: 'alto', submersa: false })) {
      postasAlto += 1;
    }
  }

  // 4. Perto do chão (1,5 m ou mais acima do terreno)
  let postasChao = 0;
  for (let t = 0; t < 700 && postasChao < chao; t += 1) {
    const a = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * ilha.raio * 0.92;
    const x = Math.round((ilha.x + Math.cos(a) * r) * 100) / 100;
    const z = Math.round((ilha.z + Math.sin(a) * r) * 100) / 100;
    const h = alturaDoTerreno(x, z);
    if (h < 1.8) continue;
    if (ilha.id !== 'ninho' && h > 110) continue;
    const y = Math.round((h + 2.1 + sorteio() * 1.4) * 100) / 100;
    if (tentarAdicionar(estrelas, { x, y, z, lugar: ilha.id, tipo: 'chao', submersa: false })) {
      postasChao += 1;
    }
  }
}

export function estrelasDoMundo() {
  const sorteio = criarSorteio(40991);
  const estrelas = [];

  const specs = {
    ninho: { chao: 6, alto: 3, trilhas: 1 },     // 6 + 3 + 3 = 12
    floresta: { chao: 5, alto: 3, trilhas: 2 },  // 5 + 3 + 6 = 14
    vulcao: { chao: 5, alto: 6, trilhas: 1 },    // 5 + 6 + 3 = 14
    gelo: { chao: 5, alto: 6, trilhas: 1 },      // 5 + 6 + 3 = 14
    lagoa: { chao: 4, submersas: 4, alto: 3, trilhas: 1 }, // 8 + 3 + 3 = 14
    canion: { chao: 5, alto: 3, trilhas: 2 },    // 5 + 3 + 6 = 14
  };

  for (const ilha of ILHAS) {
    gerarEstrelasDaIlha(estrelas, ilha, specs[ilha.id], sorteio);
  }

  // 18 estrelas do Céu: 6 nas plataformas das ilhas do céu, 6 altas acima delas, 6 em 2 trilhas (inclusive na corrente de ar)
  // Trilha 1: subindo ao redor da Corrente de Ar (-55, -70)
  for (let k = 0; k < 3; k += 1) {
    const a = k * 1.1;
    const x = Math.round((CORRENTE_DE_AR.x + Math.cos(a) * 11) * 100) / 100;
    const z = Math.round((CORRENTE_DE_AR.z + Math.sin(a) * 11) * 100) / 100;
    const y = 38 + k * 34; // 38, 72, 106 (34+ m entre si)
    tentarAdicionar(estrelas, { x, y, z, lugar: 'ceu', tipo: 'trilha', submersa: false });
  }
  // Trilha 2: ponte aérea entre ceu-1 (-95, -95) e ceu-4 (-45, -165)
  for (let k = 0; k < 3; k += 1) {
    const u = (k + 1) / 4;
    const x = Math.round((-95 + ( -45 - -95) * u + 12) * 100) / 100;
    const z = Math.round((-95 + (-165 - -95) * u - 8) * 100) / 100;
    const y = Math.round((134 + k * 14) * 100) / 100;
    tentarAdicionar(estrelas, { x, y, z, lugar: 'ceu', tipo: 'trilha', submersa: false });
  }

  // 6 na superfície das ilhas do céu (tipo: 'chao')
  let ceuChao = 0;
  for (let t = 0; t < 400 && ceuChao < 6; t += 1) {
    const ic = ILHAS_DO_CEU[t % ILHAS_DO_CEU.length];
    const a = sorteio() * Math.PI * 2;
    const r = sorteio() * ic.raio * 0.72;
    const x = Math.round((ic.x + Math.cos(a) * r) * 100) / 100;
    const z = Math.round((ic.z + Math.sin(a) * r) * 100) / 100;
    const y = Math.round((ic.y + 3.2) * 100) / 100;
    if (y > alturaDoTerreno(x, z) + 2 && tentarAdicionar(estrelas, { x, y, z, lugar: 'ceu', tipo: 'chao', submersa: false })) {
      ceuChao += 1;
    }
  }

  // 6 altas em volta das ilhas do céu (tipo: 'alto', teto 185)
  let ceuAlto = 0;
  for (let t = 0; t < 400 && ceuAlto < 6; t += 1) {
    const ic = ILHAS_DO_CEU[t % ILHAS_DO_CEU.length];
    const a = sorteio() * Math.PI * 2;
    const r = (0.6 + sorteio() * 0.8) * ic.raio;
    const x = Math.round((ic.x + Math.cos(a) * r) * 100) / 100;
    const z = Math.round((ic.z + Math.sin(a) * r) * 100) / 100;
    const sup = Math.max(alturaDoTerreno(x, z), alturaDoCeuEm(x, z));
    const y = Math.round(Math.min(176, Math.max(sup + 4, ic.y + 10 + sorteio() * 8)) * 100) / 100;
    if (tentarAdicionar(estrelas, { x, y, z, lugar: 'ceu', tipo: 'alto', submersa: false })) {
      ceuAlto += 1;
    }
  }

  return Object.freeze(estrelas);
}

export const ESTRELAS_DO_MUNDO = estrelasDoMundo();

/** Devolve os índices das estrelas ainda não coletadas ao alcance do dragão. */
export function estrelasProximasParaColetar(pos, jaColetadas = [], poderes = []) {
  if (!pos) return [];
  const coletadas = jaColetadas instanceof Set ? jaColetadas : new Set(jaColetadas);
  const temMergulho = Array.isArray(poderes) && poderes.includes('mergulho');
  const achadas = [];
  for (const estrela of ESTRELAS_DO_MUNDO) {
    if (coletadas.has(estrela.indice)) continue;
    if (estrela.submersa && !temMergulho) continue;
    const d = Math.hypot(pos.x - estrela.x, pos.y - estrela.y, pos.z - estrela.z);
    if (d <= RAIO_COLETA_ESTRELA) {
      achadas.push(estrela.indice);
    }
  }
  return achadas;
}
