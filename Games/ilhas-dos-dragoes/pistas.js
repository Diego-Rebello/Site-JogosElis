// pistas.js — ordem das pistas da Coruja, formatação por nível e Relógio de Sol (PURO).

import {
  CORRENTE_DE_AR, ILHAS, LUGARES, alturaDoTerreno, quadradoDe, rumoDe, todasAsIlhas,
} from './mundo.js';
import { alem } from './alem-ponte.js';
import { casas } from './casas-ponte.js';
import { expansao } from './expansao-ponte.js';
import { folhaDe } from './folhas.js';
import { PISTA_ILHA_ABRIU } from './ilha-nova-base.js';
import {
  FASE_ATIVA, contagens, entradasComBrilho, faseAtiva, mapaCaderno, pontoMaisProximo,
} from './caderno.js';
import {
  DICAS_CORUJA, FALAS_RELOGIO, PISTAS_HISTORIA, PISTAS_TUTORIAL, formatarFala, rumoPorExtenso,
} from './falas.js';
import { POLEIROS_SANTUARIO, pistaDaAtividade } from './amigos.js';
import { ESTRELAS_DO_MUNDO } from './estrelas.js';

export const ORDEM_PISTAS = Object.freeze([
  'andar',
  'decolar',
  'voar',
  'pousar',
  'coruja',
  'relogio',
  'crescer',
  'mirante-ninho',
  'folha',
  'brasa',
  'agua',
  'gelo',
  'cristal',
  'corrente',
  'nuvem',
  'festival',
  'alem',
  'casas',
  'ilha',
  'estrelas',
  'explorar',
]);

const POS_MARCOS = Object.freeze(
  Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return {
      x: Math.sin(a) * 3.8,
      z: -Math.cos(a) * 3.8,
      rumo: ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][i],
    };
  }),
);

/** Calcula o rumo de bússola (`N`, `NE`, ...) de `de` até `para` (0° = norte = −z). */
export function rumoEntre(de, para) {
  const dx = para.x - de.x;
  const dz = para.z - de.z;
  const ang = (Math.atan2(dx, -dz) * 180) / Math.PI;
  return rumoDe(ang);
}

function lugarPorId(id) {
  return LUGARES.find(l => l.id === id);
}

function ilhaPorId(id) {
  return todasAsIlhas().find(i => i.id === id);
}

/** Os mesmos ✨ que ela vê agora: sem isso a pista mandava de dia atrás de um bicho da noite. */
function brilhosAgora(estado, faseAtual) {
  return entradasComBrilho(estado, {
    faseAtual,
    hora: estado?.relogio?.hora ?? 9,
    idade: estado?.dragao?.idade,
    poderes: estado?.poderes ?? [],
    amigos: estado?.amigos,
    relogioFeito: Boolean(estado?.relogioFeito),
    ilhaNova: estado?.ilhaNova,
  });
}

const ONDE_ESTRELAS = Object.freeze({
  ninho: 'na Ilha do Ninho',
  floresta: 'na Floresta dos Cogumelos',
  vulcao: 'no Monte Brasa',
  gelo: 'nos Picos Gelados',
  lagoa: 'na Lagoa de Cristal',
  canion: 'no Cânion Cantante',
  ceu: 'nas Ilhas do Céu',
});

/**
 * Onde moram as estrelas que faltam: o lugar com mais delas (empate: o mais perto dela), o meio
 * dessas estrelas e quantas são. `null` se ela já tem as 100. É o que a Coruja aponta quando não
 * sobrou nenhum ✨, para ela chegar às 100 (a porta da Ilha Misteriosa, X2 da expansão).
 */
