/**
 * missoes/bandido.js — missão da polícia: perseguir o guaxinim que pegou um bolo
 * (seção 1.3, Etapa B3).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { VELOCIDADE_LIVRE_POR_NIVEL } from '../direcao.js';
import { VELOCIDADE_POR_NIVEL } from '../jogo.js';
import { MAPA, ehNoDePassagem, obterNo, saidasDoNo } from '../mapa.js';
import { CANDIDATOS, criarSorteio, distanciaPelaRota } from '../sorteio.js';
import { frenteDoVeiculo } from '../veiculos.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

const CRUZAMENTOS_POR_NIVEL = Object.freeze({
  curto: 2,
  medio: 3,
  longo: 4,
  livre: 3,
});

function pontoDaRota(rota, s) {
  if (!rota?.pontos?.length) return null;
  const clamped = Math.max(0, Math.min(rota.comprimentoTotal, s));
  for (let i = 0; i < rota.pontos.length - 1; i += 1) {
    const a = rota.pontos[i];
    const b = rota.pontos[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    if (clamped <= b.s + 1e-6 || i === rota.pontos.length - 2) {
      const span = Math.max(1e-6, b.s - a.s);
      const f = Math.max(0, Math.min(1, (clamped - a.s) / span));
      const direcao = Math.abs(dx) >= Math.abs(dz)
        ? (dx >= 0 ? 'leste' : 'oeste')
        : (dz >= 0 ? 'sul' : 'norte');
      return {
        x: a.x + dx * f,
        z: a.z + dz * f,
        direcao,
        aresta: a.aresta && a.no === null ? a.aresta : b.aresta,
      };
    }
  }
  const ultimo = rota.pontos.at(-1);
  return { x: ultimo.x, z: ultimo.z, direcao: 'sul', aresta: ultimo.aresta };
}

function bloquearAresta(aresta, estado) {
  if (aresta?.ponte && !estado?.ponte?.baixa) return true;
  if (aresta?.portao && !estado?.portao?.aberto) return true;
  return false;
}

/** Velocidade do guaxinim (× a do carro): foge mais rápido, cansado fica fácil de alcançar. */
export const FATOR_FUGA = 1.15;
export const FATOR_CANSADO = 0.6;
export const FATOR_FUGA_LIVRE = 0.95;
export const FATOR_CANSADO_LIVRE = 0.55;
/** Pego quando o guaxinim fica a ≤ 1 m da frente do carro (pela rua), em qualquer ponto da fuga. */
export const DISTANCIA_PEGA = 1.0;
/** Na rota sorteada ele não passa a menos disto (pela rua) de onde a polícia está. */
const DISTANCIA_LONGE_DO_CARRO = 12;
/** Quantos metros antes do fim da rota o guaxinim já escolhe a próxima rua. */
const ANTECEDENCIA_DA_ESCOLHA = 4;

const NOS_COM_SAIDA_POR_MAPA = new WeakMap();

/**
 * Nós por onde o guaxinim pode correr sem cair numa rua sem saída: tira, uma a uma, as pontas
 * com uma saída só (becos, garagem) e o que só leva até elas (ponte e parque). Sobra o anel das
 * ruas da cidade, onde sempre dá para seguir sem voltar.
 */
export function nosComSaida(mapa = MAPA) {
  let guardado = NOS_COM_SAIDA_POR_MAPA.get(mapa);
  if (guardado) return guardado;
  const vizinhos = new Map(Object.keys(mapa.nos).map(id => [id, new Set()]));
  for (const a of mapa.arestas) {
    vizinhos.get(a.de)?.add(a.para);
    vizinhos.get(a.para)?.add(a.de);
  }
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const [id, viz] of vizinhos) {
      if (viz.size > 1) continue;
      for (const v of viz) vizinhos.get(v)?.delete(id);
      vizinhos.delete(id);
      mudou = true;
    }
  }
  guardado = new Set(vizinhos.keys());
  NOS_COM_SAIDA_POR_MAPA.set(mapa, guardado);
  return guardado;
}

