// jogo.js — estado e regras centrais do jogo (PURO: sem three, sem DOM e sem armazenamento direto).

import { LUGARES, alturaDoTerreno, quadradoDe } from './mundo.js';
import { DADOS_IDADE, criarEstadoDoVoo, passoDoVoo } from './voo.js';
import { BAU_ARMARIO, obstaculosPerto } from './obstaculos.js';
import {
  FALAS_COMECAR, FALAS_FESTIVAL, PISTAS_TUTORIAL, formatarFala,
} from './falas.js';
import { avancar as avancarTempo, dormir as avancarDormir } from './tempo.js';
import { alem } from './alem-ponte.js';
import { expansao } from './expansao-ponte.js';
import { folhaDe } from './folhas.js';
import { abrirAlemSeNaHora, criarEstadoAlem } from './alem-base.js';
import { abrirCasasSeNaHora, criarEstadoCasas } from './casas-base.js';
import { casas } from './casas-ponte.js';
import { PISTA_ILHA_ABRIU, abrirNoAmanhecer, criarEstadoIlhaNova } from './ilha-nova-base.js';
import { ENTRADAS } from './dados.js';
import {
  ENFEITES,
  enfeitesDesbloqueados,
  estrelasProximasParaColetar,
} from './estrelas.js';
import {
  FASE_ATIVA,
  RAIO_POUSO,
  descobrir,
  deveCrescer,
  faseAtiva,
  mapaCaderno,
  podeDescobrir,
} from './caderno.js';
import {
  ativarMirante,
  criarNevoaVazia,
  deBase64,
  explorar,
  paraBase64,
  podeAtivarMirante,
  revelarIlha,
} from './mapa.js';
import {
  avancarRelogioDeSol,
  criarEstadoRelogio,
  iniciarRelogioDeSol,
  marcoPorPosicao,
  pistaAtual,
  proximaDicaCoruja,
  textoDaPista,
  verificarMarcoRelogio,
} from './pistas.js';
import {
  AMIGOS_IDS,
  acaoAmigo,
  amigoPertoParaFalar,
  companhiaPertoParaFalar,
  atualizarAmigos,
  ehNoite,
  estaCarregandoBloco,
  posicaoDoAmigo,
} from './amigos.js';
import {
  alvoDePoderPerto,
  escolherPoder,
  usarPoderNoAlvo,
  usarSoproLivre,
} from './poderes.js';
import { SEGREDO_POR_ID } from './segredos.js';

export { escolherPoder };

const CAMPO_POUSO = LUGARES.find(l => l.id === 'campo-de-pouso');
const NINHO_LUGAR = LUGARES.find(l => l.id === 'ninho');
const MIRANTES = LUGARES.filter(l => l.tipo === 'mirante');

export const PALETA_CORES = Object.freeze([
  0x3fb7b0, 0x2b8fb9, 0x5b6ee1, 0x8e6cf0, 0xd45fd0, 0xff7aa8,
  0xe5553a, 0xff9f45, 0xffcf4d, 0x7ccf5a, 0xf5f6ff, 0x4a4f63,
]);

export const SUGESTOES_NOME = Object.freeze(['Faísca', 'Coral', 'Trovão']);

export const CORES_PADRAO = Object.freeze({
  corpo: 0x3fb7b0,
  barriga: 0xffe6b0,
  asa: 0xff8f7e,
});

export function normalizarNome(texto, padrao = 'Faísca') {
  if (typeof texto !== 'string') return padrao;
  const limpo = texto.trim();
  if (!limpo) return padrao;
  const letras = Array.from(limpo).slice(0, 12).join('').trim();
  return letras || padrao;
}

function validarCor(valor, fallback) {
  return PALETA_CORES.includes(valor) ? valor : fallback;
}

export function criarEstado({
  etapa = 'inicio',
  idade = 'filhote',
  poderes = [],
  nivel = 'aventura',
  x = CAMPO_POUSO.x,
  z = CAMPO_POUSO.z,
  y,
  direcao = 0,
  modo = 'chao',
} = {}) {
  const chao = alturaDoTerreno(x, z);
  const dados = DADOS_IDADE[idade] ?? DADOS_IDADE.filhote;
  const yInicial = y ?? (modo === 'chao' ? Math.max(0, chao) : Math.max(0, chao) + 1.2 * dados.escala);
  const { bits: nevoaInicial } = explorar(criarNevoaVazia(), x, z, yInicial);
  return {
    etapa,
    criadoEm: new Date().toISOString(),
    nivel,
    toquesOvo: etapa === 'jogando' ? 3 : 0,
    dragao: {
      nome: 'Faísca',
      cores: { ...CORES_PADRAO },
      idade,
      enfeites: [],
      enfeiteUsado: null,
    },
    posicao: criarEstadoDoVoo({ x, y: yInicial, z, direcao, modo }),
    relogio: { dia: 1, hora: 9 },
    estrelas: [],
    caderno: etapa === 'jogando' ? { faisca: { dia: 1, quadrado: quadradoDe(x, z) } } : {},
    descobertas: etapa === 'jogando' ? ['faisca'] : [],
    mapa: paraBase64(nevoaInicial),
    mirantes: [],
    alfinete: null,
    poderes: [...poderes],
    poderEscolhido: null,
    amigos: {},
    lua: { fasesAnotadas: [] },
    segredos: [],
    festival: false,
    relogioFeito: false,
    estadoRelogio: criarEstadoRelogio(),
    ultimaDicaCoruja: -1,
    ultimoDiaAvisoCopia: -10,
    pistaAtual: etapa === 'jogando' ? 'andar' : null,
    pistaTexto: etapa === 'jogando' ? PISTAS_TUTORIAL.andar : '',
    avisoDescoberta: null,
    tempoDeJogo: 0,
    tempoNoAr: 0,
    estrelasDoPassaporte: 0,
    opcoes: {
      qualidade: 'auto',
      movimentoReduzido: false,
      mostrarTeclas: true,
      som: true,
    },
    progressoTutorial: {
      andou: false,
      decolou: false,
      voou: false,
      pousouNoCampo: false,
      falouCoruja: false,
    },
    ilhaNova: criarEstadoIlhaNova(),
    companhia: null,
    alem: criarEstadoAlem(),
    casas: criarEstadoCasas(),
  };
}

