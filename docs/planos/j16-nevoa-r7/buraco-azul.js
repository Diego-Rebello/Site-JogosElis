// buraco-azul.js — a Ilha do Buraco Azul em números (PURO: sem three e sem DOM).
//
// Referência R7 do “Além da névoa”. O jogo copia este arquivo para Games/ilhas-dos-dragoes/buraco-azul.js
// (Etapa N4A) trocando só o import por `from './mundo.js'`.
//
// INVARIANTES:
// - Centro do anel (1700, 430), raio 165, farol exatamente em (1700, 430) -> rumo 45,00° até (2110, 20).
// - O poço fica fora do centro, em (1730, 478), raio 45 m, profundidade 60 m (folga de ~11,6 m até o farol).
// - Abertura do recife a oeste em z ≈ 430, largura navegável >= 24 m e fundo <= -8 m.
// - Caverna a 26 m de profundidade (decisão W8) para caber no Passeio (limite 30 m, decisão W9).

import { FUNDO_DO_MAR, limitar, passoSuave, ruido, ruidoFractal } from '../../../Games/ilhas-dos-dragoes/mundo.js';

export const BURACO_AZUL = Object.freeze({
  id: 'azul',
  nome: 'Buraco Azul',
  bioma: 'recife',
  forma: 'nova',
  x: 1700,
  z: 430,
  raio: 165,
  altura: 6,
  semente: 9419,
});

/** O poço vertical deslocado do centro para o farol ficar na areia em (1700, 430). */
export const POCO_AZUL = Object.freeze({
  x: 1730,
  z: 478,
  raio: 45,
  raioBorda: 50,
  raioParedeBaixa: 34,
  profundidade: 60,
  fundoY: -60,
  raioFuroFundo: 120,
});

/** Canal navegável a oeste do anel, por onde mãe e filhote de baleia se encontram. */
export const ABERTURA_RECIFE = Object.freeze({
  x: 1566,
  z: 430,
  xMin: 1525,
  xMax: 1635,
  meiaLargura: 16, // largura total 32 m (>= 24 m exigidos)
  fundo: -8.6,     // <= -8 m exigidos
});

/** A caverna lateral na parede leste do poço, a 26 m de fundo (decisão W8). */
export const CAVERNA_AZUL = Object.freeze({
  x: 1768,      // boca voltada para oeste (-x), abrindo para o poço
  z: 478,
  y: -26,
  fundoX: 1790, // 22 m de profundidade horizontal
  meiaLargura: 7, // boca 14 m
  yMin: -31,
  yMax: -21,    // altura 10 m
});

/** Lugares fixos do Buraco Azul (pontos de areia secos em volta do farol e pontos submersos/marítimos). */
export const LUGARES_AZUL = Object.freeze({
  farol: Object.freeze({ x: 1700, z: 430, raio: 10, altura: 3.6 }),
  posto: Object.freeze({ x: 1685, z: 418, raio: 8, altura: 2.8 }),
  moita: Object.freeze({ x: 1690, z: 426, raio: 5, altura: 3.0 }),
  fujao: Object.freeze({ x: 1694, z: 435, raio: 5, altura: 3.2 }),
  poco: Object.freeze({ x: POCO_AZUL.x, z: POCO_AZUL.z, raio: POCO_AZUL.raio }),
  caverna: Object.freeze({ x: CAVERNA_AZUL.x, y: CAVERNA_AZUL.y, z: CAVERNA_AZUL.z, raio: 10 }),
  estalactites: Object.freeze({ x: 1778, y: CAVERNA_AZUL.y, z: 478, raio: 8 }),
  concha: Object.freeze({ x: 1764, y: CAVERNA_AZUL.y, z: 478, raio: 6 }),
  abertura: Object.freeze({ x: ABERTURA_RECIFE.x, z: ABERTURA_RECIFE.z, raio: 16 }),
  filhoteBaleia: Object.freeze({ x: 1672, z: 350, raio: 8 }),
  maeBaleia: Object.freeze({ x: 1502, z: 430, raio: 14 }),
});

