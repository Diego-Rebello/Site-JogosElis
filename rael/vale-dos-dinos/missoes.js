// missoes.js — motor puro de missões orientado a dados do Vale dos Dinos (PURO: sem three e sem DOM).
// Tipos: levar (1, 2), juntar (3), quebrar (4), achar (5), rastrear (6),
// banho (7), escorregador (8), argolas (10) e festa (12, em festa.js). Item na mão nunca é salvo.

import { MISSAO_POR_ID, MISSOES, PEGADAS_M6 } from './dados.js';
import { RAIO_AVISO } from './estrelas.js';
import { lugarAgora, missaoAberta } from './lugares.js';
import * as V from './vale.js';

export const RAIO_INICIAR_AMIGO = 8.0;
export const RAIO_PEGAR_ITEM = 2.4;
export const RAIO_PEGAR_FILHOTE = 2.6;
export const RAIO_RUGIDO_FRUTA = 7.0;
export const RAIO_ACHAR_ESCONDE = 3.0;
export const RAIO_RISADINHA_ESCONDE = 12.0;
export const RAIO_FIM_M6 = 3.2;
export const RAIO_TCHAU_M6 = 6; // antes de encostar: de perto o próprio dino tapa o bichinho
export const RAIO_BANHO = 9.0;
export const CARGAS_AGUA_BOCA = 3;
export const LIMITE_ENCHER_BOCA = -0.35;
export const PONTO_ENCHER_BOCA = Object.freeze({ x: 53, z: 3 });
export const RAIO_ESCORREGADOR = 6.0;
export const DURACAO_ESCORREGADOR = 1.6;
export const RAIO_ARGOLA = 4.5;
export const TRAVA_ARGOLA = 12; // m: de longe a argola vira de frente para ele; mais perto do que isto, fica parada

const TIPOS_PEGADA_M6 = Object.freeze(['garra', 'gorda', 'redonda']);
const FINS_M6 = Object.freeze(['m6-fim-certo', 'm6-fim-2', 'm6-fim-3']);

/** Rotaciona de forma determinística a pegada certa e o destino certo a cada repetição da M6 (D10). */
export function configuracaoM6(vezes = 0) {
  const v = Math.max(0, Math.floor(Number(vezes) || 0));
  const idxTipo = v % 3;
  const idxFim = (v * 2) % 3;
  const tipoCerto = TIPOS_PEGADA_M6[idxTipo];
  const fimCerto = FINS_M6[idxFim];
  const outrosTipos = TIPOS_PEGADA_M6.filter(t => t !== tipoCerto);
  const outrosFins = FINS_M6.filter(f => f !== fimCerto);
  const rastros = [
    { fimId: fimCerto, tipo: tipoCerto, figura: PEGADAS_M6[tipoCerto].figura, certo: true },
    { fimId: outrosFins[0], tipo: outrosTipos[0], figura: PEGADAS_M6[outrosTipos[0]].figura, certo: false },
    { fimId: outrosFins[1], tipo: outrosTipos[1], figura: PEGADAS_M6[outrosTipos[1]].figura, certo: false },
  ];
  return {
    vezes: v,
    tipoCerto,
    fimCerto,
    figuraCerta: PEGADAS_M6[tipoCerto].figura,
    rastros,
  };
}

/** Missão que pede um dino que ainda não nasceu (as pedras da M4) espera: não sobe à tela nem vira ajuda. */
export function podeFazerMissao(def, nascidos = ['rex']) {
  return !def.dino || nascidos.includes(def.dino);
}

/** A festa (M12) espera as outras 11. Não precisa das 60 estrelas. */
export function festaLiberada(estado) {
  return MISSOES.every(m => m.tipo === 'festa' || !m.ativa || estado?.concluidas?.[m.id]?.feita);
}

export { missaoAberta };

/**
 * Repetir (D10): só depois das 12 prontas, para nenhuma repetição entrar na frente do que falta. Ele se afasta do amigo e
 * volta. Onde não há amigo, o convite é o lugar: o Campo das Pedras, o esqueleto e a cratera. A M6 e a festa têm conta própria.
 */
const CONVITES = Object.freeze({
  m4: { ponto: V.PONTO_POR_ID['m4-pedra-2'], raio: 9 },
  m9: { ponto: V.PONTO_POR_ID['m9-esqueleto'], raio: 9 },
  m11: { ponto: V.CRATERA, raio: 11 },
});
const RAIO_DO_CONVITE = 6;
const LONGE_DO_CONVITE = 6; // m a mais, para ele ter mesmo ido embora

