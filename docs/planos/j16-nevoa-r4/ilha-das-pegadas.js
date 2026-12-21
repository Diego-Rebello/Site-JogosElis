// ilha-das-pegadas.js — a primeira ilha do outro lado, em números (PURO).
//
// Referência R4 do “Além da névoa”. O jogo copia este arquivo para Games/ilhas-dos-dragoes/ (Etapa N1B)
// trocando só o import por `from './mundo.js'`.
//
// O QUE VALE: o centro, o raio e a PRAIA OESTE (x < 1130), onde fica o acampamento.
// O QUE É RASCUNHO: o miolo (paredões, vulcão, vale). A R5 desenha o definitivo, com o rio e os lugares
// das missões, e não pode mexer na praia oeste. Um teste guarda as alturas da praia.

import { FUNDO_DO_MAR, limitar, passoSuave, ruidoFractal } from '../../../Games/ilhas-dos-dragoes/mundo.js';

/** K5. O farol fica no centro: os 3 rumos do final (90°, 135° e 45°) dependem deste ponto exato. */
export const ILHA_DAS_PEGADAS = Object.freeze({
  id: 'pegadas', nome: 'Ilha das Pegadas', bioma: 'vale', forma: 'nova',
  x: 1235, z: 20, raio: 185, altura: 52, semente: 8117,
});

/** As 4 ilhas da folha 2 (proposta, seção 3). Só a das Pegadas tem relevo na Fase 1. */
export const ILHAS_DO_ALEM = Object.freeze({
  pegadas: Object.freeze({ nome: 'Ilha das Pegadas', x: 1235, z: 20, raio: 185 }),
  jardim: Object.freeze({ nome: 'Jardim Gigante', x: 1695, z: -395, raio: 175 }),
  buracoAzul: Object.freeze({ nome: 'Buraco Azul', x: 1700, z: 430, raio: 165 }),
  nevoa: Object.freeze({ nome: 'Ilha do Dragão-Névoa', x: 2110, z: 20, raio: 130 }),
});

/** O acampamento: um terraço plano de 17 m na praia oeste (J5), a 3 m da água. */
export const ACAMPAMENTO = Object.freeze({ x: 1094, z: 20, plano: 17, altura: 3 });

const C = ILHA_DAS_PEGADAS;
const VULCAO = Object.freeze({ x: 1300, z: -48, raio: 92, altura: 50 });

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