/** Ordem em que as cores somem “neste mar” (fonte: ordem física R→L→A→V→Azul; metros do jogo). */
export const CORES_ABSORCAO = Object.freeze([
  Object.freeze({ id: 'vermelho', nome: 'Vermelho', hex: 0xe64a3b, css: '#e64a3b', someEm: 12, anotar: true }),
  Object.freeze({ id: 'laranja', nome: 'Laranja', hex: 0xf08c2e, css: '#f08c2e', someEm: 20, anotar: false }),
  Object.freeze({ id: 'amarelo', nome: 'Amarelo', hex: 0xf2cf3c, css: '#f2cf3c', someEm: 28, anotar: true }),
  Object.freeze({ id: 'verde', nome: 'Verde', hex: 0x3ec473, css: '#3ec473', someEm: 40, anotar: true }),
  Object.freeze({ id: 'azul', nome: 'Azul', hex: 0x3e8ef0, css: '#3e8ef0', someEm: 999, anotar: false }),
]);

export const COR_POR_ID = Object.freeze(Object.fromEntries(CORES_ABSORCAO.map(c => [c.id, c])));

/** Quanto da cor original ainda sobrevive na profundidade dada (0 = cinza, 1 = cor viva). */
export function fatorCorNaProfundidade(corId, profundidade = 0, comLanterna = false) {
  if (comLanterna) return 1;
  const info = COR_POR_ID[corId];
  if (!info) return 1;
  if (info.someEm >= 900) return 1;
  const inicio = Math.max(2, info.someEm - 5);
  return 1 - passoSuave(inicio, info.someEm, Math.max(0, profundidade));
}

/** Aplica a perda de cor (dessaturação para cinza-azulado) a um hex sRGB conforme a profundidade. */
export function corAbsorvidaHex(hex, profundidade = 0, comLanterna = false) {
  if (comLanterna || profundidade <= 2) return hex;
  const p = Math.max(0, profundidade);
  const r0 = (hex >> 16) & 255;
  const g0 = (hex >> 8) & 255;
  const b0 = hex & 255;
  const fR = 1 - passoSuave(6, 12, p);
  const fG = 1 - passoSuave(22, 40, p);
  const fB = 1 - passoSuave(38, 90, p) * 0.35;
  const luma = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
  const mist = (c, f) => Math.round(limitar(luma * 0.72 + (c - luma * 0.72) * f, 0, 255));
  const r = mist(r0, fR);
  const g = mist(g0, Math.min(1, 0.5 * fR + 0.5 * fG));
  const b = mist(b0 + 18 * (1 - fR), fB);
  return (r << 16) | (g << 8) | b;
}

/**
 * Raio em que ela pode nadar dentro do poço na altura `y`: a 2,2 m da rocha. Acima de 12 m a parede abre na borda da
 * lagoa, e o limite abre junto, até os 4,5 m, onde ela já pode sair.
 */
export function raioLivreNoPoco(y = -12) {
  return raioDaRocha(y) - 2.2 + limitar((y + 12) / 7.5, 0, 1) * 4.4;
}

/** Os 6 grupos de bichos que brilham no modo Aventura/Desafio (18 m até 57 m). */
export const GRUPOS_LUZES_AZUL = Object.freeze([
  Object.freeze({ id: 'luz-1', x: 1716, y: -18, z: 472, raio: 12 }),
  Object.freeze({ id: 'luz-2', x: 1742, y: -25, z: 462, raio: 12 }),
  Object.freeze({ id: 'luz-3', x: 1744, y: -34, z: 492, raio: 12 }),
  Object.freeze({ id: 'luz-4', x: 1718, y: -42, z: 498, raio: 12 }),
  Object.freeze({ id: 'luz-5', x: 1715, y: -50, z: 474, raio: 12 }),
  Object.freeze({ id: 'luz-6', x: 1732, y: -57, z: 478, raio: 13 }),
]);

