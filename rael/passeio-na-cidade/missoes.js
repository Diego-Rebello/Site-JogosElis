/**
 * missoes.js — fachada de catálogo de missões, sorteio de passeios e falas do
 * Apêndice A para o Passeio na Cidade.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { MAPA, NO_LARGADA, pontosDeCalcada } from './mapa.js';
import { criarSorteio, sortearLugar } from './sorteio.js';
import { CORES_BALAO } from './missoes/balao.js';
import './missoes/bandido.js';
import './missoes/buraco.js';
import './missoes/casa.js';
import './missoes/chave.js';
import './missoes/combustivel.js';
import './missoes/escola.js';
import './missoes/estacionar.js';
import './missoes/estrelas.js';
import { montarDiaDaFamilia } from './missoes/familia.js';
import { ESTRELAS_POR_NIVEL } from './missoes/estrelas.js';
import './missoes/garagem.js';
import './missoes/heliporto.js';
import './missoes/resgate.js';
import './missoes/balde.js';
import './missoes/entrega.js';
import './missoes/holofote.js';
import './missoes/argolas.js';
import './missoes/foto.js';
import './missoes/incendio.js';
import './missoes/lama.js';
import './missoes/lavaRapido.js';
import { balaoJaNoCarro } from './missoes/levar.js';
import './missoes/loja.js';
import './missoes/mercado.js';
import './missoes/obra.js';
import { montarModoParque } from './missoes/parque.js';
import './missoes/passageiro.js';
import './missoes/ponte.js';
import './missoes/portao.js';
import './missoes/posto.js';
import './missoes/socorro.js';
import './missoes/sorveteria.js';
import './missoes/vovo.js';
import {
  NUMEROS_POR_EXTENSO, ehMesmoTipoDeMissao, listarTiposDeMissao, numeroNoComeco,
  numeroPorExtenso, registrarMissao, tipoDaMissao,
} from './missoes/registro.js';

export {
  CORES_BALAO,
  NUMEROS_POR_EXTENSO,
  balaoJaNoCarro,
  ehMesmoTipoDeMissao,
  listarTiposDeMissao,
  montarDiaDaFamilia,
  montarModoParque,
  numeroPorExtenso,
  registrarMissao,
  tipoDaMissao,
};

export const CASAS_CURTO = Object.freeze([1, 2, 3]);
export const CASAS_COMPLETO = Object.freeze([1, 2, 3, 4, 5]);

/**
 * Números de casa que o passeio pode pedir. Na cidade de hoje (casas 1–5), como sempre; na
 * Cidade Grande (casas 1–10, P20 C2), o curto vai até 5 e o médio e o longo até 10.
 */
export function numerosDeCasa(nivel, mapa = MAPA) {
  const numeros = (mapa?.alvos || []).filter(a => a.tipo === 'casa').map(a => a.numero);
  const maior = numeros.length ? Math.max(...numeros) : 5;
  if (maior <= 5) return nivel === 'curto' ? CASAS_CURTO : CASAS_COMPLETO;
  const ate = nivel === 'curto' ? 5 : maior;
  return Object.freeze(numeros.filter(n => n <= ate).sort((a, b) => a - b));
}
/** Quantos blocos o dino pula em cada passeio (seção 2.5): 1-2-3 no curto, 1 a 5 nos outros. */
export const BLOCOS_POR_NIVEL = Object.freeze({ curto: 3, medio: 5, longo: 5 });
/** Famílias que entram em todo passeio do nível (revisão da Fase E: balão sempre no curto). */
export const FAMILIAS_OBRIGATORIAS = Object.freeze({ curto: Object.freeze(['balao']) });
/** Orçamento alvo de duração por nível em segundos (seção 1.6, Etapa E1). */
export const ORCAMENTO_POR_NIVEL = Object.freeze({ curto: 150, medio: 240, longo: 330 });

export const FALAS_FIXAS = Object.freeze({
  convite: 'Vamos passear na cidade! Escolha o veículo e o passeio.',
  largada: 'Bi-bi! Vamos passear! Use as setas para dirigir.',
  ajuda: 'Siga as setinhas verdes!',
  semRua: 'Por aí não tem rua.',
});

