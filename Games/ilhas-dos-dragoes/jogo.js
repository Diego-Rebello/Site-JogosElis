// jogo.js — estado e regras centrais do jogo (PURO: sem three, sem DOM e sem armazenamento direto).

import { LUGARES, alturaDoTerreno } from './mundo.js';
import { DADOS_IDADE, criarEstadoDoVoo, passoDoVoo } from './voo.js';
import { FALAS_COMECAR, PISTAS_TUTORIAL, formatarFala } from './falas.js';

const CAMPO_POUSO = LUGARES.find(l => l.id === 'campo-de-pouso');
const NINHO_LUGAR = LUGARES.find(l => l.id === 'ninho');

export const PALETA_CORES = Object.freeze([
  0x3fb7b0, 0x2b8fb9, 0x5b6ee1, 0x8e6cf0, 0xd45fd0, 0xff7aa8,
  0xe5553a, 0xff9f45, 0xffcf4d, 0x7ccf5a, 0xf5f6ff, 0x4a4f63,
]);

export const SUGESTOES_NOME = Object.freeze(['Faísca', 'Coral', 'Trovão']);

export const CORES_PADRAO = Object.freeze({
  corpo: 0x3fb7b0,
  barriga: 0xffe6b0,
  asa: 0xff8f7e,
});

export function normalizarNome(texto) {
  if (typeof texto !== 'string') return 'Faísca';
  const limpo = texto.trim();
  if (!limpo) return 'Faísca';
  const letras = Array.from(limpo).slice(0, 12).join('').trim();
  return letras || 'Faísca';
}

function validarCor(valor, fallback) {
  return PALETA_CORES.includes(valor) ? valor : fallback;
}

export function criarEstado({
  etapa = 'inicio',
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
    etapa,
    nivel,
    toquesOvo: etapa === 'jogando' ? 3 : 0,
    dragao: {
      nome: 'Faísca',
      cores: { ...CORES_PADRAO },
      idade,
    },
    posicao: criarEstadoDoVoo({ x, y: yInicial, z, direcao, modo }),
    relogio: { dia: 1, hora: 9 },
    estrelas: [],
    descobertas: etapa === 'jogando' ? ['faisca'] : [],
    poderes: [...poderes],
    pistaAtual: etapa === 'jogando' ? 'andar' : null,
    pistaTexto: etapa === 'jogando' ? PISTAS_TUTORIAL.andar : '',
    avisoDescoberta: null,
    tempoDeJogo: 0,
  };
}

export function criarEstadoDemo() {
  const x = -6;
  const z = 175;
  const y = alturaDoTerreno(x, z) + 24;
  return {
    etapa: 'jogando',
    nivel: 'aventura',
    toquesOvo: 3,
    dragao: {
      nome: 'Faísca',
      cores: { ...CORES_PADRAO },
      idade: 'jovem',
    },
    posicao: criarEstadoDoVoo({ x, y, z, direcao: 0, modo: 'voo' }),
    relogio: { dia: 3, hora: 9.5 },
    estrelas: Array.from({ length: 12 }, (_, i) => i),
    descobertas: Array.from({ length: 23 }, (_, i) => `demo-${i}`),
    poderes: ['faro', 'brasa'],
    pistaAtual: 'folha',
    pistaTexto: 'o dragão-folha gosta de sombra fresquinha. Procure entre os cogumelos gigantes, no quadrado C5.',
    avisoDescoberta: {
      titulo: 'Nova descoberta!',
      nome: 'Corrente de ar',
      conta: 'Céu do arquipélago · 2 de 10',
      figura: 'brilho',
    },
    tempoDeJogo: 5230,
  };
}

export function irParaNivel(estado) {
  return { ...estado, etapa: 'nivel' };
}

export function escolherNivel(estado, nivel) {
  const valido = ['passeio', 'aventura', 'desafio'].includes(nivel) ? nivel : 'aventura';
  return { ...estado, nivel: valido };
}

export function irParaOvo(estado) {
  const x = NINHO_LUGAR.x + 4.2;
  const z = NINHO_LUGAR.z + 2.5;
  const y = Math.max(0, alturaDoTerreno(x, z));
  return {
    ...estado,
    etapa: 'ovo',
    toquesOvo: 0,
    posicao: criarEstadoDoVoo({ x, y, z, direcao: 215, modo: 'chao' }),
  };
}

export function tocarOvo(estado) {
  if (estado.etapa !== 'ovo') {
    return { estado, fala: '', chocou: false, rachou: false };
  }
  const proximo = Math.min(3, (estado.toquesOvo || 0) + 1);
  if (proximo === 1) {
    return {
      estado: { ...estado, toquesOvo: 1 },
      fala: FALAS_COMECAR.toque1,
      chocou: false,
      rachou: false,
    };
  }
  if (proximo === 2) {
    return {
      estado: { ...estado, toquesOvo: 2 },
      fala: FALAS_COMECAR.toque2,
      chocou: false,
      rachou: true,
    };
  }
  const descobertas = estado.descobertas.includes('faisca')
    ? estado.descobertas
    : [...estado.descobertas, 'faisca'];
  return {
    estado: {
      ...estado,
      etapa: 'nome',
      toquesOvo: 3,
      descobertas,
    },
    fala: FALAS_COMECAR.toque3,
    chocou: true,
    rachou: true,
  };
}

export function escolherCores(estado, cores = {}) {
  const atuais = estado.dragao.cores;
  const novas = {
    corpo: cores.corpo !== undefined ? validarCor(cores.corpo, atuais.corpo) : atuais.corpo,
    barriga: cores.barriga !== undefined ? validarCor(cores.barriga, atuais.barriga) : atuais.barriga,
    asa: cores.asa !== undefined ? validarCor(cores.asa, atuais.asa) : atuais.asa,
  };
  return {
    ...estado,
    dragao: {
      ...estado.dragao,
      cores: novas,
    },
  };
}

export function confirmarNomeECores(estado, { nome, cores } = {}) {
  const comCores = cores ? escolherCores(estado, cores) : estado;
  const nomeFinal = normalizarNome(nome);
  const novoEstado = {
    ...comCores,
    etapa: 'jogando',
    dragao: {
      ...comCores.dragao,
      nome: nomeFinal,
    },
    pistaAtual: 'andar',
    pistaTexto: PISTAS_TUTORIAL.andar,
  };
  return {
    estado: novoEstado,
    falaPronto: formatarFala(FALAS_COMECAR.pronto, { nome: nomeFinal }),
    eventos: [{ tipo: 'pista', id: 'andar' }],
  };
}

export function passo(estado, entrada, dt, _contexto = {}) {
  if (estado.etapa && estado.etapa !== 'jogando') {
    return { estado, eventos: [] };
  }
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
