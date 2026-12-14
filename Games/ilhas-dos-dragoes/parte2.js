// parte2.js — regras puras da Parte 2 (“A vida chega”, capítulos 4 a 7) (PURO: sem three, sem DOM).

import {
  AMIGOS_IDS, BLOCOS_GELEIRA, ENTRADA_DO_AMIGO, NOME_AMIGO, POLEIROS_SANTUARIO,
} from './amigos.js';
import { descobrir } from './caderno.js';
import { ENTRADA_POR_ID } from './dados.js';
import { formatarFala, rumoPorExtenso } from './falas.js';
import { ILHA_MISTERIOSA, CHEGADA, PRAIA_DO_BERCARIO } from './ilha-misteriosa.js';
import { criarEstadoParte2 } from './ilha-nova-base.js';
import {
  CAPIM_SECO, CAPINZAL, CASA_DOS_BICHOS, CASINHA, FAIXA_DOS_CORAIS, LUGARES_DO_FRIO,
  MARCAS_DA_PARTE_2, MUDAS_DE_CORAL, NINHO_TARTARUGA, PISCINA, PROFUNDIDADES_DAS_PEDRAS,
  TARTARUGA_DA_LAGOA, TUBO, VIVEIRO, pedraBoa, pedrasDoRecife, profundidade,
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
  depoisNome: '{filhote}! Que nome lindo.',
});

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

const CAPITULOS_SET = new Set(CAPITULOS_PARTE_2);
const MARCAS_SET = new Set(MARCAS_DA_PARTE_2);
const LUGARES_FRIO_SET = new Set(LUGARES_DO_FRIO.map(l => l.id));
const ETAPAS_SEM_AMIGO = new Set(['dormir', 'ver', 'ovo', 'nome']);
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

/** Atualiza o andamento por quadro dos capítulos 4 a 7 (seções 3.3 a 3.8). */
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
  if (!ETAPAS_SEM_AMIGO.has(p2.etapa) && (!amigoCap || estado.companhia !== amigoCap)) {
    return { estado, eventos: [] };
  }

  const p = estado.posicao ?? { x: 0, y: 0, z: 0 };
  const naIlha = Math.hypot(p.x - ILHA_MISTERIOSA.x, p.z - ILHA_MISTERIOSA.z) <= ILHA_MISTERIOSA.raio * 1.15;
  const nivel = estado.nivel ?? 'aventura';
  const eventos = [];
  let proximo = estado;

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
    }
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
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
  return p2.capitulo === 4 && p2.etapa === 'dormir' && !(p2.marcas ?? []).includes('recife');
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
