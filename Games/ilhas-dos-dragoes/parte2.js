// parte2.js — regras puras da Parte 2 (“A vida chega”, capítulos 4 a 7) (PURO: sem three, sem DOM).

import {
  AMIGOS_IDS, BLOCOS_GELEIRA, NOME_AMIGO, POLEIROS_SANTUARIO,
} from './amigos.js';
import { formatarFala, rumoPorExtenso } from './falas.js';
import { ILHA_MISTERIOSA, CHEGADA, PRAIA_DO_BERCARIO } from './ilha-misteriosa.js';
import { criarEstadoParte2 } from './ilha-nova-base.js';
import {
  CAPIM_SECO, CAPINZAL, CASA_DOS_BICHOS, CASINHA, LUGARES_DO_FRIO, MARCAS_DA_PARTE_2,
  NINHO_TARTARUGA, PISCINA, PROFUNDIDADES_DAS_PEDRAS, TARTARUGA_DA_LAGOA, TUBO, VIVEIRO,
} from './ilha-parte2.js';
import { alturaDoTerreno, quadradoDe } from './mundo.js';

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

const CAPITULOS_SET = new Set(CAPITULOS_PARTE_2);
const MARCAS_SET = new Set(MARCAS_DA_PARTE_2);
const LUGARES_FRIO_SET = new Set(LUGARES_DO_FRIO.map(l => l.id));
const ETAPAS_SEM_AMIGO = new Set(['dormir', 'ver', 'nome']);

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

/** Atualiza o andamento por quadro do hub da Parte 2 (seções 3.3 e 3.4). */
export function atualizarParte2(estado, _entrada = {}, _dt = 0) {
  const il = estado?.ilhaNova;
  if (!parte1Completa(il) || estado?.etapa !== 'jogando' || parte2Completa(il)) {
    return { estado, eventos: [] };
  }
  const p2 = obterParte2(il);
  if (p2.capitulo === null) {
    return { estado, eventos: [] };
  }
  const amigoCap = AMIGO_DA_PARTE_2[p2.capitulo];
  if (!amigoCap || estado.companhia !== amigoCap) {
    return { estado, eventos: [] };
  }

  const p = estado.posicao ?? { x: 0, y: 0, z: 0 };
  const naIlha = Math.hypot(p.x - ILHA_MISTERIOSA.x, p.z - ILHA_MISTERIOSA.z) <= ILHA_MISTERIOSA.raio * 1.15;

  if (p2.etapa === 'voar' && naIlha) {
    const proxEtapa = PRIMEIRA_ETAPA_NA_ILHA[p2.capitulo];
    return {
      estado: {
        ...estado,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            etapa: proxEtapa,
          },
        },
      },
      eventos: [{ tipo: 'salvar' }],
    };
  }

  return { estado, eventos: [] };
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
    case '4.ver':
    case '4.nome':
      return { x: PISCINA.x, y: 2, z: PISCINA.z, nome: 'Recife da Ilha Misteriosa' };
    case '4.dormir':
    case '7.dormir':
      return lugarPorId?.('ninho') ?? { x: -18, y: 2, z: 250, nome: 'O Ninho' };
    case '5.pergunta':
    case '5.cadeia':
      return { x: CAPINZAL.x, y: Math.max(0, alturaDoTerreno(CAPINZAL.x, CAPINZAL.z)) + 2, z: CAPINZAL.z, nome: 'Capinzal' };
    case '5.cantar': {
      const ultimo = p2.dados?.ultimoBicho ?? 'capim';
      const proxBicho = ultimo === 'capim' ? 'gafanhoto' : (ultimo === 'gafanhoto' ? 'calango' : 'gaviao');
      const casa = CASA_DOS_BICHOS[proxBicho] ?? CASA_DOS_BICHOS.gafanhoto;
      return { x: casa.x, y: Math.max(0, alturaDoTerreno(casa.x, casa.z)) + 3, z: casa.z, nome: 'Casa do bicho' };
    }
    case '5.nome':
      return { x: TUBO.x, y: TUBO.y + 1, z: TUBO.z, nome: 'Tubo de lava' };
    case '6.medir':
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
  } else {
    const chave = `${p2.capitulo}.${p2.etapa}`;
    const modelo = PISTAS_PARTE_2[chave] ?? PISTAS_PARTE_2['p2.hub'];
    const ultimo = p2.dados?.ultimoBicho ?? 'capim';
    const proxBicho = ultimo === 'capim' ? 'gafanhoto' : (ultimo === 'gafanhoto' ? 'calango' : 'gaviao');
    const faltam = Math.max(1, p2.dados?.faltam ?? 1);
    textoBase = formatarFala(modelo, {
      n: faltam,
      ultimo,
      onde: ONDE_BICHO_TEXTO[proxBicho] ?? 'no arquipélago',
    });
  }

  const alvoReal = alvo ?? alvoDaParte2(estado, { lugarPorId });
  const rumo = alvoReal && pos && rumoEntre ? rumoPorExtenso(rumoEntre(pos, alvoReal)) : null;
  const quad = alvoReal ? quadradoDe(alvoReal.x, alvoReal.z) : null;
  const texto = nivelValido === 'aventura' && alvoReal && quad && !textoBase.includes(quad)
    ? `${textoBase} Quadrado ${quad} (rumo ${rumo}).`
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