export function tudoFeito(estado) {
  return MISSOES.every(m => !m.ativa || estado?.concluidas?.[m.id]?.feita);
}

/** Mostrar o balão do amigo: a missão está aberta, ou é só encostar nele para repetir. */
export function temConvite(estado, id) {
  return missaoAberta(estado, id) || Boolean(estado?.prontas?.[id]);
}

function talvezRepetir(estado, def, { x, z, noAlto, nascidos }, eventos) {
  if (def.tipo === 'rastrear' || !tudoFeito(estado)) return;
  const { ponto, raio } = CONVITES[def.id] ?? { ponto: V.PONTO_POR_ID[def.amigo], raio: RAIO_DO_CONVITE };
  const dist = Math.hypot(ponto.x - x, ponto.z - z);
  if (dist > raio + LONGE_DO_CONVITE) estado.prontas[def.id] = true;
  if (!estado.prontas[def.id] || dist > raio || estado.carregando || estado.seguindo.length > 0) return;
  if ((noAlto && def.dino !== 'ptero') || !podeFazerMissao(def, nascidos)) return;
  delete estado.prontas[def.id];
  abrirMissao(estado, def.id);
  ativarMissao(estado, def, eventos);
  eventos.repetiu = { id: def.id, x: ponto.x, z: ponto.z };
}

/** A fruta leva este tempo para cair e quicar; só depois dá para pegar, senão ela pula do ar para a cabeça. */
export const TEMPO_QUEDA_FRUTA = 0.55;

const CHOCAR_POR_TOTAL = Object.freeze([
  Object.freeze({ meta: 3, especie: 'tri' }),
  Object.freeze({ meta: 6, especie: 'braq' }),
  Object.freeze({ meta: 9, especie: 'ptero' }),
]);

/** Onde está o filhote da Missão 5 (`x`, `z` do lugar são da pedra). */
export function posicaoDoFilhoteEscondido(indice, estado = null) {
  const pedra = lugarAgora(estado, 'm5', indice);
  return pedra ? { x: pedra.filhoteX, z: pedra.filhoteZ } : null;
}

export function destinoDaMissao(def) {
  if (!def?.destino) return null;
  if (def.destino.ponto) {
    const p = V.PONTO_POR_ID[def.destino.ponto];
    return p ? { x: p.x, z: p.z, raio: def.destino.raio ?? 5 } : null;
  }
  return { x: def.destino.x, z: def.destino.z, raio: def.destino.raio ?? 5 };
}

export function criarEstadoMissoes(salvo = {}) {
  const concluidas = {};
  if (salvo.missoes && typeof salvo.missoes === 'object') {
    for (const [id, v] of Object.entries(salvo.missoes)) {
      if (v && typeof v === 'object') {
        concluidas[id] = { feita: Boolean(v.feita), vezes: Math.max(0, Math.floor(Number(v.vezes) || 0)) };
      }
    }
  }

  // O que já foi entregue fica guardado em todas as missões, não só na do alto da tela.
  const parciais = {};
  const guardar = (id, itensSalvos) => {
    const def = MISSAO_POR_ID[id];
    if (!def || !podeFazerMissao(def, salvo.nascidos)) return null;
    // Já feita e com itens guardados só pode ser repetição, que existe com as 12 prontas. Repetir a M6 é só voltar ao amigo.
    if (concluidas[id]?.feita && (id === 'm6' || !tudoFeito({ concluidas }))) return null;
    const itens = def.itens.map((_, i) => Boolean(itensSalvos?.[i]));
    if (itens.every(Boolean)) return null;
    parciais[id] = itens;
    return itens;
  };
  for (const [id, itens] of Object.entries(salvo.parciais ?? {})) guardar(id, itens);
  const itensAtuais = salvo.atual ? guardar(salvo.atual.id, salvo.atual.itens) : null;
  const atual = itensAtuais ? { id: salvo.atual.id, itens: itensAtuais } : null;

  return {
    atual,         // { id, itens: boolean[] } | null
    parciais,      // { [id]: boolean[] }
    concluidas,    // { [id]: { feita, vezes } }
    carregando: null, // { missaoId, indice } | null
    derrubados: {},   // { [missaoId]: { [indice]: { x, z, falta } } }  falta = segundos até chegar ao chão
    seguindo: [],     // índices de filhotes seguindo na missão `juntar` ativa
    emFilaId: null,   // id da missão `juntar` cujos filhotes estão na fila
    deuTchau: {},      // { [fimId]: true } até ele se afastar: um tchau por visita
    m6ProntoParaRepetir: false,
    prontas: {},       // { [id]: true }: ele se afastou, então encostar de novo no amigo repete a missão (não salvo)
    aguaNaBoca: 0,     // até 3 esguichos (não salvo, igual a carregando)
    argola: null,      // { indice, giro, lado, x, y, z }: a argola da vez e onde ele estava no quadro anterior
  };
}

