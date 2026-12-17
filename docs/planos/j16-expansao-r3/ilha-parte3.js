// ilha-parte3.js — os números da Parte 3 (“Os filhotes voam”), puro e sem three.js.
// Destino no jogo: Games/ilhas-dos-dragoes/ilha-parte3.js, trocando só os imports por './…'.
// Medido em 2026-12-17 com o relevo da ilha com as 4 marcas da Parte 2 (ilhaDaParte2 com recife,
// cadeia, casinha e tartarugas): é a ilha que a Elis terá quando a Parte 3 abrir.

import { ILHA_MISTERIOSA, LADOS } from '../../../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
import { POLEIROS_SANTUARIO } from '../../../Games/ilhas-dos-dragoes/amigos.js';

const C = ILHA_MISTERIOSA;
const GRAU = Math.PI / 180;
const arred1 = v => Math.round(v * 10) / 10;

/** Ponto a `d` raios do centro da ilha, no ângulo `graus` (o mesmo `pontoNoLado` da Parte 2). */
export const pontoNoLado = (graus, d) => Object.freeze({
  x: arred1(C.x + Math.cos(graus * GRAU) * d * C.raio),
  z: arred1(C.z + Math.sin(graus * GRAU) * d * C.raio),
});

/**
 * A ordem da fila e do V: a ordem em que os ovos chocam na Parte 1, e depois a da Parte 2 como a Coruja
 * sugere. No jogo, a fila segue a ordem real em que chocaram (o dia de cada filhote).
 */
export const ORDEM_DOS_FILHOTES = Object.freeze(['brasa', 'nuvem', 'folha', 'agua', 'cristal', 'gelo', 'lua']);

// ---------------------------------------------------------------------------------------------------
// Escola de voo (momento 8)
// ---------------------------------------------------------------------------------------------------

/**
 * O círculo de pouso: na praia do berçário (lado −26°, 0,80 raio), a 16,7 m do meio da praia e a
 * 12 m ou mais do ninho da tartaruga, do capinzal e das 3 fumarolas. Chão a 2,9 m; o declive é de
 * ~1,4 m em 4 m (a praia toda é assim), por isso a peça acompanha o relevo.
 */
export const CIRCULO_DE_POUSO = Object.freeze({ ...pontoNoLado(LADOS.bercario + 10, 0.8) });

/** Raio do círculo em que vale o pouso (m). No Desafio, depois de 3 tentativas, vira o da Aventura. */
export const RAIO_DO_CIRCULO = Object.freeze({ passeio: 8, aventura: 5, desafio: 3.5 });

/** Quantas vezes ela pousa fora antes de o círculo crescer (só no Desafio; sem aviso de erro). */
export const TENTATIVAS_ANTES_DE_CRESCER = 3;

/** Distância (m) até o centro do anel que conta como “passou”: a mesma dos anéis do dragão-nuvem. */
export const RAIO_DO_ANEL = 6;

/** Altura dos anéis da lição 2, acima do chão (m): [alto, baixo]. */
const ESCADA = Object.freeze({ passeio: [12, 6], aventura: [16, 5], desafio: [22, 4] });

/**
 * Os anéis de cada lição, em ordem. `chao(x, z)` é a altura do terreno (o jogo passa `alturaDoTerreno`).
 * Cada anel: `{ x, y, z, giro }`, com `giro` em rad (o anel fica de frente para quem vem do anterior).
 *  - lição 1: 1 anel baixo sobre o mar, na frente da praia; depois ela volta e pousa no círculo;
 *  - lição 2: a escada em volta da cratera, alto e baixo alternados (3 no Passeio, 4 nos outros);
 *  - lição 3: a volta na ilha, sobre o mar (4 no Passeio, 6 nos outros), e o pouso no círculo.
 */
export function aneisDaLicao(licao, nivel = 'aventura', chao = () => 0) {
  const n = nivel in RAIO_DO_CIRCULO ? nivel : 'aventura';
  let pontos;
  if (licao === 1) {
    const p = pontoNoLado(LADOS.bercario + 10, 1.12);
    pontos = [{ ...p, y: Math.max(0, chao(p.x, p.z)) + 7 }];
  } else if (licao === 2) {
    const [alto, baixo] = ESCADA[n];
    const angulos = n === 'passeio' ? [-50, -14, 22] : [-62, -30, 2, 34];
    pontos = angulos.map((g, i) => {
      const p = pontoNoLado(g, 0.5);
      return { ...p, y: Math.max(0, chao(p.x, p.z)) + (i % 2 ? baixo : alto) };
    });
  } else {
    const passo = n === 'passeio' ? 90 : 60;
    const total = 360 / passo;
    pontos = Array.from({ length: total }, (_, i) => {
      const p = pontoNoLado(LADOS.bercario + 10 + passo * (i + 0.5), 1.1);
      return { ...p, y: i % 2 ? 16 : 11 };
    });
  }
  return pontos.map((p, i) => {
    const ant = i > 0 ? pontos[i - 1] : CIRCULO_DE_POUSO;
    return Object.freeze({ x: p.x, y: arred1(p.y), z: p.z, giro: Math.atan2(p.x - ant.x, p.z - ant.z) });
  });
}

/** A palmeira em que o filhote da lua cochila na lição 3 (na costa sul, no caminho da volta). */
export const PALMEIRA_DO_COCHILO = Object.freeze({ ...pontoNoLado(LADOS.sombra + 32, 0.82) });

