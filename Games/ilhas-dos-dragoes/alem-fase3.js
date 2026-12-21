// alem-fase3.js — lógica pura da Fase 3 (“Jardim Gigante”) do “Além da névoa” (Etapas N3A–N3E).

import { descobrir } from './caderno.js';
import { folhaDe } from './folhas.js';
import {
  BOTOES_JARDIM, CORES_FLORES, FLORES_DANCA, FLORES_DOADORAS, JARDIM_GIGANTE,
  LUGARES_JARDIM, alturaDoJardimGigante,
} from './jardim-gigante.js';
import { PECAS_DO_ACAMPAMENTO } from './travessia.js';
import { quadradoDe } from './mundo.js';
import { direcaoDoSol } from './tempo.js';
import { atualizarEstadoIlha, estadoDaIlha } from './alem-ilhas.js';
import { rumoPorExtenso } from './falas.js';

export const ETAPAS_JARDIM = Object.freeze([
  'amigo', 'danca', 'polen', 'noite', 'frutos', 'fujao', 'farol', 'rabo', 'fim',
]);

export const RAIO_JARDIM_E = Object.freeze({
  posto: 9,
  colmeia: 9,
  flor: 6.5,
  botao: 6.5,
  florDaNoite: 15,
  moita: 8,
  farol: 12,
  florPresente: 6,
});

export const FALAS_FASE3 = Object.freeze({
  amigoInicio: 'O jardim está todo fechado. Acho que as abelhas sabem por onde começar!',
  abelhasDormem: 'As abelhas dormem de noite. Que tal dormir no acampamento até amanhecer?',
  florSemNectar: 'Esta não tem cheirinho de néctar. Vamos ver a dança de novo?',
  florBoaAchada: 'Essa flor está cheinha de néctar! Vamos voltar à colmeia?',
  dancaConcluida: 'As abelhas adoraram! Agora leve o pólen até os botões da mesma cor.',
  polenColetado: (corNome) => `As suas asas ficaram cheias de pólen ${corNome}!`,
  polenCorDiferente: (corBotao, corPolen) => `Este botão é ${corBotao}, e o seu pólen é ${corPolen}. Procure um da mesma cor!`,
  rajadaDupla: 'Agora juntos: sopre com a Rajada!',
  florNoiteFechada: 'Esta flor branca só abre depois das 19 horas. Que tal dormir até a noite?',
  florNoiteAbrindo: 'Fique pertinho com a Luz da lua… as mariposas estão chegando!',
  florNoitePronta: 'As mariposas visitaram a flor da noite! Durma no acampamento: de manhã o jardim vai ter novidade!',
  frutosAbertos: 'O jardim inteiro abriu e já tem frutos gigantes!',
  fujaoSaiu: 'Pssiu! Sou eu!',
  farolFrioAntes: 'O farol está frio. Ainda falta alguma coisa nesta ilha.',
  farolAntes: 'Este farol está tão frio… Sopra com a gente?',
  farolAceso: 'Olhe! A névoa está correndo para algum lugar…',
  raboDescoberto: 'É a forma de um rabo… do tamanho de uma rua!',
  florGuardada: 'Uma flor inteirinha, caída no chão. Vou guardar.',
  ilhaFim: 'Um rabo do tamanho de uma rua… O segundo farol está aceso!',
});

export const FALANTE_NUVEM = Object.freeze({ nome: 'Dragão-nuvem', figura: 'nuvem' });
const falanteDoFujaoFolha = estado => ({ nome: estado?.ilhaNova?.filhotes?.folha?.nome || 'Filhote folha', figura: 'pinheiro' });
const falanteDela = estado => ({ nome: estado?.dragao?.nome || 'Dragão', figura: 'dragao' });

/** Estado da ilha `jardim`, tratando etapa desconhecida como `amigo` sem sobrescrever. */
export function estadoJardim(estado) {
  const s = estadoDaIlha(estado, 'jardim', 'amigo');
  return ETAPAS_JARDIM.includes(s.etapa) ? s : { ...s, etapa: 'amigo' };
}

/** Rumo de bússola do Sol (0° = N, 90° = L, 180° = S, 270° = O) usando `tempo.js`. */
export function rumoDoSol(hora = 9) {
  const d = direcaoDoSol(hora);
  return ((Math.atan2(d.x, -d.z) * 180) / Math.PI + 360) % 360;
}

/** Ângulo da dança em relação ao Sol (0° = para cima = direção do Sol; +direita; −esquerda). */
export function anguloDaDanca(rumoFlor, hora = 9) {
  return ((rumoFlor - rumoDoSol(hora) + 540) % 360) - 180;
}

/** Duração do requebrado da abelha (1 s = 40 m). */
export function tempoDaDanca(distanciaM) {
  return Number((distanciaM / 40).toFixed(2));
}

