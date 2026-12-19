// parte2.js — regras puras da Parte 2 (“A vida chega”, capítulos 4 a 7) (PURO: sem three, sem DOM).

import {
  AMIGOS_IDS, BLOCOS_GELEIRA, ENTRADA_DO_AMIGO, NOME_AMIGO, POLEIROS_SANTUARIO,
} from './amigos.js';
import { descobrir } from './caderno.js';
import { ENTRADA_POR_ID } from './dados.js';
import { formatarFala, rumoPorExtenso } from './falas.js';
import {
  ILHA_MISTERIOSA, CHEGADA, LADOS, PRAIA_DO_BERCARIO, plantasDaIlha,
} from './ilha-misteriosa.js';
import { criarEstadoParte2, criarEstadoParte3 } from './ilha-nova-base.js';
import {
  BLOCOS_DA_CASINHA, CADEIA, CADEIA_DESAFIO, CAPIM_SECO, CAPINZAL, CASA_DOS_BICHOS, CASINHA, FAIXA_DOS_CORAIS,
  LUGARES_DO_FRIO, MARCAS_DA_PARTE_2, MUDAS_DE_CORAL, NINHO_TARTARUGA, PISCINA,
  PROFUNDIDADES_DAS_PEDRAS, TARTARUGA_DA_LAGOA, TEMPERATURA_DA_CASINHA, TUBO, VIVEIRO, pedraBoa, pedrasDoRecife,
  profundidade, proximaLuaCheia,
} from './ilha-parte2.js';
import { alturaDoTerreno, quadradoDe, rumoDe } from './mundo.js';

export const CAPITULOS_PARTE_2 = Object.freeze([4, 5, 6, 7]);

export const AMIGO_DA_PARTE_2 = Object.freeze({
  4: 'agua',
  5: 'cristal',
  6: 'gelo',
  7: 'lua',
});

export const CAPITULO_DO_AMIGO = Object.freeze({
  agua: 4,
  cristal: 5,
  gelo: 6,
  lua: 7,
});

export const MARCA_DO_CAPITULO = Object.freeze({
  4: 'recife',
  5: 'cadeia',
  6: 'casinha',
  7: 'tartarugas',
});

export const ETAPAS_PARTE_2 = Object.freeze({
  4: Object.freeze(['voar', 'viveiro', 'recife', 'dormir', 'ver', 'ovo', 'nome']),
  5: Object.freeze(['voar', 'pergunta', 'cadeia', 'cantar', 'ovo', 'nome']),
  6: Object.freeze(['voar', 'medir', 'palha', 'gelo', 'montar', 'nome']),
  7: Object.freeze(['voar', 'tartaruga', 'botar', 'pergunta', 'dormir', 'noite', 'nome']),
});

export const FALAS_PARTE_2 = Object.freeze({
  cap4Chegar: 'Os corais são bichos! Eles têm algas pequenininhas morando dentro, e as algas precisam de sol.',
  cap4Muda1: 'Cuidado com ela! Procure as bolhas: elas mostram as pedras.',
  cap4Rasa: 'Aqui é raso demais: a onda quebra e arranca a mudinha.',
  cap4Funda: 'Aqui é fundo demais: a luz quase não chega, e o coral precisa de luz.',
  cap4Prender: 'Pegou! Agora ela vai crescer devagarinho.',
  cap4Piscina: 'Olha quem chegou: peixes! E a onda fez uma piscina nas pedras. É o lugar do meu ovo!',
  cap5PerguntaCerta: 'Isso! O capim usa a luz do Sol para crescer. Tudo começa no Sol.',
  cap5PerguntaErrada: 'A chuva e a terra ajudam, mas não são comida. Olhe para cima: quem dá luz e calor?',
  cap5OrdemErrada: 'O {bicho} não achou o que comer. O que ele come?',
  cap5CalangoCostas: 'Segura firme, calanguinho!',
  cap5IlhaCanta: 'Escuta! A ilha está cantando. Cada um come alguém e vira comida de outro.',
  cap5Tubo: 'Um túnel! A lava esfriou por fora e continuou correndo por dentro.',
  cap6Chegar: 'Ele precisa de frio, e esta ilha é quentinha. Vamos achar o lugar mais frio!',
  cap6Tubo: 'Está morno aqui! A pedra ainda guarda o calor da lava.',
  cap6Sombra: 'Brrr! A sombra é mais fria. E à noite fica mais ainda.',
  cap6PalhaEmCima: 'A palha segura o frio dentro. Era assim que guardavam gelo antes da geladeira!',
  cap6MaisFrioErrado: 'Olhe a tabela “O que eu medi”: qual lugar teve o menor número?',
  cap6MaisFrioCerto: 'Isso! A encosta da sombra é o lugar mais frio. Agora vamos buscar palha!',
  cap7Seguindo: 'Ela está vindo! Nade ou voe baixinho, rente ao mar, que ela vem atrás.',
  cap7Botar: 'Ela cavou um buraco e pôs os ovos. Agora volta para o mar. Ela não cuida do ninho: os filhotes se viram sozinhos.',
  cap7PerguntaErrada: 'Conte de 2 em 2: cada Lua dura 2 dias.',
  cap7SemLuz: 'Elas estão perdidas! Procuram o lado mais claro. Acenda a sua Luz por cima do mar!',
  cap7NoMar: 'Foram todas! Boa viagem, tartaruguinhas!',
  depoisNome: '{filhote}! Que nome lindo.',
});

export const CASA_BEIJA_FLOR = Object.freeze({ x: 8, z: 245 });
const ORDEM_CADEIA_AVENTURA = Object.freeze(['gafanhoto', 'calango', 'gaviao']);
const ORDEM_CADEIA_DESAFIO = Object.freeze(['gafanhoto', 'calango', 'gaviao', 'beija-flor']);
const NOME_BICHO_CADEIA = Object.freeze({
  gafanhoto: 'gafanhoto',
  calango: 'calango',
  gaviao: 'gavião',
  'beija-flor': 'beija-flor',
});

export function casaDoBichoParte2(bicho) {
  if (bicho === 'beija-flor') return CASA_BEIJA_FLOR;
  return CASA_DOS_BICHOS[bicho] ?? CASA_DOS_BICHOS.gafanhoto;
}

export function bichosNecessariosCap5(nivel = 'aventura') {
  return nivel === 'desafio' ? ORDEM_CADEIA_DESAFIO : ORDEM_CADEIA_AVENTURA;
}

export function proximoBichoDaCadeia(p2, nivel = 'aventura') {
  const trazidos = new Set(p2?.dados?.bichosNaIlha ?? []);
  return bichosNecessariosCap5(nivel).find(b => !trazidos.has(b)) ?? null;
}

/**
 * Verdadeiro quando a comida do bicho já está no capinzal. O beija-flor come das flores da ilha,
 * que sempre estão lá: ele vale em qualquer hora (Desafio). Os outros seguem a fila principal.
 */
export function bichoNaOrdemCap5(p2, bicho) {
  if (bicho === 'beija-flor') return true;
  const trazidos = new Set(p2?.dados?.bichosNaIlha ?? []);
  return ORDEM_CADEIA_AVENTURA.find(b => !trazidos.has(b)) === bicho;
}

function arbustosDaIlhaMisteriosa() {
  return plantasDaIlha(3).filter(pl => pl.tipo === 'arbusto');
}

function chegouNoCapinzal(p, bicho) {
  if (Math.hypot(p.x - CAPINZAL.x, p.z - CAPINZAL.z) <= 16) return true;
  if (bicho === 'beija-flor') {
    return arbustosDaIlhaMisteriosa().some(pl => Math.hypot(p.x - pl.x, p.z - pl.z) <= 12);
  }
  return false;
}

export const NOMES_FILHOTE_PARTE_2 = Object.freeze({
  agua: Object.freeze(['Marola', 'Pingo', 'Concha']),
  cristal: Object.freeze(['Quartzo', 'Ametista', 'Brilho']),
  gelo: Object.freeze(['Geada', 'Granizo', 'Floquinho']),
  lua: Object.freeze(['Luar', 'Crescente', 'Cometa']),
});

export const PRIMEIRA_ETAPA_NA_ILHA = Object.freeze({
  4: 'viveiro',
  5: 'pergunta',
  6: 'medir',
  7: 'tartaruga',
});

export const NOME_CAPITULO_TROCA = Object.freeze({
  4: 'o recife',
  5: 'o canto',
  6: 'a casinha de gelo',
  7: 'as tartarugas',
});

export const PISTAS_PARTE_2 = Object.freeze({
  'p2.hub': 'Os outros ovos estão prontos para chocar! Chame um amigo no Santuário. Que tal o {amigo}?',
  '4.voar': 'Voe com o dragão-d’água até a Ilha Misteriosa!',
  '4.viveiro': 'O dragão-d’água tem um berçário de corais na Lagoa. Pegue uma mudinha nas boias laranja.',
  '4.recife': 'Mergulhe perto das bolhas e olhe o profundímetro. Os corais gostam de 2 a 6 metros. Faltam {n}.',
  '4.dormir': 'Os corais estão presos! Durma e veja amanhã o que chegou.',
  '4.ver': 'Vá ver as pedras do recife, no noroeste da Ilha Misteriosa.',
  '4.nome': 'Escolha o nome do filhote d’água!',
  '5.voar': 'Voe com o dragão-cristal até a Ilha Misteriosa!',
  '5.pergunta': 'Responda à pergunta da Coruja.',
  '5.cadeia': 'Abra o caderno em “Quem come quem” e veja quem falta.',
  '5.cantar': 'Chame com o Canto quem come {ultimo}. Ele mora {onde}.',
  '5.nome': 'Escolha o nome do filhote do cristal!',
  '6.voar': 'Voe com o dragão-gelo até a Ilha Misteriosa!',
  '6.medir': 'Meça o frio em cada lugar, de dia e de noite. Onde o ovo do gelo vai ficar?',
  '6.palha': 'Leve a palha do capim seco até a encosta da sombra. Faltam {n}.',
  '6.gelo': 'Traga blocos de gelo da Geleira para a casinha. O dragão-gelo leva um junto! Faltam {n}.',
  '6.montar': 'Agora cubra o gelo com a palha: aperte E na casinha.',
  '6.nome': 'Escolha o nome do filhote do gelo!',
  '7.voar': 'Voe com o dragão-lua até a Ilha Misteriosa!',
  '7.tartaruga': 'Vá à Lagoa e chame uma tartaruga-marinha. Ela vai nadar atrás de você.',
  '7.botar': 'Leve a tartaruga até a praia de areia preta.',
  '7.pergunta': 'Em que dia vai ser a Lua cheia? Olhe o calendário.',
  '7.dormir': 'Durma até a noite da Lua cheia.',
  '7.noite': 'As tartaruguinhas estão saindo! Acenda a Luz da lua e voe baixo por cima do mar.',
  '7.nome': 'Escolha o nome do filhote da lua!',
  'p2.fim': 'Os 7 filhotes nasceram! A ilha está cheia de vida.',
});

/** Variantes das pistas do A.1, escolhidas pela situação (revisão da 2E e da 2F). */
export const PISTAS_VARIANTES_PARTE_2 = Object.freeze({
  '6.medir-passeio': 'Meça o frio na praia e na encosta da sombra. Onde o ovo do gelo vai ficar?',
  '6.medir-noite': 'Agora falta medir de noite. Durma no Ninho até a noite e meça de novo.',
  '6.medir-dia': 'Agora falta medir de dia. Durma no Ninho até de manhã e meça de novo.',
  '7.botar-rota': 'Leve a tartaruga pelo mar, por fora da Ilha do Ninho, até a praia de areia preta. Voe baixinho ou nade.',
});

const CAPITULOS_SET = new Set(CAPITULOS_PARTE_2);
const MARCAS_SET = new Set(MARCAS_DA_PARTE_2);
const LUGARES_FRIO_SET = new Set(LUGARES_DO_FRIO.map(l => l.id));
const ETAPAS_SEM_AMIGO = new Set(['dormir', 'ver', 'ovo', 'nome']);
/** Até esta altura (m acima do mar), voando, ela ainda guia a tartaruga do cap. 7. */
export const ALTURA_VOO_BAIXO_TARTARUGA = 4;
/** Onde ela fica na cena do ovo-d’água: na grama, do lado da terra, olhando a piscina. */
function lugarDaElisNaPiscina() {
  const a = ((LADOS.piscina + 180) * Math.PI) / 180;
  const x = PISCINA.x + Math.cos(a) * (PISCINA.raio + 8);
  const z = PISCINA.z + Math.sin(a) * (PISCINA.raio + 8);
  const direcao = (((Math.atan2(PISCINA.x - x, -(PISCINA.z - z)) * 180) / Math.PI) + 360) % 360;
  return { x, y: Math.max(0, alturaDoTerreno(x, z)), z, direcao, modo: 'chao' };
}
const BOIAS_VIVEIRO_LOCAIS = Object.freeze([
  [-1.7, -1.9], [1.7, -1.9], [-1.7, 1.9], [1.7, 1.9],
]);
const arred1 = v => Math.round(v * 10) / 10;