/** Distância (m) entre um filhote e o da frente, na fila pelo rastro dela. */
export const ESPACO_NA_FILA = 3.6;
/** Se o último da fila ficar a mais disto (m) dela, ele para no último anel e chama: “Espera a gente!”. */
export const FILA_ESTICADA = 60;

// ---------------------------------------------------------------------------------------------------
// O grande voo (momento 9)
// ---------------------------------------------------------------------------------------------------

/** O meio do Santuário (o mesmo de POLEIROS_CENTRO em amigos.js) e o raio em que o bando chega. */
export const SANTUARIO = Object.freeze({ x: -18, z: 262, raio: 30 });

/** Velocidade máxima dela enquanto lidera o bando (m/s): a rápida do jovem. A Rajada não acelera. */
export const VELOCIDADE_DO_BANDO = 24;

/**
 * As 7 posições do V, na ordem de ORDEM_DOS_FILHOTES, em metros a partir dela:
 * `tras` (para trás), `lado` (> 0 à direita dela) e `cima`. 3 de cada lado e 1 no meio, atrás.
 */
export const FORMACAO_V = Object.freeze([
  Object.freeze({ tras: 3.4, lado: -3.2, cima: 0.5 }),
  Object.freeze({ tras: 3.4, lado: 3.2, cima: 0.5 }),
  Object.freeze({ tras: 6.8, lado: -6.4, cima: 1.0 }),
  Object.freeze({ tras: 6.8, lado: 6.4, cima: 1.0 }),
  Object.freeze({ tras: 10.2, lado: -9.6, cima: 1.5 }),
  Object.freeze({ tras: 10.2, lado: 9.6, cima: 1.5 }),
  Object.freeze({ tras: 6.0, lado: 0, cima: -0.8 }),
]);

/** Onde fica o filhote `i` do V quando ela está em `lider` ({x, y, z}) voando no rumo `giro` (rad). */
export function posicaoNoV(lider, giro, i) {
  const s = FORMACAO_V[i] ?? FORMACAO_V[FORMACAO_V.length - 1];
  const fx = Math.sin(giro);
  const fz = Math.cos(giro);
  // a direita dela, olhando para a frente (+z do modelo), é (−fz, fx)
  return {
    x: lider.x - fx * s.tras - fz * s.lado,
    y: lider.y + s.cima,
    z: lider.z - fz * s.tras + fx * s.lado,
  };
}

/**
 * Onde cada filhote mora no Santuário depois da festa (F6): 7° à frente do poleiro do pai ou da mãe,
 * 4 m para dentro da roda (21 m do meio). Fica a 2,6 m da beira do poleiro e a 8 m ou mais dos
 * outros filhotes.
 */
export function lugarNoSantuario(especie) {
  const p = POLEIROS_SANTUARIO[especie];
  const a = (p.angulo + 7) * GRAU;
  return Object.freeze({ x: arred1(SANTUARIO.x + Math.cos(a) * 21), z: arred1(SANTUARIO.z + Math.sin(a) * 21) });
}

// ---------------------------------------------------------------------------------------------------
// Festa dos Filhotes (momento 10)
// ---------------------------------------------------------------------------------------------------

/** O roteiro da festa (s): abertura, 4 s por filhote na ordem da fila e o final com todos. */
export const FESTA = Object.freeze({ abertura: 6, porFilhote: 4, final: 8 });
export const DURACAO_DA_FESTA = FESTA.abertura + FESTA.porFilhote * ORDEM_DOS_FILHOTES.length + FESTA.final;

/** `{ ato, especie, u }` da festa no instante `t` (o mesmo formato de `momentoDoFestival`). */
export function momentoDaFesta(t) {
  const tt = Math.max(0, t);
  if (tt < FESTA.abertura) return { ato: 'abertura', especie: null, u: tt / FESTA.abertura };
  const fimDaVez = FESTA.abertura + FESTA.porFilhote * ORDEM_DOS_FILHOTES.length;
  if (tt < fimDaVez) {
    const vez = (tt - FESTA.abertura) / FESTA.porFilhote;
    return { ato: 'filhote', especie: ORDEM_DOS_FILHOTES[Math.floor(vez)], u: vez % 1 };
  }
  return { ato: 'final', especie: null, u: Math.min(1, (tt - fimDaVez) / FESTA.final) };
}

/** O primeiro poder de cada filhote: o nome que aparece na festa e a cor (a mesma do ovo). */
export const PRIMEIRO_PODER = Object.freeze({
  brasa: Object.freeze({ nome: 'faisquinha', cor: 0xff7a2a }),
  nuvem: Object.freeze({ nome: 'garoa', cor: 0x9fd6ff }),
  folha: Object.freeze({ nome: 'folhinhas', cor: 0x6fcf5a }),
  agua: Object.freeze({ nome: 'bolhas', cor: 0x39a7ff }),
  cristal: Object.freeze({ nome: 'brilho', cor: 0xd59cff }),
  gelo: Object.freeze({ nome: 'floquinhos', cor: 0xd8f6ff }),
  lua: Object.freeze({ nome: 'luzinha', cor: 0xfff0a8 }),
});

/** A festa é de noite (F7): das 19h às 5h, a mesma regra de `ehNoite` em amigos.js. */
export const ehNoiteDaFesta = hora => hora >= 19 || hora < 5;
