// gotas.js — água na lente, como num para-brisa: a gota gruda, junta com as vizinhas, engorda e escorre com o vento. Só cálculo, sem tela.
// Medidas em alturas de tela: x vai de 0 a `aspecto`, y de 0 (embaixo) a 1.
export const MAIOR = 0.042, MAX = 240;
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;

export function criarGotas(sorte = Math.random) {
  const entre = (a, b) => a + (b - a) * sorte(), g = { vivas: [], miudas: [], limpa: [], filetes: [], aspecto: 16 / 9, molhada: 0 }; let sobraM = 0, sobraG = 0;
  /** Põe uma gota. As pequenas (r < 0,0062) não se mexem: vão direto para o vidro e secam sozinhas. */
  g.por = (x, y, r) => { g.molhada = Math.max(g.molhada, 0.01); if (r < 0.0062) { if (g.miudas.length < 1500) g.miudas.push(x, y, r, sorte()); return; } if (g.vivas.length >= MAX) g.vivas.shift(); g.vivas.push({ x, y, r, vx: 0, vy: 0, gruda: entre(0.75, 1.3), torce: entre(-1, 1), andou: 0, anda: false, nasce: 0, semente: sorte() }); };
  /** Chove na lente: `muita` 0 a 1. `baixo`: a água vem de baixo e dos lados (mar), e não de todo lugar. */
  g.molhar = (dt, muita, grossa, baixo = false) => {
    sobraM += dt * muita * 62; sobraG += dt * grossa * 27;
    const lugar = () => { const x = sorte() * g.aspecto; return [x, baixo ? sorte() ** mix(2.1, 1, Math.abs(x / g.aspecto * 2 - 1)) : sorte()]; };
    while (sobraM > 1) { sobraM -= 1; const [x, y] = lugar(); g.por(x, y, 0.0012 + 0.005 * sorte() ** 2); }
    while (sobraG > 1) { sobraG -= 1; const [x, y] = lugar(); g.por(x, y, 0.007 + 0.021 * sorte() ** 2.6); }
  };
  /** Uma onda na cara: muita água de uma vez. */
  g.respingo = (forca = 1) => { for (let i = 0; i < 46 * forca; i += 1) { const x = sorte() * g.aspecto, y = sorte(), r = 0.008 + 0.026 * sorte() ** 2; g.por(x, y, r); for (let k = 0; k < 5; k += 1) g.por(x + entre(-3, 3) * r, y + entre(-3, 3) * r, r * entre(0.08, 0.3)); } };
  /** `vento` 0 a 1 (velocidade do dragão), `lado` −1 a 1 (a curva empurra a água para fora). */
  g.andar = (dt, vento, lado = 0) => {
    const { vivas, aspecto } = g, V = vento * vento, cx = aspecto / 2, cy = 0.36;
    for (const o of vivas) {
      o.nasce += dt; o.r -= dt * o.r * (0.012 + 0.1 * V); const dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy) + 1e-4;
      // parado, a gota só desce; correndo, o ar abre a água do meio para fora e para cima
      const fx = dx / d * V * (0.7 + d) + lado * 0.45 * (0.3 + vento), fy = dy / d * V * (0.7 + d) + V * 0.42 - 0.3 * (1 - vento), limite = mix(0.022, 0.0105, vento) * o.gruda;
      if (!o.anda && o.r > limite) o.anda = true; else if (o.anda && o.r < limite * 0.62) o.anda = false; // difícil de soltar, fácil de continuar
      const solta = o.anda ? 1 : 0, peso = (o.r / 0.016) ** 1.25, treme = 0.55 + 0.45 * Math.sin(o.nasce * 5.3 + o.semente * 40) * Math.sin(o.nasce * 2.1 + o.semente * 17), k = 1 - Math.exp(-dt * 7), n = Math.sin(o.y * 47 + o.x * 31 + o.semente * 50) * 0.4 + o.torce * 0.12;
      o.vx = mix(o.vx, solta * (fx - fy * n) * peso * treme, k); o.vy = mix(o.vy, solta * (fy + fx * n) * peso * treme, k); const p = Math.hypot(o.vx, o.vy) * dt; if (p < 1e-6) continue;
      o.x += o.vx * dt; o.y += o.vy * dt; o.andou += p; g.limpa.push(o.x, o.y, o.r * 0.92, o.semente); o.fio = (o.fio ?? 0) + p; if (o.fio > o.r * 0.35) { const q = Math.hypot(o.vx, o.vy), l = o.r * 0.8; g.filetes.push(o.x - o.vx / q * l, o.y - o.vy / q * l, o.r * (0.23 + 0.09 * Math.sin(o.nasce * 9 + o.semente * 30)), Math.atan2(o.vy, o.vx)); o.fio = 0; } // o fio molhado que fica atrás
      if (o.andou > o.r * 1.5) { o.andou = 0; const s = o.r * entre(0.16, 0.42), e = entre(-0.35, 0.35) * o.r, q = Math.hypot(o.vx, o.vy); if (sorte() < 0.72) { g.por(o.x - o.vx / q * o.r * 1.5 - o.vy / q * e, o.y - o.vy / q * o.r * 1.5 + o.vx / q * e, Math.min(s, 0.006)); o.r = Math.cbrt(Math.max(1e-9, o.r ** 3 - s ** 3 * 1.4)); } } // deixa um rastro de contas
    }
    // juntar: a maior engole a que encosta, e a água não se perde
    for (let i = 0; i < vivas.length; i += 1) { const a = vivas[i]; if (a.r <= 0) continue; for (let j = i + 1; j < vivas.length; j += 1) { const b = vivas[j]; if (b.r <= 0) continue; const e = (a.r + b.r) * 0.86, x = a.x - b.x, y = a.y - b.y; if (x > e || x < -e || y > e || y < -e || x * x + y * y > e * e) continue; const [m, f] = a.r >= b.r ? [a, b] : [b, a], w = f.r ** 3 / (m.r ** 3 + f.r ** 3); m.x = mix(m.x, f.x, w); m.y = mix(m.y, f.y, w); m.r = Math.min(MAIOR, Math.cbrt(m.r ** 3 + f.r ** 3)); f.r = 0; if (f === a) break; } }
    g.vivas = vivas.filter(o => o.r > 0.004 && o.x > -0.06 && o.x < aspecto + 0.06 && o.y > -0.06 && o.y < 1.06); for (const l of [g.limpa, g.filetes]) if (l.length > 6000) l.splice(0, l.length - 6000);
    g.molhada = g.vivas.length || g.miudas.length ? 1 : Math.max(0, g.molhada - dt / 22); // 22 s: o tempo de a última conta secar no vidro
  };
  return g;
}