export function estrelasQueFaltam(estado) {
  const tem = new Set(estado?.estrelas ?? []);
  const faltam = ESTRELAS_DO_MUNDO.filter(e => !tem.has(e.indice));
  if (faltam.length === 0) return null;
  const porLugar = new Map();
  for (const e of faltam) {
    if (!porLugar.has(e.lugar)) porLugar.set(e.lugar, []);
    porLugar.get(e.lugar).push(e);
  }
  const pos = estado?.posicao ?? { x: 0, z: 250 };
  let melhor = null;
  for (const [lugar, lista] of porLugar) {
    const meio = {
      x: lista.reduce((t, e) => t + e.x, 0) / lista.length,
      y: lista.reduce((t, e) => t + e.y, 0) / lista.length,
      z: lista.reduce((t, e) => t + e.z, 0) / lista.length,
    };
    const dist = Math.hypot(meio.x - pos.x, meio.z - pos.z);
    if (!melhor || lista.length > melhor.quantas || (lista.length === melhor.quantas && dist < melhor.dist)) {
      melhor = { lugar, quantas: lista.length, ...meio, dist };
    }
  }
  return {
    total: faltam.length,
    lugar: melhor.lugar,
    quantas: melhor.quantas,
    onde: ONDE_ESTRELAS[melhor.lugar] ?? 'por aí',
    x: melhor.x,
    y: melhor.y,
    z: melhor.z,
  };
}

/** “Ainda faltam 9 estrelas! 8 delas estão nas Ilhas do Céu.” */
function resumoDasEstrelas({ total, quantas, onde }) {
  if (total === 1) return `Ainda falta 1 estrela! Ela está ${onde}.`;
  if (quantas === total) return `Ainda faltam ${total} estrelas! Todas estão ${onde}.`;
  if (quantas === 1) return `Ainda faltam ${total} estrelas! Uma delas está ${onde}.`;
  return `Ainda faltam ${total} estrelas! ${quantas} delas estão ${onde}.`;
}

/** Decide qual é a pista atual do jogo conforme o progresso e a fase ativa (Apêndice A.3). */
export function pistaAtual(estado, faseAtual = FASE_ATIVA) {
  const tut = estado?.progressoTutorial ?? {};
  const amigos = estado?.amigos ?? {};
  const hora = estado?.relogio?.hora ?? 9;
  const ehNoite = hora >= 19 || hora < 5;
  const chamaLua = faseAtiva('C', faseAtual)
    && (estado?.dragao?.idade ?? 'filhote') !== 'filhote'
    && ehNoite
    && !['atividade', 'amigo'].includes(amigos.lua?.etapa);

  if (faseAtiva('C', faseAtual) && estado?.etapa === 'jogando') {
    const ativa = pistaDaAtividade(estado, estado?.nivel ?? 'aventura');
    // Longe do lugar da atividade, a noite chama para o dragão-lua (regra logo abaixo)
    if (ativa && (ativa.aqui || !chamaLua)) return ativa.id;
  }

  // Lua passa na frente de todas à noite quando o dragão já é jovem e o dragão-lua ainda não é amigo
  if (chamaLua) return 'lua';

  const mirantes = estado?.mirantes ?? [];
  const cadernoMap = mapaCaderno(estado);

  for (const id of ORDEM_PISTAS) {
    switch (id) {
      case 'andar':
        if (!tut.andou) return id;
        break;
      case 'decolar':
        if (!tut.decolou) return id;
        break;
      case 'voar':
        if (!tut.voou) return id;
        break;
      case 'pousar':
        if (!tut.pousouNoCampo) return id;
        break;
      case 'coruja':
        if (!tut.falouCoruja) return id;
        break;
      case 'relogio':
        if (!estado?.relogioFeito) return id;
        break;
      case 'crescer':
        if ((estado?.dragao?.idade ?? 'filhote') === 'filhote') return id;
        break;
      case 'mirante-ninho':
        if (!mirantes.includes('ninho')) return id;
        break;
      case 'folha':
      case 'brasa':
      case 'agua':
      case 'gelo':
      case 'cristal':
      case 'nuvem':
        if (faseAtiva('C', faseAtual) && amigos[id]?.etapa !== 'amigo') return id;
        break;
      case 'corrente':
        if (faseAtiva('B', faseAtual) && !cadernoMap['corrente-de-ar']) return id;
        break;
      case 'festival': {
        if (!faseAtiva('D', faseAtual)) break;
        const todosAmigos = ['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua']
          .every(a => amigos[a]?.etapa === 'amigo');
        if (todosAmigos && !estado?.festival) return id;
        break;
      }
      case 'alem': {
        const a = estado?.alem;
        if (!a?.aberta) break;
        const naFolha2 = folhaDe(estado?.posicao?.x ?? 0) === 2;
        if (naFolha2 || a.etapa === 'chamado' || a.etapa === 'passagem') {
          return id;
        }
        break;
      }
      case 'casas':
        // Sem o pedaço (ainda baixando), só a conversa da Coruja tem pista.
        if (casas()?.temPistaCasas ? casas().temPistaCasas(estado) : estado?.casas?.etapa === 'chamado') return id;
        break;
      case 'ilha': {
        const exp = expansao();
        if (exp?.temPistaIlha) {
          if (exp.temPistaIlha(estado)) return id;
        } else if (estado?.ilhaNova?.aberta && (estado.ilhaNova.capitulo < 4 || !estado.ilhaNova.dados?.esperarVisto)) {
          return id;
        }
        break;
      }
      case 'estrelas':
        // Só quando não sobrou nenhum ✨ para a pista de explorar apontar.
        if (faseAtiva('B', faseAtual) && estrelasQueFaltam(estado) && brilhosAgora(estado, faseAtual).length === 0) {
          return id;
        }
        break;
      case 'explorar':
        // Ela voltou para casa no meio do “Além da névoa” e aqui não sobrou nada: a pista chama de volta.
        if (estado?.alem?.aberta && estado.alem.etapa !== 'fim' && alem()?.textoDaPistaAlem) return 'alem';
        return 'explorar';
      default:
        break;
    }
  }
  return 'explorar';
}

