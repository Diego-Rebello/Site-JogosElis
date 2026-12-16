/**
 * missoes/entrega.js — entrega pendurada (P20, Etapa E4): uma caixa em cima dos contêineres do
 * Porto vai para o Sítio (na frente do celeiro ou na casa do vovô) ou para o telhado de um
 * prédio alto do Centro Alto. Parado em cima da caixa, 3 toques: o gancho desce, prende a caixa
 * e sobe. Ela vai pendurada embaixo do helicóptero; parado em cima do lugar, 1 toque solta.
 *
 * Fases (guardadas na missão): `pegar` → (ação `gancho`) → `levar` → (ação `soltar`) → cumprida.
 * Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { alturaDoChaoEm } from '../helicoptero.js';
import { criarSorteio } from '../sorteio.js';
import {
  ALTURA_SOBRE_O_TELHADO,
  avancarAcaoNoAr,
  caboAte,
  mudarMissaoAtual,
  paradoEmCima,
  pedirAcaoNoAr,
  prediosAltosDoMapa,
  progressoDosPassos,
  somarFeito,
} from './helicoptero-comum.js';
import { registrarMissao } from './registro.js';

const RAIO_DESCER = 8;
/** Cabo do guincho (m) com a caixa pendurada durante a viagem (sem a cesta: a caixa no gancho). */
const CABO_DA_VIAGEM = 1.6;
/** Altura (m) da caixa: o cabo para em cima dela. */
export const ALTURA_DA_CAIXA = 1.1;

export const FALAS_ENTREGA = Object.freeze({
  pedido: 'Entrega no Porto! Voa até a caixa em cima dos contêineres e para em cima dela!',
  pegou: destino => `A caixa está no gancho! Agora leva ela ${destino.ondeFala}!`,
  chegou: 'Chegamos! Aperta o botão para soltar a caixa!',
  acerto: 'Entrega feita! A caixa chegou direitinho!',
});

/** Onde a caixa está: em cima da pilha de contêineres do Porto que fica fora do guindaste. */
export function lugarDaCaixa(mapa = MAPA) {
  const pilhas = (mapa?.construcoes || [])
    .filter(c => c.tipo === 'conteineres')
    .map(c => ({ c, topo: 0.2 + (c.altura || 2.6), livre: alturaDoChaoEm(c.x, c.z, mapa, 3.2) }))
    // Sem o braço do guindaste por cima (o topo da pilha é o mais alto ali).
    .filter(p => p.livre <= p.topo + 0.5)
    .sort((a, b) => b.topo - a.topo);
  const p = pilhas[0];
  if (!p) return null;
  return { id: 'caixa-do-porto', tipo: 'caixa', x: p.c.x, z: p.c.z, y: p.topo };
}

/** Destinos: dois lugares no chão do Sítio e os telhados dos prédios altos. */
export function destinosDaEntrega(mapa = MAPA) {
  const sitio = [
    { id: 'sitio-celeiro', x: 66, z: -54, ondeFala: 'para o Sítio do Vovô, na frente do celeiro' },
    { id: 'sitio-casa', x: 114, z: -62, ondeFala: 'para o Sítio do Vovô, na casa do vovô' },
  ].map(d => ({ ...d, tipo: 'entrega', y: alturaDoChaoEm(d.x, d.z, mapa, 0.5) }));
  const predios = prediosAltosDoMapa(mapa).map(p => ({
    ...p, tipo: 'entrega', ondeFala: 'para o telhado do prédio alto do Centro Alto',
  }));
  return [...sitio, ...predios];
}

/** Ainda pegando a caixa (indo até ela ou com o gancho descendo)? */
function pegando(missao) {
  return missao?.fase === 'pegar' || missao?.fase === 'prendendo';
}

/** Para onde ele vai agora: a caixa (pegando) ou o destino. */
function alvoDaFase(missao) {
  return (pegando(missao) ? missao?.caixa : missao?.lugar) || null;
}

function pontoBaixo(lugar) {
  return { x: lugar.x, z: lugar.z, raio: RAIO_DESCER, altura: lugar.y + ALTURA_DA_CAIXA + ALTURA_SOBRE_O_TELHADO };
}