function garantirItens(estado, def) {
  if (!estado.parciais[def.id]) {
    estado.parciais[def.id] = def.itens.map(() => false);
  }
  return estado.parciais[def.id];
}

function ativarMissao(estado, def, eventos) {
  if (estado.atual?.id === def.id) return;
  const itens = garantirItens(estado, def);
  estado.atual = { id: def.id, itens };
  eventos.iniciou = def.id;
}

/** Começa de novo uma missão já feita: a conta de vezes continua. */
export function abrirMissao(estado, id) {
  estado.parciais[id] = MISSAO_POR_ID[id].itens.map(() => false);
}

/** M12: mais uma dança. Quem chama já conferiu que a festa está acontecendo. */
export function marcarDanca(estado, { nascidos = ['rex'] } = {}) {
  const eventos = { iniciou: null, entregou: [], concluiu: null };
  const def = MISSAO_POR_ID.m12;
  const indice = garantirItens(estado, def).indexOf(false);
  if (indice >= 0) marcarItem(estado, def, { indice }, { de: V.NINHO, para: V.NINHO, nascidos }, eventos);
  return eventos;
}

export function totalMissoesFeitas(estado) {
  return Object.values(estado?.concluidas ?? {}).filter(m => m?.feita).length;
}

export function derrubarItensComRugido(estado, { x, z } = {}) {
  const derrubados = [];
  for (const def of MISSOES) {
    if (!def.ativa || !def.requerRugido) continue;
    if (!missaoAberta(estado, def.id)) continue;
    const itens = garantirItens(estado, def);
    if (!estado.derrubados[def.id]) estado.derrubados[def.id] = {};
    for (let i = 0; i < def.itens.length; i += 1) {
      if (itens[i]) continue;
      if (estado.derrubados[def.id][i]) continue;
      if (estado.carregando?.missaoId === def.id && estado.carregando.indice === i) continue;
      const arvore = lugarAgora(estado, def.id, i);
      if (!arvore) continue;
      if (Math.hypot(arvore.x - x, arvore.z - z) > RAIO_RUGIDO_FRUTA) continue;
      const ang = Math.atan2(z - arvore.z, x - arvore.x);
      const fx = arvore.x + Math.cos(ang) * 1.9;
      const fz = arvore.z + Math.sin(ang) * 1.9;
      estado.derrubados[def.id][i] = { x: fx, z: fz, falta: TEMPO_QUEDA_FRUTA };
      derrubados.push({ missaoId: def.id, indice: i, de: { x: arvore.x, z: arvore.z }, para: { x: fx, z: fz } });
    }
  }
  return derrubados;
}

function concluirMissao(estado, def, nascidos, eventos) {
  const prev = estado.concluidas[def.id]?.vezes ?? 0;
  estado.concluidas[def.id] = { feita: true, vezes: prev + 1 };
  delete estado.parciais[def.id];
  delete estado.derrubados[def.id];
  if (estado.atual?.id === def.id) estado.atual = null;
  if (estado.carregando?.missaoId === def.id) estado.carregando = null;
  if (estado.emFilaId === def.id) {
    estado.emFilaId = null;
    estado.seguindo = [];
  }
  // Terminou uma missão com o ovo de outra na cabeça: a do ovo volta para o alto da tela.
  const naMao = MISSAO_POR_ID[estado.carregando?.missaoId ?? estado.emFilaId];
  if (naMao) estado.atual = { id: naMao.id, itens: garantirItens(estado, naMao) };
  const totalFeitas = totalMissoesFeitas(estado);
  let chocar = null;
  if (prev === 0) {
    for (const regra of CHOCAR_POR_TOTAL) {
      if (totalFeitas >= regra.meta && !nascidos.includes(regra.especie)) {
        chocar = regra.especie;
        break;
      }
    }
  }
  eventos.concluiu = { id: def.id, totalFeitas, chocar };
}

