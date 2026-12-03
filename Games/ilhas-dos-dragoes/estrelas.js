// estrelas.js — as 100 estrelas douradas e os 10 enfeites do Armário (PURO: sem three, sem DOM).
// Posições determinísticas (congeladas no teste de ouro). Regra de 1.12 e Etapa B3 do plano J16.

import {
  CORRENTE_DE_AR, ILHAS, ILHAS_DO_CEU, LUGARES, alturaDoTerreno, criarSorteio, inclinacao,
  topoDaIlhaDoCeu,
} from './mundo.js';
import { espalharIlha } from './espalhamento.js';

/**
 * A que distância do meio do corpo (`centro` m acima do pé) ele pega uma estrela: a asa aberta, mais
 * a própria estrela (1 m) e uma folga. Com isso, raspar a ponta da asa já pega. Só vale para as
 * estrelas: quem segura o dragão nas árvores e pedras é `CORPO_DO_DRAGAO`, em voo.js.
 */
export const ALCANCE_DA_ESTRELA = Object.freeze({
  filhote: Object.freeze({ raio: 3.2, centro: 0.5 }),
  jovem: Object.freeze({ raio: 4.5, centro: 0.8 }),
  adulto: Object.freeze({ raio: 6, centro: 1.15 }),
});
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

const arred2 = v => Math.round(v * 100) / 100;

/** O maior chão num raio de 4 m: o terreno desenhado tem malha de 4 m e pode passar por cima da
 *  altura exata de um ponto em encosta (duas estrelas da B3 ficavam meio enterradas). */
function chaoEmVolta(x, z) {
  let maior = alturaDoTerreno(x, z);
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    maior = Math.max(maior, alturaDoTerreno(x + Math.cos(a) * 4, z + Math.sin(a) * 4));
  }
  return maior;
}

/** Árvores, cogumelos, pedras e cristais que esconderiam uma estrela baixinha. */
const PLANTAS_BAIXAS = new Set(['denteLeao', 'samambaia', 'liquen', 'musgo', 'edelvais', 'arbusto', 'arbusto2', 'arbusto3', 'arbustoR']);

/**
 * Os morros da ilha, do mais destacado para o menos: pontos da grade que ficam acima do chão em
 * volta (18 m), abaixo do teto de voo e longe dos mirantes, que já têm a estrela deles.
 */
function morrosDaIlha(ilha, yMax, obstaculos) {
  const mirante = LUGARES.find(l => l.tipo === 'mirante' && l.ilha === ilha.id);
  const candidatos = [];
  for (let dx = -ilha.raio; dx <= ilha.raio; dx += 8) {
    for (let dz = -ilha.raio; dz <= ilha.raio; dz += 8) {
      const x = arred2(ilha.x + dx);
      const z = arred2(ilha.z + dz);
      if (Math.hypot(dx, dz) > ilha.raio * 0.9) continue;
      const h = alturaDoTerreno(x, z);
      if (h < 5 || h > yMax) continue;
      if (mirante && Math.hypot(x - mirante.x, z - mirante.z) < 35) continue;
      let media = 0;
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2;
        media += alturaDoTerreno(x + Math.cos(a) * 18, z + Math.sin(a) * 18) / 8;
      }
      candidatos.push({ x, z, h, destaque: h - media });
    }
  }
  candidatos.sort((p, q) => q.destaque - p.destaque || p.x - q.x || p.z - q.z);
  const escolhidos = [];
  for (const c of candidatos) {
    const livre = escolhidos.every(e => Math.hypot(e.x - c.x, e.z - c.z) >= 45)
      && obstaculos.every(o => Math.hypot(o.x - c.x, o.z - c.z) >= 5);
    if (livre) escolhidos.push(c);
    if (escolhidos.length >= 14) break;
  }
  return escolhidos;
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
    topo = Math.max(topo, topoDaIlhaDoCeu(ic, x, z));
  }
  return topo;
}