const DEMO_ENTRADAS = Object.freeze([
  ['faisca', 1, 'D6'],
  ['dragao-folha', 3, 'C5'],
  ['dragao-brasa', 3, 'D3'],
  ['ilha-do-ninho', 1, 'D6'],
  ['o-ninho', 1, 'D6'],
  ['relogio-de-sol', 1, 'E6'],
  ['casa-da-coruja', 1, 'E6'],
  ['campo-de-pouso', 1, 'D6'],
  ['floresta-dos-cogumelos', 2, 'C5'],
  ['circulo-de-cogumelos', 2, 'C5'],
  ['arvore-oca', 2, 'B5'],
  ['lagoa-de-cristal', 3, 'G6'],
  ['beija-flor', 1, 'E6'],
  ['joaninha', 1, 'D6'],
  ['maria-farinha', 1, 'E6'],
  ['tucano', 2, 'C5'],
  ['tartaruga-marinha', 3, 'G6'],
  ['ipe-amarelo', 1, 'E6'],
  ['hibisco', 1, 'D6'],
  ['dente-de-leao', 1, 'D6'],
  ['cogumelo-gigante', 2, 'C5'],
  ['sol', 1, 'E6'],
  ['corrente-de-ar', 2, 'D4'],
]);

export function criarEstadoDemo() {
  const x = -6;
  const z = 175;
  const y = alturaDoTerreno(x, z) + 24;
  const caderno = Object.fromEntries(DEMO_ENTRADAS.map(([id, dia, quadrado]) => [id, { dia, quadrado }]));
  let bits = criarNevoaVazia();
  bits = revelarIlha(bits, 'ninho');
  bits = revelarIlha(bits, 'floresta');
  bits = revelarIlha(bits, 'lagoa');
  return {
    etapa: 'jogando',
    nivel: 'aventura',
    toquesOvo: 3,
    dragao: {
      nome: 'Faísca',
      cores: { ...CORES_PADRAO },
      idade: 'jovem',
      enfeites: ['lenco'],
      enfeiteUsado: null,
    },
    posicao: criarEstadoDoVoo({ x, y, z, direcao: 0, modo: 'voo' }),
    relogio: { dia: 3, hora: 9.5 },
    estrelas: Array.from({ length: 12 }, (_, i) => i),
    caderno,
    descobertas: DEMO_ENTRADAS.map(([id]) => id),
    mapa: paraBase64(bits),
    mirantes: ['ninho', 'floresta', 'lagoa'],
    alfinete: null,
    poderes: ['faro', 'brasa'],
    amigos: {
      folha: { etapa: 'amigo' },
      brasa: { etapa: 'amigo' },
    },
    relogioFeito: true,
    estadoRelogio: { ...criarEstadoRelogio(), etapa: 'concluido' },
    ultimaDicaCoruja: -1,
    ultimoDiaAvisoCopia: -10,
    pistaAtual: 'folha',
    pistaTexto: 'o dragão-folha gosta de sombra fresquinha. Procure entre os cogumelos gigantes, no quadrado C5.',
    avisoDescoberta: {
      titulo: 'Nova descoberta!',
      nome: 'Corrente de ar',
      conta: 'Céu do arquipélago · 2 de 10',
      figura: 'brilho',
    },
    tempoDeJogo: 5230,
    tempoNoAr: 120,
    progressoTutorial: {
      andou: true,
      decolou: true,
      voou: true,
      pousouNoCampo: true,
      falouCoruja: true,
    },
  };
}

export function irParaNivel(estado) {
  return { ...estado, etapa: 'nivel' };
}

export function escolherNivel(estado, nivel) {
  const valido = ['passeio', 'aventura', 'desafio'].includes(nivel) ? nivel : 'aventura';
  return { ...estado, nivel: valido };
}

export function irParaOvo(estado) {
  const x = NINHO_LUGAR.x + 4.2;
  const z = NINHO_LUGAR.z + 2.5;
  const y = Math.max(0, alturaDoTerreno(x, z));
  return {
    ...estado,
    etapa: 'ovo',
    toquesOvo: 0,
    posicao: criarEstadoDoVoo({ x, y, z, direcao: 215, modo: 'chao' }),
  };
}

