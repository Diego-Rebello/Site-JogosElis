/**
 * missoes/socorro.js — missão da ambulância (P19, seções 1.2–1.7 e 2.2):
 * buscar um bichinho em uma das 7 casas do socorro com a maca (3 toques) e levar
 * até o hospital.
 *
 * Módulo puro: sem three, sem DOM.
 */
import { avancarAcao, criarAcao } from '../acao.js';
import { BICO_ANTES_DO_PACIENTE, MAPA } from '../mapa.js';
import { criarSorteio, pontoDeParadaDoLote, sortearLugar } from '../sorteio.js';
import { frenteDoVeiculo } from '../veiculos.js';
import { BICHOS, LISTA_BICHOS } from './passageiro.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

// A maca sai pela porta lateral, vira e anda até a frente do hospital (correção da parada):
// o caminho ficou mais longo, então ida e volta ganharam tempo (eram 1,2 s e 0,8 s).
export const LINHA_DO_TEMPO_DA_ENTREGA = Object.freeze({
  portas: 0.4,
  ateAPorta: 1.7,
  entra: 0.6,
  cuidado: 1.5,
  sai: 1.3,
});

export const DESPEDIDA = Object.freeze({
  aceno: 1.2,
  vaiEmbora: 2.0,
});

export const DODOIS = Object.freeze({
  galo: Object.freeze({
    id: 'galo',
    cuidado: 'gelo',
    motivo: 'bateu a cabeça',
    perguntaCartao: 'O que ajuda o galo?',
    perguntaFala: 'bateu a cabeça e ficou com um galo. O que ajuda?',
    acerto: 'Isso! O gelo ajuda o galo a passar.',
    erradoDoItem: 'O gelo é para o galo. Tenta de novo!',
    dica: 'É o gelo! Toque no gelo.',
  }),
  arranhao: Object.freeze({
    id: 'arranhao',
    cuidado: 'curativo',
    motivo: 'ralou a testa',
    perguntaCartao: 'O que ajuda o machucado?',
    perguntaFala: 'ralou a testa. O que ajuda?',
    acerto: 'Isso! O curativo protege o machucado.',
    erradoDoItem: 'O curativo é para quando rala. Tenta de novo!',
    dica: 'É o curativo! Toque no curativo.',
  }),
  febre: Object.freeze({
    id: 'febre',
    cuidado: 'termometro',
    motivo: 'está com febre',
    perguntaCartao: 'O que ajuda na febre?',
    perguntaFala: 'está com febre. O que ajuda?',
    acerto: 'Isso! O termômetro mede a febre. Agora ele descansa.',
    erradoDoItem: 'O termômetro é para a febre. Tenta de novo!',
    dica: 'É o termômetro! Toque no termômetro.',
  }),
});

export const LISTA_DODOIS = Object.freeze(Object.keys(DODOIS));

const FALA_ERRADO_POR_CUIDADO = Object.freeze({
  gelo: DODOIS.galo.erradoDoItem,
  curativo: DODOIS.arranhao.erradoDoItem,
  termometro: DODOIS.febre.erradoDoItem,
});

const CUIDADOS_VALIDOS = new Set(Object.keys(FALA_ERRADO_POR_CUIDADO));

export function falaPerguntaConsultorio(bicho, dodoi) {
  const info = DODOIS[dodoi];
  if (!info) return '';
  return `O ${nomeDoBicho(bicho)} ${info.perguntaFala}`;
}

export function falaErroConsultorio(itemTocado) {
  return FALA_ERRADO_POR_CUIDADO[itemTocado] || '';
}

export function falaAcertoConsultorio(dodoi) {
  return DODOIS[dodoi]?.acerto || '';
}

export function falaDicaConsultorio(dodoi) {
  return DODOIS[dodoi]?.dica || '';
}

const cacheAlvoHospital = new WeakMap();

/** Alvo do hospital derivado do mapa atual (com parada no eixo da rua z = −22). */
export function alvoDoHospital(mapa = MAPA) {
  if (!mapa?.hospital) return null;
  if (cacheAlvoHospital.has(mapa)) return cacheAlvoHospital.get(mapa);
  const hosp = mapa.hospital;
  const loc = pontoDeParadaDoLote(hosp, mapa);
  const parada = loc?.parada || hosp.parada || null;
  const aresta = loc?.aresta || hosp.aresta || null;
  const alvo = parada && aresta
    ? Object.freeze({
        id: 'hospital',
        tipo: 'hospital',
        x: hosp.x,
        z: hosp.z,
        rotacaoY: hosp.rotacaoY ?? Math.PI,
        parada: Object.freeze({ x: parada.x, z: parada.z }),
        aresta: Object.freeze([...aresta]),
      })
    : null;
  cacheAlvoHospital.set(mapa, alvo);
  return alvo;
}

