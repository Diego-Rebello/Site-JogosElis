// alem-fase2.js — lógica pura da Fase 2 (“Ilha das Pegadas”) do “Além da névoa” (Etapas N2A–N2E).

import { descobrir } from './caderno.js';
import { folhaDe } from './folhas.js';
import {
  ILHA_DAS_PEGADAS, LUGARES_PEGADAS, PEGADONA, TRILHAS_PEGADAS,
  alturaDaIlhaDasPegadas,
} from './ilha-das-pegadas.js';
import { PECAS_DO_ACAMPAMENTO } from './travessia.js';
import { VELOCIDADE_FILA, criarBando, passoDoBando } from './bando.js';
import { inclinacao, quadradoDe } from './mundo.js';
import { circuloNaFaixa, obstaculosPerto } from './obstaculos.js';
import { atualizarEstadoIlha, estadoDaIlha } from './alem-ilhas.js';
import { rumoPorExtenso } from './falas.js';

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
  ilhaFim: '16 metros de perna? Nem eu conheço alguém desse tamanho… O primeiro farol está aceso. Muito bem!',
  manadaChamou: 'A manada inteira levantou o pescoço para agradecer!',
});

// Quem fala na caixa: `{ nome, figura }`, como nas outras falas do jogo (hud.js).
const FALANTE_FOLHA = Object.freeze({ nome: 'Dragão-folha', figura: 'pinheiro' });
const falanteDoFujao = estado => ({ nome: estado?.ilhaNova?.filhotes?.brasa?.nome || 'Filhote brasa', figura: 'fogo' });
const falanteDela = estado => ({ nome: estado?.dragao?.nome || 'Dragão', figura: 'dragao' });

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

/**
 * As respostas, na ordem dos botões. A certa muda de lugar de uma trilha para a outra: se fosse sempre o botão
 * do meio, ou sempre a maior conta, dava para acertar sem olhar a régua.
 */
const OPCOES_DA_REGUA = Object.freeze({ fina: [15, 20, 25], gordinha: [25, 30, 35], redonda: [45, 60, 75], pegadona: [2, 3, 4] });
const ORDEM_DA_CONTA = Object.freeze({ fina: [1, 0, 2], gordinha: [0, 2, 1], redonda: [2, 1, 0] });

export function opcoesRegua(trilhaId) {
  const t = trilhaPorId(trilhaId);
  if (!t) return [];
  return [...OPCOES_DA_REGUA[t.id]];
}

/**
 * Opções da conta (perna = 4 × pegada):
 * - trilhas normais: `[certa, 2 × pegada, pegada + 4]`;
 * - pegadona (4 m): 4×2 e 4+4 empatam em 8, então usa 8, 12 e 16.
 */