function normalizarNomeParte2(texto, padrao) {
  if (typeof texto !== 'string') return padrao;
  const limpo = texto.trim();
  if (!limpo) return padrao;
  const letras = Array.from(limpo).slice(0, 12).join('').trim();
  return letras || padrao;
}

function pertoDoViveiro(x, z) {
  if (Math.hypot(x - VIVEIRO.x, z - VIVEIRO.z) <= 4) return true;
  const cos = Math.cos(VIVEIRO.giro);
  const sin = Math.sin(VIVEIRO.giro);
  return BOIAS_VIVEIRO_LOCAIS.some(([lx, lz]) => {
    const bx = VIVEIRO.x + lx * cos + lz * sin;
    const bz = VIVEIRO.z - lx * sin + lz * cos;
    return Math.hypot(x - bx, z - bz) <= 4;
  });
}

export function posicaoHomeFilhoteParte2(especie) {
  if (especie === 'agua') return { x: PISCINA.x, z: PISCINA.z };
  if (especie === 'cristal') return { x: TUBO.x, z: TUBO.z };
  if (especie === 'gelo') return { x: CASINHA.x, z: CASINHA.z };
  if (especie === 'lua') return { x: NINHO_TARTARUGA.x, z: NINHO_TARTARUGA.z };
  return { x: PISCINA.x, z: PISCINA.z };
}

export const PONTO_DO_FRIO = Object.freeze({
  praia: PRAIA_DO_BERCARIO,
  norte: CAPIM_SECO,
  tubo: TUBO,
  sul: CASINHA,
});

export function periodoDoDiaFrio(hora = 12) {
  const h = ((hora % 24) + 24) % 24;
  return h >= 6 && h < 18 ? 'dia' : 'noite';
}

export function lugaresNecessariosFrio(nivel = 'aventura') {
  if (nivel === 'passeio') {
    return [
      { lugar: 'praia', hora: 'dia' },
      { lugar: 'sul', hora: 'dia' },
    ];
  }
  const saida = [];
  for (const l of LUGARES_DO_FRIO) {
    saida.push({ lugar: l.id, hora: 'dia' }, { lugar: l.id, hora: 'noite' });
  }
  return saida;
}

export function faltamMedidasFrio(medidas = [], nivel = 'aventura', horaAtual = null) {
  const feitas = new Set((medidas ?? []).map(m => `${m.lugar}:${m.hora}`));
  return lugaresNecessariosFrio(nivel).filter(
    req => !feitas.has(`${req.lugar}:${req.hora}`) && (horaAtual === null || req.hora === horaAtual),
  );
}

/** Estado atual do termômetro do frio para o HUD e falas (Cap. 6). */
export function leituraTermometroFrio(estado) {
  const il = estado?.ilhaNova;
  const p = estado?.posicao;
  const nivel = estado?.nivel ?? 'aventura';
  if (!parte1Completa(il) || !p) {
    return {
      ativo: false,
      temperatura: null,
      onde: 'vá a um dos lugares',
      lugarId: null,
      periodo: 'dia',
      todasMedidas: false,
      precisaPergunta: false,
      nivel,
    };
  }
  const p2 = obterParte2(il);
  const naIlha = Math.hypot(p.x - ILHA_MISTERIOSA.x, p.z - ILHA_MISTERIOSA.z) <= ILHA_MISTERIOSA.raio * 1.15;
  const montando = p2.capitulo === 6 && p2.etapa === 'montar' && Boolean(p2.dados?.montando);
  const emMedir = p2.capitulo === 6 && p2.etapa === 'medir' && estado?.companhia === 'gelo' && naIlha;
  const ativo = emMedir || montando;
  const periodo = periodoDoDiaFrio(estado?.relogio?.hora ?? 12);
  const todasMedidas = faltamMedidasFrio(p2.medidas ?? [], nivel).length === 0;
  const precisaPergunta = nivel === 'desafio' && todasMedidas && !p2.dados?.respondeuFrio;

  if (montando) {
    return {
      ativo: true,
      temperatura: TEMPERATURA_DA_CASINHA,
      onde: 'dentro da casinha',
      lugarId: 'sul',
      periodo,
      todasMedidas: true,
      precisaPergunta: false,
      nivel,
    };
  }

  let lugarAchado = null;
  if (emMedir) {
    for (const l of LUGARES_DO_FRIO) {
      const pt = PONTO_DO_FRIO[l.id];
      if (!pt) continue;
      const chaoPt = Math.max(0, alturaDoTerreno(pt.x, pt.z));
      if (Math.hypot(p.x - pt.x, p.z - pt.z) <= 10 && (p.y ?? 0) - chaoPt <= 8) {
        lugarAchado = l;
        break;
      }
    }
  }
  return {
    ativo,
    temperatura: lugarAchado ? lugarAchado[periodo] : null,
    onde: lugarAchado ? lugarAchado.nome : 'vá a um dos lugares',
    lugarId: lugarAchado ? lugarAchado.id : null,
    periodo,
    todasMedidas,
    precisaPergunta,
    nivel,
  };
}

/** Estado atual do profundímetro para o HUD e falas (Cap. 4). */
export function leituraProfundimetro(estado) {
  const il = estado?.ilhaNova;
  const p = estado?.posicao;
  const nivel = estado?.nivel ?? 'aventura';
  const faixa = FAIXA_DOS_CORAIS[nivel] ?? FAIXA_DOS_CORAIS.aventura;
  if (!parte1Completa(il) || !p) {
    return { ativo: false, profundidade: 0, nivel, faixa, zona: 'boa' };
  }
  const p2 = obterParte2(il);
  const naIlha = Math.hypot(p.x - ILHA_MISTERIOSA.x, p.z - ILHA_MISTERIOSA.z) <= ILHA_MISTERIOSA.raio * 1.15;
  const naAgua = p.modo === 'nadando' || p.modo === 'mergulho';
  const ativo = p2.capitulo === 4
    && p2.etapa === 'recife'
    && estado?.companhia === 'agua'
    && p2.dados?.carregando === 'coral'
    && naIlha
    && naAgua;
  const prof = arred1(profundidade(p.x, p.z));
  const zona = prof < faixa[0] ? 'rasa' : (prof > faixa[1] ? 'funda' : 'boa');
  return { ativo, profundidade: prof, nivel, faixa, zona };
}

/** Verdadeiro quando todos os 3 capítulos da Parte 1 foram concluídos (`4/esperar`). */
export function parte1Completa(ilhaNova) {
  return Boolean(
    ilhaNova?.aberta
    && (ilhaNova.fase ?? 0) >= 3
    && (ilhaNova.capitulo ?? 0) >= 4
    && ilhaNova.etapa === 'esperar',
  );
}

/** Devolve o bloco `parte2` normalizado para leitura (ou o estado vazio). */
export function obterParte2(ilhaNova) {
  return ilhaNova?.parte2 ?? criarEstadoParte2();
}

/** Verdadeiro quando os 4 capítulos da Parte 2 (4..7) estão em `feitos`. */
export function parte2Completa(ilhaNova) {
  const feitos = new Set(obterParte2(ilhaNova).feitos ?? []);
  return CAPITULOS_PARTE_2.every(c => feitos.has(c));
}

/** Menor capítulo da Parte 2 ainda não concluído (`4..7`), ou `null` se todos feitos. */
export function menorCapituloFaltando(parte2) {
  const feitos = new Set(parte2?.feitos ?? []);
  return CAPITULOS_PARTE_2.find(c => !feitos.has(c)) ?? null;
}

/** Normaliza `ilhaNova.parte2` (seção 3.2): tipos, faixas, sem duplicatas, e migração do vazio. */
export function normalizarParte2(bruto, {
  limparDadosAmigo = d => (d && typeof d === 'object' && !Array.isArray(d) ? d : {}),
} = {}) {
  const base = criarEstadoParte2();
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) {
    return base;
  }

  const feitos = [];
  const feitosSet = new Set();
  if (Array.isArray(bruto.feitos)) {
    for (const c of bruto.feitos) {
      if (CAPITULOS_SET.has(c) && !feitosSet.has(c)) {
        feitosSet.add(c);
        feitos.push(c);
      }
    }
  }

  const marcas = [];
  const marcasSet = new Set();
  if (Array.isArray(bruto.marcas)) {
    for (const m of bruto.marcas) {
      if (MARCAS_SET.has(m) && !marcasSet.has(m)) {
        marcasSet.add(m);
        marcas.push(m);
      }
    }
  }

  const capValido = CAPITULOS_SET.has(bruto.capitulo) && !feitosSet.has(bruto.capitulo)
    ? bruto.capitulo
    : null;
  const etapasCap = capValido !== null ? ETAPAS_PARTE_2[capValido] : null;
  const etapa = etapasCap
    ? (etapasCap.includes(bruto.etapa) ? bruto.etapa : etapasCap[0])
    : null;

  const recife = [];
  const recifeSet = new Set();
  if (Array.isArray(bruto.recife)) {
    for (const idx of bruto.recife) {
      if (Number.isInteger(idx) && idx >= 0 && idx < PROFUNDIDADES_DAS_PEDRAS.length && !recifeSet.has(idx)) {
        recifeSet.add(idx);
        recife.push(idx);
      }
    }
  }

  const medidas = [];
  const medidasChaves = new Set();
  if (Array.isArray(bruto.medidas)) {
    for (const item of bruto.medidas) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      if (!LUGARES_FRIO_SET.has(item.lugar)) continue;
      if (item.hora !== 'dia' && item.hora !== 'noite') continue;
      if (typeof item.c !== 'number' || !Number.isFinite(item.c)) continue;
      const chave = `${item.lugar}:${item.hora}`;
      if (medidasChaves.has(chave)) continue;
      medidasChaves.add(chave);
      medidas.push({ lugar: item.lugar, hora: item.hora, c: Math.round(item.c) });
    }
  }

  let ninho = null;
  if (bruto.ninho && typeof bruto.ninho === 'object' && !Array.isArray(bruto.ninho)) {
    if (typeof bruto.ninho.dia === 'number' && Number.isFinite(bruto.ninho.dia)) {
      ninho = { dia: Math.min(9999, Math.max(1, Math.floor(bruto.ninho.dia))) };
    }
  }

  const dados = limparDadosAmigo(bruto.dados);
  if (bruto.dados?.pausados && typeof bruto.dados.pausados === 'object' && !Array.isArray(bruto.dados.pausados)) {
    const pausados = {};
    for (const capNum of CAPITULOS_PARTE_2) {
      if (feitosSet.has(capNum)) continue;
      const brutoPausado = bruto.dados.pausados[capNum] ?? bruto.dados.pausados[String(capNum)];
      if (!brutoPausado || typeof brutoPausado !== 'object' || Array.isArray(brutoPausado)) continue;
      const etapasP = ETAPAS_PARTE_2[capNum];
      pausados[capNum] = {
        etapa: etapasP.includes(brutoPausado.etapa) ? brutoPausado.etapa : etapasP[0],
        dados: limparDadosAmigo(brutoPausado.dados),
      };
    }
    if (Object.keys(pausados).length > 0) dados.pausados = pausados;
    else delete dados.pausados;
  } else {
    delete dados.pausados;
  }

  return {
    capitulo: capValido,
    etapa,
    feitos,
    marcas,
    dados,
    recife,
    medidas,
    ninho,
  };
}

/**
 * Se outro capítulo da Parte 2 estiver aberto e ela chamar o amigo de um capítulo diferente
 * (ainda não concluído), devolve `{ capituloAtual, novoCapitulo, pergunta }`; senão `null`.
 */
export function precisaConfirmarTrocaParte2(estado, amigoId) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return null;
  const novoCap = CAPITULO_DO_AMIGO[amigoId];
  if (!novoCap) return null;
  const p2 = obterParte2(il);
  if ((p2.feitos ?? []).includes(novoCap)) return null;
  if (p2.capitulo === null || p2.capitulo === novoCap) return null;
  const nomeAtual = NOME_CAPITULO_TROCA[p2.capitulo] ?? `o capítulo ${p2.capitulo}`;
  return {
    capituloAtual: p2.capitulo,
    novoCapitulo: novoCap,
    pergunta: `Quer deixar ${nomeAtual} para depois?`,
  };
}

/**
 * Ao escolher “Voar comigo” no Santuário durante a Parte 2 (seção 3.3):
 * - amigo da Parte 2 ainda não concluído abre o capítulo dele em `voar` (ou retoma o pausado);
 * - amigo de capítulo já feito ou da Parte 1 não altera o capítulo aberto (ela só passeia).
 */
export function escolherAmigoParte2(estado, amigoId) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return estado;
  const novoCap = CAPITULO_DO_AMIGO[amigoId];
  if (!novoCap) return estado;
  const p2 = obterParte2(il);
  if ((p2.feitos ?? []).includes(novoCap) || p2.capitulo === novoCap) return estado;

  const pausados = { ...(p2.dados?.pausados ?? {}) };
  if (p2.capitulo !== null) {
    const dadosAnteriores = { ...(p2.dados ?? {}) };
    delete dadosAnteriores.pausados;
    pausados[p2.capitulo] = {
      etapa: p2.etapa ?? ETAPAS_PARTE_2[p2.capitulo][0],
      dados: dadosAnteriores,
    };
  }

  let etapa = 'voar';
  let dados = {};
  if (pausados[novoCap]) {
    const retomado = pausados[novoCap];
    const etapas = ETAPAS_PARTE_2[novoCap];
    etapa = etapas.includes(retomado.etapa) ? retomado.etapa : 'voar';
    dados = { ...(retomado.dados ?? {}) };
    delete pausados[novoCap];
  }
  if (Object.keys(pausados).length > 0) {
    dados = { ...dados, pausados };
  }

  return {
    ...estado,
    ilhaNova: {
      ...il,
      parte2: {
        ...p2,
        capitulo: novoCap,
        etapa,
        dados,
      },
    },
  };
}

