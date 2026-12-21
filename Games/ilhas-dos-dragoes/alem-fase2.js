// alem-fase2.js — lógica pura da Fase 2 (“Ilha das Pegadas”) do “Além da névoa” (Etapas N2A–N2E).

import { descobrir } from './caderno.js';
import { folhaDe } from './folhas.js';
import {
  ILHA_DAS_PEGADAS, LUGARES_PEGADAS, PEGADONA, TRILHAS_PEGADAS,
  alturaDaIlhaDasPegadas,
} from './ilha-das-pegadas.js';
import { PECAS_DO_ACAMPAMENTO } from './travessia.js';
import { VELOCIDADE_FILA, criarBando, passoDoBando } from './bando.js';
import { quadradoDe, inclinacao } from './mundo.js';
import { atualizarEstadoIlha, estadoDaIlha } from './alem-ilhas.js';

export const ETAPAS_PEGADAS = Object.freeze([
  'amigo', 'trilhas', 'filhote', 'fujao', 'farol', 'pegadona', 'fim',
]);

export const RAIO_PEGADAS_E = Object.freeze({
  posto: 8,
  trilha: 7.5,
  filhote: 8,
  moita: 8,
  farol: 12,
  pegadona: 8,
  ramo: 6,
});

// Falas oficiais do Apêndice A.2 e A.3
export const FALAS_FASE2 = Object.freeze({
  amigoInicio: 'Com o meu Faro, as pegadas brilham. Você leva a régua!',
  amigoEspera: 'Vou lá para o vale, perto das trilhas. Me encontre quando estiver pronta!',
  farolFrioAntes: 'O farol está frio. Ainda falta alguma coisa nesta ilha.',
  farolAntes: 'Este farol está tão frio… Sopra com a gente?',
  farolAceso: 'Olhe! A névoa está correndo para algum lugar…',
  reguaRoubada: 'Ei! A régua!',
  encontraFilhote: 'Você está perdido? Vem comigo!',
  rioFundo: 'Aqui é fundo demais para as perninhas dele. Procure o raso!',
  filhoteEsperando: 'O filhotinho parou e está chamando você.',
  fujaoSaiu: 'Eu vim escondido na sua bagagem!',
  pegadonaFim: '4 metros de pegada. A perna dele tem 16 metros. Isso não é dinossauro nenhum…',
  ramoGuardado: 'Que ramo cheiroso! Vou guardar.',
  ilhaFim: 'Você acendeu o primeiro farol! A névoa está correndo para o leste…',
});

export function estadoPegadas(estado) {
  const s = estadoDaIlha(estado, 'pegadas', 'amigo');
  return ETAPAS_PEGADAS.includes(s.etapa) ? s : { ...s, etapa: 'amigo' };
}

export function trilhaPorId(id) {
  if (id === 'pegadona') return PEGADONA;
  return TRILHAS_PEGADAS.find(t => t.id === id) ?? null;
}

export function trilhasDoNivel(nivel = 'aventura') {
  return nivel === 'passeio'
    ? TRILHAS_PEGADAS.filter(t => t.id !== 'gordinha')
    : [...TRILHAS_PEGADAS];
}

/** Parser tolerante para medidas digitadas no Desafio (aceita espaços, "cm"/"m", zeros à esquerda; letras não travam). */
export function analisarMedida(texto) {
  if (typeof texto === 'number') return Number.isFinite(texto) ? Math.round(texto) : null;
  if (typeof texto !== 'string') return null;
  const limpo = texto.trim().toLowerCase().replace(/\s*(cm|m)\s*$/i, '').replace(/\s+/g, '');
  if (!/^\d+$/.test(limpo)) return null;
  const n = Number(limpo);
  return Number.isFinite(n) ? n : null;
}

export function opcoesRegua(trilhaId) {
  const t = trilhaPorId(trilhaId);
  if (!t) return [];
  if (t.id === 'pegadona') return [2, 4, 6];
  const m = t.pegadaCm;
  if (m === 15) return [10, 15, 20];
  if (m === 30) return [20, 30, 40];
  return [60, 75, 90];
}

/**
 * Opções da conta (perna = 4 × pegada):
 * - trilhas normais: `[certa, 2 × pegada, pegada + 4]`;
 * - pegadona (4 m): 4×2 e 4+4 empatam em 8, então usa `[8, 12, 16]` (decisão do plano).
 */
export function opcoesConta(trilhaId) {
  const t = trilhaPorId(trilhaId);
  if (!t) return [];
  if (t.id === 'pegadona') return [8, 12, 16];
  const p = t.pegadaCm;
  return [p + 4, p * 2, p * 4];
}

export function opcoesDono(trilhaId, nivel = 'aventura') {
  const t = trilhaPorId(trilhaId);
  if (!t) return [];
  if (t.id === 'pegadona') {
    return [{ id: 'nenhum', nome: 'Nenhum desses!' }];
  }
  const todas = [
    { id: 'cacador', nome: 'Caçador pequeno' },
    { id: 'tres-dedos', nome: 'Três-dedos' },
    { id: 'pescocudo', nome: 'Pescoçudo' },
  ];
  if (nivel === 'passeio') {
    return todas.filter(o => o.id === t.donoId || o.id === (t.donoId === 'cacador' ? 'pescocudo' : 'cacador'));
  }
  return todas;
}

function escolherDicaSemRepetir(opcoes, tentativa, ultimaDica) {
  const filtradas = opcoes.filter(Boolean);
  if (filtradas.length === 0) return 'Observe a pegada com calma.';
  let idx = Math.max(0, tentativa - 1) % filtradas.length;
  if (filtradas[idx] === ultimaDica && filtradas.length > 1) {
    idx = (idx + 1) % filtradas.length;
  }
  return filtradas[idx];
}

