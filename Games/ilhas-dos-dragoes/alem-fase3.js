// alem-fase3.js — lógica pura da Fase 3 (“Jardim Gigante”) do “Além da névoa” (Etapas N3A–N3E).

import { descobrir } from './caderno.js';
import { folhaDe } from './folhas.js';
import {
  BOTOES_JARDIM, CORES_FLORES, FLORES_DANCA, FLORES_DO_JARDIM, FLORES_DOADORAS, JARDIM_GIGANTE,
  LUGARES_JARDIM, alturaDoJardimGigante,
} from './jardim-gigante.js';
import { PECAS_DO_ACAMPAMENTO } from './travessia.js';
import { quadradoDe } from './mundo.js';
import { direcaoDoSol } from './tempo.js';
import { atualizarEstadoIlha, estadoDaIlha, noAlcanceDoFarol, pistaDoPasso, tituloDoPasso } from './alem-ilhas.js';
import { promoverParaTresRumosSePronto } from './alem-fase5.js';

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
  florJaAchada: 'Esta você já achou! A abelha está contando de outra flor.',
  dancaConcluida: 'As abelhas adoraram! Agora leve o pólen até os botões da mesma cor.',
  polenColetado: (corNome) => `As suas asas ficaram cheias de pólen ${corNome}!`,
  polenCorDiferente: (corBotao, corPolen) => `Este botão é ${corBotao}, e o seu pólen é ${corPolen}. Procure um da mesma cor!`,
  botaoSemPolen: (corBotao, corFlor) => `Este botão é ${corBotao}. Encoste primeiro em uma flor aberta ${corFlor}!`,
  botaoVerde: 'Este ainda está verdinho. Procure um botão grande e bem colorido!',
  rajadaDupla: 'Agora juntos: sopre com a Rajada!',
  rajadaDeuCerto: 'Deu certo! O vento levou o pólen por cima dos espinhos.',
  rajadaOutraCor: corPolen => `Nos espinhos ainda falta pólen ${corPolen}. Traga um pouco e a gente sopra junto!`,
  florNoiteFechada: 'Esta flor branca só abre depois das 19 horas. Que tal dormir até a noite?',
  florNoiteAbrindo: 'Fique pertinho com a Luz da lua… as mariposas estão chegando!',
  florNoitePronta: 'As mariposas visitaram a flor da noite! Durma no acampamento: de manhã o jardim vai ter novidade!',
  jardimAmanheceu: 'O jardim amanheceu diferente. Venha ver!',
  frutosAbertos: 'O jardim inteiro abriu e já tem frutos gigantes!',
  fujaoSaiu: 'Pssiu! Sou eu!',
  farolAntes: 'Este farol está tão frio… Sopra com a gente?',
  farolAceso: 'Olhe! A névoa está correndo para algum lugar…',
  raboDescoberto: 'É a forma de um rabo… do tamanho de uma rua!',
  florGuardada: 'Uma flor inteirinha, caída no chão. Vou guardar.',
  ilhaFim: 'O farol está aceso e o jardim, aberto. Que passeio bonito!',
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

/** Tempo da volta que ela faz de um requebrado até o outro, em segundos. */
const VOLTA_DA_DANCA = 1.2;

/**
 * Onde a abelha está no desenho da dança, `t` segundos depois do começo: sobe requebrando pela linha do meio
 * durante `tempoSeg` e volta por um lado, depois pelo outro. `segundos` é o que o contador mostra.
 */
export function posicaoNaDanca(t, tempoSeg) {
  const ciclo = tempoSeg + VOLTA_DA_DANCA;
  const n = Math.floor(t / ciclo);
  const u = t - n * ciclo;
  if (u < tempoSeg) {
    const balanco = Math.sin(u * Math.PI * 10);
    return { x: balanco * 5, y: 50 - 104 * (u / tempoSeg), giro: balanco * 14, requebrando: true, segundos: u };
  }
  const lado = n % 2 === 0 ? 1 : -1;
  const a = Math.PI * ((u - tempoSeg) / VOLTA_DA_DANCA);
  return {
    x: lado * Math.sin(a) * 46,
    y: -2 - 52 * Math.cos(a),
    giro: lado * (a * 180) / Math.PI,
    requebrando: false,
    segundos: tempoSeg,
  };
}