export const ehHoraAbelhaDormindo = hora => {
  const h = ((Number(hora ?? 9) % 24) + 24) % 24;
  return h < 6 || h >= 18;
};

export const ehHoraFlorDaNoite = hora => {
  const h = ((Number(hora ?? 9) % 24) + 24) % 24;
  return h >= 19 || h < 5;
};

/** Flor da dança que a abelha está mostrando agora (ou null se as 3 já foram achadas). */
export function florAlvoAtualDanca(estado) {
  const j = estadoJardim(estado);
  const feitas = new Set(j.feitos);
  return FLORES_DANCA.filter(f => f.boa).sort((a, b) => a.ordem - b.ordem).find(f => !feitas.has(f.id)) ?? null;
}

/** Liga o Sol na bússola do HUD no Desafio após o 1.º engano na dança (N3B). */
export function solNaBussola(estado) {
  if ((estado?.nivel ?? 'aventura') !== 'desafio') return false;
  const j = estadoJardim(estado);
  return j.etapa === 'danca' && Boolean(j.dados?.enganoDanca);
}

/** Abre a tela da dança registrando a hora exata (W10: relógio para enquanto a tela está aberta). */
export function abrirDancaAbelha(estado) {
  const hora = estado?.relogio?.hora ?? 9;
  if (ehHoraAbelhaDormindo(hora)) {
    return {
      podeAbrir: false,
      estado,
      eventos: [{ tipo: 'falaIlha', texto: FALAS_FASE3.abelhasDormem, falante: FALANTE_NUVEM, duracao: 7, chave: 'abelhas-dormem' }],
    };
  }
  const j = estadoJardim(estado);
  const novo = atualizarEstadoIlha(estado, 'jardim', {
    dados: { ...j.dados, horaDanca: hora },
  }, { daVez: 'jardim' });
  return { podeAbrir: true, estado: novo, flor: florAlvoAtualDanca(novo), hora, eventos: [{ tipo: 'salvar' }] };
}

/** Confere se a flor visitada na etapa `danca` tem néctar. */
export function tentarFlorDanca(estado, florId) {
  const j = estadoJardim(estado);
  if (j.etapa !== 'danca') return { acertou: false, estado, eventos: [] };
  const flor = FLORES_DANCA.find(f => f.id === florId);
  if (!flor) return { acertou: false, estado, eventos: [] };
  const alvo = florAlvoAtualDanca(estado);
  if (!flor.boa || (alvo && flor.id !== alvo.id)) {
    const novo = atualizarEstadoIlha(estado, 'jardim', {
      dados: { ...j.dados, enganoDanca: true },
    }, { daVez: 'jardim' });
    return {
      acertou: false,
      estado: novo,
      eventos: [
        { tipo: 'falaIlha', texto: FALAS_FASE3.florSemNectar, falante: FALANTE_NUVEM, duracao: 7, chave: 'flor-sem-nectar' },
        { tipo: 'salvar' },
      ],
    };
  }

  const feitos = [...new Set([...j.feitos, flor.id])];
  const todasBoas = FLORES_DANCA.filter(f => f.boa).every(f => feitos.includes(f.id));
  const proxEtapa = todasBoas ? 'polen' : 'danca';
  let proximo = atualizarEstadoIlha(estado, 'jardim', {
    etapa: proxEtapa,
    feitos,
    dados: { ...j.dados, enganoDanca: false, horaDanca: null },
  }, { daVez: 'jardim' });

  const eventos = [];
  if (todasBoas) {
    const desc = descobrir(proximo, 'danca-das-abelhas', {
      dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
      quadrado: quadradoDe(LUGARES_JARDIM.colmeia.x, LUGARES_JARDIM.colmeia.z),
    });
    if (desc.nova) {
      proximo = desc.estado;
      eventos.push({ tipo: 'descoberta', id: 'danca-das-abelhas', entrada: desc.entrada });
    }
    eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE3.dancaConcluida, falante: FALANTE_NUVEM, duracao: 8, chave: 'danca-ok' });
  } else {
    eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE3.florBoaAchada, falante: FALANTE_NUVEM, duracao: 7, chave: 'flor-boa' });
  }
  eventos.push({ tipo: 'salvar' });
  return { acertou: true, concluiuDanca: todasBoas, estado: proximo, eventos };
}

// ---------------------------------------------------------------------------------------------
// Pólen, botões, Rajada em dupla e frações (N3C)
// ---------------------------------------------------------------------------------------------

/** Botões exigidos pelo nível atual (Passeio: 4/2 cores; Aventura: 8/3 cores; Desafio: 12/4 cores). */
export function botoesDoNivel(nivel = 'aventura') {
  if (nivel === 'passeio') {
    return BOTOES_JARDIM.filter(b => !b.espinhos && (b.cor === 'amarelo' || b.cor === 'rosa')).slice(0, 4);
  }
  if (nivel === 'aventura') {
    return BOTOES_JARDIM.filter(b => !b.espinhos);
  }
  return [...BOTOES_JARDIM];
}