export function responderPerguntaSol(estado, resposta) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return { estado, eventos: [] };
  const p2 = obterParte2(il);
  if (p2.capitulo !== 5 || p2.etapa !== 'pergunta') return { estado, eventos: [] };
  const coruja = ENTRADA_POR_ID.coruja ?? { id: 'coruja', nome: 'Coruja', figura: 'coruja' };
  if (resposta === 'sol') {
    const proximo = {
      ...estado,
      ilhaNova: {
        ...il,
        parte2: {
          ...p2,
          etapa: 'cadeia',
          dados: {
            ...(p2.dados ?? {}),
            cadeia: ['sol', 'capim'],
            cadeiaDesafio: ['sol', 'flor'],
            bichosNaIlha: p2.dados?.bichosNaIlha ?? [],
            seguindo: null,
            ultimoBicho: 'capim',
            erroPergunta: false,
          },
        },
      },
    };
    return {
      estado: proximo,
      eventos: [
        { tipo: 'falaIlha', texto: FALAS_PARTE_2.cap5PerguntaCerta, falante: coruja },
        { tipo: 'som', som: 'descoberta' },
        { tipo: 'abrirCadeia' },
        { tipo: 'salvar' },
      ],
    };
  }
  const proximo = {
    ...estado,
    ilhaNova: {
      ...il,
      parte2: {
        ...p2,
        dados: { ...(p2.dados ?? {}), erroPergunta: true },
      },
    },
  };
  return {
    estado: proximo,
    eventos: [
      { tipo: 'falaIlha', texto: FALAS_PARTE_2.cap5PerguntaErrada, falante: coruja, chave: 'pergunta-sol', duracao: 0 },
      { tipo: 'som', som: 'erro' },
    ],
  };
}

export function responderPerguntaFrio(estado, lugarId) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return { estado, eventos: [] };
  const p2 = obterParte2(il);
  if (p2.capitulo !== 6 || p2.etapa !== 'medir' || !p2.dados?.perguntaFrio) return { estado, eventos: [] };
  const gelo = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.gelo];
  if (lugarId === 'sul') {
    return {
      estado: {
        ...estado,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            etapa: 'palha',
            dados: {
              ...(p2.dados ?? {}),
              palha: 0,
              faltam: 2,
              perguntaFrio: false,
              respondeuFrio: true,
              erroFrio: false,
            },
          },
        },
      },
      eventos: [
        { tipo: 'descartarFala', chave: 'termometro' },
        { tipo: 'falaIlha', texto: FALAS_PARTE_2.cap6MaisFrioCerto, falante: gelo },
        { tipo: 'som', som: 'descoberta' },
        { tipo: 'salvar' },
      ],
    };
  }
  return {
    estado: {
      ...estado,
      ilhaNova: {
        ...il,
        parte2: {
          ...p2,
          dados: { ...(p2.dados ?? {}), erroFrio: true },
        },
      },
    },
    eventos: [
      { tipo: 'falaIlha', texto: FALAS_PARTE_2.cap6MaisFrioErrado, falante: gelo, chave: 'pergunta-frio', duracao: 0 },
      { tipo: 'som', som: 'erro' },
    ],
  };
}

export function diaDaProximaLuaCheia(hoje = 1) {
  const h = Math.max(1, Math.floor(hoje));
  return proximaLuaCheia(h + 1);
}

export function opcoesLuaCheia(hoje = 12) {
  const h = Math.max(1, Math.floor(hoje));
  const certa = diaDaProximaLuaCheia(h);
  const cand = [certa - 3, certa, certa + 4];
  if (cand[0] <= h) cand[0] = certa + 2;
  return [...new Set(cand)].sort((a, b) => a - b);
}

export function responderPerguntaLua(estado, diaEscolhido) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return { estado, eventos: [] };
  const p2 = obterParte2(il);
  if (p2.capitulo !== 7 || p2.etapa !== 'pergunta') return { estado, eventos: [] };

  const hoje = Math.max(1, Math.floor(estado.relogio?.dia ?? 1));
  const certa = diaDaProximaLuaCheia(hoje);
  const falanteLua = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.lua];
  if (Number(diaEscolhido) === certa) {
    return {
      estado: {
        ...estado,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            etapa: 'dormir',
            dados: {
              ...(p2.dados ?? {}),
              diaLuaCheia: certa,
              erroLua: false,
            },
          },
        },
      },
      eventos: [
        { tipo: 'descartarFala', chave: 'pergunta-lua' },
        { tipo: 'som', som: 'acerto' },
        { tipo: 'salvar' },
      ],
    };
  }
  return {
    estado: {
      ...estado,
      ilhaNova: {
        ...il,
        parte2: {
          ...p2,
          dados: { ...(p2.dados ?? {}), erroLua: true },
        },
      },
    },
    eventos: [
      { tipo: 'falaIlha', texto: FALAS_PARTE_2.cap7PerguntaErrada, falante: falanteLua, chave: 'pergunta-lua', duracao: 0 },
      { tipo: 'som', som: 'erro' },
    ],
  };
}

export function ehDormirLuaCheia(ilhaNova) {
  if (!parte1Completa(ilhaNova)) return false;
  const p2 = obterParte2(ilhaNova);
  return p2.capitulo === 7 && p2.etapa === 'dormir';
}

export function rotuloDormirParte2(ilhaNova) {
  return ehDormirLuaCheia(ilhaNova) ? 'Dormir até a noite da Lua cheia' : '';
}

function lugarNaPraiaDoNinho() {
  const ang = ((NINHO_TARTARUGA.rumoDoMar + 150) * Math.PI) / 180;
  const x = NINHO_TARTARUGA.x + Math.cos(ang) * 5;
  const z = NINHO_TARTARUGA.z + Math.sin(ang) * 5;
  const marAng = (NINHO_TARTARUGA.rumoDoMar * Math.PI) / 180;
  const mx = NINHO_TARTARUGA.x + Math.cos(marAng) * 20;
  const mz = NINHO_TARTARUGA.z + Math.sin(marAng) * 20;
  const direcao = (((Math.atan2(mx - x, -(mz - z)) * 180) / Math.PI) + 360) % 360;
  return {
    x: arred1(x),
    y: Math.max(0, alturaDoTerreno(x, z)),
    z: arred1(z),
    direcao,
    modo: 'chao',
  };
}

function criarTartaruguinhasIniciais() {
  return Array.from({ length: 10 }, (_, id) => {
    const a = id * 2.3;
    const r = 0.25 + (id % 3) * 0.2;
    return {
      id,
      x: arred1(NINHO_TARTARUGA.x + Math.cos(a) * r),
      z: arred1(NINHO_TARTARUGA.z + Math.sin(a) * r),
      rumo: NINHO_TARTARUGA.rumoDoMar,
      saiEm: Math.round(id * 0.9 * 10) / 10,
      ativa: id === 0,
      noMar: false,
    };
  });
}

export function dormirAteLuaCheia(estado, dormirFn) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return estado;
  const p2 = obterParte2(il);
  let alvoDia = p2.dados?.diaLuaCheia ?? diaDaProximaLuaCheia(estado.relogio?.dia ?? 1);
  const diaAgora = Math.max(1, Math.floor(estado.relogio?.dia ?? 1));
  // Se ela ficou acordada até o dia respondido passar, o sono vai até a próxima Lua cheia.
  if (diaAgora > alvoDia) alvoDia = proximaLuaCheia(diaAgora);
  let cur = estado;
  for (let i = 0; i < 32; i += 1) {
    const dAtual = cur.relogio?.dia ?? 1;
    const hAtual = cur.relogio?.hora ?? 9;
    if (dAtual > alvoDia || (dAtual === alvoDia && hAtual >= 19)) break;
    const res = dormirFn ? dormirFn(cur) : null;
    if (!res?.estado) break;
    cur = res.estado;
  }
  const diaFinal = Math.max(alvoDia, cur.relogio?.dia ?? alvoDia);
  const horaCur = cur.relogio?.hora ?? 0;
  const ilCur = cur.ilhaNova ?? il;
  const p2Cur = obterParte2(ilCur);
  return {
    ...cur,
    // Nunca volta o relógio: se já passou das 19h30 do dia certo, fica a hora de agora.
    relogio: { dia: diaFinal, hora: diaFinal === cur.relogio?.dia && horaCur > 19.5 ? horaCur : 19.5 },
    // Espalha a posição de antes: o passo() precisa de vy, velocidade e o resto (sem eles, y vira NaN no voo).
    posicao: { ...(cur.posicao ?? {}), ...lugarNaPraiaDoNinho(), velocidade: 0, vy: 0 },
    companhia: 'lua',
    ilhaNova: {
      ...ilCur,
      parte2: {
        ...p2Cur,
        etapa: 'noite',
        dados: {
          ...(p2Cur.dados ?? {}),
          diaLuaCheia: diaFinal,
          luzAcesa: false,
          ultimaLuz: null,
          avisouSemLuz: false,
          tempoSemLuz: 0,
          tempoNoite: 0,
          todasNoMar: false,
          tartaruguinhas: criarTartaruguinhasIniciais(),
        },
      },
    },
  };
}

export function tratarAcaoHudParte2(estado, tipo, valor) {
  if (tipo === 'pergunta-sol') return responderPerguntaSol(estado, valor);
  if (tipo === 'pergunta-frio') return responderPerguntaFrio(estado, valor);
  if (tipo === 'pergunta-lua') return responderPerguntaLua(estado, valor);
  return { estado, eventos: [] };
}

export function marcarQuemComeQuemVisto(estado) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return { estado, eventos: [] };
  const p2 = obterParte2(il);
  if (p2.capitulo !== 5 || p2.etapa !== 'cadeia') return { estado, eventos: [] };
  return {
    estado: {
      ...estado,
      ilhaNova: {
        ...il,
        parte2: { ...p2, etapa: 'cantar' },
      },
    },
    eventos: [{ tipo: 'salvar' }],
  };
}