export function dicaDaRegua(trilhaId, passoAtual, tentativa = 1, ultimaDica = '') {
  const t = trilhaPorId(trilhaId);
  if (!t) return 'Observe a pegada com calma.';
  const med = t.id === 'pegadona' ? t.pegadaM : t.pegadaCm;
  const un = t.unidade;
  if (passoAtual === 'ler') {
    return escolherDicaSemRepetir([
      'Olhe o número bem na ponta do dedo do meio.',
      `Siga a linha tracejada até a régua em ${un}.`,
      `Comece no 0 e veja onde a pegada termina (${un}).`,
    ], tentativa, ultimaDica);
  }
  if (passoAtual === 'conta') {
    return escolherDicaSemRepetir([
      `A perna é 4 vezes a pegada. Tente ${med} + ${med} + ${med} + ${med}.`,
      `Some ${med} quatro vezes, com calma.`,
      `O dobro de ${med} é ${med * 2}. Agora faça o dobro de ${med * 2}!`,
    ], tentativa, ultimaDica);
  }
  if (t.id === 'fina') {
    return escolherDicaSemRepetir([
      'Olhe a ponta dos dedos. Tem marca de garra?',
      'Dedos finos e garra marcada combinam com um caçador pequeno.',
    ], tentativa, ultimaDica);
  }
  if (t.id === 'gordinha') {
    return escolherDicaSemRepetir([
      'Os dedos são gordinhos e redondos. Quem tem pé assim?',
      'Três dedos largos, sem garra: é um comedor de plantas.',
    ], tentativa, ultimaDica);
  }
  if (t.id === 'redonda') {
    return escolherDicaSemRepetir([
      'É redonda e enorme. Quem é pesado desse jeito?',
      'Parece uma bacia! Só um animal grandão deixa essa marca.',
    ], tentativa, ultimaDica);
  }
  return escolherDicaSemRepetir([
    'Nenhum dinossauro da lista tem um pé desse tamanho.',
    'Experimente “Nenhum desses!”.',
  ], tentativa, ultimaDica);
}

/** Qual passo da régua está ativo para uma trilha (retoma do salvo ao recarregar). */
export function passoAtualRegua(estado, trilhaId) {
  const ip = estadoPegadas(estado);
  const salvo = ip.dados?.reguaProgresso?.[trilhaId];
  if (salvo && ['ler', 'conta', 'dono', 'pronta'].includes(salvo)) return salvo;
  if (ip.feitos.includes(trilhaId)) return 'pronta';
  const nivel = estado?.nivel ?? 'aventura';
  return nivel === 'passeio' && trilhaId !== 'pegadona' ? 'dono' : 'ler';
}

/**
 * Processa uma resposta na tela da Régua (N2B e pegadona da N2E).
 * Nunca conta erro, nunca diz "errado" e nunca repete a mesma dica duas vezes seguidas.
 */
export function tentarPassoRegua(estado, trilhaId, passoAtual, resposta, { tentativa = 1, ultimaDica = '' } = {}) {
  const t = trilhaPorId(trilhaId);
  if (!t) return { acertou: false, dica: 'Trilha não encontrada.', proximoPasso: passoAtual, concluiu: false, estado, eventos: [] };
  const nivel = estado?.nivel ?? 'aventura';
  const medCerta = t.id === 'pegadona' ? t.pegadaM : t.pegadaCm;
  const pernaCerta = t.id === 'pegadona' ? t.pernaM : t.pernaCm;

  let acertou = false;
  if (passoAtual === 'ler') {
    acertou = analisarMedida(resposta) === medCerta;
  } else if (passoAtual === 'conta') {
    acertou = analisarMedida(resposta) === pernaCerta;
  } else if (passoAtual === 'dono') {
    acertou = resposta === t.donoId;
  }

  if (!acertou) {
    return {
      acertou: false,
      dica: dicaDaRegua(trilhaId, passoAtual, tentativa, ultimaDica),
      proximoPasso: passoAtual,
      concluiu: false,
      estado,
      eventos: [],
    };
  }

  const ip = estadoPegadas(estado);
  const reguaProgresso = { ...(ip.dados?.reguaProgresso ?? {}) };
  const regua = { ...(ip.dados?.regua ?? {}) };
  const eventos = [];

  if (passoAtual === 'ler' || passoAtual === 'conta') {
    const prox = passoAtual === 'ler' ? 'conta' : 'dono';
    reguaProgresso[trilhaId] = prox;
    const novo = atualizarEstadoIlha(estado, 'pegadas', {
      dados: { ...ip.dados, reguaProgresso, regua },
    }, { daVez: 'pegadas' });
    return { acertou: true, dica: '', proximoPasso: prox, concluiu: false, estado: novo, eventos: [{ tipo: 'salvar' }] };
  }

  // Concluiu o passo `dono`: registra na régua e avança etapa se todas as trilhas do nível estiverem prontas
  delete reguaProgresso[trilhaId];
  regua[trilhaId] = medCerta;
  const feitos = [...new Set([...ip.feitos, trilhaId])];
  let proxEtapa = ip.etapa;
  if (trilhaId !== 'pegadona' && ip.etapa === 'trilhas') {
    const req = trilhasDoNivel(nivel);
    if (req.every(tr => feitos.includes(tr.id))) {
      proxEtapa = 'filhote';
    }
  }
  let proximo = atualizarEstadoIlha(estado, 'pegadas', {
    etapa: proxEtapa,
    feitos,
    dados: { ...ip.dados, reguaProgresso, regua },
  }, { daVez: 'pegadas' });

  if (t.entradaId && !proximo.caderno?.[t.entradaId]) {
    const desc = descobrir(proximo, t.entradaId, {
      dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
      quadrado: quadradoDe(t.inicio.x, t.inicio.z),
    });
    if (desc.nova) {
      proximo = desc.estado;
      eventos.push({ tipo: 'descoberta', id: t.entradaId, entrada: desc.entrada });
    }
  }
  if (t.id === 'pegadona') {
    eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE2.pegadonaFim, duracao: 9 });
  }
  eventos.push({ tipo: 'salvar' });
  return { acertou: true, dica: '', proximoPasso: 'pronta', concluiu: true, estado: proximo, eventos };
}