export function quebrarItemDaMissao(estado, { missaoId, indice, nascidos = ['rex'] } = {}) {
  const eventos = { iniciou: null, pegou: null, entregou: [], concluiu: null };
  const def = MISSAO_POR_ID[missaoId];
  if (!def || !def.ativa || def.tipo !== 'quebrar') return eventos;
  if (!missaoAberta(estado, def.id)) return eventos;
  if (indice < 0 || indice >= def.itens.length) return eventos;

  ativarMissao(estado, def, eventos);
  const itens = garantirItens(estado, def);
  if (itens[indice]) return eventos;

  const p = lugarAgora(estado, def.id, indice);
  itens[indice] = true;
  eventos.entregou.push({
    missaoId: def.id,
    indice,
    de: p ? { x: p.x, z: p.z } : { x: 0, z: 0 },
    para: p ? { x: p.x, z: p.z } : { x: 0, z: 0 },
  });
  if (itens.every(Boolean)) {
    concluirMissao(estado, def, nascidos, eventos);
  }
  return eventos;
}

/** O item que falta mais perto dele, dentro do alcance. `null` se a missão não pode ser feita agora. */
function itemPerto(estado, def, { x, z, especie, nascidos, raio }) {
  if (!estado || especie !== def.dino || !def.ativa || !podeFazerMissao(def, nascidos)) return null;
  if (!missaoAberta(estado, def.id)) return null;
  const itens = estado.atual?.id === def.id ? estado.atual.itens : garantirItens(estado, def);
  let melhor = null;
  let menorDist = raio + 1e-6;
  def.itens.forEach((id, indice) => {
    const p = lugarAgora(estado, def.id, indice);
    const d = itens[indice] ? Infinity : Math.hypot(p.x - x, p.z - z);
    if (d <= menorDist) {
      menorDist = d;
      melhor = { id, indice, x: p.x, z: p.z };
    }
  });
  return melhor;
}

function marcarItem(estado, def, alvo, { de, para, nascidos }, eventos) {
  ativarMissao(estado, def, eventos);
  const itens = estado.atual.itens;
  itens[alvo.indice] = true;
  eventos.entregou.push({ missaoId: def.id, indice: alvo.indice, de, para });
  if (itens.every(Boolean)) concluirMissao(estado, def, nascidos, eventos);
}

/** M7: o filhote com lama que o jato alcança. Só olha; quem conta é `esguicharBanho`, quando a água chega. */
export function alvoDoBanho(estado, { x, z, especie = 'braq', nascidos = ['rex'] } = {}) {
  if ((estado?.aguaNaBoca ?? 0) <= 0) return null;
  return itemPerto(estado, MISSAO_POR_ID.m7, { x, z, especie, nascidos, raio: RAIO_BANHO });
}

export function esguicharBanho(estado, { x, z, especie = 'braq', nascidos = ['rex'] } = {}) {
  const res = { esguichou: false, gastou: false, alvo: null, iniciou: null, entregou: [], concluiu: null };
  if (!estado || especie !== 'braq' || (estado.aguaNaBoca ?? 0) <= 0) return res;
  res.esguichou = true;
  const alvo = alvoDoBanho(estado, { x, z, especie, nascidos });
  if (!alvo) return res; // sem filhote sujo por perto: faz graça e NÃO gasta água
  estado.aguaNaBoca = Math.max(0, estado.aguaNaBoca - 1);
  res.gastou = true;
  res.alvo = alvo;
  marcarItem(estado, MISSAO_POR_ID.m7, alvo, { de: { x, z }, para: { x: alvo.x, z: alvo.z }, nascidos }, res);
  return res;
}

/** M8: a pedra alta ao lado dele. Só olha; quem conta é `acionarEscorregador`, quando o filhote chega ao chão. */
export function alvoDoEscorregador(estado, { x, z, especie = 'braq', nascidos = ['rex'] } = {}) {
  return itemPerto(estado, MISSAO_POR_ID.m8, { x, z, especie, nascidos, raio: RAIO_ESCORREGADOR });
}

export function acionarEscorregador(estado, { x, z, especie = 'braq', nascidos = ['rex'] } = {}) {
  const res = { ativou: false, indice: -1, pedraId: null, iniciou: null, entregou: [], concluiu: null };
  const alvo = alvoDoEscorregador(estado, { x, z, especie, nascidos });
  if (!alvo) return res;
  res.ativou = true;
  res.indice = alvo.indice;
  res.pedraId = alvo.id;
  const def = MISSAO_POR_ID.m8;
  const dest = destinoDaMissao(def);
  marcarItem(estado, def, alvo, { de: { x: alvo.x, z: alvo.z }, para: { x: dest.x, z: dest.z }, nascidos }, res);
  return res;
}

