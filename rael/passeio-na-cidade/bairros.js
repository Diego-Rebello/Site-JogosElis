/**
 * bairros.js — a Cidade Grande da P20 (Fase C): 9 áreas em volta do Centro de hoje.
 *
 * O Centro (a cidade de hoje) fica no meio sem mudar nenhuma coordenada: as ruas novas passam
 * por fora dele (x = ±48 e z = −48, além dos lotes de hoje) e as quadras dele só mudam de
 * chave (i + 2, j + 2). Ao sul do rio, o Parque do Dino continua no meio, cercado, e as duas
 * pontes fixas novas (x = ±90) levam ao Aeroportinho e à Praia do Lago.
 *
 *                       NORTE (z negativo)
 *     x: −132          −48            48           132
 *     ┌──────────────┬──────────────┬──────────────┐  z −132
 *     │ FEIRA        │ CENTRO ALTO  │ SÍTIO DO VOVÔ│
 *     ├──────────────┼──────────────┼──────────────┤  z −48
 *     │ VILA DAS     │ CENTRO       │ PORTO E      │
 *     │ FLORES       │ (o de hoje)  │ FÁBRICAS     │
 *     ├═══ ponte ════╪═ levadiça ═══╪═══ ponte ════┤  rio, z 12–17
 *     │ AEROPORTINHO │ PARQUE DO    │ PRAIA DO     │
 *     │              │ DINO         │ LAGO         │
 *     └──────────────┴──────────────┴──────────────┘  z 70
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import {
  BASE_COMUM,
  CASAS_DO_SOCORRO,
  CORES_PADRAO,
  DEFINICAO_DA_CIDADE,
  HOSPITAL,
  LOJAS,
  LOTES_DA_CIDADE,
  PONTOS,
  criarMapa,
  preencherLotePadrao,
} from './mapa.js';
import {
  CASAS_DO_SOCORRO_DA_VILA,
  CASAS_NUMERADAS_DA_VILA,
  CONTEUDO_DAS_QUADRAS,
  EXTRAS_DA_CIDADE_GRANDE,
  LAGOS_DA_CIDADE_GRANDE,
} from './bairros-conteudo.js';

/** Deslocamento das chaves das quadras do Centro dentro da grade da cidade grande. */
export const DESLOCAMENTO_DO_CENTRO = Object.freeze({ i: 2, j: 2 });

const chaveNoCentro = chave => {
  const [i, j] = chave.split(',').map(Number);
  return `${i + DESLOCAMENTO_DO_CENTRO.i},${j + DESLOCAMENTO_DO_CENTRO.j}`;
};

const ret = (x0, x1, z0, z1) => Object.freeze({ x0, x1, z0, z1 });

/**
 * As 9 áreas. `ret` é o retângulo da área no chão; `cores` vale para o preenchimento das quadras
 * sem conteúdo próprio. O marco de cada bairro (o que se vê de longe) está em `MARCOS`, no
 * `bairros-conteudo.js`.
 */