export function tocarOvo(estado) {
  if (estado.etapa !== 'ovo') {
    return { estado, fala: '', chocou: false, rachou: false };
  }
  const proximo = Math.min(3, (estado.toquesOvo || 0) + 1);
  if (proximo === 1) {
    return {
      estado: { ...estado, toquesOvo: 1 },
      fala: FALAS_COMECAR.toque1,
      chocou: false,
      rachou: false,
    };
  }
  if (proximo === 2) {
    return {
      estado: { ...estado, toquesOvo: 2 },
      fala: FALAS_COMECAR.toque2,
      chocou: false,
      rachou: true,
    };
  }
  const { estado: comFaisca } = descobrir(estado, 'faisca', {
    dia: estado.relogio?.dia ?? 1,
    quadrado: quadradoDe(estado.posicao.x, estado.posicao.z),
  });
  return {
    estado: {
      ...comFaisca,
      etapa: 'nome',
      toquesOvo: 3,
    },
    fala: FALAS_COMECAR.toque3,
    chocou: true,
    rachou: true,
  };
}

export function escolherCores(estado, cores = {}) {
  const atuais = estado.dragao.cores;
  const novas = {
    corpo: cores.corpo !== undefined ? validarCor(cores.corpo, atuais.corpo) : atuais.corpo,
    barriga: cores.barriga !== undefined ? validarCor(cores.barriga, atuais.barriga) : atuais.barriga,
    asa: cores.asa !== undefined ? validarCor(cores.asa, atuais.asa) : atuais.asa,
  };
  return {
    ...estado,
    dragao: {
      ...estado.dragao,
      cores: novas,
    },
  };
}

export function atualizarNomeDragao(estado, nome) {
  return {
    ...estado,
    dragao: {
      ...estado.dragao,
      nome: normalizarNome(nome),
    },
  };
}

export { BAU_ARMARIO };
/** Perto assim do baú, o Armário ganha do “descansar no Ninho” (o baú fica a 7 m do meio dele). */
export const RAIO_BAU = 4.5;

const CASA_CORUJA = LUGARES.find(l => l.id === 'casa-da-coruja');
const RELOGIO_DE_SOL = LUGARES.find(l => l.id === 'relogio-de-sol');

/** A ação da tecla E onde o dragão está (prioridade da seção 1.9): `{ tipo, rotulo }` ou null. */
export function acaoPerto(estado, contexto = {}) {
  if (estado?.etapa !== 'jogando') return null;
  const p = estado.posicao;
  // Além da névoa, nada da folha 1 compete: quem responde é o pedaço novo.
  if (folhaDe(p.x) === 2) return alem()?.acaoPerto?.(estado, contexto) ?? null;
  const perto = (lugar, raio) => Math.hypot(p.x - lugar.x, p.z - lugar.z) <= raio;
  // 1. Falar (Coruja a 12 m, amigo a 8 m, Relógio, Armário)
  if (perto(CASA_CORUJA, 12)) {
    return { tipo: 'coruja', rotulo: 'E: conversar com a Coruja' };
  }
  // Parte 4: o pedido, o brinquedo e a lanterna da casa em obra vêm antes da conversa com o dono dela.
  const acaoCasa = casas()?.acaoDasCasas?.(estado) ?? null;
  if (acaoCasa) return acaoCasa;
  // O dragão-lua conversa de até 45 m: perto assim do baú ou do meio do Ninho, quem manda é o lugar
  const acaoAmg = amigoPertoParaFalar(estado, contexto);
  const daLua = acaoAmg?.amigo === 'lua';
  // Os filhotes da Parte 3 moram ao lado dos pais: vale o dragão mais perto dela (Q5 da Parte 3).
  const filhote = expansao()?.filhotePertoParaFalar?.(estado, contexto) ?? null;
  if (filhote) {
    const a = acaoAmg ? posicaoDoAmigo(estado, acaoAmg.amigo) : null;
    if (!a || filhote.dist < Math.hypot(p.x - a.x, p.z - a.z)) return filhote.acao;
  }
  if (acaoAmg && !daLua) return acaoAmg;
  if (!estado.relogioFeito && estado.estadoRelogio?.etapa === 'inativo' && perto(RELOGIO_DE_SOL, 10)) {
    return { tipo: 'relogio', rotulo: 'E: usar o Relógio de Sol' };
  }
  const baixo = p.modo === 'chao' || p.y - alturaDoTerreno(BAU_ARMARIO.x, BAU_ARMARIO.z) <= 5;
  if (baixo && perto(BAU_ARMARIO, RAIO_BAU)) {
    return { tipo: 'armario', rotulo: 'E: abrir o Armário' };
  }
  const noNinho = p.modo === 'chao' && perto(NINHO_LUGAR, 10);
  // 2 & 3. Pegar/soltar ou usar poder no alvo do lugar (C2–C7, D1)
  const acaoPoder = alvoDePoderPerto(estado, contexto);
  const festa = noNinho && podeIniciarFestival(estado);
  if (acaoPoder?.tipo === 'segredo' && !festa) return acaoPoder;
  // Enquanto ela ainda procura o sul, dá para dormir no Ninho (a conversa já começou)
  const soRepete = daLua && acaoAmg.tipo === 'amigo' && estado.amigos?.lua?.etapa === 'atividade';
  if (daLua && !(soRepete && noNinho)) return acaoAmg;
  // 4 (de lugar). Festival (com 7 amigos à noite) ou Descansar no Ninho
  if (festa) return { tipo: 'festival', rotulo: 'E: começar o Festival dos Dragões!' };
  if (acaoPoder) return acaoPoder;
  const acaoIlha = expansao()?.acaoIlhaNovaPerto?.(estado, contexto) ?? null;
  if (acaoIlha) return acaoIlha;
  if (noNinho) return { tipo: 'dormir', rotulo: 'E: descansar no Ninho' };
  // Por último: o amigo que voa junto, só no Santuário (o E não pode deixar de ser o poder).
  return companhiaPertoParaFalar(estado, contexto) ?? expansao()?.ateLogoPerto?.(estado) ?? null;
}

