// casas-passos.js — os 5 passos de cada casa, o pedido, onde cada um mora e as pistas da Parte 4 (PURO).
//
// Quem fala com este arquivo é o principal, por `casas()?.…`, e a cena. Tudo o que muda o jogo salvo passa por aqui:
// a tela só mostra e devolve o que ela escolheu.

import { descobrir } from './caderno.js';
import { FALAS_AGUA, OBJETOS_PRAIA } from './casa-agua.js';
import { FALAS_BRASA } from './casa-brasa.js';
import { FALAS_CRISTAL } from './casa-cristal.js';
import { FALAS_FOLHA } from './casa-folha.js';
import { FALAS_GELO } from './casa-gelo.js';
import { FALAS_LUA } from './casa-lua.js';
import {
  DURACAO_CHUVA_NUVEM, DURACAO_PENA, FALAS_NUVEM, criarCaronaNuvem, descobrirVentoComPena,
  faixaDoVento, guardarBrinquedoNuvem, ilhaRegada, ilhaSobANuvem, ilhasAlvoDoNivel,
  lerBrinquedoNuvem, passoDaCarona, podePousarNaNuvem, quantasRegadas, regarIlha, todasRegadas, ventoDescoberto,
} from './casa-nuvem.js';
import { DONOS_DAS_CASAS } from './casas-base.js';
import {
  CASAS, CASAS_PRONTAS, LAJE, PASSOS, PECAS, pisoEm, pontoDaCasa,
} from './casas-lugares.js';
import {
  criarVooSeteLuzes, noTopoDasSeteLuzes, nomeFinalConstelacao, passoDoVooSeteLuzes, podeConfirmarConstelacao,
} from './sete-luzes.js';
import { expansao } from './expansao-ponte.js';
import { rumoPorExtenso } from './falas.js';
import { folhaDe } from './folhas.js';
import {
  CORRENTE_DE_AR, ILHAS_DO_CEU, LUGARES, criarSorteio, quadradoDe, topoDaIlhaDoCeu,
} from './mundo.js';

/** A casa em obra tem o dono por perto quando ela chega a esta distância (m). Além de 150 m, ninguém o vê trocar de lugar. */
export const RAIO_DA_OBRA = 170;
/** A ida acaba quando ela chega a esta distância da casa (m), com o filhote junto. */
export const RAIO_DA_CHEGADA = 30;
/** O pedido vale até esta distância do alvo (6.3). */
export const RAIO_DO_PEDIDO = 12;
/** Se ele não chega a pé do alvo neste tempo (s), aparece lá. */
export const TEMPO_MAXIMO_DA_IDA = 6;
export const TEMPO_DO_SOPRO = 1.5;
const VELOCIDADE_DO_PEDIDO = 9;
const RAIO_DO_BRINQUEDO = 5;
/** Da borda da laje. O Geada jovem mora mais longe que isso: ao lado dele, o E é da conversa. */
const RAIO_DE_CONSTRUIR = 3.5;
const JUNTO_NA_CHEGADA = 45;

/**
 * O que muda de uma casa para outra. Pontos em metros da casa: `[para o lado, para a frente]`.
 * `obra`: onde ele espera enquanto a casa não fica pronta. `mora`: na porta, depois. `alvo`: `[lado, altura, frente]`.
 * `noBrinquedo`: outro lugar para esperar enquanto o brinquedo não acaba. `lembra`: o andamento vale até a luz.
 */
export const HISTORIA_DAS_CASAS = Object.freeze({
  brasa: Object.freeze({
    falas: FALAS_BRASA,
    noLugar: 'no Monte Brasa',
    obra: [-3.6, 3.9],
    mora: [-1.9, 3.3],
    brinquedo: { ...PECAS.brasa.bancada, rotulo: 'ver as placas' },
    pedido: { rotulo: 'esquentar aqui', fala: FALAS_BRASA.prova, depois: FALAS_BRASA.prova_pronta, alvo: [2.75, 1.5, 0.5], pe: [4.6, 2], giro: 0.855 },
    naPista: 'Descubra a melhor parede, com as placas ao sol.',
    entradaDoBrinquedo: 'gelo-que-derrete',
    entradas: ['casa-do-brasa', 'brasa-jovem'],
  }),
  gelo: Object.freeze({
    falas: FALAS_GELO,
    noLugar: 'nos Picos Gelados',
    obra: [-3.9, 6.4],
    mora: [1.7, 6.2],
    brinquedo: { x: -10.5, z: 6, raio: 8, rotulo: 'contar os blocos' }, // o meio da laje
    pedido: { rotulo: 'soprar aqui', fala: FALAS_GELO.pedido, depois: 'Grudou tudo! Agora o vento não entra mais.', alvo: [3.3, 1.6, 0.7], pe: [4.6, 0.8], giro: 1.36 },
    naPista: 'Conte a pilha de blocos que falta.',
    entradaDoBrinquedo: 'blocos-de-neve',
    entradas: ['casa-do-gelo', 'gelo-jovem'],
  }),
  folha: Object.freeze({
    falas: FALAS_FOLHA,
    noLugar: 'na Floresta dos Cogumelos',
    obra: [-3.4, 4.2],
    mora: [2.1, 4.2],
    brinquedo: { ...PECAS.folha.rampas, raio: 6, rotulo: 'ver as rampas e o jardim' },
    pedido: { rotulo: 'fazer crescer', fala: FALAS_FOLHA.pedido, depois: FALAS_FOLHA.depois, alvo: [0, 0.3, 8.7], pe: [-2.9, 6.6], giro: 0 },
    lembra: true, // as mudas plantadas continuam no jardim, esperando o pedido
    naPista: 'Veja a chuva nas rampas e plante o jardim.',
    entradaDoBrinquedo: 'terra-coberta',
    entradas: ['casa-da-folha', 'folha-jovem'],
  }),
  agua: Object.freeze({
    falas: FALAS_AGUA,
    noLugar: 'na Lagoa de Cristal',
    obra: [-3.2, 4.3],
    noBrinquedo: [4.9, 13.2], // na grama, ao lado do tablado dos latões
    mora: [2.0, 4.4],
    brinquedo: { ...PECAS.agua.latoes, raio: 6, rotulo: 'separar o lixo da praia' },
    pedido: { rotulo: 'lavar a casa', fala: FALAS_AGUA.pedido, depois: FALAS_AGUA.depois, alvo: [0, 1.8, 2.2], pe: [0.5, 5.2], giro: 0 },
    naPista: 'Separe os 20 objetos da praia nos latões certos.',
    entradaDoBrinquedo: 'lixo-que-viaja',
    entradas: ['casa-da-agua', 'agua-jovem'],
  }),
  nuvem: Object.freeze({
    falas: FALAS_NUVEM,
    noLugar: 'nas Ilhas do Céu',
    obra: [-3.1, 4.2],
    mora: [2.0, 4.2],
    brinquedo: { ...PECAS.nuvem.doca, raio: 5.5, rotulo: 'subir na nuvem' },
    pedido: { rotulo: 'chover aqui', fala: FALAS_NUVEM.carona, depois: FALAS_NUVEM.todas, alvo: [0, 1.5, 4], pe: [0, 4], giro: 0 },
    naPista: 'Suba na nuvem e regue as plantinhas das ilhas do céu.',
    entradaDoBrinquedo: 'ventos-de-cada-altura',
    entradas: ['casa-da-nuvem', 'nuvem-jovem'],
  }),
  cristal: Object.freeze({
    falas: FALAS_CRISTAL,
    noLugar: 'no Cânion Cantante',
    obra: [-3.3, 4.1],
    mora: [2.1, 4.1],
    brinquedo: { ...PECAS.cristal.pedestais, raio: 5.5, rotulo: 'alinhar os cristais' },
    pedido: { rotulo: 'segurar a luz', fala: FALAS_CRISTAL.pedido, depois: FALAS_CRISTAL.depois, alvo: [0.4, 1.5, 4.1], pe: [-2.2, 4.8], giro: 0 },
    naPista: 'Alinhe os cristais nos pedestais para levar a luz do Sol até a gruta.',
    entradaDoBrinquedo: 'periscopio',
    entradas: ['casa-do-cristal', 'cristal-jovem'],
  }),
  lua: Object.freeze({
    falas: FALAS_LUA,
    noLugar: 'na Ilha do Ninho',
    obra: [-3.2, 4.0],
    mora: [-2.2, 4.2], // do lado oposto ao da luneta ([1.6, 3.6]), para o E de cada um nunca disputar
    brinquedo: { ...PECAS.lua.luneta, raio: 5.5, rotulo: 'olhar na luneta' },
    pedido: { rotulo: 'apagar o lampião', fala: FALAS_LUA.pedido, depois: FALAS_LUA.depois, alvo: [PECAS.lua.lampiao.x, 1.3, PECAS.lua.lampiao.z], pe: [4.4, 1.3], giro: 0 },
    naPista: 'Monte a luneta, ache o sul pelas estrelas e faça a foto do céu.',
    entradaDoBrinquedo: 'estrelas-que-giram',
    entradas: ['casa-da-lua', 'lua-jovem'],
  }),
});