export const FALA_AJUDA_LIVRE = 'Segue a seta!';

function escolher(lista, sortear = Math.random) {
  const indice = Math.min(lista.length - 1, Math.max(0, Math.floor(sortear() * lista.length)));
  return lista[indice];
}

function embaralhar(lista, sortear = Math.random) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.max(0, Math.floor(sortear() * (i + 1))));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function tirar(lista, sortear) {
  const escolhido = escolher(lista, sortear);
  lista.splice(lista.indexOf(escolhido), 1);
  return escolhido;
}

/** Soma `duracaoEstimada` de todas as missões do passeio (em segundos). */
export function duracaoEstimadaDoPasseio(missoes = []) {
  return (missoes || []).reduce((soma, m) => soma + (tipoDaMissao(m?.tipo)?.duracaoEstimada || 0), 0);
}

function sortearPontoDeBalao({
  mapa,
  sortear,
  origem,
  historico,
  ocupados,
  bloquearPonte,
  bloquearPortao,
  sortearLugarFn,
}) {
  const ctxBase = {
    mapa,
    sortear,
    origem,
    ocupados,
    bloquearPonte,
    bloquearPortao,
  };
  let ponto = sortearLugarFn('balao', { ...ctxBase, historico });
  if (!ponto && sortearLugarFn === sortearLugar) {
    ponto = sortearLugarFn('balao', { ...ctxBase, historico: {} });
  }
  if (!ponto && sortearLugarFn === sortearLugar) {
    // Fallback para mapas mínimos de teste sem calçadas de 2 m.
    const brutos = pontosDeCalcada(mapa);
    const alvosBalao = (mapa?.alvos || []).filter(a => a.tipo === 'balao');
    const lista = brutos.length ? brutos : alvosBalao;
    const livres = lista.filter(c => !ocupados.some(oc => Math.hypot(c.parada.x - oc.parada.x, c.parada.z - oc.parada.z) < 8 - 1e-6));
    const pool = livres.length ? livres : lista;
    ponto = pool.length ? escolher(pool, sortear) : null;
  }
  return ponto;
}

function ordenarSemRepetirTipo(cartas, sortear) {
  const candidatas = embaralhar(cartas, sortear);
  const tipos = lista => lista.flatMap(c => c.missoes).map(m => m.tipo);
  const temAdjacenteIgual = lista => {
    const t = tipos(lista);
    for (let i = 1; i < t.length; i += 1) {
      if (t[i] === t[i - 1]) return true;
    }
    return false;
  };
  if (!temAdjacenteIgual(candidatas)) return candidatas;
  for (let i = 0; i < candidatas.length; i += 1) {
    for (let j = i + 1; j < candidatas.length; j += 1) {
      const tentativa = [...candidatas];
      [tentativa[i], tentativa[j]] = [tentativa[j], tentativa[i]];
      if (!temAdjacenteIgual(tentativa)) return tentativa;
    }
  }
  return candidatas;
}

function assinaturaDoPasseio(missoes, baloesLugares) {
  const parteMissoes = missoes
    .map(m => `${m.tipo}:${m.cor || ''}:${m.numero || ''}:${m.item || ''}`)
    .join('|');
  const parteBaloes = Object.keys(baloesLugares || {})
    .sort()
    .map(cor => `${cor}@${baloesLugares[cor]?.lugarId || baloesLugares[cor]?.id || ''}`)
    .join(',');
  return `${parteMissoes}#${parteBaloes}`;
}