const ID_ENTRADA_ILHA = {
  ninho: 'ilha-do-ninho',
  floresta: 'floresta-dos-cogumelos',
  vulcao: 'monte-brasa',
  gelo: 'picos-gelados',
  lagoa: 'lagoa-de-cristal',
  canion: 'canion-cantante',
};

function alvoDaIlhaNova(estado) {
  return expansao()?.alvoDaIlhaNova?.(estado, { lugarPorId }) ?? null;
}

function alvoDaPista(pistaId, estado, faseAtual = FASE_ATIVA) {
  const cadernoMap = mapaCaderno(estado);
  const mirantes = estado?.mirantes ?? [];
  switch (pistaId) {
    case 'alem':
      return null; // a pista do “Além da névoa” já vem pronta do pedaço, com o lugar
    case 'casas':
      return casas()?.alvoDasCasas?.(estado) ?? lugarPorId('casa-da-coruja');
    case 'ilha':
      return alvoDaIlhaNova(estado);
    case 'pousar':
      return lugarPorId('campo-de-pouso');
    case 'coruja':
      return lugarPorId('casa-da-coruja');
    case 'relogio':
      return lugarPorId('relogio-de-sol');
    case 'mirante-ninho':
      return lugarPorId('mirante-ninho');
    case 'folha':
      return lugarPorId('circulo-de-cogumelos') ?? { x: -355, z: 145, nome: 'Círculo de Cogumelos' };
    case 'brasa':
      return lugarPorId('braseiros');
    case 'agua':
      return lugarPorId('ilhota') ?? { x: 405, z: 255, nome: 'Ilhota da Lagoa' };
    case 'gelo':
      return lugarPorId('lago-congelado') ?? { x: 420, z: -220, nome: 'Lago Congelado' };
    case 'cristal':
      return lugarPorId('cristais-cantantes');
    case 'corrente':
      return { x: CORRENTE_DE_AR.x, z: CORRENTE_DE_AR.z, nome: 'Corrente de ar' };
    case 'nuvem':
      return { x: -95, z: -95, y: 122, nome: 'Ilha do Céu' };
    case 'lua':
    case 'festival':
      return lugarPorId('ninho');
    case 'explorar': {
      const ilhaNaoVisitada = ILHAS.find(
        i => !cadernoMap[ID_ENTRADA_ILHA[i.id]] && !mirantes.includes(i.id),
      );
      if (ilhaNaoVisitada) return { x: ilhaNaoVisitada.x, z: ilhaNaoVisitada.z, nome: ilhaNaoVisitada.nome };
      const proximaIlha = ILHAS.find(i => !mirantes.includes(i.id));
      if (proximaIlha) return { x: proximaIlha.x, z: proximaIlha.z, nome: proximaIlha.nome };

      const pos = estado?.posicao ?? { x: 0, z: 250 };
      let melhor = null;
      let melhorD = Infinity;
      for (const e of brilhosAgora(estado, faseAtual)) {
        const pt = pontoMaisProximo(e, pos);
        if (!pt) continue;
        const d = Math.hypot(pt.x - pos.x, pt.z - pos.z);
        if (d < melhorD) {
          melhorD = d;
          melhor = { x: pt.x, z: pt.z, nome: e.nome };
        }
      }
      return melhor ?? lugarPorId('ninho');
    }
    default:
      return null;
  }
}