export const FALAS_DAS_CASAS = Object.freeze({
  chamado: 'olhe o que apareceu na minha porta! Sete desenhos. São desenhos de casas…',
  desenhos: 'Eles querem crescer! E dragão só cresce de verdade quando acende a luz da própria casa.',
  convite: 'Quer ver onde vai ser a minha casa?',
  voltar: 'Vamos voltar para a minha casa?',
  pensando: 'Ainda estou pensando na minha casa.',
  chegou: 'Chegamos! É aqui!',
  chegouDeNovo: 'Pronto! Vamos continuar?',
  continuar: 'Vamos continuar de onde a gente parou?',
  fimDaFaseA: 'Duas luzes acesas! Os outros ainda estão pensando na casa deles. Quando alguém resolver, eu conto!',
  fimDaFaseB: 'Cinco luzes acesas! Agora faltam só as casas do cristal e da lua. Quando eles resolverem, eu conto!',
  chamadoLuzes: 'As sete luzes estão acesas! Hoje, quando escurecer, suba na ilha do céu mais alta.',
  viraramEstrelas: 'As sete luzes subiram e viraram estrelas! Olhe para o norte: é a sua constelação.',
  chamadoLuzesDeNoite: 'As sete luzes estão acesas! Vá para a ilha do céu mais alta: os sete estão indo para lá agora!',
});

// ------------------------------------------------------------------------------------------------- perguntas

export const nomeDoDono = (estado, id) => estado?.ilhaNova?.filhotes?.[id]?.nome ?? 'Filhote';
export const jaCresceu = (estado, id) => Boolean(estado?.casas?.luzes?.includes(id));
/** 0,5 é o corpo do dragão jovem; 0, o do filhote. */
export const idadeDoDono = (estado, id) => (jaCresceu(estado, id) || estado?.casaCena?.jovem === id ? 0.5 : 0);
/** As casas aparecem no mundo depois dos desenhos. */
export const casasNoMundo = estado => Boolean(estado?.casas?.aberta) && !['esperar', 'chamado'].includes(estado.casas.etapa);
const andamento = (estado, id) => estado?.casas?.casa?.[id] ?? null;
/** O passo em que a casa está. Um passo que esta versão não conhece devolve `null`: ninguém mexe nele. */
export function passoDaCasa(estado, id) {
  if (jaCresceu(estado, id)) return 'pronta';
  const c = andamento(estado, id);
  if (!c) return 'convite';
  return PASSOS.includes(c.etapa) ? c.etapa : null;
}
const feito = (estado, id, f) => Boolean(andamento(estado, id)?.feitos.includes(f));
/** A conta acabou: a parede sobe, e falta só o pedido. */
export const paredePronta = (estado, id) => ['luz', 'pronta'].includes(passoDaCasa(estado, id)) || feito(estado, id, 'conta');
/** É noite para a casa da lua e para a noite das sete luzes (19 h às 5 h). */
export const ehNoiteCasas = estado => {
  const h = estado?.relogio?.hora ?? 12;
  return h >= 19 || h < 5;
};
const SEIS_OUTRAS = Object.freeze(['brasa', 'gelo', 'folha', 'agua', 'nuvem', 'cristal']);
/** Brasa primeiro. Depois da luz dele, a ordem é livre (Y4). Lua só abre com as outras 6 prontas. */
export const podeComecar = (estado, id) => {
  if (!casasNoMundo(estado) || !CASAS_PRONTAS.includes(id)) return false;
  if (id === 'brasa') return true;
  if (id === 'lua') return SEIS_OUTRAS.every(o => jaCresceu(estado, o));
  return jaCresceu(estado, 'brasa');
};
const emAberto = (estado, id) => podeComecar(estado, id) && !['pronta', null].includes(passoDaCasa(estado, id));
/** A casa que a pista segue: a última em que ela mexeu ou, se não há, a próxima. */
export function casaDaPista(estado) {
  const { daVez } = estado?.casas ?? {};
  if (daVez && emAberto(estado, daVez)) return daVez;
  return CASAS_PRONTAS.find(id => emAberto(estado, id)) ?? null;
}
/** Quem está voando junto até a casa, ou `null`. */
export const quemVai = estado => DONOS_DAS_CASAS.find(id => feito(estado, id, 'indo')) ?? null;

const longeDaCasa = (estado, id) => Math.hypot((estado.posicao?.x ?? 0) - CASAS[id].x, (estado.posicao?.z ?? 0) - CASAS[id].z);
/** A casa da nuvem fica a 160 m: passar voando por baixo dela não é chegar. */
const embaixoDaCasa = (estado, id) => id === 'nuvem' && (estado.posicao?.y ?? 0) < CASAS.nuvem.piso - 12;
const giroPara = (de, para) => Math.atan2(para.x - de.x, para.z - de.z);
const noPiso = (id, [lx, lz]) => { const p = pontoDaCasa(id, lx, lz); return { ...p, y: pisoEm(p.x, p.z) }; };

/** Ele está na obra: a casa começou, ela chegou perto e a luz ainda não acendeu. */
export function naObra(estado, id) {
  const passo = passoDaCasa(estado, id);
  // A nuvem de carona passa a mais de 170 m da casa, com ele em cima: a obra continua.
  const perto = longeDaCasa(estado, id) <= RAIO_DA_OBRA || (id === 'nuvem' && Boolean(estado.casaNuvem));
  return Boolean(HISTORIA_DAS_CASAS[id]) && casasNoMundo(estado) && ['problema', 'brinquedo', 'luz'].includes(passo)
    && !feito(estado, id, 'indo') && perto;
}

