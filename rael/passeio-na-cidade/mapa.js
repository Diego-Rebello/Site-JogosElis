/**
 * mapa.js — definições, cálculo puro de quadras/lotes, limites, grafo de ruas
 * e dados congelados da cidade do Passeio na Cidade.
 *
 * Não importa three nem toca no DOM.
 */


/**
 * Calçadinha de cada lado das pontes fixas da cidade grande, entre o asfalto e a mureta: com a
 * largura da rua só, o carro na faixa da direita passava raspando no corrimão.
 */
export const FOLGA_DAS_PONTES_FIXAS = 0.6;
export const DIRECOES_DA_TELA = Object.freeze({
  cima: Object.freeze({ direcao: 'sul', dx: 0, dz: 1 }),
  baixo: Object.freeze({ direcao: 'norte', dx: 0, dz: -1 }),
  esquerda: Object.freeze({ direcao: 'leste', dx: 1, dz: 0 }),
  direita: Object.freeze({ direcao: 'oeste', dx: -1, dz: 0 }),
});

export const NO_LARGADA = 'largada';
export const NO_PARQUE = 'parque';
export const NO_GARAGEM = 'garagem';

export const CORES_PADRAO = Object.freeze({
  folhas: [0x4caf50, 0x5fbf4a, 0x3f9e4f, 0x6cc644],
  paredes: [0xfff3d6, 0xffd9c2, 0xd6ecff, 0xe5f5d0, 0xffe9a8, 0xf6d6f0],
  telhados: [0xe2553f, 0xd9643a, 0x8e5bd8, 0x2f80ed, 0xe2553f],
  predios: [0xf4b183, 0x9fd0e8, 0xf7d774, 0xc9b6e4, 0xa8d8a0],
});

/**
 * Conteúdo explícito e congelado das 12 quadras da cidade da referência (semente 7),
 * já com os obstáculos de calçada da seção 0.3 removidos:
 * - (-8.8, 2.9) perto do balão amarelo e da casa 5
 * - (-10.3, -2.9) perto da chave
 * - (-40, -19.1), (-33, -19.1) e (35.2, -19.1) na frente dos lotes de obra (Etapa A5)
 */
export const LOTES_DA_CIDADE = Object.freeze({
  '0,0': {
    construcoes: [
      { tipo: 'casa', x: -41.5, z: -26.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xf6d6f0, corTelhado: 0x2f80ed, chamine: false },
      { tipo: 'casa', x: -36.8, z: -26.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xfff3d6, corTelhado: 0xe2553f, chamine: false },
      { tipo: 'casa', x: -31.6, z: -26.1, rotacaoY: 0, largura: 4.8, profundidade: 4.2, corParede: 0xd6ecff, corTelhado: 0x8e5bd8, chamine: false },
    ],
    arvores: [
      { x: -39.1, y: 0.2, z: -27.3, pequena: true, corFolha: 0x6cc644 },
      { x: -41.5, y: 0.18, z: -24.9, pequena: false, corFolha: 0x5fbf4a },
      { x: -34.5, y: 0.18, z: -24.9, pequena: false, corFolha: 0x5fbf4a },
      { x: -24.9, y: 0.18, z: -41, pequena: false, corFolha: 0x5fbf4a },
      { x: -24.9, y: 0.18, z: -27, pequena: true, corFolha: 0x5fbf4a },
    ],
    postes: [
      { x: -27.5, y: 0.18, z: -24.9 },
      { x: -24.9, y: 0.18, z: -34 },
    ],
  },
  '0,1': {
    construcoes: [
      { tipo: 'casa', x: -41.5, z: -4.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xfff3d6, corTelhado: 0xe2553f, chamine: false },
      { tipo: 'casa', x: -36.8, z: -4.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xe5f5d0, corTelhado: 0xe2553f, chamine: true },
      { tipo: 'casa', x: -32.1, z: -4.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xe5f5d0, corTelhado: 0x2f80ed, chamine: true },
      { tipo: 'predio', x: -39.9, z: -17.9, rotacaoY: Math.PI, largura: 7, profundidade: 5, andares: 2, cor: 0xf4b183 },
      { tipo: 'predio', x: -32, z: -17.9, rotacaoY: Math.PI, largura: 7, profundidade: 5, andares: 2, cor: 0xf7d774 },
    ],
    arvores: [
      { x: -34.4, y: 0.2, z: -5.3, pequena: true, corFolha: 0x5fbf4a },
      { x: -29.7, y: 0.2, z: -5.3, pequena: true, corFolha: 0x6cc644 },
      { x: -34.5, y: 0.18, z: -2.9, pequena: true, corFolha: 0x4caf50 },
      { x: -27.5, y: 0.18, z: -2.9, pequena: false, corFolha: 0x4caf50 },
      { x: -26, y: 0.18, z: -19.1, pequena: false, corFolha: 0x5fbf4a },
      { x: -24.9, y: 0.18, z: -16.8, pequena: false, corFolha: 0x5fbf4a },
      { x: -24.9, y: 0.18, z: -9.8, pequena: true, corFolha: 0x5fbf4a },
    ],
    postes: [{ x: -41.5, y: 0.18, z: -2.9 }],
  },
  '0,2': {
    construcoes: [
      { tipo: 'casa', x: -41, z: 4.1, rotacaoY: Math.PI, largura: 4.8, profundidade: 4.2, corParede: 0xffd9c2, corTelhado: 0xe2553f, chamine: true },
      { tipo: 'casa', x: -35.8, z: 4.1, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xe5f5d0, corTelhado: 0x2f80ed, chamine: true },
    ],
    arvores: [
      { x: -33.4, y: 0.2, z: 5.3, pequena: true, corFolha: 0x5fbf4a },
      { x: -24.9, y: 0.18, z: 5.2, pequena: false, corFolha: 0x3f9e4f },
    ],
    postes: [],
  },
  '1,0': {
    construcoes: [
      { tipo: 'casa', x: -15.9, z: -26.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xfff3d6, corTelhado: 0xd9643a, chamine: true },
      { tipo: 'casa', x: -10.7, z: -26.1, rotacaoY: 0, largura: 4.8, profundidade: 4.2, corParede: 0xffe9a8, corTelhado: 0xd9643a, chamine: false },
    ],
    arvores: [
      { x: -7.8, y: 0.2, z: -27.3, pequena: true, corFolha: 0x4caf50 },
      { x: -17.3, y: 0.18, z: -24.9, pequena: false, corFolha: 0x6cc644 },
      { x: -19.1, y: 0.18, z: -41, pequena: false, corFolha: 0x6cc644 },
      { x: -19.1, y: 0.18, z: -34, pequena: true, corFolha: 0x5fbf4a },
      { x: -19.1, y: 0.18, z: -27, pequena: false, corFolha: 0x6cc644 },
      { x: -2.9, y: 0.18, z: -41, pequena: true, corFolha: 0x6cc644 },
      { x: -2.9, y: 0.18, z: -34, pequena: false, corFolha: 0x4caf50 },
      { x: -2.9, y: 0.18, z: -27, pequena: false, corFolha: 0x3f9e4f },
    ],
    postes: [{ x: -10.3, y: 0.18, z: -24.9 }],
  },
  '1,1': {
    construcoes: [
      { tipo: 'casa', x: -15.4, z: -4.1, rotacaoY: 0, largura: 4.8, profundidade: 4.2, corParede: 0xd6ecff, corTelhado: 0xe2553f, chamine: true },
      { tipo: 'casa', x: -9.7, z: -4.1, rotacaoY: 0, largura: 4.8, profundidade: 4.2, corParede: 0xfff3d6, corTelhado: 0xd9643a, chamine: true },
      { tipo: 'predio', x: -14.8, z: -17.9, rotacaoY: Math.PI, largura: 6, profundidade: 5, andares: 2, cor: 0xf7d774 },
      { tipo: 'casa', x: -9, z: -17.9, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xffe9a8, corTelhado: 0xd9643a, chamine: true },
    ],
    arvores: [
      { x: -12.5, y: 0.2, z: -5.3, pequena: true, corFolha: 0x4caf50 },
      { x: -6.6, y: 0.2, z: -16.7, pequena: true, corFolha: 0x3f9e4f },
      { x: -17.3, y: 0.18, z: -2.9, pequena: false, corFolha: 0x4caf50 },
      { x: -8.8, y: 0.18, z: -19.1, pequena: false, corFolha: 0x3f9e4f },
      { x: -19.1, y: 0.18, z: -16.8, pequena: false, corFolha: 0x5fbf4a },
      { x: -19.1, y: 0.18, z: -9.8, pequena: false, corFolha: 0x4caf50 },
      { x: -2.9, y: 0.18, z: -16.8, pequena: false, corFolha: 0x3f9e4f },
      { x: -2.9, y: 0.18, z: -9.8, pequena: false, corFolha: 0x5fbf4a },
    ],
    postes: [{ x: -15.8, y: 0.18, z: -19.1 }],
  },
  '1,2': {
    construcoes: [
      { tipo: 'predio', x: -15.5, z: 4.1, rotacaoY: Math.PI, largura: 4.6, profundidade: 5, andares: 3, cor: 0x9fd0e8, toldo: ['#2f80ed', '#ffffff'] },
      { tipo: 'casa', x: -10.5, z: 4.1, rotacaoY: Math.PI, largura: 3.6, profundidade: 4.2, corParede: 0xf6d6f0, corTelhado: 0x2f80ed, chamine: true, numero: 5 },
      { tipo: 'casa', x: -6, z: 4.1, rotacaoY: Math.PI, largura: 3.6, profundidade: 4.2, corParede: 0xfff3d6, corTelhado: 0x8e5bd8, chamine: false, numero: 4 },
    ],
    arvores: [
      { x: -8.2, y: 0.2, z: 5.3, pequena: true, corFolha: 0x3f9e4f },
      { x: -3.7, y: 0.2, z: 5.3, pequena: true, corFolha: 0x6cc644 },
      { x: -19.1, y: 0.18, z: 5.2, pequena: true, corFolha: 0x6cc644 },
    ],
    postes: [{ x: -2.9, y: 0.18, z: 5.2 }],
  },
  '2,0': {
    construcoes: [
      { tipo: 'casa', x: 6.1, z: -26.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xfff3d6, corTelhado: 0x8e5bd8, chamine: true },
      { tipo: 'casa', x: 11.3, z: -26.1, rotacaoY: 0, largura: 4.8, profundidade: 4.2, corParede: 0xd6ecff, corTelhado: 0xe2553f, chamine: false },
    ],
    arvores: [
      { x: 14.2, y: 0.2, z: -27.3, pequena: true, corFolha: 0x4caf50 },
      { x: 4.7, y: 0.18, z: -24.9, pequena: false, corFolha: 0x5fbf4a },
      { x: 11.7, y: 0.18, z: -24.9, pequena: false, corFolha: 0x6cc644 },
      { x: 2.9, y: 0.18, z: -41, pequena: true, corFolha: 0x4caf50 },
      { x: 2.9, y: 0.18, z: -34, pequena: false, corFolha: 0x3f9e4f },
      { x: 2.9, y: 0.18, z: -27, pequena: false, corFolha: 0x3f9e4f },
      { x: 19.1, y: 0.18, z: -34, pequena: true, corFolha: 0x4caf50 },
      { x: 19.1, y: 0.18, z: -27, pequena: false, corFolha: 0x5fbf4a },
    ],
    postes: [{ x: 19.1, y: 0.18, z: -41 }],
  },
  '2,1': {
    construcoes: [
      { tipo: 'casa', x: 6.6, z: -4.1, rotacaoY: 0, largura: 4.8, profundidade: 4.2, corParede: 0xffe9a8, corTelhado: 0x8e5bd8, chamine: true },
      { tipo: 'casa', x: 12.3, z: -4.1, rotacaoY: 0, largura: 4.8, profundidade: 4.2, corParede: 0xffe9a8, corTelhado: 0xd9643a, chamine: false },
      { tipo: 'predio', x: 7.2, z: -17.9, rotacaoY: Math.PI, largura: 6, profundidade: 5, andares: 3, cor: 0xf7d774 },
      { tipo: 'casa', x: 13.5, z: -17.9, rotacaoY: Math.PI, largura: 4.8, profundidade: 4.2, corParede: 0xf6d6f0, corTelhado: 0x8e5bd8, chamine: true },
    ],
    arvores: [
      { x: 9.5, y: 0.2, z: -5.3, pequena: true, corFolha: 0x6cc644 },
      { x: 15.2, y: 0.2, z: -5.3, pequena: true, corFolha: 0x6cc644 },
      { x: 16.4, y: 0.2, z: -16.7, pequena: true, corFolha: 0x5fbf4a },
      { x: 11.7, y: 0.18, z: -2.9, pequena: false, corFolha: 0x5fbf4a },
      { x: 13.2, y: 0.18, z: -19.1, pequena: false, corFolha: 0x3f9e4f },
      { x: 2.9, y: 0.18, z: -16.8, pequena: true, corFolha: 0x6cc644 },
      { x: 2.9, y: 0.18, z: -9.8, pequena: false, corFolha: 0x5fbf4a },
      { x: 19.1, y: 0.18, z: -16.8, pequena: true, corFolha: 0x5fbf4a },
      { x: 19.1, y: 0.18, z: -9.8, pequena: true, corFolha: 0x3f9e4f },
    ],
    postes: [{ x: 6.2, y: 0.18, z: -19.1 }],
  },
  '2,2': {
    construcoes: [
      { tipo: 'casa', x: 6.1, z: 4.1, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xfff3d6, corTelhado: 0xe2553f, chamine: false, numero: 3 },
      { tipo: 'casa', x: 10.8, z: 4.1, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xfff3d6, corTelhado: 0x2f80ed, chamine: false, numero: 2 },
      { tipo: 'casa', x: 15.5, z: 4.1, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xd6ecff, corTelhado: 0xd9643a, chamine: true, numero: 1 },
    ],
    arvores: [
      { x: 13.2, y: 0.2, z: 5.3, pequena: true, corFolha: 0x6cc644 },
      { x: 2.9, y: 0.18, z: 5.2, pequena: false, corFolha: 0x5fbf4a },
      { x: 19.1, y: 0.18, z: 5.2, pequena: false, corFolha: 0x3f9e4f },
    ],
    postes: [],
  },
  '3,0': {
    construcoes: [
      { tipo: 'casa', x: 28.1, z: -26.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xe5f5d0, corTelhado: 0x8e5bd8, chamine: false },
      { tipo: 'casa', x: 32.8, z: -26.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xf6d6f0, corTelhado: 0xe2553f, chamine: true },
      { tipo: 'casa', x: 37.5, z: -26.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xffe9a8, corTelhado: 0xe2553f, chamine: false },
    ],
    arvores: [
      { x: 30.5, y: 0.2, z: -27.3, pequena: true, corFolha: 0x4caf50 },
      { x: 35.2, y: 0.2, z: -27.3, pequena: true, corFolha: 0x4caf50 },
      { x: 33.7, y: 0.18, z: -24.9, pequena: false, corFolha: 0x5fbf4a },
      { x: 40.7, y: 0.18, z: -24.9, pequena: false, corFolha: 0x6cc644 },
      { x: 24.9, y: 0.18, z: -34, pequena: true, corFolha: 0x5fbf4a },
    ],
    postes: [
      { x: 26.7, y: 0.18, z: -24.9 },
      { x: 24.9, y: 0.18, z: -41 },
      { x: 24.9, y: 0.18, z: -27 },
    ],
  },
  '3,1': {
    construcoes: [
      { tipo: 'casa', x: 28.1, z: -4.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xffd9c2, corTelhado: 0xe2553f, chamine: true },
      { tipo: 'casa', x: 32.8, z: -4.1, rotacaoY: 0, largura: 3.8, profundidade: 4.2, corParede: 0xd6ecff, corTelhado: 0x8e5bd8, chamine: false },
      { tipo: 'casa', x: 38, z: -4.1, rotacaoY: 0, largura: 4.8, profundidade: 4.2, corParede: 0xe5f5d0, corTelhado: 0xe2553f, chamine: true },
      { tipo: 'casa', x: 28.1, z: -17.9, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xd6ecff, corTelhado: 0xd9643a, chamine: false },
      { tipo: 'predio', x: 33.9, z: -17.9, rotacaoY: Math.PI, largura: 6, profundidade: 5, andares: 2, cor: 0xa8d8a0 },
    ],
    arvores: [
      { x: 30.5, y: 0.2, z: -5.3, pequena: true, corFolha: 0x6cc644 },
      { x: 35.2, y: 0.2, z: -5.3, pequena: true, corFolha: 0x3f9e4f },
      { x: 26.7, y: 0.18, z: -2.9, pequena: true, corFolha: 0x3f9e4f },
      { x: 33.7, y: 0.18, z: -2.9, pequena: false, corFolha: 0x6cc644 },
      { x: 40.7, y: 0.18, z: -2.9, pequena: true, corFolha: 0x5fbf4a },
      { x: 42.2, y: 0.18, z: -19.1, pequena: true, corFolha: 0x6cc644 },
      { x: 24.9, y: 0.18, z: -16.8, pequena: false, corFolha: 0x5fbf4a },
      { x: 24.9, y: 0.18, z: -9.8, pequena: false, corFolha: 0x5fbf4a },
    ],
    postes: [{ x: 28.2, y: 0.18, z: -19.1 }],
  },
  '3,2': {
    construcoes: [
      { tipo: 'casa', x: 28.6, z: 4.1, rotacaoY: Math.PI, largura: 4.8, profundidade: 4.2, corParede: 0xf6d6f0, corTelhado: 0xd9643a, chamine: true },
      { tipo: 'casa', x: 33.8, z: 4.1, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xffe9a8, corTelhado: 0x8e5bd8, chamine: true },
      { tipo: 'predio', x: 39.1, z: 4.1, rotacaoY: Math.PI, largura: 5, profundidade: 5, andares: 1, cor: 0xc9b6e4 },
    ],
    arvores: [
      { x: 36.2, y: 0.2, z: 5.3, pequena: true, corFolha: 0x6cc644 },
      { x: 24.9, y: 0.18, z: 5.2, pequena: true, corFolha: 0x6cc644 },
    ],
    postes: [],
  },
});