function tentarMontarPasseio(nivel, sortear, contexto = {}) {
  const mapa = contexto.mapa || MAPA;
  const historico = contexto.historico || {};
  const origem = contexto.origem || NO_LARGADA;
  const sortearLugarFn = contexto.sortearLugar || sortearLugar;

  const longo = nivel === 'longo';
  const ponteBaixa = nivel === 'curto';
  const portaoAberto = !longo;
  const cauda = [
    ...(longo ? [{ tipo: 'chave' }] : []),
    ...(ponteBaixa ? [] : [{ tipo: 'ponte' }]),
    ...(portaoAberto ? [] : [{ tipo: 'portao' }]),
    { tipo: 'pulos', quantidade: BLOCOS_POR_NIVEL[nivel] ?? BLOCOS_POR_NIVEL.medio },
    { tipo: 'garagem' },
  ];

  const orcamentoAlvo = ORCAMENTO_POR_NIVEL[nivel] ?? ORCAMENTO_POR_NIVEL.medio;
  const orcamentoMin = Math.round(orcamentoAlvo * 0.8);
  const orcamentoMax = Math.round(orcamentoAlvo * 1.2);
  const duracaoCauda = duracaoEstimadaDoPasseio(cauda);

  const coresLivres = [...CORES_BALAO];
  const numerosLivres = [...numerosDeCasa(nivel, mapa)];
  const ocupados = [...(contexto.ocupados || [])];
  const ocupadosBalao = [...(contexto.ocupados || [])];
  const baloesLugares = {};
  const coresDasMissoes = [];
  const fasePadrao = new Map((mapa?.baloes || []).map(b => [b.cor, b.fase ?? 0]));

  const registrarBalao = cor => {
    const ponto = sortearPontoDeBalao({
      mapa,
      sortear,
      origem,
      historico,
      ocupados: ocupadosBalao,
      bloquearPonte: !ponteBaixa,
      bloquearPortao: !portaoAberto,
      sortearLugarFn,
    });
    if (!ponto) return false;
    ocupadosBalao.push(ponto);
    baloesLugares[cor] = {
      id: `balao-${cor}`,
      tipo: 'balao',
      cor,
      x: ponto.x,
      y: ponto.y ?? 0.18,
      z: ponto.z,
      fase: fasePadrao.get(cor) ?? (coresDasMissoes.length * 1.7),
      parada: ponto.parada,
      aresta: ponto.aresta,
      lugarId: ponto.id,
    };
    return true;
  };

  // Constrói o baralho com 1 carta por família (seção 1.6):
  // balão, casa/entrega, loja, passageiro, estrelas, lama+lava-rápido.
  const familias = ['balao', 'casa', 'loja', 'passageiro', 'estrelas', 'lama'];
  const cartasValidas = [];

  for (const familia of embaralhar(familias, sortear)) {
    let missoesCarta = null;
    if (familia === 'balao') {
      const cor = tirar(coresLivres, sortear);
      if (registrarBalao(cor)) {
        coresDasMissoes.push(cor);
        missoesCarta = [{ tipo: 'balao', cor }];
      }
    } else if (familia === 'casa') {
      const numero = tirar(numerosLivres, sortear);
      const usarPresente = nivel !== 'curto' && coresLivres.length > 0 && sortear() < 0.55;
      if (usarPresente) {
        const cor = tirar(coresLivres, sortear);
        if (registrarBalao(cor)) {
          coresDasMissoes.push(cor);
          missoesCarta = [{ tipo: 'levar', item: 'balao', cor, numero }];
        } else {
          missoesCarta = [{ tipo: 'casa', numero }];
        }
      } else {
        missoesCarta = [{ tipo: 'casa', numero }];
      }
    } else if (familia === 'loja') {
      const lugar = sortearLugarFn('loja', {
        mapa,
        sortear,
        origem,
        historico,
        ocupados,
        bloquearPonte: !ponteBaixa,
        bloquearPortao: !portaoAberto,
      });
      if (lugar) {
        ocupados.push(lugar);
        missoesCarta = [{ tipo: 'loja' }, { tipo: 'levar', origem: 'loja' }];
      }
    } else if (familia === 'passageiro') {
      const lugar = sortearLugarFn('passageiro', {
        mapa,
        sortear,
        origem,
        historico,
        ocupados,
        bloquearPonte: !ponteBaixa,
        bloquearPortao: !portaoAberto,
      });
      if (lugar) {
        ocupados.push(lugar);
        missoesCarta = [{ tipo: 'passageiro' }];
      }
    } else if (familia === 'estrelas') {
      const lugar = sortearLugarFn('estrelas', {
        mapa,
        sortear,
        origem,
        historico,
        ocupados,
        quantidade: ESTRELAS_POR_NIVEL[nivel] || 3,
        bloquearPonte: !ponteBaixa,
        bloquearPortao: !portaoAberto,
      });
      if (lugar) {
        ocupados.push(lugar);
        missoesCarta = [{ tipo: 'estrelas' }];
      }
    } else if (familia === 'lama') {
      const lugar = sortearLugarFn('lama', {
        mapa,
        sortear,
        origem,
        historico,
        ocupados,
        bloquearPonte: !ponteBaixa,
        bloquearPortao: !portaoAberto,
      });
      if (lugar) {
        ocupados.push(lugar);
        missoesCarta = [{ tipo: 'lama' }, { tipo: 'lavaRapido' }];
      }
    }

    if (missoesCarta) {
      cartasValidas.push({
        familia,
        missoes: missoesCarta,
        duracao: duracaoEstimadaDoPasseio(missoesCarta),
      });
    }
  }

  // Escolhe subconjunto de cartas dentro do orçamento ±20 %, dando mais peso a quem fica perto do alvo.
  // No curto, a carta do balão vai sempre (decisão do Diego na revisão da Fase E, 2026-11-30).
  const n = cartasValidas.length;
  const obrigatorias = FAMILIAS_OBRIGATORIAS[nivel] || [];
  let maskObrigatoria = 0;
  cartasValidas.forEach((carta, i) => {
    if (obrigatorias.includes(carta.familia)) maskObrigatoria |= (1 << i);
  });
  const dentroOrcamento = [];
  let escolhaReserva = cartasValidas.filter((_, i) => maskObrigatoria & (1 << i));
  let reservaTotal = -Infinity;

  for (let mask = 1; mask < (1 << n); mask += 1) {
    if ((mask & maskObrigatoria) !== maskObrigatoria) continue;
    const escolhidas = [];
    let somaCidade = 0;
    for (let i = 0; i < n; i += 1) {
      if (mask & (1 << i)) {
        escolhidas.push(cartasValidas[i]);
        somaCidade += cartasValidas[i].duracao;
      }
    }
    const total = somaCidade + duracaoCauda;
    if (total <= orcamentoMax && total > reservaTotal) {
      reservaTotal = total;
      escolhaReserva = escolhidas;
    }
    if (total >= orcamentoMin && total <= orcamentoMax) {
      dentroOrcamento.push({ escolhidas, total, dif: Math.abs(total - orcamentoAlvo) });
    }
  }

  let escolhidasFinais = escolhaReserva;
  if (dentroOrcamento.length) {
    const { escolherComPeso } = criarSorteio(sortear);
    const faixa = Math.max(10, Math.round(orcamentoAlvo * 0.25));
    const sorteado = escolherComPeso(dentroOrcamento, item => Math.max(1, faixa - item.dif));
    escolhidasFinais = sorteado ? sorteado.escolhidas : dentroOrcamento[0].escolhidas;
  }
  const ordenadas = ordenarSemRepetirTipo(escolhidasFinais, sortear);
  const daCidade = ordenadas.flatMap(c => c.missoes);

  // Só mantém e sorteia balões se houver alguma missão com balão no passeio.
  const coresNecessarias = new Set();
  for (const m of daCidade) {
    if (m.tipo === 'balao' && m.cor) coresNecessarias.add(m.cor);
    if (m.tipo === 'levar' && m.item === 'balao' && m.cor) coresNecessarias.add(m.cor);
  }
  const coresFinais = [...coresNecessarias];
  for (const cor of Object.keys(baloesLugares)) {
    if (!coresNecessarias.has(cor)) delete baloesLugares[cor];
  }

  const qtdDistracoes = coresFinais.length
    ? (longo ? 2 : nivel === 'medio' ? 1 : 0)
    : 0;
  const distracoes = [];
  for (let i = 0; i < qtdDistracoes && coresLivres.length > 0; i += 1) {
    const cor = tirar(coresLivres, sortear);
    if (registrarBalao(cor)) distracoes.push(cor);
  }

  const missoes = [...daCidade, ...cauda];
  const baloesVisiveis = [...coresFinais, ...distracoes];
  const assinatura = assinaturaDoPasseio(missoes, baloesLugares);

  return {
    nivel,
    missoes,
    baloesVisiveis,
    baloesLugares,
    ponteBaixa,
    portaoAberto,
    assinatura,
  };
}