function referenciaDesafio(pistaId, estado) {
  switch (pistaId) {
    case 'relogio':
      return lugarPorId('casa-da-coruja');
    case 'mirante-ninho':
      return lugarPorId('ninho');
    case 'gelo':
      return ilhaPorId('vulcao');
    case 'cristal':
      return ilhaPorId('floresta');
    case 'nuvem':
      return CORRENTE_DE_AR;
    case 'explorar':
      return estado?.posicao ?? lugarPorId('ninho');
    default:
      return ilhaPorId('ninho');
  }
}

/** Formata a pista para o HUD e marca do mapa segundo o nível (seção 1.8 e Apêndice A.3). */
export function textoDaPista(pistaId, estado, nivel = estado?.nivel ?? 'aventura') {
  const nivelValido = ['passeio', 'aventura', 'desafio'].includes(nivel) ? nivel : 'aventura';
  const ativa = pistaDaAtividade(estado, nivelValido);
  if (ativa && (pistaId === ativa.id || `atividade-${pistaId}` === ativa.id)) {
    return ativa;
  }
  const pos = estado?.posicao ?? { x: -48, y: 8, z: 238 };
  const alvo = alvoDaPista(pistaId, estado);
  const nomeDragao = estado?.dragao?.nome || 'Faísca';

  if (pistaId === 'casas') {
    const pronto = casas()?.textoDaPistaCasas?.(estado, nivelValido, { pos, alvo, rumoEntre });
    if (pronto) return pronto;
    return { id: pistaId, texto: 'Apareceu uma coisa na minha porta! Venha ver, na Casa da Coruja.', guia: null, quadrado: null, rumo: null, marco: null };
  }

  if (pistaId === 'alem') {
    const pedaco = alem();
    if (pedaco?.textoDaPistaAlem) {
      return pedaco.textoDaPistaAlem(estado, nivelValido, { pos, alvo, lugarPorId, rumoEntre });
    }
    return {
      id: 'alem',
      texto: 'A Coruja quer te mostrar uma coisa! Vá até a casa dela, no Ninho.',
      guia: null,
      quadrado: null,
      rumo: null,
      marco: null,
    };
  }

  if (pistaId === 'ilha') {
    const exp = expansao();
    if (exp?.textoDaPistaIlha) {
      return exp.textoDaPistaIlha(estado, nivelValido, { pos, alvo, lugarPorId, rumoEntre });
    }
    return {
      id: 'ilha',
      texto: PISTA_ILHA_ABRIU,
      guia: null,
      quadrado: null,
      rumo: null,
      marco: null,
    };
  }

  if (pistaId === 'estrelas') {
    const falta = estrelasQueFaltam(estado);
    if (falta) {
      const rumo = rumoPorExtenso(rumoEntre(pos, falta));
      const quadrado = quadradoDe(falta.x, falta.z);
      const resumo = resumoDasEstrelas(falta);
      const texto = formatarFala(PISTAS_HISTORIA.estrelas[nivelValido], { resumo, rumo });
      return {
        id: pistaId,
        texto,
        guia: nivelValido === 'passeio' ? { x: falta.x, y: falta.y, z: falta.z } : null,
        quadrado: nivelValido === 'desafio' ? null : quadrado,
        rumo,
        marco: nivelValido === 'desafio' ? null : { x: falta.x, z: falta.z, figura: 'estrela', rotulo: `${quadrado} ?` },
      };
    }
  }

  if (pistaId === 'crescer') {
    const n = Math.min(8, contagens(estado).total);
    return {
      id: pistaId,
      texto: formatarFala(PISTAS_TUTORIAL.crescer, { nome: nomeDragao, n }),
      guia: null,
      quadrado: 'D6',
      rumo: null,
      marco: null,
    };
  }

  if (PISTAS_TUTORIAL[pistaId]) {
    const rumo = alvo ? rumoPorExtenso(rumoEntre(pos, alvo)) : 'norte';
    const texto = formatarFala(PISTAS_TUTORIAL[pistaId], { rumo, nome: nomeDragao });
    const quadrado = alvo ? quadradoDe(alvo.x, alvo.z) : null;
    const yAlvo = alvo ? (alvo.y ?? Math.max(0, alturaDoTerreno(alvo.x, alvo.z)) + 4) : null;
    return {
      id: pistaId,
      texto,
      guia: nivelValido === 'passeio' && alvo ? { x: alvo.x, y: yAlvo, z: alvo.z } : null,
      quadrado: nivelValido === 'desafio' ? null : quadrado,
      rumo,
      marco: nivelValido === 'desafio' || !alvo ? null : { x: alvo.x, z: alvo.z, figura: 'brilho', rotulo: quadrado },
    };
  }

  const modelos = PISTAS_HISTORIA[pistaId] ?? PISTAS_HISTORIA.explorar;
  const origemRumo = nivelValido === 'desafio' ? referenciaDesafio(pistaId, estado) : pos;
  const rumoCodigo = alvo ? rumoEntre(origemRumo, alvo) : 'N';
  const rumo = rumoPorExtenso(rumoCodigo);
  const quadrado = alvo ? quadradoDe(alvo.x, alvo.z) : null;
  const yAlvo = alvo ? (alvo.y ?? Math.max(0, alturaDoTerreno(alvo.x, alvo.z)) + 4) : null;

  const texto = formatarFala(modelos[nivelValido], {
    rumo,
    ilha: alvo?.nome ?? 'o arquipélago',
    nome: nomeDragao,
  });

  return {
    id: pistaId,
    texto,
    guia: nivelValido === 'passeio' && alvo ? { x: alvo.x, y: yAlvo, z: alvo.z } : null,
    quadrado: nivelValido === 'desafio' ? null : quadrado,
    rumo,
    marco: nivelValido === 'desafio' || !alvo ? null : {
      x: alvo.x,
      z: alvo.z,
      figura: pistaId === 'mirante-ninho' || pistaId === 'relogio'
        ? 'bussola'
        : (['folha', 'brasa', 'agua', 'gelo', 'cristal', 'nuvem', 'lua'].includes(pistaId) ? 'dragao' : 'brilho'),
      rotulo: quadrado ? `${quadrado} ?` : '?',
    },
  };
}

