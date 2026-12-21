// ilha-das-pegadas.js — a Ilha das Pegadas definitiva, em números (PURO).
//
// Referência R5 do “Além da névoa”. O jogo copia este arquivo para Games/ilhas-dos-dragoes/ (Etapa N2A)
// trocando só o import por `from './mundo.js'`.
//
// INVARIANTES:
// - Centro (1235, 20), raio 185, semente 8117.
// - A praia oeste (x <= 1132) é bit a bit idêntica à da R4: qualquer mudança nova é multiplicada por
//   `passoSuave(1132, 1152, x)`.
// - O farol fica exatamente no centro (1235, 20), dando rumo de 90° até a ilha do Dragão-Névoa (2110, 20).

import { FUNDO_DO_MAR, limitar, passoSuave, ruidoFractal } from '../../../Games/ilhas-dos-dragoes/mundo.js';

/** K5. O farol fica no centro: os 3 rumos do final (90°, 135° e 45°) dependem deste ponto exato. */
export const ILHA_DAS_PEGADAS = Object.freeze({
  id: 'pegadas', nome: 'Ilha das Pegadas', bioma: 'vale', forma: 'nova',
  x: 1235, z: 20, raio: 185, altura: 52, semente: 8117,
});

/** As 4 ilhas da folha 2 (proposta, seção 3). */
export const ILHAS_DO_ALEM = Object.freeze({
  pegadas: Object.freeze({ nome: 'Ilha das Pegadas', x: 1235, z: 20, raio: 185 }),
  jardim: Object.freeze({ nome: 'Jardim Gigante', x: 1695, z: -395, raio: 175 }),
  buracoAzul: Object.freeze({ nome: 'Buraco Azul', x: 1700, z: 430, raio: 165 }),
  nevoa: Object.freeze({ nome: 'Ilha do Dragão-Névoa', x: 2110, z: 20, raio: 130 }),
});

/** O acampamento: um terraço plano de 17 m na praia oeste (J5), a 3 m da água. */
export const ACAMPAMENTO = Object.freeze({ x: 1094, z: 20, plano: 17, altura: 3 });

/**
 * O rio do vale: braço de água ao nível do mar (y = 0) que nasce no pé sul do vulcão,
 * passa por um trecho fundo (profundidade > 1,2 m), forma o raso (profundidade <= 1,0 m)
 * e deságua na costa sudeste. Cada ponto é `[x, z, meiaLargura, fundo]`.
 */
export const RIO_PEGADAS = Object.freeze({
  pontos: Object.freeze([
    Object.freeze([1276, -12, 8.5, -1.6]),
    Object.freeze([1272, 16, 9.5, -2.0]),
    Object.freeze([1266, 46, 10.5, -2.2]),
    Object.freeze([1274, 72, 11.0, -1.8]),
    Object.freeze([1288, 95, 13.0, -0.65]), // o raso (<= 1,0 m): travessia do filhote
    Object.freeze([1306, 126, 12.0, -1.7]),
    Object.freeze([1324, 166, 14.0, -2.8]),
  ]),
  raso: Object.freeze({ x: 1288, z: 95, raio: 15, fundo: -0.65 }),
});

/** Os lugares fixos da Ilha das Pegadas (todos com x >= 1155, no seco, inclinação < 0,35). */
export const LUGARES_PEGADAS = Object.freeze({
  farol: Object.freeze({ x: 1235, z: 20, raio: 12, altura: 7.4 }),
  posto: Object.freeze({ x: 1170, z: 12, raio: 9, altura: 6.4 }),
  trilhaFina: Object.freeze({
    x: 1185, z: -30, fimX: 1212, fimZ: -55, donoX: 1218, donoZ: -58, raio: 9, altura: 6.6,
  }),
  trilhaGordinha: Object.freeze({
    x: 1192, z: 54, fimX: 1215, fimZ: 86, donoX: 1218, donoZ: 92, raio: 9, altura: 6.6,
  }),
  trilhaRedonda: Object.freeze({
    x: 1304, z: 24, fimX: 1326, fimZ: 38, donoX: 1330, donoZ: 42, raio: 9, altura: 6.6,
  }),
  filhote: Object.freeze({ x: 1236, z: 62, raio: 8, altura: 5.8 }),
  raso: Object.freeze({ x: 1288, z: 95, raio: 14 }),
  manada: Object.freeze({ x: 1330, z: 42, raio: 24, altura: 6.6 }),
  moita: Object.freeze({ x: 1223, z: 14, raio: 6, altura: 7.0 }),
  fujao: Object.freeze({ x: 1231, z: 24, raio: 6, altura: 7.2 }),
  pegadona: Object.freeze({ x: 1248, z: 8, raio: 8, altura: 7.2 }),
  ramo: Object.freeze({ x: 1254, z: 11, raio: 5, altura: 7.2 }),
});