/** Atualiza o andamento por quadro dos capítulos 4 a 7 (seções 3.3 a 3.8). */
export function atualizarParte2(estado, _entrada = {}, dt = 0, contexto = {}) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il) || estado?.etapa !== 'jogando' || parte2Completa(il)) {
    return { estado, eventos: [] };
  }
  const p2 = obterParte2(il);
  if (p2.capitulo === null) {
    return { estado, eventos: [] };
  }
  const amigoCap = AMIGO_DA_PARTE_2[p2.capitulo];
  if (!ETAPAS_SEM_AMIGO.has(p2.etapa) && (!amigoCap || estado.companhia !== amigoCap)) {
    return { estado, eventos: [] };
  }

  const p = estado.posicao ?? { x: 0, y: 0, z: 0 };
  const naIlha = Math.hypot(p.x - ILHA_MISTERIOSA.x, p.z - ILHA_MISTERIOSA.z) <= ILHA_MISTERIOSA.raio * 1.15;
  const nivel = estado.nivel ?? 'aventura';
  const dia = Math.max(1, Math.floor(estado.relogio?.dia ?? 1));
  const eventos = [];
  let proximo = estado;

  if ((p2.capitulo === 5 || estado.companhia === 'cristal') && !proximo.caderno?.['tubo-de-lava']) {
    if (Math.hypot(p.x - TUBO.x, p.z - TUBO.z) <= 15 && (p.y ?? 0) <= TUBO.y + 12) {
      const resT = descobrir(proximo, 'tubo-de-lava', { dia, quadrado: quadradoDe(TUBO.x, TUBO.z) });
      if (resT.nova) {
        proximo = resT.estado;
        eventos.push({ tipo: 'descoberta', id: 'tubo-de-lava', entrada: resT.entrada });
      }
      if (estado.companhia === 'cristal') {
        eventos.push({
          tipo: 'falaIlha',
          texto: FALAS_PARTE_2.cap5Tubo,
          falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.cristal],
        });
      }
      eventos.push({ tipo: 'salvar' });
    }
  }

  if (p2.etapa === 'voar' && naIlha) {
    const proxEtapa = PRIMEIRA_ETAPA_NA_ILHA[p2.capitulo];
    const dados = { ...(p2.dados ?? {}) };
    if (p2.capitulo === 4) {
      const meta = MUDAS_DE_CORAL[nivel] ?? MUDAS_DE_CORAL.aventura;
      dados.faltam = Math.max(1, meta - (p2.recife?.length ?? 0));
      eventos.push({
        tipo: 'falaIlha',
        texto: FALAS_PARTE_2.cap4Chegar,
        falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.agua],
      });
    } else if (p2.capitulo === 5) {
      dados.cadeia = dados.cadeia ?? ['sol', 'capim'];
      dados.cadeiaDesafio = dados.cadeiaDesafio ?? ['sol', 'flor'];
      dados.bichosNaIlha = dados.bichosNaIlha ?? [];
      dados.seguindo = null;
      dados.ultimoBicho = dados.ultimoBicho ?? 'capim';
      dados.erroPergunta = false;
    } else if (p2.capitulo === 6) {
      dados.erroFrio = false;
      dados.respondeuFrio = Boolean(dados.respondeuFrio);
      dados.perguntaFrio = nivel === 'desafio'
        && faltamMedidasFrio(p2.medidas ?? [], nivel).length === 0
        && !dados.respondeuFrio;
      eventos.push({
        tipo: 'falaIlha',
        texto: FALAS_PARTE_2.cap6Chegar,
        falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.gelo],
      });
    }
    proximo = {
      ...proximo,
      ilhaNova: {
        ...proximo.ilhaNova,
        parte2: {
          ...p2,
          etapa: proxEtapa,
          dados,
        },
      },
    };
    eventos.push({ tipo: 'salvar' });
    return { estado: proximo, eventos };
  }

  // ---- Capítulo 4: profundímetro e piscina ----
  if (p2.capitulo === 4 && p2.etapa === 'recife') {
    const leit = leituraProfundimetro(proximo);
    const dados = p2.dados ?? {};
    if (leit.ativo) {
      const ult = dados.leituraProfPos;
      const moveu = !ult || Math.hypot(p.x - ult.x, p.z - ult.z) >= 3.5;
      if (moveu) {
        const difProf = Math.abs(leit.profundidade - (dados.ultimaProfLeitura ?? -99));
        let novosDados = { ...dados, leituraProfPos: { x: arred1(p.x), z: arred1(p.z) } };
        if (!ult || difProf >= 0.4 || dados.ultimaProfZona !== leit.zona) {
          novosDados = {
            ...novosDados,
            ultimaProfLeitura: leit.profundidade,
            ultimaProfZona: leit.zona,
          };
          const profTxt = leit.profundidade.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
          const texto = nivel === 'passeio' && leit.zona === 'boa'
            ? `${profTxt} m — boa profundidade para o coral!`
            : `${profTxt} m até o fundo.`;
          eventos.push({
            tipo: 'falaIlha',
            texto,
            falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.agua],
            chave: 'profundimetro',
            duracao: 0,
          });
        }
        proximo = {
          ...proximo,
          ilhaNova: { ...il, parte2: { ...p2, dados: novosDados } },
        };
      }
    } else if (dados.leituraProfPos) {
      const novosDados = { ...dados, leituraProfPos: null };
      proximo = {
        ...proximo,
        ilhaNova: { ...il, parte2: { ...p2, dados: novosDados } },
      };
    }
    return { estado: proximo, eventos };
  }

  if (p2.capitulo === 4 && p2.etapa === 'ver' && (p2.marcas ?? []).includes('recife')) {
    const dPiscina = Math.hypot(p.x - PISCINA.x, p.z - PISCINA.z);
    if (dPiscina <= 15 && (p.y ?? 0) <= 30) {
      const dia = Math.max(1, Math.floor(proximo.relogio?.dia ?? 1));
      const quad = quadradoDe(PISCINA.x, PISCINA.z);
      const ovosProntos = [...new Set([...(il.dados?.ovosProntos ?? []), 'agua'])];
      proximo = {
        ...proximo,
        // A cena do ovo é filmada de trás dela, em pé na grama, olhando a piscina (vista `piscina` da R2).
        posicao: { ...p, ...lugarDaElisNaPiscina(), velocidade: 0, vy: 0 },
        ilhaNova: {
          ...il,
          dados: { ...(il.dados ?? {}), ovosProntos },
          parte2: { ...p2, etapa: 'ovo' },
        },
      };
      const resD = descobrir(proximo, 'piscina-natural', { dia, quadrado: quad });
      if (resD.nova) {
        proximo = resD.estado;
        eventos.push({ tipo: 'descoberta', id: 'piscina-natural', entrada: resD.entrada });
      }
      eventos.push({
        tipo: 'falaIlha',
        texto: FALAS_PARTE_2.cap4Piscina,
        falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.agua],
      });
      eventos.push({ tipo: 'cenaIlha', cena: 'ovo-agua', especie: 'agua' });
      eventos.push({ tipo: 'salvar' });
    }
    return { estado: proximo, eventos };
  }

  // ---- Capítulo 5: seguir até o capinzal e ilha cantando ----
  if (p2.capitulo === 5 && p2.etapa === 'cantar' && p2.dados?.seguindo) {
    const seg = p2.dados.seguindo;
    const dtLimpo = Math.max(0, Math.min(0.25, dt || 0));
    const rad = ((p.direcao ?? 0) * Math.PI) / 180;
    const fx = Math.sin(rad);
    const fz = -Math.cos(rad);
    const falanteCristal = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.cristal];

    if (seg.indoEmbora) {
      const tNovo = (seg.t ?? 0) + dtLimpo;
      if (tNovo >= 4) {
        proximo = {
          ...proximo,
          ilhaNova: {
            ...proximo.ilhaNova,
            parte2: { ...p2, dados: { ...p2.dados, seguindo: null } },
          },
        };
        eventos.push({ tipo: 'salvar' });
        return { estado: proximo, eventos };
      }
      const ang = tNovo * 1.6;
      const distFora = 6 + tNovo * 8;
      const nx = CAPINZAL.x + Math.cos(ang) * distFora;
      const nz = CAPINZAL.z + Math.sin(ang) * distFora;
      const ny = Math.max(0.6, alturaDoTerreno(nx, nz) + (seg.bicho === 'gaviao' ? 6 : 1));
      proximo = {
        ...proximo,
        ilhaNova: {
          ...proximo.ilhaNova,
          parte2: {
            ...p2,
            dados: {
              ...p2.dados,
              seguindo: { ...seg, x: nx, y: ny, z: nz, nasCostas: false, t: tNovo },
            },
          },
        },
      };
      return { estado: proximo, eventos };
    }

    let nx;
    let ny;
    let nz;
    if (seg.nasCostas) {
      const alvoCostas = contexto.posCompanhia ?? {
        x: p.x - fx * 2.5,
        y: (p.y ?? 0) + 1.2,
        z: p.z - fz * 2.5,
      };
      nx = alvoCostas.x;
      ny = alvoCostas.y + 0.9;
      nz = alvoCostas.z;
    } else {
      const alvoX = p.x - fx * 6;
      const alvoZ = p.z - fz * 6;
      const dx = alvoX - seg.x;
      const dz = alvoZ - seg.z;
      const dAlvo = Math.hypot(dx, dz);
      const velBicho = Math.max(42, Math.abs(p.velocidade ?? 30) * 1.35 + 8);
      const passo = dAlvo > 1e-3 ? Math.min(dAlvo, velBicho * dtLimpo) : 0;
      nx = dAlvo > 1e-3 ? seg.x + (dx / dAlvo) * passo : seg.x;
      nz = dAlvo > 1e-3 ? seg.z + (dz / dAlvo) * passo : seg.z;
      const dxJog = nx - p.x;
      const dzJog = nz - p.z;
      const dJog = Math.hypot(dxJog, dzJog);
      if (dJog > 18) {
        nx = p.x + (dxJog / dJog) * 18;
        nz = p.z + (dzJog / dJog) * 18;
      }
      const chaoSeg = Math.max(0, alturaDoTerreno(nx, nz));
      const yDesejado = Math.max(chaoSeg + 0.4, (p.y ?? chaoSeg) + (seg.bicho === 'gaviao' ? 3 : 0.6));
      ny = seg.y + (yDesejado - seg.y) * Math.min(1, Math.max(0.25, dtLimpo * 10));
      ny = Math.max(chaoSeg + 0.4, ny);
    }

    const alturaCap = Math.max(0, alturaDoTerreno(CAPINZAL.x, CAPINZAL.z));
    if (chegouNoCapinzal(p, seg.bicho) && (p.y ?? 0) <= alturaCap + 45) {
      if (!bichoNaOrdemCap5(p2, seg.bicho)) {
        proximo = {
          ...proximo,
          ilhaNova: {
            ...proximo.ilhaNova,
            parte2: {
              ...p2,
              dados: {
                ...p2.dados,
                seguindo: { ...seg, x: nx, y: ny, z: nz, indoEmbora: true, nasCostas: false, t: 0 },
              },
            },
          },
        };
        eventos.push({
          tipo: 'falaIlha',
          texto: formatarFala(FALAS_PARTE_2.cap5OrdemErrada, { bicho: NOME_BICHO_CADEIA[seg.bicho] ?? seg.bicho }),
          falante: falanteCristal,
        });
        eventos.push({ tipo: 'som', som: 'erro' });
        eventos.push({ tipo: 'salvar' });
        return { estado: proximo, eventos };
      }

      const trazidos = [...(p2.dados.bichosNaIlha ?? []), seg.bicho];
      const cadeia = seg.bicho === 'beija-flor'
        ? (p2.dados.cadeia ?? ['sol', 'capim'])
        : [...(p2.dados.cadeia ?? ['sol', 'capim']), seg.bicho];
      const cadeiaDesafio = seg.bicho === 'beija-flor'
        ? [...(p2.dados.cadeiaDesafio ?? ['sol', 'flor']), 'beija-flor']
        : (p2.dados.cadeiaDesafio ?? ['sol', 'flor']);
      const dadosAtualizados = {
        ...p2.dados,
        bichosNaIlha: trazidos,
        cadeia,
        cadeiaDesafio,
        ultimoBicho: seg.bicho,
        seguindo: null,
      };
      const terminou = proximoBichoDaCadeia({ ...p2, dados: dadosAtualizados }, nivel) === null;
      const marcas = terminou && !(p2.marcas ?? []).includes('cadeia')
        ? [...(p2.marcas ?? []), 'cadeia']
        : (p2.marcas ?? []);
      const ovosProntos = terminou
        ? [...new Set([...(proximo.ilhaNova.dados?.ovosProntos ?? []), 'cristal'])]
        : (proximo.ilhaNova.dados?.ovosProntos ?? []);

      proximo = {
        ...proximo,
        ilhaNova: {
          ...proximo.ilhaNova,
          dados: { ...(proximo.ilhaNova.dados ?? {}), ovosProntos },
          parte2: {
            ...p2,
            etapa: terminou ? 'ovo' : 'cantar',
            marcas,
            dados: dadosAtualizados,
          },
        },
      };

      if (seg.bicho === 'gafanhoto') {
        const resG = descobrir(proximo, 'gafanhoto', {
          dia,
          quadrado: quadradoDe(CASA_DOS_BICHOS.gafanhoto.x, CASA_DOS_BICHOS.gafanhoto.z),
        });
        if (resG.nova) {
          proximo = resG.estado;
          eventos.push({ tipo: 'descoberta', id: 'gafanhoto', entrada: resG.entrada });
        }
      }

      if (terminou) {
        const resQ = descobrir(proximo, 'quem-come-quem', { dia, quadrado: quadradoDe(CAPINZAL.x, CAPINZAL.z) });
        if (resQ.nova) {
          proximo = resQ.estado;
          eventos.push({ tipo: 'descoberta', id: 'quem-come-quem', entrada: resQ.entrada });
        }
        const resT = descobrir(proximo, 'tubo-de-lava', { dia, quadrado: quadradoDe(TUBO.x, TUBO.z) });
        if (resT.nova) {
          proximo = resT.estado;
          eventos.push({ tipo: 'descoberta', id: 'tubo-de-lava', entrada: resT.entrada });
        }
        eventos.push({ tipo: 'falaIlha', texto: FALAS_PARTE_2.cap5IlhaCanta, falante: falanteCristal });
        eventos.push({ tipo: 'ilhaCanta' });
        eventos.push({ tipo: 'cenaIlha', cena: 'ovo-cristal', especie: 'cristal' });
      } else {
        eventos.push({ tipo: 'som', som: 'descoberta' });
      }
      eventos.push({ tipo: 'salvar' });
      return { estado: proximo, eventos };
    }

    proximo = {
      ...proximo,
      ilhaNova: {
        ...proximo.ilhaNova,
        parte2: {
          ...p2,
          dados: {
            ...p2.dados,
            seguindo: { ...seg, x: nx, y: ny, z: nz },
          },
        },
      },
    };
    return { estado: proximo, eventos };
  }

  // ---- Capítulo 6: termômetro do frio ----
  if (p2.capitulo === 6 && p2.etapa === 'medir') {
    const leit = leituraTermometroFrio(proximo);
    const dados = p2.dados ?? {};
    if (leit.ativo && !leit.precisaPergunta) {
      const chaveAtual = `${leit.lugarId ?? 'fora'}:${leit.periodo}:${leit.temperatura ?? 'x'}`;
      if (dados.ultimaLeituraFrio !== chaveAtual) {
        const texto = leit.temperatura !== null
          ? `${leit.temperatura} °C ${leit.onde}.`
          : 'Vá a um dos lugares para medir o frio.';
        eventos.push({
          tipo: 'falaIlha',
          texto,
          falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.gelo],
          chave: 'termometro',
          duracao: 0,
        });
        proximo = {
          ...proximo,
          ilhaNova: {
            ...il,
            parte2: { ...p2, dados: { ...dados, ultimaLeituraFrio: chaveAtual } },
          },
        };
      }
    } else if (dados.ultimaLeituraFrio) {
      proximo = {
        ...proximo,
        ilhaNova: {
          ...il,
          parte2: { ...p2, dados: { ...dados, ultimaLeituraFrio: null } },
        },
      };
    }
    return { estado: proximo, eventos };
  }

  // ---- Capítulo 7: tartaruga seguindo ----
  if (p2.capitulo === 7 && p2.etapa === 'botar' && !p2.dados?.botando) {
    const dSec = Math.min(0.25, Math.max(0, dt || 0));
    const tart = p2.dados?.tartaruga ?? { x: TARTARUGA_DA_LAGOA.x, z: TARTARUGA_DA_LAGOA.z, rumo: 0, esperando: false };
    const distP = Math.hypot(p.x - tart.x, p.z - tart.z);
    const pertoDoNinhoJogador = Math.hypot(p.x - NINHO_TARTARUGA.x, p.z - NINHO_TARTARUGA.z) <= 20 && (p.y ?? 0) <= 2.5;
    // Voando baixo por cima do mar ela também guia a tartaruga (decisão do Diego, 2026-12-15): nadar leva 3,5 min.
    const voandoBaixo = p.modo === 'voo' && (p.y ?? 0) <= ALTURA_VOO_BAIXO_TARTARUGA
      && alturaDoTerreno(p.x, p.z) < -0.2;
    const naAgua = p.modo === 'nadando' || p.modo === 'mergulho' || voandoBaixo || pertoDoNinhoJogador;
    if (!naAgua || distP > 80) {
      if (!tart.esperando) {
        proximo = {
          ...proximo,
          ilhaNova: {
            ...il,
            parte2: { ...p2, dados: { ...(p2.dados ?? {}), tartaruga: { ...tart, esperando: true } } },
          },
        };
      }
      return { estado: proximo, eventos };
    }
    const angMar = (NINHO_TARTARUGA.rumoDoMar * Math.PI) / 180;
    const radP = ((p.direcao ?? 0) * Math.PI) / 180;
    const alvoX = pertoDoNinhoJogador
      ? NINHO_TARTARUGA.x + Math.cos(angMar) * 6
      : p.x - Math.sin(radP) * 3;
    const alvoZ = pertoDoNinhoJogador
      ? NINHO_TARTARUGA.z + Math.sin(angMar) * 6
      : p.z + Math.cos(radP) * 3;
    const dx = alvoX - tart.x;
    const dz = alvoZ - tart.z;
    const dAlvo = Math.hypot(dx, dz);
    let nx = tart.x;
    let nz = tart.z;
    let rumo = tart.rumo ?? 0;
    if (dAlvo > 0.25 && dSec > 0) {
      const baseAng = Math.atan2(dx, dz);
      // Nada a 15 m/s; com ela voando baixo, acompanha a velocidade dela (até 34 m/s).
      const velTart = Math.min(34, Math.max(15, Math.abs(p.velocidade ?? 0) + 4));
      const passoMax = Math.min(dAlvo, velTart * dSec);
      const desvios = [0, 0.55, -0.55, 1.05, -1.05, 1.5, -1.5];
      for (const dev of desvios) {
        const a = baseAng + dev;
        const cx = tart.x + Math.sin(a) * passoMax;
        const cz = tart.z + Math.cos(a) * passoMax;
        if (alturaDoTerreno(cx, cz) < -0.2) {
          nx = cx;
          nz = cz;
          rumo = a;
          break;
        }
      }
    }
    const esperando = false;
    if (Math.hypot(nx - NINHO_TARTARUGA.x, nz - NINHO_TARTARUGA.z) <= 12) {
      const falanteLua = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.lua];
      proximo = {
        ...proximo,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            ninho: { dia },
            dados: {
              ...(p2.dados ?? {}),
              tartaruga: { x: arred1(nx), z: arred1(nz), rumo, esperando },
              botando: true,
            },
          },
        },
      };
      const resN = descobrir(proximo, 'ninho-de-tartaruga', { dia, quadrado: quadradoDe(NINHO_TARTARUGA.x, NINHO_TARTARUGA.z) });
      if (resN.nova) {
        proximo = resN.estado;
        eventos.push({ tipo: 'descoberta', id: 'ninho-de-tartaruga', entrada: resN.entrada });
      }
      eventos.push({ tipo: 'falaIlha', texto: FALAS_PARTE_2.cap7Botar, falante: falanteLua });
      eventos.push({ tipo: 'cenaIlha', cena: 'tartaruga-botar' });
      eventos.push({ tipo: 'salvar' });
      return { estado: proximo, eventos };
    }
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        parte2: {
          ...p2,
          dados: { ...(p2.dados ?? {}), tartaruga: { x: nx, z: nz, rumo, esperando } },
        },
      },
    };
    return { estado: proximo, eventos };
  }

  // ---- Capítulo 7: tartaruguinhas e Luz da lua ----
  if (p2.capitulo === 7 && p2.etapa === 'noite' && !p2.dados?.todasNoMar) {
    const dSec = Math.min(0.25, Math.max(0, dt || 0));
    const dados = p2.dados ?? {};
    const lista = Array.isArray(dados.tartaruguinhas) && dados.tartaruguinhas.length === 10
      ? dados.tartaruguinhas
      : criarTartaruguinhasIniciais();
    const tempoNoite = (dados.tempoNoite ?? 0) + dSec;
    const distNinho = Math.hypot(p.x - NINHO_TARTARUGA.x, p.z - NINHO_TARTARUGA.z);
    const luzEfetiva = Boolean(dados.luzAcesa) && distNinho <= 25 && (p.y ?? 0) <= 15 && alturaDoTerreno(p.x, p.z) < -0.05;
    let tempoSemLuz = luzEfetiva ? 0 : (dados.tempoSemLuz ?? 0) + dSec;
    let avisouSemLuz = Boolean(dados.avisouSemLuz);
    const falanteLua = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.lua];
    if (!luzEfetiva && !avisouSemLuz && tempoSemLuz >= 6) {
      avisouSemLuz = true;
      eventos.push({ tipo: 'falaIlha', texto: FALAS_PARTE_2.cap7SemLuz, falante: falanteLua });
    }

    const angMar = (NINHO_TARTARUGA.rumoDoMar * Math.PI) / 180;
    const dirMarY = Math.atan2(Math.cos(angMar), Math.sin(angMar));
    // O mar fica claro onde a Luz passou: depois de acesa, elas seguem o último ponto que ela iluminou,
    // mesmo quando ela passa voando e se afasta (voando não dá para ficar parada em cima do mar).
    const ultimaLuz = luzEfetiva
      ? { x: arred1(p.x), z: arred1(p.z) }
      : (dados.luzAcesa ? (dados.ultimaLuz ?? null) : null);
    let marAlvoX = 0;
    let marAlvoZ = 0;
    if (ultimaLuz) {
      // O alvo passa 8 m do ponto claro, mar adentro: quem chega ao ponto na beira da água continua até o fundo.
      const lx = ultimaLuz.x - NINHO_TARTARUGA.x;
      const lz = ultimaLuz.z - NINHO_TARTARUGA.z;
      const ld = Math.hypot(lx, lz) || 1;
      marAlvoX = ultimaLuz.x + (lx / ld) * 8;
      marAlvoZ = ultimaLuz.z + (lz / ld) * 8;
    }

    const atualizadas = lista.map((t) => {
      if (t.noMar) return t;
      const ativa = tempoNoite >= (t.saiEm ?? 0);
      if (!ativa || dSec <= 0) return { ...t, ativa };
      if (ultimaLuz) {
        const dx = marAlvoX - t.x;
        const dz = marAlvoZ - t.z;
        const d = Math.hypot(dx, dz) || 1;
        const passo = Math.min(d, 1.2 * dSec);
        const nx = t.x + (dx / d) * passo;
        const nz = t.z + (dz / d) * passo;
        const rumo = Math.atan2(dx, dz);
        const noMar = alturaDoTerreno(nx, nz) <= -0.5;
        return { ...t, ativa: true, x: nx, z: nz, rumo, noMar };
      }
      // Sem a Luz: rondam devagar perto do ninho (sempre <= 2,2 m).
      const ang = tempoNoite * 0.9 + t.id * 1.4;
      const rad = 0.8 + (t.id % 3) * 0.45;
      const alvoX = NINHO_TARTARUGA.x + Math.cos(ang) * rad;
      const alvoZ = NINHO_TARTARUGA.z + Math.sin(ang) * rad;
      const dx = alvoX - t.x;
      const dz = alvoZ - t.z;
      const d = Math.hypot(dx, dz) || 1;
      const passo = Math.min(d, 0.7 * dSec);
      let nx = t.x + (dx / d) * passo;
      let nz = t.z + (dz / d) * passo;
      const dn = Math.hypot(nx - NINHO_TARTARUGA.x, nz - NINHO_TARTARUGA.z);
      if (dn > 2.2) {
        nx = NINHO_TARTARUGA.x + ((nx - NINHO_TARTARUGA.x) / dn) * 2.2;
        nz = NINHO_TARTARUGA.z + ((nz - NINHO_TARTARUGA.z) / dn) * 2.2;
      }
      if (alturaDoTerreno(nx, nz) <= -0.45) {
        return { ...t, ativa: true, rumo: dirMarY };
      }
      return { ...t, ativa: true, x: nx, z: nz, rumo: Math.atan2(dx, dz) };
    });

    const todasNoMar = atualizadas.every(t => t.noMar);
    if (todasNoMar) {
      const marcas = (p2.marcas ?? []).includes('tartarugas') ? (p2.marcas ?? []) : [...(p2.marcas ?? []), 'tartarugas'];
      const ovosProntos = [...new Set([...(il.dados?.ovosProntos ?? []), 'lua'])];
      proximo = {
        ...proximo,
        ilhaNova: {
          ...il,
          dados: { ...(il.dados ?? {}), ovosProntos },
          parte2: {
            ...p2,
            marcas,
            dados: {
              ...dados,
              tempoNoite,
              tempoSemLuz,
              avisouSemLuz,
              ultimaLuz,
              todasNoMar: true,
              tartaruguinhas: atualizadas,
            },
          },
        },
      };
      const resT = descobrir(proximo, 'tartaruguinhas', { dia, quadrado: quadradoDe(NINHO_TARTARUGA.x, NINHO_TARTARUGA.z) });
      if (resT.nova) {
        proximo = resT.estado;
        eventos.push({ tipo: 'descoberta', id: 'tartaruguinhas', entrada: resT.entrada });
      }
      eventos.push({ tipo: 'falaIlha', texto: FALAS_PARTE_2.cap7NoMar, falante: falanteLua });
      eventos.push({ tipo: 'cenaIlha', cena: 'ovo-lua', especie: 'lua' });
      eventos.push({ tipo: 'salvar' });
      return { estado: proximo, eventos };
    }

    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        parte2: {
          ...p2,
          dados: {
            ...dados,
            tempoNoite,
            tempoSemLuz,
            avisouSemLuz,
            ultimaLuz,
            tartaruguinhas: atualizadas,
          },
        },
      },
    };
    return { estado: proximo, eventos };
  }

  return { estado: proximo, eventos };
}

