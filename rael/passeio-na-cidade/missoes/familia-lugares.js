/**
 * missoes/familia-lugares.js — os lugares do Dia da família (P20, Fase D), tirados das
 * construções da Cidade Grande: a bomba do posto, as vagas do mercado e do estádio, a escola, o
 * terminal do Aeroportinho e o guichê do drive-thru da sorveteria.
 *
 * Cada lugar é um alvo de missão: `parada` e `aresta` ficam na rua em frente (para a seta-guia,
 * o minimapa e o sorteio); os que ficam fora da rua têm também `anel` (meio do anel no chão),
 * `raioAnel` e `poses` (onde o encaixe deixa o carro, escolhida pelo rumo dele).
 *
 * Módulo puro: sem three e sem DOM.
 */
import { MAPA } from '../mapa.js';
import { projetarNaArestaMaisPerto } from '../navegacao.js';

/** Meio comprimento do carro da família no mundo (igual a `frente` do catálogo). */
const MEIO_CARRO = 1.86;

/** Figuras das vagas do estádio, na ordem do oeste para o leste. */
export const FIGURAS_DAS_VAGAS = Object.freeze([
  Object.freeze({ id: 'circulo', nome: 'círculo', artigo: 'do', cor: '#e8333a', corHex: 0xe8333a }),
  Object.freeze({ id: 'triangulo', nome: 'triângulo', artigo: 'do', cor: '#2f80ed', corHex: 0x2f80ed }),
  Object.freeze({ id: 'quadrado', nome: 'quadrado', artigo: 'do', cor: '#2fbf5a', corHex: 0x2fbf5a }),
  Object.freeze({ id: 'estrela', nome: 'estrela', artigo: 'da', cor: '#f2b705', corHex: 0xf2b705 }),
  Object.freeze({ id: 'coracao', nome: 'coração', artigo: 'do', cor: '#ff6fa8', corHex: 0xff6fa8 }),
]);

const FIGURA_POR_ID = new Map(FIGURAS_DAS_VAGAS.map(f => [f.id, f]));

export function figuraDaVaga(id) {
  return FIGURA_POR_ID.get(id) || null;
}

function naRua(x, z, mapa) {
  const proj = projetarNaArestaMaisPerto(x, z, mapa);
  if (!proj) return null;
  return {
    parada: Object.freeze({ x: proj.ponto.x, z: proj.ponto.z }),
    aresta: Object.freeze([...proj.aresta]),
  };
}

/** Ponto na frente de uma construção centrada (rotacaoY 0 → frente para +z; π → para −z). */
function frenteDe(c, afastar = 0) {
  const sen = Math.sin(c.rotacaoY || 0);
  const cos = Math.cos(c.rotacaoY || 0);
  const meio = Math.abs(sen) > Math.abs(cos) ? (c.largura || 0) / 2 : (c.profundidade || 0) / 2;
  return { x: c.x + sen * (meio + afastar), z: c.z + cos * (meio + afastar) };
}

function congelarAlvo(alvo) {
  return Object.freeze({
    ...alvo,
    ...(alvo.anel ? { anel: Object.freeze({ ...alvo.anel }) } : {}),
    ...(alvo.poses ? { poses: Object.freeze(alvo.poses.map(p => Object.freeze({ ...p }))) } : {}),
  });
}

/**
 * Vagas de um estacionamento (`tipo: 'estacionamento'`, rotacaoY 0: a rua fica ao sul e as vagas
 * no lado de trás, ao norte). O carro entra de frente, com o bico para o norte.
 */
function vagasDoEstacionamento(est, mapa, { prefixo, figuras = null }) {
  const n = est.vagas || 8;
  const passo = est.largura / n;
  const fundo = est.z - est.profundidade / 2;
  const meioDaVaga = fundo + (est.profundidade * 0.55) / 2;
  const zCarro = fundo + 0.12 + MEIO_CARRO;
  const rua = naRua(est.x, est.z + est.profundidade / 2 + 3, mapa);
  if (!rua) return [];
  const lista = [];
  for (let k = 0; k < n; k += 1) {
    const x = est.x - est.largura / 2 + (k + 0.5) * passo;
    const figura = figuras ? figuras[k] : null;
    lista.push(congelarAlvo({
      id: `vaga-${prefixo}-${k + 1}`,
      tipo: 'vaga',
      estacionamento: prefixo,
      numero: k + 1,
      ...(figura ? { figura } : {}),
      x,
      z: meioDaVaga,
      parada: Object.freeze({ x, z: rua.parada.z }),
      aresta: rua.aresta,
      anel: { x, z: meioDaVaga },
      raioAnel: Math.min(1.6, passo * 0.48),
      // Vale o bico do carro no anel: assim que a frente entra na vaga, o encaixe termina.
      usarFrente: true,
      poses: [{ x, z: zCarro, rumo: 0 }],
    }));
  }
  return lista;
}

const CACHE = new WeakMap();