/** Dados das 3 trilhas da régua (N2B) e da pegada gigante (N2E). */
export const TRILHAS_PEGADAS = Object.freeze([
  Object.freeze({
    id: 'fina',
    nome: 'Pegada fina',
    entradaId: 'pegada-fina',
    figura: 'pegada-garra',
    donoId: 'cacador',
    donoNome: 'Caçador pequeno',
    pegadaCm: 15,
    pernaCm: 60,
    unidade: 'cm',
    descricao: '3 dedos finos, com ponta de garra',
    inicio: Object.freeze({ x: LUGARES_PEGADAS.trilhaFina.x, z: LUGARES_PEGADAS.trilhaFina.z }),
    fim: Object.freeze({ x: LUGARES_PEGADAS.trilhaFina.fimX, z: LUGARES_PEGADAS.trilhaFina.fimZ }),
    dono: Object.freeze({ x: LUGARES_PEGADAS.trilhaFina.donoX, z: LUGARES_PEGADAS.trilhaFina.donoZ }),
  }),
  Object.freeze({
    id: 'gordinha',
    nome: 'Pegada gordinha',
    entradaId: 'pegada-gordinha',
    figura: 'pegada-gorda',
    donoId: 'tres-dedos',
    donoNome: 'Três-dedos',
    pegadaCm: 30,
    pernaCm: 120,
    unidade: 'cm',
    descricao: '3 dedos largos e redondos, sem garra',
    inicio: Object.freeze({ x: LUGARES_PEGADAS.trilhaGordinha.x, z: LUGARES_PEGADAS.trilhaGordinha.z }),
    fim: Object.freeze({ x: LUGARES_PEGADAS.trilhaGordinha.fimX, z: LUGARES_PEGADAS.trilhaGordinha.fimZ }),
    dono: Object.freeze({ x: LUGARES_PEGADAS.trilhaGordinha.donoX, z: LUGARES_PEGADAS.trilhaGordinha.donoZ }),
  }),
  Object.freeze({
    id: 'redonda',
    nome: 'Pegada redonda',
    entradaId: 'pegada-redonda',
    figura: 'pegada-redonda',
    donoId: 'pescocudo',
    donoNome: 'Pescoçudo',
    pegadaCm: 75,
    pernaCm: 300,
    unidade: 'cm',
    descricao: 'redonda e enorme',
    inicio: Object.freeze({ x: LUGARES_PEGADAS.trilhaRedonda.x, z: LUGARES_PEGADAS.trilhaRedonda.z }),
    fim: Object.freeze({ x: LUGARES_PEGADAS.trilhaRedonda.fimX, z: LUGARES_PEGADAS.trilhaRedonda.fimZ }),
    dono: Object.freeze({ x: LUGARES_PEGADAS.trilhaRedonda.donoX, z: LUGARES_PEGADAS.trilhaRedonda.donoZ }),
  }),
]);

export const PEGADONA = Object.freeze({
  id: 'pegadona',
  nome: 'Pegada gigante',
  figura: 'pegada',
  donoId: 'nenhum',
  donoNome: 'Nenhum desses!',
  pegadaM: 4,
  pernaM: 16,
  unidade: 'm',
  x: LUGARES_PEGADAS.pegadona.x,
  z: LUGARES_PEGADAS.pegadona.z,
});

const C = ILHA_DAS_PEGADAS;
const VULCAO = Object.freeze({ x: 1300, z: -48, raio: 92, altura: 50 });