/** Escolhe uma dica da conversa com a Coruja sem repetir a anterior (A.3). */
export function proximaDicaCoruja(estado) {
  const ultimaIdx = estado?.ultimaDicaCoruja ?? -1;
  const diaAtual = estado?.relogio?.dia ?? 1;
  const ultimoDiaCopia = estado?.ultimoDiaAvisoCopia ?? -10;
  // Roda pelas dicas em ordem a partir da última dita, para ela ouvir todas (e não só as 2
  // primeiras); a da cópia (índice 5) só vale a cada 5 dias de jogo.
  const total = DICAS_CORUJA.length;
  const indicesValidos = Array.from({ length: total }, (_d, k) => (ultimaIdx + 1 + k + total) % total)
    .filter((i) => {
      if (i === ultimaIdx) return false;
      if (i === 5 && diaAtual - ultimoDiaCopia < 5) return false;
      return true;
    });
  const escolhido = indicesValidos[0] ?? 0;
  return {
    indice: escolhido,
    texto: DICAS_CORUJA[escolhido],
    foiAvisoCopia: escolhido === 5,
  };
}

// ---------------- Máquina de estado do Relógio de Sol (A6, EF04CI09/10) ----------------

export function criarEstadoRelogio() {
  return {
    etapa: 'inativo', // 'inativo' | 'animando' | 'esperando_pouso' | 'concluido'
    progressoAnimacao: 0,
    horaInicial: 9,
    fala: '',
    erros: 0,
  };
}