/** Saídas de um nó que o guaxinim pode pegar: sem voltar, sem beco, sem ponte/portão fechados. */
function saidasDaFuga(no, anterior, mapa, estado) {
  const comSaida = nosComSaida(mapa);
  return Object.values(saidasDoNo(no, mapa)).filter(s => (
    s
    && s.no !== anterior
    && comSaida.has(s.no)
    && !bloquearAresta(s.aresta, estado)
  ));
}

/**
 * Gera a rota de fuga do ponto de parada da casa roubada: passa por 2/3/4 cruzamentos de decisão
 * (seção 1.3) sem voltar, sem repetir nó e sem entrar em rua sem saída, e termina no nó seguinte
 * ao último cruzamento. Daí em diante o guaxinim já está cansado e a rota cresce sozinha
 * (`estenderRota`), sempre por ruas com saída, até a polícia alcançá-lo.
 */
export function gerarRotaDeFuga(casa, nivel = 'curto', mapa = MAPA, sortear = Math.random, estado = {}) {
  const { escolher } = criarSorteio(sortear);
  const metaDecisoes = CRUZAMENTOS_POR_NIVEL[nivel] ?? 2;
  if (!casa?.aresta || !casa?.parada) return null;
  const comSaida = nosComSaida(mapa);
  // Ele foge para longe da polícia: no começo não passa pelos nós a menos de 12 m do carro
  // (senão corre de frente para ele e é pego na porta da casa). Sem rota assim, ignora a regra.
  const pertoDoCarro = new Set();
  if (estado?.carro) {
    for (const id of comSaida) {
      const no = obterNo(id, mapa);
      const d = distanciaPelaRota(estado.carro, { parada: { x: no.x, z: no.z }, aresta: [id, id] }, {
        mapa,
        bloquearPonte: !estado?.ponte?.baixa,
        bloquearPortao: !estado?.portao?.aberto,
      });
      if (d < DISTANCIA_LONGE_DO_CARRO) pertoDoCarro.add(id);
    }
  }

  function buscarCaminhoAleatorio(origem, anterior, evitar) {
    if (!comSaida.has(origem) || evitar.has(origem)) return null;
    const visitados = new Set([anterior, origem, ...evitar]);
    const nos = [origem];
    let decisoes = 0;
    let atual = origem;
    let prev = anterior;

    for (let passo = 0; passo < 30; passo += 1) {
      if (!ehNoDePassagem(atual, mapa)) decisoes += 1;
      const saidas = saidasDaFuga(atual, prev, mapa, estado).filter(s => !visitados.has(s.no));
      if (!saidas.length) return null;
      const escolhido = escolher(saidas);
      prev = atual;
      atual = escolhido.no;
      visitados.add(atual);
      nos.push(atual);
      // Fecha a rota no nó logo depois do último cruzamento pedido: é ali que ele cansa.
      if (decisoes >= metaDecisoes) return { nos, decisoes };
    }
    return null;
  }

  let nosEscolhidos = null;
  let melhorDesvio = Infinity;
  for (const evitar of [pertoDoCarro, new Set()]) {
    for (let tentativa = 0; tentativa < 50; tentativa += 1) {
      const inicio = tentativa % 2 === 0 ? casa.aresta[1] : casa.aresta[0];
      const anterior = tentativa % 2 === 0 ? casa.aresta[0] : casa.aresta[1];
      const achado = buscarCaminhoAleatorio(inicio, anterior, evitar);
      if (!achado) continue;
      const desvio = Math.abs(achado.decisoes - metaDecisoes);
      if (desvio < melhorDesvio) {
        melhorDesvio = desvio;
        nosEscolhidos = achado.nos;
      }
      if (desvio === 0) break;
    }
    if (nosEscolhidos) break;
  }
  if (!nosEscolhidos) return null;

  const pontos = [{
    x: casa.parada.x,
    z: casa.parada.z,
    s: 0,
    no: null,
    ehDecisao: false,
    aresta: casa.aresta,
  }];
  let sAcum = 0;
  const primeiroNo = obterNo(nosEscolhidos[0], mapa);
  if (Math.hypot(primeiroNo.x - casa.parada.x, primeiroNo.z - casa.parada.z) > 0.2) {
    sAcum += Math.hypot(primeiroNo.x - casa.parada.x, primeiroNo.z - casa.parada.z);
    pontos.push({
      x: primeiroNo.x,
      z: primeiroNo.z,
      s: sAcum,
      no: primeiroNo.id,
      ehDecisao: !ehNoDePassagem(primeiroNo.id, mapa),
      aresta: casa.aresta,
    });
  }

  for (let i = 1; i < nosEscolhidos.length; i += 1) {
    const ant = obterNo(nosEscolhidos[i - 1], mapa);
    const no = obterNo(nosEscolhidos[i], mapa);
    sAcum += Math.hypot(no.x - ant.x, no.z - ant.z);
    pontos.push({
      x: no.x,
      z: no.z,
      s: sAcum,
      no: no.id,
      ehDecisao: i < nosEscolhidos.length - 1 && !ehNoDePassagem(no.id, mapa),
      aresta: [nosEscolhidos[i - 1], nosEscolhidos[i]],
    });
  }

  const ultimaDecisao = pontos.filter(p => p.ehDecisao).at(-1);
  return {
    nos: nosEscolhidos,
    pontos,
    comprimentoTotal: sAcum,
    // Passou do último cruzamento sorteado: daí ele fica cansado e devagar.
    sCansa: (ultimaDecisao?.s ?? 0) + 0.5,
  };
}