/** Ação da tecla E nos capítulos 4 a 7 (e brincar com os filhotes novos). */
export function acaoParte2Perto(estado, contexto = {}) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il) || estado?.etapa !== 'jogando') return null;
  const p = estado.posicao;
  if (!p) return null;
  const p2 = obterParte2(il);
  const dados = p2.dados ?? {};

  if (p2.capitulo === 4 && estado.companhia === 'agua') {
    if ((p2.etapa === 'viveiro' || p2.etapa === 'recife') && !dados.carregando) {
      if (pertoDoViveiro(p.x, p.z) && p.y <= 2.5 && p.y >= -6) {
        return { tipo: 'ilha', acao: 'pegar-muda-coral', rotulo: 'E: pegar uma muda de coral' };
      }
    }
    if (p2.etapa === 'recife' && dados.carregando === 'coral' && (p.modo === 'nadando' || p.modo === 'mergulho')) {
      const presas = new Set(p2.recife ?? []);
      const pedras = pedrasDoRecife();
      let melhorIdx = -1;
      let melhorDist = Infinity;
      for (let i = 0; i < pedras.length; i += 1) {
        if (presas.has(i)) continue;
        const d = Math.hypot(p.x - pedras[i].x, p.z - pedras[i].z);
        if (d <= 4 && d < melhorDist) {
          melhorDist = d;
          melhorIdx = i;
        }
      }
      if (melhorIdx >= 0) {
        return { tipo: 'ilha', acao: 'prender-muda-coral', indice: melhorIdx, rotulo: 'E: prender a muda de coral' };
      }
    }
  }

  if (p2.capitulo === 5 && p2.etapa === 'cantar' && estado.companhia === 'cristal'
    && (estado.poderes ?? []).includes('canto') && !dados.seguindo) {
    const nivel = estado.nivel ?? 'aventura';
    const ja = new Set(dados.bichosNaIlha ?? []);
    for (const bicho of bichosNecessariosCap5(nivel)) {
      if (ja.has(bicho)) continue;
      const casa = casaDoBichoParte2(bicho);
      const d = Math.hypot(p.x - casa.x, p.z - casa.z);
      if (d > 12) continue;
      const chaoCasa = Math.max(0, alturaDoTerreno(casa.x, casa.z));
      const alturaOk = bicho === 'gaviao'
        ? ((p.y ?? 0) >= 15 && (p.y ?? 0) <= 145)
        : ((p.y ?? 0) <= chaoCasa + 15);
      if (!alturaOk) continue;
      return {
        tipo: 'ilha',
        acao: 'chamar-bicho',
        bicho,
        rotulo: `E: cantar para o ${NOME_BICHO_CADEIA[bicho] ?? bicho}`,
      };
    }
  }

  if (p2.capitulo === 6 && estado.companhia === 'gelo') {
    if (p2.etapa === 'medir' && !dados.perguntaFrio) {
      const leit = leituraTermometroFrio(estado);
      if (leit.ativo && leit.lugarId) {
        const pt = PONTO_DO_FRIO[leit.lugarId];
        const chaoPt = Math.max(0, alturaDoTerreno(pt.x, pt.z));
        const jaAnotou = (p2.medidas ?? []).some(m => m.lugar === leit.lugarId && m.hora === leit.periodo);
        if (!jaAnotou && (p.y ?? 0) - chaoPt <= 6) {
          return {
            tipo: 'ilha',
            acao: 'anotar-frio',
            lugar: leit.lugarId,
            hora: leit.periodo,
            c: leit.temperatura,
            rotulo: 'E: anotar no termômetro',
          };
        }
      }
    }
    if (p2.etapa === 'palha') {
      if (!dados.carregando) {
        const chaoCapim = Math.max(0, alturaDoTerreno(CAPIM_SECO.x, CAPIM_SECO.z));
        if (Math.hypot(p.x - CAPIM_SECO.x, p.z - CAPIM_SECO.z) <= 7 && (p.y ?? 0) - chaoCapim <= 5) {
          return { tipo: 'ilha', acao: 'pegar-palha', rotulo: 'E: pegar um fardo de palha' };
        }
      } else if (dados.carregando === 'palha') {
        const chaoCas = Math.max(0, alturaDoTerreno(CASINHA.x, CASINHA.z));
        if (Math.hypot(p.x - CASINHA.x, p.z - CASINHA.z) <= 6 && (p.y ?? 0) - chaoCas <= 5) {
          return { tipo: 'ilha', acao: 'deixar-palha', rotulo: 'E: deixar a palha' };
        }
      }
    }
    if (p2.etapa === 'gelo') {
      if (!dados.carregando) {
        for (const b of BLOCOS_GELEIRA) {
          const chaoB = Math.max(0, alturaDoTerreno(b.x, b.z));
          if (Math.hypot(p.x - b.x, p.z - b.z) <= 6 && (p.y ?? 0) - chaoB <= 5) {
            return { tipo: 'ilha', acao: 'pegar-gelo', rotulo: 'E: pegar um bloco de gelo' };
          }
        }
      } else if (dados.carregando === 'gelo') {
        const chaoCas = Math.max(0, alturaDoTerreno(CASINHA.x, CASINHA.z));
        if (Math.hypot(p.x - CASINHA.x, p.z - CASINHA.z) <= 6 && (p.y ?? 0) - chaoCas <= 5) {
          return { tipo: 'ilha', acao: 'deixar-gelo', rotulo: 'E: colocar o gelo na casinha' };
        }
      }
    }
    if (p2.etapa === 'montar' && !dados.montando) {
      const chaoCas = Math.max(0, alturaDoTerreno(CASINHA.x, CASINHA.z));
      if (Math.hypot(p.x - CASINHA.x, p.z - CASINHA.z) <= 6 && (p.y ?? 0) - chaoCas <= 5) {
        return { tipo: 'ilha', acao: 'montar-casinha', rotulo: 'E: cobrir a casinha com palha' };
      }
    }
  }

  if (p2.capitulo === 7 && estado.companhia === 'lua') {
    if (p2.etapa === 'tartaruga') {
      const naAguaTart = p.modo === 'nadando' || (p.modo === 'mergulho' && (p.y ?? 0) >= -2);
      if (naAguaTart && Math.hypot(p.x - TARTARUGA_DA_LAGOA.x, p.z - TARTARUGA_DA_LAGOA.z) <= 6) {
        return { tipo: 'ilha', acao: 'chamar-tartaruga', rotulo: 'E: chamar a tartaruga' };
      }
    }
    if (p2.etapa === 'noite' && !dados.luzAcesa && !dados.todasNoMar) {
      if (Math.hypot(p.x - NINHO_TARTARUGA.x, p.z - NINHO_TARTARUGA.z) <= 80 && (p.y ?? 0) <= 25) {
        return { tipo: 'ilha', acao: 'acender-luz-lua', rotulo: 'E: acender a Luz da lua' };
      }
    }
  }

  for (const esp of ['agua', 'cristal', 'gelo', 'lua']) {
    const f = il.filhotes?.[esp];
    if (!f) continue;
    const posF = contexto.posFilhotes?.[esp] ?? posicaoHomeFilhoteParte2(esp);
    const chaoF = Math.max(0, alturaDoTerreno(posF.x, posF.z));
    if (Math.hypot(p.x - posF.x, p.z - posF.z) <= 5.5 && (p.y ?? 0) - chaoF <= 4) {
      return { tipo: 'ilha', acao: 'brincar-filhote', especie: esp, rotulo: `E: brincar com ${f.nome}` };
    }
  }

  return null;
}

