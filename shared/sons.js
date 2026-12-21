/**
 * sons.js — efeitos sonoros gerados na hora com a Web Audio API.
 * Nenhum arquivo de áudio: o site continua leve e funciona offline.
 *
 * O iOS só deixa criar/retomar o AudioContext dentro de um gesto do usuário,
 * por isso ele nasce apenas na primeira chamada de `tocar()`.
 */

const CHAVE_MUDO = 'jogos-elis:mudo';

let contexto = null;

/** localStorage pode falhar (modo privado antigo, iframe bloqueado). */
function lerMudo() {
  try {
    return localStorage.getItem(CHAVE_MUDO) === '1';
  } catch {
    return false;
  }
}

function gravarMudo(valor) {
  try {
    localStorage.setItem(CHAVE_MUDO, valor ? '1' : '0');
  } catch {
    /* sem persistência: o mudo vale só para esta página */
  }
}

export function estaMudo() {
  return lerMudo();
}

export function definirMudo(valor) {
  gravarMudo(valor);
  return valor;
}

/** Alterna e devolve o novo estado (true = mudo). */
export function alternarMudo() {
  return definirMudo(!lerMudo());
}

function obterContexto() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  if (!contexto) contexto = new Audio();
  // Depois de um gesto do usuário o contexto suspenso volta a funcionar.
  if (contexto.state === 'suspended') contexto.resume();
  return contexto;
}

/**
 * Toca uma nota. `inicio` é o atraso em segundos a partir de agora,
 * o que permite montar arpejos sem encadear setTimeout.
 */
function nota(ctx, { frequencia, duracao, tipo = 'sine', volume = 0.18, inicio = 0 }) {
  const t0 = ctx.currentTime + inicio;
  const oscilador = ctx.createOscillator();
  const ganho = ctx.createGain();

  oscilador.type = tipo;
  oscilador.frequency.setValueAtTime(frequencia, t0);

  // Envelope curto: sobe rápido e desce até zero, senão o som "estala".
  ganho.gain.setValueAtTime(0.0001, t0);
  ganho.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);

  oscilador.connect(ganho);
  ganho.connect(ctx.destination);
  oscilador.start(t0);
  oscilador.stop(t0 + duracao + 0.02);
}

/** Nota cuja frequência desliza suave de `de` até `para` (pop de balão, mola). */
function glissando(ctx, { de, para, duracao, tipo = 'sine', volume = 0.14, inicio = 0 }) {
  const t0 = ctx.currentTime + inicio;
  const oscilador = ctx.createOscillator();
  const ganho = ctx.createGain();

  oscilador.type = tipo;
  oscilador.frequency.setValueAtTime(de, t0);
  oscilador.frequency.exponentialRampToValueAtTime(para, t0 + duracao);

  ganho.gain.setValueAtTime(0.0001, t0);
  ganho.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);

  oscilador.connect(ganho);
  ganho.connect(ctx.destination);
  oscilador.start(t0);
  oscilador.stop(t0 + duracao + 0.02);
}

// Frequências das notas usadas (em hertz).
const DO5 = 523.25;
const MI5 = 659.25;
const SOL5 = 783.99;
const DO6 = 1046.5;

/** Frequências em Hz (dó, ré, mi, sol, lá) das notas musicais do Parque do Dino (D6). */
export const FREQUENCIAS_NOTAS = Object.freeze([523.25, 587.33, 659.25, 783.99, 880.00]);
export const ENVELOPE_NOTA_S = 0.01;

function tocarNotaMusical(ctx, frequencia, duracao = 0.45, volume = 0.18) {
  const t0 = ctx.currentTime;
  const oscilador = ctx.createOscillator();
  const ganho = ctx.createGain();
  oscilador.type = 'sine';
  oscilador.frequency.setValueAtTime(frequencia, t0);
  // Envelope de 10 ms na entrada e 10 ms na saída para não estalar.
  ganho.gain.setValueAtTime(0.0001, t0);
  ganho.gain.linearRampToValueAtTime(volume, t0 + ENVELOPE_NOTA_S);
  ganho.gain.setValueAtTime(volume, t0 + Math.max(ENVELOPE_NOTA_S * 2, duracao - ENVELOPE_NOTA_S));
  ganho.gain.linearRampToValueAtTime(0.0001, t0 + Math.max(ENVELOPE_NOTA_S * 2 + 0.01, duracao));
  oscilador.connect(ganho);
  ganho.connect(ctx.destination);
  oscilador.start(t0);
  oscilador.stop(t0 + duracao + 0.02);
}