/** Pistas da Coruja para a Fase 2 (Apêndice A.1). */
export function pistaDaFase2(estado, nivel = 'aventura', { rumoEntre } = {}) {
  const p = estadoPegadas(estado);
  const pos = estado?.posicao ?? { x: 1094, z: 20 };
  const farolAceso = Boolean(estado?.alem?.farois?.includes?.('pegadas'));
  const feitos = new Set(p.feitos);
  const trilhaPendente = TRILHAS_PEGADAS.find(t => (
    (nivel !== 'passeio' || t.id !== 'gordinha') && !feitos.has(t.id)
  )) ?? TRILHAS_PEGADAS[0];

  let alvo = LUGARES_PEGADAS.posto;
  let texto = 'Fale com o dragão-folha, no acampamento.';
  let figura = 'pinheiro';

  if (p.etapa === 'amigo') {
    alvo = PECAS_DO_ACAMPAMENTO.amigo;
    texto = 'Fale com o dragão-folha, no acampamento.';
  } else if (p.etapa === 'trilhas') {
    alvo = { x: trilhaPendente.inicio.x, z: trilhaPendente.inicio.z };
    const q = quadradoDe(alvo.x, alvo.z);
    const r = rumoEntre ? rumoEntre(pos, alvo) : 'L';
    figura = 'pegada';
    if (nivel === 'passeio') texto = 'Siga a seta até as pegadas que brilham!';
    else if (nivel === 'aventura') texto = `Há pegadas a ${r} daqui. Quem passou por ali?`;
    else texto = `Há pegadas no quadrado ${q}. Leve a régua!`;
  } else if (p.etapa === 'filhote') {
    const fDados = p.dados?.filhote;
    const seguindo = Boolean(fDados?.seguindo);
    if (!seguindo) {
      alvo = LUGARES_PEGADAS.filhote;
      const q = quadradoDe(alvo.x, alvo.z);
      const r = rumoEntre ? rumoEntre(pos, alvo) : 'L';
      if (nivel === 'passeio') texto = 'Um filhotinho está chamando. Siga a seta!';
      else if (nivel === 'aventura') texto = `Um filhotinho se perdeu da manada, a ${r} daqui.`;
      else texto = `Um filhotinho chama no quadrado ${q}. A manada está do outro lado do rio.`;
    } else {
      const raso = LUGARES_PEGADAS.raso;
      const fx = fDados.x ?? LUGARES_PEGADAS.filhote.x;
      const passouRaso = fx > raso.x - 4;
      alvo = nivel === 'passeio' && !passouRaso ? raso : LUGARES_PEGADAS.manada;
      const q = quadradoDe(LUGARES_PEGADAS.manada.x, LUGARES_PEGADAS.manada.z);
      const r = rumoEntre ? rumoEntre(pos, LUGARES_PEGADAS.manada) : 'L';
      if (nivel === 'passeio') texto = passouRaso ? 'Leve o filhotinho até a manada!' : 'Leve o filhotinho pelo raso do rio!';
      else if (nivel === 'aventura') texto = `A manada está a ${r} daqui, do outro lado do rio.`;
      else texto = `Leve o filhotinho até o quadrado ${q}.`;
    }
    figura = 'pescocudo';
  } else if (p.etapa === 'fujao') {
    alvo = LUGARES_PEGADAS.moita;
    texto = 'Uma moita está se mexendo perto do farol…';
    figura = 'dragao';
  } else if (p.etapa === 'farol' || (!farolAceso && p.etapa === 'pegadona')) {
    alvo = LUGARES_PEGADAS.farol;
    texto = 'Acenda o farol com o Sopro de brasa.';
    figura = 'farol';
  } else if (p.etapa === 'pegadona') {
    alvo = feitos.has('pegadona') ? LUGARES_PEGADAS.posto : LUGARES_PEGADAS.pegadona;
    texto = feitos.has('pegadona')
      ? 'Conte ao dragão-folha o que você descobriu perto do farol!'
      : 'A névoa abriu e mostrou uma coisa no chão. Venha medir!';
    figura = 'pegada';
  } else {
    return null;
  }

  const quadrado = quadradoDe(alvo.x, alvo.z);
  const rumo = rumoEntre ? rumoEntre(pos, alvo) : null;
  const naFolha = folhaDe(alvo.x) === folhaDe(pos.x);
  return {
    id: 'alem',
    texto,
    guia: nivel === 'passeio' && naFolha ? { x: alvo.x, y: Math.max(0, alturaDaIlhaDasPegadas(alvo.x, alvo.z)) + 2.5, z: alvo.z } : null,
    quadrado: nivel === 'desafio' ? null : quadrado,
    rumo,
    marco: nivel === 'desafio' ? null : { x: alvo.x, z: alvo.z, figura, rotulo: quadrado },
  };
}

