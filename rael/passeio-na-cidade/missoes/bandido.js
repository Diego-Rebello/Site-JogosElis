/**
 * missoes/bandido.js — missão da polícia: perseguir o guaxinim que pegou um bolo
 * (seção 1.3, Etapa B3).
 *
 * Módulo puro: sem three, sem DOM.
 */
import { VELOCIDADE_POR_NIVEL } from '../jogo.js';
import { MAPA, caminhoMaisCurto, ehNoDePassagem, obterNo, saidasDoNo } from '../mapa.js';
import { CANDIDATOS, criarSorteio, distanciaPelaRota, sortearLugar } from '../sorteio.js';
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

/**
 * Gera uma rota de fuga do ponto de parada da casa roubada até um esconderijo (beco)
 * passando por 2/3/4 cruzamentos de decisão sem voltar nem repetir nó.
 */
export function gerarRotaDeFuga(casa, esconderijo, nivel = 'curto', mapa = MAPA, sortear = Math.random, estado = {}) {
  const { escolher } = criarSorteio(sortear);
  const metaDecisoes = CRUZAMENTOS_POR_NIVEL[nivel] ?? 2;
  const noDestino = esconderijo?.no || esconderijo?.id;
  if (!casa?.aresta || !noDestino) return null;

  const noInicio = casa.aresta[1];
  const noAnteriorInicio = casa.aresta[0];

  function buscarCaminhoAleatorio(origem, anterior, alvoId) {
    const visitados = new Set([anterior, origem]);
    const nos = [origem];
    let decisoes = 0;
    let atual = origem;
    let prev = anterior;

    for (let passo = 0; passo < 30; passo += 1) {
      // O beco do fim não conta: são os cruzamentos em que ele vira no caminho (os mesmos que
      // `pontos` marca com `ehDecisao`), e o plano pede 2, 3 ou 4 deles (seção 1.3).
      if (atual === alvoId) {
        return { nos, decisoes };
      }
      if (!ehNoDePassagem(atual, mapa)) decisoes += 1;
      const saidas = Object.values(saidasDoNo(atual, mapa)).filter(s => (
        s
        && s.no !== prev
        && !visitados.has(s.no)
        && !bloquearAresta(s.aresta, estado)
      ));
      if (!saidas.length) return null;
      const temAlvo = saidas.find(s => s.no === alvoId);
      let escolhido;
      if (temAlvo && decisoes >= metaDecisoes) {
        escolhido = temAlvo;
      } else {
        const livres = saidas.filter(s => s.no !== alvoId || decisoes >= metaDecisoes);
        escolhido = escolher(livres.length ? livres : saidas);
      }
      if (!escolhido) return null;
      prev = atual;
      atual = escolhido.no;
      visitados.add(atual);
      nos.push(atual);
    }
    return null;
  }

  let nosEscolhidos = null;
  let melhorDesvio = Infinity;
  for (let tentativa = 0; tentativa < 50; tentativa += 1) {
    const inicioAlternado = tentativa % 2 === 0 ? noInicio : noAnteriorInicio;
    const prevAlternado = tentativa % 2 === 0 ? noAnteriorInicio : noInicio;
    const achado = buscarCaminhoAleatorio(inicioAlternado, prevAlternado, noDestino);
    if (!achado) continue;
    const desvio = Math.abs(achado.decisoes - metaDecisoes);
    if (desvio === 0) {
      nosEscolhidos = achado.nos;
      break;
    }
    if (desvio < melhorDesvio) {
      melhorDesvio = desvio;
      nosEscolhidos = achado.nos;
    }
  }

  if (!nosEscolhidos) {
    const direto = caminhoMaisCurto(noInicio, noDestino, {
      mapa,
      bloquearPonte: !estado?.ponte?.baixa,
      bloquearPortao: !estado?.portao?.aberto,
    }) || caminhoMaisCurto(noAnteriorInicio, noDestino, {
      mapa,
      bloquearPonte: !estado?.ponte?.baixa,
      bloquearPortao: !estado?.portao?.aberto,
    });
    if (!direto) return null;
    nosEscolhidos = direto;
  }

  // Constrói pontos da rota a partir da parada da casa até 2 m antes da interdição do beco.
  const pontos = [];
  let sAcum = 0;
  const primeiroNo = obterNo(nosEscolhidos[0], mapa);
  const paradaCasa = casa.parada;
  pontos.push({
    x: paradaCasa.x,
    z: paradaCasa.z,
    s: 0,
    no: null,
    ehDecisao: false,
    aresta: casa.aresta,
  });

  if (Math.hypot(primeiroNo.x - paradaCasa.x, primeiroNo.z - paradaCasa.z) > 0.2) {
    sAcum += Math.hypot(primeiroNo.x - paradaCasa.x, primeiroNo.z - paradaCasa.z);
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

  // Avança 1 m após o nó sem saída (fica a 2 m da interdição, que fica a 3 m do nó).
  const interdicao = (mapa.interdicoes || []).find(item => item.no === noDestino);
  if (interdicao) {
    const noFim = obterNo(noDestino, mapa);
    const dx = interdicao.x - noFim.x;
    const dz = interdicao.z - noFim.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 2.2) {
      const recuo = dist - 2;
      const fimX = noFim.x + (dx / dist) * recuo;
      const fimZ = noFim.z + (dz / dist) * recuo;
      sAcum += recuo;
      pontos.push({
        x: fimX,
        z: fimZ,
        s: sAcum,
        no: noDestino,
        ehDecisao: false,
        aresta: pontos.at(-1)?.aresta || [nosEscolhidos.at(-2) || noDestino, noDestino],
      });
    }
  }

  const nosUnicos = nosEscolhidos.filter((n, i) => nosEscolhidos.indexOf(n) === i);
  return {
    nos: nosUnicos,
    pontos,
    comprimentoTotal: sAcum,
  };
}