/** Os 6 grupos no Passeio (15 m até 28 m, terminando na boca da caverna a 26 m). */
export const GRUPOS_LUZES_PASSEIO = Object.freeze([
  Object.freeze({ id: 'luz-1', x: 1712, y: -15, z: 474, raio: 12 }),
  Object.freeze({ id: 'luz-2', x: 1722, y: -18, z: 464, raio: 12 }),
  Object.freeze({ id: 'luz-3', x: 1736, y: -21, z: 463, raio: 12 }),
  Object.freeze({ id: 'luz-4', x: 1746, y: -24, z: 470, raio: 12 }),
  Object.freeze({ id: 'luz-5', x: 1752, y: -28, z: 480, raio: 12 }),
  Object.freeze({ id: 'luz-6', x: 1762, y: -26, z: 478, raio: 13 }),
]);

/** Peso da abertura oeste do recife (1 = dentro do canal, 0 = fora). */
function pesoAberturaOeste(x, z) {
  if (x > ABERTURA_RECIFE.xMax + 15) return 0;
  const wx = passoSuave(ABERTURA_RECIFE.xMax + 12, ABERTURA_RECIFE.xMax - 12, x)
    * passoSuave(ABERTURA_RECIFE.xMin - 20, ABERTURA_RECIFE.xMin + 5, x);
  const wz = 1 - passoSuave(ABERTURA_RECIFE.meiaLargura, ABERTURA_RECIFE.meiaLargura + 14, Math.abs(z - ABERTURA_RECIFE.z));
  return wx * wz;
}

/** Altura do anel de areia e coral + ilhota do farol (antes da escavação do poço). */
export function alturaDoBuracoAzul(x, z) {
  const I = BURACO_AZUL;
  const dx = x - I.x;
  const dz = z - I.z;
  const dist = Math.hypot(dx, dz);
  const d = dist / I.raio;
  if (d > 1.15) return -Infinity;

  const n = ruidoFractal(x / 65, z / 65, { oitavas: 3, semente: I.semente });
  const nFino = ruido(x / 18, z / 18, I.semente + 11);
  const dIrreg = d * (1 + n * 0.06);

  // Lagoa rasa (-5 m) dentro do anel, subindo suavemente nas bordas para o mar
  const dentro = 1 - passoSuave(0.84, 1.06, dIrreg);
  let h = FUNDO_DO_MAR * 0.85 * (1 - dentro) + (-5.0 + nFino * 0.45) * dentro;

  // Anel de areia e coral (crista em ~82% do raio)
  const faixaAnel = Math.exp(-(((dIrreg - 0.82) / 0.13) ** 2));
  const wAbertura = pesoAberturaOeste(x, z);
  const alturaAnel = (4.0 + n * 1.1 + nFino * 0.35) * faixaAnel * (1 - wAbertura);
  h = Math.max(h, -5.2 + alturaAnel * 2.15);

  // Canal navegável a oeste sempre <= -8,0 m para a baleia entrar e sair sem encalhar
  if (wAbertura > 0) {
    h = h * (1 - wAbertura) + ABERTURA_RECIFE.fundo * wAbertura;
  }

  // Ilhota de areia seca em volta do farol (1700, 430), afastada da borda do poço
  const distFarol = Math.hypot(x - LUGARES_AZUL.farol.x, z - LUGARES_AZUL.farol.z);
  const pesoIlhota = 1 - passoSuave(17, 36, distFarol);
  const hIlhota = 3.6 - passoSuave(0, 28, distFarol) * 1.2 + nFino * 0.1;
  if (pesoIlhota > 0) {
    h = Math.max(h, h * (1 - pesoIlhota) + hIlhota * pesoIlhota);
  }

  // Garante transição limpa na borda do alcance da ilha
  const fade = 1 - passoSuave(1.0, 1.15, d);
  if (fade <= 0) return -Infinity;
  return h * fade + FUNDO_DO_MAR * (1 - fade);
}