function mdc(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) { const t = y; y = x % y; x = t; }
  return x || 1;
}

/** Fração sempre verdadeira dos botões abertos no nível atual. */
export function fracaoDoJardim(estado) {
  const nivel = estado?.nivel ?? 'aventura';
  const req = botoesDoNivel(nivel);
  const feitos = new Set(estadoJardim(estado).feitos);
  const abertos = req.filter(b => feitos.has(b.id)).length;
  const total = req.length || 1;
  const d = mdc(abertos, total);
  const simplificada = abertos === 0 ? `0/${total}` : `${abertos / d}/${total / d}`;
  const marco = total === 12
    ? (abertos >= 9 ? '3/4' : (abertos >= 6 ? '1/2' : (abertos >= 3 ? '1/4' : '0')))
    : (abertos >= total ? '1' : (abertos >= total * 0.75 ? '3/4' : (abertos >= total * 0.5 ? '1/2' : (abertos >= total * 0.25 ? '1/4' : '0'))));
  return { abertos, total, simplificada, marco };
}

/** Pergunta de fração pendente no Desafio (`3/12 = 1/4` ou `6/12 = 1/2`). */
export function perguntaFracaoPendente(estado) {
  if ((estado?.nivel ?? 'aventura') !== 'desafio') return null;
  const j = estadoJardim(estado);
  if (j.etapa !== 'polen') return null;
  const { abertos, total } = fracaoDoJardim(estado);
  if (total !== 12) return null;
  const respondidas = new Set(j.dados?.fracoesFeitas ?? []);
  if (abertos >= 6 && !respondidas.has('fracao-6')) {
    return { id: 'fracao-6', pergunta: '6 de 12 é que parte do jardim?', opcoes: ['1/4', '1/2', '3/4'], certa: '1/2' };
  }
  if (abertos >= 3 && !respondidas.has('fracao-3')) {
    return { id: 'fracao-3', pergunta: '3 de 12 é que parte do jardim?', opcoes: ['1/4', '1/3', '1/2'], certa: '1/4' };
  }
  return null;
}

function dicaFracao(id, tentativa = 1, ultimaDica = '') {
  const opcoes = id === 'fracao-6'
    ? [
      '6 é metade de 12. Que fração mostra a metade?',
      'Divida 12 em 2 grupos iguais: quantos ficam em cada grupo?',
    ]
    : [
      'Conte quantas vezes o 3 cabe dentro do 12.',
      '3 + 3 + 3 + 3 dá 12: são 4 partes iguais!',
    ];
  let idx = Math.max(0, tentativa - 1) % opcoes.length;
  if (opcoes[idx] === ultimaDica && opcoes.length > 1) idx = (idx + 1) % opcoes.length;
  return opcoes[idx];
}

export function tentarRespostaFracao(estado, id, resposta, { tentativa = 1, ultimaDica = '' } = {}) {
  const certa = id === 'fracao-6' ? '1/2' : '1/4';
  if (resposta !== certa) {
    return { acertou: false, dica: dicaFracao(id, tentativa, ultimaDica), estado, eventos: [] };
  }
  const j = estadoJardim(estado);
  const fracoesFeitas = [...new Set([...(j.dados?.fracoesFeitas ?? []), id])];
  const eventos = [{ tipo: 'salvar' }];
  let novo = atualizarEstadoIlha(estado, 'jardim', {
    dados: { ...j.dados, fracoesFeitas },
  }, { daVez: 'jardim' });
  novo = avancarSePolenCompleto(novo, eventos);
  return { acertou: true, dica: '', estado: novo, eventos };
}

function avancarSePolenCompleto(estado, eventos) {
  const j = estadoJardim(estado);
  if (j.etapa !== 'polen') return estado;
  const req = botoesDoNivel(estado?.nivel ?? 'aventura');
  const feitos = new Set(j.feitos);
  if (req.every(b => feitos.has(b.id)) && !perguntaFracaoPendente(estado)) {
    eventos.push({ tipo: 'falaIlha', texto: 'Quase tudo pronto! Uma flor branca lá em cima só abre de noite…', falante: FALANTE_NUVEM, duracao: 8, chave: 'polen-fim' });
    eventos.push({ tipo: 'salvar' });
    return atualizarEstadoIlha(estado, 'jardim', {
      etapa: 'noite',
      dados: { ...j.dados, polen: null },
    }, { daVez: 'jardim' });
  }
  return estado;
}