/** Executa a ação da tecla E para os capítulos 4 a 7. */
export function executarAcaoParte2(estado, acao) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il) || !acao || acao.tipo !== 'ilha') return { estado, eventos: [] };
  const p2 = obterParte2(il);
  const nivel = estado.nivel ?? 'aventura';
  const dia = Math.max(1, Math.floor(estado.relogio?.dia ?? 1));
  const eventos = [];
  let proximo = estado;
  const falanteAgua = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.agua];

  if (acao.acao === 'pegar-muda-coral' && p2.capitulo === 4 && (p2.etapa === 'viveiro' || p2.etapa === 'recife')) {
    const meta = MUDAS_DE_CORAL[nivel] ?? MUDAS_DE_CORAL.aventura;
    const faltam = Math.max(1, meta - (p2.recife?.length ?? 0));
    const primeira = !p2.dados?.pegouPrimeiraMuda;
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        parte2: {
          ...p2,
          etapa: 'recife',
          dados: {
            ...(p2.dados ?? {}),
            carregando: 'coral',
            faltam,
            pegouPrimeiraMuda: true,
            leituraProfPos: null,
          },
        },
      },
    };
    if (primeira) {
      const resD = descobrir(proximo, 'viveiro-de-corais', { dia, quadrado: quadradoDe(VIVEIRO.x, VIVEIRO.z) });
      if (resD.nova) {
        proximo = resD.estado;
        eventos.push({ tipo: 'descoberta', id: 'viveiro-de-corais', entrada: resD.entrada });
      }
      eventos.push({ tipo: 'falaIlha', texto: FALAS_PARTE_2.cap4Muda1, falante: falanteAgua });
    }
    eventos.push({ tipo: 'pegarCoral' });
    eventos.push({ tipo: 'salvar' });
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'prender-muda-coral' && p2.capitulo === 4 && p2.etapa === 'recife' && p2.dados?.carregando === 'coral') {
    const pedras = pedrasDoRecife();
    const idx = acao.indice;
    const pedra = pedras[idx];
    if (!pedra || (p2.recife ?? []).includes(idx)) return { estado, eventos: [] };

    const prof = profundidade(pedra.x, pedra.z);
    const [min, max] = FAIXA_DOS_CORAIS[nivel] ?? FAIXA_DOS_CORAIS.aventura;
    if (prof < min) {
      eventos.push({
        tipo: 'falaIlha',
        texto: FALAS_PARTE_2.cap4Rasa,
        falante: falanteAgua,
        chave: 'profundimetro',
        duracao: 0,
      });
      eventos.push({ tipo: 'som', som: 'erro' });
      return { estado, eventos };
    }
    if (prof > max) {
      eventos.push({
        tipo: 'falaIlha',
        texto: FALAS_PARTE_2.cap4Funda,
        falante: falanteAgua,
        chave: 'profundimetro',
        duracao: 0,
      });
      eventos.push({ tipo: 'som', som: 'erro' });
      return { estado, eventos };
    }

    const novoRecife = [...(p2.recife ?? []), idx];
    const meta = MUDAS_DE_CORAL[nivel] ?? MUDAS_DE_CORAL.aventura;
    const faltam = Math.max(0, meta - novoRecife.length);
    const terminou = faltam <= 0;
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        parte2: {
          ...p2,
          etapa: terminou ? 'dormir' : 'recife',
          recife: novoRecife,
          dados: {
            ...(p2.dados ?? {}),
            carregando: null,
            faltam,
            leituraProfPos: null,
          },
        },
      },
    };
    eventos.push({
      tipo: 'prendeuCoral',
      indice: idx,
      pos: { x: pedra.x, y: alturaDoTerreno(pedra.x, pedra.z), z: pedra.z },
    });
    eventos.push({ tipo: 'falaIlha', texto: FALAS_PARTE_2.cap4Prender, falante: falanteAgua });
    if (terminou) {
      const resD = descobrir(proximo, 'recife-novo', { dia, quadrado: quadradoDe(pedra.x, pedra.z) });
      if (resD.nova) {
        proximo = resD.estado;
        eventos.push({ tipo: 'descoberta', id: 'recife-novo', entrada: resD.entrada });
      }
    }
    eventos.push({ tipo: 'salvar' });
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'chamar-bicho' && p2.capitulo === 5 && p2.etapa === 'cantar' && !p2.dados?.seguindo) {
    const bicho = acao.bicho;
    const casa = casaDoBichoParte2(bicho);
    const chaoCasa = Math.max(0, alturaDoTerreno(casa.x, casa.z));
    const yIni = bicho === 'gaviao' ? 108 : chaoCasa + 1.2;
    const nasCostas = bicho === 'calango';
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        parte2: {
          ...p2,
          dados: {
            ...(p2.dados ?? {}),
            seguindo: {
              bicho,
              x: casa.x,
              y: yIni,
              z: casa.z,
              nasCostas,
              indoEmbora: false,
              t: 0,
            },
          },
        },
      },
    };
    eventos.push({ tipo: 'sopro', poder: 'canto', alvo: { x: casa.x, y: yIni, z: casa.z } });
    if (nasCostas) {
      eventos.push({
        tipo: 'falaIlha',
        texto: FALAS_PARTE_2.cap5CalangoCostas,
        falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.cristal],
      });
    }
    eventos.push({ tipo: 'salvar' });
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'anotar-frio' && p2.capitulo === 6 && p2.etapa === 'medir') {
    const falanteGelo = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.gelo];
    const medidasAtuais = p2.medidas ?? [];
    const ja = medidasAtuais.some(m => m.lugar === acao.lugar && m.hora === acao.hora);
    const novasMedidas = ja
      ? medidasAtuais
      : [...medidasAtuais, { lugar: acao.lugar, hora: acao.hora, c: acao.c }];
    const falta = faltamMedidasFrio(novasMedidas, nivel);
    const completou = falta.length === 0;
    const perguntaFrio = completou && nivel === 'desafio';
    const proxEtapa = completou && nivel !== 'desafio' ? 'palha' : 'medir';
    const novosDados = {
      ...(p2.dados ?? {}),
      perguntaFrio,
      ultimaLeituraFrio: null,
      ...(proxEtapa === 'palha' ? { palha: 0, faltam: 2 } : {}),
    };
    if (acao.lugar === 'tubo' && !medidasAtuais.some(m => m.lugar === 'tubo')) {
      eventos.push({ tipo: 'falaIlha', texto: FALAS_PARTE_2.cap6Tubo, falante: falanteGelo });
    } else if (acao.lugar === 'sul' && !medidasAtuais.some(m => m.lugar === 'sul')) {
      eventos.push({ tipo: 'falaIlha', texto: FALAS_PARTE_2.cap6Sombra, falante: falanteGelo });
    }
    if (completou) eventos.push({ tipo: 'descartarFala', chave: 'termometro' });
    eventos.push({ tipo: 'som', som: completou ? 'descoberta' : 'acerto' });
    eventos.push({ tipo: 'salvar' });
    return {
      estado: {
        ...proximo,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            etapa: proxEtapa,
            medidas: novasMedidas,
            dados: novosDados,
          },
        },
      },
      eventos,
    };
  }

  if (acao.acao === 'pegar-palha' && p2.capitulo === 6 && p2.etapa === 'palha' && !p2.dados?.carregando) {
    eventos.push({ tipo: 'pegarFolhas' });
    eventos.push({ tipo: 'salvar' });
    return {
      estado: {
        ...proximo,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            dados: { ...(p2.dados ?? {}), carregando: 'palha' },
          },
        },
      },
      eventos,
    };
  }

  if (acao.acao === 'deixar-palha' && p2.capitulo === 6 && p2.etapa === 'palha' && p2.dados?.carregando === 'palha') {
    const palha = Math.min(2, (p2.dados?.palha ?? 0) + 1);
    const terminouPalha = palha >= 2;
    const metaGelo = BLOCOS_DA_CASINHA[nivel] ?? BLOCOS_DA_CASINHA.aventura;
    eventos.push({ tipo: 'som', som: terminouPalha ? 'descoberta' : 'acerto' });
    eventos.push({ tipo: 'salvar' });
    return {
      estado: {
        ...proximo,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            etapa: terminouPalha ? 'gelo' : 'palha',
            dados: {
              ...(p2.dados ?? {}),
              carregando: null,
              palha,
              ...(terminouPalha ? { entregues: 0, faltam: metaGelo } : { faltam: 2 - palha }),
            },
          },
        },
      },
      eventos,
    };
  }

  if (acao.acao === 'pegar-gelo' && p2.capitulo === 6 && p2.etapa === 'gelo' && !p2.dados?.carregando) {
    eventos.push({ tipo: 'som', som: 'acerto' });
    eventos.push({ tipo: 'salvar' });
    return {
      estado: {
        ...proximo,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            dados: { ...(p2.dados ?? {}), carregando: 'gelo' },
          },
        },
      },
      eventos,
    };
  }

  if (acao.acao === 'deixar-gelo' && p2.capitulo === 6 && p2.etapa === 'gelo' && p2.dados?.carregando === 'gelo') {
    const metaGelo = BLOCOS_DA_CASINHA[nivel] ?? BLOCOS_DA_CASINHA.aventura;
    const entregues = Math.min(metaGelo, (p2.dados?.entregues ?? 0) + 2);
    const faltam = Math.max(0, metaGelo - entregues);
    const terminouGelo = faltam <= 0;
    eventos.push({ tipo: 'som', som: terminouGelo ? 'descoberta' : 'acerto' });
    eventos.push({ tipo: 'salvar' });
    return {
      estado: {
        ...proximo,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            etapa: terminouGelo ? 'montar' : 'gelo',
            dados: {
              ...(p2.dados ?? {}),
              carregando: null,
              entregues,
              faltam,
              ovoNaCasinha: true,
            },
          },
        },
      },
      eventos,
    };
  }

  if (acao.acao === 'montar-casinha' && p2.capitulo === 6 && p2.etapa === 'montar' && !p2.dados?.montando) {
    const falanteGelo = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.gelo];
    const marcas = (p2.marcas ?? []).includes('casinha') ? (p2.marcas ?? []) : [...(p2.marcas ?? []), 'casinha'];
    const ovosProntos = [...new Set([...(il.dados?.ovosProntos ?? []), 'gelo'])];
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        dados: { ...(il.dados ?? {}), ovosProntos },
        parte2: {
          ...p2,
          marcas,
          dados: { ...(p2.dados ?? {}), montando: true },
        },
      },
    };
    const resC = descobrir(proximo, 'casinha-de-gelo', { dia, quadrado: quadradoDe(CASINHA.x, CASINHA.z) });
    if (resC.nova) {
      proximo = resC.estado;
      eventos.push({ tipo: 'descoberta', id: 'casinha-de-gelo', entrada: resC.entrada });
    }
    eventos.push({ tipo: 'falaIlha', texto: FALAS_PARTE_2.cap6PalhaEmCima, falante: falanteGelo });
    eventos.push({ tipo: 'cenaIlha', cena: 'ovo-gelo', especie: 'gelo' });
    eventos.push({ tipo: 'salvar' });
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'chamar-tartaruga' && p2.capitulo === 7 && p2.etapa === 'tartaruga') {
    const falanteLua = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.lua];
    eventos.push({ tipo: 'falaIlha', texto: FALAS_PARTE_2.cap7Seguindo, falante: falanteLua });
    eventos.push({ tipo: 'som', som: 'acerto' });
    eventos.push({ tipo: 'salvar' });
    return {
      estado: {
        ...proximo,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            etapa: 'botar',
            dados: {
              ...(p2.dados ?? {}),
              tartaruga: { x: TARTARUGA_DA_LAGOA.x, z: TARTARUGA_DA_LAGOA.z, rumo: 0, esperando: false },
              botando: false,
            },
          },
        },
      },
      eventos,
    };
  }

  if (acao.acao === 'acender-luz-lua' && p2.capitulo === 7 && p2.etapa === 'noite' && !p2.dados?.luzAcesa) {
    eventos.push({ tipo: 'som', som: 'poder' });
    eventos.push({ tipo: 'salvar' });
    return {
      estado: {
        ...proximo,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            dados: { ...(p2.dados ?? {}), luzAcesa: true, tempoSemLuz: 0 },
          },
        },
      },
      eventos,
    };
  }

  if (acao.acao === 'brincar-filhote') {
    const home = posicaoHomeFilhoteParte2(acao.especie);
    eventos.push({
      tipo: 'brincarFilhote',
      especie: acao.especie,
      pos: { x: home.x, y: Math.max(0, alturaDoTerreno(home.x, home.z)), z: home.z },
    });
    return { estado, eventos };
  }

  return { estado, eventos };
}

