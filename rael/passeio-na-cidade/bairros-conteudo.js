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
      { tipo: 'estacionamento', x: -69, z: -7.2, rotacaoY: 0, largura: 26, profundidade: 6.6, vagas: 8, centrado: true, semColisao: true, semOclusao: true },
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

/** Marco de cada bairro (o que se vê de longe; o minimapa usa). */
export const MARCOS = Object.freeze({
  vila: Object.freeze({ tipo: 'cataVento', nome: 'cata-vento', x: -113, z: -11 }),
});

/** Conteúdo próprio por chave de quadra: `(quadra, alvos, area) => { construcoes, arvores, postes, pisos }`. */
export const CONTEUDO_DAS_QUADRAS = Object.freeze({
  ...CONTEUDO_DA_VILA,
});

/** Lagos (água sólida): a Praia do Lago. */
export const LAGOS_DA_CIDADE_GRANDE = Object.freeze([
  Object.freeze({ id: 'lago-da-praia', x0: 50, x1: 152, z0: 44, z1: 90 }),
]);

/** Áreas fora da grade de quadras (ao sul do rio). */
export const EXTRAS_DA_CIDADE_GRANDE = Object.freeze([]);

export { CORES_PADRAO };