/** Conversa com o dragão-folha no posto do vale (ou conclui a ilha depois da pegadona). */
export function conversarComFolhaNoVale(estado) {
  const p = estadoPegadas(estado);
  if (p.etapa === 'amigo') {
    const novo = atualizarEstadoIlha(estado, 'pegadas', { etapa: 'trilhas' }, { daVez: 'pegadas' });
    return {
      estado: novo,
      fala: FALAS_FASE2.amigoInicio,
      eventos: [{ tipo: 'falaIlha', texto: FALAS_FASE2.amigoInicio, falante: 'Dragão-folha', duracao: 8 }, { tipo: 'salvar' }],
    };
  }
  if (p.etapa === 'pegadona' && p.feitos.includes('pegadona')) {
    const comIlhaFim = atualizarEstadoIlha(estado, 'pegadas', { etapa: 'fim' }, { daVez: 'pegadas' });
    const novo = {
      ...comIlhaFim,
      alem: { ...comIlhaFim.alem, etapa: 'duas-ilhas' },
    };
    return {
      estado: novo,
      fala: FALAS_FASE2.ilhaFim,
      eventos: [{ tipo: 'falaIlha', texto: FALAS_FASE2.ilhaFim, falante: 'Dragão-folha', duracao: 9 }, { tipo: 'salvar' }],
    };
  }
  return {
    estado,
    fala: FALAS_FASE2.amigoInicio,
    eventos: [{ tipo: 'falaIlha', texto: FALAS_FASE2.amigoInicio, falante: 'Dragão-folha', duracao: 7 }],
  };
}

/** Ações da tecla E na Ilha das Pegadas (retorna candidatos `{ dist, acao }` para disputar com o acampamento). */
export function candidatosAcaoPegadas(estado) {
  if (!estado?.alem?.aberta || folhaDe(estado.posicao?.x ?? 0) !== 2) return [];
  const p = estado.posicao;
  const dist = (alvo) => Math.hypot(p.x - alvo.x, p.z - alvo.z);
  const ip = estadoPegadas(estado);
  const farolAceso = Boolean(estado.alem.farois?.includes?.('pegadas'));
  const lista = [];

  // As 3 trilhas no chão (no chão, a <= 7,5 m do início; pode fazer em qualquer ordem ou rever)
  if (p.modo === 'chao') {
    for (const t of TRILHAS_PEGADAS) {
      const dt = dist(t.inicio);
      if (dt <= RAIO_PEGADAS_E.trilha && Math.abs(p.y - Math.max(0, alturaDaIlhaDasPegadas(t.inicio.x, t.inicio.z))) <= 6) {
        lista.push({
          dist: dt,
          acao: { tipo: 'alem-trilha', trilhaId: t.id, rotulo: `E: medir ${t.nome.toLowerCase()}` },
        });
      }
    }
  }

  // Farol (sempre responde ao E; na etapa `farol` usa Sopro de brasa seja qual for o poder escolhido)
  const df = dist(LUGARES_PEGADAS.farol);
  if (df <= RAIO_PEGADAS_E.farol && Math.abs(p.y - LUGARES_PEGADAS.farol.altura) <= 14) {
    if (!farolAceso) {
      if (ip.etapa === 'farol') {
        lista.push({ dist: df, acao: { tipo: 'alem-farol', ilha: 'pegadas', rotulo: 'E: acender o farol' } });
      } else {
        lista.push({ dist: df, acao: { tipo: 'alem-farol-frio', ilha: 'pegadas', rotulo: 'E: olhar o farol' } });
      }
    }
  }

  // Posto do dragão-folha no vale (só depois da conversa no acampamento — W3)
  if (ip.etapa !== 'amigo' && (estado.alem.etapa === 'pegadas' || ip.etapa === 'pegadona')) {
    const dp = dist(LUGARES_PEGADAS.posto);
    if (dp <= RAIO_PEGADAS_E.posto && Math.abs(p.y - LUGARES_PEGADAS.posto.altura) <= 8) {
      lista.push({ dist: dp, acao: { tipo: 'alem-posto-folha', rotulo: 'E: falar com o dragão-folha' } });
    }
  }

  // Filhote perdido (etapa `filhote`, enquanto não estiver seguindo)
  if (ip.etapa === 'filhote' && !ip.dados?.filhote?.seguindo) {
    const fx = ip.dados?.filhote?.x ?? LUGARES_PEGADAS.filhote.x;
    const fz = ip.dados?.filhote?.z ?? LUGARES_PEGADAS.filhote.z;
    const dfl = Math.hypot(p.x - fx, p.z - fz);
    if (dfl <= RAIO_PEGADAS_E.filhote && Math.abs(p.y - Math.max(0, alturaDaIlhaDasPegadas(fx, fz))) <= 7) {
      lista.push({ dist: dfl, acao: { tipo: 'alem-filhote', rotulo: 'E: chamar o filhotinho' } });
    }
  }

  // Moita mexendo com o filhote brasa (etapa `fujao`, W4)
  if (ip.etapa === 'fujao') {
    const dm = dist(LUGARES_PEGADAS.moita);
    if (dm <= RAIO_PEGADAS_E.moita && Math.abs(p.y - LUGARES_PEGADAS.moita.altura) <= 8) {
      lista.push({ dist: dm, acao: { tipo: 'alem-fujao', rotulo: 'E: olhar a moita' } });
    }
  }

  // Pegada de 4 m (aparece com o farol aceso)
  if (farolAceso && ip.etapa === 'pegadona') {
    const dpg = dist(LUGARES_PEGADAS.pegadona);
    if (dpg <= RAIO_PEGADAS_E.pegadona && Math.abs(p.y - LUGARES_PEGADAS.pegadona.altura) <= 8) {
      lista.push({ dist: dpg, acao: { tipo: 'alem-pegadona', rotulo: 'E: medir a pegada gigante' } });
    }
  }

  // Presente `ramo` (W11: só aparece com farol aceso e enquanto não foi guardado)
  if (farolAceso && !estado.alem.presentes?.ramo) {
    const dr = dist(LUGARES_PEGADAS.ramo);
    if (dr <= RAIO_PEGADAS_E.ramo && Math.abs(p.y - LUGARES_PEGADAS.ramo.altura) <= 7) {
      lista.push({ dist: dr, acao: { tipo: 'alem-ramo', rotulo: 'E: pegar o ramo' } });
    }
  }

  return lista;
}