/** Platôs suaves para os lugares de missão (todos com x >= 1155). */
const PLATOS = Object.freeze([
  [LUGARES_PEGADAS.farol.x, LUGARES_PEGADAS.farol.z, 12, 22, LUGARES_PEGADAS.farol.altura],
  [LUGARES_PEGADAS.pegadona.x, LUGARES_PEGADAS.pegadona.z, 9, 17, LUGARES_PEGADAS.pegadona.altura],
  [LUGARES_PEGADAS.posto.x, LUGARES_PEGADAS.posto.z, 9, 18, LUGARES_PEGADAS.posto.altura],
  [LUGARES_PEGADAS.trilhaFina.x, LUGARES_PEGADAS.trilhaFina.z, 9, 17, LUGARES_PEGADAS.trilhaFina.altura],
  [LUGARES_PEGADAS.trilhaFina.fimX, LUGARES_PEGADAS.trilhaFina.fimZ, 8, 16, LUGARES_PEGADAS.trilhaFina.altura],
  [LUGARES_PEGADAS.trilhaGordinha.x, LUGARES_PEGADAS.trilhaGordinha.z, 9, 17, LUGARES_PEGADAS.trilhaGordinha.altura],
  [LUGARES_PEGADAS.trilhaGordinha.fimX, LUGARES_PEGADAS.trilhaGordinha.fimZ, 9, 18, LUGARES_PEGADAS.trilhaGordinha.altura],
  [LUGARES_PEGADAS.trilhaRedonda.x, LUGARES_PEGADAS.trilhaRedonda.z, 9, 17, LUGARES_PEGADAS.trilhaRedonda.altura],
  [LUGARES_PEGADAS.manada.x, LUGARES_PEGADAS.manada.z, 22, 34, LUGARES_PEGADAS.manada.altura],
  [LUGARES_PEGADAS.filhote.x, LUGARES_PEGADAS.filhote.z, 9, 17, LUGARES_PEGADAS.filhote.altura],
]);

/** Distância, meia-largura e fundo alvo do ponto mais próximo do rio do vale. */
export function amostraDoRio(x, z) {
  const pts = RIO_PEGADAS.pontos;
  let melhorDist = Infinity;
  let melhorLarg = 10;
  let melhorFundo = -1.8;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [ax, az, aw, af] = pts[i];
    const [bx, bz, bw, bf] = pts[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const lenSq = vx * vx + vz * vz || 1;
    const t = limitar(((x - ax) * vx + (z - az) * vz) / lenSq, 0, 1);
    const px = ax + vx * t;
    const pz = az + vz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < melhorDist) {
      melhorDist = d;
      melhorLarg = aw + (bw - aw) * t;
      melhorFundo = af + (bf - af) * t;
    }
  }
  return { dist: melhorDist, largura: melhorLarg, fundo: melhorFundo };
}

/** Retorna true quando `(x, z)` está dentro do leito do rio (inclusive o raso). */
export function estaNoRio(x, z, folga = 0) {
  const a = amostraDoRio(x, z);
  return a.dist <= a.largura + folga;
}