export function alvoDaMissao(def, estadoMissoes, { x = 0, z = 0 } = {}) {
  if (!def) return null;
  const itens = estadoMissoes?.atual?.id === def.id
    ? estadoMissoes.atual.itens
    : (estadoMissoes?.parciais?.[def.id] ?? def.itens.map(() => false));
  if (def.tipo === 'rastrear') {
    const cfg = configuracaoM6(estadoMissoes?.concluidas?.m6?.vezes ?? 0);
    const p = V.PONTO_POR_ID[cfg.fimCerto];
    return p ? { x: p.x, z: p.z, chave: `m:${def.id}:certo` } : null;
  }
  if (def.tipo === 'argolas') {
    const i = itens.indexOf(false);
    if (i < 0) return null;
    return { ...lugarAgora(estadoMissoes, 'm10', i), chave: `m:${def.id}:item:${i}`, pedeDino: def.dino };
  }
  if (def.tipo === 'banho' && (estadoMissoes?.aguaNaBoca ?? 0) <= 0) {
    return { x: PONTO_ENCHER_BOCA.x, z: PONTO_ENCHER_BOCA.z, chave: `m:${def.id}:lago`, pedeDino: def.dino };
  }
  const dest = destinoDaMissao(def);
  if (def.tipo === 'festa') return { x: dest.x, z: dest.z, chave: `m:${def.id}:ninho` };
  const carregando = estadoMissoes?.carregando?.missaoId === def.id;
  const temSeguindo = def.tipo === 'juntar' && (estadoMissoes?.seguindo?.length ?? 0) > 0;
  if ((carregando || temSeguindo) && dest) {
    return { x: dest.x, z: dest.z, chave: `m:${def.id}:entrega` };
  }

  let melhor = null;
  let melhorDist = Infinity;
  for (let i = 0; i < def.itens.length; i += 1) {
    if (itens[i]) continue;
    if (def.tipo === 'juntar' && estadoMissoes?.seguindo?.includes(i)) continue;
    const p = def.tipo === 'achar'
      ? posicaoDoFilhoteEscondido(i, estadoMissoes)
      : lugarAgora(estadoMissoes, def.id, i);
    if (!p) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < melhorDist) {
      melhorDist = d;
      const noChao = Boolean(estadoMissoes?.derrubados?.[def.id]?.[i]); // a fruta caída qualquer dino leva
      melhor = { x: p.x, z: p.z, chave: `m:${def.id}:item:${i}`, pedeDino: noChao ? null : def.dino };
    }
  }
  return melhor;
}

export function criarEstadoRisadinhaEsconde() {
  return { timer: 0, ultimoIndice: -1 };
}

export function passoRisadinhaEsconde(estadoMissoes, estadoRiso, { x = 0, z = 0, dt = 0 } = {}) {
  const def = MISSAO_POR_ID.m5;
  if (!def || !def.ativa || !missaoAberta(estadoMissoes, 'm5')) {
    estadoRiso.timer = 0;
    estadoRiso.ultimoIndice = -1;
    return { riu: false, indice: -1 };
  }
  const itens = estadoMissoes?.atual?.id === 'm5'
    ? estadoMissoes.atual.itens
    : (estadoMissoes?.parciais?.m5 ?? def.itens.map(() => false));
  let maisPerto = -1;
  let menorDist = Infinity;
  for (let i = 0; i < def.itens.length; i += 1) {
    if (itens[i]) continue;
    const p = posicaoDoFilhoteEscondido(i, estadoMissoes);
    if (!p) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < menorDist) {
      menorDist = d;
      maisPerto = i;
    }
  }
  if (maisPerto === -1 || menorDist > RAIO_RISADINHA_ESCONDE) {
    estadoRiso.timer = 0;
    estadoRiso.ultimoIndice = -1;
    return { riu: false, indice: -1 };
  }
  if (estadoRiso.ultimoIndice !== maisPerto) {
    estadoRiso.ultimoIndice = maisPerto;
    estadoRiso.timer = 0.5;
  }
  estadoRiso.timer -= Math.max(0, dt);
  if (estadoRiso.timer <= 0) {
    estadoRiso.timer = 3.8;
    return { riu: true, indice: maisPerto };
  }
  return { riu: false, indice: maisPerto };
}

const faltaPerto = (estado, def, itens, { x, z }, raio) => def.itens.some((_, i) => {
  const p = itens[i] ? null : lugarAgora(estado, def.id, i);
  return p && Math.hypot(p.x - x, p.z - z) <= raio;
});

/** Encostar na pedra com o dino errado mostra o rosto de quem quebra (ou o ovo), como nas estrelas. */
function avisarDinoDaPedra(estado, def, itens, { x, z, especie, nascidos }, eventos) {
  if (!especie || especie === def.dino) return;
  if (faltaPerto(estado, def, itens, { x, z }, RAIO_AVISO)) eventos.avisoDino = { especieNecessaria: def.dino, nascido: nascidos.includes(def.dino) };
}