/** Verdadeiro quando o sono muda o chão do mundo da Parte 2 (recarrega a página). */
export function sonoMudaChaoParte2(ilhaNova) {
  if (!parte1Completa(ilhaNova)) return false;
  const p2 = obterParte2(ilhaNova);
  return (p2.capitulo === 4 && p2.etapa === 'dormir' && !(p2.marcas ?? []).includes('recife'))
    || (p2.capitulo === 7 && p2.etapa === 'dormir');
}

/** Verdadeiro quando o sono avança uma etapa da história da Parte 2. */
export function sonoMudaHistoriaParte2(ilhaNova) {
  if (!parte1Completa(ilhaNova)) return false;
  const p2 = obterParte2(ilhaNova);
  return (p2.capitulo === 4 && p2.etapa === 'dormir')
    || (p2.capitulo === 7 && p2.etapa === 'dormir');
}

/** Aplica a transição de sono da Parte 2 (acende marca `recife` no cap. 4 e avança etapa). */
export function aplicarSonoParte2(estado) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return estado;
  const p2 = obterParte2(il);
  if (p2.capitulo === 4 && p2.etapa === 'dormir') {
    const marcas = (p2.marcas ?? []).includes('recife') ? p2.marcas : [...(p2.marcas ?? []), 'recife'];
    return {
      ...estado,
      ilhaNova: {
        ...il,
        parte2: {
          ...p2,
          etapa: 'ver',
          marcas,
        },
      },
    };
  }
  return estado;
}

/** Grava o nome do filhote dos capítulos 4 a 7, descobre a entrada e fecha o capítulo no hub. */
export function confirmarNomeFilhoteParte2(estado, especie, texto) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il) || !NOMES_FILHOTE_PARTE_2[especie]) return { estado, eventos: [] };
  const p2 = obterParte2(il);
  const dia = Math.max(1, Math.floor(estado.relogio?.dia ?? 1));
  const padrao = NOMES_FILHOTE_PARTE_2[especie][0];
  const nome = normalizarNomeParte2(texto, padrao);
  const prontos = (il.dados?.ovosProntos ?? []).filter(e => e !== especie);
  const capFeito = CAPITULO_DO_AMIGO[especie];
  const feitos = capFeito && !(p2.feitos ?? []).includes(capFeito)
    ? [...(p2.feitos ?? []), capFeito]
    : (p2.feitos ?? []);
  const home = posicaoHomeFilhoteParte2(especie);
  const quad = quadradoDe(home.x, home.z);

  const pausados = p2.dados?.pausados;
  const novosDados = pausados && typeof pausados === 'object' && Object.keys(pausados).length > 0
    ? { pausados }
    : {};

  let proximo = {
    ...estado,
    ilhaNova: {
      ...il,
      filhotes: {
        ...(il.filhotes ?? {}),
        [especie]: { nome, dia },
      },
      dados: { ...(il.dados ?? {}), ovosProntos: prontos },
      parte2: {
        ...p2,
        capitulo: null,
        etapa: null,
        feitos,
        dados: novosDados,
      },
    },
  };
  if (parte2Completa(proximo.ilhaNova)) {
    proximo = {
      ...proximo,
      ilhaNova: {
        ...proximo.ilhaNova,
        parte3: {
          ...(il.parte3 ?? criarEstadoParte3()),
          etapa: 'esperar',
          diaAbre: dia + 1,
        },
      },
    };
  }

  const eventos = [
    {
      tipo: 'falaIlha',
      texto: formatarFala(FALAS_PARTE_2.depoisNome, { filhote: nome }),
      falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO[especie]],
    },
  ];
  const resD = descobrir(proximo, `filhote-${especie}`, { dia, quadrado: quad });
  if (resD.nova) {
    proximo = resD.estado;
    eventos.push({ tipo: 'descoberta', id: `filhote-${especie}`, entrada: resD.entrada });
  }
  eventos.push({ tipo: 'salvar' });
  return { estado: proximo, eventos, nome };
}

/** A espécie cujo nome falta escolher (etapa `nome` de um capítulo aberto), ou null. */
export function nomePendenteParte2(ilhaNova) {
  if (!parte1Completa(ilhaNova)) return null;
  const p2 = obterParte2(ilhaNova);
  const especie = AMIGO_DA_PARTE_2[p2.capitulo];
  return p2.etapa === 'nome' && especie && !ilhaNova.filhotes?.[especie] ? especie : null;
}

/** O que fica depois de uma cena da Parte 2 (o fim da cena do ovo leva ao nome). */
export function fecharCenaParte2(estado, tipo) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return { estado, nome: null };
  const p2 = obterParte2(il);
  if (tipo === 'tartaruga-botar') {
    const dados = { ...(p2.dados ?? {}) };
    delete dados.botando;
    delete dados.tartaruga;
    return {
      estado: { ...estado, ilhaNova: { ...il, parte2: { ...p2, etapa: 'pergunta', dados } } },
      nome: null,
    };
  }
  const especie = { 'ovo-agua': 'agua', 'ovo-cristal': 'cristal', 'ovo-gelo': 'gelo', 'ovo-lua': 'lua' }[tipo];
  if (!especie) return { estado, nome: null };
  const dados = { ...(p2.dados ?? {}) };
  if (tipo === 'ovo-gelo') delete dados.montando;
  if (tipo === 'ovo-lua') delete dados.luzAcesa;
  return {
    estado: { ...estado, ilhaNova: { ...il, parte2: { ...p2, etapa: 'nome', dados } } },
    nome: especie,
  };
}

export function temPistaParte2(estado) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return false;
  if (parte2Completa(il)) return !obterParte2(il).dados?.fimVisto;
  return true;
}

function poleiroDoAmigo(id) {
  const p = POLEIROS_SANTUARIO[id] ?? POLEIROS_SANTUARIO.agua;
  return {
    x: p.x,
    y: Math.max(0, alturaDoTerreno(p.x, p.z)) + 3,
    z: p.z,
    nome: `Poleiro do ${NOME_AMIGO[id] ?? id}`,
  };
}

function amigoPausadoNaParte2(estado, p2) {
  if (!p2 || p2.capitulo === null) return null;
  const amigoCap = AMIGO_DA_PARTE_2[p2.capitulo];
  if (!amigoCap || ETAPAS_SEM_AMIGO.has(p2.etapa)) return null;
  return estado?.companhia !== amigoCap ? amigoCap : null;
}

/**
 * O caminho de mar da Lagoa até o ninho, por fora da Ilha do Ninho (o mesmo do teste da 2F). A linha reta
 * atravessa 210 m da Ilha do Ninho: quem segue a seta sai da água e a tartaruga para.
 */
export const ROTA_DA_TARTARUGA = Object.freeze([
  Object.freeze({ x: TARTARUGA_DA_LAGOA.x, z: TARTARUGA_DA_LAGOA.z }),
  Object.freeze({ x: 275, z: 280 }),
  Object.freeze({ x: 200, z: 455 }),
  Object.freeze({ x: 60, z: 480 }),
  Object.freeze({ x: -80, z: 470 }),
  Object.freeze({ x: -180, z: 440 }),
  Object.freeze({ x: -253, z: 385 }),
]);

/** Verdadeiro quando a reta de `a` até a praia do ninho é toda de mar (os últimos 15 m são a areia). */
function marAteONinho(a) {
  const n = NINHO_TARTARUGA;
  const dist = Math.hypot(n.x - a.x, n.z - a.z);
  for (let s = 0; s <= dist - 15; s += 8) {
    const u = s / dist;
    if (alturaDoTerreno(a.x + (n.x - a.x) * u, a.z + (n.z - a.z) * u) > -0.2) return false;
  }
  return true;
}