/**
 * Os lugares do Dia da família no mapa (montados uma vez por mapa). Um lugar que não existe no
 * mapa (a cidade de hoje não tem posto, mercado…) fica `null` ou lista vazia.
 */
export function lugaresDaFamilia(mapa = MAPA) {
  if (CACHE.has(mapa)) return CACHE.get(mapa);
  const construcoes = mapa?.construcoes || [];
  const achar = tipo => construcoes.find(c => c.tipo === tipo) || null;

  // Posto: o meio da ilha das bombas fica no meio da cobertura. O carro para do lado da ilha,
  // com a bomba à direita (a tampa do tanque é do lado direito): indo para o leste, ao norte da
  // ilha; indo para o oeste, ao sul dela.
  let posto = null;
  const cobertura = achar('coberturaDoPosto');
  if (cobertura) {
    const rua = naRua(cobertura.x, cobertura.z - cobertura.profundidade / 2 - 2, mapa);
    if (rua) {
      posto = congelarAlvo({
        id: 'posto',
        tipo: 'posto',
        x: cobertura.x,
        z: cobertura.z,
        ...rua,
        anel: { x: cobertura.x, z: cobertura.z },
        raioAnel: 3.4,
        escolherPose: 'perto',
        poses: [
          { x: cobertura.x, z: cobertura.z - 2.1, rumo: -Math.PI / 2 },
          { x: cobertura.x, z: cobertura.z + 2.1, rumo: Math.PI / 2 },
        ],
        // Onde fica cada bomba (a mangueira sai dela até a tampa do tanque).
        bombas: Object.freeze([
          Object.freeze({ x: cobertura.x - cobertura.largura * 0.14, z: cobertura.z }),
          Object.freeze({ x: cobertura.x + cobertura.largura * 0.14, z: cobertura.z }),
        ]),
      });
    }
  }

  const estacionamentos = construcoes.filter(c => c.tipo === 'estacionamento');
  const doMercado = estacionamentos.find(e => !e.figuras) || null;
  const doEstadio = estacionamentos.find(e => Array.isArray(e.figuras)) || null;
  const vagasDoMercado = doMercado ? vagasDoEstacionamento(doMercado, mapa, { prefixo: 'mercado' }) : [];
  const vagasComFigura = doEstadio
    ? vagasDoEstacionamento(doEstadio, mapa, { prefixo: 'estadio', figuras: doEstadio.figuras })
    : [];

  const alvoNaFrente = (c, id, tipo, afastarCalcada = 1.5) => {
    if (!c) return null;
    const frente = frenteDe(c, 3.5);
    const rua = naRua(frente.x, frente.z, mapa);
    if (!rua) return null;
    const calcada = frenteDe(c, afastarCalcada);
    return congelarAlvo({ id, tipo, x: c.x, z: c.z, ...rua, calcada: Object.freeze(calcada) });
  };
  const escola = alvoNaFrente(achar('escola'), 'escola', 'escola', 2.2);
  const terminal = alvoNaFrente(achar('terminal'), 'terminal', 'terminal', 1.2);

  // Drive-thru: a janelinha fica na parede leste da sorveteria; o carro para na pista com a
  // janela do motorista (lado esquerdo) virada para ela, indo para o norte, ou com o lado
  // direito, indo para o sul.
  let sorveteria = null;
  const sorv = achar('sorveteria');
  if (sorv) {
    const xJanela = sorv.x + sorv.largura / 2;
    const xCarro = xJanela + 1.95;
    const rua = naRua(xCarro + 2, sorv.z + sorv.profundidade / 2 + 6, mapa);
    if (rua) {
      sorveteria = congelarAlvo({
        id: 'sorveteria',
        tipo: 'sorveteria',
        x: sorv.x,
        z: sorv.z,
        ...rua,
        anel: { x: xCarro, z: sorv.z },
        raioAnel: 2.4,
        poses: [
          { x: xCarro, z: sorv.z, rumo: 0 },
          { x: xCarro, z: sorv.z, rumo: Math.PI },
        ],
        janela: Object.freeze({ x: xJanela, y: 1.5, z: sorv.z }),
      });
    }
  }

  const lugares = Object.freeze({
    posto,
    vagasDoMercado: Object.freeze(vagasDoMercado),
    vagasComFigura: Object.freeze(vagasComFigura),
    escola,
    terminal,
    sorveteria,
  });
  CACHE.set(mapa, lugares);
  return lugares;
}

/** Ponto da calçada na frente da casa número `numero` (onde o amiguinho espera). */
export function calcadaDaCasa(numero, mapa = MAPA) {
  const alvo = (mapa?.alvos || []).find(a => a.tipo === 'casa' && a.numero === numero);
  if (!alvo?.parada) return null;
  const dx = alvo.parada.x - alvo.x;
  const dz = alvo.parada.z - alvo.z;
  const d = Math.hypot(dx, dz) || 1;
  return { x: alvo.x + (dx / d) * 1.3, z: alvo.z + (dz / d) * 1.3, porta: { x: alvo.x, z: alvo.z } };
}