/** Dispara a Rajada em dupla no posto do dragão-nuvem (raio 30 m do posto, atinge botões até 25 m). */
export function usarRajadaEmDupla(estado) {
  const j = estadoJardim(estado);
  if (j.etapa !== 'polen') return { estado, abriu: [], eventos: [] };
  const polen = j.dados?.polen;
  if (!polen || !estado?.poderes?.includes?.('rajada')) return { estado, abriu: [], eventos: [] };
  const p = estado.posicao;
  const dPosto = Math.hypot(p.x - LUGARES_JARDIM.posto.x, p.z - LUGARES_JARDIM.posto.z);
  if (dPosto > 30) return { estado, abriu: [], eventos: [] };

  const feitos = new Set(j.feitos);
  const abriu = [];
  for (const b of BOTOES_JARDIM) {
    if (feitos.has(b.id) || b.cor !== polen) continue;
    if (Math.hypot(p.x - b.x, p.z - b.z) <= 25) {
      feitos.add(b.id);
      abriu.push(b.id);
    }
  }
  if (abriu.length === 0) return { estado, abriu: [], eventos: [] };

  const eventos = [
    { tipo: 'sopro', poder: 'rajada', alvo: { x: p.x, y: p.y + 1, z: p.z } },
    { tipo: 'falaIlha', texto: FALAS_FASE3.rajadaDupla, falante: FALANTE_NUVEM, duracao: 6, chave: 'rajada-dupla' },
  ];
  let proximo = atualizarEstadoIlha(estado, 'jardim', {
    feitos: [...feitos],
  }, { daVez: 'jardim' });
  const pergunta = perguntaFracaoPendente(proximo);
  if (pergunta) eventos.push({ tipo: 'abrirFracaoJardim', pergunta });
  proximo = avancarSePolenCompleto(proximo, eventos);
  eventos.push({ tipo: 'salvar' });
  return { estado: proximo, abriu, eventos };
}

// ---------------------------------------------------------------------------------------------
// Flor da noite e frutos (N3D)
// ---------------------------------------------------------------------------------------------

function abrirJardimComFrutos(estado) {
  const j = estadoJardim(estado);
  if (j.etapa !== 'frutos' || j.dados?.jardimAberto) return { estado, abriu: false, eventos: [] };
  let proximo = atualizarEstadoIlha(estado, 'jardim', {
    etapa: 'fujao',
    feitos: [...new Set([...j.feitos, 'frutos'])],
    dados: { ...j.dados, jardimAberto: true },
  }, { daVez: 'jardim' });
  const eventos = [];
  const desc = descobrir(proximo, 'fruto-gigante', {
    dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
    quadrado: quadradoDe(JARDIM_GIGANTE.x, JARDIM_GIGANTE.z),
  });
  if (desc.nova) {
    proximo = desc.estado;
    eventos.push({ tipo: 'descoberta', id: 'fruto-gigante', entrada: desc.entrada });
  }
  eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE3.frutosAbertos, falante: FALANTE_NUVEM, duracao: 8, chave: 'frutos-abertos' });
  eventos.push({ tipo: 'salvar' });
  return { estado: proximo, abriu: true, eventos };
}

/** Chamada ao acordar de manhã no acampamento OU no Ninho (N3D). */
export function aplicarSonoJardim(estado, ate = 'manha') {
  if (ate !== 'manha') return { estado, eventos: [] };
  const res = abrirJardimComFrutos(estado);
  return { estado: res.estado, eventos: res.eventos };
}

// ---------------------------------------------------------------------------------------------
// Fujão folha, 2.º farol, rabo de 40 m e presente `flor` (N3E)
// ---------------------------------------------------------------------------------------------

export function conversarComNuvem(estado, { rumoEntre } = {}) {
  const j = estadoJardim(estado);
  if (j.etapa === 'amigo') {
    const novo = atualizarEstadoIlha(estado, 'jardim', { etapa: 'danca' }, { daVez: 'jardim' });
    return {
      estado: novo,
      fala: FALAS_FASE3.amigoInicio,
      eventos: [{ tipo: 'falaIlha', texto: FALAS_FASE3.amigoInicio, falante: FALANTE_NUVEM, duracao: 8 }, { tipo: 'salvar' }],
    };
  }
  const fala = pistaDaFase3(estado, estado?.nivel ?? 'aventura', { rumoEntre })?.texto ?? FALAS_FASE3.ilhaFim;
  return {
    estado,
    fala,
    eventos: [{ tipo: 'falaIlha', texto: fala, falante: FALANTE_NUVEM, duracao: 7 }],
  };
}

