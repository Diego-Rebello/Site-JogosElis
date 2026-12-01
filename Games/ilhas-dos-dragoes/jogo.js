// jogo.js — estado e regras centrais do jogo (PURO: sem three, sem DOM e sem armazenamento direto).

import { LUGARES, alturaDoTerreno } from './mundo.js';
import { DADOS_IDADE, criarEstadoDoVoo, passoDoVoo } from './voo.js';

const CAMPO_POUSO = LUGARES.find(l => l.id === 'campo-de-pouso');

export function criarEstado({
  idade = 'filhote',
  poderes = [],
  nivel = 'aventura',
  x = CAMPO_POUSO.x,
  z = CAMPO_POUSO.z,
  y,
  direcao = 0,
  modo = 'chao',
} = {}) {
  const chao = alturaDoTerreno(x, z);
  const dados = DADOS_IDADE[idade] ?? DADOS_IDADE.filhote;
  const yInicial = y ?? (modo === 'chao' ? Math.max(0, chao) : Math.max(0, chao) + 1.2 * dados.escala);
  return {
    nivel,
    dragao: {
      nome: 'Faísca',
      cores: { corpo: 0x3fb7b0, barriga: 0xffe6b0, asa: 0xff8f7e },
      idade,
    },
    posicao: criarEstadoDoVoo({ x, y: yInicial, z, direcao, modo }),
    relogio: { dia: 1, hora: 9 },
    poderes: [...poderes],
    tempoDeJogo: 0,
  };
}

export function passo(estado, entrada, dt, _contexto = {}) {
  const { estadoDoVoo, eventos } = passoDoVoo(estado.posicao, entrada, dt, {
    alturaDoChao: alturaDoTerreno,
    idade: estado.dragao.idade,
    poderes: estado.poderes,
    zonaDoCeu: false,
    carregando: false,
  });

  return {
    estado: {
      ...estado,
      posicao: estadoDoVoo,
      tempoDeJogo: estado.tempoDeJogo + Math.max(0, dt),
    },
    eventos,
  };
}
