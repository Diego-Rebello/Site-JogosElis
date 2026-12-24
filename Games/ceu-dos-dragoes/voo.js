// voo.js — do comando ao voo. Só cálculo, sem tela. Rumo 0 olha para +z; rumo e curva positivos são para a esquerda.
export const TETO = 900, VEL = { calma: 34, rapida: 72, lenta: 17 }, GIRO = 1.25;
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, suave = (t) => { const v = lim(t, 0, 1); return v * v * (3 - 2 * v); };

export const criarVoo = (x, y, z, rumo) => ({ x, y, z, rumo, subida: 0, curva: 0, vel: VEL.calma, forca: 1, fase: 0, giro: 0, lado: 1, rola: 0, recolhe: 0, desvia: 0, tempo: 0 });

/** O quanto o dragão precisa subir (radianos) para passar por cima do que vem pela frente. */
function rampa(v, chao) {
  let r = -2, px = v.x, pz = v.z, antes = 0;
  for (const d of [10, 20, 31, 43, 56, 70, 85, 101, 118, 136, 155, 175, 196, 218, 242, 268, 296]) {
    const a = v.rumo + v.curva * Math.min(0.9, d / v.vel * 0.35); px += Math.sin(a) * (d - antes); pz += Math.cos(a) * (d - antes); antes = d;
    for (const l of [-9, 0, 9]) { const h = chao(px + Math.cos(a) * l, pz - Math.sin(a) * l), terra = h > 0; if (!terra && d > 85) continue; r = Math.max(r, Math.atan((Math.max(h, 0) + (terra ? 48 : 6.5 + Math.abs(v.curva) * 3) - v.y) / Math.max(d - 8, 14))); }
  }
  return r;
}

/** Um passo do voo. `c` = { virar −1..1 (esquerda +), subir −1..1, acelerar −1..1, pirueta }, `chao(x, z)` = altura da pedra (negativa no mar). */
export function voar(v, c, dt, chao) {
  v.tempo += dt; const k = q => 1 - Math.exp(-dt * q);
  if (c.pirueta && v.giro === 0) { v.giro = 1e-4; v.lado = Math.abs(v.curva) > 0.12 ? Math.sign(v.curva) : -v.lado; }
  if (v.giro > 0) { v.giro += dt / GIRO; if (v.giro >= 1) v.giro = 0; }
  v.rola = v.lado * Math.PI * 2 * suave(v.giro) || 0; v.recolhe = Math.sin(Math.PI * v.giro) ** 2 * 0.8;

  v.curva = mix(v.curva, lim(c.virar, -1, 1), k(2.7)); v.rumo += v.curva * 0.78 * dt;
  let alvo = lim(c.subir, -1, 1) * 0.78; const falta = TETO - v.y; alvo = Math.min(alvo, lim(falta / 160, -1, 1) * 0.8);
  const r = rampa(v, chao); v.desvia = mix(v.desvia, r > alvo + 0.02 && r > -0.5 ? 1 : 0, k(4)); if (r > alvo) alvo = Math.min(1.2, r);
  v.subida = mix(v.subida, alvo, k(r > v.subida + 0.05 ? 6 : 2.4));

  let vel = c.acelerar >= 0 ? mix(VEL.calma, VEL.rapida, c.acelerar) : mix(VEL.calma, VEL.lenta, -c.acelerar); vel -= Math.sin(v.subida) * (v.subida > 0 ? 11 : 26); if (r > 0.75) vel = Math.min(vel, 24);
  v.vel = mix(v.vel, vel, k(r > 0.75 ? 3 : 1.15));
  const p = Math.cos(v.subida) * v.vel * dt; v.x += Math.sin(v.rumo) * p; v.z += Math.cos(v.rumo) * p; v.y += Math.sin(v.subida) * v.vel * dt;
  // garantia: nem raspando ele entra na pedra ou no mar
  const h = chao(v.x, v.z), piso = Math.max(h, 0) + 5; if (v.y < piso) { v.y = piso; v.subida = Math.max(v.subida, 0.1); }

  // asas: bate para subir e acelerar, plana para descer; no passeio, bate um pouco e plana um pouco
  const ciclo = v.tempo % 11, passeio = 1 - 0.9 * suave((ciclo - 5.5) / 1.4) * suave((11 - ciclo) / 1.4), quer = lim(passeio * 0.85 + Math.max(0, v.subida) * 1.7 + Math.max(0, c.acelerar) * 0.75 - Math.max(0, -v.subida - 0.1) * 3.2, 0.04, 1.12) * (1 - v.recolhe);
  v.forca = mix(v.forca, quer, k(2.4)); v.fase += dt * (3.7 + 0.7 * v.forca + 2.3 * Math.max(0, c.acelerar) * v.forca); return v;
}