/** Executa a ação do botão E ligada a amigos/poderes ou dispara o sopro livre (seção 1.9). */
export function executarAcaoE(estado, contexto = {}) {
  if (estado?.etapa !== 'jogando') return { estado, eventos: [], acao: null };
  const acao = acaoPerto(estado, contexto);
  // Tudo o que é do “Além da névoa” quem faz é a tela. O prefixo vale para todos: com uma lista escrita à mão,
  // as ações da Fase 4 ficaram de fora e o E soltava fogo em vez de conversar.
  const daTela = acao && (['coruja', 'relogio', 'armario', 'dormir', 'festival'].includes(acao.tipo) || /^(alem|casas)-/.test(acao.tipo));
  if (acao && (daTela
    || (acao.tipo === 'santuario' && contexto.abrirBalaoSantuario))) {
    return { estado, eventos: [], acao };
  }
  if (acao && acao.tipo === 'ilha') {
    const res = expansao()?.executarAcaoIlhaNova?.(estado, acao, contexto) ?? { estado, eventos: [] };
    return { estado: res.estado, eventos: res.eventos, acao };
  }
  if (acao && ['amigo', 'bloco', 'atividade', 'santuario'].includes(acao.tipo)) {
    const res = acaoAmigo(estado, { ...contexto, acao });
    return { estado: res.estado, eventos: res.eventos, acao };
  }
  if (acao && (acao.tipo === 'poder' || acao.tipo === 'segredo')) {
    const res = usarPoderNoAlvo(estado, acao);
    return { estado: res.estado, eventos: res.eventos, acao };
  }
  const resLivre = usarSoproLivre(estado);
  return { estado: resLivre.estado, eventos: resLivre.eventos, acao: null };
}

export function escolherEnfeite(estado, id) {
  const desbloqueados = new Set([
    ...(estado.dragao?.enfeites ?? []),
    ...enfeitesDesbloqueados(estado.estrelas?.length ?? 0),
  ]);
  if (!id) {
    return {
      ...estado,
      dragao: { ...estado.dragao, enfeites: [...desbloqueados], enfeiteUsado: null },
    };
  }
  if (!desbloqueados.has(id)) return estado;
  return {
    ...estado,
    dragao: { ...estado.dragao, enfeites: [...desbloqueados], enfeiteUsado: id },
  };
}

export function confirmarNomeECores(estado, { nome, cores } = {}) {
  const comCores = cores ? escolherCores(estado, cores) : estado;
  const nomeFinal = normalizarNome(nome);
  const novoEstado = {
    ...comCores,
    etapa: 'jogando',
    dragao: {
      ...comCores.dragao,
      nome: nomeFinal,
    },
    pistaAtual: 'andar',
    pistaTexto: PISTAS_TUTORIAL.andar,
  };
  return {
    estado: novoEstado,
    falaPronto: formatarFala(FALAS_COMECAR.pronto, { nome: nomeFinal }),
    eventos: [{ tipo: 'pista', id: 'andar' }],
  };
}

export function conversarComCoruja(estado, { faseAtual = FASE_ATIVA } = {}) {
  const pid = pistaAtual(estado, faseAtual);
  const infoPista = textoDaPista(pid, estado, estado.nivel);
  const dica = proximaDicaCoruja(estado);
  const proximo = {
    ...estado,
    ultimaDicaCoruja: dica.indice,
    ultimoDiaAvisoCopia: dica.foiAvisoCopia ? (estado.relogio?.dia ?? 1) : (estado.ultimoDiaAvisoCopia ?? -10),
    progressoTutorial: {
      ...estado.progressoTutorial,
      falouCoruja: true,
    },
  };
  const novoPid = pistaAtual(proximo, faseAtual);
  const novoTextoPista = textoDaPista(novoPid, proximo, proximo.nivel).texto;
  return {
    estado: {
      ...proximo,
      pistaAtual: novoPid,
      pistaTexto: novoTextoPista,
    },
    fala: `${infoPista.texto} ${dica.texto}`,
  };
}

export function iniciarAtividadeRelogio(estado) {
  const estadoRelogio = iniciarRelogioDeSol(estado.estadoRelogio, estado.relogio?.hora ?? 9);
  return {
    estado: {
      ...estado,
      estadoRelogio,
    },
    fala: estadoRelogio.fala,
  };
}

