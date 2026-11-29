/**
 * lugares.js — onde ficam as coisas novas da P18 (Cidade Viva e Parque do Dino).
 *
 * ALVO, não código de produção: nas Etapas A5, C1 e D2 o executor leva estes dados para
 * `rael/passeio-na-cidade/mapa.js` (dentro de BASE_COMUM / DEFINICAO_DA_CIDADE e de
 * LOTES_DA_CIDADE), sem mudar os números. Tudo foi conferido nas capturas desta pasta e no
 * script `conferir-lugares.mjs`.
 *
 * Lembrete das direções (câmera ao norte, olhando para o sul):
 *   +z = sul = ALTO da tela · −z = norte = BAIXO da tela
 *   +x = leste = ESQUERDA da tela · −x = oeste = DIREITA da tela
 * rotacaoY = Math.PI → a frente da construção olha para o norte (para a câmera).
 */

/** As quatro lojas. Substituem construções que já existem (lista `substitui`). */
export const LOJAS = Object.freeze([
  {
    id: 'loja-bolo',
    loja: 'bolo',
    quadra: '1,1',
    x: -14.8, z: -17.9, rotacaoY: Math.PI,
    largura: 6, profundidade: 4.5,
    corParede: 0xffe3ef, toldo: ['#ff6fa8', '#ffffff'], corPorta: 0xd94f8a,
    figura: 'bolo.svg',
    substitui: { tipo: 'predio', x: -14.8, z: -17.9 },
  },
  {
    id: 'loja-pizzaria',
    loja: 'pizzaria',
    quadra: '2,1',
    x: 7.2, z: -17.9, rotacaoY: Math.PI,
    largura: 6, profundidade: 4.5,
    corParede: 0xfff0c9, toldo: ['#e8333a', '#ffffff'], corPorta: 0xc8302f,
    figura: 'pizza.svg',
    substitui: { tipo: 'predio', x: 7.2, z: -17.9 },
  },
  {
    id: 'loja-padaria',
    loja: 'padaria',
    quadra: '3,2',
    x: 28.6, z: 4.1, rotacaoY: Math.PI,
    largura: 5.2, profundidade: 4.5,
    corParede: 0xf7e0b5, toldo: ['#b8691f', '#fff3d6'], corPorta: 0x8a5a3b,
    figura: 'pao.svg',
    substitui: { tipo: 'casa', x: 28.6, z: 4.1 },
  },
  {
    id: 'loja-frutas',
    loja: 'frutas',
    quadra: '0,2',
    x: -35.6, z: 4.1, rotacaoY: Math.PI,
    largura: 5, profundidade: 4.5,
    corParede: 0xe5f5d0, toldo: ['#2fbf5a', '#ffffff'], corPorta: 0x2f8f4a,
    figura: 'maca.svg',
    substitui: { tipo: 'casa', x: -35.8, z: 4.1 },
  },
]);

/** Pontos de ônibus: placa + banco, sem telhado (o bichinho tem de aparecer de cima). */
export const PONTOS = Object.freeze([
  // Calçada sul da rua z = −22, entre a casa x = −9 e a rua x = 0.
  { id: 'ponto-a', x: -5, z: -19.1, rotacaoY: Math.PI },
  // Calçada oeste da rua x = 22 (lado da cidade), no meio do quarteirão.
  { id: 'ponto-b', x: 19.1, z: -13.3, rotacaoY: Math.PI / 2 },
]);

/** Lava-rápido: pórtico por cima da rua x = −22, no meio do quarteirão. */
export const LAVA_RAPIDO = Object.freeze({ id: 'lava-rapido', x: -22, z: -11, rotacaoY: 0 });

/** Poças de lama: no eixo da rua, cobrindo as duas faixas (raio 1,8). */
export const POCAS = Object.freeze([
  { id: 'poca-leste', x: 22, z: -5, raio: 1.8 },
  { id: 'poca-oeste', x: -29, z: 0, raio: 1.8 },
]);