/** Os 2 jovens que visitam os pais hoje (Y7). O mesmo dia dá sempre os mesmos dois. */
export function visitasDoDia(estado, dia = estado?.relogio?.dia ?? 1) {
  const lista = DONOS_DAS_CASAS.filter(id => jaCresceu(estado, id));
  const sorteio = criarSorteio(16198 + Math.floor(dia) * 7919);
  for (let i = lista.length - 1; i > 0; i -= 1) {
    const j = Math.floor(sorteio() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista.slice(0, 2);
}
/** A visita é das 17 às 19 h. O do gelo está na Ilha Misteriosa nessa hora, e vai das 15 às 17 h. */
export function visitandoOsPais(estado, id) {
  const hora = estado?.relogio?.hora ?? 12;
  const [de, ate] = id === 'gelo' ? [15, 17] : [17, 19];
  return hora >= de && hora < ate && visitasDoDia(estado).includes(id);
}

/** Onde o dono da casa está, ou `null` se vale o de sempre (o Santuário). `naIlha`: é a hora dele na Ilha Misteriosa. */
export function lugarDoDono(estado, id, { naIlha = false } = {}) {
  const h = HISTORIA_DAS_CASAS[id];
  if (!h || !casasNoMundo(estado)) return null;
  const mora = jaCresceu(estado, id);
  if (!naObra(estado, id) && (!mora || naIlha || visitandoOsPais(estado, id))) return null;
  const espera = h.noBrinquedo && !paredePronta(estado, id) ? h.noBrinquedo : h.obra;
  const p = noPiso(id, mora ? h.mora : espera);
  const frente = pontoDaCasa(id, mora ? h.mora[0] : 0, 13);
  return { ...p, giro: giroPara(p, frente), visita: false, casa: true };
}

/** O que ele diz quando ainda não dá para começar a casa dele, ou ''. */
export const aindaPensando = (estado, id) => (
  casasNoMundo(estado) && !jaCresceu(estado, id) && !podeComecar(estado, id) ? FALAS_DAS_CASAS.pensando : '');

/** “no Monte Brasa”, para a pista e o caderno, ou '' se ele ainda não se mudou. */
export const ondeMora = (estado, id) => (jaCresceu(estado, id) ? HISTORIA_DAS_CASAS[id]?.noLugar ?? '' : '');

// ------------------------------------------------------------------------------------------------- mudanças

const comCasas = (estado, mudanca) => ({ ...estado, casas: { ...estado.casas, ...mudanca } });
function comCasa(estado, id, { mais = [], menos = [], ...mudanca }) {
  const antes = andamento(estado, id) ?? { etapa: 'convite', feitos: [], dados: {} };
  const feitos = [...antes.feitos.filter(f => !menos.includes(f) && !mais.includes(f)), ...mais];
  return comCasas(estado, { casa: { ...estado.casas.casa, [id]: { ...antes, ...mudanca, feitos } } });
}
const falar = (estado, id, texto, extra = {}) => ({
  tipo: 'falaIlha', texto, duracao: 6, falante: expansao()?.falanteFilhote?.(estado.ilhaNova, id) ?? { nome: nomeDoDono(estado, id), figura: 'dragao' }, chave: 'casas', ...extra,
});
function comEntradas(estado, ids, casa) {
  const eventos = [];
  let proximo = estado;
  for (const id of ids) {
    const r = descobrir(proximo, id, { dia: estado.relogio?.dia ?? 1, quadrado: CASAS[casa].quadrado });
    if (!r.nova) continue;
    proximo = r.estado;
    eventos.push({ tipo: 'descoberta', id, entrada: r.entrada });
  }
  return { estado: proximo, eventos };
}

/** Os 7 desenhos foram vistos: as bases aparecem, e a pista segue a casa do brasa. */
export function concluirDesenhos(estado) {
  if (estado?.casas?.etapa !== 'chamado') return { estado, eventos: [] };
  return { estado: comCasas(estado, { etapa: 'casas', daVez: CASAS_PRONTAS[0] }), eventos: [{ tipo: 'casasNoMundo' }, { tipo: 'salvar' }] };
}

/** Ele sai voando com ela até o lugar da casa. O amigo ou o filhote que passeava volta para casa. */
export function iniciarIda(estado, id, { origem = null } = {}) {
  const exp = expansao();
  if (!emAberto(estado, id) || !exp?.criarCompanhia) return { estado, eventos: [] };
  const eventos = estado.companhia ? [{ tipo: 'dispensarCompanhia', amigo: estado.companhia }] : [];
  let proximo = desfazerIda(exp.desfazerPasseioParte3?.(estado) ?? estado);
  proximo = comCasa({ ...proximo, companhia: null }, id, { mais: ['indo'] });
  proximo = { ...comCasas(proximo, { daVez: id }), casaJunto: exp.criarCompanhia(id, estado.posicao, { origem }) };
  eventos.push(falar(proximo, id, `Oba! É ${HISTORIA_DAS_CASAS[id].noLugar}!`), { tipo: 'salvar' });
  return { estado: proximo, eventos };
}

/** Ela foi fazer outra coisa: ele volta para casa, e o que já foi feito fica. */
export function desfazerIda(estado) {
  const id = quemVai(estado);
  if (!id) return estado?.casaJunto ? { ...estado, casaJunto: null } : estado;
  return { ...comCasa(estado, id, { menos: ['indo'] }), casaJunto: null };
}

/** O brinquedo acabou: a parede sobe, e ele explica o pedido. */
export function concluirBrinquedo(estado, id) {
  if (passoDaCasa(estado, id) !== 'brinquedo' || feito(estado, id, 'conta')) return { estado, eventos: [] };
  const h = HISTORIA_DAS_CASAS[id];
  const r = comEntradas(comCasa(estado, id, { mais: ['conta'], ...(h.lembra ? {} : { dados: {} }) }), [h.entradaDoBrinquedo], id);
  return { estado: r.estado, eventos: [falar(estado, id, h.pedido.fala, { duracao: 8 }), ...r.eventos, { tipo: 'som', som: 'acerto' }, { tipo: 'salvar' }] };
}

/** Guarda o andamento do brinquedo (até 180 letras; ver `casas-base.js`). */
export const guardarDados = (estado, id, dados) => (passoDaCasa(estado, id) === 'brinquedo' ? comCasa(estado, id, { dados }) : estado);

/** A obra de gelo, em 88 letras, ou `null` se está vazia. */
export const guardarObraDeGelo = (estado, blocos) => comCasas(estado, { blocos });

/** As duas bocas sopram a lanterna: a cena começa. Fica guardado, e recarregar no meio toca a cena de novo. */
export function acenderLuz(estado, id) {
  if (passoDaCasa(estado, id) !== 'luz') return { estado, eventos: [] };
  return { estado: comCasa(estado, id, { mais: ['acendeu'] }), eventos: [{ tipo: 'salvar' }] };
}

/** O fim da cena de crescer: a luz fica acesa, e ele é jovem para sempre. */
export function concluirCrescer(estado, id) {
  if (passoDaCasa(estado, id) !== 'luz') return { estado: { ...estado, casaCena: null }, eventos: [] };
  const luzes = [...estado.casas.luzes, id];
  let proximo = comCasa({ ...estado, casaCena: null }, id, { etapa: 'pronta', menos: ['acendeu', 'conta', 'indo'], dados: {} });
  proximo = comCasas(proximo, { luzes, ...(luzes.length === DONOS_DAS_CASAS.length ? { etapa: 'luzes' } : {}) });
  proximo = comCasas(proximo, { daVez: casaDaPista({ ...proximo, casas: { ...proximo.casas, daVez: null } }) });
  const r = comEntradas(proximo, HISTORIA_DAS_CASAS[id].entradas, id);
  return { estado: r.estado, eventos: [{ tipo: 'casaCresceu', especie: id, luzes: luzes.length }, ...r.eventos, { tipo: 'salvar' }] };
}

// ------------------------------------------------------------------------------------------------- conversas

/** O que o dono da casa diz agora e os 2 botões do balão, ou `null` se vale a conversa de sempre. */
export function conversaDaCasa(estado, id) {
  if (!emAberto(estado, id) || quemVai(estado) === id) return null;
  const passo = passoDaCasa(estado, id);
  const h = HISTORIA_DAS_CASAS[id];
  const nao = { id: 'nao', texto: 'Agora não' };
  if (id === 'lua' && !ehNoiteCasas(estado)) {
    const passear = !naObra(estado, id) && expansao()?.pedidoDoFilhote?.(estado, id);
    return {
      texto: FALAS_LUA.soNoite,
      botoes: [{ id: 'dormir-noite', texto: 'Dormir até a noite' }, passear ? { id: 'passear', texto: 'Vamos passear' } : nao],
    };
  }
  if (!naObra(estado, id)) {
    // No Santuário (ou na ilha), quem quiser passear com ele também pode.
    const outra = expansao()?.pedidoDoFilhote?.(estado, id) ? { id: 'passear', texto: 'Vamos passear' } : nao;
    return passo === 'convite'
      ? { texto: FALAS_DAS_CASAS.convite, botoes: [{ id: 'ir', texto: 'Quero ver!' }, outra] }
      : { texto: FALAS_DAS_CASAS.voltar, botoes: [{ id: 'ir', texto: 'Vamos!' }, outra] };
  }
  if (passo === 'problema') return { texto: h.falas.problema, botoes: [{ id: 'comecar', texto: 'Vamos descobrir!' }, nao] };
  if (passo === 'luz') return { texto: h.falas.luz, botoes: [{ id: 'acender', texto: 'Acender a luz!' }, nao] };
  if (feito(estado, id, 'conta')) return { texto: h.pedido.fala, botoes: [{ id: 'nao', texto: 'Vou pedir!' }] };
  return { texto: FALAS_DAS_CASAS.continuar, botoes: [{ id: 'comecar', texto: 'Vamos!' }, nao] };
}

/** Ela escolheu um botão. `abrir` nos eventos é a tela que a página abre. */
export function responderConversaDaCasa(estado, id, resposta, { origem = null } = {}) {
  if (resposta === 'dormir-noite') return { estado, eventos: [{ tipo: 'casaDormirNoite' }] };
  if (resposta === 'ir') return iniciarIda(estado, id, { origem });
  if (resposta === 'passear') {
    const pedido = expansao()?.pedidoDoFilhote?.(estado, id);
    return { estado, eventos: pedido ? [{ tipo: 'balaoPedido', ...pedido }] : [] };
  }
  if (resposta === 'acender') return acenderLuz(estado, id);
  if (resposta !== 'comecar' || !['problema', 'brinquedo'].includes(passoDaCasa(estado, id))) return { estado, eventos: [] };
  const proximo = comCasas(comCasa(estado, id, { etapa: 'brinquedo' }), { daVez: id });
  if (id === 'nuvem') return subirNaNuvem(proximo, { livre: false });
  return { estado: proximo, eventos: [{ tipo: 'casasPainel', painel: 'brinquedo', especie: id }, { tipo: 'salvar' }] };
}

/** O E num filhote perto dela: a conversa da casa, ou `null` para a brincadeira de sempre. */
export function acaoDoDono(estado, id) {
  return conversaDaCasa(estado, id) ? { tipo: 'casas-conversa', especie: id, rotulo: `E: falar com ${nomeDoDono(estado, id)}` } : null;
}

/** O alvo do pedido que espera por ela agora: `{ especie, x, y, z, pe }`, ou `null`. */
export function pedidoEsperando(estado) {
  const id = CASAS_PRONTAS.find(e => naObra(estado, e) && passoDaCasa(estado, e) === 'brinquedo' && feito(estado, e, 'conta'));
  if (!id || (id === 'lua' && !ehNoiteCasas(estado))) return null;
  const { alvo: [lx, ly, lz], pe, rotulo, giro } = HISTORIA_DAS_CASAS[id].pedido;
  return { especie: id, rotulo, giro: CASAS[id].giro + giro, ...pontoDaCasa(id, lx, lz), y: CASAS[id].piso + ly, pe: noPiso(id, pe) };
}

/** Metros até a borda da laje; em cima dela, zero. */
const ateABordaDaLaje = p => Math.hypot(...[p.x - LAJE.x, p.z - LAJE.z].map(d => Math.max(0, Math.abs(d) - LAJE.lado / 2)));

/** O E perto das peças das casas (o pedido, o brinquedo e a lanterna), ou `null`. */
export function acaoDasCasas(estado) {
  const p = estado?.posicao;
  if (!p || !casasNoMundo(estado) || folhaDe(p.x) !== 1) return null;
  if (estado.casaNuvem?.emCima) {
    if (estado.casaNuvem.saindo) return null;
    const b = lerBrinquedoNuvem(andamento(estado, 'nuvem')?.dados);
    const sob = ilhaSobANuvem(estado.casaNuvem.x, estado.casaNuvem.z, 12);
    const alvos = ilhasAlvoDoNivel(estado.nivel);
    const faltaEsta = sob && alvos.includes(sob.id) && !ilhaRegada(b, sob.id);
    if (faltaEsta) {
      return { tipo: 'casas-chover', especie: 'nuvem', rotulo: `E: pedir a ${nomeDoDono(estado, 'nuvem')}: chover aqui` };
    }
    if (!estado.casaNuvem.livre && todasRegadas(b, estado.nivel)) {
      return { tipo: 'casas-descer-nuvem', especie: 'nuvem', rotulo: 'E: voltar para a casa' };
    }
    const faixa = faixaDoVento(estado.casaNuvem.y);
    if (estado.nivel === 'desafio' && !ventoDescoberto(b, faixa.id)) {
      return { tipo: 'casas-pena', especie: 'nuvem', rotulo: 'E: soltar uma pena' };
    }
    if (sob) {
      return { tipo: 'casas-chover', especie: 'nuvem', rotulo: 'E: fazer chover' };
    }
    return { tipo: 'casas-pena', especie: 'nuvem', rotulo: 'E: soltar uma pena' };
  }
  const perto = (id, lx, lz, raio) => {
    const q = pontoDaCasa(id, lx, lz);
    return Math.hypot(p.x - q.x, p.z - q.z) <= raio && Math.abs(p.y - CASAS[id].piso) <= 5;
  };
  const pedido = pedidoEsperando(estado);
  if (pedido && pedido.especie !== 'nuvem' && !estado.casaPedido && Math.hypot(p.x - pedido.x, p.z - pedido.z) <= RAIO_DO_PEDIDO && Math.abs(p.y - pedido.y) <= 10) {
    return { tipo: 'casas-pedir', especie: pedido.especie, rotulo: `E: pedir a ${nomeDoDono(estado, pedido.especie)}: ${pedido.rotulo}` };
  }
  for (const id of CASAS_PRONTAS) {
    if (!naObra(estado, id)) continue;
    const h = HISTORIA_DAS_CASAS[id];
    const passo = passoDaCasa(estado, id);
    // De dia, a luneta e a lanterna da lua levam à conversa, que oferece dormir até a noite.
    if (id === 'lua' && !ehNoiteCasas(estado)) {
      if (['brinquedo', 'luz'].includes(passo) && perto(id, 0, 2, 6)) return acaoDoDono(estado, id);
      continue;
    }
    if (passo === 'brinquedo' && !feito(estado, id, 'conta') && perto(id, h.brinquedo.x, h.brinquedo.z, h.brinquedo.raio ?? RAIO_DO_BRINQUEDO)) {
      if (id === 'nuvem') return { tipo: 'casas-subir-nuvem', especie: 'nuvem', rotulo: 'E: subir na nuvem' };
      return { tipo: 'casas-brinquedo', especie: id, rotulo: `E: ${h.brinquedo.rotulo}` };
    }
    // Na Lagoa, E perto de qualquer objeto ainda na praia também abre a separação.
    if (id === 'agua' && passo === 'brinquedo' && !feito(estado, 'agua', 'conta')) {
      const m = andamento(estado, 'agua')?.dados?.m ?? 0;
      const achou = OBJETOS_PRAIA.some(o => !((m >>> o.id) & 1) && Math.hypot(p.x - o.x, p.z - o.z) <= 5.5);
      if (achou) return { tipo: 'casas-brinquedo', especie: 'agua', rotulo: `E: ${h.brinquedo.rotulo}` };
    }
    if (passo === 'luz' && perto(id, PECAS[id].lanterna.x, PECAS[id].lanterna.z, RAIO_DO_BRINQUEDO)) {
      return { tipo: 'casas-luz', especie: id, rotulo: 'E: acender a luz' };
    }
  }
  // Com a casa da nuvem pronta, a carona fica liberada para sempre.
  if (jaCresceu(estado, 'nuvem') && perto('nuvem', PECAS.nuvem.doca.x, PECAS.nuvem.doca.z, HISTORIA_DAS_CASAS.nuvem.brinquedo.raio)) {
    return { tipo: 'casas-subir-nuvem', especie: 'nuvem', rotulo: 'E: andar de carona na nuvem' };
  }
  // Com o iglu pronto, a laje é para construir o que ela quiser.
  if (jaCresceu(estado, 'gelo') && ateABordaDaLaje(p) <= RAIO_DE_CONSTRUIR && Math.abs(p.y - CASAS.gelo.piso) <= 5) {
    return { tipo: 'casas-construir', especie: 'gelo', rotulo: 'E: construir com gelo' };
  }
  // Com a casa do cristal pronta, dá para brincar no periscópio e montar caminhos de luz novos.
  if (jaCresceu(estado, 'cristal') && perto('cristal', PECAS.cristal.periscopio.x, PECAS.cristal.periscopio.z, 4.2)) {
    return { tipo: 'casas-periscopio', especie: 'cristal', rotulo: 'E: olhar no periscópio' };
  }
  if (jaCresceu(estado, 'cristal') && perto('cristal', PECAS.cristal.pedestais.x, PECAS.cristal.pedestais.z, 4.2)) {
    return { tipo: 'casas-cristal-livre', especie: 'cristal', rotulo: 'E: montar um caminho de luz novo' };
  }
  // Na noite das sete luzes, no topo de ceu-4 à noite, dá para abrir o desenho da constelação.
  if (estado.casas?.etapa === 'luzes' && ehNoiteCasas(estado) && noTopoDasSeteLuzes(p)) {
    return { tipo: 'casas-constelacao', especie: 'lua', rotulo: 'E: desenhar a constelação' };
  }
  // Depois do fim, a luneta deixa refazer a constelação e o nome.
  if (estado.casas?.etapa === 'fim' && perto('lua', PECAS.lua.luneta.x, PECAS.lua.luneta.z, 4.5)) {
    return { tipo: 'casas-refazer-constelacao', especie: 'lua', rotulo: 'E: olhar na luneta e refazer constelação' };
  }
  return null;
}

// ------------------------------------------------------------------------------------------------- carona na nuvem (4G)

const dentroDoCeuNuvem = (x, z) => Math.hypot(x + 90, z + 95) <= 155;

/** Teto extra na zona do céu enquanto a nuvem está lá em cima. */
export const tetoDaNuvem = estado => (estado?.casaNuvem && dentroDoCeuNuvem(estado.posicao?.x ?? 0, estado.posicao?.z ?? 0) ? 255 : null);

/** Onde a nuvem fica parada, na grama ao lado da casa. */
export function docaDaNuvem() {
  const p = pontoDaCasa('nuvem', PECAS.nuvem.doca.x, PECAS.nuvem.doca.z);
  return { ...p, y: pisoEm(p.x, p.z) + 1 };
}
/** A nuvem está parada ao lado da casa, à vista e pronta para sair. */
export const nuvemNaDoca = estado => !estado?.casaNuvem
  && (jaCresceu(estado, 'nuvem') || (naObra(estado, 'nuvem') && passoDaCasa(estado, 'nuvem') === 'brinquedo'));

/** O dono vai junto na nuvem: na obra, sempre; depois de crescer, quando está em casa. */
const donoNaNuvem = estado => Boolean(estado?.casaNuvem)
  && (naObra(estado, 'nuvem') || Boolean(expansao()?.lugarDoFilhote?.(estado, 'nuvem')?.casa));

/** Ela sobe na nuvem, ao lado da casa, e a nuvem sai do chão. Se a nuvem ficou longe, ela volta para buscar. */
export function subirNaNuvem(estado, { livre = jaCresceu(estado, 'nuvem') } = {}) {
  const nuvem = criarCaronaNuvem({ ...docaDaNuvem(), livre, saindo: true, direcao: estado.posicao?.direcao ?? 0 });
  const proximo = {
    ...estado,
    casaNuvem: nuvem,
    posicao: {
      ...estado.posicao, x: nuvem.x, y: nuvem.y + 0.55, z: nuvem.z, velocidade: 0, vy: 0, modo: 'chao', naZonaDoCeu: true,
    },
  };
  const eventos = [{ tipo: 'som', som: 'rajada' }];
  if (donoNaNuvem(proximo)) {
    const texto = estado.nivel === 'desafio' && !livre ? FALAS_NUVEM.pena : FALAS_NUVEM.carona;
    eventos.push(falar(proximo, 'nuvem', texto, { duracao: 7 }));
  }
  eventos.push({ tipo: 'salvar' });
  return { estado: proximo, eventos };
}

/** Volta em segurança para a porta da casa na ceu-4. */
export function descerNaCasaDaNuvem(estado) {
  const p = noPiso('nuvem', [0, 5.5]);
  return {
    estado: {
      ...estado,
      casaNuvem: null,
      posicao: { ...estado.posicao, x: p.x, y: p.y, z: p.z, velocidade: 0, vy: 0, modo: 'chao', naZonaDoCeu: true },
    },
    eventos: [{ tipo: 'casaCorte' }, { tipo: 'salvar' }],
  };
}

/** Solta uma pena na altura atual para descobrir para onde o vento sopra. */
export function soltarPenaDaNuvem(estado) {
  const n = estado.casaNuvem;
  if (!n?.emCima || n.saindo) return { estado, eventos: [] };
  const faixa = faixaDoVento(n.y);
  const b0 = lerBrinquedoNuvem(andamento(estado, 'nuvem')?.dados);
  const b1 = descobrirVentoComPena(b0, faixa.id);
  const novaNuvem = {
    ...n,
    pena: { x: n.x, y: n.y + 0.8, z: n.z, faixa: faixa.id, resta: DURACAO_PENA },
  };
  let proximo = { ...estado, casaNuvem: novaNuvem };
  if (!jaCresceu(estado, 'nuvem') && passoDaCasa(estado, 'nuvem') === 'brinquedo') {
    proximo = comCasa(proximo, 'nuvem', { dados: guardarBrinquedoNuvem(b1) });
  }
  return {
    estado: proximo,
    eventos: [
      ...(donoNaNuvem(estado) ? [falar(proximo, 'nuvem', `A pena foi para o ${faixa.nome.toLowerCase()}! ${faixa.seta}`, { duracao: 4 })] : []),
      { tipo: 'som', som: 'rajada' },
      ...(b1.penas !== b0.penas ? [{ tipo: 'salvar' }] : []),
    ],
  };
}

/** Faz chover na ilha do céu embaixo da nuvem. */
export function choverDaNuvem(estado) {
  const n = estado.casaNuvem;
  if (!n?.emCima || n.saindo) return { estado, eventos: [] };
  const sob = ilhaSobANuvem(n.x, n.z, 12);
  if (!sob) {
    return { estado, eventos: [falar(estado, 'nuvem', 'Voe até ficar em cima de uma ilha do céu para chover!', { duracao: 4 })] };
  }
  let proximo = {
    ...estado,
    casaNuvem: { ...n, chovendo: { ilhaId: sob.id, x: n.x, y: n.y, z: n.z, resta: DURACAO_CHUVA_NUVEM } },
  };
  const eventos = [{ tipo: 'som', som: 'respingo' }];
  if (n.livre || jaCresceu(estado, 'nuvem') || passoDaCasa(estado, 'nuvem') !== 'brinquedo') {
    return { estado: proximo, eventos };
  }
  const b0 = lerBrinquedoNuvem(andamento(estado, 'nuvem')?.dados);
  const b1 = regarIlha(b0, sob.id);
  const terminou = todasRegadas(b1, estado.nivel);
  proximo = comCasa(proximo, 'nuvem', { dados: guardarBrinquedoNuvem(b1) });
  if (terminou) {
    const r = comEntradas(comCasa(proximo, 'nuvem', { etapa: 'luz', mais: ['conta'] }), [HISTORIA_DAS_CASAS.nuvem.entradaDoBrinquedo], 'nuvem');
    proximo = r.estado;
    eventos.push(falar(proximo, 'nuvem', FALAS_NUVEM.todas, { duracao: 7 }), ...r.eventos, { tipo: 'som', som: 'acerto' }, { tipo: 'salvar' });
  } else if (quantasRegadas(b1, estado.nivel) === quantasRegadas(b0, estado.nivel)) {
    // Choveu, mas a conta não anda: sem dizer por quê, ela acharia que não funcionou.
    eventos.push(falar(proximo, 'nuvem', FALAS_NUVEM.semSede, { duracao: 5 }));
  } else {
    const feitos = quantasRegadas(b1, estado.nivel);
    const total = ilhasAlvoDoNivel(estado.nivel).length;
    eventos.push(falar(proximo, 'nuvem', `${FALAS_NUVEM.choveu} (${feitos} de ${total})`, { duracao: 5 }), { tipo: 'salvar' });
  }
  return { estado: proximo, eventos };
}

/** Um quadro com ela em cima da nuvem (substitui o passoDoVoo enquanto `emCima === true`). */
export function passoDaNuvem(estado, entrada, dt) {
  const { nuvem: andou, decolar } = passoDaCarona(estado.casaNuvem, entrada, dt);
  const giro = ((entrada.direita ? 1 : 0) - (entrada.esquerda ? 1 : 0)) * 120 * Math.max(0, Math.min(0.1, dt));
  const direcao = (((estado.posicao.direcao ?? 0) + giro) % 360 + 360) % 360;
  const nuvem = { ...andou, direcao };
  // Uma vez a cada chegada na borda: sem o aviso, a nuvem parada parecia travada.
  const avisar = nuvem.naBorda && !estado.casaNuvem.naBorda && donoNaNuvem(estado);
  if (decolar) {
    return {
      estado: {
        ...estado,
        casaNuvem: nuvem,
        posicao: {
          ...estado.posicao,
          x: nuvem.x,
          y: nuvem.y + 1.4,
          z: nuvem.z,
          direcao,
          vy: 4,
          velocidade: 8,
          modo: 'voo',
          naZonaDoCeu: true,
        },
      },
      eventos: [{ tipo: 'som', som: 'asa' }],
    };
  }
  return {
    estado: {
      ...estado,
      casaNuvem: nuvem,
      posicao: {
        ...estado.posicao,
        x: nuvem.x,
        y: nuvem.y + 0.55,
        z: nuvem.z,
        direcao,
        vy: 0,
        velocidade: 0,
        modo: 'chao',
        naZonaDoCeu: true,
      },
    },
    eventos: avisar ? [falar(estado, 'nuvem', FALAS_NUVEM.borda, { duracao: 5 })] : [],
  };
}

// ------------------------------------------------------------------------------------------------- o pedido (6.3)

/** Ele larga o que está fazendo e vai. `de`: onde ele está agora. */
export function comecarPedido(estado, de = null) {
  const alvo = pedidoEsperando(estado);
  if (!alvo || estado.casaPedido) return { estado, eventos: [] };
  const casa = lugarDoDono(estado, alvo.especie);
  const inicio = de ?? casa;
  return {
    estado: { ...estado, casaPedido: criarPedido({ especie: alvo.especie, alvo, pe: alvo.pe, de: inicio, casa }) },
    eventos: [falar(estado, alvo.especie, 'Deixa comigo!', { duracao: 3 })],
  };
}

/** `pe`: onde ele para. Sem `pe`, a 1,9 m do alvo, do lado de onde ele vem. */
export function criarPedido({ especie, alvo, pe = null, de, casa = de }) {
  let fica = pe;
  if (!fica) {
    const d = Math.hypot(de.x - alvo.x, de.z - alvo.z) || 1;
    const x = alvo.x + ((de.x - alvo.x) / d) * 1.9;
    const z = alvo.z + ((de.z - alvo.z) / d) * 1.9;
    fica = { x, y: pisoEm(x, z), z };
  }
  const { x, y, z } = de;
  return { especie, alvo, pe: fica, casa, fase: 'vai', t: 0, de: { x, y, z }, x, y: Math.max(y, pisoEm(x, z)), z, giro: giroPara(de, fica) };
}

function voarAte(ped, ate, dt) {
  const inteiro = Math.hypot(ate.x - ped.de.x, ate.z - ped.de.z);
  const u = inteiro < 0.3 ? 1 : Math.min(1, (ped.t * VELOCIDADE_DO_PEDIDO) / inteiro);
  const chegou = u >= 1 || ped.t >= TEMPO_MAXIMO_DA_IDA;
  if (chegou) return { ...ped, x: ate.x, y: Math.max(ate.y, pisoEm(ate.x, ate.z)), z: ate.z, chegou: true };
  const x = ped.de.x + (ate.x - ped.de.x) * u;
  const z = ped.de.z + (ate.z - ped.de.z) * u;
  const arco = Math.sin(u * Math.PI) * Math.min(5, inteiro * 0.45);
  const y = Math.max(pisoEm(x, z) + 0.4 * Math.sin(u * Math.PI), ped.de.y + (ate.y - ped.de.y) * u + arco);
  const giro = Math.atan2(ate.x - ped.de.x, ate.z - ped.de.z);
  return { ...ped, x, y, z, giro, chegou: false, dt };
}

/** Um quadro do pedido: vai, sopra 1,5 s e volta. `aviso`: 'sopro' quando a boca abre, 'pronto' quando acaba, 'fim'. */
export function passoDoPedido(ped, dt) {
  const t = ped.t + Math.max(0, dt);
  if (ped.fase === 'sopra') {
    if (t < TEMPO_DO_SOPRO) return { pedido: { ...ped, t }, aviso: null };
    return { pedido: { ...ped, fase: 'volta', t: 0, de: { x: ped.x, y: ped.y, z: ped.z } }, aviso: 'pronto' };
  }
  const { chegou, ...ate } = voarAte({ ...ped, t }, ped.fase === 'vai' ? ped.pe : ped.casa, dt);
  if (!chegou) return { pedido: ate, aviso: null };
  if (ped.fase === 'volta') return { pedido: null, aviso: 'fim' };
  return { pedido: { ...ate, fase: 'sopra', t: 0, giro: giroPara(ate, ped.alvo) }, aviso: 'sopro' };
}

/** A posição do dono quando quem manda é a Parte 4 (a ida junto, o pedido e a cena de crescer), ou `null`. */
export function corpoDoDono(estado, id) {
  const cena = estado?.casaCena;
  if (cena?.jovens?.[id]) return cena.jovens[id];
  if (cena?.especie === id && cena.corpo) return cena.corpo;
  if (estado?.vooSeteLuzes?.jovens?.[id]) return estado.vooSeteLuzes.jovens[id];
  const ped = estado?.casaPedido;
  if (ped?.especie === id) {
    const sopra = ped.fase === 'sopra';
    return { x: ped.x, y: ped.y, z: ped.z, giro: ped.giro, pose: sopra ? 'soprando' : 'voando', noAr: !sopra };
  }
  // Sentado ao lado dela, à direita e um pouco à frente: fora do caminho da câmera, que vem de trás.
  const n = id === 'nuvem' && donoNaNuvem(estado) ? estado.casaNuvem : null;
  if (n) {
    const rad = ((n.direcao ?? 0) * Math.PI) / 180;
    const [s, k] = [Math.sin(rad), Math.cos(rad)];
    return {
      x: n.x + k * 2.7 + s * 1.5, y: n.y + 0.5, z: n.z + s * 2.7 - k * 1.5, giro: Math.PI - rad, pose: n.chovendo ? 'soprando' : 'sentado', noAr: false,
    };
  }
  const junto = estado?.casaJunto;
  if (junto?.amigoId === id) return { x: junto.x, y: junto.y, z: junto.z, giro: junto.giro, pose: junto.pose, noAr: true };
  return null;
}

// ------------------------------------------------------------------------------------------------- cada quadro

function passoDaIda(estado, dt) {
  const id = quemVai(estado);
  if (!id) return { estado: estado.casaJunto ? { ...estado, casaJunto: null } : estado, eventos: [] };
  const exp = expansao();
  if (!exp?.passoDaCompanhia) return { estado, eventos: [] };
  if (estado.companhia || estado.ilhaNova?.parte3?.passeio || folhaDe(estado.posicao.x) !== 1) {
    return { estado: desfazerIda(estado), eventos: [{ tipo: 'salvar' }] };
  }
  // Recarregou no meio da ida: ele recomeça logo atrás dela.
  const antes = estado.casaJunto?.amigoId === id ? estado.casaJunto : exp.criarCompanhia(id, estado.posicao);
  const f = exp.passoDaCompanhia(antes, estado.posicao, dt).companhia;
  const p = estado.posicao;
  const junto = Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z) <= JUNTO_NA_CHEGADA;
  if (!junto || longeDaCasa(estado, id) > RAIO_DA_CHEGADA || embaixoDaCasa(estado, id)) return { estado: { ...estado, casaJunto: f }, eventos: [] };
  const primeira = passoDaCasa(estado, id) === 'convite';
  const proximo = comCasa({ ...estado, casaJunto: null }, id, { menos: ['indo'], ...(primeira ? { etapa: 'problema' } : {}) });
  return {
    estado: proximo,
    eventos: [falar(estado, id, primeira ? FALAS_DAS_CASAS.chegou : FALAS_DAS_CASAS.chegouDeNovo), { tipo: 'som', som: 'amizade' }, { tipo: 'salvar' }],
  };
}

function passoDoPedidoEmCurso(estado, dt) {
  if (!estado.casaPedido) return { estado, eventos: [] };
  const { especie } = estado.casaPedido;
  // Ela foi embora voando: ele desiste, e o pedido espera por ela.
  if (!naObra(estado, especie)) return { estado: { ...estado, casaPedido: null }, eventos: [] };
  const { pedido, aviso } = passoDoPedido(estado.casaPedido, dt);
  let proximo = { ...estado, casaPedido: pedido };
  const eventos = [];
  // Um jato dura meio segundo: ele sopra três vezes.
  const jato = f => Math.floor(f.t / 0.5);
  if (pedido?.fase === 'sopra' && (aviso === 'sopro' || jato(pedido) !== jato(estado.casaPedido))) {
    eventos.push({ tipo: 'casaSopro', especie, de: { x: pedido.x, y: pedido.y, z: pedido.z }, alvo: pedido.alvo });
  }
  if (aviso === 'pronto' && passoDaCasa(estado, especie) === 'brinquedo') {
    proximo = comCasa(proximo, especie, { etapa: 'luz' });
    eventos.push(falar(estado, especie, HISTORIA_DAS_CASAS[especie].pedido.depois, { duracao: 5 }), { tipo: 'som', som: 'acerto' }, { tipo: 'salvar' });
  }
  return { estado: proximo, eventos };
}

/** De onde cada um decola para o V. Quem está na outra folha já aparece no lugar dele. */
function lugaresDosSete(estado) {
  const lugares = {};
  for (const id of DONOS_DAS_CASAS) {
    const p = expansao()?.lugarDoFilhote?.(estado, id);
    if (p && folhaDe(p.x) === 1) lugares[id] = { x: p.x, y: p.y ?? pisoEm(p.x, p.z), z: p.z };
  }
  return lugares;
}

/** Um quadro da Parte 4: a ida, o pedido e a cena de crescer que ficou pela metade. */
export function atualizarCasas(estado, dt = 0) {
  if (!casasNoMundo(estado) || estado.etapa !== 'jogando') return { estado, eventos: [] };
  const ida = passoDaIda(estado, dt);
  const ped = passoDoPedidoEmCurso(ida.estado, dt);
  const eventos = [...ida.eventos, ...ped.eventos];
  let proximo = ped.estado;
  // Quando ela decolou da nuvem, a nuvem espera parada e permite pousar de volta.
  if (proximo.casaNuvem && !proximo.casaNuvem.emCima) {
    const r = passoDaCarona(proximo.casaNuvem, {}, dt);
    if (podePousarNaNuvem(r.nuvem, proximo.posicao)) {
      proximo = {
        ...proximo,
        casaNuvem: { ...r.nuvem, emCima: true, saiuHa: 0 },
        posicao: { ...proximo.posicao, x: r.nuvem.x, y: r.nuvem.y + 0.55, z: r.nuvem.z, velocidade: 0, vy: 0, modo: 'chao', naZonaDoCeu: true },
      };
    } else if (!dentroDoCeuNuvem(proximo.posicao.x, proximo.posicao.z) || proximo.posicao.modo === 'nadando') {
      proximo = { ...proximo, casaNuvem: null };
    } else {
      proximo = { ...proximo, casaNuvem: r.nuvem };
    }
  }
  const cresce = CASAS_PRONTAS.find(id => passoDaCasa(proximo, id) === 'luz' && feito(proximo, id, 'acendeu'));
  if (cresce && !proximo.casaCena && folhaDe(proximo.posicao.x) === 1) {
    proximo = { ...proximo, casaCena: { especie: cresce, t: 0 }, casaPedido: null, casaNuvem: null };
    eventos.push({ tipo: 'cenaIlha', cena: 'casa-cresce', especie: cresce });
  }
  // Noite das sete luzes: voo em V dos 7 jovens até ceu-4 (só de noite e na folha 1).
  const noiteDasLuzes = proximo.casas?.etapa === 'luzes' && ehNoiteCasas(proximo) && folhaDe(proximo.posicao.x) === 1;
  if (noiteDasLuzes && !proximo.casaCena) {
    const p = proximo.posicao;
    const ordem = expansao()?.ordemDaFila?.(proximo.ilhaNova) ?? DONOS_DAS_CASAS;
    const vooAntes = proximo.vooSeteLuzes ?? criarVooSeteLuzes(ordem, lugaresDosSete(proximo));
    if (vooAntes.fase !== 'chegou') {
      const voo = passoDoVooSeteLuzes(vooAntes, p, dt);
      proximo = { ...proximo, vooSeteLuzes: voo };
      if (voo.fase === 'chegou') {
        eventos.push({ tipo: 'cenaIlha', cena: 'sete-luzes', especie: ordem[0] });
      }
    }
  } else if (proximo.vooSeteLuzes && !noiteDasLuzes) {
    // Amanheceu, ou ela foi para a outra folha: cada um volta para o seu lugar, e à noite eles se juntam de novo.
    proximo = { ...proximo, vooSeteLuzes: null };
  }
  return { estado: proximo, eventos };
}

/** Grava a constelação dela. Na primeira vez, `etapa = 'fim'` fica salva ANTES da cena em que as luzes sobem. */
export function concluirConstelacao(estado, { nome, linhas }) {
  if (!podeConfirmarConstelacao(linhas)) return { estado, eventos: [] };
  const constelacao = { nome: nomeFinalConstelacao(nome), linhas: linhas.map(([a, b]) => [a, b]) };
  const primeiraVez = estado?.casas?.etapa === 'luzes';
  let proximo = comCasas({ ...estado, vooSeteLuzes: null }, {
    constelacao,
    ...(primeiraVez ? { etapa: 'fim', daVez: null } : {}),
  });
  const eventos = [];
  if (primeiraVez) {
    const r = comEntradas(proximo, ['achar-o-sul', 'minha-constelacao', 'sete-luzes'], 'lua');
    proximo = r.estado;
    // Os avisos do caderno esperam o fim da cena: apareciam bem em cima da constelação.
    eventos.push({ tipo: 'salvar' }, { tipo: 'cenaIlha', cena: 'luzes-sobem', especie: 'lua', depois: r.eventos });
  } else {
    eventos.push({ tipo: 'som', som: 'acerto' }, { tipo: 'salvar' });
  }
  return { estado: proximo, eventos };
}

// ------------------------------------------------------------------------------------------------- pistas

/** A pista `casas` aparece na conversa da Coruja e enquanto há casa para fazer; passeando, a pista é a do passeio. */
export function temPistaCasas(estado) {
  const c = estado?.casas;
  if (!c?.aberta) return false;
  if (c.etapa === 'chamado' || c.etapa === 'luzes') return true;
  const passeio = estado.ilhaNova?.parte3?.passeio;
  return casaDaPista(estado) !== null && !(passeio && !passeio.chegou);
}

const casaDaCoruja = () => LUGARES.find(l => l.id === 'casa-da-coruja');

/** Ela está lá embaixo e o próximo passo é na casa da nuvem. */
const precisaSubir = (estado, id) => embaixoDaCasa(estado, id) && !estado.casaNuvem
  && (quemVai(estado) === id || !['convite', 'pronta'].includes(passoDaCasa(estado, id)));

/** A ilha do nível que falta regar e está mais perto da nuvem, ou `null`. */
function ilhaComSede(estado) {
  const b = lerBrinquedoNuvem(andamento(estado, 'nuvem')?.dados);
  const n = estado.casaNuvem ?? CASAS.nuvem;
  const faltam = ilhasAlvoDoNivel(estado.nivel).filter(id => !ilhaRegada(b, id)).map(id => ILHAS_DO_CEU.find(ic => ic.id === id));
  faltam.sort((p, q) => Math.hypot(p.x - n.x, p.z - n.z) - Math.hypot(q.x - n.x, q.z - n.z));
  const ic = faltam[0];
  return ic ? { x: ic.x, y: topoDaIlhaDoCeu(ic, ic.x, ic.z) + 4, z: ic.z, nome: 'Ilha com sede' } : null;
}

/** O que a pista diz com a nuvem no céu, ou ''. */
function pistaDaCarona(estado, nivel, { nome, quadrado, rumo }) {
  const n = estado.casaNuvem;
  if (!n) return '';
  if (!n.emCima) return `A nuvem espera por você, a ${rumo} daqui. Fique em cima dela e desça com Shift.`;
  if (passoDaCasa(estado, 'nuvem') !== 'brinquedo') return `As ilhas estão regadas! Volte com ${nome} para acender a lanterna.`;
  if (nivel === 'passeio') return 'Regue a ilha da seta! Suba ou desça até a fita que vai para lá.';
  if (nivel === 'aventura') return `Falta regar uma ilha no quadrado ${quadrado}, a ${rumo} daqui. Que vento vai para lá?`;
  const faltam = ilhasAlvoDoNivel(nivel).length - quantasRegadas(lerBrinquedoNuvem(andamento(estado, 'nuvem')?.dados), nivel);
  return `${faltam === 1 ? 'Falta 1 ilha' : `Faltam ${faltam} ilhas`} para regar. Suba ou desça para trocar de vento.`;
}

/** Para onde a pista aponta: `{ x, y, z, nome }`. */
export function alvoDasCasas(estado) {
  if (estado?.casas?.etapa === 'chamado') return { ...casaDaCoruja(), y: undefined, nome: 'Casa da Coruja' };
  if (estado?.casas?.etapa === 'luzes') {
    if (!ehNoiteCasas(estado)) return { ...casaDaCoruja(), y: undefined, nome: 'Casa da Coruja' };
    if (estado.nivel === 'passeio' && embaixoDaCasa(estado, 'nuvem')) return { x: CORRENTE_DE_AR.x, y: 20, z: CORRENTE_DE_AR.z, nome: 'Corrente de ar' };
    return { x: CASAS.nuvem.x, y: CASAS.nuvem.piso + 5, z: CASAS.nuvem.z, nome: 'Ilha do Céu mais alta' };
  }
  const id = casaDaPista(estado);
  if (!id) return null;
  const nome = nomeDoDono(estado, id);
  const casa = { x: CASAS[id].x, y: CASAS[id].piso + 5, z: CASAS[id].z, nome: CASAS[id].lugar };
  if (id === 'nuvem') {
    const n = estado.casaNuvem;
    if (n && !n.emCima) return { x: n.x, y: n.y + 5, z: n.z, nome: 'Nuvem' };
    if (n && passoDaCasa(estado, id) === 'brinquedo') return ilhaComSede(estado) ?? casa;
    if (n) return casa;
    // No Passeio, a seta leva primeiro a quem sobe até lá.
    if (estado.nivel === 'passeio' && precisaSubir(estado, id)) return { x: CORRENTE_DE_AR.x, y: 20, z: CORRENTE_DE_AR.z, nome: 'Corrente de ar' };
  }
  const pedido = pedidoEsperando(estado);
  if (pedido?.especie === id) return { x: pedido.x, y: pedido.y + 2.5, z: pedido.z, nome };
  if (quemVai(estado) === id || (passoDaCasa(estado, id) !== 'convite' && !naObra(estado, id))) return casa;
  if (passoDaCasa(estado, id) === 'luz') return { ...noPiso(id, [PECAS[id].lanterna.x, PECAS[id].lanterna.z]), y: CASAS[id].piso + 4, nome: 'Lanterna' };
  const f = expansao()?.lugarDoFilhote?.(estado, id) ?? casa;
  return { x: f.x, y: f.y + 4, z: f.z, nome, naIlha: Boolean(f.visita) };
}

/** A pista pronta para o cartão, o mapa e a seta, no formato de `textoDaPista`. */
export function textoDaPistaCasas(estado, nivel, { pos, alvo, rumoEntre }) {
  const quadrado = alvo ? quadradoDe(alvo.x, alvo.z) : null;
  const rumo = alvo ? rumoPorExtenso(rumoEntre(pos, alvo)) : null;
  const seta = ' A seta mostra o caminho!';
  const onde = ` no quadrado ${quadrado}, a ${rumo} daqui`;
  const id = casaDaPista(estado);
  const nome = id ? nomeDoDono(estado, id) : '';
  const h = HISTORIA_DAS_CASAS[id];
  let texto;
  if (estado.casas.etapa === 'chamado') {
    texto = {
      passeio: `Venha até a minha casa. Apareceu uma coisa na porta!${seta}`,
      aventura: `Apareceu uma coisa na minha porta! Venha ver, na Casa da Coruja, no quadrado ${quadrado}.`,
      desafio: `Apareceu uma coisa na minha porta, no quadrado ${quadrado}. Venha ver!`,
    }[nivel];
  } else if (estado.casas.etapa === 'luzes') {
    texto = !ehNoiteCasas(estado)
      ? 'As sete luzes acenderam! Durma até a noite e suba na ilha do céu mais alta para ver todas lá de cima.'
      : (nivel === 'passeio'
        ? `Suba na ilha do céu mais alta e siga os sete amigos em V!${seta}`
        : `Hoje à noite, suba na ilha do céu mais alta,${onde}!`)
        + (embaixoDaCasa(estado, 'nuvem') ? ' A corrente de ar leva até lá em cima.' : '');
  } else if (id === 'lua' && !ehNoiteCasas(estado)) {
    texto = `A casa da lua só abre de noite! Vá dormir até escurecer ou fale com ${nome}.`;
  } else if (id === 'nuvem' && estado.casaNuvem) {
    texto = pistaDaCarona(estado, nivel, { nome, quadrado, rumo });
  } else if (feito(estado, id, 'acendeu')) {
    texto = `A lanterna acendeu! Olhe só para ${nome}…`;
  } else if (quemVai(estado) === id) {
    texto = {
      passeio: `Voe com ${nome} até o lugar da casa, ${h.noLugar}.${seta}`,
      aventura: `Voe com ${nome} até o lugar da casa, ${h.noLugar}:${onde}.`,
      desafio: `Voe com ${nome} até o lugar da casa,${onde}.`,
    }[nivel];
  } else if (passoDaCasa(estado, id) === 'convite') {
    const lugar = alvo?.naIlha ? 'na Ilha Misteriosa' : 'no Santuário';
    texto = {
      passeio: `Passe ${lugar} e fale com ${nome}.${seta}`,
      aventura: `Passe ${lugar}, no quadrado ${quadrado}, e fale com ${nome}.`,
      desafio: `${nome} quer mostrar um lugar. Procure ${lugar}.`,
    }[nivel];
  } else if (!naObra(estado, id)) {
    texto = nivel === 'passeio' ? `Volte à casa de ${nome}, ${h.noLugar}.${seta}` : `Volte à casa de ${nome},${onde}.`;
  } else if (pedidoEsperando(estado)) {
    texto = `Chegue perto do anel laranja e peça a ${nome}: ${h.pedido.rotulo}!`;
  } else {
    texto = {
      problema: `Fale com ${nome} para saber qual é o problema da casa.`,
      brinquedo: h.naPista,
      luz: `A casa de ${nome} está pronta! Acenda a lanterna.`,
    }[passoDaCasa(estado, id)];
  }
  if (precisaSubir(estado, id)) texto += ' Fica lá no alto: suba pela corrente de ar.';
  // Em cima da nuvem a fita sai reta: apontada para a ilha lá embaixo, ela atravessava a nuvem.
  const y = estado.casaNuvem?.emCima ? estado.casaNuvem.y : alvo?.y ?? (alvo ? pisoEm(alvo.x, alvo.z) + 6 : 0);
  const comMarco = nivel !== 'desafio' && alvo;
  return {
    id: 'casas',
    texto,
    guia: nivel === 'passeio' && alvo ? { x: alvo.x, y, z: alvo.z } : null,
    quadrado: comMarco ? quadrado : null,
    rumo,
    marco: comMarco ? { x: alvo.x, z: alvo.z, figura: 'lanterna', rotulo: `${quadrado} ?` } : null,
  };
}

// ------------------------------------------------------------------------------------------------- o mundo

const MEIO_DA_LAJE = LAJE.lado / 2 + 0.35;
/** O chão novo, para o voo, a câmera e o capim (`pisos.js`). */
export function pisosDasCasas(estado) {
  if (!casasNoMundo(estado)) return [];
  return [
    { x: CASAS.brasa.x, z: CASAS.brasa.z, y: CASAS.brasa.piso, raio: CASAS.brasa.raio, clareira: CASAS.brasa.raio + 1.6 },
    { x: CASAS.gelo.x, z: CASAS.gelo.z, y: CASAS.gelo.piso, raio: CASAS.gelo.raio, clareira: CASAS.gelo.raio + 1 },
    { x: CASAS.folha.x, z: CASAS.folha.z, y: CASAS.folha.piso, raio: CASAS.folha.raio, clareira: CASAS.folha.raio + 1.4 },
    // Os 20 canteiros não são piso (raio 0): só tiram o capim, que nascia no meio deles.
    ...[-2.9, 0, 2.9].map(dz => ({ ...pontoDaCasa('folha', PECAS.folha.jardim.x, PECAS.folha.jardim.z + dz), y: 0, raio: 0, clareira: 4.1 })),
    { x: CASAS.agua.x, z: CASAS.agua.z, y: CASAS.agua.piso, raio: CASAS.agua.raio, clareira: CASAS.agua.raio + 1.4 },
    { x: CASAS.nuvem.x, z: CASAS.nuvem.z, y: CASAS.nuvem.piso, raio: CASAS.nuvem.raio, clareira: CASAS.nuvem.raio + 1.2 },
    { x: CASAS.cristal.x, z: CASAS.cristal.z, y: CASAS.cristal.piso, raio: CASAS.cristal.raio, clareira: CASAS.cristal.raio + 1.2 },
    { x: CASAS.lua.x, z: CASAS.lua.z, y: CASAS.lua.piso, raio: CASAS.lua.raio, clareira: CASAS.lua.raio + 1.2 },
    { x: LAJE.x, z: LAJE.z, y: LAJE.topo, meio: MEIO_DA_LAJE, clareira: 6.4 },
  ];
}
/** O que segura o dragão (`obstaculos.js`): a cúpula, o poste e o barranco das bases, para quem vem de baixo. */
export function obstaculosDasCasas(estado) {
  if (!casasNoMundo(estado)) return [];
  const barranco = (x, z, topo, raio) => ({ tipo: 'baseDaCasa', x, z, y: topo - 6, escala: 1, giro: 0, perfil: [[0, raio], [4.5, raio * 0.98], [4.8, 0]] });
  const lista = [];
  for (const id of CASAS_PRONTAS) {
    const { piso, raio } = CASAS[id];
    const { cupula, lanterna } = PECAS[id];
    const c = pontoDaCasa(id, cupula.x, cupula.z);
    const l = pontoDaCasa(id, lanterna.x, lanterna.z);
    const r = cupula.raio - 0.3;
    lista.push(
      { tipo: 'cupulaDaCasa', x: c.x, z: c.z, y: piso, escala: 1, giro: 0, perfil: [[0, r], [1.8, r * 0.86], [3.2, r * 0.4], [3.9, 0]] },
      { tipo: 'lanternaDaCasa', x: l.x, z: l.z, y: piso, escala: 1, giro: 0, perfil: [[0, 0.3], [2.9, 0.3], [3.2, 0]] },
      barranco(CASAS[id].x, CASAS[id].z, piso, raio * 0.97),
    );
  }
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) lista.push(barranco(LAJE.x + dx * 2, LAJE.z + dz * 2, LAJE.topo, 2.5));
  return lista;
}