export const missaoEntrega = registrarMissao({
  tipo: 'entrega',
  veiculos: ['helicoptero'],
  familia: 'trabalho',
  duracaoEstimada: 80,
  voa: true,
  sorteiaLugar: true,
  prepararMissao: ({ mapa = MAPA, sortear = Math.random, historico = {}, lugarForcado = null } = {}) => {
    const lugar = lugarDaCaixa(mapa);
    const destinos = destinosDaEntrega(mapa);
    if (!lugar || !destinos.length) return null;
    let destino = lugarForcado ? destinos.find(d => d.id === lugarForcado) : null;
    if (!destino) {
      const s = criarSorteio(sortear);
      const recentes = new Set(historico?.entrega || []);
      // Metade das vezes o Sítio, metade o Centro Alto.
      const doSitio = destinos.filter(d => d.id.startsWith('sitio'));
      const doCentro = destinos.filter(d => !d.id.startsWith('sitio'));
      const grupo = s.escolher([doSitio, doCentro]);
      const livres = grupo.filter(d => !recentes.has(d.id));
      destino = s.escolher(livres.length ? livres : grupo);
    }
    // O destino é o “lugar” do histórico (a caixa está sempre no mesmo lugar).
    return { tipo: 'entrega', lugar: destino, caixa: lugar, fase: 'pegar', preparada: true };
  },
  texto: missao => (pegando(missao) ? 'Pegar a caixa' : 'Entregar a caixa'),
  icone: () => 'cidade/caixa.svg',
  falaPedido: () => FALAS_ENTREGA.pedido,
  falaAcerto: () => FALAS_ENTREGA.acerto,
  falaErro: () => null,
  alvoAtual: missao => alvoDaFase(missao),
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: () => null,
  pontosBaixos: missao => {
    if (!missao?.caixa) return [];
    return [pontoBaixo(alvoDaFase(missao))];
  },
  enquadramentoDaAcao: (missao, estado) => {
    const alvo = alvoDaFase(missao);
    return {
      pontoAlvo: alvo || null,
      alturaFoco: ((estado?.carro?.y ?? 0) + (alvo?.y ?? 0)) / 2,
      distanciaLateral: 15,
      distanciaFrontal: 2,
      altura: 1.5,
    };
  },
  cameraDeCima: (missao, estado) => {
    const alvo = alvoDaFase(missao);
    if (!alvo || !estado?.carro) return false;
    return Math.hypot(estado.carro.x - alvo.x, estado.carro.z - alvo.z) <= 9;
  },
  avancar: (estado, missao, dt, entrada) => {
    const carro = estado.carro || {};
    if (!missao?.caixa || !missao?.lugar) return null;

    if (estado.acao?.acao === 'gancho') {
      const res = avancarAcaoNoAr(estado, dt, entrada);
      if (!res.concluiu) return { estado: { acao: res.acao }, eventos: res.eventos, cumprida: false };
      return {
        estado: { acao: null, missoes: mudarMissaoAtual(estado, { fase: 'levar' }) },
        eventos: [...res.eventos, { tipo: 'caixaNoGancho', missao, destino: missao.lugar }],
        cumprida: false,
      };
    }
    if (estado.acao?.acao === 'soltar') {
      const res = avancarAcaoNoAr(estado, dt, entrada);
      if (!res.concluiu) return { estado: { acao: res.acao }, eventos: res.eventos, cumprida: false };
      return {
        estado: { acao: null, feitos: somarFeito(estado, 'entregasNoAr') },
        eventos: res.eventos,
        cumprida: true,
        alvo: missao.lugar,
      };
    }

    const alvo = alvoDaFase(missao);
    if (!paradoEmCima(carro, alvo, { alturaMaxima: ALTURA_DA_CAIXA + ALTURA_SOBRE_O_TELHADO + 2.5 })) return null;
    if (pegando(missao)) {
      return pedirAcaoNoAr(estado, missao, 'gancho', missao.caixa, { fase: 'prendendo' });
    }
    // Soltar é um toque só.
    return pedirAcaoNoAr(estado, missao, 'soltar', missao.lugar, { fase: 'soltando' }, { total: 1 });
  },
  visualDoHelicoptero: (missao, estado) => {
    if (!missao?.caixa) return {};
    const carro = estado.carro || {};
    const caixaParada = { chave: 'caixa', tipo: 'caixa', x: missao.caixa.x, y: missao.caixa.y, z: missao.caixa.z };
    const destino = missao.lugar;
    const anelDestino = { chave: 'anel-entrega', tipo: 'anelNoAlvo', x: destino.x, y: destino.y, z: destino.z, raio: 2.4 };
    if (estado.acao?.acao === 'gancho') {
      const [desce, prende, sobe] = progressoDosPassos(estado.acao);
      const comprido = caboAte(carro, missao.caixa.y + ALTURA_DA_CAIXA);
      const cabo = CABO_DA_VIAGEM + (comprido - CABO_DA_VIAGEM) * desce * (1 - sobe);
      return {
        cesta: cabo, semCesta: true,
        desenhos: [{ ...caixaParada, presa: prende > 0.5 ? 1 : 0, balanco: prende }],
      };
    }
    if (estado.acao?.acao === 'soltar') {
      const [solta] = progressoDosPassos(estado.acao);
      const comprido = caboAte(carro, destino.y + ALTURA_DA_CAIXA);
      return {
        cesta: CABO_DA_VIAGEM + (comprido - CABO_DA_VIAGEM) * solta, semCesta: true,
        desenhos: [{ ...caixaParada, presa: 1 }],
      };
    }
    if (missao.fase === 'levar') {
      return { cesta: CABO_DA_VIAGEM, semCesta: true, desenhos: [{ ...caixaParada, presa: 1 }, anelDestino] };
    }
    return {
      desenhos: [
        { ...caixaParada, presa: 0 },
        { chave: 'anel-caixa', tipo: 'anelNoAlvo', x: missao.caixa.x, y: missao.caixa.y, z: missao.caixa.z, raio: 2.4 },
      ],
    };
  },
});
