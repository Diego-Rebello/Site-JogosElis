// ilha-parte2.js — os lugares da Parte 2 (“A vida chega”) em números (PURO: não importa three, não toca no DOM).
//
// Referência do docs/planos/PLANO-J16-EXPANSAO.md, seção da Parte 2. O jogo copia este arquivo para
// Games/ilhas-dos-dragoes/ilha-parte2.js trocando SÓ os imports por './ilha-misteriosa.js' e './mundo.js'.
//
// Convenções de ilha-misteriosa.js: ângulos `a` = Math.atan2(dz, dx) a partir do centro da ilha
// (0 = leste, −90° = norte, 90° = sul, 180° = oeste); d = distância ao centro / raio (120 m).

import {
  ILHA_MISTERIOSA, LADOS, PRAIA_DO_BERCARIO, alturaDaIlhaMisteriosa, corDaIlhaMisteriosa,
} from '../../../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
import { alturaDoTerreno, passoSuave, ruidoFractal } from '../../../Games/ilhas-dos-dragoes/mundo.js';

const GRAU = Math.PI / 180;
const C = ILHA_MISTERIOSA;
const r1 = v => Math.round(v * 10) / 10;
export const pontoNoLado = (graus, d) => Object.freeze({
  x: r1(C.x + Math.cos(graus * GRAU) * d * C.raio),
  z: r1(C.z + Math.sin(graus * GRAU) * d * C.raio),
});

// ---------------------------------------------------------------------------------------------
// O que a Parte 2 muda na ilha. A ordem dos capítulos 4 a 7 é livre (A1), então a Parte 2 NÃO
// usa fases em fila: cada capítulo acende uma marca, e o chão e as peças leem as marcas.
// ---------------------------------------------------------------------------------------------

/** As marcas, na ordem dos capítulos. `fase` continua 3 (a ilha verde) durante a Parte 2. */
export const MARCAS_DA_PARTE_2 = Object.freeze(['recife', 'cadeia', 'casinha', 'tartarugas']);

// ---- Capítulo 4: o recife e a piscina natural ----

/**
 * A plataforma do recife: no lado `piscina` (±50°), o fundo desce manso, de −1,2 m (d = 0,86) até
 * −7,7 m (d ≈ 1,08), em vez do paredão de hoje. Assim a faixa de 2 a 6 m tem uns 16 m de largura e
 * cabe no terreno do jogo (um vértice a cada 4 m). Só levanta o fundo (nunca corta a terra). Está na
 * ilha desde o começo da Parte 2 (sem marca): fica debaixo d'água, ela não vê a troca.
 */
export const PLATAFORMA = Object.freeze({ lado: LADOS.piscina, abertura: 50, dIni: 0.86, hIni: -1.2, queda: 30 });

function alturaDaPlataforma(x, z, h) {
  const d = Math.hypot(x - C.x, z - C.z) / C.raio;
  if (d < PLATAFORMA.dIni - 0.02 || d > 1.15) return h;
  const a = Math.atan2(z - C.z, x - C.x) / GRAU;
  const dif = Math.abs(((a - PLATAFORMA.lado) % 360 + 540) % 360 - 180);
  const pesoA = 1 - passoSuave(PLATAFORMA.abertura - 15, PLATAFORMA.abertura + 10, dif);
  if (pesoA <= 0) return h;
  const degrau = Math.max(FUNDO_RASO, PLATAFORMA.hIni - PLATAFORMA.queda * (d - PLATAFORMA.dIni));
  return Math.max(h, h + (degrau - h) * pesoA);
}
const FUNDO_RASO = -7.7; // o fundo do mar perto das ilhas (FUNDO_DO_MAR × 0,55, como em ilha-misteriosa.js)

/**
 * A piscina natural (cap. 4), na plataforma do recife, logo depois da beira d'água.
 * O terreno do jogo tem um vértice a cada 4 m (cena/terreno.js), então a bacia NÃO sai do relevo:
 * o relevo só faz um lajedo raso e liso (−1 m até `raioRaso`, voltando ao chão de antes até `raioFim`;
 * a areia fora d’água, de +0,2 m para cima, não muda: ali ela pode ter plantado coqueiro no cap. 3),
 * e a piscina é uma peça (pecas-parte2.js piscinaNatural): a borda de pedra em anel e o fundo de areia.
 * A água dentro é o próprio mar (y = 0).
 */