/** Solta o filhote brasa escondido na moita perto do farol (W4: só na folha 2). */
export function soltarFujaoPegadas(estado) {
  const ip = estadoPegadas(estado);
  if (ip.etapa !== 'fujao') return { estado, eventos: [] };
  const nomeBrasa = estado?.ilhaNova?.filhotes?.brasa?.nome || 'Filhote brasa';
  const novo = atualizarEstadoIlha(estado, 'pegadas', { etapa: 'farol' }, { daVez: 'pegadas' });
  return {
    estado: novo,
    eventos: [
      { tipo: 'falaIlha', texto: FALAS_FASE2.fujaoSaiu, falante: nomeBrasa, duracao: 7, chave: 'fujao-brasa' },
      { tipo: 'salvar' },
    ],
  };
}

/** Guarda o ramo brilhante perto da pegada de 4 m (W11: opcional na Fase 2, obrigatório na Fase 5). */
export function pegarRamoPegadas(estado) {
  const farois = estado?.alem?.farois ?? [];
  if (!farois.includes('pegadas')) return { estado, eventos: [] };
  if (estado?.alem?.presentes?.ramo) return { estado, eventos: [] };
  const novo = {
    ...estado,
    alem: {
      ...estado.alem,
      presentes: { ...(estado.alem.presentes ?? {}), ramo: 'guardado' },
    },
  };
  return {
    estado: novo,
    eventos: [
      { tipo: 'falaIlha', texto: FALAS_FASE2.ramoGuardado, duracao: 6, chave: 'ramo-guardado' },
      { tipo: 'salvar' },
    ],
  };
}

/** Acende o farol da Ilha das Pegadas (Etapa N2E — preparado desde a N2A). */
export function acenderFarolPegadas(estado) {
  const farois = Array.isArray(estado?.alem?.farois) ? estado.alem.farois : [];
  if (farois.includes('pegadas')) return { estado, eventos: [] };
  let proximo = {
    ...estado,
    alem: {
      ...estado.alem,
      farois: [...farois, 'pegadas'],
    },
  };
  proximo = atualizarEstadoIlha(proximo, 'pegadas', { etapa: 'pegadona' }, { daVez: 'pegadas' });
  const eventos = [
    { tipo: 'sopro', poder: 'brasa', alvo: { x: LUGARES_PEGADAS.farol.x, y: LUGARES_PEGADAS.farol.altura + 14, z: LUGARES_PEGADAS.farol.z } },
    { tipo: 'farolAceso', ilha: 'pegadas' },
    { tipo: 'falaIlha', texto: FALAS_FASE2.farolAceso, duracao: 8 },
  ];
  const desc = descobrir(proximo, 'farol-das-pegadas', {
    dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
    quadrado: quadradoDe(LUGARES_PEGADAS.farol.x, LUGARES_PEGADAS.farol.z),
  });
  if (desc.nova) {
    proximo = desc.estado;
    eventos.push({ tipo: 'descoberta', id: 'farol-das-pegadas', entrada: desc.entrada });
  }
  eventos.push({ tipo: 'salvar' });
  return { estado: proximo, eventos };
}

// ---------------------------------------------------------------------------------------------
// Os 9 bichos do vale (Etapa N2C): 5 pescoçudos, 2 três-dedos, 1 caçador pequeno e 1 pterossauro
// ---------------------------------------------------------------------------------------------

const OFFSETS_MANADA = Object.freeze([
  [0, 0], [-10, -8], [10, -7], [-11, 9], [11, 10],
]);