/**
 * Acrescenta à rota a próxima rua, escolhida no último nó: a que mais afasta o guaxinim da
 * polícia, sem voltar e sem beco. Devolve a rota nova, ou null se não há para onde ir.
 */
function estenderRota(rota, carro, mapa, estado) {
  const ultimo = rota.pontos.at(-1);
  const noId = ultimo?.no;
  if (!noId) return null;
  const anterior = rota.nos.at(-2) ?? null;
  const saidas = saidasDaFuga(noId, anterior, mapa, estado);
  if (!saidas.length) return null;

  const distCarro = s => {
    const no = obterNo(s.no, mapa);
    return distanciaPelaRota(carro, { parada: { x: no.x, z: no.z }, aresta: [s.no, s.no] }, {
      mapa,
      bloquearPonte: !estado?.ponte?.baixa,
      bloquearPortao: !estado?.portao?.aberto,
    });
  };
  const avaliadas = saidas.map(s => ({ s, d: distCarro(s) }));
  const maior = Math.max(...avaliadas.map(a => (Number.isFinite(a.d) ? a.d : 0)));
  const melhores = avaliadas.filter(a => (Number.isFinite(a.d) ? a.d : 0) >= maior - 0.5);
  // Empate: alterna pelo tamanho da rota, para ele não fazer sempre a mesma volta.
  const escolhido = melhores[rota.nos.length % melhores.length].s;

  const no = obterNo(escolhido.no, mapa);
  const comprimentoTotal = rota.comprimentoTotal + Math.hypot(no.x - ultimo.x, no.z - ultimo.z);
  const pontos = rota.pontos.slice(0, -1);
  pontos.push({ ...ultimo, ehDecisao: !ehNoDePassagem(noId, mapa) });
  pontos.push({
    x: no.x,
    z: no.z,
    s: comprimentoTotal,
    no: escolhido.no,
    ehDecisao: false,
    aresta: [noId, escolhido.no],
  });
  return { ...rota, nos: [...rota.nos, escolhido.no], pontos, comprimentoTotal };
}

function criarAlvoDoBandido(bandido, missao, mapa = MAPA) {
  const pos = bandido?.rota ? pontoDaRota(bandido.rota, bandido.s) : null;
  if (!pos) return missao?.lugar || null;
  return {
    id: 'guaxinim',
    tipo: 'bandido',
    x: pos.x,
    z: pos.z,
    parada: { x: pos.x, z: pos.z },
    aresta: pos.aresta || missao?.casa?.aresta || ['x0z-22', 'x0z0'],
    direcao: pos.direcao,
  };
}