/** Ela já viu a dança da flor da vez? (No Passeio, a seta só sai da colmeia depois disso.) */
export function viuADanca(estado) {
  return Number.isFinite(estadoJardim(estado).dados?.horaDanca);
}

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
  if (j.feitos.includes(flor.id)) {
    return {
      acertou: false,
      estado,
      eventos: [{ tipo: 'falaIlha', texto: FALAS_FASE3.florJaAchada, falante: FALANTE_NUVEM, duracao: 6, chave: 'flor-ja-achada' }],
    };
  }
  // As 3 boas têm néctar sempre: achar uma antes da vez dela também vale.
  if (!flor.boa) {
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

/**
 * A flor em que ela está encostando agora, ou `null`: a mais perto entre todas, aberta ou em botão. Passar voando
 * bem por cima não encosta.
 */
export function florEncostada(p, flores = FLORES_DO_JARDIM) {
  let melhor = null;
  let menor = RAIO_JARDIM_E.flor;
  for (const f of flores) {
    const d = Math.hypot(p.x - f.x, p.z - f.z);
    if (d > menor) continue;
    if (p.y > Math.max(0, alturaDoJardimGigante(f.x, f.z)) + f.altura + 3.5) continue;
    melhor = f;
    menor = d;
  }
  return melhor;
}

const maisPerto = (p, lista) => lista.reduce((m, a) => (
  !m || Math.hypot(p.x - a.x, p.z - a.z) < Math.hypot(p.x - m.x, p.z - m.z) ? a : m), null);

/**
 * O que falta fazer agora no pólen: `{ tipo, alvo, cor }`. `pegar` leva a uma flor aberta de uma cor que ainda
 * serve; `levar`, ao botão comum mais perto da cor do pólen; `rajada`, ao posto do dragão-nuvem; `pergunta`,
 * também, quando só falta a conta da fração.
 */
export function proximoDoPolen(estado) {
  const j = estadoJardim(estado);
  const p = estado?.posicao ?? LUGARES_JARDIM.posto;
  const feitos = new Set(j.feitos);
  const faltam = botoesDoNivel(estado?.nivel ?? 'aventura').filter(b => !feitos.has(b.id));
  if (faltam.length === 0) return { tipo: 'pergunta', alvo: LUGARES_JARDIM.posto, cor: null };
  const cor = j.dados?.polen ?? null;
  const daCor = faltam.filter(b => b.cor === cor);
  const comuns = daCor.filter(b => !b.espinhos);
  if (comuns.length > 0) return { tipo: 'levar', alvo: maisPerto(p, comuns), cor };
  if (daCor.length > 0) return { tipo: 'rajada', alvo: LUGARES_JARDIM.posto, cor };
  const cores = new Set(faltam.map(b => b.cor));
  const flor = maisPerto(p, FLORES_DOADORAS.filter(f => cores.has(f.cor)));
  return { tipo: 'pegar', alvo: flor, cor: flor.cor };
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
  // Só quando é exata: 5 de 8 não é 1/2.
  const marco = ['1/4', '1/2', '3/4'].includes(simplificada) ? simplificada : null;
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
  if (abertos >= 3 && !respondidas.has('fracao-3')) {
    return { id: 'fracao-3', pergunta: '3 de 12 é que parte do jardim?', opcoes: ['1/4', '1/3', '1/2'], certa: '1/4' };
  }
  if (abertos >= 6 && !respondidas.has('fracao-6')) {
    return { id: 'fracao-6', pergunta: '6 de 12 é que parte do jardim?', opcoes: ['1/4', '1/2', '3/4'], certa: '1/2' };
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
  const outra = perguntaFracaoPendente(novo);
  if (outra) eventos.push({ tipo: 'abrirFracaoJardim', pergunta: outra });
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
    { tipo: 'florAbriu' },
    { tipo: 'sopro', poder: 'rajada', alvo: { x: p.x, y: p.y + 1, z: p.z } },
    { tipo: 'falaIlha', texto: FALAS_FASE3.rajadaDeuCerto, falante: FALANTE_NUVEM, duracao: 6, chave: 'rajada-ok' },
    { tipo: 'descartarFala', chave: 'rajada-dupla' },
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
  const proximo = atualizarEstadoIlha(estado, 'jardim', {
    etapa: 'fujao',
    feitos: [...new Set([...j.feitos, 'frutos'])],
    dados: { ...j.dados, jardimAberto: true },
  }, { daVez: 'jardim' });
  // A entrada do fruto e a fala dele esperam ela chegar na ilha: “durma e venha ver”.
  const eventos = [
    { tipo: 'falaIlha', texto: FALAS_FASE3.jardimAmanheceu, falante: FALANTE_NUVEM, duracao: 6, chave: 'jardim-amanheceu' },
    { tipo: 'salvar' },
  ];
  return { estado: proximo, abriu: true, eventos };
}

/** Ela está vendo alguma flor? Dentro da névoa e do lado para onde ela olha. */
function vendoOJardim(p) {
  const rad = ((p.direcao ?? 0) * Math.PI) / 180;
  return FLORES_DO_JARDIM.some((f) => {
    const dx = f.x - p.x;
    const dz = f.z - p.z;
    const d = Math.hypot(dx, dz);
    // a câmera fica uns metros atrás dela: o que está bem ao lado também aparece
    return d < 25 || (d < 620 && (Math.sin(rad) * dx - Math.cos(rad) * dz) / d > 0.35);
  });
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
  const pergunta = perguntaFracaoPendente(estado);
  if (pergunta) return { estado, fala: '', eventos: [{ tipo: 'abrirFracaoJardim', pergunta }] };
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

/** O que fazer agora no Jardim Gigante (o mesmo texto nos 3 níveis; o nível muda quantos botões há). */
export function pistaDaFase3(estado, nivel = 'aventura', { rumoEntre } = {}) {
  const j = estadoJardim(estado);
  if (j.etapa === 'fim') return null;
  const hora = estado?.relogio?.hora ?? 9;
  const DORMIR = 'Vá à fogueira do acampamento e aperte E para dormir';

  let alvo = LUGARES_JARDIM.posto;
  let texto = '';
  let figura = 'nuvem';

  if (j.etapa === 'amigo') {
    alvo = PECAS_DO_ACAMPAMENTO.amigoNuvem;
    texto = 'Fale com o dragão-nuvem, no acampamento. Chegue perto dele e aperte E.';
  } else if (j.etapa === 'danca') {
    const boas = FLORES_DANCA.filter(f => f.boa);
    const conta = `Você já achou ${boas.filter(f => j.feitos.includes(f.id)).length} de ${boas.length} flores.`;
    figura = 'abelha';
    if (ehHoraAbelhaDormindo(hora)) {
      alvo = PECAS_DO_ACAMPAMENTO.fogueira;
      texto = `As abelhas só dançam de dia. ${DORMIR} até de manhã.`;
      figura = 'barraca';
    } else if (!viuADanca(estado)) {
      alvo = LUGARES_JARDIM.colmeia;
      texto = `Vá até a colmeia e aperte E para ver a dança da abelha. ${conta}`;
    } else if (nivel === 'passeio' || j.dados?.enganoDanca) {
      alvo = florAlvoAtualDanca(estado) ?? LUGARES_JARDIM.colmeia;
      texto = `A flor com néctar é esta! Chegue perto dela e aperte E. ${conta}`;
    } else {
      // Aqui a brincadeira é achar a flor pela dança. Se ela errar uma, a seta aparece.
      alvo = null;
      texto = `Voe para o lado que a abelha mostrou e aperte E perto da flor. Se errar, eu mostro o caminho. ${conta}`;
    }
  } else if (j.etapa === 'polen') {
    const passo = proximoDoPolen({ ...estado, nivel });
    const nomes = CORES_FLORES[passo.cor];
    const { abertos, total } = fracaoDoJardim({ ...estado, nivel });
    const conta = `Já abriram ${abertos} de ${total} botões.`;
    alvo = passo.alvo;
    if (passo.tipo === 'pegar') texto = `Encoste em uma flor aberta ${nomes.nome} para pegar o pólen. ${conta}`;
    else if (passo.tipo === 'levar') texto = `Leve o pólen até um botão ${nomes.masc}: é só encostar nele. ${conta}`;
    else if (passo.tipo === 'rajada') texto = `Os botões com espinhos só abrem com vento. Perto do dragão-nuvem, aperte R para soprar! ${conta}`;
    else texto = 'O dragão-nuvem tem uma pergunta para você. Chegue perto dele e aperte E.';
    figura = 'flor-gigante';
  } else if (j.etapa === 'noite') {
    const abriu = ehHoraFlorDaNoite(hora);
    alvo = abriu ? LUGARES_JARDIM.florDaNoite : PECAS_DO_ACAMPAMENTO.fogueira;
    texto = abriu
      ? 'A flor branca abriu! Chegue pertinho dela e espere um pouco: a sua Luz da lua chama as mariposas.'
      : `A flor branca só abre de noite. ${DORMIR} até a noite.`;
    figura = 'flor-da-noite';
  } else if (j.etapa === 'frutos') {
    alvo = PECAS_DO_ACAMPAMENTO.fogueira;
    texto = `Os frutos nascem de manhã. ${DORMIR}.`;
    figura = 'fruto';
  } else if (j.etapa === 'fujao') {
    alvo = LUGARES_JARDIM.moita;
    texto = 'Tem alguém escondido na moita que se mexe, perto do farol. Chegue perto e aperte E.';
    figura = 'dragao';
  } else if (j.etapa === 'farol') {
    alvo = LUGARES_JARDIM.farol;
    texto = 'Hora de acender o farol! Chegue perto dele e aperte E.';
    figura = 'farol';
  } else if (j.etapa === 'rabo') {
    alvo = LUGARES_JARDIM.rabo;
    texto = 'Há flores amassadas no chão. Voe bem alto em cima delas para ver que forma é essa.';
    figura = 'flor-gigante';
  }

  return pistaDoPasso({
    estado, titulo: tituloDoPasso('jardim', j.etapa), texto, alvo, figura, rumoEntre,
    y: alvo ? Math.max(0, alturaDoJardimGigante(alvo.x, alvo.z)) + 4.5 : 0,
  });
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
    const f = florEncostada(p, FLORES_DANCA);
    if (f) lista.push({ dist: dist(f), acao: { tipo: 'alem-flor-danca', florId: f.id, rotulo: 'E: cheirar a flor' } });
  }
  // Flor da noite (de dia avisa que só abre às 19h)
  if (j.etapa === 'noite' && !ehHoraFlorDaNoite(estado.relogio?.hora ?? 9)) {
    const dn = dist(LUGARES_JARDIM.florDaNoite);
    if (dn <= 10 && Math.abs(p.y - LUGARES_JARDIM.florDaNoite.altura) <= 14) {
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
  if (dfr <= RAIO_JARDIM_E.farol && noAlcanceDoFarol(p.y, LUGARES_JARDIM.farol.altura) && !farolAceso) {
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

/** Quando cada aviso do pólen saiu pela última vez, para não repetir enquanto ela continua encostada. */
const AVISOS_DO_POLEN = new Map();
function podeAvisar(chave, tempo, intervalo) {
  const antes = AVISOS_DO_POLEN.get(chave);
  if (antes !== undefined && Math.abs(tempo - antes) < intervalo) return false;
  AVISOS_DO_POLEN.set(chave, tempo);
  return true;
}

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
      const tempo = proximo.tempoDeJogo ?? 0;
      const avisar = (texto, chave, duracao = 6) => eventos.push({ tipo: 'falaIlha', texto, falante: FALANTE_NUVEM, duracao, chave });
      let soprouJunto = false;
      if (entrada?.rajada) {
        const raj = usarRajadaEmDupla(proximo);
        proximo = raj.estado;
        eventos.push(...raj.eventos);
        soprouJunto = raj.abriu.length > 0;
        j = estadoJardim(proximo);
      }

      const flor = j.etapa === 'polen' ? florEncostada(p) : null;
      const feitos = new Set(j.feitos);
      const aberta = Boolean(flor) && (flor.abertaInicial || feitos.has(flor.id));
      const polen = j.dados?.polen ?? null;

      if (aberta && polen !== flor.cor) {
        // Qualquer flor aberta dá o pólen da cor dela, e tira o anterior
        proximo = atualizarEstadoIlha(proximo, 'jardim', { dados: { ...j.dados, polen: flor.cor } }, { daVez: 'jardim' });
        avisar(FALAS_FASE3.polenColetado(CORES_FLORES[flor.cor].masc), 'polen-cor', 4);
      } else if (flor && !aberta && flor.papel === 'fundo') {
        if (polen && podeAvisar('verde', tempo, 40)) avisar(FALAS_FASE3.botaoVerde, 'botao-verde');
      } else if (flor && !aberta && !flor.espinhos) {
        const nomes = CORES_FLORES[flor.cor];
        if (flor.cor === polen) {
          feitos.add(flor.id);
          proximo = atualizarEstadoIlha(proximo, 'jardim', {
            feitos: [...feitos],
            dados: { ...j.dados, balancarBotao: null },
          }, { daVez: 'jardim' });
          eventos.push({ tipo: 'florAbriu' });
          const pergunta = perguntaFracaoPendente(proximo);
          if (pergunta) eventos.push({ tipo: 'abrirFracaoJardim', pergunta });
          proximo = avancarSePolenCompleto(proximo, eventos);
          eventos.push({ tipo: 'salvar' });
        } else if (podeAvisar(flor.id, tempo, 5)) {
          proximo = atualizarEstadoIlha(proximo, 'jardim', {
            dados: { ...j.dados, balancarBotao: { id: flor.id, em: tempo } },
          }, { daVez: 'jardim' });
          avisar(polen
            ? FALAS_FASE3.polenCorDiferente(nomes.masc, CORES_FLORES[polen].masc)
            : FALAS_FASE3.botaoSemPolen(nomes.masc, nomes.nome), 'polen-diferente');
        }
      }

      // Rajada em dupla: o convite, e o que falta quando o vento dela não abre nada
      j = estadoJardim(proximo);
      if (j.etapa === 'polen' && !soprouJunto && Math.hypot(p.x - LUGARES_JARDIM.posto.x, p.z - LUGARES_JARDIM.posto.z) <= 30) {
        const comEspinhos = botoesDoNivel(proximo.nivel ?? 'aventura').filter(b => b.espinhos && !j.feitos.includes(b.id));
        const daCor = comEspinhos.some(b => b.cor === j.dados?.polen && Math.hypot(p.x - b.x, p.z - b.z) <= 25);
        if (daCor && !entrada?.rajada) {
          if (podeAvisar(`convite-${j.dados.polen}`, tempo, 60)) avisar(FALAS_FASE3.rajadaDupla, 'rajada-dupla', 5);
        } else if (comEspinhos.length > 0 && entrada?.rajada && !comEspinhos.some(b => b.cor === j.dados?.polen) && podeAvisar('outra-cor', tempo, 12)) {
          avisar(FALAS_FASE3.rajadaOutraCor(CORES_FLORES[comEspinhos[0].cor].masc), 'rajada-outra-cor');
        }
      }
      j = estadoJardim(proximo);
    }
  }

  // N3D: flor da noite (4 s a <= 15 m com Luz da lua)
  if (j.etapa === 'noite') {
    const hora = proximo.relogio?.hora ?? 9;
    const dn = Math.hypot(p.x - LUGARES_JARDIM.florDaNoite.x, p.z - LUGARES_JARDIM.florDaNoite.z);
    if (ehHoraFlorDaNoite(hora) && dn <= RAIO_JARDIM_E.florDaNoite && p.y <= LUGARES_JARDIM.florDaNoite.altura + 20 && proximo.poderes?.includes?.('lua')) {
      const prev = Number(j.dados?.tempoLua ?? 0);
      const novoT = prev + Math.max(0, Math.min(0.25, dt));
      if (prev === 0) {
        eventos.push({ tipo: 'falaIlha', texto: FALAS_FASE3.florNoiteAbrindo, falante: FALANTE_NUVEM, duracao: 4, chave: 'flor-noite-abrindo' });
      }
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
      } else {
        proximo = atualizarEstadoIlha(proximo, 'jardim', {
          dados: { ...j.dados, tempoLua: novoT },
        }, { daVez: 'jardim' });
      }
    }
  }

  // N3D: se ficou acordada a noite toda, abre às 6h quando ela não estiver olhando para o jardim
  if (j.etapa === 'frutos') {
    const hora = proximo.relogio?.hora ?? 9;
    if (hora >= 6 && hora < 19) {
      if (!vendoOJardim(p)) {
        const resFrutos = abrirJardimComFrutos(proximo);
        proximo = resFrutos.estado;
        eventos.push(...resFrutos.eventos);
        j = estadoJardim(proximo);
      }
    }
  }

  // N3D: o fruto entra no caderno quando ela chega para ver
  if (j.dados?.jardimAberto && distIlha <= JARDIM_GIGANTE.raio && !proximo.caderno?.['fruto-gigante']) {
    const desc = descobrir(proximo, 'fruto-gigante', {
      dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
      quadrado: quadradoDe(JARDIM_GIGANTE.x, JARDIM_GIGANTE.z),
    });
    if (desc.nova) {
      proximo = desc.estado;
      eventos.push(
        { tipo: 'descoberta', id: 'fruto-gigante', entrada: desc.entrada },
        { tipo: 'falaIlha', texto: FALAS_FASE3.frutosAbertos, falante: FALANTE_NUVEM, duracao: 7, chave: 'frutos-abertos' },
        { tipo: 'salvar' },
      );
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
      proximo = promoverParaTresRumosSePronto(proximo);
      eventos.push(
        { tipo: 'falaIlha', texto: FALAS_FASE3.raboDescoberto, falante: FALANTE_NUVEM, duracao: 9, chave: 'rabo-jardim' },
        { tipo: 'falaIlha', texto: FALAS_FASE3.ilhaFim, falante: FALANTE_NUVEM, duracao: 8, chave: 'jardim-fim' },
        { tipo: 'salvar' },
      );
    }
  }

  return { estado: proximo, eventos };
}