export function criarBichosPegadas() {
  const M = LUGARES_PEGADAS.manada;
  const TD = LUGARES_PEGADAS.trilhaGordinha;
  const CA = LUGARES_PEGADAS.trilhaFina;
  const lista = [];
  OFFSETS_MANADA.forEach(([ox, oz], i) => {
    const x = M.x + ox;
    const z = M.z + oz;
    lista.push({
      id: `pescocudo-${i}`,
      tipo: 'pescocudo',
      entradaId: 'pescocudo',
      x,
      z,
      y: Math.max(0, alturaDaIlhaDasPegadas(x, z)),
      baseX: x,
      baseZ: z,
      giro: Math.atan2(-ox, -oz),
      raio: 3.2,
      fase: i * 1.3,
      levantando: 0,
    });
  });
  for (let i = 0; i < 2; i += 1) {
    const x = TD.donoX + (i === 0 ? -4 : 5);
    const z = TD.donoZ + (i === 0 ? -2 : 4);
    lista.push({
      id: `tres-dedos-${i}`,
      tipo: 'tres-dedos',
      entradaId: 'tres-dedos',
      x,
      z,
      y: Math.max(0, alturaDaIlhaDasPegadas(x, z)),
      baseX: x,
      baseZ: z,
      giro: i * 2.1,
      raio: 1.6,
      fase: i * 2.4,
    });
  }
  lista.push({
    id: 'cacador-0',
    tipo: 'cacador',
    entradaId: 'cacador-pequeno',
    x: CA.donoX,
    z: CA.donoZ,
    y: Math.max(0, alturaDaIlhaDasPegadas(CA.donoX, CA.donoZ)),
    baseX: CA.donoX,
    baseZ: CA.donoZ,
    giro: 0,
    raio: 1.4,
    fase: 0,
    estadoRegua: 'quieto', // 'quieto' | 'correndo' | 'voltando'
    tempoRegua: 0,
    temRegua: false,
    cooldownRegua: 0,
  });
  lista.push({
    id: 'pterossauro-0',
    tipo: 'pterossauro',
    entradaId: 'pterossauro',
    x: 1300 + 38,
    z: -48,
    y: 44,
    baseX: 1300,
    baseZ: -48,
    giro: 0,
    raio: 2.0,
    fase: 0,
    junto: false,
  });
  return lista;
}

function terrenoSeguroBicho(x, z) {
  const h = alturaDaIlhaDasPegadas(x, z);
  if (!Number.isFinite(h) || h < -0.95) return null;
  if (inclinacao(x, z) > 0.55) return null;
  if (Math.hypot(x - ILHA_DAS_PEGADAS.x, z - ILHA_DAS_PEGADAS.z) > ILHA_DAS_PEGADAS.raio * 0.9) return null;
  return h;
}

/** Atualiza os 9 bichos do vale sem atravessar chão, rio fundo, paredão nem outro bicho. Ninguém caça ninguém. */
export function atualizarBichosPegadas(bichos, estado, dt = 0.016, { chamadoManada = false } = {}) {
  const dtL = Math.max(0, Math.min(0.1, dt));
  const p = estado?.posicao ?? { x: 1094, y: 3, z: 20, modo: 'chao' };
  const eventos = [];
  let proximo = estado;

  for (const b of bichos) {
    b.fase += dtL;
    if (b.tipo === 'pescocudo') {
      const d = Math.hypot(p.x - b.x, p.z - b.z);
      const alvoLev = chamadoManada || d < 28 ? 1 : 0;
      b.levantando += (alvoLev - b.levantando) * Math.min(1, dtL * 2.5);
      b.y = Math.max(0, alturaDaIlhaDasPegadas(b.x, b.z));
      continue;
    }

    if (b.tipo === 'tres-dedos') {
      const ang = b.fase * 0.55;
      const nx = b.baseX + Math.cos(ang) * 6;
      const nz = b.baseZ + Math.sin(ang) * 5;
      const h = terrenoSeguroBicho(nx, nz);
      if (h !== null) {
        const dx = nx - b.x;
        const dz = nz - b.z;
        if (Math.hypot(dx, dz) > 0.01) b.giro = Math.atan2(dx, dz);
        b.x = nx;
        b.z = nz;
        b.y = Math.max(0, h);
      }
      continue;
    }

    if (b.tipo === 'cacador') {
      if (b.cooldownRegua > 0) b.cooldownRegua = Math.max(0, b.cooldownRegua - dtL);
      const d = Math.hypot(p.x - b.x, p.z - b.z);
      if (b.estadoRegua === 'quieto') {
        b.temRegua = false;
        if (d < 8 && b.cooldownRegua <= 0 && p.modo === 'chao') {
          b.estadoRegua = 'correndo';
          b.tempoRegua = 0;
          b.temRegua = true;
          eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE2.reguaRoubada, duracao: 5, chave: 'regua-roubada' });
        }
      } else {
        b.tempoRegua += dtL;
        if (b.estadoRegua === 'correndo') {
          const rx = b.x - p.x;
          const rz = b.z - p.z;
          const len = Math.hypot(rx, rz) || 1;
          const nx = b.x + (rx / len) * 6 * dtL;
          const nz = b.z + (rz / len) * 6 * dtL;
          const h = terrenoSeguroBicho(nx, nz);
          if (h !== null) {
            b.giro = Math.atan2(rx, rz);
            b.x = nx;
            b.z = nz;
            b.y = Math.max(0, h);
          }
          if (b.tempoRegua >= 3.2 || Math.hypot(b.x - b.baseX, b.z - b.baseZ) >= 20) {
            b.estadoRegua = 'voltando';
          }
        }
        // A régua volta sozinha para a mão dela em 5 s (só graça)
        if (b.tempoRegua >= 5) {
          b.temRegua = false;
          b.estadoRegua = 'quieto';
          b.cooldownRegua = 25;
        }
      }
      continue;
    }

    if (b.tipo === 'pterossauro') {
      const ang = b.fase * 0.25;
      const orbX = b.baseX + Math.cos(ang) * 42;
      const orbZ = b.baseZ + Math.sin(ang) * 42;
      const orbY = 44 + Math.sin(b.fase * 0.7) * 4;
      const pertoVoando = p.modo === 'voo' && Math.hypot(p.x - b.baseX, p.z - b.baseZ) < 110;
      b.junto = pertoVoando;
      const alvoX = pertoVoando ? p.x + 12 : orbX;
      const alvoZ = pertoVoando ? p.z + 4 : orbZ;
      const alvoY = pertoVoando ? Math.max(24, p.y + 2) : orbY;
      const dx = alvoX - b.x;
      const dz = alvoZ - b.z;
      const dy = alvoY - b.y;
      const k = Math.min(1, dtL * 1.4);
      b.x += dx * k;
      b.z += dz * k;
      b.y += dy * k;
      if (Math.hypot(dx, dz) > 0.05) b.giro = Math.atan2(dx, dz);
      if (pertoVoando && proximo && !proximo.caderno?.pterossauro) {
        const desc = descobrir(proximo, 'pterossauro', {
          dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
          quadrado: quadradoDe(b.x, b.z),
        });
        if (desc.nova) {
          proximo = desc.estado;
          eventos.push({ tipo: 'descoberta', id: 'pterossauro', entrada: desc.entrada }, { tipo: 'salvar' });
        }
      }
    }
  }

  // Separação simples entre bichos terrestres para nunca se atravessarem
  const terrestres = bichos.filter(b => b.tipo !== 'pterossauro');
  for (let i = 0; i < terrestres.length; i += 1) {
    for (let j = i + 1; j < terrestres.length; j += 1) {
      const a = terrestres[i];
      const b = terrestres[j];
      const minD = a.raio + b.raio;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d < minD) {
        const ux = d > 1e-4 ? dx / d : 1;
        const uz = d > 1e-4 ? dz / d : 0;
        const emp = (minD - d) * 0.5;
        const ha = terrenoSeguroBicho(a.x - ux * emp, a.z - uz * emp);
        const hb = terrenoSeguroBicho(b.x + ux * emp, b.z + uz * emp);
        if (ha !== null) { a.x -= ux * emp; a.z -= uz * emp; a.y = Math.max(0, ha); }
        if (hb !== null) { b.x += ux * emp; b.z += uz * emp; b.y = Math.max(0, hb); }
      }
    }
  }

  return { estado: proximo, eventos };
}