export const PISCINA = Object.freeze({
  ...pontoNoLado(LADOS.piscina, 0.94),
  raio: 6, raioRaso: 11, raioFim: 18, fundo: -1,
});

/** Quanto o lajedo pesa a `r` m do centro da piscina: 1 até `raioRaso`, 0 a partir de `raioFim`. */
function pesoDaPiscina(r) {
  return 1 - passoSuave(PISCINA.raioRaso, PISCINA.raioFim, r);
}

/**
 * O chão da ilha na Parte 2. `marcas`: Set ou array com as marcas acesas. Sempre: o chão da Parte 1
 * (fase 3) com a plataforma do recife e a vala do tubo de lava. Com `recife`: o lajedo da piscina.
 */
export function alturaDaParte2(x, z, marcas = []) {
  let h = alturaDaPlataforma(x, z, alturaDaIlhaMisteriosa(x, z));
  const pt = pesoDoTubo(x, z);
  if (pt > 0) h += (Math.min(h, TUBO.y) - h) * pt;
  const tem = new Set(marcas);
  if (!tem.has('recife')) return h;
  const r = Math.hypot(x - PISCINA.x, z - PISCINA.z);
  if (r >= PISCINA.raioFim) return h;
  const n = ruidoFractal(x / 9, z / 9, { oitavas: 2, semente: C.semente + 41 });
  const raso = PISCINA.fundo + n * 0.15;
  const fica = passoSuave(-0.6, 0.2, h); // a areia fora d’água (≥ 0,2 m) fica como está
  const alvo = raso + (h - raso) * fica;
  return h + (alvo - h) * pesoDaPiscina(r);
}

/** Cores da Parte 2: o chão do tubo e o lajedo raso da piscina, com areia clara por cima. */
export function corDaParte2(x, y, z, s, n, marcas = []) {
  if (pesoDoTubo(x, z) > 0.05) return 0x2b2523; // o chão do túnel: basalto escuro (e sem capim)
  const tem = new Set(marcas);
  if (tem.has('recife') && y < 0.2) {
    const r = Math.hypot(x - PISCINA.x, z - PISCINA.z);
    if (r < PISCINA.raioRaso + 2) return n > 0.2 ? 0xcdbb8a : 0xe6d6a8;
  }
  return corDaIlhaMisteriosa(x, y, z, s, n, 3);
}

/** A ilha pronta para definirIlhasExtras, já com as marcas da Parte 2. */
export function ilhaDaParte2(marcas = []) {
  const lista = Object.freeze([...marcas]);
  return Object.freeze({
    ...ILHA_MISTERIOSA,
    fase: 3,
    marcas: lista,
    altura: (x, z) => alturaDaParte2(x, z, lista),
    cor: (x, y, z, s, n) => corDaParte2(x, y, z, s, n, lista),
  });
}

/** O berçário de corais do dragão-d'água, na Lagoa (no raso, a uns 3 m, perto do coral que já existe). */
export const VIVEIRO = Object.freeze({ x: 356, z: 216, giro: 0.5 });

/** A faixa certa para os corais, em metros de profundidade, por nível (inclui as pontas). */
export const FAIXA_DOS_CORAIS = Object.freeze({
  passeio: Object.freeze([2, 6]),
  aventura: Object.freeze([2, 6]),
  desafio: Object.freeze([3, 6]), // “nem raso demais, onde a onda quebra”
});
export const MUDAS_DE_CORAL = Object.freeze({ passeio: 3, aventura: 5, desafio: 5 });

/** Profundidade (m) no ponto: 0 em terra. É o número do profundímetro. */
export function profundidade(x, z) {
  return Math.max(0, -alturaDoTerreno(x, z));
}