function gerarEstrelasDaIlha(estrelas, ilha, spec, sorteio) {
  const { chao = 0, alto = 0, submersas = 0, trilhas = 0 } = spec;
  const obstaculos = espalharIlha(ilha).filter(it => !PLANTAS_BAIXAS.has(it.tipo));

  // 0. Uma em cima do telhado do mirante; vem primeiro para uma trilha não ocupar o lugar dela
  const yMax = ilha.id === 'ninho' ? 48 : 114;
  let postasAlto = 0;
  const mirante = LUGARES.find(l => l.tipo === 'mirante' && l.ilha === ilha.id);
  if (mirante && alto > 0) {
    const y = arred2(Math.min(yMax, alturaDoTerreno(mirante.x, mirante.z) + 19));
    if (tentarAdicionar(estrelas, { x: mirante.x, y, z: mirante.z, lugar: ilha.id, tipo: 'alto', submersa: false })) {
      postasAlto += 1;
    }
  }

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
      const yTrilha = ilha.id === 'ninho' ? 46 : 112;
      const py = Math.round(Math.min(yTrilha, Math.max(14, h + 11 + k * 2.5)) * 100) / 100;
      if (py < chaoEmVolta(px, pz) + 1.8 || !longeDeTodas(estrelas, px, py, pz)) {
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

  // 3. O resto das estrelas do alto, nos morros da ilha (B3, passo 1.2)
  for (const m of morrosDaIlha(ilha, yMax - 9, obstaculos)) {
    if (postasAlto >= alto) break;
    const y = arred2(Math.min(yMax, m.h + 9));
    if (tentarAdicionar(estrelas, { x: m.x, y, z: m.z, lugar: ilha.id, tipo: 'alto', submersa: false })) {
      postasAlto += 1;
    }
  }

  // 4. Perto do chão (1,5 m ou mais acima do terreno)
  let postasChao = 0;
  for (let t = 0; t < 900 && postasChao < chao; t += 1) {
    const a = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * ilha.raio * 0.92;
    const x = Math.round((ilha.x + Math.cos(a) * r) * 100) / 100;
    const z = Math.round((ilha.z + Math.sin(a) * r) * 100) / 100;
    const h = alturaDoTerreno(x, z);
    if (h < 1.8) continue;
    if (ilha.id !== 'ninho' && h > 110) continue;
    const folga = 2.1 + sorteio() * 1.4;
    if (inclinacao(x, z) > 0.7) continue;
    if (obstaculos.some(o => Math.hypot(o.x - x, o.z - z) < 4)) continue;
    if (LUGARES.some(l => l.plano && Math.hypot(l.x - x, l.z - z) < l.plano + 2)) continue;
    const y = arred2(Math.max(h + folga, chaoEmVolta(x, z) + 0.9));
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
  // Trilha 1: bem no meio da corrente de ar, uma em cima da outra. A corrente leva o dragão a
  // 12 m/s para cima: fora do eixo (estavam a 11 m dele) era quase impossível encostar nelas.
  for (const y of [45, 80, 115]) {
    tentarAdicionar(estrelas, {
      x: CORRENTE_DE_AR.x, y, z: CORRENTE_DE_AR.z, lugar: 'ceu', tipo: 'trilha', submersa: false,
    });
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
    const y = arred2(topoDaIlhaDoCeu(ic, x, z) + 2.4);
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
export function estrelasProximasParaColetar(pos, jaColetadas = [], poderes = [], idade = 'filhote') {
  if (!pos) return [];
  const { raio, centro } = ALCANCE_DA_ESTRELA[idade] ?? ALCANCE_DA_ESTRELA.filhote;
  const coletadas = jaColetadas instanceof Set ? jaColetadas : new Set(jaColetadas);
  const temMergulho = Array.isArray(poderes) && poderes.includes('mergulho');
  const achadas = [];
  for (const estrela of ESTRELAS_DO_MUNDO) {
    if (coletadas.has(estrela.indice)) continue;
    // As do fundo são só de quem mergulha: nadando por cima o alcance maior não vale
    if (estrela.submersa && (!temMergulho || pos.y >= 0)) continue;
    const d = Math.hypot(pos.x - estrela.x, pos.y + centro - estrela.y, pos.z - estrela.z);
    if (d <= raio) {
      achadas.push(estrela.indice);
    }
  }
  return achadas;
}