const FLORES_PARQUE = Object.freeze([
  { x: 6.35, z: 30.8, cor: 0xffffff },
  { x: 10.92, z: 21.39, cor: 0xff6b9a },
  { x: -13.58, z: 21.52, cor: 0xff6b9a },
  { x: 8.6, z: 24.17, cor: 0xb07cff },
  { x: 15.68, z: 23.1, cor: 0xffcc1f },
  { x: 4.85, z: 21.9, cor: 0xff6b9a },
  { x: 15.96, z: 29.92, cor: 0xff6b9a },
  { x: 17.79, z: 25.54, cor: 0xff6b9a },
  { x: 11.33, z: 24.93, cor: 0xb07cff },
  { x: 3.67, z: 30.8, cor: 0xffcc1f },
  { x: 17.96, z: 31.31, cor: 0xb07cff },
  { x: -3.01, z: 21.82, cor: 0xffcc1f },
  { x: -13.19, z: 34.74, cor: 0xff6b9a },
  { x: 8.33, z: 27.73, cor: 0xb07cff },
  { x: -3.18, z: 21.88, cor: 0xff6b9a },
  { x: 10.36, z: 35.12, cor: 0xb07cff },
  { x: 16.43, z: 28.32, cor: 0xb07cff },
  { x: 3.43, z: 24.93, cor: 0xff6b9a },
  { x: -11.5, z: 31.26, cor: 0xb07cff },
  { x: -6.64, z: 21.14, cor: 0xb07cff },
  { x: 17.86, z: 31.36, cor: 0xffcc1f },
  { x: -3.47, z: 26.21, cor: 0xffcc1f },
  { x: -12.81, z: 27.34, cor: 0xffcc1f },
  { x: -13.26, z: 23.23, cor: 0xffffff },
  { x: -9.73, z: 31.76, cor: 0xffffff },
  { x: -3.66, z: 30.57, cor: 0xff6b9a },
  { x: 10.09, z: 26.61, cor: 0xb07cff },
  { x: -4.67, z: 32.97, cor: 0xb07cff },
  { x: 9.01, z: 31.12, cor: 0xff6b9a },
  { x: -7.81, z: 28.28, cor: 0xffcc1f },
  { x: -15.45, z: 34.42, cor: 0xffcc1f },
  { x: 3.88, z: 24.38, cor: 0xff6b9a },
]);