/** A argola da vez, ou −1. */
export function argolaDaVez(estado) {
  const def = MISSAO_POR_ID.m10;
  if (!def || !missaoAberta(estado, def.id)) return -1;
  return (estado.atual?.id === def.id ? estado.atual.itens : garantirItens(estado, def)).indexOf(false);
}

/**
 * M10: passou por dentro? Conta quando ele cruza o plano da argola a até 4,5 m do centro. Por fora não acontece nada,
 * e ela espera. De longe a argola vira de frente para ele, então serve de qualquer lado.
 */
function passouNaArgola(estado, { x, y, z, voando }) {
  const indice = argolaDaVez(estado);
  if (indice < 0) { estado.argola = null; return -1; }
  const { x: ax, y: ay, z: az } = lugarAgora(estado, 'm10', indice);
  const dist = Math.hypot(x - ax, z - az);
  if (estado.argola?.indice !== indice || dist > TRAVA_ARGOLA) {
    const giro = Math.atan2(x - ax, z - az);
    estado.argola = { indice, giro, lado: dist, x, y, z };
    return -1;
  }
  const a = estado.argola;
  const lado = (x - ax) * Math.sin(a.giro) + (z - az) * Math.cos(a.giro);
  let passou = false;
  if (voando && lado * a.lado <= 0 && lado !== a.lado) {
    const u = a.lado / (a.lado - lado);
    const [px, py, pz] = [a.x + (x - a.x) * u, a.y + (y - a.y) * u, a.z + (z - a.z) * u];
    passou = Math.hypot(px - ax, py - ay, pz - az) <= RAIO_ARGOLA;
  }
  Object.assign(a, { lado, x, y, z });
  return passou ? indice : -1;
}

/** Trocou de dino com a pedra do vulcão nas garras: ela volta para o lugar dela. */
export function largarOQueSoOutroLeva(estado, especie) {
  const def = MISSAO_POR_ID[estado.carregando?.missaoId];
  if (def?.soDino && def.dino !== especie) estado.carregando = null;
}