/**
 * As profundidades das pedras do recife, do meio para fora (alternando os lados da piscina). Tem pedra
 * boa (2 a 6 m), rasa demais e funda demais: é o profundímetro que diz qual serve. Todas têm bolhas.
 * Aventura e Passeio: 7 boas (4; 3,3; 5; 2,4; 4,5; 3,5; 5,5). Desafio (3 a 6 m): o 2,4 vira raso demais, 6 boas.
 * Perto da ilha o fundo não passa de 7,7 m, então “funda demais” é 7 a 7,5 m.
 */
export const PROFUNDIDADES_DAS_PEDRAS = Object.freeze([4, 1.2, 3.3, 7.5, 5, 2.4, 7.2, 4.5, 1.3, 3.5, 7.4, 5.5]);

/**
 * As pedras do recife (onde se prende cada muda): em volta do lado da piscina (±50°), fora do lajedo,
 * cada uma no ponto em que o fundo tem a profundidade da lista, a 10 m ou mais uma da outra.
 * Chame DEPOIS de definirIlhasExtras: lê o chão do mundo. `pedraBoa(prof, nivel)` diz se a muda pega ali.
 */
export function pedrasDoRecife(profundidades = PROFUNDIDADES_DAS_PEDRAS) {
  const escolhidas = [];
  for (const alvo of profundidades) {
    let melhor = null;
    for (let passo = 0; passo <= 50 && !melhor; passo += 2) {
      for (const a of passo ? [passo, -passo] : [0]) {
        for (let d = 0.84; d <= 1.1; d += 0.004) {
          const p = pontoNoLado(LADOS.piscina + a, d);
          const prof = profundidade(p.x, p.z);
          if (Math.abs(prof - alvo) > 0.25) continue;
          if (Math.hypot(p.x - PISCINA.x, p.z - PISCINA.z) < PISCINA.raioFim + 2) continue;
          if (!escolhidas.every(e => Math.hypot(e.x - p.x, e.z - p.z) >= 10)) continue;
          melhor = { ...p, prof: r1(prof), a };
          break;
        }
        if (melhor) break;
      }
    }
    if (melhor) escolhidas.push(Object.freeze(melhor));
  }
  return escolhidas;
}

/** Se a muda pega numa pedra com essa profundidade, no nível. */
export function pedraBoa(prof, nivel = 'aventura') {
  const [min, max] = FAIXA_DOS_CORAIS[nivel] ?? FAIXA_DOS_CORAIS.aventura;
  return prof >= min && prof <= max;
}

// ---- Capítulo 5: o canto que chama ----

/** A fila do “Quem come quem”. O Desafio tem uma segunda fila ao lado: flor → beija-flor. */
export const CADEIA = Object.freeze(['sol', 'capim', 'gafanhoto', 'calango', 'gaviao']);
export const CADEIA_DESAFIO = Object.freeze(['sol', 'flor', 'beija-flor']);
/** Onde cada bicho mora (de onde o Canto chama). O gafanhoto é novo: mora no campo do Ninho. */
export const CASA_DOS_BICHOS = Object.freeze({
  gafanhoto: Object.freeze({ x: 40, z: 300 }),
  calango: Object.freeze({ x: -510, z: -300 }),
  gaviao: Object.freeze({ x: 25, z: -275 }),
});
/** O capinzal da ilha (fase 3): onde os gafanhotos pousam. Lado do berçário, longe das fumarolas. */
export const CAPINZAL = Object.freeze({ ...pontoNoLado(LADOS.bercario + 34, 0.62), raio: 7 });

/**
 * O tubo de lava (cap. 5): na encosta oeste, com a boca virada para fora. Um relevo de alturas não
 * faz gruta, então o tubo é uma vala no chão (`comprimento` m morro adentro, `largura` m) coberta pelo
 * teto de pedra (pecas-parte2.js bocaDoTubo). Por fora, o teto aparece como um lombo saindo da encosta,
 * que é como um tubo de lava de verdade se vê. Está na ilha desde o começo da Parte 2 (sem marca).
 */