/**
 * Monta um passeio v2 para o nível pedido (seção 1.6, Etapa E1):
 * baralho de famílias da cidade com orçamento de tempo (±20 %), sem repetir a missão
 * anterior, nunca mais que 1 passageiro / 2 itens por vez, balões sorteados em calçada
 * e cauda geográfica do P17 (chave → ponte → portão → pulos → garagem).
 * O Passeio livre continua sem missões.
 */
export function montarPasseio(nivel = 'curto', sortear = Math.random, contexto = {}) {
  if (nivel === 'livre') {
    return {
      nivel: 'livre',
      missoes: [],
      baloesVisiveis: [...CORES_BALAO],
      baloesLugares: null,
      ponteBaixa: true,
      portaoAberto: true,
    };
  }

  const ultimoPasseio = contexto?.ultimoPasseio || contexto?.historico?.ultimoPasseio || null;
  let melhor = null;
  for (let tentativa = 0; tentativa < 10; tentativa += 1) {
    const candidato = tentarMontarPasseio(nivel, sortear, contexto);
    melhor = candidato;
    if (!ultimoPasseio || candidato.assinatura !== ultimoPasseio) {
      return candidato;
    }
  }
  return melhor;
}

/** Falas do semáforo (Apêndice A): espera, contagem um a um e a volta do verde. */
export const FALAS_SEMAFORO = Object.freeze({
  espera: 'Sinal vermelho! Vamos esperar.',
  contagem: Object.freeze(['Um…', 'dois…', 'três…']),
  verde: 'Verde! Pode ir!',
});