/**
 * Grupos de estrelas: sempre numa rua sem saída (até hoje elas só tinham a interdição). No
 * eixo da rua, a 1,3 m de altura, da entrada para o fundo. O passeio usa as N primeiras
 * (3 no curto, 4 no médio, 5 no longo) do grupo mais perto do carro que tenha N estrelas.
 * Nada de grupo nas pontas do NORTE: indo para o norte o carro desce na tela e a câmera
 * mostra pouco do que vem pela frente (é o mesmo motivo do `recuoNasPontasDoNorte`).
 */
const fileira = (fixo, eixo, inicio, passo, quantidade) => Array.from(
  { length: quantidade },
  (_, i) => (eixo === 'z'
    ? { x: fixo, z: Math.round((inicio + i * passo) * 100) / 100 }
    : { x: Math.round((inicio + i * passo) * 100) / 100, z: fixo }),
);
export const ESTRELAS = Object.freeze([
  // Rua z = −22, ponta leste (esquerda da tela) e ponta oeste (direita da tela): 5 estrelas.
  { id: 'estrelas-leste', pontos: fileira(-22, 'x', 25.4, 2.9, 5) },
  { id: 'estrelas-oeste', pontos: fileira(-22, 'x', -25.4, -2.9, 5) },
  // Ruas x = 22 e x = −22, do cruzamento até o muro do rio (sobem na tela): 3 estrelas.
  { id: 'estrelas-rio-leste', pontos: fileira(22, 'z', 3.2, 2.4, 3) },
  { id: 'estrelas-rio-oeste', pontos: fileira(-22, 'z', 3.2, 2.4, 3) },
]);

/** Árvores e postes que saem porque ficariam a menos de 2,5 m de um alvo novo. */
export const REMOVER = Object.freeze({
  arvores: [
    { x: -24.9, z: -9.8 }, // pórtico do lava-rápido
    { x: -19.1, z: -9.8 }, // pórtico do lava-rápido
    { x: 2.9, z: -16.8 }, // a 4,4 m da pizzaria, mas tampa a placa dela na vista do jogo
    { x: -33.4, z: 5.3 }, // loja de frutas
    { x: -40, z: -19.1 }, // frente do lote de obra obra-1 (tampa o cimento caindo)
    { x: -33, z: -19.1 }, // frente do lote de obra obra-2
    { x: 35.2, z: -19.1 }, // frente do lote de obra obra-3
  ],
  postes: [
    { x: 6.2, z: -19.1 }, // na frente da pizzaria
    { x: -15.8, z: -19.1 }, // na frente da loja de bolo
  ],
});

/**
 * Parque do Dino: as estações das brincadeiras. As árvores do parque que atrapalhavam a
 * vista das estações mudam de lugar (lista `moverArvoresDoParque`).
 */