/**
 * Escavação do Poço Azul (seção 3.7): aplicada DEPOIS do `max` em `alturaBruta`.
 * Fora de `r >= 50 m` de (1730, 478), devolve `h` intacto.
 */
export function escavarBuracoAzul(x, z, h) {
  const dx = x - POCO_AZUL.x;
  const dz = z - POCO_AZUL.z;
  const r = Math.hypot(dx, dz);
  if (r >= POCO_AZUL.raioBorda) return h;

  const nFino = ruido(x / 10, z / 10, BURACO_AZUL.semente + 29);
  if (r > POCO_AZUL.raio) {
    // Chanfro suave entre 45 m e 50 m para não abrir degrau agudo na areia
    const t = passoSuave(POCO_AZUL.raioBorda, POCO_AZUL.raio, r);
    const alvo = -12 + nFino * 0.3;
    return h < alvo ? h : h + (alvo - h) * t;
  }

  if (r >= POCO_AZUL.raioParedeBaixa) {
    // Parede linear descendo de -12 m (em r = 45) até -60 m (em r = 34)
    const u = (POCO_AZUL.raio - r) / (POCO_AZUL.raio - POCO_AZUL.raioParedeBaixa);
    const yParede = -12 - 48 * u + nFino * 0.4;
    return Math.min(h, yParede);
  }

  // Fundo arenoso e plano em -60 m (±0,4 m)
  const yFundo = POCO_AZUL.fundoY + nFino * 0.4;
  return Math.min(h, yFundo);
}

/**
 * O raio da rocha do poço na altura `y`, igual ao relevo de `escavarBuracoAzul`: a parede desenhada, os corais
 * e a boca da caverna saem daqui.
 */
export function raioDaRocha(y = -12) {
  const u = limitar((-y - 12) / 48, 0, 1);
  return POCO_AZUL.raio - (POCO_AZUL.raio - POCO_AZUL.raioParedeBaixa) * u;
}

/**
 * O pedaço do relevo que não se desenha: tudo o que cabe dentro do poço. O relevo é uma altura por ponto, numa grade
 * de 4 m: a parede de 48 m saía em dentes e passava na frente da boca da caverna. Quem desenha o poço inteiro (chão,
 * parede com a boca aberta e borda) é `criarParedeDoPoco`; a conta do chão, que segura o dragão, continua a mesma.
 */
export function dentroDoPocoDesenhado(xMin, xMax, zMin, zMax) {
  const dx = Math.max(Math.abs(xMin - POCO_AZUL.x), Math.abs(xMax - POCO_AZUL.x));
  const dz = Math.max(Math.abs(zMin - POCO_AZUL.z), Math.abs(zMax - POCO_AZUL.z));
  return Math.hypot(dx, dz) <= POCO_AZUL.raioBorda + 0.5;
}

/**
 * Cor do chão do Buraco Azul (areia branca, lagoa turquesa e calcário claro dentro do poço). A rocha é clara de
 * propósito: quem escurece é a água. Com a rocha quase preta, a parede e o chão sumiam mesmo de perto.
 */
export function corDoBuracoAzul(x, y, z, s, n) {
  if (y < -57) return n > 0.15 ? 0xb9c4bd : 0xa3b1b0;
  if (y < -10) return n > 0 ? 0x8fa3a3 : 0x7c9196;
  if (y < -0.5) return n > 0 ? 0x67cfc8 : 0x4fbab5;
  if (y < 2.1) return 0xfff3d1;
  return n > 0.2 ? 0xf6ead0 : 0xdde8b2;
}

/** Objeto da ilha extra pronto para `definirIlhasExtras()`. */
export function buracoAzul() {
  return {
    ...BURACO_AZUL,
    altura: alturaDoBuracoAzul,
    escavar: escavarBuracoAzul,
    vao: dentroDoPocoDesenhado,
    cor: corDoBuracoAzul,
  };
}
