// som.js — vento, asas, fogo, nuvem e mar, tudo feito na hora. Respeita o botão de som do site.
import { alternarMudo, estaMudo } from '../../shared/sons.js';

export function criarSom() {
  let ctx = null, geral, abafa, vento, fVento, assobio, fAssobio, fogo, fFogo, ronco, mar, frio, chuva, mudo = estaMudo(), batida = 0, ruido;
  const ganho = (v, para) => { const g = ctx.createGain(); g.gain.value = v; g.connect(para); return g; };
  const chiado = (tipo, freq, Q, para) => { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = Q; const g = ganho(0, para); s.connect(f); f.connect(g); s.start(0, Math.random() * 3); return [g, f]; };
  /** Um sopro curto: asa, rodopio, labareda. */
  function sopro(freq, fim, volume, sobe, dura, Q = 0.8) {
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; f.type = 'bandpass'; f.Q.value = Q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(fim, t + dura);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + sobe); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); s.connect(f); f.connect(g); g.connect(abafa); s.start(t, Math.random() * 3, dura + 0.05);
  }
  /** Uma voz de bicho: `notas` = [[segundo, altura]…], com um tremido. */
  function voz(notas, dura, volume, tipo, treme, quanto, corta = 0, atraso = 0) {
    if (!ctx) return; const t = ctx.currentTime + atraso, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(notas[0][1], t); for (const [s, f] of notas.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + s);
    if (treme) { const l = ctx.createOscillator(), a = ganho(quanto, o.frequency); l.frequency.value = treme; l.connect(a); l.start(t); l.stop(t + dura); } g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.08, dura * 0.25)); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    if (corta) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corta; o.connect(f); f.connect(g); } else o.connect(g); g.connect(abafa); o.start(t); o.stop(t + dura + 0.05);
  }
  return {
    mudo: () => mudo,
    ligar() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return; ctx = new Audio();
      geral = ganho(0, ctx.destination); geral.gain.setTargetAtTime(mudo ? 0 : 1.35, ctx.currentTime, 0.6); abafa = ctx.createBiquadFilter(); abafa.type = 'lowpass'; abafa.frequency.value = 14000; abafa.connect(geral);
      ruido = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
      [vento, fVento] = chiado('lowpass', 420, 0.4, abafa); [assobio, fAssobio] = chiado('bandpass', 900, 1.6, abafa); [fogo, fFogo] = chiado('lowpass', 900, 0.5, abafa); [ronco] = chiado('lowpass', 95, 1.2, abafa); [mar] = chiado('bandpass', 1500, 0.5, abafa); [frio] = chiado('bandpass', 2600, 0.6, abafa); [chuva] = chiado('highpass', 1800, 0.3, abafa);
    },
    alternar() { mudo = alternarMudo(); if (ctx) geral.gain.setTargetAtTime(mudo ? 0 : 1.35, ctx.currentTime, 0.03); return mudo; },
    dormir(sim) { if (ctx) { if (sim) ctx.suspend(); else ctx.resume(); } },
    clique() { if (ctx) { sopro(3200, 1800, 0.3, 0.004, 0.05, 2); setTimeout(() => { if (ctx) sopro(2200, 1200, 0.26, 0.004, 0.06, 2); }, 90); } },
    /** Trovão macio, que chega atrasado como de verdade. */
    trovao(longe) { if (!ctx) return; const t = ctx.currentTime + Math.min(2.4, longe / 340), v = 0.95 / (1 + longe / 420); for (const [d, dura, f, k] of [[0, 1.1, 260, 0.7], [0.22, 2.6, 120, 1], [0.95, 3.2, 80, 0.8]]) { const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; q.type = 'lowpass'; q.frequency.setValueAtTime(f, t + d); q.frequency.exponentialRampToValueAtTime(f * 0.4, t + d + dura); g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(v * k, t + d + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + d + dura); s.connect(q); q.connect(g); g.connect(geral); s.start(t + d, Math.random(), dura + 0.1); } },
    onda(forca) { if (ctx) { sopro(900, 260, 0.75 * forca, 0.05, 1.7, 0.4); sopro(190, 60, 0.9 * forca, 0.03, 0.9, 0.6); } },
    sopraBaleia() { if (ctx) sopro(1500, 700, 0.13, 0.12, 1.1, 0.5); },
    canto() { voz([[0, 210], [0.7, 330], [1.3, 250], [2.3, 165]], 2.8, 0.13, 'sine', 5, 6); },
    piado(agudo = 1) { voz([[0, 620 * agudo], [0.07, 1250 * agudo], [0.17, 900 * agudo]], 0.26, 0.1, 'triangle', 24, 40); setTimeout(() => voz([[0, 800 * agudo], [0.09, 1500 * agudo], [0.24, 1050 * agudo]], 0.34, 0.1, 'triangle', 22, 40), 230); },
    chamado() { voz([[0, 150], [0.2, 300], [0.55, 235], [1, 130]], 1.15, 0.2, 'sawtooth', 31, 14, 900); },
    brilho() { [784, 988, 1175, 1568].forEach((f, i) => voz([[0, f], [0.5, f]], 0.9, 0.05, 'sine', 0, 0, 0, i * 0.09)); },
    pirueta() { if (ctx) { sopro(300, 1700, 0.34, 0.45, 0.8, 1.1); } },
    mover(v, e) {
      if (!ctx) return; const t = ctx.currentTime, r = Math.min(1, v.vel / 72), rajada = 0.85 + 0.15 * Math.sin(v.tempo * 0.7) + 0.1 * Math.sin(v.tempo * 1.9);
      vento.gain.setTargetAtTime((0.05 + r * 0.24) * rajada, t, 0.15); fVento.frequency.setTargetAtTime(260 + r * r * 1150, t, 0.2);
      assobio.gain.setTargetAtTime((0.004 + r ** 3 * 0.05 + Math.abs(v.curva) * 0.018) * rajada, t, 0.2); fAssobio.frequency.setTargetAtTime(600 + r * 900 + Math.abs(v.curva) * 350, t, 0.25);
      abafa.frequency.setTargetAtTime(14000 - 12600 * e.dentro, t, 0.12);
      const tremula = 0.8 + 0.2 * Math.sin(v.tempo * 31) * Math.sin(v.tempo * 47); fogo.gain.setTargetAtTime(e.fogo * 0.42 * tremula, t, 0.03); fFogo.frequency.setTargetAtTime(500 + 1100 * e.fogo * tremula, t, 0.04); ronco.gain.setTargetAtTime(e.fogo * 0.75 + e.furou * 0.35, t, 0.06);
      frio.gain.setTargetAtTime(e.junta * 0.12 * (0.85 + 0.15 * Math.sin(v.tempo * 9)), t, 0.08); chuva.gain.setTargetAtTime(e.chuva * 0.13, t, 0.4);
      mar.gain.setTargetAtTime(0.13 * e.agua * (0.5 + r) + 0.02 * Math.max(0, 1 - v.y / 90), t, 0.12);
      const n = Math.floor((v.fase - 0.5) / 6.28319); if (n !== batida) { batida = n; if (v.forca > 0.22 && v.recolhe < 0.1) sopro(210, 85, 0.5 * Math.min(1, v.forca), 0.09, 0.42, 0.7); } // a asa desce: um “vuf” grave
    },
  };
}