export const AREAS = Object.freeze([
  Object.freeze({
    id: 'centro',
    nome: 'Centro',
    ret: ret(-48, 48, -48, 12),
    cor: '#f2c94c',
    cores: CORES_PADRAO,
  }),
  Object.freeze({
    id: 'vila',
    nome: 'Vila das Flores',
    ret: ret(-132, -48, -48, 12),
    cor: '#f497c4',
    cores: Object.freeze({
      folhas: [0x5fbf4a, 0x6cc644, 0x4caf50],
      paredes: [0xffe3ef, 0xfff3d6, 0xe8f6ff, 0xfdf0c4, 0xeadcff],
      telhados: [0xe2553f, 0xff8fb1, 0x8e5bd8, 0x2f80ed, 0xff9f43],
      predios: [0xffd1e3, 0xfff0c9, 0xd6ecff],
    }),
  }),
  Object.freeze({
    id: 'porto',
    nome: 'Porto e Fábricas',
    ret: ret(48, 132, -48, 12),
    cor: '#8aa1b8',
    cores: Object.freeze({
      folhas: [0x3f9e4f, 0x4caf50],
      paredes: [0xd9dee5, 0xc9d3dd, 0xe5e0d6],
      telhados: [0x6b7b8c, 0x4f86c6, 0xc0573e],
      predios: [0xb8c4d0, 0xa9b4bf, 0xd6c7a8, 0x9fb6c8],
    }),
  }),
  Object.freeze({
    id: 'centroAlto',
    nome: 'Centro Alto',
    ret: ret(-48, 48, -132, -48),
    cor: '#9b8bd8',
    cores: Object.freeze({
      folhas: [0x3f9e4f, 0x4caf50, 0x5fbf4a],
      paredes: [0xfff3d6, 0xd6ecff],
      telhados: [0x8e5bd8, 0x2f80ed],
      predios: [0x9fd0e8, 0xc9b6e4, 0xf4b183, 0xa8d8a0, 0xf7d774, 0xd9dee5],
    }),
  }),
  Object.freeze({
    id: 'feira',
    nome: 'Feira',
    ret: ret(-132, -48, -132, -48),
    cor: '#ff9f43',
    cores: Object.freeze({
      folhas: [0x5fbf4a, 0x6cc644, 0x4caf50],
      paredes: [0xffe9a8, 0xffd9c2, 0xfff3d6, 0xe5f5d0],
      telhados: [0xe2553f, 0xff9f43, 0x2fbf5a, 0x2f80ed],
      predios: [0xffcf8a, 0xffe08a, 0xf4b183],
    }),
  }),
  Object.freeze({
    id: 'sitio',
    nome: 'Sítio do Vovô',
    ret: ret(48, 132, -132, -48),
    cor: '#c08a4a',
    cores: Object.freeze({
      folhas: [0x3f9e4f, 0x4caf50, 0x6cc644],
      paredes: [0xfff3d6, 0xf6e3c4, 0xe5f5d0],
      telhados: [0xc0392b, 0xd9643a, 0x8a5a3b],
      predios: [0xe6d3b3],
    }),
  }),
  Object.freeze({
    id: 'aeroporto',
    nome: 'Aeroportinho',
    ret: ret(-132, -44, 17, 70),
    cor: '#5dade2',
    cores: CORES_PADRAO,
  }),
  Object.freeze({
    id: 'parque',
    nome: 'Parque do Dino',
    ret: ret(-44, 44, 17, 70),
    cor: '#7fd36b',
    cores: CORES_PADRAO,
  }),
  Object.freeze({
    id: 'praia',
    nome: 'Praia do Lago',
    ret: ret(44, 132, 17, 70),
    cor: '#f7d774',
    cores: CORES_PADRAO,
  }),
]);

/** Área que contém o ponto (no chão), ou null fora do mapa. */
export function areaNoPonto(x, z, areas = AREAS) {
  return areas.find(a => x >= a.ret.x0 && x <= a.ret.x1 && z >= a.ret.z0 && z <= a.ret.z1) || null;
}