/** True enquanto a missão atual é `socorro` (luzes de emergência piscam durante o chamado). */
export function luzesDeEmergencia(estado) {
  if (!estado || estado.concluido) return false;
  if ((estado.veiculo || 'carro') !== 'ambulancia') return false;
  const atual = estado.missoes?.[estado.indiceMissao || 0];
  return atual?.tipo === 'socorro';
}

/** True enquanto a ambulância está na entrega no hospital ou no consultório (setas travadas). */
export function socorroTravaOCarro(estado) {
  const fase = estado?.socorro?.fase;
  return fase === 'entregando' || fase === 'consulta';
}

function nomeDoBicho(bicho) {
  return BICHOS[bicho]?.nome || 'bichinho';
}

export const missaoSocorro = registrarMissao({
  tipo: 'socorro',
  veiculos: ['ambulancia'],
  familia: 'trabalho',
  duracaoEstimada: 55,
  sorteiaLugar: true,
  enquadramentoDaAcao: (missao, estado, mapa = MAPA) => {
    const fase = estado?.socorro?.fase;
    if (fase === 'entregando' || fase === 'consulta') {
      return {
        modo: 'lote',
        pontoAlvo: mapa?.hospital?.entrada || mapa?.hospital || null,
        distanciaLateral: 5.0,
        distanciaFrontal: 5.2,
        altura: 4.2,
        alturaFoco: 1.5,
      };
    }
    return {
      modo: 'lote',
      pontoAlvo: missao?.lugar?.paciente || missao?.lugar || null,
      distanciaLateral: 5.0,
      distanciaFrontal: 5.2,
      altura: 4.0,
      alturaFoco: 1.2,
    };
  },
  // Nos dois sentidos, a ambulância para com o bico 1 m antes do paciente (ou da porta do
  // hospital), sem passar do anel; a maca sai pela porta lateral e vai até ele.
  distanciaDeParada: (missao, alvo, estado, { distEixo, comprimento }) => {
    const d = distEixo - frenteDoVeiculo(estado?.veiculo || 'ambulancia') - BICO_ANTES_DO_PACIENTE;
    return Math.max(0.1, Math.min(comprimento - 0.1, d));
  },
  prepararMissao: ({
    estado,
    mapa = MAPA,
    sortear = Math.random,
    historico = {},
    lugarForcado = null,
    ocupados = [],
  } = {}) => {
    const histCasa = (historico?.socorro || []).slice(-1);
    let lugar = sortearLugar('socorro', {
      estado,
      mapa,
      sortear,
      historico: { socorro: histCasa },
      lugarForcado,
      ocupados,
    });
    if (!lugar && !lugarForcado) {
      lugar = sortearLugar('socorro', { estado, mapa, sortear, historico: {}, ocupados });
    }
    if (!lugar) return null;

    const { escolher } = criarSorteio(sortear);
    const ultimoBicho = historico?.socorroBicho?.slice(-1)?.[0] || null;
    const bichosLivres = LISTA_BICHOS.filter(b => b !== ultimoBicho);
    const bicho = escolher(bichosLivres.length ? bichosLivres : LISTA_BICHOS) || 'coelho';

    const ultimoDodoi = historico?.socorroDodoi?.slice(-1)?.[0] || null;
    const dodoisLivres = LISTA_DODOIS.filter(d => d !== ultimoDodoi);
    const dodoi = escolher(dodoisLivres.length ? dodoisLivres : LISTA_DODOIS) || 'galo';

    return {
      tipo: 'socorro',
      lugar,
      bicho,
      dodoi,
      aBordo: false,
      preparada: true,
      outrosLugares: {
        socorroBicho: bicho,
        socorroDodoi: dodoi,
      },
    };
  },
  texto: missao => {
    if (missao?.aBordo) {
      return `Levar o ${nomeDoBicho(missao.bicho)} ao hospital`;
    }
    return missao?.lugar?.numero ? `Socorro na casa ${missao.lugar.numero}` : 'Socorro';
  },
  icone: missao => (missao?.aBordo ? 'cidade/hospital.svg' : 'cidade/ambulancia.svg'),
  falaPedido: missao => {
    const bicho = nomeDoBicho(missao?.bicho);
    if (missao?.aBordo) {
      return `Leve o ${bicho} para o hospital. Siga a cruz vermelha!`;
    }
    const infoDodoi = missao?.dodoi ? DODOIS[missao.dodoi] : null;
    if (infoDodoi) {
      if (missao?.lugar?.numero) {
        return `Alô, ambulância! O ${bicho} ${infoDodoi.motivo} na casa número ${numeroPorExtenso(missao.lugar.numero)}. Siga a cruz vermelha!`;
      }
      return `Alô, ambulância! O ${bicho} ${infoDodoi.motivo}. Siga a cruz vermelha!`;
    }
    if (missao?.lugar?.numero) {
      return `Alô, ambulância! O ${bicho} precisa de ajuda na casa número ${numeroPorExtenso(missao.lugar.numero)}. Siga a cruz vermelha!`;
    }
    return `Alô, ambulância! O ${bicho} precisa de ajuda. Siga a cruz vermelha!`;
  },
  falaAcerto: missao => `O ${nomeDoBicho(missao?.bicho)} ficou bom! Obrigado, ambulância!`,
  falaErro: () => null,
  alvoAtual: (missao, _estado, mapa = MAPA) => (missao?.aBordo ? alvoDoHospital(mapa) : (missao?.lugar || null)),
  paraEm: (missao, alvo) => {
    if (missao?.aBordo) return Boolean(alvo?.tipo === 'hospital' && alvo.id === 'hospital');
    return Boolean(missao?.lugar && alvo?.tipo === 'casaDoSocorro' && alvo.id === missao.lugar.id);
  },
  ehCerto: (missao, alvo) => {
    if (missao?.aBordo) return Boolean(alvo?.tipo === 'hospital' && alvo.id === 'hospital');
    return Boolean(missao?.lugar && alvo?.tipo === 'casaDoSocorro' && alvo.id === missao.lugar.id);
  },
  aoParar: (estado, missao, alvo) => {
    if (missao?.aBordo && alvo?.tipo === 'hospital') {
      return {
        estado: {
          ...estado,
          socorro: { ...(estado.socorro || {}), fase: 'entregando', t: 0, entrouEmitido: false },
        },
        eventos: [{ tipo: 'chegouNoHospital', missao, alvo }],
        cumprida: false,
        zerarAjuda: true,
      };
    }
    return {
      estado: {
        ...estado,
        socorro: { fase: 'maca', t: 0, cuidado: null, erros: 0, parado: 0 },
        acao: criarAcao('maca'),
      },
      eventos: [{ tipo: 'acaoPedida', acao: 'maca', missao, alvo }],
      cumprida: false,
      zerarAjuda: true,
    };
  },
  avancar: (estado, missao, dt, entrada, mapa = MAPA) => {
    const fase = estado?.socorro?.fase;
    const dtPos = Math.max(0, Number(dt) || 0);
    if (fase === 'consulta') {
      const dodoi = missao?.dodoi;
      const infoDodoi = dodoi ? DODOIS[dodoi] : null;
      const cuidadoCerto = infoDodoi?.cuidado || 'curativo';
      const tocado = CUIDADOS_VALIDOS.has(entrada?.cuidado) ? entrada.cuidado : null;
      const { portas, ateAPorta, entra } = LINHA_DO_TEMPO_DA_ENTREGA;
      const tEntra = portas + ateAPorta + entra;

      if (tocado) {
        if (tocado === cuidadoCerto) {
          return {
            estado: {
              ...estado,
              socorro: {
                ...estado.socorro,
                fase: 'entregando',
                t: tEntra,
                cuidado: tocado,
              },
              feitos: {
                ...(estado.feitos || {}),
                consultas: (estado.feitos?.consultas || 0) + 1,
              },
            },
            eventos: [{ tipo: 'consultaCerta', bicho: missao.bicho, dodoi, cuidado: tocado }],
            cumprida: false,
          };
        }
        const erros = (estado.socorro.erros || 0) + 1;
        const eventos = [{ tipo: 'consultaErrada', bicho: missao.bicho, dodoi, tocado }];
        let dicaEmitida = Boolean(estado.socorro.dicaEmitida);
        if (erros >= 2 && !dicaEmitida) {
          dicaEmitida = true;
          eventos.push({ tipo: 'consultaDica', bicho: missao.bicho, dodoi, cuidado: cuidadoCerto });
        }
        return {
          estado: {
            ...estado,
            socorro: { ...estado.socorro, erros, parado: 0, dicaEmitida },
          },
          eventos,
          cumprida: false,
        };
      }

      const parado = (estado.socorro.parado || 0) + dtPos;
      const eventos = [];
      let perguntaRepetida = Boolean(estado.socorro.perguntaRepetida);
      let dicaEmitida = Boolean(estado.socorro.dicaEmitida);
      if (!perguntaRepetida && parado >= 10 - 1e-6) {
        perguntaRepetida = true;
        eventos.push({ tipo: 'consultaPedida', bicho: missao.bicho, dodoi, repetida: true });
      }
      if (!dicaEmitida && parado >= 20 - 1e-6) {
        dicaEmitida = true;
        eventos.push({ tipo: 'consultaDica', bicho: missao.bicho, dodoi, cuidado: cuidadoCerto });
      }
      return {
        estado: {
          ...estado,
          socorro: { ...estado.socorro, parado, perguntaRepetida, dicaEmitida },
        },
        eventos,
        cumprida: false,
      };
    }

    if (fase === 'entregando') {
      const { portas, ateAPorta, entra, cuidado, sai } = LINHA_DO_TEMPO_DA_ENTREGA;
      const tEntra = portas + ateAPorta + entra;
      const tTotal = tEntra + cuidado + sai;
      const t = (estado.socorro.t || 0) + dtPos;
      const eventos = [];
      let entrouEmitido = Boolean(estado.socorro.entrouEmitido);
      if (!entrouEmitido && t >= tEntra - 1e-6) {
        entrouEmitido = true;
        eventos.push({ tipo: 'pacienteEntrou', bicho: missao.bicho, dodoi: missao.dodoi || null });
        if (missao?.dodoi && DODOIS[missao.dodoi] && !estado.socorro.cuidado) {
          eventos.push({
            tipo: 'consultaPedida',
            bicho: missao.bicho,
            dodoi: missao.dodoi,
            repetida: false,
          });
          return {
            estado: {
              ...estado,
              socorro: {
                ...estado.socorro,
                fase: 'consulta',
                t: tEntra,
                entrouEmitido: true,
                erros: 0,
                parado: 0,
                perguntaRepetida: false,
                dicaEmitida: false,
              },
            },
            eventos,
            cumprida: false,
          };
        }
      }
      if (t >= tTotal - 1e-6) {
        const cuidadoResolvido = estado.socorro.cuidado || DODOIS[missao.dodoi]?.cuidado || 'curativo';
        eventos.push({
          tipo: 'pacienteCurado',
          bicho: missao.bicho,
          dodoi: missao.dodoi || null,
          cuidado: cuidadoResolvido,
        });
        return {
          estado: {
            ...estado,
            socorro: null,
            feitos: {
              ...(estado.feitos || {}),
              pacientes: (estado.feitos?.pacientes || 0) + 1,
            },
          },
          eventos,
          cumprida: true,
          alvo: alvoDoHospital(mapa),
        };
      }
      return {
        estado: {
          ...estado,
          socorro: { ...estado.socorro, t, entrouEmitido },
        },
        eventos,
        cumprida: false,
      };
    }
    if (fase !== 'maca' || !estado.acao || estado.acao.acao !== 'maca') return null;
    const res = avancarAcao(estado.acao, dt, entrada);
    const eventos = [...res.eventos];
    const passo2 = res.eventos.find(e => e.tipo === 'acaoPasso' && e.passo === 2);
    if (passo2) {
      eventos.push({ tipo: 'pacienteNaMaca', bicho: missao.bicho });
    }
    const concluiu = res.eventos.some(e => e.tipo === 'acaoConcluida');
    if (concluiu) {
      const missoes = (estado.missoes || []).map((m, i) => (
        i === (estado.indiceMissao || 0) ? { ...m, aBordo: true } : m
      ));
      eventos.push({ tipo: 'pacienteNaAmbulancia', bicho: missao.bicho });
      return {
        estado: {
          ...estado,
          missoes,
          acao: null,
          socorro: { ...estado.socorro, fase: 'a-caminho', t: 0 },
          tentativas: 0,
          ajudaVisivel: false,
        },
        eventos,
        cumprida: false,
      };
    }
    return {
      estado: {
        ...estado,
        acao: res.acao,
      },
      eventos,
      cumprida: false,
    };
  },
});
