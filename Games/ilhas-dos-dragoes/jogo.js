// jogo.js — estado e regras centrais do jogo (PURO: sem three, sem DOM e sem armazenamento direto).

import { LUGARES, alturaDoTerreno, quadradoDe } from './mundo.js';
import { DADOS_IDADE, criarEstadoDoVoo, passoDoVoo } from './voo.js';
import { FALAS_COMECAR, PISTAS_TUTORIAL, formatarFala } from './falas.js';
import { ENTRADAS } from './dados.js';
import {
  FASE_ATIVA,
  descobrir,
  deveCrescer,
  faseAtiva,
  mapaCaderno,
  podeDescobrir,
} from './caderno.js';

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
    caderno: etapa === 'jogando' ? { faisca: { dia: 1, quadrado: quadradoDe(x, z) } } : {},
    descobertas: etapa === 'jogando' ? ['faisca'] : [],
    poderes: [...poderes],
    amigos: {},
    relogioFeito: false,
    pistaAtual: etapa === 'jogando' ? 'andar' : null,
    pistaTexto: etapa === 'jogando' ? PISTAS_TUTORIAL.andar : '',
    avisoDescoberta: null,
    tempoDeJogo: 0,
    progressoTutorial: {
      andou: false,
      decolou: false,
      voou: false,
      pousouNoCampo: false,
      falouCoruja: false,
    },
  };
}

const DEMO_ENTRADAS = Object.freeze([
  ['faisca', 1, 'D6'],
  ['dragao-folha', 3, 'C5'],
  ['dragao-brasa', 3, 'D3'],
  ['ilha-do-ninho', 1, 'D6'],
  ['o-ninho', 1, 'D6'],
  ['relogio-de-sol', 1, 'E6'],
  ['casa-da-coruja', 1, 'E6'],
  ['campo-de-pouso', 1, 'D6'],
  ['floresta-dos-cogumelos', 2, 'C5'],
  ['circulo-de-cogumelos', 2, 'C5'],
  ['arvore-oca', 2, 'B5'],
  ['lagoa-de-cristal', 3, 'G6'],
  ['beija-flor', 1, 'E6'],
  ['joaninha', 1, 'D6'],
  ['maria-farinha', 1, 'E6'],
  ['tucano', 2, 'C5'],
  ['tartaruga-marinha', 3, 'G6'],
  ['ipe-amarelo', 1, 'E6'],
  ['hibisco', 1, 'D6'],
  ['dente-de-leao', 1, 'D6'],
  ['cogumelo-gigante', 2, 'C5'],
  ['sol', 1, 'E6'],
  ['corrente-de-ar', 2, 'D4'],
]);

export function criarEstadoDemo() {
  const x = -6;
  const z = 175;
  const y = alturaDoTerreno(x, z) + 24;
  const caderno = Object.fromEntries(DEMO_ENTRADAS.map(([id, dia, quadrado]) => [id, { dia, quadrado }]));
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
    caderno,
    descobertas: DEMO_ENTRADAS.map(([id]) => id),
    poderes: ['faro', 'brasa'],
    amigos: {
      folha: { etapa: 'amigo' },
      brasa: { etapa: 'amigo' },
    },
    relogioFeito: true,
    pistaAtual: 'folha',
    pistaTexto: 'o dragão-folha gosta de sombra fresquinha. Procure entre os cogumelos gigantes, no quadrado C5.',
    avisoDescoberta: {
      titulo: 'Nova descoberta!',
      nome: 'Corrente de ar',
      conta: 'Céu do arquipélago · 2 de 10',
      figura: 'brilho',
    },
    tempoDeJogo: 5230,
    progressoTutorial: {
      andou: true,
      decolou: true,
      voou: true,
      pousouNoCampo: true,
      falouCoruja: true,
    },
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
  const { estado: comFaisca } = descobrir(estado, 'faisca', {
    dia: estado.relogio?.dia ?? 1,
    quadrado: quadradoDe(estado.posicao.x, estado.posicao.z),
  });
  return {
    estado: {
      ...comFaisca,
      etapa: 'nome',
      toquesOvo: 3,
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

export function passo(estado, entrada, dt, contexto = {}) {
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

  let proximo = {
    ...estado,
    posicao: estadoDoVoo,
    tempoDeJogo: estado.tempoDeJogo + Math.max(0, dt),
  };

  // Verifica descobertas do Caderno quando o contexto traz câmera e acumulador de mira
  const mira = contexto.temposMira;
  if (contexto.dirCamera) {
    const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
    const mapAtual = mapaCaderno(proximo);
    const quadAtual = quadradoDe(estadoDoVoo.x, estadoDoVoo.z);
    const diaAtual = proximo.relogio?.dia ?? 1;
    const ctxDescoberta = {
      posCamera: contexto.posCamera ?? estadoDoVoo,
      dirCamera: contexto.dirCamera,
      posDragao: estadoDoVoo,
      hora: proximo.relogio?.hora ?? 9,
      dia: diaAtual,
      modo: estadoDoVoo.modo,
      idade: proximo.dragao.idade,
      poderes: proximo.poderes,
      amigos: proximo.amigos,
      relogioFeito: Boolean(proximo.relogioFeito),
      faseAtual,
      direcoesCeu: contexto.direcoesCeu,
    };

    for (const ent of ENTRADAS) {
      if (mapAtual[ent.id] || !faseAtiva(ent.fase, faseAtual)) continue;
      if (ent.requisito?.tipo === 'chocar') continue;

      const imediato = ent.onde?.tipo === 'ilha' || ent.requisito?.tipo === 'pouso';
      if (imediato) {
        if (podeDescobrir(ent, ctxDescoberta, 0.8)) {
          const res = descobrir(proximo, ent.id, { dia: diaAtual, quadrado: quadAtual });
          if (res.nova) {
            proximo = res.estado;
            eventos.push({ tipo: 'descoberta', id: ent.id, entrada: ent });
          }
        }
        continue;
      }

      const naMiraAgora = podeDescobrir(ent, ctxDescoberta, 0.8);
      if (naMiraAgora) {
        const prev = mira?.get(ent.id) ?? 0;
        const proxTempo = prev + Math.max(0, dt);
        if (mira) mira.set(ent.id, proxTempo);
        if (proxTempo >= 0.8) {
          const res = descobrir(proximo, ent.id, { dia: diaAtual, quadrado: quadAtual });
          if (res.nova) {
            proximo = res.estado;
            if (mira) mira.delete(ent.id);
            eventos.push({ tipo: 'descoberta', id: ent.id, entrada: ent });
          }
        }
      } else if (mira?.has(ent.id)) {
        mira.delete(ent.id);
      }
    }
  }

  const novaIdade = deveCrescer(proximo);
  if (novaIdade) {
    proximo = {
      ...proximo,
      dragao: {
        ...proximo.dragao,
        idade: novaIdade,
      },
    };
    eventos.push({ tipo: 'crescer', idade: novaIdade });
  }

  return {
    estado: proximo,
    eventos,
  };
}