export function soltarFujaoJardim(estado) {
  const j = estadoJardim(estado);
  if (j.etapa !== 'fujao') return { estado, eventos: [] };
  const folha = falanteDoFujaoFolha(estado);
  const novo = atualizarEstadoIlha(estado, 'jardim', { etapa: 'farol' }, { daVez: 'jardim' });
  return {
    estado: novo,
    eventos: [
      { tipo: 'falaIlha', texto: FALAS_FASE3.fujaoSaiu, falante: folha, duracao: 6, chave: 'fujao-folha' },
      { tipo: 'falaIlha', texto: FALAS_FASE3.farolAntes, falante: folha, duracao: 7, chave: 'farol-jardim-antes' },
      { tipo: 'salvar' },
    ],
  };
}

export function acenderFarolJardim(estado) {
  const farois = Array.isArray(estado?.alem?.farois) ? estado.alem.farois : [];
  if (farois.includes('jardim') || estadoJardim(estado).etapa !== 'farol') return { estado, eventos: [] };
  let proximo = {
    ...estado,
    alem: {
      ...estado.alem,
      farois: [...farois, 'jardim'],
    },
  };
  proximo = atualizarEstadoIlha(proximo, 'jardim', { etapa: 'rabo' }, { daVez: 'jardim' });
  const eventos = [
    { tipo: 'sopro', poder: 'brasa', alvo: { x: LUGARES_JARDIM.farol.x, y: LUGARES_JARDIM.farol.altura + 14, z: LUGARES_JARDIM.farol.z } },
    { tipo: 'farolAceso', ilha: 'jardim' },
    { tipo: 'descartarFala', chave: 'fujao-folha' },
    { tipo: 'descartarFala', chave: 'farol-jardim-antes' },
    { tipo: 'falaIlha', texto: FALAS_FASE3.farolAceso, falante: falanteDoFujaoFolha(estado), duracao: 8, chave: 'farol-jardim-aceso' },
  ];
  const desc = descobrir(proximo, 'farol-do-jardim', {
    dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
    quadrado: quadradoDe(LUGARES_JARDIM.farol.x, LUGARES_JARDIM.farol.z),
  });
  if (desc.nova) {
    proximo = desc.estado;
    eventos.push({ tipo: 'descoberta', id: 'farol-do-jardim', entrada: desc.entrada });
  }
  eventos.push({ tipo: 'salvar' });
  return { estado: proximo, eventos };
}

export function pegarFlorJardim(estado) {
  const farois = estado?.alem?.farois ?? [];
  if (!farois.includes('jardim') || estado?.alem?.presentes?.flor) return { estado, eventos: [] };
  const novo = {
    ...estado,
    alem: {
      ...estado.alem,
      presentes: { ...(estado.alem.presentes ?? {}), flor: 'guardado' },
    },
  };
  return {
    estado: novo,
    eventos: [
      { tipo: 'falaIlha', texto: FALAS_FASE3.florGuardada, falante: falanteDela(estado), duracao: 6, chave: 'flor-guardada' },
      { tipo: 'salvar' },
    ],
  };
}

// ---------------------------------------------------------------------------------------------
// Pistas, ações de E e laço de atualização
// ---------------------------------------------------------------------------------------------

