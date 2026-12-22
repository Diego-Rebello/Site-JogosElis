// Fixtures da Parte 4, “Cada um na sua ilha”: o mundo depois do cartão “O mapa inteiro”, com `casas` na etapa pedida.
import { IDS_DO_ALEM } from '../../Games/ilhas-dos-dragoes/alem-base.js';
import { criarEstadoCasas } from '../../Games/ilhas-dos-dragoes/casas-base.js';
import { criarAlem, criarFixtureAlem } from './ilhas-alem.js';

/** O dia do cartão “O mapa inteiro” nas fixtures; os desenhos aparecem no dia seguinte. */
export const DIA_DO_MAPA = 70;

/** `casas` aberto na manhã seguinte ao cartão. */
export function criarCasas(etapa = 'chamado', resto = {}) {
  return { ...criarEstadoCasas(), aberta: true, diaAbre: DIA_DO_MAPA + 1, dia: DIA_DO_MAPA + 1, etapa, ...resto };
}

/** O fim do Além da névoa. `casas: null` deixa a Parte 4 fechada; `alem` troca a etapa de lá. */
export function criarFixtureParte4({
  nivel = 'desafio', casas = criarCasas(), alem = 'fim', posicao = {}, relogio = {},
} = {}) {
  const base = criarFixtureAlem({
    nivel,
    posicao,
    alem: criarAlem(alem, {
      mesa: ['passagem', 'acampamento', 'pegadas', 'jardim', 'azul', 'nevoa'],
      farois: ['pegadas', 'jardim', 'azul'],
      ilhas: Object.fromEntries(['pegadas', 'jardim', 'azul'].map(id => [id, { etapa: 'fim', feitos: [], dados: {} }])),
      nome: 'Sereno',
    }),
  });
  const doAlem = alem === 'fim' ? IDS_DO_ALEM : [];
  return {
    ...base,
    relogio: { dia: DIA_DO_MAPA + 1, hora: 9, ...relogio },
    caderno: { ...base.caderno, ...Object.fromEntries(doAlem.map(id => [id, { dia: DIA_DO_MAPA, quadrado: 'M4' }])) },
    descobertas: [...base.descobertas, ...doAlem],
    casas: casas ?? criarEstadoCasas(),
  };
}

/** Uma casa num dos 5 passos, com as luzes que já estavam acesas. */
export function criarFixtureCasa(id, etapa, {
  luzes = [], feitos = [], dados = {}, ...resto
} = {}) {
  const pronta = Object.fromEntries(luzes.map(l => [l, { etapa: 'pronta', feitos: [], dados: {} }]));
  return criarFixtureParte4({
    ...resto,
    casas: criarCasas('casas', { daVez: id, luzes, casa: { ...pronta, [id]: { etapa, feitos, dados } } }),
  });
}

/** Tudo cheio: as 7 casas no meio, as 7 luzes, uma obra e uma constelação de 12 linhas. */
export function casasCheias() {
  const donos = ['brasa', 'nuvem', 'folha', 'agua', 'cristal', 'gelo', 'lua'];
  return criarCasas('luzes', {
    daVez: 'lua',
    casa: Object.fromEntries(donos.map(id => [id, { etapa: 'brinquedo', feitos: ['aposta', 'ordem', 'vezes'], dados: { aposta: 'pomes', tempo: 12.5, giro: 3 } }])),
    luzes: ['gelo', 'brasa', 'folha', 'agua', 'nuvem', 'cristal', 'lua'],
    blocos: btoa(String.fromCharCode(...Array.from({ length: 64 }, (_, i) => (i * 37) % 256))),
    constelacao: { nome: 'O Dragãozão', linhas: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 2], [2, 4], [4, 6], [1, 3], [3, 5]] },
  });
}