/** No Passeio, depois de 2 erros, o marco certo pisca (Apêndice C.4). */
export function marcoQuePisca(estadoRelogio, nivel = 'aventura') {
  if (nivel !== 'passeio') return -1;
  if (estadoRelogio?.etapa !== 'esperando_pouso') return -1;
  return (estadoRelogio.erros ?? 0) >= 2 ? 0 : -1;
}

export function iniciarRelogioDeSol(relogioAtual, horaJogo = 9) {
  if (relogioAtual?.etapa === 'concluido') {
    return relogioAtual;
  }
  return {
    etapa: 'animando',
    progressoAnimacao: 0,
    horaInicial: horaJogo,
    fala: FALAS_RELOGIO.inicio,
    erros: 0,
  };
}

export function avancarRelogioDeSol(estadoRelogio, dt, nivel = 'aventura') {
  if (!estadoRelogio || estadoRelogio.etapa !== 'animando') {
    return { estadoRelogio, horaJogo: null };
  }
  const prox = Math.min(1, estadoRelogio.progressoAnimacao + Math.max(0, dt) / 4);
  // Interpola pelo caminho mais curto até 12h
  let diff = 12 - estadoRelogio.horaInicial;
  if (diff < 0) diff += 24;
  const horaJogo = (estadoRelogio.horaInicial + diff * prox) % 24;

  if (prox >= 1) {
    const pedir = nivel === 'desafio' ? FALAS_RELOGIO.pedirLeste : FALAS_RELOGIO.pedirNorte;
    return {
      estadoRelogio: {
        ...estadoRelogio,
        etapa: 'esperando_pouso',
        progressoAnimacao: 1,
        fala: `${FALAS_RELOGIO.sombra} ${pedir}`,
      },
      horaJogo: 12,
    };
  }
  return {
    estadoRelogio: {
      ...estadoRelogio,
      progressoAnimacao: prox,
    },
    horaJogo,
  };
}

/** Devolve o índice (0..7) do marco onde `(x, z)` está pousado, ou `-1` se fora dos marcos. */
export function marcoPorPosicao(x, z, raioTolerancia = 1.75) {
  const base = lugarPorId('relogio-de-sol');
  if (!base) return -1;
  for (let i = 0; i < POS_MARCOS.length; i += 1) {
    const mx = base.x + POS_MARCOS[i].x;
    const mz = base.z + POS_MARCOS[i].z;
    if (Math.hypot(x - mx, z - mz) <= raioTolerancia) {
      return i;
    }
  }
  return -1;
}

export function verificarMarcoRelogio(estadoRelogio, idxMarco, nivel = 'aventura') {
  if (!estadoRelogio || estadoRelogio.etapa !== 'esperando_pouso' || idxMarco < 0 || idxMarco > 7) {
    return { estadoRelogio, acertou: false, concluir: false, fala: '' };
  }
  const alvoIdx = nivel === 'desafio' ? 2 : 0;
  if (idxMarco === alvoIdx) {
    return {
      estadoRelogio: {
        ...estadoRelogio,
        etapa: 'concluido',
        fala: FALAS_RELOGIO.acerto,
      },
      acertou: true,
      concluir: true,
      fala: FALAS_RELOGIO.acerto,
    };
  }
  const rumoMarco = rumoPorExtenso(POS_MARCOS[idxMarco].rumo);
  const fala = nivel === 'desafio'
    ? FALAS_RELOGIO.erroLeste
    : formatarFala(FALAS_RELOGIO.erroNorte, { rumo: rumoMarco });
  return {
    estadoRelogio: {
      ...estadoRelogio,
      fala,
      // No Passeio, o marco certo pisca depois de 2 erros (Apêndice C.4).
      erros: (estadoRelogio.erros ?? 0) + 1,
    },
    acertou: false,
    concluir: false,
    fala,
  };
}