const PONTO_DO_TUBO = pontoNoLado(LADOS.tubo, 0.62);
export const TUBO = Object.freeze({
  ...PONTO_DO_TUBO,
  y: r1(alturaDaIlhaMisteriosa(PONTO_DO_TUBO.x, PONTO_DO_TUBO.z)),
  largura: 6.4, comprimento: 10,
  // rotation.y que leva o +z do grupo para fora da ilha (o rumo do lado `tubo`)
  giro: Math.atan2(Math.cos(LADOS.tubo * GRAU), Math.sin(LADOS.tubo * GRAU)),
});

/** A vala do tubo: 0 fora, 1 no chão do túnel. */
function pesoDoTubo(x, z) {
  const ux = Math.cos(LADOS.tubo * GRAU);
  const uz = Math.sin(LADOS.tubo * GRAU);
  const dx = x - TUBO.x;
  const dz = z - TUBO.z;
  const dentro = -(dx * ux + dz * uz); // m morro adentro a partir da boca
  const lado = Math.abs(-dx * uz + dz * ux);
  const R = TUBO.largura / 2;
  if (dentro < -2 || dentro > TUBO.comprimento + 1 || lado > R) return 0;
  return (1 - passoSuave(R - 0.7, R - 0.15, lado)) * passoSuave(-1.5, -0.2, dentro)
    * (1 - passoSuave(TUBO.comprimento - 0.4, TUBO.comprimento + 0.2, dentro));
}

// ---- Capítulo 6: a casinha de gelo ----

/** A casinha de gelo: no lado da sombra (sul), no patamar mais plano. */
export const CASINHA = Object.freeze({ ...pontoNoLado(LADOS.sombra, 0.4), raio: 2 });
/** De onde vem a palha: o capim que secou no alto do lado norte (o lado do sol). */
export const CAPIM_SECO = Object.freeze({ ...pontoNoLado(LADOS.piscina + 40, 0.55), raio: 6 });
export const BLOCOS_DA_CASINHA = Object.freeze({ passeio: 3, aventura: 4, desafio: 6 });

/**
 * Os lugares que ela compara com o termômetro (°C de verdade, inteiros). Os números são do jogo, mas
 * seguem o que acontece de verdade: no sol esquenta, na sombra e à noite esfria, e no tubo de uma ilha
 * nova a pedra ainda guarda o calor da lava. A casinha pronta (gelo + palha) fica em 4 °C.
 */
export const LUGARES_DO_FRIO = Object.freeze([
  Object.freeze({ id: 'praia', nome: 'na praia, no sol', dia: 34, noite: 24 }),
  Object.freeze({ id: 'norte', nome: 'na encosta do sol', dia: 30, noite: 21 }),
  Object.freeze({ id: 'tubo', nome: 'no tubo de lava', dia: 29, noite: 28 }),
  Object.freeze({ id: 'sul', nome: 'na encosta da sombra', dia: 19, noite: 14 }),
]);
export const TEMPERATURA_DA_CASINHA = 4;

// ---- Capítulo 7: a noite das tartarugas ----

/**
 * O ninho da tartaruga: na praia do berçário, 12° para o norte do meio dela (longe das fumarolas e do
 * berçário, a uns 25 m), perto da água, onde a praia ainda é larga e mansa.
 */
export const NINHO_TARTARUGA = Object.freeze({ ...pontoNoLado(LADOS.bercario - 12, 0.85), rumoDoMar: LADOS.bercario - 12 });
/** A tartaruga-marinha que segue a Elis sai da costa oeste da Lagoa (água aberta em F6, -4,88 m). */
export const TARTARUGA_DA_LAGOA = Object.freeze({ x: 300, z: 265 });

/**
 * Dias de Lua cheia (cada fase dura 2 dias; tempo.js faseDaLua: 2 = cheia): 1, 2, 9, 10, 17, 18…
 * Volta o primeiro dia de Lua cheia a partir de `dia` (inclusive).
 */
export function proximaLuaCheia(dia) {
  for (let d = Math.max(1, Math.floor(dia)); ; d += 1) {
    if ((Math.floor((d - 1) / 2) + 2) % 4 === 2) return d;
  }
}

export { PRAIA_DO_BERCARIO };