/**
 * Fala de pedido da missão (Apêndice A). Nos pulos, o bloco pedido é o próximo da
 * sequência: no começo é o “um” do Apêndice A; repetida no meio (🔊 ou lembrete), pede o
 * bloco que falta.
 */
export function falaDaMissao(missao, contexto = {}) {
  const def = tipoDaMissao(missao?.tipo);
  return def ? def.falaPedido(missao, contexto) : '';
}

/** Pulos — certo: só o número, a cada pouso (“Dois!”). */
export function falaDoPulo(numero) {
  return `${numeroNoComeco(numero)}!`;
}

/** Pulos — errado: “Esse é o quatro. Agora é o três!”. */
export function falaDePuloErrado(tocado, esperado) {
  return `Esse é o ${numeroPorExtenso(tocado)}. Agora é o ${numeroPorExtenso(esperado)}!`;
}

/**
 * Fala ao cumprir a missão (Apêndice A). Na missão “levar”, o alvo diz qual
 * das duas partes acabou: o balão (pegou) ou a casa (entregou).
 */
export function falaDeAcerto(missao, alvo = null, contexto = {}) {
  const def = tipoDaMissao(missao?.tipo);
  return def ? def.falaAcerto(missao, alvo, contexto) : '';
}

/** Fala gentil quando a criança para no alvo errado (Apêndice A). */
export function falaDeErro(missao, alvoErrado) {
  if (!missao || !alvoErrado) return '';
  const def = tipoDaMissao(missao.tipo);
  return def ? (def.falaErro(missao, alvoErrado) || '') : '';
}

/** Texto curto com algarismo para o cartão da missão na tela. */
export function textoDaMissao(missao) {
  if (!missao) return 'Passeio livre';
  const def = tipoDaMissao(missao.tipo);
  return def ? def.texto(missao) : 'Passeio na Cidade';
}

/**
 * Localiza o alvo do mapa correspondente à missão informada.
 */
export function alvoDaMissao(missao, mapa = MAPA, { baloesNoCarro = [], proximoBloco = 1, estado = null } = {}) {
  if (!missao || !mapa?.alvos) return null;
  const def = tipoDaMissao(missao.tipo);
  return def ? def.alvoAtual(missao, estado || { baloesNoCarro, blocos: { proximo: proximoBloco } }, mapa) : null;
}