function posCarroNaRua(carro, mapa) {
  if (carro.no) {
    const no = obterNo(carro.no, mapa);
    return no ? { x: no.x, z: no.z } : { x: 0, z: 0 };
  }
  if (carro.trecho) {
    const a = obterNo(carro.trecho.de, mapa);
    const b = obterNo(carro.trecho.para, mapa);
    if (a && b) {
      const f = carro.trecho.comprimento > 0 ? carro.trecho.distancia / carro.trecho.comprimento : 0;
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
    }
  }
  return { x: 0, z: 0 };
}

function criarAlvoDoBandido(bandido, missao, mapa = MAPA) {
  const pos = bandido?.rota ? pontoDaRota(bandido.rota, bandido.s) : null;
  if (!pos) return missao?.esconderijo || null;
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

function carroAfastandoDoGuaxinim(carro, alvoBandido, mapa) {
  if (!carro?.trecho || !alvoBandido?.parada) return false;
  const distDe = distanciaPelaRota(carro.trecho.de, alvoBandido, { mapa });
  const distPara = distanciaPelaRota(carro.trecho.para, alvoBandido, { mapa });
  if (!Number.isFinite(distDe) || !Number.isFinite(distPara)) return false;
  return distPara > distDe + 1e-3;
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
    lugarForcado = null,
    ocupados = [],
  } = {}) => {
    const { escolher, embaralhar } = criarSorteio(sortear);
    const casas = CANDIDATOS.entrega(mapa);
    if (!casas.length) return null;
    // Sem repetir as últimas 3 casas roubadas (1.2, filtro 5); `bandidoCasa` é gravado no
    // histórico por `prepararMissaoAtual` (campo `outrosLugares`).
    const historicoCasas = (historico?.bandidoCasa || []).slice(-3);
    const casasLivres = casas.filter(c => !historicoCasas.includes(c.id));
    const casaSorteada = escolher(casasLivres.length ? casasLivres : casas);

    // A rota precisa de 2, 3 ou 4 cruzamentos (1.3, passo 1). O mapa é pequeno: de algumas
    // casas, o beco sorteado fica a um cruzamento só. Então tenta os outros becos (fora do
    // histórico) e, se nenhum der o número certo, as outras casas livres; fica com o primeiro
    // par exato ou, sem nenhum, com o mais perto do número pedido.
    const nivel = estado?.nivel || 'curto';
    const meta = CRUZAMENTOS_POR_NIVEL[nivel] ?? 2;
    const historicoBecos = historico?.bandido || [];
    const ordemDasCasas = [casaSorteada, ...embaralhar(casasLivres.filter(c => c.id !== casaSorteada.id))];
    let melhor = null;
    for (const casa of ordemDasCasas) {
      const sorteado = sortearLugar('bandido', {
        estado,
        mapa,
        sortear,
        historico,
        lugarForcado,
        ocupados,
        origem: casa.aresta?.[0],
      }) || CANDIDATOS.bandido(mapa)[0];
      if (!sorteado) continue;
      const outros = lugarForcado ? [] : embaralhar(CANDIDATOS.bandido(mapa)
        .filter(c => c.id !== sorteado.id && !historicoBecos.includes(c.id)));
      for (const candidato of [sorteado, ...outros]) {
        const rotaCandidata = gerarRotaDeFuga(casa, candidato, nivel, mapa, sortear, estado);
        if (!rotaCandidata) continue;
        const desvio = Math.abs(rotaCandidata.pontos.filter(p => p.ehDecisao).length - meta);
        if (!melhor || desvio < melhor.desvio) melhor = { casa, esconderijo: candidato, rota: rotaCandidata, desvio };
        if (desvio === 0) break;
      }
      if (melhor?.desvio === 0) break;
    }
    if (!melhor) return null;
    const { casa, esconderijo, rota } = melhor;

    const sInicial = Math.min(rota.comprimentoTotal, 2.5);
    return {
      tipo: 'bandido',
      casa,
      casaNumero: casa.numero,
      lugar: esconderijo,
      esconderijo,
      rota,
      bandidoInicial: {
        esconderijoId: esconderijo.id,
        rota,
        s: sInicial,
        fase: 'esperando',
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
    const b = (estado?.bandido && estado.bandido.fase !== 'pego' && estado.bandido.esconderijoId === missao?.esconderijo?.id)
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
      && estado.bandido.esconderijoId === missao?.esconderijo?.id;
    const atual = bAtivo ? { ...estado.bandido } : { ...missao.bandidoInicial };
    if (!atual?.rota || atual.fase === 'pego') return null;

    const eventos = [];
    let tentativas = estado.tentativas || 0;
    let ajudaVisivel = Boolean(estado.ajudaVisivel);
    const alvoAtual = criarAlvoDoBandido(atual, missao, mapa);
    const distRota = distanciaPelaRota(estado.carro, alvoAtual, {
      mapa,
      bloquearPonte: !estado.ponte?.baixa,
      bloquearPortao: !estado.portao?.aberto,
    });
    const posCarro = posCarroNaRua(estado.carro, mapa);
    const frente = frenteDoVeiculo(estado.veiculo || 'policia');
    const distEuclidiana = Math.hypot(posCarro.x - alvoAtual.x, posCarro.z - alvoAtual.z);
    const distFrente = Math.max(0, distEuclidiana - frente);
    const noFim = atual.s >= atual.rota.comprimentoTotal - 0.05;

    // Pego quando o carro da polícia chega a <= 3,2 m da frente no beco (ou encurralado).
    if ((noFim || atual.fase === 'encurralado') && distFrente <= 3.2) {
      atual.fase = 'pego';
      const itens = [...(estado.itens || [])];
      if (!itens.includes('bolo')) itens.push('bolo');
      const missoes = [...(estado.missoes || [])];
      const jaTemDevolucao = missoes[estado.indiceMissao + 1]?.tipo === 'levar'
        && missoes[estado.indiceMissao + 1]?.item === 'bolo';
      if (!jaTemDevolucao) {
        missoes.splice(estado.indiceMissao + 1, 0, {
          tipo: 'levar',
          item: 'bolo',
          numero: missao.casaNumero,
          preparada: true,
        });
      }
      const feitos = { ...(estado.feitos || {}), bandidos: (estado.feitos?.bandidos || 0) + 1 };
      eventos.push({ tipo: 'bandidoPego', missao });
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
        eventos,
        cumprida: true,
        alvo: alvoAtual,
      };
    }

    // Erro de direção: o carro virou para o lado errado e está se afastando pela rota.
    const afastando = carroAfastandoDoGuaxinim(estado.carro, alvoAtual, mapa);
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
      const vel = 1.15 * (VELOCIDADE_POR_NIVEL[estado.nivel] ?? VELOCIDADE_POR_NIVEL.curto);
      atual.s = Math.min(atual.rota.comprimentoTotal, atual.s + vel * dt);
      if (!atual.avisouCorreu) {
        atual.avisouCorreu = true;
        eventos.push({ tipo: 'bandidoCorreu', missao });
      }
      if (atual.s >= atual.rota.comprimentoTotal - 0.05) {
        atual.fase = 'encurralado';
        if (!atual.avisouEncurralado) {
          atual.avisouEncurralado = true;
          eventos.push({ tipo: 'bandidoEncurralado', missao });
        }
      }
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
