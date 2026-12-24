// som.js — motor, areia, água e bolinhas de gude, tudo feito na hora. Respeita o botão de som do site.
import { alternarMudo, estaMudo } from '../../shared/sons.js';

export function criarSom() {
  let ctx = null, geral, motor, oscA, oscB, areia, agua, filtroAreia;
  let mudo = estaMudo();
  const ganho = (valor, para) => { const g = ctx.createGain(); g.gain.value = valor; g.connect(para); return g; };

  function ligar() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    geral = ganho(mudo ? 0 : 0.8, ctx.destination);
    const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    const chiado = (tipo, freq, q) => {
      const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q;
      const g = ganho(0, geral); s.connect(f); f.connect(g); s.start(0, Math.random());
      return [g, f];
    };
    [areia, filtroAreia] = chiado('bandpass', 2600, 0.6);
    [agua] = chiado('bandpass', 900, 1.1);
    const passa = ctx.createBiquadFilter(); passa.type = 'lowpass'; passa.frequency.value = 260;
    motor = ganho(0, geral); passa.connect(motor);
    oscA = ctx.createOscillator(); oscA.type = 'sawtooth'; oscA.frequency.value = 46; oscA.connect(passa); oscA.start();
    oscB = ctx.createOscillator(); oscB.type = 'square'; oscB.frequency.value = 23.4; oscB.connect(passa); oscB.start();
  }

  function sino(freq, volume, dura, atraso = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + atraso, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g); g.connect(geral); o.start(t); o.stop(t + dura + 0.02);
  }

  /** Um rugidinho de brinquedo, mais bocejo do que susto. */
  function rugir() {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), treme = ctx.createOscillator(), quanto = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 620;
    o.frequency.setValueAtTime(130, t); o.frequency.linearRampToValueAtTime(215, t + 0.35); o.frequency.exponentialRampToValueAtTime(75, t + 1.3);
    treme.frequency.value = 23; quanto.gain.value = 16; treme.connect(quanto); quanto.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.17, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    o.connect(f); f.connect(g); g.connect(geral);
    for (const x of [o, treme]) { x.start(t); x.stop(t + 1.45); }
  }

  return {
    ligar,
    mudo: () => mudo,
    alternar() { mudo = alternarMudo(); if (ctx) geral.gain.setTargetAtTime(mudo ? 0 : 0.8, ctx.currentTime, 0.03); return mudo; },
    parar() { ctx?.suspend(); },
    acontecer(que) {
      if (que === 'achou') [1318, 1760, 2637].forEach((f, i) => sino(f, 0.12, 0.5, i * 0.08));
      if (que === 're') sino(1080, 0.05, 0.3);
      if (que === 'buzina') for (const t of [0, 0.2]) { sino(392, 0.13, 0.17, t); sino(494, 0.11, 0.17, t); sino(784, 0.04, 0.17, t); }
      if (que === 'jaVou') [880, 1175].forEach((f, i) => sino(f, 0.09, 0.14, i * 0.12));
      if (que === 'chegou') [784, 1047].forEach((f, i) => sino(f, 0.08, 0.35, i * 0.1));
      if (que === 'bateu') { sino(3100 + Math.random() * 500, 0.06, 0.09); sino(4700, 0.03, 0.06); }
      if (que === 'tesouro') [659, 784, 988, 1319, 1568, 2093].forEach((f, i) => sino(f, 0.1, 0.7, i * 0.09));
      if (que === 'dino') rugir();
      if (que === 'boiou') [523, 659, 784, 1047].forEach((f, i) => sino(f, 0.1, 0.6, i * 0.12));
    },
    mover({ anda, gira, esforco, cai, correnteza }) {
      if (!ctx) return;
      const t = ctx.currentTime, puxa = Math.min(1, anda * 0.9 + gira * 0.25 + esforco * 0.7);
      motor.gain.setTargetAtTime(0.05 + puxa * 0.09, t, 0.08);
      oscA.frequency.setTargetAtTime(44 + puxa * 34, t, 0.12);
      oscB.frequency.setTargetAtTime(22.3 + puxa * 17, t, 0.12);
      areia.gain.setTargetAtTime(Math.min(0.26, esforco * 0.2 + cai * 0.16), t, 0.05);
      filtroAreia.frequency.setTargetAtTime(cai > esforco ? 4200 : 1900, t, 0.1);
      agua.gain.setTargetAtTime(0.012 + correnteza * 0.05, t, 0.3);
    },
  };
}
