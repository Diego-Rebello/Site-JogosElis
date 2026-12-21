// Fixtures do “Além da névoa”: o mundo do fim da Parte 3 com `alem` na etapa pedida.
import { criarEstadoAlem } from '../../Games/ilhas-dos-dragoes/alem-base.js';
import { ENTRADAS } from '../../Games/ilhas-dos-dragoes/dados.js';
import { MIRANTES_IDS } from '../../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { criarFixtureParte3 } from './ilhas-parte3.js';

/** `alem` aberto no dia 51, um dia depois da Festa dos Filhotes. */
export function criarAlem(etapa = 'chamado', resto = {}) {
  return { ...criarEstadoAlem(), aberta: true, diaAbre: 51, dia: 51, etapa, ...resto };
}

/** Tudo pronto do lado de cá, com a festa já feita. `alem: null` deixa a névoa fechada. */
export function criarFixtureAlem({ nivel = 'desafio', alem = criarAlem(), posicao = {} } = {}) {
  const base = criarFixtureParte3({ nivel, etapa: 'fim' });
  const daIlha = ENTRADAS.filter(e => e.aba === 'misteriosa');
  return {
    ...base,
    posicao: { ...base.posicao, ...posicao },
    relogio: { dia: 51, hora: 9 },
    mirantes: [...MIRANTES_IDS],
    progressoTutorial: {
      andou: true,
      decolou: true,
      voou: true,
      pousouNoCampo: true,
      falouCoruja: true,
    },
    caderno: {
      ...base.caderno,
      ...Object.fromEntries(daIlha.map(e => [e.id, { dia: 20, quadrado: 'C7' }])),
      'festa-dos-filhotes': { dia: 50, quadrado: 'D6' },
    },
    descobertas: [...base.descobertas, ...daIlha.map(e => e.id)],
    alem: alem ?? criarEstadoAlem(),
  };
}

/** O fim de tudo, com todos os campos das 5 fases cheios (decisão W1). */
export function alemCheio() {
  const ilha = (etapa, feitos, dados) => ({ etapa, feitos, dados });
  return criarAlem('tres-rumos', {
    mesa: ['passagem', 'acampamento', 'pegadas', 'jardim', 'azul'],
    farois: ['pegadas', 'jardim', 'azul'],
    companhiaDeCasa: 'brasa',
    dados: { trecho: 2, marcas: [45, 25], aviso: true },
    ilhas: {
      pegadas: ilha('fim', ['fina', 'gordinha', 'redonda', 'filhote'], { regua: { fina: 15, gordinha: 30, redonda: 75 } }),
      jardim: ilha('polen', ['flor-1', 'flor-2', 'flor-3'], { botoes: [1, 4, 7], polen: 'rosa' }),
      azul: ilha('baleia', ['vermelho', 'amarelo', 'verde'], { anotacoes: [6, 15, 24], filhote: { x: 1660.5, z: 431.2 } }),
    },
    daVez: 'azul',
    rumos: { pegadas: 90, jardim: 135, azul: 45 },
    presentes: { ramo: 'entregue', flor: 'guardado', concha: 'guardado' },
    nome: 'Sereno',
  });
}

/** Fixture da Fase 2 (Ilha das Pegadas) em qualquer etapa e nível. */
export function criarFixtureFase2(etapa = 'amigo', {
  nivel = 'desafio',
  feitos = [],
  farois = [],
  presentes = {},
  dados = {},
  posicao = {},
} = {}) {
  return criarFixtureAlem({
    nivel,
    posicao,
    alem: criarAlem(etapa === 'fim' ? 'duas-ilhas' : 'pegadas', {
      mesa: ['passagem', 'acampamento', 'pegadas'],
      farois: [...farois],
      presentes: { ...presentes },
      daVez: 'pegadas',
      ilhas: {
        pegadas: { etapa, feitos: [...feitos], dados: { ...dados } },
      },
    }),
  });
}

/** Fixture da Fase 3 (Jardim Gigante) em qualquer etapa e nível. */
export function criarFixtureFase3(etapa = 'amigo', {
  nivel = 'desafio',
  feitos = [],
  farois = ['pegadas'],
  presentes = {},
  dados = {},
  posicao = {},
  hora = 9,
} = {}) {
  return {
    ...criarFixtureAlem({
      nivel,
      posicao,
      alem: criarAlem('duas-ilhas', {
        mesa: ['passagem', 'acampamento', 'pegadas', 'jardim'],
        farois: [...farois],
        presentes: { ...presentes },
        daVez: 'jardim',
        ilhas: {
          pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
          jardim: { etapa, feitos: [...feitos], dados: { ...dados } },
        },
      }),
    }),
    relogio: { dia: 51, hora },
  };
}

/** Fixture da Fase 4 (Buraco Azul) em qualquer etapa e nível. */
export function criarFixtureFase4(etapa = 'amigo', {
  nivel = 'desafio',
  feitos = [],
  farois = ['pegadas', 'jardim'],
  presentes = {},
  dados = {},
  posicao = {},
  hora = 9,
  jardimEtapa = 'fim',
  jardimFeitos = ['flor-1', 'flor-2', 'flor-3', 'flor-da-noite', 'frutos', 'rabo'],
  jardimDados = { jardimAberto: true },
} = {}) {
  return {
    ...criarFixtureAlem({
      nivel,
      posicao,
      alem: criarAlem('duas-ilhas', {
        mesa: ['passagem', 'acampamento', 'pegadas', 'jardim', 'azul'],
        farois: [...farois],
        presentes: { ...presentes },
        daVez: 'azul',
        ilhas: {
          pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
          jardim: { etapa: jardimEtapa, feitos: [...jardimFeitos], dados: { ...jardimDados } },
          azul: { etapa, feitos: [...feitos], dados: { ...dados } },
        },
      }),
    }),
    relogio: { dia: 51, hora },
  };
}

/**
 * O robô que leva o filhote de baleia até a mãe, cantando como ela: chega a 40 m dele, canta para o lado da saída e
 * espera ele vir. Devolve o estado, quantos cantos foram e os eventos.
 */
export function guiarFilhoteDeBaleia(fase4, estado, { dt = 0.1, aCadaPasso = null } = {}) {
  const b = fase4.criarFilhoteBaleia(estado);
  const eventos = [];
  let e = estado;
  let cantos = 0;
  let descanso = 0;
  for (let i = 0; i < 3000 && !b.chegou; i += 1) {
    descanso -= dt;
    if (!b.partindo && descanso <= 0) {
      const d = Math.hypot(1566 - b.x, 430 - b.z);
      const k = Math.min(1, 40 / d);
      const r = fase4.dispararCantoBaleia(e, { x: b.x + (1566 - b.x) * k, z: b.z + (430 - b.z) * k });
      e = r.estado;
      eventos.push(...r.eventos);
      cantos += 1;
      descanso = 12;
    }
    const r = fase4.atualizarBaleiaAzul(b, e, dt);
    e = r.estado;
    eventos.push(...r.eventos);
    aCadaPasso?.(b, e);
  }
  return { estado: e, baleia: b, cantos, eventos };
}