// ---------------------------------------------------------------------------------------------
// O filhote perdido (Etapa N2D): wrapper puro em cima de bando.js (sem editar bando.js)
// ---------------------------------------------------------------------------------------------

export const VELOCIDADE_FILHOTE_MS = 5;
const ESCALA_DT_FILHOTE = VELOCIDADE_FILHOTE_MS / VELOCIDADE_FILA;

export function criarFilhotePegadas(estado) {
  const ip = estadoPegadas(estado);
  const salvo = ip.dados?.filhote;
  const x = Number.isFinite(salvo?.x) ? salvo.x : LUGARES_PEGADAS.filhote.x;
  const z = Number.isFinite(salvo?.z) ? salvo.z : LUGARES_PEGADAS.filhote.z;
  const y = Math.max(0, alturaDaIlhaDasPegadas(x, z));
  return {
    bando: criarBando(['pescocudinho'], { pescocudinho: { x, y, z, giro: 0, pose: 'sentado' } }),
    x,
    y,
    z,
    giro: 0,
    ultimoBomX: x,
    ultimoBomZ: z,
    tempoPreso: 0,
    tempoDesdeSave: 0,
    cooldownEspera: 0,
    cooldownRio: 0,
    chamandoManada: 0,
    sentado: true,
  };
}

export function iniciarSeguimentoFilhote(estado) {
  const ip = estadoPegadas(estado);
  if (ip.etapa !== 'filhote' || ip.dados?.filhote?.seguindo) return { estado, eventos: [] };
  const x = ip.dados?.filhote?.x ?? LUGARES_PEGADAS.filhote.x;
  const z = ip.dados?.filhote?.z ?? LUGARES_PEGADAS.filhote.z;
  const novo = atualizarEstadoIlha(estado, 'pegadas', {
    dados: { ...ip.dados, filhote: { x, z, seguindo: true } },
  }, { daVez: 'pegadas' });
  return {
    estado: novo,
    eventos: [
      { tipo: 'falaIlha', texto: FALAS_FASE2.encontraFilhote, duracao: 6, chave: 'encontra-filhote' },
      { tipo: 'salvar' },
    ],
  };
}