/** Para onde nadar com a tartaruga: o ninho, se a reta é de mar; senão, o fim do trecho da rota em que ela está. */
export function proximoPontoDaTartaruga(pos) {
  if (!pos || marAteONinho(pos)) return null;
  const R = ROTA_DA_TARTARUGA;
  let melhor = 0;
  let melhorD = Infinity;
  for (let i = 0; i < R.length - 1; i += 1) {
    const a = R[i];
    const b = R[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const u = Math.max(0, Math.min(1, ((pos.x - a.x) * abx + (pos.z - a.z) * abz) / (abx * abx + abz * abz)));
    const d = Math.hypot(pos.x - (a.x + abx * u), pos.z - (a.z + abz * u));
    if (d < melhorD) {
      melhorD = d;
      melhor = i;
    }
  }
  let alvo = melhor + 1;
  if (alvo < R.length - 1 && Math.hypot(pos.x - R[alvo].x, pos.z - R[alvo].z) <= 20) alvo += 1;
  return R[alvo];
}

export function alvoDaParte2(estado, { lugarPorId } = {}) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il)) return null;
  if (parte2Completa(il)) return null;
  const p2 = obterParte2(il);

  if (p2.capitulo === null) {
    const proxCap = menorCapituloFaltando(p2);
    const amigo = AMIGO_DA_PARTE_2[proxCap] ?? 'agua';
    return poleiroDoAmigo(amigo);
  }

  const pausado = amigoPausadoNaParte2(estado, p2);
  if (pausado) return poleiroDoAmigo(pausado);

  const chave = `${p2.capitulo}.${p2.etapa}`;
  switch (chave) {
    case '4.voar':
    case '5.voar':
    case '6.voar':
    case '7.voar':
      return { x: CHEGADA.x, y: 12, z: CHEGADA.z, nome: 'Ilha Misteriosa' };
    case '4.viveiro':
      return { x: VIVEIRO.x, y: 2, z: VIVEIRO.z, nome: 'Berçário de corais' };
    case '4.recife':
      if (p2.dados?.carregando === 'coral') {
        const presas = new Set(p2.recife ?? []);
        const pedras = pedrasDoRecife();
        const pos = estado?.posicao ?? PISCINA;
        let melhor = null;
        let melhorD = Infinity;
        for (let i = 0; i < pedras.length; i += 1) {
          if (presas.has(i) || !pedraBoa(profundidade(pedras[i].x, pedras[i].z), estado?.nivel ?? 'aventura')) continue;
          const d = Math.hypot(pedras[i].x - pos.x, pedras[i].z - pos.z);
          if (d < melhorD) {
            melhorD = d;
            melhor = pedras[i];
          }
        }
        if (melhor) return { x: melhor.x, y: 1, z: melhor.z, nome: 'Pedra do recife' };
      }
      return { x: VIVEIRO.x, y: 2, z: VIVEIRO.z, nome: 'Berçário de corais' };
    case '4.ver':
    case '4.ovo':
    case '4.nome':
      return { x: PISCINA.x, y: 2, z: PISCINA.z, nome: 'Recife da Ilha Misteriosa' };
    case '4.dormir':
    case '7.dormir':
      return lugarPorId?.('ninho') ?? { x: -18, y: 2, z: 250, nome: 'O Ninho' };
    case '5.pergunta':
    case '5.cadeia':
      return { x: CAPINZAL.x, y: Math.max(0, alturaDoTerreno(CAPINZAL.x, CAPINZAL.z)) + 2, z: CAPINZAL.z, nome: 'Capinzal' };
    case '5.cantar': {
      if (p2.dados?.seguindo && !p2.dados.seguindo.indoEmbora) {
        return { x: CAPINZAL.x, y: Math.max(0, alturaDoTerreno(CAPINZAL.x, CAPINZAL.z)) + 2, z: CAPINZAL.z, nome: 'Capinzal' };
      }
      const proxBicho = proximoBichoDaCadeia(p2, estado?.nivel ?? 'aventura') ?? 'gafanhoto';
      const casa = casaDoBichoParte2(proxBicho);
      const yAlvoB = proxBicho === 'gaviao' ? 108 : Math.max(0, alturaDoTerreno(casa.x, casa.z)) + 3;
      return { x: casa.x, y: yAlvoB, z: casa.z, nome: 'Casa do bicho' };
    }
    case '5.ovo':
    case '5.nome':
      return { x: TUBO.x, y: TUBO.y + 1, z: TUBO.z, nome: 'Tubo de lava' };
    case '6.medir': {
      if (p2.dados?.perguntaFrio) {
        return { x: CASINHA.x, y: Math.max(0, alturaDoTerreno(CASINHA.x, CASINHA.z)) + 2, z: CASINHA.z, nome: 'Encosta da sombra' };
      }
      const nivelM = estado?.nivel ?? 'aventura';
      const periodo = periodoDoDiaFrio(estado?.relogio?.hora ?? 12);
      const faltaAgora = faltamMedidasFrio(p2.medidas ?? [], nivelM, periodo);
      if (faltaAgora.length > 0) {
        const pt = PONTO_DO_FRIO[faltaAgora[0].lugar] ?? CASINHA;
        const nomeLugar = LUGARES_DO_FRIO.find(l => l.id === faltaAgora[0].lugar)?.nome ?? 'Ilha Misteriosa';
        return { x: pt.x, y: Math.max(0, alturaDoTerreno(pt.x, pt.z)) + 2, z: pt.z, nome: nomeLugar };
      }
      if (faltamMedidasFrio(p2.medidas ?? [], nivelM).length > 0) {
        return lugarPorId?.('ninho') ?? { x: -18, y: 2, z: 250, nome: 'O Ninho' };
      }
      return { x: CASINHA.x, y: Math.max(0, alturaDoTerreno(CASINHA.x, CASINHA.z)) + 2, z: CASINHA.z, nome: 'Encosta da sombra' };
    }
    case '6.montar':
    case '6.nome':
      return { x: CASINHA.x, y: Math.max(0, alturaDoTerreno(CASINHA.x, CASINHA.z)) + 2, z: CASINHA.z, nome: 'Encosta da sombra' };
    case '6.palha':
      return p2.dados?.carregando === 'palha'
        ? { x: CASINHA.x, y: Math.max(0, alturaDoTerreno(CASINHA.x, CASINHA.z)) + 2, z: CASINHA.z, nome: 'Encosta da sombra' }
        : { x: CAPIM_SECO.x, y: Math.max(0, alturaDoTerreno(CAPIM_SECO.x, CAPIM_SECO.z)) + 2, z: CAPIM_SECO.z, nome: 'Capim seco' };
    case '6.gelo': {
      const g = BLOCOS_GELEIRA[0];
      return p2.dados?.carregando === 'gelo'
        ? { x: CASINHA.x, y: Math.max(0, alturaDoTerreno(CASINHA.x, CASINHA.z)) + 2, z: CASINHA.z, nome: 'Casinha de gelo' }
        : { x: g.x, y: Math.max(0, alturaDoTerreno(g.x, g.z)) + 2, z: g.z, nome: 'Geleira' };
    }
    case '7.tartaruga':
      return { x: TARTARUGA_DA_LAGOA.x, y: 2, z: TARTARUGA_DA_LAGOA.z, nome: 'Lagoa de Cristal' };
    case '7.botar':
      if (p2.dados?.tartaruga?.esperando) {
        return { x: p2.dados.tartaruga.x, y: 1, z: p2.dados.tartaruga.z, nome: 'Tartaruga esperando' };
      }
      {
        const pontoRota = proximoPontoDaTartaruga(estado?.posicao);
        if (pontoRota) return { x: pontoRota.x, y: 1, z: pontoRota.z, nome: 'Mar' };
      }
      return { x: NINHO_TARTARUGA.x, y: Math.max(0, alturaDoTerreno(NINHO_TARTARUGA.x, NINHO_TARTARUGA.z)) + 2, z: NINHO_TARTARUGA.z, nome: 'Praia do ninho' };
    case '7.pergunta':
    case '7.noite':
    case '7.nome':
      return { x: NINHO_TARTARUGA.x, y: Math.max(0, alturaDoTerreno(NINHO_TARTARUGA.x, NINHO_TARTARUGA.z)) + 2, z: NINHO_TARTARUGA.z, nome: 'Praia do ninho' };
    default:
      return { x: PRAIA_DO_BERCARIO.x, y: 3, z: PRAIA_DO_BERCARIO.z, nome: 'Ilha Misteriosa' };
  }
}

const ONDE_BICHO_TEXTO = Object.freeze({
  gafanhoto: 'no campo da Ilha do Ninho',
  calango: 'no Cânion Cantante',
  gaviao: 'no Monte Brasa',
  'beija-flor': 'na Ilha do Ninho',
});

export function textoDaPistaParte2(estado, nivelValido = 'aventura', { pos, alvo, lugarPorId, rumoEntre } = {}) {
  const il = estado?.ilhaNova;
  const p2 = obterParte2(il);

  if (parte2Completa(il)) {
    return {
      id: 'ilha',
      texto: PISTAS_PARTE_2['p2.fim'],
      guia: null,
      quadrado: null,
      rumo: null,
      marco: null,
    };
  }

  let textoBase;
  const pausado = amigoPausadoNaParte2(estado, p2);
  if (p2.capitulo === null) {
    const proxCap = menorCapituloFaltando(p2) ?? 4;
    const amigo = AMIGO_DA_PARTE_2[proxCap] ?? 'agua';
    textoBase = formatarFala(PISTAS_PARTE_2['p2.hub'], { amigo: NOME_AMIGO[amigo] });
  } else if (pausado) {
    textoBase = `Chame o ${NOME_AMIGO[pausado]} no Santuário!`;
  } else if (p2.capitulo === 5 && p2.etapa === 'cantar' && p2.dados?.seguindo && !p2.dados.seguindo.indoEmbora) {
    const bicho = p2.dados.seguindo.bicho;
    textoBase = bicho === 'beija-flor'
      ? 'Leve o beija-flor até uma flor ou o capinzal da Ilha Misteriosa!'
      : `Leve o ${NOME_BICHO_CADEIA[bicho] ?? bicho} até o capinzal da Ilha Misteriosa!`;
  } else if (p2.capitulo === 7 && p2.etapa === 'botar' && p2.dados?.tartaruga?.esperando) {
    const tPos = p2.dados.tartaruga;
    textoBase = `A tartaruga ficou esperando no quadrado ${quadradoDe(tPos.x, tPos.z)}. Volte até ela nadando ou voando baixo, rente ao mar!`;
  } else if (p2.capitulo === 7 && p2.etapa === 'botar' && proximoPontoDaTartaruga(pos ?? estado?.posicao)) {
    textoBase = PISTAS_VARIANTES_PARTE_2['7.botar-rota'];
  } else {
    let chave = `${p2.capitulo}.${p2.etapa}`;
    if (chave === '6.medir' && !p2.dados?.perguntaFrio) {
      // Quando as medidas desta hora acabaram, a seta vai para o Ninho: o texto diz por quê.
      const periodo = periodoDoDiaFrio(estado?.relogio?.hora ?? 12);
      const medidas = p2.medidas ?? [];
      if (faltamMedidasFrio(medidas, nivelValido).length > 0
        && faltamMedidasFrio(medidas, nivelValido, periodo).length === 0) {
        chave = periodo === 'dia' ? '6.medir-noite' : '6.medir-dia';
      } else if (nivelValido === 'passeio') {
        chave = '6.medir-passeio';
      }
    }
    const modelo = PISTAS_VARIANTES_PARTE_2[chave] ?? PISTAS_PARTE_2[chave] ?? PISTAS_PARTE_2['p2.hub'];
    const proxBicho = proximoBichoDaCadeia(p2, nivelValido) ?? 'gafanhoto';
    // O elo antes do próximo, e não o último trazido: no Desafio o beija-flor pode vir antes.
    const ultimo = proxBicho === 'beija-flor' ? 'flor' : (CADEIA[CADEIA.indexOf(proxBicho) - 1] ?? 'capim');
    const faltam = Math.max(1, p2.dados?.faltam ?? 1);
    textoBase = formatarFala(modelo, {
      n: faltam,
      ultimo,
      onde: ONDE_BICHO_TEXTO[proxBicho] ?? 'no arquipélago',
    });
  }

  const alvoReal = alvo ?? alvoDaParte2(estado, { lugarPorId });
  const posReal = pos ?? estado?.posicao ?? null;
  const rumoSigla = alvoReal && posReal
    ? (rumoEntre ? rumoEntre(posReal, alvoReal) : rumoDe((Math.atan2(alvoReal.x - posReal.x, -(alvoReal.z - posReal.z)) * 180) / Math.PI))
    : null;
  const rumo = rumoSigla ? rumoPorExtenso(rumoSigla) : null;
  const quad = alvoReal ? quadradoDe(alvoReal.x, alvoReal.z) : null;
  const sufixoRumo = rumo ? ` (rumo ${rumo})` : '';
  const texto = nivelValido === 'aventura' && alvoReal && quad && !textoBase.includes(quad)
    ? `${textoBase} Quadrado ${quad}${sufixoRumo}.`
    : textoBase;
  const yAlvo = alvoReal ? (alvoReal.y ?? Math.max(0, alturaDoTerreno(alvoReal.x, alvoReal.z)) + 4) : null;

  return {
    id: 'ilha',
    texto,
    guia: nivelValido === 'passeio' && alvoReal ? { x: alvoReal.x, y: yAlvo, z: alvoReal.z } : null,
    quadrado: nivelValido === 'desafio' || !alvoReal ? null : quad,
    rumo,
    marco: nivelValido === 'desafio' || !alvoReal ? null : {
      x: alvoReal.x,
      z: alvoReal.z,
      figura: 'ilha',
      rotulo: `${quad} ?`,
    },
  };
}