export function dormirNoNinho(estado) {
  const horaAntes = estado?.relogio?.hora ?? 9;
  const res = avancarDormir(estado.relogio);
  const depoisClock = {
    ...estado,
    relogio: { dia: res.dia, hora: res.hora },
  };
  const aposAbrir = abrirNoAmanhecer(depoisClock, horaAntes, res.hora);
  const resP3 = expansao()?.abrirParte3SeNaHora?.(aposAbrir);
  const acordou = resP3?.estado ?? aposAbrir;
  // Dormir acaba o passeio: o filhote acorda no Santuário (3.10 da Parte 3).
  const semPasseio = expansao()?.desfazerPasseioParte3?.(acordou) ?? acordou;
  const resAlem = abrirAlemSeNaHora(semPasseio);
  const resJ = alem()?.aplicarSonoJardim?.(resAlem.estado, res.ate);
  const resCasas = abrirCasasSeNaHora(resJ?.estado ?? resAlem.estado);
  const estadoFinal = resCasas.estado;
  const abriuIlha = !estado?.ilhaNova?.aberta && Boolean(estadoFinal?.ilhaNova?.aberta);
  return {
    estado: estadoFinal,
    ate: res.ate,
    dia: res.dia,
    abriuIlha,
    abriuParte3: Boolean(resP3?.abriu),
    abriuAlem: Boolean(resAlem.abriu),
    abriuCasas: resCasas.abriu,
    eventosAlem: resJ?.eventos ?? [],
  };
}

const obstaculosNormal = (x, z) => obstaculosPerto(x, z);
const obstaculosLeve = (x, z) => obstaculosPerto(x, z, { leve: true });

export const DURACAO_FESTIVAL = 50;
const FESTA_ABERTURA = 6;
const FESTA_POR_AMIGO = 4;
const FESTA_CRESCER = FESTA_ABERTURA + FESTA_POR_AMIGO * AMIGOS_IDS.length;
const FESTA_FINAL = 42;

/**
 * O roteiro do Festival (1.14): abertura, a vez de cada um dos 7 amigos, o dragão dela crescendo e o
 * final com todos. Devolve `{ ato, amigo, u }`, com `u` de 0 a 1 dentro do ato.
 */
export function momentoDoFestival(tempo) {
  const t = Math.max(0, tempo);
  if (t < FESTA_ABERTURA) return { ato: 'abertura', amigo: null, u: t / FESTA_ABERTURA };
  if (t < FESTA_CRESCER) {
    const vez = (t - FESTA_ABERTURA) / FESTA_POR_AMIGO;
    return { ato: 'amigo', amigo: AMIGOS_IDS[Math.floor(vez)], u: vez % 1 };
  }
  if (t < FESTA_FINAL) return { ato: 'crescer', amigo: null, u: (t - FESTA_CRESCER) / (FESTA_FINAL - FESTA_CRESCER) };
  return { ato: 'final', amigo: null, u: Math.min(1, (t - FESTA_FINAL) / (DURACAO_FESTIVAL - FESTA_FINAL)) };
}

/** Verdadeiro quando os 7 dragões já são amigos (seção 1.14 / D2). */
export function todosAmigosFeitos(estado) {
  return AMIGOS_IDS.every(id => estado?.amigos?.[id]?.etapa === 'amigo');
}

/** O Festival só começa com os 7 amigos, à noite, e antes de já ter acontecido (seção 1.14). */
export function podeIniciarFestival(estado) {
  if (estado?.etapa !== 'jogando') return false;
  if (estado.festival || estado.festivalEmCurso) return false;
  if (estado.ilhaNova?.parte3?.etapa === 'festa') return false;
  return todosAmigosFeitos(estado) && ehNoite(estado?.relogio?.hora ?? 9);
}

/** Inicia a celebração do Festival dos Dragões no Ninho (50 s). */
export function iniciarFestival(estado) {
  if (!podeIniciarFestival(estado)) {
    return { estado, eventos: [] };
  }
  const x = NINHO_LUGAR.x;
  const z = NINHO_LUGAR.z;
  const y = Math.max(0, alturaDoTerreno(x, z));
  return {
    estado: {
      ...estado,
      festivalEmCurso: true,
      tempoFestival: 0,
      posicao: {
        ...estado.posicao,
        x,
        y,
        z,
        modo: 'chao',
        velocidade: 0,
        vy: 0,
      },
    },
    eventos: [{ tipo: 'festivalInicio' }],
  };
}

/** Conclui o Festival (ao fim dos 50 s ou ao pular com Esc), promove a adulto e dá 3 estrelas (D10 / D2). */
export function concluirFestival(estado, { faseAtual = FASE_ATIVA } = {}) {
  const eventos = [];
  let proximo = {
    ...estado,
    festival: true,
    festivalEmCurso: false,
    tempoFestival: DURACAO_FESTIVAL,
  };
  if (proximo.dragao?.idade !== 'adulto') {
    proximo = {
      ...proximo,
      dragao: {
        ...proximo.dragao,
        idade: 'adulto',
      },
    };
    eventos.push({ tipo: 'crescer', idade: 'adulto' });
  }
  const novaPistaId = pistaAtual(proximo, faseAtual);
  const infoNovaPista = textoDaPista(novaPistaId, proximo, proximo.nivel);
  proximo = {
    ...proximo,
    pistaAtual: novaPistaId,
    pistaTexto: infoNovaPista.texto,
  };
  eventos.push(
    { tipo: 'festival', estrelas: 3 },
    { tipo: 'partida', estrelas: 3 },
    { tipo: 'salvar' },
  );
  return { estado: proximo, eventos };
}