const RECEITAS = {
  // Tique curtinho de confirmação.
  clique: ctx => nota(ctx, { frequencia: 880, duracao: 0.03, tipo: 'triangle', volume: 0.12 }),

  // Duas notas subindo: dó → mi.
  acerto: ctx => {
    nota(ctx, { frequencia: DO5, duracao: 0.12, inicio: 0 });
    nota(ctx, { frequencia: MI5, duracao: 0.12, inicio: 0.12 });
  },

  // Grave e quadrado, mas baixinho: avisa sem assustar.
  erro: ctx => nota(ctx, { frequencia: 200, duracao: 0.2, tipo: 'square', volume: 0.08 }),

  // Arpejo dó–mi–sol–dó.
  vitoria: ctx => {
    [DO5, MI5, SOL5, DO6].forEach((frequencia, i) => {
      nota(ctx, { frequencia, duracao: 0.1, inicio: i * 0.1, volume: 0.2 });
    });
  },

  // Duas notas curtinhas de buzina ("bi-bi!"), baixinhas para não assustar.
  buzina: ctx => {
    nota(ctx, { frequencia: 440, duracao: 0.09, tipo: 'square', volume: 0.08, inicio: 0 });
    nota(ctx, { frequencia: 554.37, duracao: 0.11, tipo: 'square', volume: 0.08, inicio: 0.13 });
  },

  // Estalo alegre e suave de pegar balão (e estrelas com tom crescente).
  pop: (ctx, { fator = 1 } = {}) => {
    glissando(ctx, { de: 300 * fator, para: 840 * fator, duracao: 0.075, tipo: 'sine', volume: 0.15, inicio: 0 });
    nota(ctx, { frequencia: 980 * fator, duracao: 0.045, tipo: 'sine', volume: 0.09, inicio: 0.06 });
  },

  // Mola gentil para chegada na casa e pulo de placa/bloco.
  mola: ctx => {
    glissando(ctx, { de: 240, para: 540, duracao: 0.1, tipo: 'triangle', volume: 0.13, inicio: 0 });
    glissando(ctx, { de: 420, para: 660, duracao: 0.11, tipo: 'triangle', volume: 0.11, inicio: 0.09 });
  },

  // "Clanc" metálico e baixinho: a ponte assenta, o portão abre.
  clanc: ctx => {
    nota(ctx, { frequencia: 330, duracao: 0.09, tipo: 'square', volume: 0.07, inicio: 0 });
    nota(ctx, { frequencia: 1320, duracao: 0.14, tipo: 'triangle', volume: 0.06, inicio: 0.01 });
    glissando(ctx, { de: 180, para: 110, duracao: 0.16, tipo: 'sine', volume: 0.1, inicio: 0.02 });
  },

  // Sirene dos bombeiros: desliza de 550 Hz para 880 Hz e volta (1,2 s).
  sireneBombeiros: ctx => {
    glissando(ctx, { de: 550, para: 880, duracao: 0.58, tipo: 'triangle', volume: 0.12, inicio: 0 });
    glissando(ctx, { de: 880, para: 550, duracao: 0.6, tipo: 'triangle', volume: 0.12, inicio: 0.58 });
  },

  // Sirene da polícia: alterna 660 Hz e 880 Hz, 3 vezes por segundo, 1,2 s.
  sirenePolicia: ctx => {
    for (let i = 0; i < 6; i += 1) {
      const freq = i % 2 === 0 ? 660 : 880;
      nota(ctx, { frequencia: freq, duracao: 0.17, tipo: 'triangle', volume: 0.1, inicio: i * 0.2 });
    }
  },

  // Sirene da ambulância: “ni-nó” em dois tons, mais lenta e mais grave que a da polícia (1,4 s).
  sireneAmbulancia: ctx => {
    for (let i = 0; i < 4; i += 1) {
      const freq = i % 2 === 0 ? 988 : 784;
      nota(ctx, { frequencia: freq, duracao: 0.32, tipo: 'triangle', volume: 0.1, inicio: i * 0.35 });
    }
  },

  // Buzina grossa de caminhão: 2 notas graves (0,5 s).
  buzinaGrossa: ctx => {
    nota(ctx, { frequencia: 164.81, duracao: 0.16, tipo: 'sawtooth', volume: 0.07, inicio: 0 });
    nota(ctx, { frequencia: 146.83, duracao: 0.24, tipo: 'sawtooth', volume: 0.07, inicio: 0.22 });
  },

  // Jato d'água dos bombeiros: sopro filtrado suave (0,65 s).
  jato: ctx => {
    const duracao = 0.65;
    const tamanho = Math.floor(ctx.sampleRate * duracao);
    const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i += 1) {
      dados[i] = Math.random() * 2 - 1;
    }
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(1100, ctx.currentTime);
    filtro.Q.setValueAtTime(1.4, ctx.currentTime);
    const ganho = ctx.createGain();
    const t0 = ctx.currentTime;
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.exponentialRampToValueAtTime(0.11, t0 + 0.05);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(ctx.destination);
    fonte.start(t0);
    fonte.stop(t0 + duracao + 0.02);
  },

  // Despejo de cimento da betoneira: som grave suave (0,65 s).
  despejo: ctx => {
    glissando(ctx, { de: 190, para: 110, duracao: 0.45, tipo: 'triangle', volume: 0.14, inicio: 0 });
    glissando(ctx, { de: 150, para: 95, duracao: 0.35, tipo: 'sine', volume: 0.12, inicio: 0.28 });
  },

  // Poça de lama: respingo úmido curto com queda grave (0,32 s).
  splash: ctx => {
    const duracao = 0.28;
    const tamanho = Math.floor(ctx.sampleRate * duracao);
    const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i += 1) {
      dados[i] = Math.random() * 2 - 1;
    }
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(900, ctx.currentTime);
    filtro.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + duracao);
    filtro.Q.setValueAtTime(1.8, ctx.currentTime);
    const ganho = ctx.createGain();
    const t0 = ctx.currentTime;
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(ctx.destination);
    fonte.start(t0);
    fonte.stop(t0 + duracao + 0.02);
    glissando(ctx, { de: 260, para: 110, duracao: 0.18, tipo: 'sine', volume: 0.12, inicio: 0 });
  },

  // Escovas e espuma do lava-rápido: chiado macio em ondas (0,8 s).
  escovas: ctx => {
    const duracao = 0.8;
    const tamanho = Math.floor(ctx.sampleRate * duracao);
    const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i += 1) {
      dados[i] = Math.random() * 2 - 1;
    }
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(1400, ctx.currentTime);
    filtro.Q.setValueAtTime(2.0, ctx.currentTime);
    const ganho = ctx.createGain();
    const t0 = ctx.currentTime;
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.exponentialRampToValueAtTime(0.08, t0 + 0.08);
    ganho.gain.exponentialRampToValueAtTime(0.03, t0 + 0.32);
    ganho.gain.exponentialRampToValueAtTime(0.09, t0 + 0.52);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(ctx.destination);
    fonte.start(t0);
    fonte.stop(t0 + duracao + 0.02);
  },
  nota1: ctx => tocarNotaMusical(ctx, FREQUENCIAS_NOTAS[0]),
  nota2: ctx => tocarNotaMusical(ctx, FREQUENCIAS_NOTAS[1]),
  nota3: ctx => tocarNotaMusical(ctx, FREQUENCIAS_NOTAS[2]),
  nota4: ctx => tocarNotaMusical(ctx, FREQUENCIAS_NOTAS[3]),
  nota5: ctx => tocarNotaMusical(ctx, FREQUENCIAS_NOTAS[4]),

  // Batida de asa do dragão (Ilhas dos Dragões, J16): sopro curto e baixinho (volume 0,04).
  asa: ctx => {
    const duracao = 0.14;
    const tamanho = Math.floor(ctx.sampleRate * duracao);
    const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i += 1) {
      dados[i] = Math.random() * 2 - 1;
    }
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(340, ctx.currentTime);
    filtro.Q.setValueAtTime(1.2, ctx.currentTime);
    const ganho = ctx.createGain();
    const t0 = ctx.currentTime;
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.exponentialRampToValueAtTime(0.04, t0 + 0.025);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(ctx.destination);
    fonte.start(t0);
    fonte.stop(t0 + duracao + 0.02);
  },

  // Respingo na água (Ilhas dos Dragões, J16).
  respingo: ctx => {
    const duracao = 0.28;
    const tamanho = Math.floor(ctx.sampleRate * duracao);
    const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i += 1) {
      dados[i] = Math.random() * 2 - 1;
    }
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(1100, ctx.currentTime);
    filtro.frequency.exponentialRampToValueAtTime(380, ctx.currentTime + duracao);
    filtro.Q.setValueAtTime(1.6, ctx.currentTime);
    const ganho = ctx.createGain();
    const t0 = ctx.currentTime;
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.exponentialRampToValueAtTime(0.14, t0 + 0.02);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(ctx.destination);
    fonte.start(t0);
    fonte.stop(t0 + duracao + 0.02);
    glissando(ctx, { de: 280, para: 130, duracao: 0.16, tipo: 'sine', volume: 0.1, inicio: 0 });
  },

  // Nova descoberta no Caderno da Exploradora (J16): arpejo cristalino curto (~0,45 s).
  descoberta: ctx => {
    const notas = [523.25, 659.25, 783.99, 1046.5];
    notas.forEach((freq, i) => {
      nota(ctx, { frequencia: freq, duracao: 0.18, tipo: 'triangle', volume: 0.13, inicio: i * 0.08 });
    });
  },

  // Dragão cresceu (J16): acorde ascendente festivo (~1,05 s).
  crescer: ctx => {
    const notas = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notas.forEach((freq, i) => {
      nota(ctx, { frequencia: freq, duracao: 0.34, tipo: 'triangle', volume: 0.14, inicio: i * 0.11 });
    });
  },

  // Estrela do céu coletada (J16): plim dourado curto (~0,28 s).
  estrela: ctx => {
    nota(ctx, { frequencia: 987.77, duracao: 0.12, tipo: 'sine', volume: 0.13, inicio: 0 });
    nota(ctx, { frequencia: 1318.51, duracao: 0.24, tipo: 'triangle', volume: 0.14, inicio: 0.06 });
  },

  // Novo amigo dragão (J16): 2 notas alegres (2.6).
  amizade: ctx => {
    nota(ctx, { frequencia: 587.33, duracao: 0.16, tipo: 'triangle', volume: 0.15, inicio: 0 });
    nota(ctx, { frequencia: 880.0, duracao: 0.28, tipo: 'triangle', volume: 0.16, inicio: 0.13 });
  },

  // Sopro de brasa (J16, 2.6).
  soproFogo: ctx => {
    const duracao = 0.5;
    const tamanho = Math.floor(ctx.sampleRate * duracao);
    const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i += 1) {
      dados[i] = Math.random() * 2 - 1;
    }
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(650, ctx.currentTime);
    filtro.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + duracao);
    filtro.Q.setValueAtTime(1.1, ctx.currentTime);
    const ganho = ctx.createGain();
    const t0 = ctx.currentTime;
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.exponentialRampToValueAtTime(0.14, t0 + 0.05);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(ctx.destination);
    fonte.start(t0);
    fonte.stop(t0 + duracao + 0.02);
  },

  // Sopro gelado (J16, Etapa C3): brisa aguda + tilintar cristalino.
  soproGelo: ctx => {
    const duracao = 0.55;
    const tamanho = Math.floor(ctx.sampleRate * duracao);
    const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i += 1) {
      dados[i] = Math.random() * 2 - 1;
    }
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(1900, ctx.currentTime);
    filtro.frequency.exponentialRampToValueAtTime(3200, ctx.currentTime + duracao);
    filtro.Q.setValueAtTime(2.0, ctx.currentTime);
    const ganho = ctx.createGain();
    const t0 = ctx.currentTime;
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.exponentialRampToValueAtTime(0.11, t0 + 0.04);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(ctx.destination);
    fonte.start(t0);
    fonte.stop(t0 + duracao + 0.02);
    nota(ctx, { frequencia: 1318.51, duracao: 0.22, tipo: 'sine', volume: 0.08, inicio: 0.04 });
    nota(ctx, { frequencia: 1760.0, duracao: 0.26, tipo: 'sine', volume: 0.07, inicio: 0.12 });
  },

  // Nota de cristal / Canto (J16, Etapa C5, usa FREQUENCIAS_NOTAS).
  canto: (ctx, opcoes = {}) => {
    const idx = Math.max(0, Math.min(FREQUENCIAS_NOTAS.length - 1, opcoes.nota ?? 0));
    const freq = FREQUENCIAS_NOTAS[idx];
    nota(ctx, { frequencia: freq, duracao: 0.36, tipo: 'sine', volume: 0.14, inicio: 0 });
    nota(ctx, { frequencia: freq * 2, duracao: 0.22, tipo: 'triangle', volume: 0.05, inicio: 0.01 });
  },

  // Canto livre do dragão-cristal (3 notas alegres).
  cantoLivre: ctx => {
    [0, 2, 4].forEach((n, i) => {
      const freq = FREQUENCIAS_NOTAS[n];
      nota(ctx, { frequencia: freq, duracao: 0.26, tipo: 'sine', volume: 0.13, inicio: i * 0.09 });
      nota(ctx, { frequencia: freq * 2, duracao: 0.16, tipo: 'triangle', volume: 0.04, inicio: i * 0.09 + 0.01 });
    });
  },

  // A mãe baleia responde de longe (J16 “Além da névoa”, Fase 4): dois chamados compridos, que sobem e descem.
  cantoBaleia: ctx => {
    glissando(ctx, { de: 220, para: 415, duracao: 0.9, tipo: 'sine', volume: 0.13, inicio: 0 });
    glissando(ctx, { de: 440, para: 830, duracao: 0.8, tipo: 'triangle', volume: 0.03, inicio: 0.05 });
    glissando(ctx, { de: 390, para: 175, duracao: 1.3, tipo: 'sine', volume: 0.13, inicio: 0.85 });
    glissando(ctx, { de: 780, para: 350, duracao: 1.0, tipo: 'triangle', volume: 0.03, inicio: 0.9 });
  },

  // O canto que não é de baleia: muito mais grave. As notas de cima existem para o alto-falante do notebook, que não
  // toca 60 Hz.
  cantoGrave: ctx => {
    glissando(ctx, { de: 74, para: 49, duracao: 2.6, tipo: 'sine', volume: 0.3, inicio: 0 });
    glissando(ctx, { de: 148, para: 98, duracao: 2.4, tipo: 'triangle', volume: 0.16, inicio: 0.04 });
    glissando(ctx, { de: 222, para: 147, duracao: 2.0, tipo: 'sine', volume: 0.05, inicio: 0.1 });
  },

  // A ilha cantando (~6 s, J16 Cap. 5): gafanhotos → calango → gavião → acorde final.
  ilhaCanta: ctx => {
    for (let i = 0; i < 4; i += 1) {
      nota(ctx, { frequencia: 2450 + (i % 2) * 320, duracao: 0.08, tipo: 'triangle', volume: 0.05, inicio: 0.05 + i * 0.34 });
    }
    [523.25, 659.25, 783.99, 659.25].forEach((f, i) => {
      nota(ctx, { frequencia: f * 1.5, duracao: 0.22, tipo: 'sine', volume: 0.09, inicio: 1.5 + i * 0.34 });
    });
    glissando(ctx, { de: 980, para: 620, duracao: 0.55, tipo: 'triangle', volume: 0.09, inicio: 3.0 });
    glissando(ctx, { de: 1120, para: 740, duracao: 0.5, tipo: 'triangle', volume: 0.08, inicio: 3.7 });
    [DO5, MI5, SOL5, DO6].forEach((f, i) => {
      nota(ctx, { frequencia: f, duracao: 1.35, tipo: 'sine', volume: 0.09, inicio: 4.5 + i * 0.05 });
    });
  },

  // Rajada (J16, Etapa C6): sopro forte de vento no voo rápido.
  rajada: ctx => {
    const duracao = 0.45;
    const tamanho = Math.floor(ctx.sampleRate * duracao);
    const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i += 1) {
      dados[i] = Math.random() * 2 - 1;
    }
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(420, ctx.currentTime);
    filtro.frequency.exponentialRampToValueAtTime(1150, ctx.currentTime + duracao);
    filtro.Q.setValueAtTime(0.9, ctx.currentTime);
    const ganho = ctx.createGain();
    const t0 = ctx.currentTime;
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.exponentialRampToValueAtTime(0.14, t0 + 0.06);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(ctx.destination);
    fonte.start(t0);
    fonte.stop(t0 + duracao + 0.02);
  },

  // Batida macia na direção livre (P20): "boing" elástico e gentil.
  boing: ctx => {
    glissando(ctx, { de: 160, para: 340, duracao: 0.08, tipo: 'triangle', volume: 0.13, inicio: 0 });
    glissando(ctx, { de: 320, para: 210, duracao: 0.11, tipo: 'triangle', volume: 0.11, inicio: 0.08 });
  },

  // Subir ou descer do meio-fio na direção livre (P20): "tum" discreto.
  meioFio: ctx => {
    glissando(ctx, { de: 120, para: 68, duracao: 0.065, tipo: 'sine', volume: 0.09, inicio: 0 });
  },

  // Passo macio e baixinho dos dinos no Vale dos Dinos (P21, 0D).
  passo: (ctx, { fator = 1 } = {}) => {
    glissando(ctx, { de: 110 * fator, para: 52 * fator, duracao: 0.055, tipo: 'sine', volume: 0.045, inicio: 0 });
  },

  // Rugido grave, curto e brincalhão do Tiranossauro (P21, 1E): nunca assusta.
  rugido: ctx => {
    glissando(ctx, { de: 165, para: 82, duracao: 0.42, tipo: 'sawtooth', volume: 0.09, inicio: 0 });
    glissando(ctx, { de: 118, para: 62, duracao: 0.45, tipo: 'triangle', volume: 0.12, inicio: 0.02 });
    const duracao = 0.42;
    const tamanho = Math.floor(ctx.sampleRate * duracao);
    const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i += 1) dados[i] = Math.random() * 2 - 1;
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(340, ctx.currentTime);
    filtro.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + duracao);
    filtro.Q.setValueAtTime(1.1, ctx.currentTime);
    const ganho = ctx.createGain();
    const t0 = ctx.currentTime;
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.exponentialRampToValueAtTime(0.08, t0 + 0.05);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(ctx.destination);
    fonte.start(t0);
    fonte.stop(t0 + duracao + 0.02);
  },

  // Risadinha alegre dos amigos no sustinho de brincadeira e no esconde-esconde (P21, 1E e 2B).
  risadinha: ctx => {
    [587.33, 739.99, 659.25, 880.0].forEach((freq, i) => {
      nota(ctx, { frequencia: freq, duracao: 0.075, tipo: 'triangle', volume: 0.1, inicio: i * 0.075 });
    });
  },

  // Festa das estrelas (P21, 5A): cada dança é um pedacinho de música, sempre no mesmo tom.
  danca: (ctx, { vez = 0 } = {}) => {
    const frase = [[0, 2, 3, 4], [4, 3, 2, 3], [0, 0, 2, 4], [3, 2, 1, 0], [0, 2, 4, 4]][vez % 5];
    frase.forEach((n, i) => {
      nota(ctx, { frequencia: FREQUENCIAS_NOTAS[n], duracao: 0.17, tipo: 'triangle', volume: 0.13, inicio: i * 0.2 });
      if (i % 2 === 0) nota(ctx, { frequencia: FREQUENCIAS_NOTAS[n] / 4, duracao: 0.14, tipo: 'triangle', volume: 0.12, inicio: i * 0.2 });
    });
  },

  // Fogo de artifício de brincadeira (P21, 5A): um “puf” macio e brilhinhos, sem estouro.
  fogos: ctx => {
    glissando(ctx, { de: 240, para: 130, duracao: 0.16, tipo: 'sine', volume: 0.1, inicio: 0 });
    [1568, 2093, 1760, 2349].forEach((frequencia, i) => {
      nota(ctx, { frequencia, duracao: 0.07, tipo: 'sine', volume: 0.035, inicio: 0.1 + i * 0.09 });
    });
  },

  // Quebrar pedra rachada na cabeçada do Tricerátops (P21, 2A): batida grave + 3 estalinhos de pedrinha.
  quebrarPedra: ctx => {
    glissando(ctx, { de: 145, para: 58, duracao: 0.16, tipo: 'triangle', volume: 0.14, inicio: 0 });
    [520, 410, 620].forEach((freq, i) => {
      nota(ctx, { frequencia: freq, duracao: 0.045, tipo: 'triangle', volume: 0.1, inicio: 0.06 + i * 0.055 });
    });
  },
};

/** Toca um efeito sonoro pelo nome ('clique', 'acerto', 'sireneBombeiros', etc.). Não faz nada no mudo. */
export function tocar(nome, opcoes = {}) {
  if (lerMudo()) return;
  const receita = RECEITAS[nome];
  if (!receita) return;
  try {
    const ctx = obterContexto();
    if (ctx) receita(ctx, opcoes);
  } catch {
    /* som é enfeite: se falhar, o jogo continua */
  }
}