export function pistaDaFase3(estado, nivel = 'aventura', { rumoEntre } = {}) {
  const j = estadoJardim(estado);
  if (j.etapa === 'fim') return null;
  const pos = estado?.posicao ?? { x: 1094, z: 20 };
  const hora = estado?.relogio?.hora ?? 9;

  let alvo = LUGARES_JARDIM.posto;
  let texto = 'O dragão-nuvem espera no acampamento.';
  let figura = 'nuvem';

  if (j.etapa === 'amigo') {
    alvo = PECAS_DO_ACAMPAMENTO.amigoNuvem;
  } else if (j.etapa === 'danca') {
    if (ehHoraAbelhaDormindo(hora)) {
      alvo = PECAS_DO_ACAMPAMENTO.fogueira;
      texto = 'As abelhas dormem de noite. Que tal dormir também?';
      figura = 'barraca';
    } else {
      const florAlvo = florAlvoAtualDanca(estado);
      alvo = nivel === 'passeio' && florAlvo ? florAlvo : LUGARES_JARDIM.colmeia;
      texto = nivel === 'passeio'
        ? 'Siga a seta até a flor com néctar!'
        : 'A abelha está dançando! Vá até a colmeia.';
      figura = 'abelha';
    }
  } else if (j.etapa === 'polen') {
    const req = botoesDoNivel(nivel);
    const feitos = new Set(j.feitos);
    const pend = req.find(b => !feitos.has(b.id));
    alvo = pend ?? LUGARES_JARDIM.posto;
    texto = 'Leve o pólen até um botão da mesma cor.';
    figura = 'flor-gigante';
  } else if (j.etapa === 'noite') {
    alvo = ehHoraFlorDaNoite(hora) ? LUGARES_JARDIM.florDaNoite : PECAS_DO_ACAMPAMENTO.fogueira;
    texto = 'Uma flor branca só abre de noite. Volte depois das 19 horas!';
    figura = 'flor-da-noite';
  } else if (j.etapa === 'frutos') {
    alvo = PECAS_DO_ACAMPAMENTO.fogueira;
    texto = 'Durma no acampamento. De manhã, o jardim vai ter novidade!';
    figura = 'fruto';
  } else if (j.etapa === 'fujao') {
    alvo = LUGARES_JARDIM.moita;
    texto = 'Uma moita está se mexendo perto do farol…';
    figura = 'dragao';
  } else if (j.etapa === 'farol') {
    alvo = LUGARES_JARDIM.farol;
    texto = 'Acenda o farol com o Sopro de brasa.';
    figura = 'farol';
  } else if (j.etapa === 'rabo') {
    alvo = LUGARES_JARDIM.rabo;
    texto = 'Suba bem alto e olhe as flores amassadas. Que forma é essa?';
    figura = 'flor-gigante';
  }

  const quadrado = quadradoDe(alvo.x, alvo.z);
  const rumo = rumoEntre ? rumoEntre(pos, alvo) : null;
  const naFolha = folhaDe(alvo.x) === folhaDe(pos.x);
  return {
    id: 'alem',
    texto: rumo && nivel === 'aventura' && j.etapa === 'polen'
      ? `Leve o pólen até um botão da mesma cor, a ${rumoPorExtenso(rumo)} daqui.`
      : texto,
    guia: nivel === 'passeio' && naFolha
      ? { x: alvo.x, y: Math.max(0, alturaDoJardimGigante(alvo.x, alvo.z)) + 4.5, z: alvo.z }
      : null,
    quadrado: nivel === 'desafio' ? null : quadrado,
    rumo,
    marco: nivel === 'desafio' ? null : { x: alvo.x, z: alvo.z, figura, rotulo: quadrado },
  };
}

export function candidatosAcaoJardim(estado) {
  if (!estado?.alem?.aberta || folhaDe(estado.posicao?.x ?? 0) !== 2) return [];
  const p = estado.posicao;
  const dist = a => Math.hypot(p.x - a.x, p.z - a.z);
  const j = estadoJardim(estado);
  const farolAceso = Boolean(estado.alem.farois?.includes?.('jardim'));
  const lista = [];

  // Dragão-nuvem no acampamento (enquanto está na etapa `amigo` ou já mapeou o Jardim)
  if (estado.alem.mesa?.includes?.('jardim') && j.etapa === 'amigo') {
    const da = dist(PECAS_DO_ACAMPAMENTO.amigoNuvem);
    if (da <= 8 && Math.abs(p.y - 3) <= 6) {
      lista.push({ dist: da, acao: { tipo: 'alem-amigo-nuvem', rotulo: 'E: conversar com o dragão-nuvem' } });
    }
  }
  // Posto do dragão-nuvem na ilha
  if (j.etapa !== 'amigo') {
    const dp = dist(LUGARES_JARDIM.posto);
    if (dp <= RAIO_JARDIM_E.posto && Math.abs(p.y - LUGARES_JARDIM.posto.altura) <= 10) {
      lista.push({ dist: dp, acao: { tipo: 'alem-posto-nuvem', rotulo: 'E: falar com o dragão-nuvem' } });
    }
  }
  // Colmeia (N3B)
  if (j.etapa === 'danca') {
    const dc = dist(LUGARES_JARDIM.colmeia);
    if (dc <= RAIO_JARDIM_E.colmeia && Math.abs(p.y - LUGARES_JARDIM.colmeia.altura) <= 12) {
      lista.push({ dist: dc, acao: { tipo: 'alem-colmeia', rotulo: 'E: ver a dança das abelhas' } });
    }
    for (const f of FLORES_DANCA) {
      const df = dist(f);
      if (df <= RAIO_JARDIM_E.flor) {
        lista.push({ dist: df, acao: { tipo: 'alem-flor-danca', florId: f.id, rotulo: 'E: cheirar a flor' } });
      }
    }
  }
  // Flor da noite (de dia avisa que só abre às 19h)
  if (j.etapa === 'noite' && !ehHoraFlorDaNoite(estado.relogio?.hora ?? 9)) {
    const dn = dist(LUGARES_JARDIM.florDaNoite);
    if (dn <= 10) {
      lista.push({ dist: dn, acao: { tipo: 'alem-flor-noite-dia', rotulo: 'E: olhar a flor branca' } });
    }
  }
  // Moita do fujão folha
  if (j.etapa === 'fujao') {
    const dm = dist(LUGARES_JARDIM.moita);
    if (dm <= RAIO_JARDIM_E.moita && Math.abs(p.y - LUGARES_JARDIM.moita.altura) <= 10) {
      lista.push({ dist: dm, acao: { tipo: 'alem-fujao-jardim', rotulo: 'E: olhar a moita' } });
    }
  }
  // Farol do Jardim
  const dfr = dist(LUGARES_JARDIM.farol);
  if (dfr <= RAIO_JARDIM_E.farol && Math.abs(p.y - LUGARES_JARDIM.farol.altura) <= 14 && !farolAceso) {
    if (j.etapa === 'farol') {
      lista.push({ dist: dfr, acao: { tipo: 'alem-farol-jardim', rotulo: 'E: acender o farol' } });
    } else {
      lista.push({ dist: dfr, acao: { tipo: 'alem-farol-frio-jardim', rotulo: 'E: olhar o farol' } });
    }
  }
  // Presente `flor` (W11)
  if (farolAceso && !estado.alem.presentes?.flor) {
    const dfp = dist(LUGARES_JARDIM.florPresente);
    if (dfp <= RAIO_JARDIM_E.florPresente && Math.abs(p.y - LUGARES_JARDIM.florPresente.altura) <= 8) {
      lista.push({ dist: dfp, acao: { tipo: 'alem-flor-presente', rotulo: 'E: pegar a flor caída' } });
    }
  }
  return lista;
}

