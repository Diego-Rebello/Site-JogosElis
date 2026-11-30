/**
 * lugares.js — onde fica o hospital da P19 (Ambulância) e o que sai da cidade para ele caber.
 *
 * ALVO, não código de produção: nas Etapas A2 (hospital e remoções) e A3 (casas e recuo) o
 * executor leva estes dados para `rael/passeio-na-cidade/mapa.js`, sem mudar os números.
 * Conferidos nas capturas desta pasta.
 *
 * Lembrete das direções (câmera ao norte, olhando para o sul):
 *   +z = sul = ALTO da tela · −z = norte = BAIXO da tela
 *   +x = leste = ESQUERDA da tela · −x = oeste = DIREITA da tela
 * rotacaoY = Math.PI → a frente da construção olha para o norte (para a câmera).
 */

/**
 * Hospital: quadra 2,1, lado sul da rua z = −22, no lugar da casa (13,5; −17,9).
 * A frente fica em z = −17,9 (como as lojas) e o prédio cresce para o sul até z = −10,9.
 * A entrada do pronto-socorro fica no meio da fachada (x = 14,6), com a marquise sobre a calçada.
 * Parada da ambulância: a mesma regra do paciente (plano, 1.4): a traseira para 1,5 m depois de
 * x = 14,6, na rua z = −22 (aresta x22z-22 ↔ x0z-22). A entrada fica a 7,4 m do cruzamento
 * x22z-22, acima dos 4,6 m que a regra pede.
 */
export const HOSPITAL = Object.freeze({
  id: 'hospital',
  quadra: '2,1',
  x: 14.6,
  z: -17.9,
  rotacaoY: Math.PI,
  largura: 7.2,
  profundidade: 7,
  andares: 2, // térreo + 2 andares = 6,6 m, a mesma altura dos prédios de 2 andares da cidade
  entrada: Object.freeze({ x: 14.6, z: -17.9 }), // porta do pronto-socorro (meio da fachada)
  parada: Object.freeze({ x: 14.6, z: -22 }), // eixo da rua; a traseira para 1,5 m depois deste x
  substitui: Object.freeze({ tipo: 'casa', x: 13.5, z: -17.9 }),
});

/**
 * O que sai da cidade na P19: o que fica na frente do hospital e o que tamparia o paciente em
 * duas das casas candidatas (regra do plano, 1.2: nada com mais de 1 m de altura a menos de
 * 2,2 m de onde o paciente espera). Conferido com o script de candidatos do plano.
 */
export const REMOVER_PARA_O_HOSPITAL = Object.freeze({
  arvores: Object.freeze([
    Object.freeze({ x: 13.2, z: -19.1 }), // na calçada, bem na frente da entrada do hospital
    Object.freeze({ x: 16.4, z: -16.7 }), // pequena, dentro do lote novo do hospital
    Object.freeze({ x: -8.8, z: -19.1 }), // na frente da casa (−9; −17,9): tampava o paciente
  ]),
  postes: Object.freeze([
    Object.freeze({ x: 28.2, z: -19.1 }), // na frente da casa (28,1; −17,9): tampava o paciente
  ]),
});

/**
 * Casas onde o paciente pode estar (todas as que têm a frente para a câmera, parada numa aresta
 * e o lugar do paciente a ≥ 4,6 m dos dois nós; ver o plano, 1.2). `paciente` = onde ele espera.
 * Ficam de fora: (33,8; 4,1), a 3,5 m do nó do beco x38z0, e (−41; 4,1), que não tem parada.
 */
export const CASAS_DO_SOCORRO = Object.freeze([
  Object.freeze({ id: 'casa-x-9z-17.9', numero: null, paciente: Object.freeze({ x: -8.32, z: -19.45 }) }),
  Object.freeze({ id: 'casa-x28.1z-17.9', numero: null, paciente: Object.freeze({ x: 28.78, z: -19.45 }) }),
  Object.freeze({ id: 'casa-x-10.5z4.1', numero: 5, paciente: Object.freeze({ x: -9.85, z: 2.55 }) }),
  Object.freeze({ id: 'casa-x-6z4.1', numero: 4, paciente: Object.freeze({ x: -5.35, z: 2.55 }) }),
  Object.freeze({ id: 'casa-x6.1z4.1', numero: 3, paciente: Object.freeze({ x: 6.78, z: 2.55 }) }),
  Object.freeze({ id: 'casa-x10.8z4.1', numero: 2, paciente: Object.freeze({ x: 11.48, z: 2.55 }) }),
  Object.freeze({ id: 'casa-x15.5z4.1', numero: 1, paciente: Object.freeze({ x: 16.18, z: 2.55 }) }),
]);

/**
 * Onde o paciente espera: NA CALÇADA, junto ao meio-fio, em frente à porta da casa (não na
 * porta). Na porta, a árvore da calçada e a própria ambulância o escondiam da câmera (captura
 * conferida em 2026-11-30). O meio-fio do lado sul de uma rua leste-oeste fica em
 * z = rua + 2,2 (meia rua); o paciente fica 0,35 m para dentro da calçada.
 * Casas usadas nas capturas (as candidatas do sorteio estão no plano, 1.2).
 */
export const CASAS_DAS_CAPTURAS = Object.freeze({
  // A mesma casa da captura `incendio` da P18: fica fácil comparar.
  chamado: Object.freeze({
    x: -9, z: -17.9, largura: 3.8,
    porta: Object.freeze({ x: -8.32, z: -18.15 }),
    paciente: Object.freeze({ x: -8.32, z: -19.45 }),
  }),
});

/** Quanto a maca anda para trás da ambulância antes de virar para o paciente (m). */
export const RECUO_DA_MACA = 1.5;