export function opcoesConta(trilhaId) {
  const t = trilhaPorId(trilhaId);
  if (!t) return [];
  if (t.id === 'pegadona') return [8, 16, 12];
  const respostas = [t.pernaCm, t.pegadaCm * 2, t.pegadaCm + 4];
  return ORDEM_DA_CONTA[t.id].map(i => respostas[i]);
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

/** Só as pegadas de 3 dedos têm dedo do meio: a redonda e a de 4 m se medem de uma ponta à outra. */
export const temDedoDoMeio = trilhaId => trilhaId === 'fina' || trilhaId === 'gordinha';

export function dicaDaRegua(trilhaId, passoAtual, tentativa = 1, ultimaDica = '') {
  const t = trilhaPorId(trilhaId);
  if (!t) return 'Observe a pegada com calma.';
  const med = t.id === 'pegadona' ? t.pegadaM : t.pegadaCm;
  const un = t.unidade;
  if (passoAtual === 'ler') {
    return escolherDicaSemRepetir([
      temDedoDoMeio(t.id) ? 'Olhe o número bem na ponta do dedo do meio.' : 'Olhe o número bem onde a pegada termina.',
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
  if (ip.feitos.includes(trilhaId)) return 'pronta';
  if (estado?.nivel === 'passeio') return 'dono'; // a régua já diz o número, e a conta já vem pronta
  const salvo = ip.dados?.reguaProgresso?.[trilhaId];
  return ['conta', 'dono'].includes(salvo) ? salvo : 'ler';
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
    const r = rumoPorExtenso(rumoEntre ? rumoEntre(pos, alvo) : 'L');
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
      const r = rumoPorExtenso(rumoEntre ? rumoEntre(pos, alvo) : 'L');
      if (nivel === 'passeio') texto = 'Um filhotinho está chamando. Siga a seta!';
      else if (nivel === 'aventura') texto = `Um filhotinho se perdeu da manada, a ${r} daqui.`;
      else texto = `Um filhotinho chama no quadrado ${q}. A manada está do outro lado do rio.`;
    } else {
      const raso = LUGARES_PEGADAS.raso;
      const fx = fDados.x ?? LUGARES_PEGADAS.filhote.x;
      const passouRaso = fx > raso.x - 4;
      alvo = nivel === 'passeio' && !passouRaso ? raso : LUGARES_PEGADAS.manada;
      const q = quadradoDe(LUGARES_PEGADAS.manada.x, LUGARES_PEGADAS.manada.z);
      const r = rumoPorExtenso(rumoEntre ? rumoEntre(pos, LUGARES_PEGADAS.manada) : 'L');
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
export function conversarComFolhaNoVale(estado, { rumoEntre } = {}) {
  const p = estadoPegadas(estado);
  if (p.etapa === 'amigo') {
    const novo = atualizarEstadoIlha(estado, 'pegadas', { etapa: 'trilhas' }, { daVez: 'pegadas' });
    return {
      estado: novo,
      fala: FALAS_FASE2.amigoInicio,
      eventos: [{ tipo: 'falaIlha', texto: FALAS_FASE2.amigoInicio, falante: FALANTE_FOLHA, duracao: 8 }, { tipo: 'salvar' }],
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
      eventos: [{ tipo: 'falaIlha', texto: FALAS_FASE2.ilhaFim, falante: FALANTE_FOLHA, duracao: 9 }, { tipo: 'salvar' }],
    };
  }
  // No meio do caminho, ele repete a pista da vez; com a ilha pronta, a última conversa.
  const fala = p.etapa === 'trilhas'
    ? FALAS_FASE2.amigoInicio
    : (pistaDaFase2(estado, estado?.nivel ?? 'aventura', { rumoEntre })?.texto ?? FALAS_FASE2.ilhaFim);
  return {
    estado,
    fala,
    eventos: [{ tipo: 'falaIlha', texto: fala, falante: FALANTE_FOLHA, duracao: 7 }],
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
  if (ip.etapa !== 'amigo') {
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
      // Depois de medida, ela só responde se não houver nada melhor: o ramo fica logo ao lado.
      const jaMedida = ip.feitos.includes('pegadona') ? RAIO_PEGADAS_E.ramo : 0;
      lista.push({ dist: dpg + jaMedida, acao: { tipo: 'alem-pegadona', rotulo: 'E: medir a pegada gigante' } });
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
  const brasa = falanteDoFujao(estado);
  const novo = atualizarEstadoIlha(estado, 'pegadas', { etapa: 'farol' }, { daVez: 'pegadas' });
  return {
    estado: novo,
    eventos: [
      { tipo: 'falaIlha', texto: FALAS_FASE2.fujaoSaiu, falante: brasa, duracao: 6, chave: 'fujao-brasa' },
      { tipo: 'falaIlha', texto: FALAS_FASE2.farolAntes, falante: brasa, duracao: 7, chave: 'farol-antes' },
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
      { tipo: 'falaIlha', texto: FALAS_FASE2.ramoGuardado, falante: falanteDela(estado), duracao: 6, chave: 'ramo-guardado' },
      { tipo: 'salvar' },
    ],
  };
}

/** Acende o farol da Ilha das Pegadas (Etapa N2E), seja qual for o poder escolhido. */
export function acenderFarolPegadas(estado) {
  const farois = Array.isArray(estado?.alem?.farois) ? estado.alem.farois : [];
  if (farois.includes('pegadas') || estadoPegadas(estado).etapa !== 'farol') return { estado, eventos: [] };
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
    { tipo: 'descartarFala', chave: 'fujao-brasa' },
    { tipo: 'descartarFala', chave: 'farol-antes' }, // “este farol está tão frio” com ele já aceso
    { tipo: 'falaIlha', texto: FALAS_FASE2.farolAceso, falante: falanteDoFujao(estado), duracao: 8, chave: 'farol-aceso' },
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
// Andar no vale: vale para os bichos (N2C) e para o filhote perdido (N2D)
// ---------------------------------------------------------------------------------------------

/** Os desvios tentados quando o caminho reto está fechado, do menor para o maior (radianos). */
const DESVIOS = Object.freeze([0, 0.35, 0.7, 1.05, 1.4]);
/** Subida ou descida máxima por metro andado: o vale passa, os paredões e o vulcão não. */
const LADEIRA_MAXIMA = 1.4;
/** Os bichos do vale (não o filhote) ficam no chão quase plano: nunca numa encosta. */
const LADEIRA_DOS_BICHOS = 0.55;

/**
 * A altura do chão em (x, z), ou `null` se um bicho com esse raio não cabe ali: fundo demais, fora da ilha,
 * dentro de árvore, pedra ou farol, ou em cima de outro bicho.
 */
function chaoLivre(x, z, { raio = 1, fundoMaximo = 0.95, ladeira = Infinity, outros = [], eu = null } = {}) {
  if (Math.hypot(x - ILHA_DAS_PEGADAS.x, z - ILHA_DAS_PEGADAS.z) > ILHA_DAS_PEGADAS.raio * 0.9) return null;
  const h = alturaDaIlhaDasPegadas(x, z);
  if (!Number.isFinite(h) || h < -fundoMaximo) return null;
  if (ladeira < Infinity && inclinacao(x, z) > ladeira) return null;
  for (const o of obstaculosPerto(x, z)) {
    const c = circuloNaFaixa(o, h, h + 2);
    if (c && Math.hypot(x - c.x, z - c.z) < c.raio + raio) return null;
  }
  for (const o of outros) {
    if (o !== eu && o.tipo !== 'pterossauro' && Math.hypot(x - o.x, z - o.z) < o.raio + raio) return null;
  }
  return h;
}

/**
 * Um passo de `bicho` até (tx, tz), desviando para o lado quando o caminho reto está fechado. Quem já está num
 * lugar ruim (outro bicho chegou perto) pode sair dele. Devolve quantos metros andou; 0 é “não deu”.
 */
function darPasso(bicho, tx, tz, metros, opcoes = {}) {
  const dx = tx - bicho.x;
  const dz = tz - bicho.z;
  const falta = Math.hypot(dx, dz);
  if (falta < 0.02 || metros <= 0) return 0;
  const passo = Math.min(falta, metros);
  const reto = Math.atan2(dx, dz);
  const hAqui = alturaDaIlhaDasPegadas(bicho.x, bicho.z);
  const lado = bicho.ladoDoDesvio ?? 1;
  for (const desvio of DESVIOS) {
    for (const s of desvio === 0 ? [1] : [lado, -lado]) {
      const g = reto + desvio * s;
      const x = bicho.x + Math.sin(g) * passo;
      const z = bicho.z + Math.cos(g) * passo;
      const h = chaoLivre(x, z, { ...opcoes, eu: bicho });
      if (h === null || Math.abs(h - hAqui) > LADEIRA_MAXIMA * passo + 0.02) continue;
      if (desvio !== 0) bicho.ladoDoDesvio = s; // não fica trocando de lado na mesma beirada
      bicho.x = x;
      bicho.z = z;
      bicho.y = h;
      bicho.giro = g;
      return passo;
    }
  }
  return 0;
}

const olharPara = (bicho, alvo) => { bicho.giro = Math.atan2(alvo.x - bicho.x, alvo.z - bicho.z); };

// ---------------------------------------------------------------------------------------------
// Os 9 bichos do vale (Etapa N2C): 5 pescoçudos, 2 três-dedos, 1 caçador pequeno e 1 pterossauro
// ---------------------------------------------------------------------------------------------

const OFFSETS_MANADA = Object.freeze([
  [0, 0], [-10, -8], [10, -7], [-11, 9], [11, 10],
]);
/** O lugar do filhote no meio da manada: livre dos 5 adultos e do lado de quem vem do raso. */
export const LUGAR_NA_MANADA = Object.freeze({
  x: LUGARES_PEGADAS.manada.x - 2.5, z: LUGARES_PEGADAS.manada.z + 8,
});
const VOLTA_DO_PTEROSSAURO = Object.freeze({ x: 1300, z: -48, raio: 42, altura: 44, alcance: 110 });
/** O roubo da régua (só graça): chega cheirando, corre 20 m, larga, olha, e em 5 s ela volta para a mão dela. */
const REGUA_ROUBADA = Object.freeze({ percebe: 14, desiste: 22, pega: 2.8, corre: 20, volta: 5, olha: 7, descanso: 40 });

function bichoDoChao(id, tipo, entradaId, x, z, raio, resto = {}) {
  return {
    id, tipo, entradaId, x, z, raio,
    y: Math.max(0, alturaDaIlhaDasPegadas(x, z)),
    baseX: x,
    baseZ: z,
    giro: 0,
    fase: 0,
    andando: false,
    ...resto,
  };
}

export function criarBichosPegadas() {
  const M = LUGARES_PEGADAS.manada;
  const TD = LUGARES_PEGADAS.trilhaGordinha;
  const CA = LUGARES_PEGADAS.trilhaFina;
  const V = VOLTA_DO_PTEROSSAURO;
  return [
    ...OFFSETS_MANADA.map(([ox, oz], i) => bichoDoChao(`pescocudo-${i}`, 'pescocudo', 'pescocudo', M.x + ox, M.z + oz, 3.2, {
      giro: Math.atan2(-ox, -oz), fase: i * 1.3, levantando: 0,
    })),
    ...[[-4, -2], [5, -6]].map(([ox, oz], i) => bichoDoChao(`tres-dedos-${i}`, 'tres-dedos', 'tres-dedos', TD.donoX + ox, TD.donoZ + oz, 1.6, {
      giro: i * 2.1, fase: i * 2.4, volta: i * Math.PI, alvo: null, espera: 0.6 + i, tempoCorrendo: 0,
    })),
    bichoDoChao('cacador-0', 'cacador', 'cacador-pequeno', CA.donoX, CA.donoZ, 1.4, {
      estadoRegua: 'quieto', // 'quieto' | 'cheirando' | 'correndo' | 'olhando' | 'voltando'
      tempoRegua: 0,
      correu: 0,
      temRegua: false,
      reguaNoChao: null,
      cooldownRegua: 0,
    }),
    {
      id: 'pterossauro-0',
      tipo: 'pterossauro',
      entradaId: 'pterossauro',
      x: V.x + V.raio,
      z: V.z,
      y: V.altura,
      giro: 0,
      raio: 2.0,
      fase: 0,
      junto: false,
    },
  ];
}

/** Corre, para, olha e corre de novo: em volta dela, se ela está por perto; senão, em volta de casa. */
function passoDoTresDedos(b, p, dt, outros) {
  b.andando = false;
  if (b.espera > 0) {
    b.espera -= dt;
    if (Math.hypot(p.x - b.x, p.z - b.z) < 40) olharPara(b, p);
    return;
  }
  if (!b.alvo) {
    const elaPerto = p.modo === 'chao' && Math.hypot(p.x - b.baseX, p.z - b.baseZ) < 16;
    const meio = elaPerto ? p : { x: b.baseX, z: b.baseZ };
    for (let i = 0; i < 8 && !b.alvo; i += 1) {
      b.volta += 1.1;
      const alvo = { x: meio.x + Math.cos(b.volta) * 7, z: meio.z + Math.sin(b.volta) * 7 };
      if (Math.hypot(alvo.x - b.baseX, alvo.z - b.baseZ) < 22 && chaoLivre(alvo.x, alvo.z, { raio: b.raio, ladeira: LADEIRA_DOS_BICHOS, outros, eu: b }) !== null) {
        b.alvo = alvo;
      }
    }
    b.tempoCorrendo = 0;
    if (!b.alvo) { b.espera = 1; return; }
  }
  b.tempoCorrendo += dt;
  const andou = darPasso(b, b.alvo.x, b.alvo.z, 5.5 * dt, { raio: b.raio, ladeira: LADEIRA_DOS_BICHOS, outros });
  b.andando = andou > 0;
  if (andou === 0 || b.tempoCorrendo > 3 || Math.hypot(b.alvo.x - b.x, b.alvo.z - b.z) < 0.6) {
    b.alvo = null;
    b.espera = 1 + (b.volta % 1);
  }
}

function passoDoCacador(b, estado, p, dt, outros, comRegua, eventos) {
  const R = REGUA_ROUBADA;
  const d = Math.hypot(p.x - b.x, p.z - b.z);
  const andar = (x, z, velocidade) => {
    const andou = darPasso(b, x, z, velocidade * dt, { raio: b.raio, ladeira: LADEIRA_DOS_BICHOS, outros });
    b.andando = andou > 0;
    return andou;
  };
  b.andando = false;
  b.cooldownRegua = Math.max(0, b.cooldownRegua - dt);
  if (b.estadoRegua === 'quieto' && comRegua && p.modo === 'chao' && d < R.percebe && b.cooldownRegua === 0) {
    b.estadoRegua = 'cheirando';
    b.tempoRegua = 0;
  }
  if (b.estadoRegua === 'cheirando') {
    b.tempoRegua += dt;
    if (d <= R.pega) {
      b.estadoRegua = 'correndo';
      b.tempoRegua = 0;
      b.correu = 0;
      b.temRegua = true;
      eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE2.reguaRoubada, falante: falanteDela(estado), duracao: 5, chave: 'regua-roubada' });
    } else if (p.modo !== 'chao' || d > R.desiste || b.tempoRegua > 8 || andar(p.x, p.z, 3.5) === 0) {
      b.estadoRegua = 'voltando';
      b.tempoRegua = 0;
      b.cooldownRegua = 6;
    }
    return;
  }
  if (b.estadoRegua === 'correndo' || b.estadoRegua === 'olhando') {
    b.tempoRegua += dt;
    if (b.estadoRegua === 'correndo') {
      const longe = d || 1;
      const andou = andar(b.x + ((b.x - p.x) / longe) * 6 + (d ? 0 : 6), b.z + ((b.z - p.z) / longe) * 6, 6.5);
      b.correu += andou;
      if (andou === 0 || b.correu >= R.corre) {
        b.estadoRegua = 'olhando';
        b.temRegua = false;
        b.reguaNoChao = { x: b.x + Math.sin(b.giro) * 1.6, z: b.z + Math.cos(b.giro) * 1.6 };
      }
    } else {
      olharPara(b, p);
    }
    if (b.tempoRegua >= R.volta) {
      b.temRegua = false;
      b.reguaNoChao = null;
      if (b.estadoRegua === 'correndo') b.estadoRegua = 'olhando';
    }
    if (b.tempoRegua >= R.olha) {
      b.estadoRegua = 'voltando';
      b.tempoRegua = 0;
      b.cooldownRegua = R.descanso;
    }
    return;
  }
  if (b.estadoRegua === 'voltando') {
    b.tempoRegua += dt;
    const chegou = Math.hypot(b.baseX - b.x, b.baseZ - b.z) < 0.6;
    if (chegou || b.tempoRegua > 20 || andar(b.baseX, b.baseZ, 3) === 0) b.estadoRegua = 'quieto';
  }
}

/** Plana em volta do vulcão e, quando ela passa voando, vem para o lado dela. Sempre acima do chão. */
function passoDoPterossauro(b, p, dt) {
  const V = VOLTA_DO_PTEROSSAURO;
  b.junto = p.modo === 'voo' && Math.hypot(p.x - V.x, p.z - V.z) < V.alcance;
  const ang = b.fase * 0.25;
  const rad = ((p.direcao ?? 0) * Math.PI) / 180;
  const alvo = b.junto
    ? { x: p.x + Math.cos(rad) * 9, y: p.y + 1.5, z: p.z + Math.sin(rad) * 9 }
    : { x: V.x + Math.cos(ang) * V.raio, y: V.altura + Math.sin(b.fase * 0.7) * 4, z: V.z + Math.sin(ang) * V.raio };
  const dx = alvo.x - b.x;
  const dy = alvo.y - b.y;
  const dz = alvo.z - b.z;
  const falta = Math.hypot(dx, dy, dz);
  const passo = Math.min(falta * Math.min(1, dt * 2.2), 34 * dt);
  if (falta > 1e-4) {
    b.x += (dx / falta) * passo;
    b.y += (dy / falta) * passo;
    b.z += (dz / falta) * passo;
  }
  b.y = Math.max(b.y, Math.max(0, alturaDaIlhaDasPegadas(b.x, b.z)) + 6);
  // de longe, olha para onde vai; ao lado dela, para onde ela olha
  const giroAlvo = Math.hypot(dx, dz) > 6 ? Math.atan2(dx, dz) : (b.junto ? Math.PI - rad : Math.atan2(-Math.sin(ang), Math.cos(ang)));
  const dif = Math.atan2(Math.sin(giroAlvo - b.giro), Math.cos(giroAlvo - b.giro));
  b.giro += dif * Math.min(1, dt * 3);
}

/** Atualiza os 9 bichos do vale. Ninguém caça ninguém: nenhum persegue outro nem ela. */
export function atualizarBichosPegadas(bichos, estado, dt = 0.016, { chamadoManada = false } = {}) {
  const dtL = Math.max(0, Math.min(0.1, dt));
  const p = estado?.posicao ?? { x: 1094, y: 3, z: 20, modo: 'chao' };
  const comRegua = estadoPegadas(estado).etapa !== 'amigo';
  const eventos = [];
  let proximo = estado;

  for (const b of bichos) {
    b.fase += dtL;
    if (b.tipo === 'pescocudo') {
      const alvoLev = chamadoManada || Math.hypot(p.x - b.x, p.z - b.z) < 28 ? 1 : 0;
      b.levantando += (alvoLev - b.levantando) * Math.min(1, dtL * 2.5);
    } else if (b.tipo === 'tres-dedos') {
      passoDoTresDedos(b, p, dtL, bichos);
    } else if (b.tipo === 'cacador') {
      passoDoCacador(b, estado, p, dtL, bichos, comRegua, eventos);
    } else {
      passoDoPterossauro(b, p, dtL);
      const aoLado = b.junto && Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z) < 30;
      if (aoLado && proximo && !proximo.caderno?.pterossauro) {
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
  return { estado: proximo, eventos };
}

// ---------------------------------------------------------------------------------------------
// O filhote perdido (Etapa N2D): o passo é o de bando.js, com uma ordem de um só
// ---------------------------------------------------------------------------------------------

export const VELOCIDADE_FILHOTE_MS = 5;
const ESCALA_DT_FILHOTE = VELOCIDADE_FILHOTE_MS / VELOCIDADE_FILA;
/** Até onde ele entra na água (3.6): 1,2 m. No raso (0,65 m) ele passa; no resto do rio, não. */
const PISO_DO_FILHOTE = Object.freeze({ raio: 0.9, fundoMaximo: 1.2 });
const ESPERA_DO_FILHOTE = Object.freeze({ longe: 40, alto: 12, fala: 20, falaRio: 12, chama: 14, ouve: 110, preso: 10 });
/**
 * A que distância do meio da manada ele já corre sozinho. Os adultos ocupam 15 m e ele anda uns 4 m atrás dela: com
 * os 20 m do plano, ela tinha de entrar no meio das pernas deles para a história seguir.
 */
const CHEGOU_NA_MANADA = 26;
/** A cada quantos metros fica um ponto de passagem, para onde ele volta se ficar preso. */
const PASSO_DA_PASSAGEM = 6;

const chaoDoFilhote = (x, z) => Math.max(-PISO_DO_FILHOTE.fundoMaximo, alturaDaIlhaDasPegadas(x, z));

/** O bando de um só, parado em (x, z), com o rastro vazio: o próximo passo é direto para perto dela. */
const bandoDeUm = (x, z, giro = 0) => criarBando(['pescocudinho'], {
  pescocudinho: { x, y: Math.max(0, alturaDaIlhaDasPegadas(x, z)), z, giro, pose: 'sentado' },
});

export function criarFilhotePegadas(estado) {
  const { etapa, dados } = estadoPegadas(estado);
  const entregue = ETAPAS_PEGADAS.indexOf(etapa) > ETAPAS_PEGADAS.indexOf('filhote');
  const lugar = entregue ? LUGAR_NA_MANADA : LUGARES_PEGADAS.filhote;
  const salvo = dados?.filhote;
  const x = Number.isFinite(salvo?.x) ? salvo.x : lugar.x;
  const z = Number.isFinite(salvo?.z) ? salvo.z : lugar.z;
  return {
    bando: bandoDeUm(x, z),
    x,
    y: chaoDoFilhote(x, z),
    z,
    giro: 0,
    passagens: [{ x, z }],
    voltandoPara: null,
    tempoPreso: 0,
    tempoDesdeSave: 0,
    cooldownEspera: 0,
    cooldownRio: 0,
    cooldownChamado: 2,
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
      { tipo: 'falaIlha', texto: FALAS_FASE2.encontraFilhote, falante: falanteDela(estado), duracao: 6, chave: 'encontra-filhote' },
      { tipo: 'salvar' },
    ],
  };
}

/** Um passo atrás dela, pelo rastro. Se o rastro passa pelo fundo, ele procura a volta pela beirada. */
function seguirEla(f, p, dt) {
  const prox = passoDoBando(
    f.bando,
    { ...p, y: Math.max(0, alturaDaIlhaDasPegadas(p.x, p.z)) }, // ele anda no chão: a altura dela não conta
    dt * ESCALA_DT_FILHOTE,
    { modo: 'fila', chao: (x, z) => Math.max(0, alturaDaIlhaDasPegadas(x, z)) },
  );
  const alvo = prox.filhotes.pescocudinho;
  const metros = Math.hypot(alvo.x - f.x, alvo.z - f.z);
  if (metros < 1e-3) { f.bando = prox; return 0; }
  const deOnde = { x: f.x, z: f.z };
  const andou = darPasso(f, f.x + ((alvo.x - f.x) / metros) * 3, f.z + ((alvo.z - f.z) / metros) * 3,
    Math.min(metros, VELOCIDADE_FILHOTE_MS * dt), PISO_DO_FILHOTE);
  const saiuDoRastro = Math.hypot(alvo.x - f.x, alvo.z - f.z) > 1e-3;
  // Fora do rastro, o que ficou para trás não serve mais: o fio recomeça dele direto até ela.
  f.bando = saiuDoRastro ? bandoDeUm(f.x, f.z, f.giro) : prox;
  return andou > 0 ? Math.hypot(f.x - deOnde.x, f.z - deOnde.z) : 0;
}

export function atualizarFilhotePegadas(filhote, estado, dt = 0.016) {
  const dtL = Math.max(0, Math.min(0.1, dt));
  const eventos = [];
  if (!filhote || !estado?.alem?.aberta) return { estado, eventos, chamadoManada: false };
  const f = filhote;
  f.chamandoManada = Math.max(0, f.chamandoManada - dtL);
  const ip = estadoPegadas(estado);
  if (ip.etapa !== 'filhote') {
    // Já entregue: corre na frente até o meio da manada, que está chamando.
    const chegando = Boolean(ip.dados?.filhote?.reunido)
      && darPasso(f, LUGAR_NA_MANADA.x, LUGAR_NA_MANADA.z, 7 * dtL, { ...PISO_DO_FILHOTE, outros: f.manada ?? [] }) > 0;
    f.sentado = !chegando;
    return { estado, eventos, chamadoManada: f.chamandoManada > 0 };
  }

  const p = estado.posicao ?? { x: 1094, y: 3, z: 20, modo: 'chao' };
  const distLider = Math.hypot(p.x - f.x, p.z - f.z);
  f.cooldownEspera = Math.max(0, f.cooldownEspera - dtL);
  f.cooldownRio = Math.max(0, f.cooldownRio - dtL);
  f.cooldownChamado = Math.max(0, f.cooldownChamado - dtL);
  const chamar = () => {
    if (f.cooldownChamado > 0 || distLider > ESPERA_DO_FILHOTE.ouve) return;
    f.cooldownChamado = ESPERA_DO_FILHOTE.chama;
    eventos.push({ tipo: 'cantoNota', nota: 4, pos: { x: f.x, y: f.y, z: f.z } });
  };

  if (!ip.dados?.filhote?.seguindo) {
    f.sentado = true;
    if (distLider > 8) chamar();
    return { estado, eventos, chamadoManada: false };
  }

  // Perto da manada, ele corre na frente: momento grande, e a etapa passa para `fujao`.
  if (Math.hypot(f.x - LUGARES_PEGADAS.manada.x, f.z - LUGARES_PEGADAS.manada.z) <= CHEGOU_NA_MANADA) {
    f.chamandoManada = 7;
    const novo = atualizarEstadoIlha(estado, 'pegadas', {
      etapa: 'fujao',
      feitos: [...ip.feitos, 'filhote'],
      dados: { ...ip.dados, filhote: { ...LUGAR_NA_MANADA, seguindo: false, reunido: true } },
    }, { daVez: 'pegadas' });
    eventos.push(
      { tipo: 'chamadoManada', pos: { x: LUGARES_PEGADAS.manada.x, y: LUGARES_PEGADAS.manada.altura + 8, z: LUGARES_PEGADAS.manada.z } },
      { tipo: 'falaIlha', texto: FALAS_FASE2.manadaChamou, duracao: 8, chave: 'chamado-manada' },
      { tipo: 'salvar' },
    );
    return { estado: novo, eventos, chamadoManada: true };
  }

  // Longe ou alto demais: senta e chama, sem se teletransportar.
  const voandoAlto = p.modo === 'voo' && p.y - Math.max(0, alturaDaIlhaDasPegadas(p.x, p.z)) > ESPERA_DO_FILHOTE.alto;
  if (distLider > ESPERA_DO_FILHOTE.longe || voandoAlto) {
    f.sentado = true;
    f.tempoPreso = 0;
    chamar();
    if (f.cooldownEspera <= 0) {
      f.cooldownEspera = ESPERA_DO_FILHOTE.fala;
      eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE2.filhoteEsperando, duracao: 6, chave: 'filhote-esperando' });
    }
    return { estado, eventos, chamadoManada: false };
  }

  let andou = 0;
  if (f.voltandoPara) {
    andou = darPasso(f, f.voltandoPara.x, f.voltandoPara.z, VELOCIDADE_FILHOTE_MS * dtL, PISO_DO_FILHOTE);
    if (andou === 0 || Math.hypot(f.voltandoPara.x - f.x, f.voltandoPara.z - f.z) < 0.3) {
      f.voltandoPara = null;
      f.bando = bandoDeUm(f.x, f.z, f.giro);
    }
  } else {
    andou = seguirEla(f, p, dtL);
  }
  f.y = chaoDoFilhote(f.x, f.z);
  f.sentado = andou === 0;

  const ultima = f.passagens[f.passagens.length - 1];
  if (!f.voltandoPara && Math.hypot(f.x - ultima.x, f.z - ultima.z) >= PASSO_DA_PASSAGEM) {
    f.passagens = [...f.passagens.slice(-3), { x: f.x, z: f.z }];
  }

  // Parado com ela longe do lugar dele na fila: ou é o rio, ou ele ficou preso.
  if (andou === 0 && distLider > 6 && dtL > 0) {
    olharPara(f, p);
    f.tempoPreso += dtL;
    const frente = [2, 4, 7].some(m => alturaDaIlhaDasPegadas(f.x + Math.sin(f.giro) * m, f.z + Math.cos(f.giro) * m) < -PISO_DO_FILHOTE.fundoMaximo);
    if (frente && f.cooldownRio <= 0) {
      f.cooldownRio = ESPERA_DO_FILHOTE.falaRio;
      eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE2.rioFundo, falante: FALANTE_FOLHA, duracao: 7, chave: 'rio-fundo' });
    } else if (!frente && f.cooldownEspera <= 0 && f.tempoPreso > 2) {
      f.cooldownEspera = ESPERA_DO_FILHOTE.fala;
      eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE2.filhoteEsperando, duracao: 6, chave: 'filhote-esperando' });
    }
    if (f.tempoPreso >= ESPERA_DO_FILHOTE.preso) {
      // Volta andando ao último ponto de passagem: nunca some nem pula de um lugar para outro.
      f.tempoPreso = 0;
      f.voltandoPara = f.passagens[f.passagens.length - 1];
    }
  } else if (andou > 0) {
    f.tempoPreso = 0;
  }

  // Salva o lugar dele a cada 5 s
  let proximo = estado;
  f.tempoDesdeSave += dtL;
  if (f.tempoDesdeSave >= 5) {
    f.tempoDesdeSave = 0;
    proximo = atualizarEstadoIlha(estado, 'pegadas', {
      dados: { ...ip.dados, filhote: { x: Number(f.x.toFixed(2)), z: Number(f.z.toFixed(2)), seguindo: true } },
    }, { daVez: 'pegadas' });
    eventos.push({ tipo: 'salvar' });
  }
  return { estado: proximo, eventos, chamadoManada: false };
}

/**
 * As regras da ilha a cada quadro, chamadas pelo `atualizar` da Fase 1:
 * - a pista segue a Ilha das Pegadas (W2) assim que o mapa fica pronto;
 * - as trilhas do nível já estão todas medidas, mas a etapa não andou (ela trocou de nível no meio, ou mediu
 *   antes de falar com o dragão-folha): a história segue em vez de travar.
 */
export function atualizarFase2(estado) {
  if (!estado?.alem?.aberta || estado.alem.etapa !== 'pegadas') return { estado, eventos: [] };
  const ip = estadoPegadas(estado);
  if (ip.etapa === 'trilhas' && trilhasDoNivel(estado.nivel ?? 'aventura').every(t => ip.feitos.includes(t.id))) {
    return {
      estado: atualizarEstadoIlha(estado, 'pegadas', { etapa: 'filhote' }, { daVez: 'pegadas' }),
      eventos: [{ tipo: 'salvar' }],
    };
  }
  if (estado.alem.daVez === 'pegadas') return { estado, eventos: [] };
  return { estado: { ...estado, alem: { ...estado.alem, daVez: 'pegadas' } }, eventos: [] };
}