const ULTIMO_AVISO_BOTAO = { id: null, em: -100 };

/**
 * Atualização contínua da Fase 3 (chamada em `alem-fase1.js` → `atualizar()`).
 * Cuida de:
 * - W2: atualizar `daVez` quando ela pousa no Jardim;
 * - N3C: pegar pólen ao encostar em flor aberta, abrir botão da mesma cor, Rajada em dupla e destrave de nível;
 * - N3D: flor da noite (4 s com Luz da lua) e abertura automática às 6 h se ela não estiver olhando;
 * - N3E: descoberta do rabo de 40 m vista de cima.
 */
export function atualizarFase3(estado, entrada = {}, dt = 0.016) {
  if (!estado?.alem?.aberta || !estado.alem.mesa?.includes?.('jardim')) return { estado, eventos: [] };
  const p = estado.posicao;
  const distIlha = Math.hypot(p.x - JARDIM_GIGANTE.x, p.z - JARDIM_GIGANTE.z);
  let proximo = estado;
  const eventos = [];

  if (p.modo === 'chao' && distIlha <= JARDIM_GIGANTE.raio && proximo.alem.daVez !== 'jardim') {
    proximo = atualizarEstadoIlha(proximo, 'jardim', {}, { daVez: 'jardim' });
  }

  let j = estadoJardim(proximo);

  // N3C: etapa `polen`
  if (j.etapa === 'polen') {
    // Destrava se o nível ficou mais fácil com botões já abertos
    proximo = avancarSePolenCompleto(proximo, eventos);
    j = estadoJardim(proximo);

    if (j.etapa === 'polen') {
      if (entrada?.rajada) {
        const raj = usarRajadaEmDupla(proximo);
        proximo = raj.estado;
        eventos.push(...raj.eventos);
        j = estadoJardim(proximo);
      }

      // Encostar em flor aberta doadora pega o pólen da cor dela (troca o anterior)
      for (const f of FLORES_DOADORAS) {
        if (Math.hypot(p.x - f.x, p.z - f.z) <= RAIO_JARDIM_E.flor) {
          if (j.dados?.polen !== f.cor) {
            const corInfo = CORES_FLORES[f.cor];
            proximo = atualizarEstadoIlha(proximo, 'jardim', {
              dados: { ...j.dados, polen: f.cor },
            }, { daVez: 'jardim' });
            j = estadoJardim(proximo);
            eventos.push({
              tipo: 'falaIlha',
              texto: FALAS_FASE3.polenColetado(corInfo.nome),
              falante: FALANTE_NUVEM,
              duracao: 4,
              chave: 'polen-cor',
            });
          }
          break;
        }
      }

      // Encostar em botão comum
      const polen = j.dados?.polen;
      if (polen) {
        const feitos = new Set(j.feitos);
        const tempo = proximo.tempoDeJogo ?? 0;
        for (const b of BOTOES_JARDIM) {
          if (feitos.has(b.id) || b.espinhos) continue;
          if (Math.hypot(p.x - b.x, p.z - b.z) <= RAIO_JARDIM_E.botao) {
            if (b.cor === polen) {
              feitos.add(b.id);
              proximo = atualizarEstadoIlha(proximo, 'jardim', {
                feitos: [...feitos],
                dados: { ...j.dados, balancarBotao: null },
              }, { daVez: 'jardim' });
              const pergunta = perguntaFracaoPendente(proximo);
              if (pergunta) eventos.push({ tipo: 'abrirFracaoJardim', pergunta });
              proximo = avancarSePolenCompleto(proximo, eventos);
              eventos.push({ tipo: 'salvar' });
            } else if (ULTIMO_AVISO_BOTAO.id !== b.id || tempo - ULTIMO_AVISO_BOTAO.em >= 5) {
              ULTIMO_AVISO_BOTAO.id = b.id;
              ULTIMO_AVISO_BOTAO.em = tempo;
              proximo = atualizarEstadoIlha(proximo, 'jardim', {
                dados: { ...j.dados, balancarBotao: { id: b.id, em: tempo } },
              }, { daVez: 'jardim' });
              eventos.push({
                tipo: 'falaIlha',
                texto: FALAS_FASE3.polenCorDiferente(CORES_FLORES[b.cor].nome, CORES_FLORES[polen].nome),
                falante: FALANTE_NUVEM,
                duracao: 6,
                chave: 'polen-diferente',
              });
            }
            break;
          }
        }
      }
    }
  }

  // N3D: flor da noite (4 s a <= 15 m com Luz da lua)
  if (j.etapa === 'noite') {
    const hora = proximo.relogio?.hora ?? 9;
    const dn = Math.hypot(p.x - LUGARES_JARDIM.florDaNoite.x, p.z - LUGARES_JARDIM.florDaNoite.z);
    if (ehHoraFlorDaNoite(hora) && dn <= RAIO_JARDIM_E.florDaNoite && proximo.poderes?.includes?.('lua')) {
      const prev = Number(j.dados?.tempoLua ?? 0);
      const novoT = prev + Math.max(0, Math.min(0.25, dt));
      if (novoT >= 4) {
        proximo = atualizarEstadoIlha(proximo, 'jardim', {
          etapa: 'frutos',
          feitos: [...new Set([...j.feitos, 'flor-da-noite'])],
          dados: { ...j.dados, tempoLua: 4 },
        }, { daVez: 'jardim' });
        for (const idCad of ['flor-da-noite', 'mariposa']) {
          const desc = descobrir(proximo, idCad, {
            dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
            quadrado: quadradoDe(LUGARES_JARDIM.florDaNoite.x, LUGARES_JARDIM.florDaNoite.z),
          });
          if (desc.nova) {
            proximo = desc.estado;
            eventos.push({ tipo: 'descoberta', id: idCad, entrada: desc.entrada });
          }
        }
        eventos.push(
          { tipo: 'falaIlha', texto: FALAS_FASE3.florNoitePronta, falante: FALANTE_NUVEM, duracao: 9, chave: 'flor-noite-ok' },
          { tipo: 'salvar' },
        );
      } else if (Math.floor(novoT * 2) !== Math.floor(prev * 2)) {
        proximo = atualizarEstadoIlha(proximo, 'jardim', {
          dados: { ...j.dados, tempoLua: Number(novoT.toFixed(2)) },
        }, { daVez: 'jardim' });
      }
    }
  }

  // N3D: se ficou acordada a noite toda, abre às 6h quando ela não estiver olhando para o jardim
  if (j.etapa === 'frutos') {
    const hora = proximo.relogio?.hora ?? 9;
    if (hora >= 6 && hora < 19) {
      const dx = JARDIM_GIGANTE.x - p.x;
      const dz = JARDIM_GIGANTE.z - p.z;
      const d = Math.hypot(dx, dz) || 1;
      const rad = ((p.direcao ?? 0) * Math.PI) / 180;
      const dot = (Math.sin(rad) * dx - Math.cos(rad) * dz) / d;
      if (d > 220 || dot < 0.35) {
        const resFrutos = abrirJardimComFrutos(proximo);
        proximo = resFrutos.estado;
        eventos.push(...resFrutos.eventos);
      }
    }
  }

  // N3E: o rabo de 40 m só se entende de cima
  if (j.etapa === 'rabo' && p.modo === 'voo') {
    const dRabo = Math.hypot(p.x - LUGARES_JARDIM.rabo.x, p.z - LUGARES_JARDIM.rabo.z);
    const chaoRabo = Math.max(0, alturaDoJardimGigante(p.x, p.z));
    if (dRabo <= 45 && p.y >= chaoRabo + 24) {
      proximo = atualizarEstadoIlha(proximo, 'jardim', {
        etapa: 'fim',
        feitos: [...new Set([...j.feitos, 'rabo'])],
      }, { daVez: 'jardim' });
      eventos.push(
        { tipo: 'falaIlha', texto: FALAS_FASE3.raboDescoberto, falante: FALANTE_NUVEM, duracao: 9, chave: 'rabo-jardim' },
        { tipo: 'falaIlha', texto: FALAS_FASE3.ilhaFim, falante: FALANTE_NUVEM, duracao: 8, chave: 'jardim-fim' },
        { tipo: 'salvar' },
      );
    }
  }

  return { estado: proximo, eventos };
}