function mesmaRua(aresta, de, para) {
  return Array.isArray(aresta)
    && ((aresta[0] === de && aresta[1] === para) || (aresta[0] === para && aresta[1] === de));
}

/** O carro está andando para longe do guaxinim (virou para o lado errado). */
function carroAfastandoDoGuaxinim(carro, alvoBandido, mapa, direcao = 'trilho') {
  if (direcao === 'livre') {
    if (!carro || (carro.velocidade || 0) <= 0.6 || !alvoBandido?.parada) return false;
    const dx = alvoBandido.parada.x - carro.x;
    const dz = alvoBandido.parada.z - carro.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) return false;
    const rumo = carro.rumo ?? Math.PI;
    const fx = -Math.sin(rumo);
    const fz = -Math.cos(rumo);
    return (fx * dx + fz * dz) / dist < -0.5;
  }
  const trecho = carro?.trecho;
  if (!trecho || !alvoBandido?.parada) return false;
  if (mesmaRua(alvoBandido.aresta, trecho.de, trecho.para)) {
    // Na mesma rua as duas pontas ficam “perto” dele: o que vale é ele estar à frente ou atrás.
    // (Comparar as pontas aqui fazia o guaxinim parar com o carro indo na direção dele.)
    const de = obterNo(trecho.de, mapa);
    if (!de) return false;
    const posicaoDele = Math.hypot(alvoBandido.parada.x - de.x, alvoBandido.parada.z - de.z);
    return posicaoDele < trecho.distancia - 0.1;
  }
  const distDe = distanciaPelaRota(trecho.de, alvoBandido, { mapa });
  const distPara = distanciaPelaRota(trecho.para, alvoBandido, { mapa });
  if (!Number.isFinite(distDe) || !Number.isFinite(distPara)) return false;
  return distPara > distDe + 1e-3;
}

function idDaFuga(casa, rota) {
  return `${casa.id}:${rota.nos.join('>')}`;
}

export function prenderBandido(estado, missao, alvoAtual) {
  const itens = [...(estado.itens || [])];
  if (!itens.includes('bolo')) itens.push('bolo');
  const missoes = [...(estado.missoes || [])];
  const indice = estado.indiceMissao || 0;
  const jaTemDevolucao = missoes[indice + 1]?.tipo === 'levar'
    && missoes[indice + 1]?.item === 'bolo';
  if (!jaTemDevolucao) {
    missoes.splice(indice + 1, 0, {
      tipo: 'levar',
      item: 'bolo',
      numero: missao.casaNumero,
      preparada: true,
    });
  }
  const feitos = { ...(estado.feitos || {}), bandidos: (estado.feitos?.bandidos || 0) + 1 };
  return {
    estado: {
      ...estado,
      bandido: null,
      bandidoNoBanco: true,
      itens,
      missoes,
      feitos,
      sirene: Math.max(estado.sirene || 0, 3),
    },
    eventos: [{ tipo: 'bandidoPego', missao }],
    cumprida: true,
    alvo: alvoAtual,
  };
}