// Árvores do parque (removida (8, 21) que cobria os blocos 2 e 3, conforme seção 0.3).
const ARVORES_PARQUE = Object.freeze([
  { x: 12, y: 0.2, z: 25, pequena: false, corFolha: 0x3f9e4f },
  { x: -16, y: 0.2, z: 27, pequena: false, corFolha: 0x3f9e4f },
  { x: 15, y: 0.2, z: 30, pequena: false, corFolha: 0x4caf50 },
  { x: 6, y: 0.2, z: 31, pequena: false, corFolha: 0x4caf50 },
  { x: -3, y: 0.2, z: 33, pequena: false, corFolha: 0x5fbf4a },
  { x: -14, y: 0.2, z: 20.5, pequena: false, corFolha: 0x3f9e4f },
  { x: 17, y: 0.2, z: 20.5, pequena: false, corFolha: 0x4caf50 },
]);

export const BASE_COMUM = Object.freeze({
  meiaRua: 2.2,
  calcada: 1.4,
  faixaDireita: 1.1,
  margemChao: 20,
  rio: { norte: 12, sul: 17 },
  carroInicial: { x: -1.1, y: 0.06, z: -7.5, rotacaoY: Math.PI },
  semaforo: { x: -2.9, y: 0.18, z: -2.9, rotacaoY: Math.PI, linhaDePare: { x: -1.1, z: -4.5 } },
  ponte: { x: 0, y: 0.2, z: 11.7, vao: 5.6 },
  alavanca: { x: -3.1, y: 0.18, z: 10.6 },
  portao: { x: 0, y: 0.2, z: 19.2 },
  chave: { x: -9.5, y: 1.3, z: -2.9 },
  baloes: [
    { id: 'balao-vermelho', cor: 'vermelho', x: 8.75, y: 0.18, z: 2.7, fase: 0 },
    { id: 'balao-azul', cor: 'azul', x: 13.85, y: 0.18, z: 2.7, fase: 1.7 },
    { id: 'balao-amarelo', cor: 'amarelo', x: -9.0, y: 0.18, z: 2.7, fase: 3.4 },
    { id: 'balao-verde', cor: 'verde', x: -16.5, y: 0.18, z: 2.7, fase: 5.1 },
  ],
  blocos: [
    { numero: 1, x: 12, z: 22.5, altura: 0.7, cor: 0xe8333a },
    { numero: 2, x: 9.6, z: 21.2, altura: 0.95, cor: 0xff8a1f },
    { numero: 3, x: 7.1, z: 22.4, altura: 1.2, cor: 0xffcc1f },
    { numero: 4, x: 4.8, z: 23.8, altura: 0.95, cor: 0x2fbf5a },
    { numero: 5, x: 7.4, z: 25.6, altura: 0.7, cor: 0x2f6fe8 },
  ],
  // No chão, ao lado do bloco 1 (lado de fora da fila), virado para a câmera: o primeiro
  // toque (“bloco número um”) já é um pulo de verdade, do chão para o bloco.
  dinoInicial: { x: 14.4, y: 0.2, z: 21.8, rotacaoY: 0 },
  garagem: {
    x: 0,
    y: 0.2,
    z: 30.5,
    rotacaoY: Math.PI,
    largura: 6,
    profundidade: 4.6,
    corParede: 0xd6ecff,
    corTelhado: 0xd9643a,
    chamine: true,
    portaX: -0.9,
    portaY: 1.15,
    portaZ: 30.42,
  },
  ondas: [
    { x: -12, y: -0.43, z: 13.2 },
    { x: -3, y: -0.43, z: 15.6 },
    { x: 6, y: -0.43, z: 13.2 },
    { x: 15, y: -0.43, z: 15.6 },
    { x: 24, y: -0.43, z: 13.2 },
    { x: 33, y: -0.43, z: 15.6 },
  ],
});

/** Parque do Dino: estações das brincadeiras e árvores movidas (números exatos de lugares.js). */
export const PARQUE_DO_DINO = Object.freeze({
  casaDoDino: Object.freeze({ x: 14.4, z: 21.8 }),
  estacoes: Object.freeze({
    pulos: Object.freeze({
      dino: Object.freeze({ x: 14.4, z: 21.8, rotacaoY: 0.5 }),
    }),
    musica: Object.freeze({
      dino: Object.freeze({ x: 7.1, z: 22.4, rotacaoY: 0, emCimaDoBloco: 3 }),
    }),
    lanche: Object.freeze({
      arvore: Object.freeze({ x: -7, z: 26.6 }),
      frutas: Object.freeze([
        Object.freeze({ id: 'fruta-1', x: -7.88, y: 3.27, z: 25.73 }),
        Object.freeze({ id: 'fruta-2', x: -6.12, y: 3.27, z: 25.73 }),
        Object.freeze({ id: 'fruta-3', x: -7.0, y: 3.75, z: 25.79 }),
        Object.freeze({ id: 'fruta-4', x: -7.56, y: 2.63, z: 25.35 }),
        Object.freeze({ id: 'fruta-5', x: -6.44, y: 2.63, z: 25.35 }),
        Object.freeze({ id: 'fruta-6', x: -8.51, y: 2.56, z: 25.96 }),
      ]),
      dino: Object.freeze({ x: -4.5, z: 24.0, rotacaoY: -0.5 }),
      cesta: Object.freeze({ x: -9.7, z: 24.2 }),
      chao: Object.freeze({ x: -7, z: 25.4, largura: 7.6, profundidade: 5.6, cor: 0xd8bd84 }),
    }),
    esconde: Object.freeze({
      esconderijos: Object.freeze([
        Object.freeze({ id: 'esconderijo-arbusto', tipo: 'arbusto', x: -12.8, z: 28 }),
        Object.freeze({ id: 'esconderijo-escorregador', tipo: 'escorregador', x: -16.8, z: 28.6 }),
        Object.freeze({ id: 'esconderijo-casinha', tipo: 'casinha', x: -20.8, z: 28 }),
        Object.freeze({ id: 'esconderijo-arvore', tipo: 'arvore', x: -24.6, z: 28.6 }),
      ]),
      dino: Object.freeze({ x: -18.6, z: 24.8, rotacaoY: 0.5 }),
      chao: Object.freeze({ x: -18.7, z: 27.4, largura: 16, profundidade: 6.4, cor: 0xf2e2a8 }),
    }),
    ninho: Object.freeze({
      ninhos: Object.freeze([
        Object.freeze({ id: 'ninho-vermelho', cor: 'vermelho', x: 6, z: 31.4 }),
        Object.freeze({ id: 'ninho-azul', cor: 'azul', x: 9.6, z: 32 }),
        Object.freeze({ id: 'ninho-amarelo', cor: 'amarelo', x: 13.2, z: 31.4 }),
      ]),
      monteDeOvos: Object.freeze({ x: 16.8, z: 29.2 }),
      dino: Object.freeze({ x: 15.4, z: 29.6, rotacaoY: 0.5 }),
      chao: Object.freeze({ x: 11.2, z: 31, largura: 13.5, profundidade: 5.4, cor: 0xe8d28a }),
    }),
  }),
  moverArvoresDoParque: Object.freeze([
    Object.freeze({ de: Object.freeze({ x: -16, z: 27 }), para: Object.freeze({ x: -27.5, z: 32.5 }) }),
    Object.freeze({ de: Object.freeze({ x: -14, z: 20.5 }), para: Object.freeze({ x: -28.5, z: 22.5 }) }),
    Object.freeze({ de: Object.freeze({ x: 6, z: 31 }), para: Object.freeze({ x: 4, z: 35.5 }) }),
    Object.freeze({ de: Object.freeze({ x: 15, z: 30 }), para: Object.freeze({ x: 19.5, z: 33.5 }) }),
    Object.freeze({ de: Object.freeze({ x: -3, z: 33 }), para: Object.freeze({ x: -6, z: 35.5 }) }),
  ]),
});

/** Lotes onde a obra pode aparecer (números de `docs/planos/p18-referencia/lugares.js`). */
export const LOTES_DE_OBRA = Object.freeze([
  { id: 'obra-1', x: -39.9, z: -17.9, rotacaoY: Math.PI, largura: 7, profundidade: 5 },
  { id: 'obra-2', x: -32, z: -17.9, rotacaoY: Math.PI, largura: 7, profundidade: 5 },
  { id: 'obra-3', x: 33.9, z: -17.9, rotacaoY: Math.PI, largura: 6, profundidade: 5 },
  { id: 'obra-4', x: -15.5, z: 4.1, rotacaoY: Math.PI, largura: 4.6, profundidade: 5 },
]);

/** Esconderijos do bandido: pontas sem saída menos as do norte (seção 2.7). */
export const ESCONDERIJOS_DO_BANDIDO = Object.freeze([
  'x38z-22', 'x-38z-22', 'x38z0', 'x-38z0', 'x-22z10', 'x22z10',
]);

/** As quatro lojas da Cidade Viva (números exatos de `docs/planos/p18-referencia/lugares.js`). */
export const LOJAS = Object.freeze([
  Object.freeze({
    id: 'loja-bolo',
    loja: 'bolo',
    quadra: '1,1',
    x: -14.8,
    z: -17.9,
    rotacaoY: Math.PI,
    largura: 6,
    profundidade: 4.5,
    corParede: 0xffe3ef,
    toldo: Object.freeze(['#ff6fa8', '#ffffff']),
    corPorta: 0xd94f8a,
    figura: 'bolo.svg',
    substitui: Object.freeze({ tipo: 'predio', x: -14.8, z: -17.9 }),
  }),
  Object.freeze({
    id: 'loja-pizzaria',
    loja: 'pizzaria',
    quadra: '2,1',
    x: 7.2,
    z: -17.9,
    rotacaoY: Math.PI,
    largura: 6,
    profundidade: 4.5,
    corParede: 0xfff0c9,
    toldo: Object.freeze(['#e8333a', '#ffffff']),
    corPorta: 0xc8302f,
    figura: 'pizza.svg',
    substitui: Object.freeze({ tipo: 'predio', x: 7.2, z: -17.9 }),
  }),
  Object.freeze({
    id: 'loja-padaria',
    loja: 'padaria',
    quadra: '3,2',
    x: 28.6,
    z: 4.1,
    rotacaoY: Math.PI,
    largura: 5.2,
    profundidade: 4.5,
    corParede: 0xf7e0b5,
    toldo: Object.freeze(['#b8691f', '#fff3d6']),
    corPorta: 0x8a5a3b,
    figura: 'pao.svg',
    substitui: Object.freeze({ tipo: 'casa', x: 28.6, z: 4.1 }),
  }),
  Object.freeze({
    id: 'loja-frutas',
    loja: 'frutas',
    quadra: '0,2',
    x: -35.6,
    z: 4.1,
    rotacaoY: Math.PI,
    largura: 5,
    profundidade: 4.5,
    corParede: 0xe5f5d0,
    toldo: Object.freeze(['#2fbf5a', '#ffffff']),
    corPorta: 0x2f8f4a,
    figura: 'maca.svg',
    substitui: Object.freeze({ tipo: 'casa', x: -35.8, z: 4.1 }),
  }),
]);

