// ilha-parte3.js — os números da Parte 3 (“Os filhotes voam”), puro e sem three.js.
// Destino no jogo: Games/ilhas-dos-dragoes/ilha-parte3.js, trocando só os imports por './…'.
// Medido em 2026-12-17 com o relevo da ilha com as 4 marcas da Parte 2 (ilhaDaParte2 com recife,
// cadeia, casinha e tartarugas): é a ilha que a Elis terá quando a Parte 3 abrir.

import {
  FUMAROLAS, ILHA_MISTERIOSA, LADOS, PRAIA_DO_BERCARIO, alturaDaIlhaMisteriosa, plantasDaIlha,
} from '../../../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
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
 * O lugar PREFERIDO do círculo de pouso: na praia do berçário (lado −26°, 0,80 raio), a 16,7 m do meio
 * da praia. O lugar de verdade sai de `escolherCirculoDePouso` (abaixo): há uma palmeira fixa da ilha a
 * 4,4 m deste ponto, e a Elis pode ter plantado coqueiros na praia.
 */
export const CIRCULO_DE_POUSO = Object.freeze({ ...pontoNoLado(LADOS.bercario + 10, 0.8) });

/** Folga (m) entre a borda do maior círculo do nível e qualquer planta ou muda. */
const FOLGA_DO_CIRCULO = 1;
/** O maior raio que o círculo pode ter em cada nível (no Desafio ele cresce até o da Aventura). */
const RAIO_MAXIMO = Object.freeze({ passeio: 8, aventura: 5, desafio: 5 });

function declive(x, z) {
  const hx = alturaDaIlhaMisteriosa(x + 1.5, z) - alturaDaIlhaMisteriosa(x - 1.5, z);
  const hz = alturaDaIlhaMisteriosa(x, z + 1.5) - alturaDaIlhaMisteriosa(x, z - 1.5);
  return Math.hypot(hx, hz) / 3;
}

/**
 * Escolhe o lugar do círculo de pouso UMA vez (o jogo guarda em `parte3.circulo` e não muda mais).
 * Candidatos: a praia da ilha inteira, a cada 2,5°, de 0,66 a 0,90 raio. Vale o primeiro, do mais
 * perto do preferido para o mais longe, que tenha:
 *  - chão entre 0,8 m e 4 m (areia, fora d'água) e declive até 0,4;
 *  - nenhuma planta fixa da ilha (`plantasDaIlha(3)`, menos os dentes-de-leão) nem muda dela (`mudas`) a menos do maior raio
 *    do nível + 1 m (9 m no Passeio, 6 m na Aventura e no Desafio): o círculo cresce sem engolir nada;
 *  - fumarolas a mais de 3 m da borda do círculo grande (o vapor não cobre o pouso) e 8 m ou mais do
 *    meio da praia do berçário.
 * Sem nenhum com a folga toda, devolve o de areia com mais espaço em volta (teste: com as mudas que dá
 * para plantar — no máximo 3 coqueiros —, sempre há um com a folga toda).
 */
export function escolherCirculoDePouso(mudas = [], nivel = 'aventura') {
  // Os dentes-de-leão são florzinhas rentes ao chão: podem ficar dentro do círculo.
  const ocupados = [...plantasDaIlha(3).filter(p => p.tipo !== 'denteLeao'), ...(Array.isArray(mudas) ? mudas : [])];
  const raioLivre = (RAIO_MAXIMO[nivel] ?? RAIO_MAXIMO.aventura) + FOLGA_DO_CIRCULO;
  const candidatos = [];
  for (let g = 0; g < 360; g += 2.5) {
    for (let d = 0.66; d <= 0.901; d += 0.02) {
      candidatos.push(pontoNoLado(LADOS.bercario + 10 + g, d));
    }
  }
  candidatos.sort((a, b) => Math.hypot(a.x - CIRCULO_DE_POUSO.x, a.z - CIRCULO_DE_POUSO.z)
    - Math.hypot(b.x - CIRCULO_DE_POUSO.x, b.z - CIRCULO_DE_POUSO.z));
  let reserva = null;
  let folgaDaReserva = -1;
  for (const p of candidatos) {
    const h = alturaDaIlhaMisteriosa(p.x, p.z);
    if (h < 0.8 || h > 4 || declive(p.x, p.z) > 0.4) continue;
    if (FUMAROLAS.some(f => Math.hypot(f.x - p.x, f.z - p.z) < raioLivre + 3)) continue;
    if (Math.hypot(PRAIA_DO_BERCARIO.x - p.x, PRAIA_DO_BERCARIO.z - p.z) < 8) continue;
    const folga = Math.min(Infinity, ...ocupados.map(o => Math.hypot(o.x - p.x, o.z - p.z)));
    if (folga >= raioLivre) return Object.freeze({ ...p });
    if (folga > folgaDaReserva) { reserva = p; folgaDaReserva = folga; }
  }
  // Nenhum com a folga toda: o de areia que tem mais espaço em volta.
  return Object.freeze({ ...(reserva ?? CIRCULO_DE_POUSO) });
}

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
export function aneisDaLicao(licao, nivel = 'aventura', chao = () => 0, circulo = CIRCULO_DE_POUSO) {
  const n = nivel in RAIO_DO_CIRCULO ? nivel : 'aventura';
  const ladoDoCirculo = Math.atan2(circulo.z - C.z, circulo.x - C.x) / GRAU;
  let pontos;
  if (licao === 1) {
    // sobre o mar, na frente do círculo (no mesmo lado da ilha), 7 m acima do chão de lá
    const p = pontoNoLado(ladoDoCirculo, 1.12);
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
      const p = pontoNoLado(ladoDoCirculo + passo * (i + 0.5), 1.1);
      return { ...p, y: i % 2 ? 16 : 11 };
    });
  }
  return pontos.map((p, i) => {
    const ant = i > 0 ? pontos[i - 1] : circulo;
    return Object.freeze({ x: p.x, y: arred1(p.y), z: p.z, giro: Math.atan2(p.x - ant.x, p.z - ant.z) });
  });
}

/**
 * A palmeira em que o filhote da lua cochila na lição 3: uma das 8 palmeiras fixas da praia
 * (`plantasDaIlha(3)`, índice `indice`), a 9 m (Passeio) a 12 m (Desafio) do caminho dos anéis.
 * Não é peça nova: o jogo já desenha esta palmeira (espalhamento, `giro = indice × 1,7`).
 * (A primeira escolha, no lado da sombra, ficava 5,5 m debaixo d'água.)
 */
export const PALMEIRA_DO_COCHILO = (() => {
  const lista = plantasDaIlha(3);
  const indice = lista.findIndex(p => p.tipo === 'palmeira' && Math.hypot(p.x + 260.5, p.z - 549.9) < 0.5);
  const p = lista[indice];
  return Object.freeze({ x: p.x, z: p.z, indice, giro: indice * 1.7 });
})();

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
