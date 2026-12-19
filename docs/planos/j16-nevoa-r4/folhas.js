// folhas.js — as duas folhas do mapa (PURO: não importa nada, não toca no DOM nem no three).
//
// Referência R4 do “Além da névoa”. O jogo copia este arquivo para Games/ilhas-dos-dragoes/folhas.js
// (Etapa N0B) sem mudar nada; um teste compara os dois textos.
//
// A folha 1 é o arquipélago de sempre (A–H), com o centro em (0, 0). A folha 2 (I–P) tem o mesmo tamanho
// e o centro em (1600, 0). As coordenadas do mundo são UMA SÓ: x < 800 é folha 1, x >= 800 é folha 2.
// Por isso ninguém precisa perguntar “em que folha estou?” a uma variável: o x responde. Tudo o que é da
// folha 1 (lugares, rios, estrelas, obstáculos, bichos) fica a mais de 1 km de quem está na folha 2, e
// nenhuma regra de distância de hoje dispara por engano.

export const TAMANHO_DA_FOLHA = 1600;
export const TAMANHO_DO_QUADRADO = 200;
export const DIVISA = 800; // x que separa as duas folhas (ninguém voa ali: cada lado para a 780 m do centro)

export const FOLHAS = Object.freeze({
  1: Object.freeze({ id: 1, nome: 'Mapa do Arquipélago', colunas: 'ABCDEFGH', x: 0, z: 0 }),
  2: Object.freeze({ id: 2, nome: 'Além da Névoa', colunas: 'IJKLMNOP', x: 1600, z: 0 }),
});

export const folhaDe = x => (x >= DIVISA ? 2 : 1);

/** Canto noroeste da folha: de onde a grade, a névoa e o desenho do mapa começam. */
export function origemDaFolha(folha) {
  const f = FOLHAS[folha] ?? FOLHAS[1];
  return { x: f.x - TAMANHO_DA_FOLHA / 2, z: f.z - TAMANHO_DA_FOLHA / 2 };
}

const prender = (v, min, max) => Math.min(max, Math.max(min, v));

/** "K5" para um ponto do mundo. Na folha 1 devolve o mesmo que o quadradoDe de hoje. */
export function quadradoDasFolhas(x, z, folha = folhaDe(x)) {
  const o = origemDaFolha(folha);
  const c = prender(Math.floor((x - o.x) / TAMANHO_DO_QUADRADO), 0, 7);
  const l = prender(Math.floor((z - o.z) / TAMANHO_DO_QUADRADO), 0, 7);
  return `${(FOLHAS[folha] ?? FOLHAS[1]).colunas[c]}${l + 1}`;
}

/** Centro do quadrado "K5" no mundo, ou null se o nome não existe em nenhuma folha. */
export function centroDoQuadradoDasFolhas(nome) {
  const m = /^([A-P])([1-8])$/.exec(String(nome ?? '').toUpperCase());
  if (!m) return null;
  const folha = FOLHAS[1].colunas.includes(m[1]) ? 1 : 2;
  const o = origemDaFolha(folha);
  return {
    x: o.x + (FOLHAS[folha].colunas.indexOf(m[1]) + 0.5) * TAMANHO_DO_QUADRADO,
    z: o.z + (Number(m[2]) - 0.5) * TAMANHO_DO_QUADRADO,
  };
}

/** Distância ao centro da própria folha: é ela que vale para o vento da borda (720 m) e a parada (780 m). */
export function distanciaAoCentroDaFolha(x, z, folha = folhaDe(x)) {
  const f = FOLHAS[folha] ?? FOLHAS[1];
  return Math.hypot(x - f.x, z - f.z);
}

/**
 * Quantos quadrados ela anda de um quadrado a outro, só para os lados e para cima e para baixo (o caminho
 * na malha, e não a linha reta). Null se algum nome não existe ou se estão em folhas diferentes.
 */
export function quadradosEntre(a, b) {
  const ca = centroDoQuadradoDasFolhas(a);
  const cb = centroDoQuadradoDasFolhas(b);
  if (!ca || !cb || folhaDe(ca.x) !== folhaDe(cb.x)) return null;
  return (Math.abs(ca.x - cb.x) + Math.abs(ca.z - cb.z)) / TAMANHO_DO_QUADRADO;
}

/** O mesmo caminho em metros, pela escala do mapa (1 quadrado = 200 m). */
export function metrosEntre(a, b) {
  const q = quadradosEntre(a, b);
  return q === null ? null : q * TAMANHO_DO_QUADRADO;
}