/** Pontos de ônibus: placa + banco, sem telhado (seção 2.7 / lugares.js). */
export const PONTOS = Object.freeze([
  Object.freeze({ id: 'ponto-a', quadra: '1,1', x: -5, z: -19.1, rotacaoY: Math.PI }),
  Object.freeze({ id: 'ponto-b', quadra: '2,1', x: 19.1, z: -13.3, rotacaoY: Math.PI / 2 }),
]);

/** Lava-rápido: pórtico sobre a rua x = -22, em z = -11. */
export const LAVA_RAPIDO = Object.freeze({ id: 'lava-rapido', x: -22, z: -11, rotacaoY: 0 });

/** Poças de lama no eixo da rua (raio 1,8). */
export const POCAS = Object.freeze([
  Object.freeze({ id: 'poca-leste', x: 22, z: -5, raio: 1.8 }),
  Object.freeze({ id: 'poca-oeste', x: -29, z: 0, raio: 1.8 }),
]);

const fileiraEstrelas = (fixo, eixo, inicio, passo, quantidade) => Object.freeze(Array.from(
  { length: quantidade },
  (_, i) => Object.freeze(
    eixo === 'z'
      ? { x: fixo, z: Math.round((inicio + i * passo) * 100) / 100 }
      : { x: Math.round((inicio + i * passo) * 100) / 100, z: fixo },
  ),
));

/** Grupos de estrelas nas ruas sem saída (lugares.js). */
export const ESTRELAS = Object.freeze([
  Object.freeze({ id: 'estrelas-leste', pontos: fileiraEstrelas(-22, 'x', 25.4, 2.9, 5) }),
  Object.freeze({ id: 'estrelas-oeste', pontos: fileiraEstrelas(-22, 'x', -25.4, -2.9, 5) }),
  Object.freeze({ id: 'estrelas-rio-leste', pontos: fileiraEstrelas(22, 'z', 3.2, 2.4, 3) }),
  Object.freeze({ id: 'estrelas-rio-oeste', pontos: fileiraEstrelas(-22, 'z', 3.2, 2.4, 3) }),
]);

/**
 * Hospital: quadra 2,1, lado sul da rua z = −22, no lugar da casa (13,5; −17,9).
 * A frente fica em z = −17,9 (como as lojas) e o prédio cresce para o sul até z = −10,9.
 * A entrada do pronto-socorro fica no meio da fachada (x = 14,6), com a marquise sobre a calçada.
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
  parada: Object.freeze({ x: 14.6, z: -22 }), // eixo da rua; o bico da ambulância para 1 m antes deste x
  substitui: Object.freeze({ tipo: 'casa', x: 13.5, z: -17.9 }),
});

/**
 * Casas onde o paciente pode estar (todas as que têm a frente para a câmera, parada numa aresta
 * e o lugar do paciente a ≥ 4,6 m dos dois nós; ver o plano, 1.2). `paciente` = onde ele espera.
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
 * A ambulância para com o bico 1 m antes do paciente (e da porta do pronto-socorro), sem passar
 * do anel: ele fica à vista, na frente dela. A carroceria alta esconderia o bichinho se ele
 * ficasse ao lado. A maca sai pela porta lateral, que fica 5 cm à frente do meio da
 * ambulância (coordenadas do modelo), vira e vai pela calçada até ele.
 */
export const BICO_ANTES_DO_PACIENTE = 1.0;
export const PORTA_LATERAL_DA_AMBULANCIA = 0.05;

/** Árvores e postes que saem porque ficariam perto de um alvo novo (lugares.js). */
export const REMOVER = Object.freeze({
  arvores: Object.freeze([
    Object.freeze({ x: -24.9, z: -9.8 }),
    Object.freeze({ x: -19.1, z: -9.8 }),
    Object.freeze({ x: 2.9, z: -16.8 }),
    Object.freeze({ x: -33.4, z: 5.3 }),
    Object.freeze({ x: -40, z: -19.1 }),
    Object.freeze({ x: -33, z: -19.1 }),
    Object.freeze({ x: 35.2, z: -19.1 }),
    Object.freeze({ x: 13.2, z: -19.1 }), // na calçada, bem na frente da entrada do hospital
    Object.freeze({ x: 16.4, z: -16.7 }), // pequena, dentro do lote novo do hospital
    Object.freeze({ x: -8.8, z: -19.1 }), // na frente da casa (−9; −17,9): tampava o paciente
  ]),
  postes: Object.freeze([
    Object.freeze({ x: 6.2, z: -19.1 }),
    Object.freeze({ x: -15.8, z: -19.1 }),
    Object.freeze({ x: 28.2, z: -19.1 }), // na frente da casa (28,1; −17,9): tampava o paciente
  ]),
});

export const DEFINICAO_DA_CIDADE = Object.freeze({
  ...BASE_COMUM,
  nome: 'cidade',
  ruasX: [-22, 0, 22],
  ruasZ: [-22, 0],
  xMin: -44,
  xMax: 44,
  zMin: -44,
  zMax: 44,
  cercas: [
    { x0: -20, x1: -2.8, z: 19.2 },
    { x0: 2.8, x1: 20, z: 19.2 },
  ],
  parque: {
    x0: -44,
    x1: 44,
    z0: 17.6,
    z1: 44,
    ruaComprimento: 12,
    ruaZ: 23,
    focoCamera: { x: 7.5, y: 0.8, z: 23.2 },
    arvores: ARVORES_PARQUE,
    flores: FLORES_PARQUE,
  },
  lotes: LOTES_DA_CIDADE,
  lojas: LOJAS,
  hospital: HOSPITAL,
  pontos: PONTOS,
  lavaRapido: LAVA_RAPIDO,
  pocas: POCAS,
  estrelas: ESTRELAS,
  remover: REMOVER,
});

export const DEFINICAO_GRANDE = Object.freeze({
  ...BASE_COMUM,
  nome: 'grande',
  ruasX: [-66, -44, -22, 0, 22, 44, 66],
  ruasZ: [-88, -66, -44, -22, 0],
  xMin: -88,
  xMax: 88,
  zMin: -110,
  zMax: 44,
  cercas: [
    { x0: -64, x1: -2.8, z: 19.2 },
    { x0: 2.8, x1: 64, z: 19.2 },
  ],
  parque: {
    x0: -88,
    x1: 88,
    z0: 17.6,
    z1: 44,
    ruaComprimento: 12,
    ruaZ: 23,
    focoCamera: { x: 7.5, y: 0.8, z: 23.2 },
    arvores: ARVORES_PARQUE,
    flores: FLORES_PARQUE,
  },
  // As duas quadras centrais da beira do rio mantêm as casas 1–5 e cores da referência;
  // todas as outras 46 quadras recebem o preenchimento padrão determinístico.
  lotes: {
    '3,5': LOTES_DA_CIDADE['1,2'],
    '4,5': LOTES_DA_CIDADE['2,2'],
  },
});

const r2 = valor => Math.round(valor * 100) / 100;

