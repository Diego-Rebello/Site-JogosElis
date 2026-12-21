// lugares.js — onde está cada coisa das missões, a cada vez que ele joga (Etapa 5B, D10. PURO: sem three e sem DOM).
//
// Na primeira vez, tudo está nos lugares da seção 5 do plano. Ao repetir uma missão, as coisas mudam de lugar dentro da
// mesma região: a rodada sai de `vezes`, que já fica salvo, então ele fecha o jogo e reencontra tudo onde estava.
// Os lugares novos ficam aqui, e não em `PONTOS_LIVRES`, porque mudar aquela lista mudaria as plantas e as pedras do vale.
import { criarSorteio } from '../../Games/ilhas-dos-dragoes/mundo.js';
import { MISSAO_POR_ID } from './dados.js';
import * as V from './vale.js';

const pontos = lista => lista.map(([x, z]) => ({ x, z }));

/** Uma pedra do vale que também esconde filhote: ele fica atrás dela, do lado contrário ao da mamãe. */
function esconderijo([x, z, raio]) {
  const mae = V.PONTO_POR_ID['m5-mae'];
  const d = Math.hypot(mae.x - x, mae.z - z);
  const [ux, uz] = [(mae.x - x) / d, (mae.z - z) / d];
  const longe = raio + 0.65;
  return { x, z, filhoteX: x - ux * longe, filhoteZ: z - uz * longe, filhoteRumo: (Math.atan2(uz, ux) * 180) / Math.PI };
}

/** Árvores e pedras que já existem no vale (saída de `V.espalhar()`; um teste confere). */
export const ARVORES_COM_FRUTA = Object.freeze([[-44.2, 17.27, 1.19], [-69.43, -10.45, 1.09], [-79.75, -4.05, 1.01], [-43.01, -22.26, 1.23]]);
export const PEDRAS_QUE_ESCONDEM = Object.freeze([[-70.02, 62.44, 1.5], [-56.52, 53.8, 1.38], [-31.94, 59.8, 1.65], [-27.49, 88.91, 1.39], [-59.97, 92.17, 1.68]]);

const NOVOS = {
  m1: pontos([[-14, 0], [-6, 20], [6, 20], [14, 0]]),
  m2: ARVORES_COM_FRUTA.map(([x, z, escala]) => ({ x, z, escala })),
  m3: pontos([[-60, 2], [-50, -4], [-60, -10], [-70, -4], [-66, 10]]),
  m4: pontos([[-52, 60], [-62, 54], [-30, 54]]),
  m5: PEDRAS_QUE_ESCONDEM.map(esconderijo),
  m7: pontos([[38, 0], [34, -8], [40, 24], [60, 22]]),
  m8: V.PEDRAS_ALTAS_EXTRAS,
  m9: pontos([[36, 68], [56, 60], [34, 82], [28, 64], [42, 50], [70, 68]]),
  m11: pontos([[-22, -42], [22, -42], [-36, -82], [36, -82]]),
};
const PRIMEIROS = {
  m5: V.PEDRAS_ESCONDERIJO,
  m8: V.PEDRAS_ESCORREGADOR,
};

/** Todos os lugares de cada missão, os da primeira vez na frente. */
export const LUGARES = Object.freeze(Object.fromEntries(Object.entries(NOVOS).map(([id, novos]) => [
  id,
  Object.freeze([...(PRIMEIROS[id] ?? MISSAO_POR_ID[id].itens.map(item => V.PONTO_POR_ID[item])), ...novos]),
])));

/** Missão 10: três caminhos de argolas. O segundo é o primeiro visto no espelho; o terceiro passa por cima do lago. */
export const CAMINHOS_DE_ARGOLAS = Object.freeze([
  V.ARGOLAS,
  Object.freeze(V.ARGOLAS.map(([x, y, z]) => Object.freeze([-x, y, z]))),
  Object.freeze([[20, 17, -26], [42, 18, -16], [66, 17, -8], [56, 18, 20], [28, 17, 22]].map(a => Object.freeze(a))),
]);

const RODADAS = 24; // depois disto os sorteios se repetem
const sorteadas = new Map();

/** Quais lugares valem na rodada: sempre os da primeira vez na 0; depois, sorteados, de preferência fora dos da rodada anterior. */
function indicesDaRodada(id, rodada) {
  const quantos = MISSAO_POR_ID[id].itens.length;
  if (rodada === 0) return Array.from({ length: quantos }, (_, i) => i);
  const chave = `${id}/${rodada}`;
  if (!sorteadas.has(chave)) {
    const antes = new Set(indicesDaRodada(id, rodada - 1));
    const sorteio = criarSorteio(7919 * rodada + Number(id.slice(1)) * 131);
    const ordem = LUGARES[id]
      .map((_, i) => ({ i, nota: sorteio() + (antes.has(i) ? 1 : 0) }))
      .sort((a, b) => a.nota - b.nota);
    sorteadas.set(chave, ordem.slice(0, quantos).map(o => o.i));
  }
  return sorteadas.get(chave);
}

const naConta = rodada => (rodada <= RODADAS ? rodada : ((rodada - 1) % RODADAS) + 1);

export function lugarDoItem(missaoId, indice, rodada = 0) {
  const n = naConta(Math.max(0, Math.floor(Number(rodada) || 0)));
  if (missaoId === 'm10') {
    const [x, y, z] = CAMINHOS_DE_ARGOLAS[n % CAMINHOS_DE_ARGOLAS.length][indice] ?? [];
    return x === undefined ? null : { x, y, z };
  }
  const lugares = LUGARES[missaoId];
  return lugares ? (lugares[indicesDaRodada(missaoId, n)[indice]] ?? null) : null;
}

/** Falta fazer: nunca foi feita, ou está sendo repetida (D10). */
export function missaoAberta(estado, id) {
  return !estado?.concluidas?.[id]?.feita || Boolean(estado.parciais?.[id]);
}

/** Terminada, a missão continua desenhada na rodada em que acabou; repetindo, já está na seguinte. */
export function rodadaDaMissao(estado, id) {
  const vezes = estado?.concluidas?.[id]?.vezes ?? 0;
  return Math.max(0, missaoAberta(estado, id) ? vezes : vezes - 1);
}

export const lugarAgora = (estado, missaoId, indice) => lugarDoItem(missaoId, indice, rodadaDaMissao(estado, missaoId));
