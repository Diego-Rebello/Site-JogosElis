// alem-fase2.js — lógica pura da Fase 2 (“Ilha das Pegadas”) do “Além da névoa” (Etapas N2A–N2E).

import { descobrir } from './caderno.js';
import { folhaDe } from './folhas.js';
import {
  ILHA_DAS_PEGADAS, LUGARES_PEGADAS, PEGADONA, TRILHAS_PEGADAS,
  alturaDaIlhaDasPegadas,
} from './ilha-das-pegadas.js';
import { quadradoDe } from './mundo.js';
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
    alvo = LUGARES_PEGADAS.posto;
    texto = 'Fale com o dragão-folha, no vale da Ilha das Pegadas.';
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

  // Posto do dragão-folha no vale (a partir da etapa `amigo`)
  if (estado.alem.etapa === 'pegadas' || ip.etapa === 'pegadona') {
    const dp = dist(LUGARES_PEGADAS.posto);
    if (dp <= RAIO_PEGADAS_E.posto && Math.abs(p.y - LUGARES_PEGADAS.posto.altura) <= 8) {
      lista.push({ dist: dp, acao: { tipo: 'alem-posto-folha', rotulo: 'E: falar com o dragão-folha' } });
    }
  }

  return lista;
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