function sorteador(semente) {
  let s = (semente >>> 0) || 1;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Calcula as quadras (calçada e lote útil) a partir dos eixos das ruas.
 * Mesma matemática de `montarQuarteiroes()` da referência, pura e testável.
 */
export function calcularQuadras(definicao) {
  const { ruasX, ruasZ, meiaRua, calcada, xMin, xMax, zMin, rio } = definicao;
  const temRuaX = x => ruasX.includes(x);
  const temRuaZ = z => ruasZ.includes(z);
  const xs = [xMin, ...ruasX, xMax];
  const zs = [zMin, ...ruasZ, rio.norte];
  const quadras = [];

  for (let i = 0; i < xs.length - 1; i += 1) {
    for (let j = 0; j < zs.length - 1; j += 1) {
      const x0 = xs[i] + (temRuaX(xs[i]) ? meiaRua : 0);
      const x1 = xs[i + 1] - (temRuaX(xs[i + 1]) ? meiaRua : 0);
      const z0 = zs[j] + (temRuaZ(zs[j]) ? meiaRua : 0);
      const z1 = zs[j + 1] - (temRuaZ(zs[j + 1]) ? meiaRua : 0) - (zs[j + 1] === rio.norte ? 0.4 : 0);
      const lote = {
        x0: r2(x0 + (temRuaX(xs[i]) ? calcada : 0)),
        x1: r2(x1 - (temRuaX(xs[i + 1]) ? calcada : 0)),
        z0: r2(z0 + (temRuaZ(zs[j]) ? calcada : 0)),
        z1: r2(z1 - (temRuaZ(zs[j + 1]) ? calcada : 0.8)),
      };
      quadras.push({
        id: `quadra-${i}-${j}`,
        chave: `${i},${j}`,
        i,
        j,
        calcada: { x0: r2(x0), x1: r2(x1), z0: r2(z0), z1: r2(z1) },
        lote,
        ruas: {
          oeste: temRuaX(xs[i]),
          leste: temRuaX(xs[i + 1]),
          norte: temRuaZ(zs[j]),
          sul: temRuaZ(zs[j + 1]),
        },
      });
    }
  }
  return quadras;
}

function pertoDeAlvo(x, z, alvos) {
  return alvos.some(alvo => Math.hypot(x - alvo.x, z - alvo.z) < 2.5);
}

/**
 * Preenchimento padrão determinístico para quadras sem entrada explícita.
 * Segue as regras da referência: lado 'sul' (entre câmera e rua) só recebe casa baixa.
 */
export function preencherLotePadrao(quadra, alvos, sementeBase = 7, {
  cores = CORES_PADRAO,
  andaresMax = 3,
  chancePredio = 0.5,
  so = null,
} = {}) {
  const sorte = sorteador((quadra.i + 1) * 7919 + (quadra.j + 1) * 104729 + sementeBase);
  const escolher = lista => lista[Math.floor(sorte() * lista.length)];
  const { lote, ruas, calcada } = quadra;
  const fileiras = [];
  if (ruas.sul) fileiras.push('sul');
  if (ruas.norte) fileiras.push('norte');

  const profundidadeMaxima = fileiras.length === 2
    ? (lote.z1 - lote.z0) / 2 - 0.6
    : (lote.z1 - lote.z0) - 0.8;

  const construcoes = [];
  const arvores = [];
  const postes = [];

  for (const lado of fileiras) {
    let x = lote.x0 + 0.6;
    while (x < lote.x1 - 3) {
      const sorteioTipo = lado === 'sul' ? 'casa' : (sorte() < chancePredio ? 'predio' : 'casa');
      const tipo = so || sorteioTipo;
      const largura = tipo === 'predio' ? 5 + Math.round(sorte() * 2) : 3.8 + Math.round(sorte());
      if (x + largura > lote.x1 - 0.4) break;
      const profundidade = r2(Math.min(tipo === 'predio' ? 5 : 4.2, profundidadeMaxima));
      const zFrente = r2(lado === 'sul' ? lote.z1 - 0.5 : lote.z0 + 0.5);

      if (tipo === 'predio') {
        construcoes.push({
          tipo: 'predio',
          x: r2(x + largura / 2),
          z: zFrente,
          rotacaoY: lado === 'sul' ? 0 : Math.PI,
          largura: r2(largura),
          profundidade,
          andares: 1 + Math.round(sorte() * (andaresMax - 1)),
          cor: escolher(cores.predios),
        });
      } else {
        construcoes.push({
          tipo: 'casa',
          x: r2(x + largura / 2),
          z: zFrente,
          rotacaoY: lado === 'sul' ? 0 : Math.PI,
          largura: r2(largura),
          profundidade,
          corParede: escolher(cores.paredes),
          corTelhado: escolher(cores.telhados),
          chamine: sorte() < 0.5,
        });
      }

      if (tipo === 'casa' && sorte() < 0.6) {
        const ax = r2(x + largura + 0.5);
        const az = r2(zFrente - (lado === 'sul' ? 1.2 : -1.2));
        if (!pertoDeAlvo(ax, az, alvos)) {
          arvores.push({ x: ax, y: 0.2, z: az, pequena: true, corFolha: escolher(cores.folhas) });
        }
      }
      x += largura + 0.9;
    }
  }

  if (!fileiras.length) {
    for (let k = 0; k < 5; k += 1) {
      const ax = r2(lote.x0 + 2 + sorte() * (lote.x1 - lote.x0 - 4));
      const az = r2(lote.z0 + 2 + sorte() * (lote.z1 - lote.z0 - 4));
      if (!pertoDeAlvo(ax, az, alvos)) {
        arvores.push({ x: ax, y: 0.2, z: az, pequena: false, corFolha: escolher(cores.folhas) });
      }
    }
  }

  const plantar = (px, pz) => {
    const perto = (pz > 1.5 && pz < 4.5) || (Math.abs(px) < 5 && Math.abs(pz) < 5);
    if (perto && sorte() < 0.7) return;
    const x = r2(px);
    const z = r2(pz);
    if (pertoDeAlvo(x, z, alvos)) return;
    if (sorte() < 0.18) {
      postes.push({ x, y: 0.18, z });
    } else {
      arvores.push({ x, y: 0.18, z, pequena: sorte() < 0.25, corFolha: escolher(cores.folhas) });
    }
  };

  const passo = 7;
  if (ruas.sul) for (let px = calcada.x0 + 2.5; px < calcada.x1 - 1.5; px += passo) plantar(px, calcada.z1 - 0.7);
  if (ruas.norte) for (let px = calcada.x0 + 4; px < calcada.x1 - 1.5; px += passo) plantar(px, calcada.z0 + 0.7);
  if (ruas.oeste) for (let pz = calcada.z0 + 3; pz < calcada.z1 - 1.5; pz += passo) plantar(calcada.x0 + 0.7, pz);
  if (ruas.leste) for (let pz = calcada.z0 + 3; pz < calcada.z1 - 1.5; pz += passo) plantar(calcada.x1 - 0.7, pz);

  return { construcoes, arvores, postes };
}

function construirGrafo(definicao) {
  const { ruasX, ruasZ, xMin, xMax, zMin, rio, ponte, alavanca, carroInicial, parque, garagem } = definicao;
  const nos = {};
  const arestas = [];

  const adicionarNo = (id, x, z) => {
    nos[id] = { id, x: r2(x), z: r2(z) };
    return nos[id];
  };

  const xPontaOeste = r2(xMin + 6);
  const xPontaLeste = r2(xMax - 6);
  const zPontaNorte = r2(zMin + 6);
  const zPontaSulCidade = Math.round(rio.norte - 2.5);

  for (const x of ruasX) {
    for (const z of ruasZ) {
      adicionarNo(`x${x}z${z}`, x, z);
    }
  }

  for (const z of ruasZ) {
    adicionarNo(`x${xPontaLeste}z${z}`, xPontaLeste, z);
    adicionarNo(`x${xPontaOeste}z${z}`, xPontaOeste, z);
    const daRua = Object.values(nos)
      .filter(no => no.z === z)
      .sort((a, b) => b.x - a.x);
    for (let k = 0; k < daRua.length - 1; k += 1) {
      arestas.push({ de: daRua[k].id, para: daRua[k + 1].id });
    }
  }

  // Ruas ao sul do rio (cidade grande): segmentos retos; os nós são as pontas e os cruzamentos.
  // Uma rua norte-sul que começa na margem e tem a mesma coordenada x de uma ponte fixa liga
  // direto na rua da cidade (a ponte é só o trecho entre os dois nós).
  const xPontesFixas = (definicao.pontesFixas || []).map(p => p.x);
  const ruasSul = definicao.ruasSul || [];
  const verticaisSul = ruasSul.filter(r => r.x !== undefined);
  const horizontaisSul = ruasSul.filter(r => r.z !== undefined);
  for (const r of verticaisSul) {
    if (r.z0 > rio.sul + 1e-6 || !xPontesFixas.includes(r.x)) adicionarNo(`x${r.x}z${r.z0}`, r.x, r.z0);
    adicionarNo(`x${r.x}z${r.z1}`, r.x, r.z1);
  }
  for (const r of horizontaisSul) {
    adicionarNo(`x${r.x0}z${r.z}`, r.x0, r.z);
    adicionarNo(`x${r.x1}z${r.z}`, r.x1, r.z);
    for (const v of verticaisSul) {
      if (v.x > r.x0 && v.x < r.x1 && r.z >= v.z0 - 1e-6 && r.z <= v.z1 + 1e-6) {
        adicionarNo(`x${v.x}z${r.z}`, v.x, r.z);
      }
    }
  }
  for (const r of horizontaisSul) {
    const daRua = Object.values(nos)
      .filter(no => no.z === r.z && no.x >= r.x0 - 1e-6 && no.x <= r.x1 + 1e-6 && no.z > rio.sul)
      .sort((a, b) => b.x - a.x);
    for (let k = 0; k < daRua.length - 1; k += 1) {
      arestas.push({ de: daRua[k].id, para: daRua[k + 1].id });
    }
  }
  for (const r of verticaisSul) {
    if (xPontesFixas.includes(r.x)) continue; // liga junto com a rua da cidade, logo abaixo
    const daRua = Object.values(nos)
      .filter(no => no.x === r.x && no.z >= r.z0 - 1e-6 && no.z <= r.z1 + 1e-6)
      .sort((a, b) => a.z - b.z);
    for (let k = 0; k < daRua.length - 1; k += 1) {
      arestas.push({ de: daRua[k].id, para: daRua[k + 1].id });
    }
  }

  for (const x of ruasX) {
    adicionarNo(`x${x}z${zPontaNorte}`, x, zPontaNorte);
    if (xPontesFixas.includes(x)) {
      // Atravessa o rio pela ponte fixa: os nós ao sul já entraram acima.
    } else if (x === ponte.x) {
      adicionarNo(NO_LARGADA, x, carroInicial.z);
      adicionarNo('ponteNorte', x, alavanca.z);
      adicionarNo('ponteSul', x, rio.sul + 1.2);
      adicionarNo(NO_PARQUE, x, parque.ruaZ);
      adicionarNo(NO_GARAGEM, x, garagem.z - 1.5);
    } else {
      adicionarNo(`x${x}z${zPontaSulCidade}`, x, zPontaSulCidade);
    }

    const daRua = Object.values(nos)
      .filter(no => no.x === x)
      .sort((a, b) => a.z - b.z);
    for (let k = 0; k < daRua.length - 1; k += 1) {
      const a = daRua[k];
      const b = daRua[k + 1];
      const ponteFlag = a.id === 'ponteNorte' && b.id === 'ponteSul';
      const portaoFlag = a.id === 'ponteSul' && b.id === NO_PARQUE;
      const ponteFixaFlag = a.z < rio.norte && b.z > rio.sul && xPontesFixas.includes(x);
      arestas.push({
        de: a.id,
        para: b.id,
        ...(ponteFlag ? { ponte: true } : {}),
        ...(portaoFlag ? { portao: true } : {}),
        ...(ponteFixaFlag ? { ponteFixa: true } : {}),
      });
    }
  }

  return { nos, arestas };
}

/** Trecho do grafo que contém o ponto (nas pontas, o primeiro da lista). */
function arestaQueContem(ponto, { nos, arestas }) {
  const aresta = arestas.find(({ de, para }) => {
    const a = nos[de];
    const b = nos[para];
    const dentro = ponto.x >= Math.min(a.x, b.x) - 1e-6 && ponto.x <= Math.max(a.x, b.x) + 1e-6
      && ponto.z >= Math.min(a.z, b.z) - 1e-6 && ponto.z <= Math.max(a.z, b.z) + 1e-6;
    return dentro && (a.x === b.x ? Math.abs(ponto.x - a.x) < 1e-6 : Math.abs(ponto.z - a.z) < 1e-6);
  });
  return aresta ? [aresta.de, aresta.para] : null;
}

function construirAlvos(definicao, construcoes, grafo) {
  // Casas, balões e chave ficam na calçada de uma rua leste-oeste: a parada é o ponto da
  // rua mais próxima em frente ao alvo, e o trecho sai do grafo (nada de ids escritos à mão).
  const naRuaMaisProxima = item => {
    const z = definicao.ruasZ.reduce((melhor, rz) => (
      Math.abs(rz - item.z) < Math.abs(melhor - item.z) ? rz : melhor
    ));
    const parada = { x: item.x, z };
    return { aresta: arestaQueContem(parada, grafo), parada };
  };

  const casasNumeradas = construcoes
    .filter(c => c.numero)
    .sort((a, b) => a.numero - b.numero)
    .map(c => ({
      id: `casa-${c.numero}`,
      tipo: 'casa',
      numero: c.numero,
      x: c.x,
      z: c.z,
      ...naRuaMaisProxima(c),
    }));

  const baloes = definicao.baloes.map(b => ({
    id: b.id,
    tipo: 'balao',
    cor: b.cor,
    x: b.x,
    z: b.z,
    ...naRuaMaisProxima(b),
  }));

  const blocos = definicao.blocos.map(b => ({
    id: `bloco-${b.numero}`,
    tipo: 'bloco',
    numero: b.numero,
    x: b.x,
    z: b.z,
    aresta: ['ponteSul', NO_PARQUE],
    parada: { x: definicao.ponte.x, z: definicao.parque.ruaZ },
  }));

  return [
    ...casasNumeradas,
    ...baloes,
    {
      id: 'chave',
      tipo: 'chave',
      x: definicao.chave.x,
      z: definicao.chave.z,
      ...naRuaMaisProxima(definicao.chave),
    },
    {
      id: 'alavanca',
      tipo: 'alavanca',
      x: definicao.alavanca.x,
      z: definicao.alavanca.z,
      aresta: arestaQueContem({ x: definicao.ponte.x, z: definicao.alavanca.z }, grafo),
      parada: { x: definicao.ponte.x, z: definicao.alavanca.z },
    },
    {
      id: 'portao',
      tipo: 'portao',
      x: definicao.portao.x,
      z: definicao.portao.z,
      aresta: ['ponteSul', NO_PARQUE],
      parada: { x: definicao.ponte.x, z: definicao.rio.sul + 1.2 },
    },
    ...blocos,
    {
      id: 'garagem',
      tipo: 'garagem',
      x: definicao.garagem.x,
      z: definicao.garagem.z,
      aresta: [NO_PARQUE, NO_GARAGEM],
      parada: { x: definicao.ponte.x, z: definicao.garagem.z - 1.5 },
    },
  ];
}

// Distância do nó da ponta até o cavalete: o carro para no nó com o bico a 1,4 m dele.
const RECUO_INTERDICAO = 3;
// Folga entre o cavalete e o fim do asfalto (beira do mapa ou muro do rio).
const FOLGA_FIM_DA_RUA = 0.25;

/**
 * Ruas sem saída: em toda ponta de rua (nó com uma saída só), menos a garagem, que é o
 * destino, vai um cavalete de interdição com cones e placa. Fica depois do nó, entre o
 * bico do carro parado e o fim do asfalto. `giroY` vira a peça para o carro que chega.
 */
function construirInterdicoes(definicao, nos, arestas) {
  const { xMin, xMax, zMin, rio } = definicao;
  const vizinhos = id => arestas
    .filter(a => a.de === id || a.para === id)
    .map(a => (a.de === id ? a.para : a.de));

  return Object.values(nos)
    .filter(no => no.id !== NO_GARAGEM && vizinhos(no.id).length === 1)
    .map(no => {
      const vizinho = nos[vizinhos(no.id)[0]];
      const dx = Math.sign(no.x - vizinho.x);
      const dz = Math.sign(no.z - vizinho.z);
      let fimDaRua;
      if (no.z > rio.sul) fimDaRua = (dx ? no.x : no.z) + (dx || dz) * (RECUO_INTERDICAO + FOLGA_FIM_DA_RUA + 0.5);
      else if (dx > 0) fimDaRua = xMax;
      else if (dx < 0) fimDaRua = xMin;
      else if (dz < 0) fimDaRua = zMin;
      else fimDaRua = rio.norte;
      const livre = Math.abs(fimDaRua - (dx ? no.x : no.z)) - FOLGA_FIM_DA_RUA;
      const recuo = Math.min(RECUO_INTERDICAO, livre);
      return {
        id: `interdicao-${no.id}`,
        no: no.id,
        x: r2(no.x + dx * recuo),
        z: r2(no.z + dz * recuo),
        // O +z local da peça aponta de volta para o nó, de onde o carro vem.
        giroY: Math.atan2(-dx, -dz),
      };
    });
}

/**
 * Calcula os limites geométricos do mapa para o chão, rio, setores e vista geral da câmera.
 * Pode receber uma definição ou um mapa já construído.
 */
export function limitesDoMapa(mapaOuDefinicao = MAPA) {
  if (mapaOuDefinicao?.limites) return mapaOuDefinicao.limites;

  const { ruasX, ruasZ, xMin, xMax, zMin, zMax, meiaRua, margemChao, garagem } = mapaOuDefinicao;
  const largura = xMax - xMin;
  const profundidade = zMax - zMin;
  const minRuaX = Math.min(...ruasX);
  const maxRuaX = Math.max(...ruasX);
  const minRuaZ = Math.min(...ruasZ);
  const nucleoXMin = minRuaX - meiaRua - 1.1;
  const nucleoXMax = maxRuaX + meiaRua + 1.1;
  const nucleoZMin = minRuaZ;
  const nucleoZMax = garagem.z;

  return Object.freeze({
    xMin,
    xMax,
    zMin,
    zMax,
    largura,
    profundidade,
    centroX: (xMin + xMax) / 2,
    centroZ: (zMin + zMax) / 2,
    margemChao,
    nucleo: Object.freeze({
      xMin: nucleoXMin,
      xMax: nucleoXMax,
      zMin: nucleoZMin,
      zMax: nucleoZMax,
      largura: nucleoXMax - nucleoXMin,
      profundidade: nucleoZMax - nucleoZMin,
      centroX: (nucleoXMin + nucleoXMax) / 2,
      centroZ: (nucleoZMin + nucleoZMax) / 2,
    }),
  });
}

/**
 * Monta um objeto mapa completo e congelado a partir de uma definição.
 * Toda posição usada pela cena vem daqui.
 */
export function criarMapa(definicao = DEFINICAO_DA_CIDADE) {
  const quadrasBase = calcularQuadras(definicao);
  const baseAlvos = [
    ...definicao.baloes,
    ...definicao.blocos,
    definicao.chave,
    definicao.alavanca,
    definicao.portao,
  ];

  const lojasDefinicao = definicao.lojas || [];
  const substituidos = [...lojasDefinicao, ...(definicao.hospital ? [definicao.hospital] : [])];
  const removerDefinicao = definicao.remover || null;
  const pertoDe = (a, b, d = 0.3) => Math.hypot(a.x - b.x, a.z - b.z) < d;

  // Inclui também as casas numeradas dos lotes explícitos para o filtro de proximidade.
  for (const conteudo of Object.values(definicao.lotes || {})) {
    for (const c of conteudo.construcoes || []) {
      if (c.numero) baseAlvos.push({ x: c.x, z: c.z });
    }
  }

  const quadras = quadrasBase.map(q => {
    const bruto = definicao.lotes?.[q.chave]
      || definicao.preencherQuadra?.(q, baseAlvos)
      || preencherLotePadrao(q, baseAlvos, 7);
    const construcoesQuadra = substituidos.length
      ? bruto.construcoes.filter(
        c => !substituidos.some(l => l.substitui?.tipo === c.tipo && pertoDe(c, l.substitui)),
      )
      : bruto.construcoes;
    const arvoresQuadra = removerDefinicao?.arvores?.length
      ? bruto.arvores.filter(a => !removerDefinicao.arvores.some(r => pertoDe(a, r)))
      : bruto.arvores;
    const postesQuadra = removerDefinicao?.postes?.length
      ? bruto.postes.filter(p => !removerDefinicao.postes.some(r => pertoDe(p, r)))
      : bruto.postes;
    return Object.freeze({
      ...q,
      construcoes: Object.freeze(construcoesQuadra.map(c => Object.freeze({ ...c }))),
      arvores: Object.freeze(arvoresQuadra.map(a => Object.freeze({ ...a }))),
      postes: Object.freeze(postesQuadra.map(p => Object.freeze({ ...p }))),
      ...(bruto.pisos ? { pisos: Object.freeze(bruto.pisos.map(p => Object.freeze({ ...p }))) } : {}),
      ...(bruto.semCalcada ? { semCalcada: true } : {}),
    });
  });

  // Áreas fora da grade de quadras (cidade grande: aeroportinho e praia, ao sul do rio).
  const extras = (definicao.extras || []).map(e => Object.freeze({
    ...e,
    construcoes: Object.freeze((e.construcoes || []).map(c => Object.freeze({ ...c }))),
    arvores: Object.freeze((e.arvores || []).map(a => Object.freeze({ ...a }))),
    postes: Object.freeze((e.postes || []).map(p => Object.freeze({ ...p }))),
    pisos: Object.freeze((e.pisos || []).map(p => Object.freeze({ ...p }))),
  }));

  const construcoes = [...quadras.flatMap(q => q.construcoes), ...extras.flatMap(e => e.construcoes)];
  const arvoresCidade = [...quadras.flatMap(q => q.arvores), ...extras.flatMap(e => e.arvores)];
  const postes = [...quadras.flatMap(q => q.postes), ...extras.flatMap(e => e.postes)];
  const { nos, arestas } = construirGrafo(definicao);
  const alvos = construirAlvos(definicao, construcoes, { nos, arestas });
  const interdicoes = construirInterdicoes(definicao, nos, arestas);
  const limites = limitesDoMapa(definicao);

  const paradaDoLoteNoMapa = item => {
    const sen = Math.sin(item.rotacaoY || 0);
    const cos = Math.cos(item.rotacaoY || 0);
    if (Math.abs(sen) > Math.abs(cos)) {
      const dirX = sen >= 0 ? 1 : -1;
      const candidatas = definicao.ruasX.filter(rx => (dirX > 0 ? rx >= item.x - 1e-6 : rx <= item.x + 1e-6));
      const x = candidatas.length
        ? (dirX > 0 ? Math.min(...candidatas) : Math.max(...candidatas))
        : definicao.ruasX.reduce((m, rx) => (Math.abs(rx - item.x) < Math.abs(m - item.x) ? rx : m));
      const parada = { x, z: item.z };
      return { parada, aresta: arestaQueContem(parada, { nos, arestas }) };
    }
    const dirZ = cos >= 0 ? 1 : -1;
    const candidatas = definicao.ruasZ.filter(rz => (dirZ > 0 ? rz >= item.z - 1e-6 : rz <= item.z + 1e-6));
    const z = candidatas.length
      ? (dirZ > 0 ? Math.min(...candidatas) : Math.max(...candidatas))
      : definicao.ruasZ.reduce((m, rz) => (Math.abs(rz - item.z) < Math.abs(m - item.z) ? rz : m));
    const parada = { x: item.x, z };
    return { parada, aresta: arestaQueContem(parada, { nos, arestas }) };
  };

  const lojas = lojasDefinicao.map(l => {
    const loc = paradaDoLoteNoMapa(l);
    return Object.freeze({
      ...l,
      tipo: 'loja',
      parada: Object.freeze(loc.parada),
      aresta: loc.aresta ? Object.freeze([...loc.aresta]) : null,
    });
  });

  const pontos = (definicao.pontos || []).map(p => {
    const loc = paradaDoLoteNoMapa(p);
    return Object.freeze({
      ...p,
      tipo: 'ponto',
      parada: Object.freeze(loc.parada),
      aresta: loc.aresta ? Object.freeze([...loc.aresta]) : null,
    });
  });

  const lavaDef = definicao.lavaRapido || null;
  const lavaAresta = lavaDef ? arestaQueContem({ x: lavaDef.x, z: lavaDef.z }, { nos, arestas }) : null;
  const lavaRapido = lavaDef
    ? Object.freeze({
      ...lavaDef,
      tipo: 'lavaRapido',
      parada: Object.freeze({ x: lavaDef.x, z: lavaDef.z }),
      aresta: lavaAresta ? Object.freeze([...lavaAresta]) : null,
    })
    : null;

  const pocas = (definicao.pocas || []).map(p => {
    const parada = { x: p.x, z: p.z };
    const aresta = arestaQueContem(parada, { nos, arestas });
    return Object.freeze({
      ...p,
      tipo: 'poca',
      parada: Object.freeze(parada),
      aresta: aresta ? Object.freeze([...aresta]) : null,
    });
  });

  const estrelas = (definicao.estrelas || []).map(g => {
    const inicio = g.pontos[0];
    const aresta = inicio ? arestaQueContem(inicio, { nos, arestas }) : null;
    return Object.freeze({
      ...g,
      tipo: 'estrelas',
      pontos: Object.freeze(g.pontos.map(pt => Object.freeze({ ...pt }))),
      parada: inicio ? Object.freeze({ x: inicio.x, z: inicio.z }) : null,
      aresta: aresta ? Object.freeze([...aresta]) : null,
    });
  });

  const parqueDoDino = definicao.parqueDoDino || PARQUE_DO_DINO;
  const arvoresDoParque = (definicao.parque?.arvores || []).map(a => {
    const mover = parqueDoDino.moverArvoresDoParque?.find(m => pertoDe(a, m.de));
    return mover ? { ...a, x: mover.para.x, z: mover.para.z } : a;
  });

  return Object.freeze({
    nome: definicao.nome || 'cidade',
    ruasX: Object.freeze([...definicao.ruasX].sort((a, b) => a - b)),
    ruasZ: Object.freeze([...definicao.ruasZ].sort((a, b) => a - b)),
    meiaRua: definicao.meiaRua,
    calcada: definicao.calcada,
    faixaDireita: definicao.faixaDireita,
    margemChao: definicao.margemChao,
    rio: Object.freeze({ ...definicao.rio }),
    carroInicial: Object.freeze({ ...definicao.carroInicial }),
    dinoInicial: Object.freeze({ ...definicao.dinoInicial }),
    semaforo: Object.freeze({ ...definicao.semaforo }),
    ponte: Object.freeze({ ...definicao.ponte }),
    alavanca: Object.freeze({ ...definicao.alavanca }),
    portao: Object.freeze({ ...definicao.portao }),
    chave: Object.freeze({ ...definicao.chave }),
    baloes: Object.freeze(definicao.baloes.map(b => Object.freeze({ ...b }))),
    blocos: Object.freeze(definicao.blocos.map(b => Object.freeze({ ...b }))),
    garagem: Object.freeze({ ...definicao.garagem }),
    cercas: Object.freeze(definicao.cercas.map(c => Object.freeze({ ...c }))),
    ondas: Object.freeze(definicao.ondas.map(o => Object.freeze({ ...o }))),
    parque: Object.freeze({
      ...definicao.parque,
      focoCamera: Object.freeze({ ...definicao.parque.focoCamera }),
      arvores: Object.freeze(arvoresDoParque.map(a => Object.freeze({ ...a }))),
      flores: Object.freeze(definicao.parque.flores.map(f => Object.freeze({ ...f }))),
    }),
    parqueDoDino,
    quadras: Object.freeze(quadras),
    construcoes: Object.freeze(construcoes),
    arvores: Object.freeze([...arvoresCidade, ...arvoresDoParque]),
    postes: Object.freeze(postes),
    nos: Object.freeze(nos),
    arestas: Object.freeze(arestas.map(a => Object.freeze({ ...a }))),
    alvos: Object.freeze(alvos.map(a => Object.freeze({ ...a }))),
    interdicoes: Object.freeze(interdicoes.map(i => Object.freeze(i))),
    lojas: Object.freeze(lojas),
    hospital: definicao.hospital || null,
    casasDoSocorro: definicao.casasDoSocorro || CASAS_DO_SOCORRO,
    pontos: Object.freeze(pontos),
    lavaRapido,
    pocas: Object.freeze(pocas),
    estrelas: Object.freeze(estrelas),
    lotesDeObra: definicao.lotesDeObra || LOTES_DE_OBRA,
    esconderijosDoBandido: definicao.esconderijosDoBandido || ESCONDERIJOS_DO_BANDIDO,
    pontesFixas: Object.freeze((definicao.pontesFixas || []).map(p => Object.freeze({ ...p }))),
    ruasSul: Object.freeze((definicao.ruasSul || []).map(r => Object.freeze({ ...r }))),
    lagos: Object.freeze((definicao.lagos || []).map(l => Object.freeze({ ...l }))),
    trechosDeTerra: Object.freeze((definicao.trechosDeTerra || []).map(t => Object.freeze({ ...t }))),
    areas: Object.freeze([...(definicao.areas || [])]),
    extras: Object.freeze(extras),
    corChaoSul: definicao.corChaoSul ?? null,
    limites,
  });
}

export const MAPA = criarMapa(DEFINICAO_DA_CIDADE);

/** Devolve o nó pelo identificador, ou null se não existir. */
export function obterNo(id, mapa = MAPA) {
  return mapa.nos[id] || null;
}

/** Devolve a aresta que liga idA e idB (em qualquer sentido), ou null. */
export function obterAresta(idA, idB, mapa = MAPA) {
  return mapa.arestas.find(
    a => (a.de === idA && a.para === idB) || (a.de === idB && a.para === idA),
  ) || null;
}

/**
 * Mapeia as 4 direções da tela ('cima', 'baixo', 'esquerda', 'direita')
 * para os vizinhos alcançáveis a partir de um nó do grafo.
 */
export function saidasDoNo(id, mapa = MAPA) {
  const origem = obterNo(id, mapa);
  const saidas = { cima: null, baixo: null, esquerda: null, direita: null };
  if (!origem) return saidas;

  for (const aresta of mapa.arestas) {
    if (aresta.de !== id && aresta.para !== id) continue;
    const vizinhoId = aresta.de === id ? aresta.para : aresta.de;
    const vizinho = obterNo(vizinhoId, mapa);
    const dx = Math.sign(vizinho.x - origem.x);
    const dz = Math.sign(vizinho.z - origem.z);
    for (const [tecla, vetor] of Object.entries(DIRECOES_DA_TELA)) {
      if (vetor.dx === dx && vetor.dz === dz) {
        saidas[tecla] = { no: vizinhoId, aresta };
      }
    }
  }
  return saidas;
}

/**
 * Nó de passagem: só duas saídas, uma oposta à outra (largada, cabeceiras da ponte,
 * entrada do parque). Não é cruzamento nem ponta de rua, então o carro não para nele
 * sozinho e o "vire no próximo" vale para o cruzamento seguinte. As paradas da regra 5
 * de 2.3 (alvo da missão, sinal, ponte levantada) entram como condição própria, não como nó.
 */
export function ehNoDePassagem(id, mapa = MAPA) {
  const saidas = saidasDoNo(id, mapa);
  const setas = Object.keys(saidas).filter(seta => saidas[seta]);
  return setas.length === 2 && DIRECOES_DA_TELA[setas[0]].dx === -DIRECOES_DA_TELA[setas[1]].dx
    && DIRECOES_DA_TELA[setas[0]].dz === -DIRECOES_DA_TELA[setas[1]].dz;
}

/** Primeiro nó, seguindo reto a partir de `id`, onde dá para virar ou a rua acaba. */
export function proximoNoDeDecisao(id, seta, mapa = MAPA) {
  let atual = id;
  for (let passos = 0; passos < 64 && ehNoDePassagem(atual, mapa); passos += 1) {
    const saida = saidasDoNo(atual, mapa)[seta];
    if (!saida) break;
    atual = saida.no;
  }
  return atual;
}

/**
 * Busca em largura pelo menor número de trechos entre dois nós do grafo.
 * Devolve a lista ordenada de ids [de, ..., para] ou null se bloqueado/inalcançável.
 */
const CAMINHOS_POR_MAPA = new WeakMap();

export function caminhoMaisCurto(
  de,
  para,
  { mapa = MAPA, bloquearPonte = false, bloquearPortao = false } = {},
) {
  // O mapa não muda depois de criado: cada pergunta é respondida uma vez só (a trilha de
  // ajuda e a parada no alvo perguntam a cada quadro). A lista devolvida é congelada.
  let guardados = CAMINHOS_POR_MAPA.get(mapa);
  if (!guardados) {
    guardados = new Map();
    CAMINHOS_POR_MAPA.set(mapa, guardados);
  }
  const chave = `${de}|${para}|${bloquearPonte ? 1 : 0}|${bloquearPortao ? 1 : 0}`;
  if (!guardados.has(chave)) {
    const caminho = buscarCaminho(de, para, mapa, bloquearPonte, bloquearPortao);
    guardados.set(chave, caminho ? Object.freeze(caminho) : null);
  }
  return guardados.get(chave);
}

function buscarCaminho(de, para, mapa, bloquearPonte, bloquearPortao) {
  if (!obterNo(de, mapa) || !obterNo(para, mapa)) return null;
  if (de === para) return [de];

  const fila = [[de]];
  const visitados = new Set([de]);

  while (fila.length) {
    const caminho = fila.shift();
    const atual = caminho[caminho.length - 1];

    for (const aresta of mapa.arestas) {
      if (bloquearPonte && aresta.ponte) continue;
      if (bloquearPortao && aresta.portao) continue;
      if (aresta.de !== atual && aresta.para !== atual) continue;

      const proximo = aresta.de === atual ? aresta.para : aresta.de;
      if (visitados.has(proximo)) continue;

      const novoCaminho = [...caminho, proximo];
      if (proximo === para) return novoCaminho;
      visitados.add(proximo);
      fila.push(novoCaminho);
    }
  }
  return null;
}

/** Retângulo ocupado pelo corpo de uma construção no plano XZ. */
export function retanguloDaConstrucao(construcao) {
  if (construcao.centrado) {
    // Peças especiais da cidade grande: o (x, z) é o meio; de lado (±90°) troca largura e fundo.
    const deLado = Math.abs(Math.sin(construcao.rotacaoY || 0)) > 0.7;
    const meioX = (deLado ? construcao.profundidade : construcao.largura) / 2;
    const meioZ = (deLado ? construcao.largura : construcao.profundidade) / 2;
    return { x0: construcao.x - meioX, x1: construcao.x + meioX, z0: construcao.z - meioZ, z1: construcao.z + meioZ };
  }
  const x0 = construcao.x - construcao.largura / 2;
  const x1 = construcao.x + construcao.largura / 2;
  const viradaParaCamera = Math.abs(construcao.rotacaoY) > 1;
  const z0 = viradaParaCamera ? construcao.z : construcao.z - construcao.profundidade;
  const z1 = viradaParaCamera ? construcao.z + construcao.profundidade : construcao.z;
  return { x0, x1, z0, z1 };
}

/**
 * Pontos candidatos nas ruas da cidade (de `passo` em `passo` metros ao longo das arestas),
 * para buracos (`{ eixo: true }`) e carros sem combustível (`{ faixaVisivel: true }`).
 */
export function pontosDeRua(mapa = MAPA, { eixo = false, faixaVisivel = false, passo = 2 } = {}) {
  const usarFaixa = Boolean(faixaVisivel) && !eixo;
  const pontos = [];
  const zRioNorte = mapa.rio?.norte ?? 12;

  for (const aresta of mapa.arestas || []) {
    if (aresta.ponte || aresta.portao) continue;
    const a = obterNo(aresta.de, mapa);
    const b = obterNo(aresta.para, mapa);
    if (!a || !b) continue;
    if (Math.max(a.z, b.z) > zRioNorte) continue;

    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const comp = Math.hypot(dx, dz);
    if (comp < passo) continue;

    const horizontal = Math.abs(dz) < 1e-6;
    if (!usarFaixa && !horizontal) continue;

    const ux = dx / comp;
    const uz = dz / comp;
    const faixa = mapa.faixaDireita ?? 1.1;

    for (let d = passo; d < comp - 1e-6; d += passo) {
      const ex = r2(a.x + ux * d);
      const ez = r2(a.z + uz * d);
      if (usarFaixa) {
        const px = horizontal ? ex : r2(ex - faixa);
        const pz = horizontal ? r2(ez + faixa) : ez;
        pontos.push({
          id: `rua-x${px}z${pz}`,
          x: px,
          z: pz,
          parada: { x: px, z: pz },
          aresta: [aresta.de, aresta.para],
          orientacao: horizontal ? 'leste-oeste' : 'norte-sul',
          direcao: horizontal ? 'leste' : 'sul',
        });
      } else {
        pontos.push({
          id: `rua-x${ex}z${ez}`,
          x: ex,
          z: ez,
          parada: { x: ex, z: ez },
          aresta: [aresta.de, aresta.para],
          orientacao: 'leste-oeste',
        });
      }
    }
  }

  return pontos;
}

// Só guarda o resultado de `pontosDeCalcada`. (Revisão da Fase E: `pontosDeRua` gravava aqui os
// pontos do asfalto e, depois de um plantão de betoneira ou de caminhão-tanque, os balões do
// passeio seguinte iam para o meio da rua.)
const CALCADAS_POR_MAPA = new WeakMap();

/**
 * Pontos candidatos nas calçadas da cidade (de `passo` em `passo` metros ao longo das arestas),
 * para sortear lugares dos balões (Etapa E1): ≥ 6 m dos nós e ≥ 2,5 m de árvores, postes e peças.
 * Revisão da Fase E: também fora da frente das lojas e dos lotes de obra (fachada + 1,5 m de cada
 * lado) e com a parada a ≥ 8 m das poças e de cada estrela (trecho livre, seção 1.2, filtro 4).
 */
export function pontosDeCalcada(mapa = MAPA, { passo = 2 } = {}) {
  if (passo === 2 && mapa && typeof mapa === 'object') {
    const emCache = CALCADAS_POR_MAPA.get(mapa);
    if (emCache) return emCache;
  }
  const pontos = [];
  const zRioNorte = mapa.rio?.norte ?? 12;
  const offset = (mapa.meiaRua ?? 2.2) + 0.5;
  const lim = limitesDoMapa(mapa);
  const nos = Object.values(mapa.nos || {});

  const obstaculos = [
    ...(mapa.arvores || []),
    ...(mapa.postes || []),
    ...(mapa.pontos || []),
    ...(mapa.interdicoes || []),
    mapa.chave,
    mapa.semaforo,
    mapa.alavanca,
  ].filter(Boolean);
  const lava = mapa.lavaRapido || null;
  const vistos = new Set();

  const fachadas = [...(mapa.lojas || []), ...(mapa.lotesDeObra || []), ...(mapa.hospital ? [mapa.hospital] : [])];
  const pontosAtivos = [
    ...(mapa.pocas || []).map(p => p.parada || p),
    ...(mapa.estrelas || []).flatMap(e => e.pontos || []),
  ];

  const longeDosNos = (px, pz) => nos.every(no => Math.hypot(px - no.x, pz - no.z) >= 6 - 1e-6);
  const livreDeObstaculos = (px, pz) => {
    if (lava && Math.hypot(px - lava.x, pz - lava.z) < 4 - 1e-6) return false;
    return obstaculos.every(obs => Math.hypot(px - obs.x, pz - obs.z) >= 2.5 - 1e-6);
  };
  const naFrenteDeFachada = (px, pz) => fachadas.some(f => {
    const deLado = Math.abs(Math.abs((f.rotacaoY || 0) % Math.PI) - Math.PI / 2) < 0.1;
    const [ao, fora, aoF, foraF] = deLado ? [pz, px, f.z, f.x] : [px, pz, f.x, f.z];
    return Math.max(Math.abs(ao - aoF) - (f.largura || 0) / 2, 0) < 1.5 - 1e-6
      && Math.abs(fora - foraF) < 3 - 1e-6;
  });
  const trechoLivre = (ex, ez) => pontosAtivos.every(a => Math.hypot(ex - a.x, ez - a.z) >= 8 - 1e-6);

  for (const aresta of mapa.arestas || []) {
    if (aresta.ponte || aresta.portao) continue;
    const a = obterNo(aresta.de, mapa);
    const b = obterNo(aresta.para, mapa);
    if (!a || !b) continue;
    if (Math.max(a.z, b.z) > zRioNorte) continue;

    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const comp = Math.hypot(dx, dz);
    if (comp < passo) continue;

    const horizontal = Math.abs(dz) < 1e-6;
    const vertical = Math.abs(dx) < 1e-6;
    if (!horizontal && !vertical) continue;

    const ux = dx / comp;
    const uz = dz / comp;

    for (let d = passo; d < comp - 1e-6; d += passo) {
      const ex = r2(a.x + ux * d);
      const ez = r2(a.z + uz * d);
      if (!longeDosNos(ex, ez)) continue;

      const lados = horizontal
        ? (ez + offset <= zRioNorte - 0.6 ? [[ex, r2(ez + offset)]] : [])
        : [
            ...(ex - offset >= lim.xMin + 1 ? [[r2(ex - offset), ez]] : []),
            ...(ex + offset <= lim.xMax - 1 ? [[r2(ex + offset), ez]] : []),
          ];

      for (const [bx, bz] of lados) {
        if (!longeDosNos(bx, bz) || !livreDeObstaculos(bx, bz)) continue;
        if (naFrenteDeFachada(bx, bz) || !trechoLivre(ex, ez)) continue;
        const id = `calcada-x${bx}z${bz}`;
        if (vistos.has(id)) continue;
        vistos.add(id);
        pontos.push({
          id,
          tipo: 'balao',
          x: bx,
          y: 0.18,
          z: bz,
          parada: { x: ex, z: ez },
          aresta: [aresta.de, aresta.para],
        });
      }
    }
  }

  if (passo === 2 && mapa && typeof mapa === 'object') {
    const congelado = Object.freeze(pontos);
    CALCADAS_POR_MAPA.set(mapa, congelado);
    return congelado;
  }
  return pontos;
}