/** `voando`: fora do chão. `noAlto`: tão alto que passar por cima não é encostar; só entrega o que está levando. `festa`: nada começa. */
export function passoMissoes(
  estado,
  { x, y = 0, z, especie = null, nascidos = ['rex'], voando = false, noAlto = false, festa = false, dt = 1 } = {},
) {
  const eventos = {
    iniciou: null,
    pegou: null,       // { missaoId, indice }
    entregou: [],      // [{ missaoId, indice, de, para }]
    concluiu: null,    // { id, totalFeitas, chocar }
    tchau: null,       // { missaoId, fimId }
    avisoDino: null,   // { especieNecessaria, nascido }
    encheuBoca: false,
    repetiu: null,     // { id, x, z }: missão já feita que começou de novo
  };

  if (festa) return eventos; // na festa ninguém começa outra missão ao passar perto

  if (especie === 'braq' && V.alturaDoChao(x, z) <= LIMITE_ENCHER_BOCA && (estado.aguaNaBoca ?? 0) < CARGAS_AGUA_BOCA) {
    estado.aguaNaBoca = CARGAS_AGUA_BOCA;
    eventos.encheuBoca = true;
  }

  for (const caidos of Object.values(estado.derrubados)) {
    for (const item of Object.values(caidos)) item.falta = Math.max(0, item.falta - dt);
  }

  for (const def of MISSOES) {
    if (!def.ativa || def.tipo === 'festa') continue;
    if (noAlto && !['levar', 'juntar', 'argolas'].includes(def.tipo)) continue;

    // Missão rastrear (M6) pode ser repetida (D10) com a pegada e o fim trocados.
    if (def.tipo === 'rastrear') {
      const jaFeita = Boolean(estado.concluidas[def.id]?.feita);
      const amigoP = V.PONTO_POR_ID[def.amigo];
      const distAmigo = amigoP ? Math.hypot(amigoP.x - x, amigoP.z - z) : Infinity;

      if (jaFeita && estado.atual?.id !== def.id) {
        if (distAmigo > 12) estado.m6ProntoParaRepetir = true;
        if (estado.m6ProntoParaRepetir && distAmigo <= 6 && !estado.carregando && estado.seguindo.length === 0) {
          estado.m6ProntoParaRepetir = false;
          estado.atual = { id: def.id, itens: [false] };
          eventos.iniciou = def.id;
        }
        continue;
      }

      if (!jaFeita && distAmigo <= RAIO_INICIAR_AMIGO && !estado.carregando && estado.seguindo.length === 0) {
        ativarMissao(estado, def, eventos);
      }

      const cfg = configuracaoM6(estado.concluidas[def.id]?.vezes ?? 0);
      for (const r of cfg.rastros) {
        const pf = V.PONTO_POR_ID[r.fimId];
        if (!pf) continue;
        const dist = Math.hypot(pf.x - x, pf.z - z);
        if (r.certo) {
          if (dist > RAIO_FIM_M6) continue;
          ativarMissao(estado, def, eventos);
          estado.atual.itens[0] = true;
          eventos.entregou.push({ missaoId: def.id, indice: 0, de: { x, z }, para: { x: pf.x, z: pf.z } });
          concluirMissao(estado, def, nascidos, eventos);
          estado.m6ProntoParaRepetir = true;
          break;
        }
        if (dist > RAIO_TCHAU_M6 + 4) delete estado.deuTchau[r.fimId];
        if (dist <= RAIO_TCHAU_M6 && !estado.deuTchau[r.fimId]) {
          estado.deuTchau[r.fimId] = true;
          eventos.tchau = { missaoId: def.id, fimId: r.fimId };
        }
      }
      continue;
    }

    if (!missaoAberta(estado, def.id)) {
      talvezRepetir(estado, def, { x, z, noAlto, nascidos }, eventos);
      continue;
    }

    const amigo = def.amigo ? V.PONTO_POR_ID[def.amigo] : null;
    if (amigo && (!noAlto || def.tipo === 'argolas') && Math.hypot(amigo.x - x, amigo.z - z) <= RAIO_INICIAR_AMIGO) {
      if (podeFazerMissao(def, nascidos) && !estado.carregando && estado.seguindo.length === 0) {
        ativarMissao(estado, def, eventos);
      }
    }

    const itens = estado.atual?.id === def.id ? estado.atual.itens : garantirItens(estado, def);
    const dest = destinoDaMissao(def);

    if (def.tipo === 'argolas') {
      const indice = especie === def.dino && podeFazerMissao(def, nascidos) ? passouNaArgola(estado, { x, y, z, voando }) : -1;
      if (indice >= 0) {
        const { x: ax, z: az } = lugarAgora(estado, 'm10', indice);
        marcarItem(estado, def, { indice }, { de: { x, z }, para: { x: ax, z: az }, nascidos }, eventos);
        // Passar levando algo não troca o que está no alto da tela.
        const naMao = estado.carregando && MISSAO_POR_ID[estado.carregando.missaoId];
        if (naMao && !eventos.concluiu) estado.atual = { id: naMao.id, itens: garantirItens(estado, naMao) };
      }
    } else if (def.tipo === 'banho') {
      if (especie && especie !== def.dino) {
        const pertoAmigo = amigo && Math.hypot(amigo.x - x, amigo.z - z) <= RAIO_AVISO + 1.2;
        if (pertoAmigo || faltaPerto(estado, def, itens, { x, z }, RAIO_AVISO)) {
          eventos.avisoDino = { especieNecessaria: def.dino, nascido: nascidos.includes(def.dino) };
        }
      }
    } else if (def.tipo === 'escorregador') {
      if (especie && especie !== def.dino) {
        if (faltaPerto(estado, def, itens, { x, z }, RAIO_AVISO + 1.8)) {
          eventos.avisoDino = { especieNecessaria: def.dino, nascido: nascidos.includes(def.dino) };
        }
      }
    } else if (def.tipo === 'quebrar') {
      avisarDinoDaPedra(estado, def, itens, { x, z, especie, nascidos }, eventos);
      if (podeFazerMissao(def, nascidos) && !estado.carregando && estado.seguindo.length === 0) {
        for (let i = 0; i < def.itens.length; i += 1) {
          if (itens[i]) continue;
          const p = lugarAgora(estado, def.id, i);
          if (p && Math.hypot(p.x - x, p.z - z) <= RAIO_INICIAR_AMIGO) {
            ativarMissao(estado, def, eventos);
            break;
          }
        }
      }
    } else if (def.tipo === 'achar') {
      for (let i = 0; i < def.itens.length; i += 1) {
        if (itens[i]) continue;
        const pos = posicaoDoFilhoteEscondido(i, estado);
        if (!pos) continue;
        if (Math.hypot(pos.x - x, pos.z - z) <= RAIO_ACHAR_ESCONDE) {
          ativarMissao(estado, def, eventos);
          itens[i] = true;
          eventos.entregou.push({
            missaoId: def.id,
            indice: i,
            de: { x: pos.x, z: pos.z },
            para: dest ? { x: dest.x, z: dest.z } : { x: pos.x, z: pos.z },
          });
          if (itens.every(Boolean)) {
            concluirMissao(estado, def, nascidos, eventos);
          }
          break;
        }
      }
    } else if (def.tipo === 'levar') {
      // Missão `levar` sem amigo (ex.: M9 esqueleto): chegar perto do destino já mostra as casinhas.
      if (!def.amigo && dest && podeFazerMissao(def, nascidos) && (!noAlto || def.dino === 'ptero') && !estado.carregando && estado.seguindo.length === 0) {
        if (Math.hypot(dest.x - x, dest.z - z) <= RAIO_INICIAR_AMIGO) {
          ativarMissao(estado, def, eventos);
        }
      }
      // Pegar item se não estiver carregando nada.
      if (def.soDino && especie !== def.dino) {
        avisarDinoDaPedra(estado, def, itens, { x, z, especie, nascidos }, eventos);
      } else if (!estado.carregando && !noAlto) {
        for (let i = 0; i < def.itens.length; i += 1) {
          if (itens[i]) continue;
          let pos = null;
          if (def.requerRugido) {
            pos = estado.derrubados[def.id]?.[i] ?? null;
          } else {
            pos = lugarAgora(estado, def.id, i);
          }
          if (!pos || pos.falta > 0) continue;
          if (Math.hypot(pos.x - x, pos.z - z) <= RAIO_PEGAR_ITEM) {
            ativarMissao(estado, def, eventos);
            estado.carregando = { missaoId: def.id, indice: i };
            eventos.pegou = { missaoId: def.id, indice: i };
            break;
          }
        }
      }

      // Entregar item carregado no destino fixo.
      if (estado.carregando?.missaoId === def.id && dest) {
        if (Math.hypot(dest.x - x, dest.z - z) <= dest.raio) {
          const { indice } = estado.carregando;
          estado.carregando = null;
          itens[indice] = true;
          if (estado.derrubados[def.id]) delete estado.derrubados[def.id][indice];
          eventos.entregou.push({ missaoId: def.id, indice, de: { x, z }, para: { x: dest.x, z: dest.z } });
          if (itens.every(Boolean)) {
            concluirMissao(estado, def, nascidos, eventos);
          }
        }
      }
    } else if (def.tipo === 'juntar') {
      // Encostar em filhote livre coloca ele na fila.
      for (let i = 0; i < def.itens.length && !noAlto; i += 1) {
        if (itens[i]) continue;
        if (estado.emFilaId === def.id && estado.seguindo.includes(i)) continue;
        const pos = lugarAgora(estado, def.id, i);
        if (!pos) continue;
        if (Math.hypot(pos.x - x, pos.z - z) <= RAIO_PEGAR_FILHOTE) {
          ativarMissao(estado, def, eventos);
          estado.emFilaId = def.id;
          estado.seguindo.push(i);
          eventos.pegou = { missaoId: def.id, indice: i };
          break; // um por passo: o evento leva um filhote só
        }
      }

      // Entregar todos os filhotes da fila no destino fixo (mesmo durante o sustinho da mamãe).
      if (estado.emFilaId === def.id && estado.seguindo.length > 0 && dest) {
        if (Math.hypot(dest.x - x, dest.z - z) <= dest.raio) {
          const entreguesAgora = [...estado.seguindo];
          estado.seguindo = [];
          estado.emFilaId = null;
          for (const indice of entreguesAgora) {
            itens[indice] = true;
            eventos.entregou.push({ missaoId: def.id, indice, de: { x, z }, para: { x: dest.x, z: dest.z } });
          }
          if (itens.every(Boolean)) {
            concluirMissao(estado, def, nascidos, eventos);
          }
        }
      }
    }
  }

  return eventos;
}

export function sincronizarSalvoMissoes(estado, salvo) {
  salvo.missoes = {};
  for (const [id, v] of Object.entries(estado.concluidas)) {
    salvo.missoes[id] = { feita: Boolean(v.feita), vezes: Math.max(0, Math.floor(Number(v.vezes) || 0)) };
  }
  salvo.parciais = {};
  for (const [id, itens] of Object.entries(estado.parciais)) {
    if (itens.some(Boolean)) salvo.parciais[id] = [...itens];
  }
  salvo.atual = estado.atual ? { id: estado.atual.id, itens: [...estado.atual.itens] } : null;
}
