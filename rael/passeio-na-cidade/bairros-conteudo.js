/**
 * bairros-conteudo.js — o que fica em cada bairro novo da Cidade Grande (P20, Fase C):
 * casas 6–10, marcos, casas dos veículos e as áreas ao sul do rio.
 *
 * Tudo com coordenadas fixas e congeladas, como `LOTES_DA_CIDADE`. Módulo puro.
 *
 * Convenções das construções especiais (`centrado: true`): o (x, z) é o meio da peça; a frente
 * fica para +z com `rotacaoY` 0 (para o sul) e para −z com `rotacaoY` π (para o norte).
 * `semColisao` deixa o carro passar (canteiro, cobertura do posto, mastro); `altura` é a da
 * câmera de trás desviar.
 */
import { CORES_PADRAO, preencherLotePadrao } from './mapa.js';

const congelar = lista => Object.freeze(lista.map(item => Object.freeze({ ...item })));

function sorteador(semente) {
  let s = (semente >>> 0) || 1;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const r2 = v => Math.round(v * 100) / 100;

// ---------------------------------------------------------------------------------------------
// Vila das Flores (C2): x −132..−48, z −48..12
// ---------------------------------------------------------------------------------------------

const CORES_DA_VILA = Object.freeze({
  folhas: [0x5fbf4a, 0x6cc644, 0x4caf50],
  paredes: [0xffe3ef, 0xfff3d6, 0xe8f6ff, 0xfdf0c4, 0xeadcff],
  telhados: [0xe2553f, 0xff8fb1, 0x8e5bd8, 0x2f80ed, 0xff9f43],
  predios: [0xffd1e3, 0xfff0c9, 0xd6ecff],
});

/**
 * Casas 6–10: continuam a fileira das casas 1–5 (que crescem para o oeste na rua z = 0), do
 * mesmo lado da rua e viradas para ela, na quadra (1,4) da Vila das Flores.
 */
export const CASAS_NUMERADAS_DA_VILA = congelar([
  { quadra: '1,4', tipo: 'casa', numero: 6, x: -55.5, z: 4.1, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xffe3ef, corTelhado: 0xe2553f, chamine: true },
  { quadra: '1,4', tipo: 'casa', numero: 7, x: -62.5, z: 4.1, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xe8f6ff, corTelhado: 0x8e5bd8, chamine: false },
  { quadra: '1,4', tipo: 'casa', numero: 8, x: -69.5, z: 4.1, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xfdf0c4, corTelhado: 0x2f80ed, chamine: true },
  { quadra: '1,4', tipo: 'casa', numero: 9, x: -76.5, z: 4.1, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xeadcff, corTelhado: 0xff9f43, chamine: false },
  { quadra: '1,4', tipo: 'casa', numero: 10, x: -83.5, z: 4.1, rotacaoY: Math.PI, largura: 3.8, profundidade: 4.2, corParede: 0xfff3d6, corTelhado: 0xff8fb1, chamine: true },
]);

/** Paciente do socorro na frente das casas 6–10 (como nas casas 1–5: 0,68 m para o leste, na calçada). */
export const CASAS_DO_SOCORRO_DA_VILA = Object.freeze(CASAS_NUMERADAS_DA_VILA.map(c => Object.freeze({
  id: `casa-x${c.x}z${c.z}`,
  numero: c.numero,
  paciente: Object.freeze({ x: r2(c.x + 0.68), z: 2.55 }),
})));

const canteiro = (x, z, largura = 1.6, semente = 0, rotacaoY = 0) => ({
  tipo: 'canteiro', x, z, largura, profundidade: 0.8, semente, rotacaoY,
  centrado: true, semColisao: true, semOclusao: true,
});

/** Arbustos floridos de calçada: baixos, sem colisão (não tampam o carro na câmera de trás). */
function arbustosDeCalcada(quadra, { passo = 7, folga = 2.5, sementeCor = 0 } = {}) {
  const { calcada: c, ruas } = quadra;
  const lista = [];
  const cores = CORES_DA_VILA.folhas;
  let k = sementeCor;
  if (ruas.sul) for (let x = c.x0 + folga; x < c.x1 - 1.5; x += passo) lista.push({ x: r2(x), z: r2(c.z1 - 0.7) });
  if (ruas.norte) for (let x = c.x0 + folga + 1; x < c.x1 - 1.5; x += passo) lista.push({ x: r2(x), z: r2(c.z0 + 0.7) });
  if (ruas.oeste) for (let z = c.z0 + folga; z < c.z1 - 1.5; z += passo) lista.push({ x: r2(c.x0 + 0.7), z: r2(z) });
  if (ruas.leste) for (let z = c.z0 + folga; z < c.z1 - 1.5; z += passo) lista.push({ x: r2(c.x1 - 0.7), z: r2(z) });
  return lista.map(p => ({ ...p, y: 0.18, pequena: true, corFolha: cores[(k += 1) % cores.length] }));
}

/** Casas da vila (só casas, cores da vila) com canteiros no miolo da quadra. */
function quadraDeCasasDaVila(semente) {
  return (quadra, alvos) => {
    const base = preencherLotePadrao(quadra, alvos, semente, { cores: CORES_DA_VILA, so: 'casa' });
    const sorte = sorteador(semente * 31 + quadra.i * 7 + quadra.j);
    const { lote } = quadra;
    const meioZ = (lote.z0 + lote.z1) / 2;
    const construcoes = [...base.construcoes];
    for (let x = lote.x0 + 4; x < lote.x1 - 4; x += 6.5) {
      construcoes.push(canteiro(r2(x + sorte() * 1.5), r2(meioZ + (sorte() - 0.5) * 2), 1.8, Math.floor(sorte() * 6)));
    }
    return {
      construcoes,
      arvores: [...base.arvores.filter(a => a.pequena), ...arbustosDeCalcada(quadra, { sementeCor: semente })],
      postes: base.postes,
    };
  };
}

const CONTEUDO_DA_VILA = {
  // Casas 6–10 (entram por `CASAS_NUMERADAS_DA_VILA`) com canteiros entre elas.
  '1,4': quadra => ({
    construcoes: [
      ...[-59, -66, -73, -80].map((x, k) => canteiro(x, 5.0, 1.6, k)),
      ...[-58, -66, -73, -80].map((x, k) => canteiro(x, 9.6, 2.4, k + 2)),
    ],
    arvores: [
      // Na calçada da rua z = 0, só entre as casas: o paciente do socorro espera na frente delas.
      ...[-52, -59, -66, -73, -80, -86.5].map((x, k) => ({ x, y: 0.18, z: 2.9, pequena: true, corFolha: CORES_DA_VILA.folhas[k % 3] })),
      ...arbustosDeCalcada(quadra, { passo: 7 }).filter(a => a.z > 3.5),
      { x: -52, y: 0.2, z: 9.5, pequena: false, corFolha: 0x5fbf4a },
      { x: -86, y: 0.2, z: 9.5, pequena: false, corFolha: 0x4caf50 },
    ],
    postes: [{ x: -87.1, y: 0.18, z: 3.2 }],
  }),
  // Posto de gasolina na esquina da rua da ponte (x = −90) com a rua z = 0.
  '0,4': quadra => ({
    construcoes: [
      { tipo: 'lojaDoPosto', x: -112, z: 7.4, rotacaoY: Math.PI, largura: 7, profundidade: 5, altura: 3.6, centrado: true },
      { tipo: 'coberturaDoPosto', x: -101, z: 7.2, rotacaoY: 0, largura: 9, profundidade: 6, altura: 4.9, centrado: true, semColisao: true, semOclusao: true },
      { tipo: 'totemDoPosto', x: -94.6, z: 3.4, rotacaoY: Math.PI, largura: 0.6, profundidade: 0.6, altura: 6.5, centrado: true },
      canteiro(-122, 5.2, 2.4, 1),
      canteiro(-126.5, 5.2, 2.4, 3),
    ],
    pisos: [{ x0: -107, x1: -95, z0: 3.6, z1: 10.8, cor: 0xc9ccd1 }],
    arvores: [
      { x: -120, y: 0.2, z: 9, pequena: false, corFolha: 0x4caf50 },
      { x: -128, y: 0.2, z: 9, pequena: false, corFolha: 0x5fbf4a },
      ...arbustosDeCalcada(quadra, { passo: 6 }).filter(a => a.x < -108),
    ],
    postes: [],
  }),
  // Mercado com estacionamento na frente, virado para a rua z = 0.
  '1,3': quadra => ({
    construcoes: [
      { tipo: 'mercado', x: -69, z: -14.3, rotacaoY: 0, largura: 18, profundidade: 7, altura: 5.2, centrado: true },
      { tipo: 'estacionamento', x: -69, z: -7.2, rotacaoY: 0, largura: 26, profundidade: 6.6, vagas: 8, numeros: true, centrado: true, semColisao: true, semOclusao: true },
      canteiro(-82.5, -14.3, 2.4, 0, Math.PI / 2),
      canteiro(-55.5, -14.3, 2.4, 2, Math.PI / 2),
    ],
    arvores: [
      ...arbustosDeCalcada(quadra, { passo: 7 }).filter(a => a.z < -10 || a.x < -83 || a.x > -55),
      { x: -84.5, y: 0.2, z: -6, pequena: false, corFolha: 0x5fbf4a },
      { x: -53.5, y: 0.2, z: -6, pequena: false, corFolha: 0x4caf50 },
    ],
    postes: [],
  }),
  // Escola com pátio, parquinho e mastro, virada para a rua z = −22.
  '1,2': quadra => ({
    construcoes: [
      { tipo: 'escola', x: -71, z: -37.5, rotacaoY: 0, largura: 16, profundidade: 8, altura: 9.8, centrado: true },
      { tipo: 'parquinho', x: -82, z: -30.6, rotacaoY: 0, largura: 7, profundidade: 4.6, altura: 2.4, centrado: true },
      { tipo: 'mastro', x: -58.5, z: -29, rotacaoY: 0, largura: 0.4, profundidade: 0.4, altura: 7, cor: 0x2fbf5a, centrado: true, semColisao: true, semOclusao: true },
      canteiro(-66, -30.2, 2.4, 1),
      canteiro(-76, -30.2, 2.4, 4),
    ],
    pisos: [{ x0: -78, x1: -64, z0: -33.5, z1: -25.6, cor: 0xe4ded3 }],
    arvores: [
      ...arbustosDeCalcada(quadra, { passo: 7 }),
      { x: -55, y: 0.2, z: -41, pequena: false, corFolha: 0x4caf50 },
      { x: -86, y: 0.2, z: -41, pequena: false, corFolha: 0x5fbf4a },
      { x: -55, y: 0.2, z: -35, pequena: false, corFolha: 0x6cc644 },
    ],
    postes: [],
  }),
  '0,2': quadraDeCasasDaVila(21),
  // Casas e a praça do cata-vento (marco da Vila das Flores, 10 m de altura).
  '0,3': (quadra, alvos) => {
    const base = quadraDeCasasDaVila(23)(quadra, alvos);
    const praca = { x0: -117, x1: -109, z0: -13.4, z1: -8.6 };
    const longeDaPraca = c => c.x < praca.x0 - 1.5 || c.x > praca.x1 + 1.5 || c.tipo !== 'canteiro';
    return {
      ...base,
      construcoes: [
        ...base.construcoes.filter(longeDaPraca),
        { tipo: 'cataVento', x: -113, z: -11, rotacaoY: 0, largura: 2.2, profundidade: 2.2, altura: 14, centrado: true },
        canteiro(-116, -9.6, 2.0, 0),
        canteiro(-110, -9.6, 2.0, 3),
        canteiro(-116, -12.4, 2.0, 5),
        canteiro(-110, -12.4, 2.0, 1),
      ],
      pisos: [{ ...praca, cor: 0xe4ded3 }],
    };
  },
};

// ---------------------------------------------------------------------------------------------
// Ajudantes de calçada e fileiras (C3 em diante)
// ---------------------------------------------------------------------------------------------

const especial = (tipo, x, z, campos = {}) => ({ tipo, x, z, rotacaoY: 0, centrado: true, ...campos });

/**
 * Postes e árvores pequenas na calçada (as grandes tampam o carro na câmera de trás): um poste
 * a cada `passoPoste` metros, arbustos no meio. `livre(x, z)` tira o que cair na frente de algo.
 */
function mobiliarioDeCalcada(quadra, { passo = 8, folhas = [0x4caf50, 0x5fbf4a], postes = true, livre = () => true } = {}) {
  const { calcada: c, ruas } = quadra;
  const arvores = [];
  const lista = [];
  let k = 0;
  const lado = (x, z) => {
    if (!livre(x, z)) return;
    k += 1;
    if (postes && k % 2 === 0) lista.push({ x: r2(x), y: 0.18, z: r2(z) });
    else arvores.push({ x: r2(x), y: 0.18, z: r2(z), pequena: true, corFolha: folhas[k % folhas.length] });
  };
  if (ruas.sul) for (let x = c.x0 + 3; x < c.x1 - 2; x += passo) lado(x, c.z1 - 0.7);
  if (ruas.norte) for (let x = c.x0 + 3; x < c.x1 - 2; x += passo) lado(x, c.z0 + 0.7);
  if (ruas.oeste) for (let z = c.z0 + 4; z < c.z1 - 2; z += passo) lado(c.x0 + 0.7, z);
  if (ruas.leste) for (let z = c.z0 + 4; z < c.z1 - 2; z += passo) lado(c.x1 - 0.7, z);
  return { arvores, postes: lista };
}

/** Árvores grandes num retângulo (miolo de quadra, praça, fundo de lote), em grade com sacudida. */
function bosque(ret, { passo = 6, semente = 1, folhas = [0x3f9e4f, 0x4caf50, 0x5fbf4a], pequenas = 0 } = {}) {
  const sorte = sorteador(semente);
  const lista = [];
  for (let x = ret.x0 + passo / 2; x < ret.x1; x += passo) {
    for (let z = ret.z0 + passo / 2; z < ret.z1; z += passo) {
      lista.push({
        x: r2(x + (sorte() - 0.5) * passo * 0.5),
        y: 0.2,
        z: r2(z + (sorte() - 0.5) * passo * 0.5),
        pequena: sorte() < pequenas,
        corFolha: folhas[Math.floor(sorte() * folhas.length)],
      });
    }
  }
  return lista;
}

/**
 * Fileira de prédios altos de frente para uma rua: `zFrente` é a linha da fachada, `virada`
 * 'sul' (rua ao sul, rotacaoY 0) ou 'norte' (rua ao norte, rotacaoY π).
 */
function fileiraDePredios(x0, x1, zFrente, virada, { semente = 1, cores, andares = [4, 8], fundo = [8, 10], vao = 1.6 } = {}) {
  const sorte = sorteador(semente);
  const lista = [];
  let x = x0;
  while (x < x1 - 6) {
    const largura = Math.min(r2(7 + Math.floor(sorte() * 4)), r2(x1 - x));
    const profundidade = fundo[0] + Math.floor(sorte() * (fundo[1] - fundo[0] + 1));
    const nAndares = andares[0] + Math.floor(sorte() * (andares[1] - andares[0] + 1));
    const z = virada === 'sul' ? zFrente - profundidade / 2 : zFrente + profundidade / 2;
    lista.push(especial('predioAlto', r2(x + largura / 2), r2(z), {
      rotacaoY: virada === 'sul' ? 0 : Math.PI,
      largura,
      profundidade,
      andares: nAndares,
      altura: 3 * (nAndares + 1) + 0.6,
      cor: cores[Math.floor(sorte() * cores.length)],
    }));
    x += largura + vao;
  }
  return lista;
}

// ---------------------------------------------------------------------------------------------
// Porto e Fábricas (C3): x 48..132, z −48..12
// ---------------------------------------------------------------------------------------------

const PATIO = 0xc9ccd1;

const CONTEUDO_DO_PORTO = {
  // Usina de concreto (casa da betoneira): dois silos, esteira e escritório.
  '6,2': quadra => ({
    construcoes: [
      especial('siloDeConcreto', 60, -36, { largura: 5.4, profundidade: 5.4, raio: 2.6, altura: 15 }),
      especial('siloDeConcreto', 67, -36, { largura: 5.4, profundidade: 5.4, raio: 2.6, altura: 15 }),
      especial('esteira', 63.5, -30.5, { largura: 1.2, profundidade: 6, comprimento: 6, alturaFim: 8, semColisao: true, semOclusao: true }),
      especial('galpao', 79, -36, { largura: 12, profundidade: 9, cor: 0xe4e0d6, corFaixa: 0xff8a1f, altura: 6.6 }),
      especial('escritorio', 79, -28.6, { largura: 7, profundidade: 4, corFaixa: 0xff8a1f, altura: 5.2, placa: { texto: 'Usina', cores: { borda: '#ff8a1f', cor: '#c4610f' } } }),
    ],
    pisos: [{ x0: 51.6, x1: 86.4, z0: -44.4, z1: -25.6, cor: PATIO }],
    ...mobiliarioDeCalcada(quadra, { livre: (x, z) => !(z > -27 && x > 74 && x < 84) }),
  }),
  // Depósito de combustível (casa do caminhão-tanque): três tanques e escritório.
  '7,2': quadra => ({
    construcoes: [
      especial('tanqueDeCombustivel', 102, -37.5, { largura: 8.2, profundidade: 8.2, raio: 4, altura: 7.6 }),
      especial('tanqueDeCombustivel', 113, -37.5, { largura: 8.2, profundidade: 8.2, raio: 4, altura: 7.6 }),
      especial('tanqueDeCombustivel', 124, -37.5, { largura: 8.2, profundidade: 8.2, raio: 4, altura: 7.6 }),
      especial('escritorio', 103, -28.6, { largura: 7, profundidade: 4, corFaixa: 0xe8333a, altura: 5.2, placa: { texto: 'Combustível', cores: { borda: '#e8333a', cor: '#c8202a' } } }),
    ],
    pisos: [{ x0: 93.6, x1: 132, z0: -44.4, z1: -25.6, cor: PATIO }],
    ...mobiliarioDeCalcada(quadra, { livre: (x, z) => !(z > -27 && x > 98 && x < 108) }),
  }),
  // Fábrica com a chaminé listrada (marco do Porto, 18 m).
  '6,3': quadra => ({
    construcoes: [
      especial('fabrica', 68, -11, { largura: 20, profundidade: 10, altura: 8.6, alturaChamine: 18 }),
    ],
    pisos: [{ x0: 51.6, x1: 86.4, z0: -18.4, z1: -3.6, cor: PATIO }],
    arvores: bosque({ x0: 52, x1: 57, z0: -17, z1: -5 }, { passo: 5, semente: 3 }),
    postes: mobiliarioDeCalcada(quadra).postes,
  }),
  // Galpões.
  '7,3': quadra => ({
    construcoes: [
      especial('galpao', 103, -11.5, { largura: 14, profundidade: 9, cor: 0xd9dee5, corFaixa: 0x4f86c6, altura: 6.8 }),
      especial('galpao', 121, -11.5, { largura: 14, profundidade: 9, cor: 0xe5e0d6, corFaixa: 0x2fbf5a, altura: 6.8 }),
    ],
    pisos: [{ x0: 93.6, x1: 132, z0: -18.4, z1: -3.6, cor: PATIO }],
    ...mobiliarioDeCalcada(quadra),
  }),
  // Cais na beira do rio: contêineres.
  '6,4': () => ({
    construcoes: [
      especial('conteineres', 58, 7.2, { largura: 6.2, profundidade: 5.2, colunas: 2, andares: 2, semente: 0, altura: 5.4 }),
      especial('conteineres', 66, 7.2, { largura: 6.2, profundidade: 5.2, colunas: 2, andares: 3, semente: 2, altura: 8 }),
      especial('conteineres', 80, 7.2, { largura: 6.2, profundidade: 5.2, colunas: 2, andares: 2, semente: 4, altura: 5.4 }),
    ],
    pisos: [{ x0: 51.6, x1: 86.4, z0: 3.6, z1: 10.8, cor: PATIO }],
    arvores: [],
    postes: [{ x: 73, y: 0.18, z: 2.9 }],
  }),
  // Guindaste do cais (outro marco, 18 m) e o barco de carga no rio.
  '7,4': () => ({
    construcoes: [
      especial('guindaste', 112, 7.6, { largura: 3.4, profundidade: 3.4, altura: 22, braco: 12 }),
      especial('barco', 112, 14.6, { y: -0.3, largura: 14, profundidade: 3.8, comprimento: 12, cor: 0x2f80ed, semColisao: true, semOclusao: true, naAgua: true }),
      especial('conteineres', 100, 7.2, { largura: 6.2, profundidade: 5.2, colunas: 2, andares: 2, semente: 1, altura: 5.4 }),
      especial('conteineres', 124, 7.2, { largura: 6.2, profundidade: 5.2, colunas: 2, andares: 3, semente: 3, altura: 8 }),
    ],
    pisos: [{ x0: 93.6, x1: 132, z0: 3.6, z1: 10.8, cor: PATIO }],
    arvores: [],
    postes: [{ x: 106, y: 0.18, z: 2.9 }, { x: 118, y: 0.18, z: 2.9 }],
  }),
};

// ---------------------------------------------------------------------------------------------
// Centro Alto (C3): x −48..48, z −132..−48
// ---------------------------------------------------------------------------------------------

const CORES_ALTAS = [0x9fd0e8, 0xc9b6e4, 0xf4b183, 0xa8d8a0, 0xf7d774, 0xd9dee5, 0xffd1e3];
const PRACA = 0xe4ded3;

const CONTEUDO_DO_CENTRO_ALTO = {
  // Praça com a torre do relógio (marco, 16 m) e o chafariz.
  '3,1': quadra => ({
    construcoes: [
      especial('torreDoRelogio', -11, -73, { largura: 4.6, profundidade: 4.6, altura: 24, lado: 3.4 }),
      especial('chafariz', -11, -60.5, { largura: 6, profundidade: 6, raio: 3, altura: 3.6 }),
      especial('banco', -15.5, -60.5, { largura: 1.8, profundidade: 0.5, rotacaoY: Math.PI / 2, semColisao: true, semOclusao: true }),
      especial('banco', -6.5, -60.5, { largura: 1.8, profundidade: 0.5, rotacaoY: -Math.PI / 2, semColisao: true, semOclusao: true }),
      especial('banco', -11, -66, { largura: 1.8, profundidade: 0.5, rotacaoY: Math.PI, semColisao: true, semOclusao: true }),
      canteiro(-15, -79, 2.4, 0), canteiro(-7, -79, 2.4, 3), canteiro(-15, -54.5, 2.4, 1), canteiro(-7, -54.5, 2.4, 4),
    ],
    pisos: [{ x0: -18.4, x1: -3.6, z0: -86.4, z1: -51.6, cor: PRACA }],
    arvores: [
      ...[-84, -67, -52].flatMap(z => [{ x: -17, y: 0.2, z, pequena: false, corFolha: 0x3f9e4f }, { x: -5, y: 0.2, z, pequena: false, corFolha: 0x4caf50 }]),
    ],
    postes: [{ x: -11, y: 0.18, z: -52.3 }, { x: -11, y: 0.18, z: -85.7 }],
  }),
  // Quartel dos bombeiros (casa do caminhão de bombeiros) e prédios atrás.
  '4,1': quadra => ({
    construcoes: [
      especial('quartel', 11, -58, { largura: 14.6, profundidade: 9, altura: 11.4, heliponto: true }),
      ...fileiraDePredios(3.6, 18.4, -86.4, 'norte', { semente: 41, cores: CORES_ALTAS }),
    ],
    pisos: [{ x0: 3.6, x1: 18.4, z0: -53.5, z1: -51.6, cor: PATIO }],
    ...mobiliarioDeCalcada(quadra, { livre: (x, z) => !(z > -52 && x > 3 && x < 19) }),
  }),
  // Delegacia (casa do carro de polícia) e prédios atrás.
  '2,1': quadra => ({
    construcoes: [
      especial('delegacia', -35, -58, { largura: 14, profundidade: 9, altura: 8 }),
      ...fileiraDePredios(-44.4, -25.6, -86.4, 'norte', { semente: 43, cores: CORES_ALTAS }),
    ],
    pisos: [],
    ...mobiliarioDeCalcada(quadra, { livre: (x, z) => !(z > -52 && x > -38 && x < -32) }),
  }),
  '5,1': quadra => ({
    construcoes: [
      ...fileiraDePredios(25.6, 44.4, -51.6, 'sul', { semente: 45, cores: CORES_ALTAS }),
      ...fileiraDePredios(25.6, 44.4, -86.4, 'norte', { semente: 47, cores: CORES_ALTAS }),
    ],
    ...mobiliarioDeCalcada(quadra),
  }),
  // Fileira norte, de frente para a rua z = −90; atrás, um bosque até a beira do mapa.
  '2,0': quadra => ({
    construcoes: fileiraDePredios(-44.4, -25.6, -93.6, 'sul', { semente: 51, cores: CORES_ALTAS }),
    arvores: [...bosque({ x0: -44, x1: -26, z0: -131, z1: -108 }, { semente: 52 }), ...mobiliarioDeCalcada(quadra).arvores],
    postes: mobiliarioDeCalcada(quadra).postes,
  }),
  '3,0': quadra => ({
    construcoes: fileiraDePredios(-18.4, -3.6, -93.6, 'sul', { semente: 53, cores: CORES_ALTAS }),
    arvores: [...bosque({ x0: -18, x1: -4, z0: -131, z1: -108 }, { semente: 54 }), ...mobiliarioDeCalcada(quadra).arvores],
    postes: mobiliarioDeCalcada(quadra).postes,
  }),
  '4,0': quadra => ({
    construcoes: fileiraDePredios(3.6, 18.4, -93.6, 'sul', { semente: 55, cores: CORES_ALTAS }),
    arvores: [...bosque({ x0: 4, x1: 18, z0: -131, z1: -108 }, { semente: 56 }), ...mobiliarioDeCalcada(quadra).arvores],
    postes: mobiliarioDeCalcada(quadra).postes,
  }),
  // O prédio mais alto, com o H no telhado (heliponto da Fase E).
  '5,0': quadra => ({
    construcoes: [
      especial('predioAlto', 35, -102, { largura: 14, profundidade: 14, andares: 8, altura: 27.6, cor: 0x9fd0e8, heliponto: true }),
    ],
    arvores: [...bosque({ x0: 26, x1: 44, z0: -131, z1: -112 }, { semente: 58 }), ...mobiliarioDeCalcada(quadra).arvores],
    postes: mobiliarioDeCalcada(quadra).postes,
  }),
};

// ---------------------------------------------------------------------------------------------
// Feira (C4): x −132..−48, z −132..−48
// ---------------------------------------------------------------------------------------------

const CONTEUDO_DA_FEIRA = {
  // Estádio, de frente para a rua z = −90.
  '0,0': quadra => {
    // Nada de poste nem árvore na calçada em frente ao pátio: o carro entra por ali nas vagas.
    const calcada = mobiliarioDeCalcada(quadra, { livre: x => x > -96 || x < -128 });
    return {
      construcoes: [
        especial('estadio', -113, -111, { largura: 30, profundidade: 24, altura: 17.1 }),
        // P20, D3: estacionamento com figuras no pátio do estádio (missão “estacionar”).
        {
          tipo: 'estacionamento', x: -113, z: -96.35, rotacaoY: 0, largura: 18, profundidade: 5.3, vagas: 5,
          figuras: ['circulo', 'triangulo', 'quadrado', 'estrela', 'coracao'],
          centrado: true, semColisao: true, semOclusao: true,
        },
      ],
      pisos: [{ x0: -130, x1: -96, z0: -100, z1: -93.6, cor: PRACA }],
      arvores: [
        ...bosque({ x0: -131, x1: -95, z0: -131, z1: -125 }, { passo: 6, semente: 61 }),
        ...calcada.arvores,
      ],
      postes: calcada.postes,
    };
  },
  // Praça da roda-gigante (marco da Feira), de frente para a rua z = −48.
  '0,1': quadra => ({
    construcoes: [
      especial('rodaGigante', -113, -69, { largura: 17.4, profundidade: 3.6, raio: 8, altura: 19 }),
      especial('banco', -122, -58, { largura: 1.8, profundidade: 0.5, rotacaoY: Math.PI, semColisao: true, semOclusao: true }),
      especial('banco', -104, -58, { largura: 1.8, profundidade: 0.5, rotacaoY: Math.PI, semColisao: true, semOclusao: true }),
      especial('barraca', -124, -78, { largura: 3, profundidade: 2.2, cor: 0, altura: 2.6 }),
      especial('barraca', -102, -78, { largura: 3, profundidade: 2.2, cor: 2, altura: 2.6 }),
      canteiro(-118, -56, 2.4, 0), canteiro(-108, -56, 2.4, 3),
    ],
    pisos: [{ x0: -128, x1: -98, z0: -84, z1: -53, cor: PRACA }],
    arvores: mobiliarioDeCalcada(quadra, { livre: (x, z) => z < -86 || z > -52 || x > -96 }).arvores,
    postes: mobiliarioDeCalcada(quadra).postes,
  }),
  // A feira: duas fileiras de barracas com o corredor no meio.
  '1,1': quadra => ({
    construcoes: [
      ...[-81, -75, -69, -63, -57].map((x, k) => especial('barraca', x, -74.5, { largura: 3.6, profundidade: 2.4, cor: k, altura: 2.6 })),
      ...[-81, -75, -69, -63, -57].map((x, k) => especial('barraca', x, -63.5, { largura: 3.6, profundidade: 2.4, cor: k + 2, rotacaoY: Math.PI, altura: 2.6 })),
    ],
    pisos: [{ x0: -85, x1: -53, z0: -78, z1: -60, cor: PRACA }],
    arvores: [
      ...bosque({ x0: -85, x1: -53, z0: -86, z1: -80 }, { passo: 6, semente: 63 }),
      ...mobiliarioDeCalcada(quadra).arvores,
    ],
    postes: mobiliarioDeCalcada(quadra).postes,
  }),
  // Sorveteria drive-thru (a janela fica do lado leste, na pista do carro).
  '1,0': quadra => ({
    construcoes: [
      especial('sorveteria', -71, -100, { largura: 9, profundidade: 6, altura: 10.2 }),
      canteiro(-78, -95.4, 2.4, 1), canteiro(-82.5, -95.4, 2.4, 4),
    ],
    pisos: [{ x0: -64.2, x1: -60.2, z0: -106, z1: -93.6, cor: PATIO }],
    arvores: [
      ...bosque({ x0: -86, x1: -52, z0: -131, z1: -109 }, { semente: 65 }),
      ...mobiliarioDeCalcada(quadra, { livre: (x, z) => !(z > -94 && x > -65 && x < -59) }).arvores,
    ],
    postes: mobiliarioDeCalcada(quadra).postes,
  }),
};

// ---------------------------------------------------------------------------------------------
// Sítio do Vovô (C4): x 48..132, z −132..−48 — estradas de terra, sem calçada
// ---------------------------------------------------------------------------------------------

const FOLHAS_DO_SITIO = [0x3f9e4f, 0x4caf50, 0x5fbf4a, 0x6cc644];

const CONTEUDO_DO_SITIO = {
  // Casa do vovô e a caixa-d'água alta (marco do Sítio), de frente para a rua z = −48.
  '7,1': () => ({
    semCalcada: true,
    construcoes: [
      // Casa comum: (x, z) é o meio da fachada, de frente para a rua; o fundo vai para −z.
      { tipo: 'casa', x: 106, z: -55, rotacaoY: 0, largura: 7, profundidade: 6, corParede: 0xfff3d6, corTelhado: 0xc0392b, chamine: true },
      especial('caixaDaguaAlta', 122, -74, { largura: 4, profundidade: 4, altura: 16.2 }),
      especial('galinheiro', 96.5, -64, { largura: 3, profundidade: 2.4, altura: 2.1 }),
    ],
    pisos: [{ x0: 104.5, x1: 107.5, z0: -55, z1: -51.6, cor: 0xb98a5a }],
    arvores: bosque({ x0: 94, x1: 131, z0: -86, z1: -79 }, { passo: 6, semente: 71, folhas: FOLHAS_DO_SITIO }),
    postes: [],
  }),
  // Celeiro vermelho e o pasto das vacas.
  '6,1': () => ({
    semCalcada: true,
    construcoes: [
      especial('celeiro', 63, -66, { largura: 12, profundidade: 10, altura: 8.4 }),
      especial('cercaDeMadeira', 78.5, -70, { largura: 13, profundidade: 26, porteira: 3, altura: 1.2 }),
      especial('vaca', 76, -76, { largura: 1.8, profundidade: 1, rotacaoY: 0.6, semColisao: true, semOclusao: true }),
      especial('vaca', 81, -68, { largura: 1.8, profundidade: 1, rotacaoY: 2.4, semColisao: true, semOclusao: true }),
      especial('vaca', 77, -62, { largura: 1.8, profundidade: 1, rotacaoY: -0.9, semColisao: true, semOclusao: true }),
    ],
    pisos: [{ x0: 60, x1: 66, z0: -61, z1: -51.6, cor: 0xb98a5a }],
    arvores: bosque({ x0: 52, x1: 71, z0: -86, z1: -76 }, { passo: 6, semente: 73, folhas: FOLHAS_DO_SITIO }),
    postes: [],
  }),
  // Plantação e o trator.
  '6,0': () => ({
    semCalcada: true,
    construcoes: [
      especial('plantacao', 63, -112, { largura: 20, profundidade: 14, fileiras: 6, altura: 0.8, semColisao: true, semOclusao: true }),
      especial('plantacao', 63, -124.5, { largura: 20, profundidade: 7, fileiras: 3, abobora: true, altura: 0.8, semColisao: true, semOclusao: true }),
      especial('trator', 80, -101, { largura: 3.4, profundidade: 2.4, rotacaoY: Math.PI / 2, altura: 2.8 }),
    ],
    arvores: bosque({ x0: 76, x1: 86, z0: -131, z1: -108 }, { passo: 6, semente: 75, folhas: FOLHAS_DO_SITIO }),
    postes: [],
  }),
  // Laguinho dos patos e o galinheiro.
  '7,0': () => ({
    semCalcada: true,
    construcoes: [
      especial('laguinho', 114, -114, { largura: 18, profundidade: 12, altura: 1.4 }),
      especial('galinheiro', 100, -100, { largura: 3, profundidade: 2.4, altura: 2.1 }),
    ],
    arvores: [
      ...bosque({ x0: 94, x1: 131, z0: -131, z1: -124 }, { passo: 6, semente: 77, folhas: FOLHAS_DO_SITIO }),
      ...bosque({ x0: 124, x1: 131, z0: -122, z1: -96 }, { passo: 6, semente: 78, folhas: FOLHAS_DO_SITIO }),
    ],
    postes: [],
  }),
};

// ---------------------------------------------------------------------------------------------
// Ao sul do rio (C4): Aeroportinho, Praia do Lago e a mata atrás do parque
// ---------------------------------------------------------------------------------------------

const PISTA = 0x3d434c;
const AREIA = 0xf3dfa2;

const AEROPORTINHO = {
  id: 'aeroporto',
  construcoes: [
    especial('terminal', -104, 38, { largura: 16, profundidade: 8, rotacaoY: Math.PI, altura: 5.6 }),
    especial('torreDeControle', -82, 38.5, { largura: 5, profundidade: 5, altura: 18 }),
    especial('galpao', -64, 39.5, { largura: 12, profundidade: 9, rotacaoY: Math.PI, cor: 0xe4e8ee, corFaixa: 0x2f80ed, altura: 6.8 }),
    especial('pista', -90, 56, { largura: 76, profundidade: 10, altura: 0.1, semColisao: true, semOclusao: true }),
    especial('helipontoNoChao', -122, 40, { largura: 8.6, profundidade: 8.6, raio: 4, altura: 0.2, semColisao: true, semOclusao: true, idHeliponto: 'heliporto', nomeHeliponto: 'o heliporto' }),
    especial('aviao', -94, 46.5, { largura: 8.2, profundidade: 8, altura: 2.9 }),
    especial('aviao', -68, 47, { largura: 8.2, profundidade: 8, rotacaoY: Math.PI, cor: 0xfff3d6, corFaixa: 0x2f80ed, altura: 2.9 }),
    especial('biruta', -54, 46, { largura: 0.4, profundidade: 0.4, altura: 5.2, semColisao: true, semOclusao: true }),
  ],
  pisos: [
    { x0: -113, x1: -95, z0: 32.4, z1: 34, cor: PATIO },
    { x0: -100, x1: -60, z0: 42.5, z1: 51, cor: PISTA },
  ],
  arvores: [
    ...bosque({ x0: -131, x1: -95, z0: 18, z1: 26 }, { passo: 7, semente: 81 }),
    ...bosque({ x0: -86, x1: -50, z0: 18, z1: 26 }, { passo: 7, semente: 82 }),
    ...bosque({ x0: -131, x1: -50, z0: 63, z1: 69 }, { passo: 7, semente: 83 }),
  ],
  postes: [{ x: -114, y: 0.18, z: 33.2 }, { x: -94, y: 0.18, z: 33.2 }],
};

const PRAIA_DO_LAGO = {
  id: 'praia',
  construcoes: [
    especial('farol', 124, 38.5, { largura: 5.2, profundidade: 5.2, altura: 17.4 }),
    especial('pier', 100, 50, { largura: 3, profundidade: 16, altura: 0.5, semColisao: true, semOclusao: true, naAgua: true }),
    especial('quiosque', 66, 37.5, { largura: 4, profundidade: 4, altura: 4.3 }),
    ...[[76, 39, 0], [84, 38.5, 1], [92, 39.5, 2], [108, 38.5, 0], [116, 39.5, 1]].map(([x, z, cor]) =>
      especial('guardaSol', x, z, { largura: 2.8, profundidade: 2.8, cor, altura: 2.6, semColisao: true, semOclusao: true })),
    especial('barcoAVela', 84, 58, { y: 0.05, largura: 3.2, profundidade: 1.2, altura: 4, semColisao: true, semOclusao: true, naAgua: true }),
    especial('barcoAVela', 118, 66, { y: 0.05, largura: 3.2, profundidade: 1.2, rotacaoY: 2.2, cor: 0x2f80ed, altura: 4, semColisao: true, semOclusao: true, naAgua: true }),
    ...[[54, 36, 0], [58, 40.5, 1.3], [104, 36, 2.1], [130, 41, 0.6], [96, 41, 1.7]].map(([x, z, giro]) =>
      especial('coqueiro', x, z, { largura: 0.6, profundidade: 0.6, giro, altura: 6.6 })),
  ],
  pisos: [{ x0: 48, x1: 132, z0: 34, z1: 42, cor: AREIA }],
  arvores: [
    ...bosque({ x0: 50, x1: 85, z0: 18, z1: 26 }, { passo: 7, semente: 85 }),
    ...bosque({ x0: 95, x1: 131, z0: 18, z1: 26 }, { passo: 7, semente: 86 }),
  ],
  postes: [{ x: 70, y: 0.18, z: 33.2 }, { x: 110, y: 0.18, z: 33.2 }],
};

/** Atrás do parque: só mata (dá para ver de cima do Aeroportinho e da Praia). */
const MATA_ATRAS_DO_PARQUE = {
  id: 'mata',
  construcoes: [],
  pisos: [],
  arvores: bosque({ x0: -42, x1: 42, z0: 47, z1: 69 }, { passo: 7, semente: 87 }),
  postes: [],
};

/**
 * Heliponto no gramado do Parque do Dino (P20, E2), no canto livre do leste do parque, longe das
 * brincadeiras e das árvores: só o helicóptero chega nele (o parque é cercado).
 */
const HELIPONTO_DO_PARQUE = {
  id: 'heliponto-parque',
  construcoes: [
    especial('helipontoNoChao', 32, 28, { largura: 8.6, profundidade: 8.6, raio: 3.6, altura: 0.2, semColisao: true, semOclusao: true, idHeliponto: 'parque', nomeHeliponto: 'o Parque do Dino' }),
  ],
  pisos: [],
  arvores: [],
  postes: [],
};

/** Marco de cada bairro (o que se vê de longe; o minimapa usa). */
export const MARCOS = Object.freeze({
  vila: Object.freeze({ tipo: 'cataVento', nome: 'cata-vento', x: -113, z: -11 }),
  porto: Object.freeze({ tipo: 'guindaste', nome: 'guindaste', x: 112, z: 7.6 }),
  centroAlto: Object.freeze({ tipo: 'torreDoRelogio', nome: 'torre do relógio', x: -11, z: -73 }),
  feira: Object.freeze({ tipo: 'rodaGigante', nome: 'roda-gigante', x: -113, z: -69 }),
  sitio: Object.freeze({ tipo: 'caixaDaguaAlta', nome: 'caixa-d’água', x: 122, z: -74 }),
  aeroporto: Object.freeze({ tipo: 'torreDeControle', nome: 'torre de controle', x: -82, z: 38.5 }),
  praia: Object.freeze({ tipo: 'farol', nome: 'farol', x: 124, z: 38.5 }),
});

/**
 * Casas dos veículos (Fase F troca o veículo nelas): onde fica cada uma e o veículo de lá.
 * A do carrinho é a garagem do Parque; a da ambulância, o hospital do Centro.
 */
export const CASAS_DOS_VEICULOS = Object.freeze({
  // (x, z): onde o veículo para, 1,5 m na frente da porta; `rua`: o eixo da rua em frente.
  bombeiros: Object.freeze({ lugar: 'quartel', x: 11, z: -52, rua: Object.freeze({ x: 11, z: -48 }) }),
  policia: Object.freeze({ lugar: 'delegacia', x: -35, z: -52, rua: Object.freeze({ x: -35, z: -48 }) }),
  betoneira: Object.freeze({ lugar: 'usina', x: 79, z: -25.1, rua: Object.freeze({ x: 79, z: -22 }) }),
  caminhaoTanque: Object.freeze({ lugar: 'deposito', x: 103, z: -25.1, rua: Object.freeze({ x: 103, z: -22 }) }),
});

/** Conteúdo próprio por chave de quadra: `(quadra, alvos, area) => { construcoes, arvores, postes, pisos }`. */
export const CONTEUDO_DAS_QUADRAS = Object.freeze({
  ...CONTEUDO_DA_VILA,
  ...CONTEUDO_DO_PORTO,
  ...CONTEUDO_DO_CENTRO_ALTO,
  ...CONTEUDO_DA_FEIRA,
  ...CONTEUDO_DO_SITIO,
});

/** Lagos (água sólida): a Praia do Lago. */
export const LAGOS_DA_CIDADE_GRANDE = Object.freeze([
  Object.freeze({ id: 'lago-da-praia', x0: 50, x1: 152, z0: 44, z1: 90 }),
]);

/** Áreas fora da grade de quadras (ao sul do rio). */
export const EXTRAS_DA_CIDADE_GRANDE = Object.freeze([AEROPORTINHO, PRAIA_DO_LAGO, MATA_ATRAS_DO_PARQUE, HELIPONTO_DO_PARQUE]);

export { CORES_PADRAO };