/** Área de uma quadra da grade (pelo meio da calçada). */
export function areaDaQuadra(quadra, areas = AREAS) {
  const { calcada: c } = quadra;
  return areaNoPonto((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, areas);
}

const LOTES_DO_CENTRO = Object.freeze(Object.fromEntries(
  Object.entries(LOTES_DA_CIDADE).map(([chave, conteudo]) => [chaveNoCentro(chave), conteudo]),
));

// As casas 6–10 da Vila das Flores entram no lote da quadra delas (C2).
function juntarCasasNumeradas(chave, conteudo) {
  const casas = CASAS_NUMERADAS_DA_VILA.filter(c => c.quadra === chave);
  if (!casas.length) return conteudo;
  return {
    ...conteudo,
    construcoes: [
      ...conteudo.construcoes,
      ...casas.map(({ quadra: _q, ...casa }) => casa),
    ],
  };
}

/**
 * Preenche uma quadra fora do Centro: conteúdo próprio do bairro quando houver
 * (`bairros-conteudo.js`), senão o preenchimento padrão com as cores do bairro.
 */
export function preencherQuadraDaCidadeGrande(quadra, alvos) {
  const area = areaDaQuadra(quadra);
  const proprio = CONTEUDO_DAS_QUADRAS[quadra.chave];
  if (proprio) return juntarCasasNumeradas(quadra.chave, proprio(quadra, alvos, area));
  const padrao = preencherLotePadrao(quadra, alvos, 11, {
    cores: area?.cores || CORES_PADRAO,
  });
  return juntarCasasNumeradas(quadra.chave, padrao);
}

const ONDAS_DO_RIO = Object.freeze(Array.from({ length: 29 }, (_, k) => Object.freeze({
  x: -126 + k * 9,
  y: -0.43,
  z: k % 2 ? 15.6 : 13.2,
})));

export const DEFINICAO_CIDADE_GRANDE = Object.freeze({
  ...BASE_COMUM,
  nome: 'cidade-grande',
  ruasX: [-90, -48, -22, 0, 22, 48, 90],
  ruasZ: [-90, -48, -22, 0],
  xMin: -132,
  xMax: 132,
  zMin: -132,
  zMax: 70,
  ondas: ONDAS_DO_RIO,
  cercas: [
    ...DEFINICAO_DA_CIDADE.cercas,
    // O Parque do Dino continua com uma entrada só (ponte levadiça e portão): cerca em volta.
    { x: -44, z0: 17.3, z1: 44 },
    { x: 44, z0: 17.3, z1: 44 },
    { x0: -44, x1: 44, z: 44 },
  ],
  parque: DEFINICAO_DA_CIDADE.parque,
  lotes: Object.fromEntries(
    Object.entries(LOTES_DO_CENTRO).map(([chave, conteudo]) => [chave, juntarCasasNumeradas(chave, conteudo)]),
  ),
  preencherQuadra: preencherQuadraDaCidadeGrande,
  lojas: LOJAS.map(l => Object.freeze({ ...l, quadra: chaveNoCentro(l.quadra) })),
  hospital: Object.freeze({ ...HOSPITAL, quadra: chaveNoCentro(HOSPITAL.quadra) }),
  pontos: PONTOS.map(p => Object.freeze({ ...p, quadra: chaveNoCentro(p.quadra) })),
  lavaRapido: DEFINICAO_DA_CIDADE.lavaRapido,
  pocas: DEFINICAO_DA_CIDADE.pocas,
  estrelas: DEFINICAO_DA_CIDADE.estrelas,
  remover: DEFINICAO_DA_CIDADE.remover,
  pontesFixas: [{ x: -90 }, { x: 90 }],
  ruasSul: [
    { x: -90, z0: 17, z1: 30 },
    { z: 30, x0: -126, x1: -54 },
    { x: 90, z0: 17, z1: 30 },
    { z: 30, x0: 54, x1: 126 },
  ],
  // Estradas de terra do Sítio do Vovô: todo trecho de rua com o meio aqui dentro.
  trechosDeTerra: [{ x0: 50.5, x1: 160, z0: -160, z1: -50.5 }],
  lagos: LAGOS_DA_CIDADE_GRANDE,
  extras: EXTRAS_DA_CIDADE_GRANDE,
  corChaoSul: 0x8ccf63,
  areas: AREAS,
  // Pontas sem saída perto do Centro (as do sul, na beira do rio) e as do oeste e do leste.
  esconderijosDoBandido: ['x-48z10', 'x48z10', 'x-22z10', 'x22z10', 'x-126z0', 'x126z0'],
  // Socorro (C7): as casas 1–5 do Centro e as 6–10 da Vila das Flores.
  casasDoSocorro: [...CASAS_DO_SOCORRO, ...CASAS_DO_SOCORRO_DA_VILA],
});

let mapaGrande = null;

/** O mapa da cidade grande, montado uma vez só. */
export function obterMapaGrande() {
  if (!mapaGrande) mapaGrande = criarMapa(DEFINICAO_CIDADE_GRANDE);
  return mapaGrande;
}