export const PARQUE_DO_DINO = Object.freeze({
  // Onde o dino espera quando não está brincando (o mesmo `dinoInicial` de hoje).
  casaDoDino: { x: 14.4, z: 21.8 },
  // Regra de pose (vale em todas as estações): parado, o dino fica 3/4 de frente para a câmera
  // (rotacaoY = +0,5 ou −0,5, o lado que deixa o rabo aparecer para fora da estação), nunca
  // de costas. Só vira de vez para onde vai durante um pulo ou uma caminhada.
  estacoes: {
    pulos: {
      // Os blocos 1–5 continuam onde estão (mapa.blocos). O dino começa no chão.
      dino: { x: 14.4, z: 21.8, rotacaoY: 0.5 },
    },
    musica: {
      // Mesmos blocos. O dino começa em cima do bloco 3 (o do meio, mais alto).
      dino: { x: 7.1, z: 22.4, rotacaoY: 0, emCimaDoBloco: 3 },
    },
    lanche: {
      arvore: { x: -7, z: 26.6 },
      // Frutas na face da copa que a câmera vê (y = altura acima da grama do parque).
      frutas: [
        { id: 'fruta-1', x: -7.88, y: 3.27, z: 25.73 },
        { id: 'fruta-2', x: -6.12, y: 3.27, z: 25.73 },
        { id: 'fruta-3', x: -7.0, y: 3.75, z: 25.79 },
        { id: 'fruta-4', x: -7.56, y: 2.63, z: 25.35 },
        { id: 'fruta-5', x: -6.44, y: 2.63, z: 25.35 },
        { id: 'fruta-6', x: -8.51, y: 2.56, z: 25.96 },
      ],
      dino: { x: -4.5, z: 24.0, rotacaoY: -0.5 },
      cesta: { x: -9.7, z: 24.2 },
      chao: { x: -7, z: 25.4, largura: 7.6, profundidade: 5.6, cor: 0xd8bd84 },
    },
    esconde: {
      esconderijos: [
        { id: 'esconderijo-arbusto', tipo: 'arbusto', x: -12.8, z: 28 },
        { id: 'esconderijo-escorregador', tipo: 'escorregador', x: -16.8, z: 28.6 },
        { id: 'esconderijo-casinha', tipo: 'casinha', x: -20.8, z: 28 },
        { id: 'esconderijo-arvore', tipo: 'arvore', x: -24.6, z: 28.6 },
      ],
      dino: { x: -18.6, z: 24.8, rotacaoY: 0.5 },
      chao: { x: -18.7, z: 27.4, largura: 16, profundidade: 6.4, cor: 0xf2e2a8 },
    },
    ninho: {
      ninhos: [
        { id: 'ninho-vermelho', cor: 'vermelho', x: 6, z: 31.4 },
        { id: 'ninho-azul', cor: 'azul', x: 9.6, z: 32 },
        { id: 'ninho-amarelo', cor: 'amarelo', x: 13.2, z: 31.4 },
      ],
      monteDeOvos: { x: 16.8, z: 29.2 },
      dino: { x: 15.4, z: 29.6, rotacaoY: 0.5 },
      chao: { x: 11.2, z: 31, largura: 13.5, profundidade: 5.4, cor: 0xe8d28a },
    },
  },
  moverArvoresDoParque: [
    { de: { x: -16, z: 27 }, para: { x: -27.5, z: 32.5 } },
    { de: { x: -14, z: 20.5 }, para: { x: -28.5, z: 22.5 } },
    { de: { x: 6, z: 31 }, para: { x: 4, z: 35.5 } },
    { de: { x: 15, z: 30 }, para: { x: 19.5, z: 33.5 } },
    { de: { x: -3, z: 33 }, para: { x: -6, z: 35.5 } },
  ],
});

/**
 * Fase B — Veículos de trabalho. Aqui NÃO há lugar fixo de missão: o sorteador
 * (`sorteio.js`, Etapa A5) escolhe entre CANDIDATOS a cada missão. Estas listas são os
 * candidatos que não dá para calcular do mapa; o resto (casas, pontos de rua) sai do mapa.
 */
// Lotes onde a obra pode aparecer: prédios que ficam FORA da junção estática (o jogo esconde
// o prédio do lote sorteado e põe a obra no lugar; no fim da missão o prédio volta).
export const LOTES_DE_OBRA = Object.freeze([
  { id: 'obra-1', x: -39.9, z: -17.9, rotacaoY: Math.PI, largura: 7, profundidade: 5 },
  { id: 'obra-2', x: -32, z: -17.9, rotacaoY: Math.PI, largura: 7, profundidade: 5 },
  { id: 'obra-3', x: 33.9, z: -17.9, rotacaoY: Math.PI, largura: 6, profundidade: 5 },
  { id: 'obra-4', x: -15.5, z: 4.1, rotacaoY: Math.PI, largura: 4.6, profundidade: 5 },
]);
// Esconderijos do bandido: as pontas sem saída (interdições), menos as do norte (indo para o
// norte a câmera mostra pouco do que vem pela frente). Ids dos nós de `mapa.interdicoes`.
export const ESCONDERIJOS_DO_BANDIDO = Object.freeze([
  'x38z-22', 'x-38z-22', 'x38z0', 'x-38z0', 'x-22z10', 'x22z10',
]);