/** `contexto.leve`: o modo Leve desenha só metade das árvores e pedras, e só essas seguram. */
export function passo(estado, entrada, dt, contexto = {}) {
  if (estado.etapa && estado.etapa !== 'jogando') {
    return { estado, eventos: [] };
  }
  let estadoDoVoo;
  let eventos;
  if (estado.casaNuvem?.emCima && casas()?.passoDaNuvem) {
    const resN = casas().passoDaNuvem(estado, entrada, dt);
    estado = resN.estado;
    estadoDoVoo = resN.estado.posicao;
    eventos = resN.eventos ?? [];
  } else {
    ({ estadoDoVoo, eventos } = passoDoVoo(estado.posicao, entrada, dt, {
      alturaDoChao: alturaDoTerreno,
      idade: estado.dragao.idade,
      poderes: estado.poderes,
      zonaDoCeu: Boolean(estado.posicao?.naZonaDoCeu),
      carregando: estaCarregandoBloco(estado) || Boolean(estado.ilhaNova?.dados?.carregando) || Boolean(estado.ilhaNova?.parte2?.dados?.carregando),
      obstaculos: contexto.leve ? obstaculosLeve : obstaculosNormal,
      // No grande voo com os filhotes, quem decide o limite é o pedaço da expansão (Parte 3).
      velocidadeMaxima: expansao()?.velocidadeMaximaParte3?.(estado) ?? null,
      // Na carona da nuvem (Parte 4), o teto sobe até 255 m na zona do céu.
      tetoExtra: casas()?.tetoDaNuvem?.(estado) ?? null,
      // No Buraco Azul (folha 2), a parede segura e o Passeio para aos 30 m (W7, W9).
      ...(alem()?.contextoMergulhoAlem?.(estado) ?? {}),
    }));
  }

  const tutAtual = { ...(estado.progressoTutorial ?? {}) };
  let tempoNoAr = estado.tempoNoAr ?? 0;
  if (estadoDoVoo.modo === 'chao' && (entrada.frente || Math.abs(estadoDoVoo.velocidade) > 0.4)) {
    tutAtual.andou = true;
  }
  if (estadoDoVoo.modo === 'voo') {
    tutAtual.decolou = true;
    if (entrada.subir || entrada.descer || entrada.esquerda || entrada.direita || entrada.frente) {
      tempoNoAr += Math.max(0, dt);
      if (tempoNoAr >= 2) tutAtual.voou = true;
    }
  }
  if (estadoDoVoo.modo === 'chao' && CAMPO_POUSO) {
    if (Math.hypot(estadoDoVoo.x - CAMPO_POUSO.x, estadoDoVoo.z - CAMPO_POUSO.z) <= RAIO_POUSO) {
      tutAtual.pousouNoCampo = true;
    }
  }

  const horaAntes = estado.relogio?.hora ?? 9;
  const relogioNovo = estado.estadoRelogio?.etapa === 'animando'
    ? estado.relogio
    : avancarTempo(estado.relogio, dt);

  let proximo = {
    ...estado,
    posicao: estadoDoVoo,
    relogio: relogioNovo,
    tempoDeJogo: estado.tempoDeJogo + Math.max(0, dt),
    tempoNoAr,
    progressoTutorial: tutAtual,
  };

  if (estado.estadoRelogio?.etapa !== 'animando') {
    const aposAbrir = abrirNoAmanhecer(proximo, horaAntes, proximo.relogio.hora);
    if (!proximo.ilhaNova?.aberta && aposAbrir.ilhaNova?.aberta) {
      proximo = aposAbrir;
      eventos.push({ tipo: 'ilhaAbriu', texto: expansao()?.PISTAS_ILHA_NOVA?.['0.mar'] ?? PISTA_ILHA_ABRIU });
    }
    const resAlem = abrirAlemSeNaHora(proximo);
    if (resAlem.abriu) {
      proximo = resAlem.estado;
      eventos.push({ tipo: 'alemAbriu' }, { tipo: 'salvar' });
    }
    const resCasas = abrirCasasSeNaHora(proximo);
    if (resCasas.abriu) {
      proximo = resCasas.estado;
      eventos.push({ tipo: 'casasAbriu' }, { tipo: 'salvar' });
    }
  }

  // Explora a névoa do mapa
  // (na folha 2, não: em x = 820 o raio de 90 m ainda alcança a coluna H da folha 1)
  const folha = folhaDe(estadoDoVoo.x);
  if (folha === 1) {
    const bitsAtuais = deBase64(proximo.mapa);
    const resMapa = explorar(bitsAtuais, estadoDoVoo.x, estadoDoVoo.z, estadoDoVoo.y);
    if (resMapa.mudou) {
      proximo = { ...proximo, mapa: paraBase64(resMapa.bits) };
    }
  }

  // Corrente de ar descobre automaticamente "corrente-de-ar" (B3)
  if (eventos.some(ev => ev.tipo === 'corrente')) {
    const rCorr = descobrir(proximo, 'corrente-de-ar', {
      dia: proximo.relogio?.dia ?? 1,
      quadrado: quadradoDe(estadoDoVoo.x, estadoDoVoo.z),
    });
    if (rCorr.nova) {
      proximo = rCorr.estado;
      eventos.push({ tipo: 'descoberta', id: 'corrente-de-ar', entrada: rCorr.entrada });
    }
  }

  // Coleta estrelas ao alcance das asas e desbloqueia enfeites a cada 10 (1.12 / B3)
  const achadas = estrelasProximasParaColetar(estadoDoVoo, proximo.estrelas, proximo.poderes, proximo.dragao.idade);
  if (achadas.length > 0) {
    const atuais = new Set(proximo.estrelas ?? []);
    const enfeitesAntes = new Set(proximo.dragao?.enfeites ?? enfeitesDesbloqueados(atuais.size));
    for (const indice of achadas) {
      atuais.add(indice);
      const total = atuais.size;
      const agoraDesbloqueados = enfeitesDesbloqueados(total);
      let novoEnfeite = null;
      for (const idEnf of agoraDesbloqueados) {
        if (!enfeitesAntes.has(idEnf)) {
          enfeitesAntes.add(idEnf);
          novoEnfeite = ENFEITES.find(e => e.id === idEnf) ?? null;
        }
      }
      eventos.push({ tipo: 'estrela', indice, total, novoEnfeite });
    }
    proximo = {
      ...proximo,
      estrelas: [...atuais],
      dragao: {
        ...proximo.dragao,
        enfeites: [...enfeitesAntes],
      },
    };
  }

  // Ativação automática dos mirantes (1.7)
  for (const m of MIRANTES) {
    if (!proximo.mirantes?.includes(m.ilha) && podeAtivarMirante(estadoDoVoo, m)) {
      const resMirante = ativarMirante(proximo, m.ilha);
      if (resMirante.novo) {
        proximo = resMirante.estado;
        eventos.push({
          tipo: 'mirante',
          ilha: m.ilha,
          mirante: m,
          vistas: resMirante.vistas,
        });
      }
    }
  }

  // Animação e pouso nos marcos do Relógio de Sol (A6)
  if (proximo.estadoRelogio?.etapa === 'animando') {
    const av = avancarRelogioDeSol(proximo.estadoRelogio, dt, proximo.nivel);
    proximo = {
      ...proximo,
      estadoRelogio: av.estadoRelogio,
      relogio: av.horaJogo !== null ? { ...proximo.relogio, hora: av.horaJogo } : proximo.relogio,
    };
    if (av.estadoRelogio.etapa === 'esperando_pouso') {
      eventos.push({ tipo: 'relogioFala', fala: av.estadoRelogio.fala });
    }
  } else if (
    proximo.estadoRelogio?.etapa === 'esperando_pouso'
    && estadoDoVoo.modo === 'chao'
    // Conta só quando ela para em cima do marco (pousou ou parou de andar), para não acusar
    // erro nos marcos por onde ela só passa andando (A6, passo 6.3).
    && Math.abs(estadoDoVoo.velocidade) < 0.25
  ) {
    const idx = marcoPorPosicao(estadoDoVoo.x, estadoDoVoo.z);
    if (idx >= 0 && idx !== contexto.ultimoMarcoRelogio) {
      const resRel = verificarMarcoRelogio(proximo.estadoRelogio, idx, proximo.nivel);
      proximo = { ...proximo, estadoRelogio: resRel.estadoRelogio };
      if (resRel.concluir) {
        proximo = { ...proximo, relogioFeito: true };
        const quad = quadradoDe(estadoDoVoo.x, estadoDoVoo.z);
        const dia = proximo.relogio?.dia ?? 1;
        for (const idDesc of ['relogio-de-sol', 'sol']) {
          const rDesc = descobrir(proximo, idDesc, { dia, quadrado: quad });
          if (rDesc.nova) {
            proximo = rDesc.estado;
            eventos.push({ tipo: 'descoberta', id: idDesc, entrada: rDesc.entrada });
          }
        }
        eventos.push({ tipo: 'relogioConcluido', fala: resRel.fala, marcoIndex: idx });
      } else if (resRel.fala) {
        eventos.push({ tipo: 'relogioErro', fala: resRel.fala, marcoIndex: idx });
      }
    }
  }

  // Verifica descobertas do Caderno quando o contexto traz câmera e acumulador de mira
  const mira = contexto.temposMira;
  if (contexto.dirCamera) {
    const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
    const mapAtual = mapaCaderno(proximo);
    const quadAtual = quadradoDe(estadoDoVoo.x, estadoDoVoo.z);
    const diaAtual = proximo.relogio?.dia ?? 1;
    const ctxDescoberta = {
      posCamera: contexto.posCamera ?? estadoDoVoo,
      dirCamera: contexto.dirCamera,
      posDragao: estadoDoVoo,
      hora: proximo.relogio?.hora ?? 9,
      dia: diaAtual,
      modo: estadoDoVoo.modo,
      idade: proximo.dragao.idade,
      poderes: proximo.poderes,
      amigos: proximo.amigos,
      relogioFeito: Boolean(proximo.relogioFeito),
      ilhaNova: proximo.ilhaNova,
      faseAtual,
      direcoesCeu: contexto.direcoesCeu,
      posicoesBichos: contexto.posicoesBichos,
    };

    for (const ent of ENTRADAS) {
      if (mapAtual[ent.id] || !faseAtiva(ent.fase, faseAtual)) continue;
      if (ent.requisito?.tipo === 'chocar') continue;
      if (ent.onde?.tipo === 'historia') continue;
      if (folha === 1 && ent.aba === 'alem') continue;
      const segInfo = ent.aba === 'segredos' ? SEGREDO_POR_ID[ent.id] : null;
      // Segredos ativos (Brasa/Gelo/Canto) são descobertos pelo botão E no local, nunca só mirando.
      if (segInfo?.modo === 'ativo') continue;
      // Os do fundo do mar, só mergulhando (B.6): da superfície, ou voando por cima, não valem.
      if (segInfo?.poder === 'mergulho' && estadoDoVoo.modo !== 'mergulho') continue;

      const imediato = ent.onde?.tipo === 'ilha'
        || ent.onde?.tipo === 'ilhas-do-ceu'
        || ent.requisito?.tipo === 'pouso'
        || ent.requisito?.tipo === 'ilha-pouso';
      if (imediato) {
        if (podeDescobrir(ent, ctxDescoberta, 0.8)) {
          const res = descobrir(proximo, ent.id, { dia: diaAtual, quadrado: quadAtual });
          if (res.nova) {
            proximo = res.estado;
            eventos.push({ tipo: 'descoberta', id: ent.id, entrada: ent });
          }
        }
        continue;
      }

      const naMiraAgora = podeDescobrir(ent, ctxDescoberta, 0.8);
      if (naMiraAgora) {
        const prev = mira?.get(ent.id) ?? 0;
        const proxTempo = prev + Math.max(0, dt);
        if (mira) mira.set(ent.id, proxTempo);
        if (proxTempo >= 0.8) {
          const res = descobrir(proximo, ent.id, { dia: diaAtual, quadrado: quadAtual });
          if (res.nova) {
            proximo = res.estado;
            if (mira) mira.delete(ent.id);
            if (segInfo && !proximo.segredos?.includes?.(ent.id)) {
              proximo = {
                ...proximo,
                segredos: [...(proximo.segredos ?? []), ent.id],
              };
              eventos.push({ tipo: 'segredo', id: ent.id, segredo: segInfo });
            }
            eventos.push({ tipo: 'descoberta', id: ent.id, entrada: ent });
          }
        }
      } else if (mira?.has(ent.id)) {
        mira.delete(ent.id);
      }
    }
  }

  // Atualiza máquinas de estado dos amigos dragões (Fase C)
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  const resAmigos = atualizarAmigos(proximo, dt, { ...contexto, faseAtual });
  proximo = resAmigos.estado;
  if (resAmigos.eventos.length > 0) {
    eventos.push(...resAmigos.eventos);
  }

  const novaIdade = deveCrescer(proximo);
  if (novaIdade) {
    proximo = {
      ...proximo,
      dragao: {
        ...proximo.dragao,
        idade: novaIdade,
      },
    };
    eventos.push({ tipo: 'crescer', idade: novaIdade });
  }

  if (
    faseAtiva('D', faseAtual)
    && !proximo.festival
    && !proximo.conviteFestivalFeito
    && todosAmigosFeitos(proximo)
  ) {
    proximo = { ...proximo, conviteFestivalFeito: true };
    eventos.push({ tipo: 'conviteFestival', texto: FALAS_FESTIVAL.convite });
  }

  const resIlha = (folha === 1
    ? expansao()?.atualizarIlhaNova?.(proximo, entrada, dt, contexto)
    : alem()?.atualizar?.(proximo, entrada, dt, contexto)) ?? { estado: proximo, eventos: [] };
  proximo = resIlha.estado;
  if (resIlha.eventos.length > 0) {
    eventos.push(...resIlha.eventos);
  }
  if (folha === 1 && proximo.alem?.aberta && alem()?.atualizarFolha1) {
    const resAlem1 = alem().atualizarFolha1(proximo, entrada, dt, contexto);
    proximo = resAlem1.estado;
    if (resAlem1.eventos.length > 0) {
      eventos.push(...resAlem1.eventos);
    }
  }

  if (proximo.casas?.aberta && casas()?.atualizarCasas) {
    const resCasa = casas().atualizarCasas(proximo, dt);
    proximo = resCasa.estado;
    eventos.push(...resCasa.eventos);
  }

  const novaPistaId = pistaAtual(proximo, contexto.faseAtual ?? FASE_ATIVA);
  const infoNovaPista = textoDaPista(novaPistaId, proximo, proximo.nivel);
  if (novaPistaId !== proximo.pistaAtual) {
    eventos.push({ tipo: 'pista', id: novaPistaId });
  }
  proximo = {
    ...proximo,
    pistaAtual: novaPistaId,
    pistaTexto: infoNovaPista.texto,
  };

  return {
    estado: proximo,
    eventos,
  };
}