/** Altura do chão da ilha em (x, z); −Infinity longe dela. */
export function alturaDaIlhaDasPegadas(x, z) {
  const dx = x - C.x;
  const dz = z - C.z;
  const d = Math.hypot(dx, dz) / C.raio;
  if (d > 1.15) return -Infinity;
  const n = ruidoFractal(x / 75, z / 75, { semente: C.semente });
  const nFino = ruidoFractal(x / 20, z / 20, { oitavas: 3, semente: C.semente + 7 });
  const dI = d * (1 + n * 0.1);
  const costa = 1 - passoSuave(0.74, 1.0, dI);

  // O vale: um chão ondulado de 5 a 10 m.
  let h = 7.5 + n * 3.2 + nFino * 1.1;
  // Os paredões claros: duas mesas de pedra, ao norte e ao sul, com a beira quase em pé.
  const lado = Math.abs(dz) / Math.max(1, Math.hypot(dx, dz));
  const mesa = Math.exp(-(((dI - 0.56) / 0.17) ** 2)) * passoSuave(0.5, 0.85, lado) + n * 0.22;
  h += 15 * passoSuave(0.36, 0.48, mesa) + 10 * passoSuave(0.62, 0.72, mesa);
  // O vulcão velho, baixinho e redondo, a nordeste do centro.
  const dv = Math.hypot(x - VULCAO.x, z - VULCAO.z) / VULCAO.raio;
  const cone = Math.pow(limitar(1 - dv * (1 + n * 0.12), 0, 1), 1.15);
  const cratera = 1 - passoSuave(0.04, 0.17, dv);
  h = Math.max(h, 7 + VULCAO.altura * cone - 15 * cratera + nFino * 1.2);

  h = h * costa + (FUNDO_DO_MAR * 0.55) * (1 - costa);

  // A praia oeste: uma rampa larga de areia até o terraço do acampamento.
  const rumoOeste = passoSuave(0.82, 0.96, -dx / Math.max(1, Math.hypot(dx, dz)));
  const naPraia = rumoOeste * passoSuave(0.58, 0.68, d) * (1 - passoSuave(0.96, 1.06, d));
  const rampa = (0.965 - d) * 22 + nFino * 0.25;
  h += (Math.min(rampa, 4.2) - h) * naPraia;
  const dAc = Math.hypot(x - ACAMPAMENTO.x, z - ACAMPAMENTO.z);
  h += (ACAMPAMENTO.altura - h) * (1 - passoSuave(ACAMPAMENTO.plano, ACAMPAMENTO.plano * 1.7, dAc));

  // === Daqui para baixo: apenas x > 1132 (protege 100% da praia oeste da R4) ===
  const mascaraLeste = passoSuave(1132, 1152, x);
  if (mascaraLeste > 0) {
    let hm = h;
    // 1. Platôs suaves dos lugares de missão
    for (const [px, pz, rInterno, rExterno, alt] of PLATOS) {
      const dp = Math.hypot(x - px, z - pz);
      if (dp < rExterno) {
        const w = 1 - passoSuave(rInterno, rExterno, dp);
        hm += (alt - hm) * w;
      }
    }
    // 2. O rio do vale (canal fundo + raso <= 1 m na travessia da manada)
    const rio = amostraDoRio(x, z);
    if (rio.dist < rio.largura + 14) {
      const wRio = 1 - passoSuave(rio.largura * 0.58, rio.largura + 9, rio.dist);
      hm += (rio.fundo - hm) * wRio;
    }
    // 3. O raso garantido: fundo em torno de -0,65 m
    const dr = Math.hypot(x - RIO_PEGADAS.raso.x, z - RIO_PEGADAS.raso.z);
    if (dr < RIO_PEGADAS.raso.raio + 6) {
      const wRaso = 1 - passoSuave(RIO_PEGADAS.raso.raio * 0.5, RIO_PEGADAS.raso.raio + 6, dr);
      hm += (RIO_PEGADAS.raso.fundo - hm) * wRaso;
    }
    h += (hm - h) * mascaraLeste;
  }
  return h;
}

export const COR_PEGADAS = Object.freeze({
  fundo: 0x6fbfb6, areia: 0xeedcae, areiaEscura: 0xdcc58f,
  grama: 0x7fc156, gramaClara: 0x9dd463, gramaEscura: 0x57a04a, samambaia: 0x3f8f4c,
  paredao: 0xe3cfa8, paredaoFaixa: 0xcdb083, vulcao: 0x84766c, vulcaoEscuro: 0x6a5d56,
});

/** Cor de um triângulo do chão (x, z, altura y, inclinação s, ruído n), como corDoChao do mundo.js. */
export function corDaIlhaDasPegadas(x, y, z, s, n) {
  const K = COR_PEGADAS;
  if (y < -0.6) return K.fundo;
  const dAc = Math.hypot(x - ACAMPAMENTO.x, z - ACAMPAMENTO.z);
  const naRampa = x < ACAMPAMENTO.x && Math.abs(z - ACAMPAMENTO.z) < 42 + n * 6;
  if (y < 2.4 + n * 0.7 || naRampa || dAc < ACAMPAMENTO.plano + n * 2) return n > 0.35 ? K.areiaEscura : K.areia;
  const dv = Math.hypot(x - VULCAO.x, z - VULCAO.z) / VULCAO.raio;
  if (dv < 0.62 + n * 0.06 && y > 24) return n > 0.1 ? K.vulcao : K.vulcaoEscuro;
  if (s > 0.72) return Math.floor((y + n * 1.5) / 3.4) % 2 ? K.paredao : K.paredaoFaixa;
  if (n > 0.3) return K.gramaClara;
  if (n > -0.15) return K.grama;
  return n > -0.5 ? K.gramaEscura : K.samambaia;
}

/** A ilha pronta para mundo.js → definirIlhasExtras([ilhaDasPegadas()]). */
export function ilhaDasPegadas() {
  return Object.freeze({ ...ILHA_DAS_PEGADAS, altura: alturaDaIlhaDasPegadas, cor: corDaIlhaDasPegadas });
}