export const missaoBandido = registrarMissao({
  tipo: 'bandido',
  veiculos: ['policia'],
  familia: 'trabalho',
  duracaoEstimada: 65,
  sorteiaLugar: true,
  prepararMissao: ({
    estado,
    mapa = MAPA,
    sortear = Math.random,
    historico = {},
  } = {}) => {
    const { escolher, embaralhar } = criarSorteio(sortear);
    const casas = CANDIDATOS.entrega(mapa);
    if (!casas.length) return null;
    // Sem repetir as últimas 3 casas roubadas (1.2, filtro 5); `bandidoCasa` é gravado no
    // histórico por `prepararMissaoAtual` (campo `outrosLugares`).
    const historicoCasas = (historico?.bandidoCasa || []).slice(-3);
    const casasLivres = casas.filter(c => !historicoCasas.includes(c.id));
    const casaSorteada = escolher(casasLivres.length ? casasLivres : casas);

    // A rota precisa de 2, 3 ou 4 cruzamentos (1.3, passo 1). Se da casa sorteada não sair o
    // número certo, tenta as outras casas livres; fica com a primeira exata ou com a mais perto.
    const nivel = estado?.nivel || 'curto';
    const meta = CRUZAMENTOS_POR_NIVEL[nivel] ?? 2;
    const ordemDasCasas = [casaSorteada, ...embaralhar(casasLivres.filter(c => c.id !== casaSorteada.id))];
    let melhor = null;
    for (const casa of ordemDasCasas) {
      const rotaCandidata = gerarRotaDeFuga(casa, nivel, mapa, sortear, estado);
      if (!rotaCandidata) continue;
      const desvio = Math.abs(rotaCandidata.pontos.filter(p => p.ehDecisao).length - meta);
      if (!melhor || desvio < melhor.desvio) melhor = { casa, rota: rotaCandidata, desvio };
      if (desvio === 0) break;
    }
    if (!melhor) return null;
    const { casa, rota } = melhor;
    const fugaId = idDaFuga(casa, rota);

    // `lugar` é o nó onde ele cansa (fim da rota sorteada); ele não fica lá: segue correndo.
    const noFim = obterNo(rota.nos.at(-1), mapa);
    const lugar = {
      id: noFim.id,
      tipo: 'fuga',
      no: noFim.id,
      x: noFim.x,
      z: noFim.z,
      parada: { x: noFim.x, z: noFim.z },
      aresta: rota.pontos.at(-1).aresta,
    };

    const sInicial = Math.min(rota.comprimentoTotal, 2.5);
    return {
      tipo: 'bandido',
      casa,
      casaNumero: casa.numero,
      lugar,
      fugaId,
      rota,
      bandidoInicial: {
        fugaId,
        rota,
        s: sInicial,
        fase: 'esperando',
        cansado: false,
        avisouCorreu: false,
        avisouEsperou: false,
        avisouEncurralado: false,
        errouUltimoTrecho: false,
      },
      outrosLugares: { bandidoCasa: casa.id },
      preparada: true,
    };
  },
  texto: missao => `Pegar guaxinim (casa ${missao?.casaNumero || 1})`,
  icone: () => 'cidade/guaxinim.svg',
  falaPedido: missao => `O guaxinim pegou o bolo da casa número ${numeroPorExtenso(missao?.casaNumero || 1)}! Siga o guaxinim!`,
  falaAcerto: () => 'Pegou o guaxinim!',
  falaErro: () => null,
  alvoAtual: (missao, estado, mapa = MAPA) => {
    const b = (estado?.bandido && estado.bandido.fase !== 'pego' && estado.bandido.fugaId === missao?.fugaId)
      ? estado.bandido
      : missao?.bandidoInicial;
    return criarAlvoDoBandido(b, missao, mapa);
  },
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: estado => ({ estado, eventos: [], cumprida: false }),
  avancar: (estado, missao, dt, _entrada, mapa = MAPA) => {
    const bAtivo = estado.bandido
      && estado.bandido.fase !== 'pego'
      && estado.bandido.fugaId === missao?.fugaId;
    const atual = bAtivo ? { ...estado.bandido } : { ...missao.bandidoInicial };
    if (!atual?.rota || atual.fase === 'pego') return null;

    const eventos = [];
    let tentativas = estado.tentativas || 0;
    let ajudaVisivel = Boolean(estado.ajudaVisivel);
    const opcoesRota = {
      mapa,
      bloquearPonte: !estado.ponte?.baixa,
      bloquearPortao: !estado.portao?.aberto,
    };
    const alvoAtual = criarAlvoDoBandido(atual, missao, mapa);
    const distRota = distanciaPelaRota(estado.carro, alvoAtual, opcoesRota);
    const frente = frenteDoVeiculo(estado.veiculo || 'policia');

    const ehLivre = estado.direcao === 'livre';
    if (ehLivre && estado.carro?.encaixe?.tipo === 'bandido') {
      atual.fase = 'esperando';
      return {
        estado: {
          ...estado,
          bandido: atual,
          sirene: Math.max(estado.sirene || 0, 0.5),
        },
        eventos: [],
        cumprida: false,
      };
    }

    // Pego assim que a frente do carro encosta nele, em qualquer rua: o carro nunca passa por
    // dentro do guaxinim. (Na direção livre, o encaixe lateral a <= 4 m chama `prenderBandido`.)
    if (!ehLivre && distRota - frente <= DISTANCIA_PEGA) {
      return prenderBandido(estado, missao, alvoAtual);
    }

    // Chegando ao fim da rota: escolhe a próxima rua (nunca um beco) e continua fugindo.
    if (atual.rota.comprimentoTotal - atual.s < ANTECEDENCIA_DA_ESCOLHA) {
      const estendida = estenderRota(atual.rota, estado.carro, mapa, estado);
      if (estendida) atual.rota = estendida;
    }
    const noFim = atual.s >= atual.rota.comprimentoTotal - 0.05;

    // Erro de direção: o carro virou para o lado errado e está se afastando pela rota.
    const afastando = carroAfastandoDoGuaxinim(estado.carro, alvoAtual, mapa, estado.direcao);
    if (afastando && !atual.errouUltimoTrecho) {
      atual.errouUltimoTrecho = true;
      atual.fase = 'esperando';
      tentativas += 1;
      if (tentativas >= 2 && !ajudaVisivel) {
        ajudaVisivel = true;
        eventos.push({ tipo: 'mostrarAjuda', missao, motivo: 'tentativas' });
      }
      eventos.push({ tipo: 'bandidoEsperou', missao });
    } else if (!afastando) {
      atual.errouUltimoTrecho = false;
    }

    // Verifica se há um cruzamento de decisão logo à frente do guaxinim.
    const proximoCruzamento = atual.rota.pontos.find(
      p => p.ehDecisao && p.s > atual.s && p.s - atual.s <= 0.35,
    );

    if (noFim) {
      // Só acontece se não houver rua livre para seguir (ponte ou portão fechados).
      if (atual.fase !== 'encurralado') {
        atual.fase = 'encurralado';
        if (!atual.avisouEncurralado) {
          atual.avisouEncurralado = true;
          eventos.push({ tipo: 'bandidoEncurralado', missao });
        }
      }
    } else if (afastando) {
      atual.fase = 'esperando';
    } else if (proximoCruzamento && distRota > 9) {
      // Espera no cruzamento até o carro chegar a <= 9 m, para a criança ver para onde ele vira.
      atual.fase = 'esperando';
    } else if (distRota >= 13) {
      atual.fase = 'esperando';
    } else if (atual.fase === 'esperando' && distRota > 9) {
      // Continua esperando até o carro se aproximar a <= 9 m.
      atual.fase = 'esperando';
    } else {
      atual.fase = 'fugindo';
      const fator = ehLivre
        ? (atual.cansado ? FATOR_CANSADO_LIVRE : FATOR_FUGA_LIVRE)
        : (atual.cansado ? FATOR_CANSADO : FATOR_FUGA);
      const velBase = ehLivre
        ? (VELOCIDADE_LIVRE_POR_NIVEL[estado.nivel] ?? VELOCIDADE_LIVRE_POR_NIVEL.curto)
        : (VELOCIDADE_POR_NIVEL[estado.nivel] ?? VELOCIDADE_POR_NIVEL.curto);
      const vel = fator * velBase;
      atual.s = Math.min(atual.rota.comprimentoTotal, atual.s + vel * dt);
      if (!atual.avisouCorreu) {
        atual.avisouCorreu = true;
        eventos.push({ tipo: 'bandidoCorreu', missao });
      }
    }

    // Depois do último cruzamento sorteado (2/3/4 pelo nível) ele cansa e a polícia alcança.
    if (!atual.cansado && atual.s >= (atual.rota.sCansa ?? Infinity)) {
      atual.cansado = true;
      eventos.push({ tipo: 'bandidoCansou', missao });
    }

    return {
      estado: {
        ...estado,
        bandido: atual,
        tentativas,
        ajudaVisivel,
        // Luzes da sirene piscam durante toda a perseguição (som só quando a criança toca).
        sirene: Math.max(estado.sirene || 0, 0.5),
      },
      eventos,
      cumprida: false,
    };
  },
});