export function atualizarFilhotePegadas(filhote, estado, dt = 0.016) {
  const dtL = Math.max(0, Math.min(0.1, dt));
  const eventos = [];
  if (!filhote || !estado?.alem?.aberta) return { estado, eventos, chamadoManada: false };
  if (filhote.chamandoManada > 0) {
    filhote.chamandoManada = Math.max(0, filhote.chamandoManada - dtL);
  }
  const ip = estadoPegadas(estado);
  if (ip.etapa !== 'filhote') {
    return { estado, eventos, chamadoManada: filhote.chamandoManada > 0 };
  }

  filhote.cooldownEspera = Math.max(0, filhote.cooldownEspera - dtL);
  filhote.cooldownRio = Math.max(0, filhote.cooldownRio - dtL);
  const p = estado.posicao ?? { x: 1094, y: 3, z: 20, modo: 'chao' };

  if (!ip.dados?.filhote?.seguindo) {
    filhote.sentado = true;
    return { estado, eventos, chamadoManada: false };
  }

  // Chegada perto da manada (<= 20 m): momento grande e avança para `fujao`
  const dManada = Math.hypot(filhote.x - LUGARES_PEGADAS.manada.x, filhote.z - LUGARES_PEGADAS.manada.z);
  if (dManada <= 20) {
    filhote.x = LUGARES_PEGADAS.manada.x - 10;
    filhote.z = LUGARES_PEGADAS.manada.z + 8;
    filhote.y = Math.max(0, alturaDaIlhaDasPegadas(filhote.x, filhote.z));
    filhote.chamandoManada = 6;
    const novo = atualizarEstadoIlha(estado, 'pegadas', {
      etapa: 'fujao',
      feitos: [...ip.feitos, 'filhote'],
      dados: { ...ip.dados, filhote: { x: filhote.x, z: filhote.z, seguindo: false, reunido: true } },
    }, { daVez: 'pegadas' });
    eventos.push(
      { tipo: 'chamadoManada' },
      { tipo: 'falaIlha', texto: 'A manada inteira levantou o pescoço para agradecer!', duracao: 8, chave: 'chamado-manada' },
      { tipo: 'salvar' },
    );
    return { estado: novo, eventos, chamadoManada: true };
  }

  const alturaChaoLider = Math.max(0, alturaDaIlhaDasPegadas(p.x, p.z));
  const distLider = Math.hypot(p.x - filhote.x, p.z - filhote.z);
  const voandoAlto = p.modo === 'voo' && p.y - alturaChaoLider > 12;

  // Mais de 40 m ou voando alto demais: senta e chama 1x a cada 20 s (sem teleporte)
  if (distLider > 40 || voandoAlto) {
    filhote.sentado = true;
    if (filhote.cooldownEspera <= 0) {
      filhote.cooldownEspera = 20;
      eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE2.filhoteEsperando, duracao: 6, chave: 'filhote-esperando' });
    }
    return { estado, eventos, chamadoManada: false };
  }

  // Segue em fila usando bando.js a exatos 5 m/s
  const antX = filhote.x;
  const antZ = filhote.z;
  const chaoFn = (x, z) => Math.max(0, alturaDaIlhaDasPegadas(x, z));
  const proxBando = passoDoBando(
    filhote.bando,
    { x: p.x, y: p.y, z: p.z, direcao: p.direcao ?? 0, modo: p.modo, velocidade: p.velocidade ?? 0, vy: p.vy ?? 0 },
    dtL * ESCALA_DT_FILHOTE,
    { modo: 'fila', chao: chaoFn },
  );
  const f = proxBando.filhotes.pescocudinho;
  const hNovo = alturaDaIlhaDasPegadas(f.x, f.z);

  if (!Number.isFinite(hNovo) || hNovo < -1.2) {
    // Rio fundo: para na margem e avisa com o dragão-folha
    filhote.sentado = true;
    filhote.giro = Math.atan2(p.x - filhote.x, p.z - filhote.z);
    if (filhote.cooldownRio <= 0) {
      filhote.cooldownRio = 12;
      eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE2.rioFundo, falante: 'Dragão-folha', duracao: 7, chave: 'rio-fundo' });
    }
  } else {
    filhote.bando = proxBando;
    filhote.x = f.x;
    filhote.z = f.z;
    filhote.y = Math.max(0, hNovo);
    filhote.giro = f.giro;
    filhote.sentado = false;
    filhote.ultimoBomX = f.x;
    filhote.ultimoBomZ = f.z;
  }

  // Recuperação de preso em 10 s
  const andou = Math.hypot(filhote.x - antX, filhote.z - antZ);
  if (distLider > 6 && andou < 0.05 * dtL * 10) {
    filhote.tempoPreso += dtL;
    if (filhote.tempoPreso >= 10) {
      filhote.x = filhote.ultimoBomX;
      filhote.z = filhote.ultimoBomZ;
      filhote.y = Math.max(0, alturaDaIlhaDasPegadas(filhote.x, filhote.z));
      filhote.tempoPreso = 0;
    }
  } else {
    filhote.tempoPreso = 0;
  }

  // Salva posição a cada 5 s
  let proximo = estado;
  filhote.tempoDesdeSave += dtL;
  if (filhote.tempoDesdeSave >= 5) {
    filhote.tempoDesdeSave = 0;
    proximo = atualizarEstadoIlha(estado, 'pegadas', {
      dados: { ...ip.dados, filhote: { x: Number(filhote.x.toFixed(2)), z: Number(filhote.z.toFixed(2)), seguindo: true } },
    }, { daVez: 'pegadas' });
    eventos.push({ tipo: 'salvar' });
  }
  return { estado: proximo, eventos, chamadoManada: false };
}

/** Atualização pura da Ilha das Pegadas por quadro. */
export function atualizarFase2(estado, _entrada, _dt) {
  if (!estado?.alem?.aberta || folhaDe(estado.posicao?.x ?? 0) !== 2) {
    return { estado, eventos: [] };
  }
  let proximo = estado;
  const eventos = [];
  const p = estado.posicao;
  const dIlha = Math.hypot(p.x - ILHA_DAS_PEGADAS.x, p.z - ILHA_DAS_PEGADAS.z);
  if (dIlha <= ILHA_DAS_PEGADAS.raio && !proximo.caderno?.['ilha-das-pegadas']) {
    const desc = descobrir(proximo, 'ilha-das-pegadas', {
      dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
      quadrado: quadradoDe(p.x, p.z),
    });
    if (desc.nova) {
      proximo = desc.estado;
      eventos.push({ tipo: 'descoberta', id: 'ilha-das-pegadas', entrada: desc.entrada }, { tipo: 'salvar' });
    }
  }
  // Quando pousar/chegar perto do farol na primeira vez na ilha, garante `daVez = 'pegadas'`
  if (dIlha <= ILHA_DAS_PEGADAS.raio * 0.9 && proximo.alem.daVez !== 'pegadas' && proximo.alem.etapa === 'pegadas') {
    proximo = { ...proximo, alem: { ...proximo.alem, daVez: 'pegadas' } };
  }
  return { estado: proximo, eventos };
}
