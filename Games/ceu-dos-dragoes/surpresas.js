// surpresas.js — o que está escondido no céu e no mar: ninhos que brilham dentro das nuvens e a baleia. Só cálculo, sem tela.
import { LADO, caminho, dado, densidadeEm } from './nuvem.js';

export const perto = (a, b) => a - LADO * Math.round((a - b) / LADO); // a cópia de `a` mais perto de `b`
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Três nuvens gordas, longe umas das outras e perto do passeio, guardam um ninho cada. É sempre o mesmo lugar. */
export function acharNinhos(ceu, chao) {
  const notas = []; for (let n = 0; n < 2600; n += 1) {
    const t = dado(n, 1, 77), [cx, , cz] = caminho(t), [ax, , az] = caminho(t + 0.003), l = Math.hypot(ax - cx, az - cz), lado = (dado(n, 2, 77) < 0.5 ? -1 : 1) * (185 + 150 * dado(n, 3, 77)), x = cx + (az - cz) / l * lado, z = cz - (ax - cx) / l * lado, y = 290 + 150 * dado(n, 4, 77);
    if (chao(x, z) > y - 110) continue; let cheio = 0; for (let e = 0; e < 60; e += 1) { const a = dado(e, 5, 77) * 6.283, b = dado(e, 6, 77) * 2 - 1, r = 88 * Math.cbrt(dado(e, 7, 77)), h = Math.sqrt(1 - b * b); cheio += densidadeEm(ceu, x + Math.cos(a) * h * r, y + b * r, z + Math.sin(a) * h * r); } notas.push([cheio, x, y, z]);
  }
  notas.sort((a, b) => b[0] - a[0]); const l = []; for (const [cheio, x, y, z] of notas) { if (l.every(o => Math.hypot(perto(o.x, x) - x, perto(o.z, z) - z) > 800)) l.push({ x, y, z, cheio: cheio / 60, choca: 0, aberto: false }); if (l.length === 3) break; }
  return l;
}

/** Onde está o ponto do corpo que passou ali no instante `t` do salto. */
export const noSalto = (b, t) => [b.x + b.dx * SALTO.frente * t, SALTO.fundo + SALTO.sobe * t - SALTO.cai / 2 * t * t, b.z + b.dz * SALTO.frente * t];
export const SALTO = { frente: 20, sobe: 23, cai: 8, fundo: -22, dura: 6.4, porte: 1.7 };
/** A baleia: sopra ao longe para chamar; quando ela voa baixo sobre o mar, salta ao lado. */
export function criarSurpresas(ninhos, chao, sorte = Math.random) {
  const baleia = { salta: false, t: 0, x: 0, z: 0, dx: 0, dz: 1, lado: 1, saltos: 0 }; let baixo = 0, descansa = 6, sopro = 9;
  const soMar = (x, z, r) => { for (let a = 0; a < 6.28; a += 0.785) for (const d of [0.4, 1]) if (chao(x + Math.cos(a) * r * d, z + Math.sin(a) * r * d) > -12) return false; return true; };
  return {
    ninhos, baleia,
    /** Devolve o que aconteceu neste passo: { tipo: 'sopro' | 'sobe' | 'cai' | 'chocou', … }. */
    andar(dt, v) {
      const fatos = [];
      ninhos.forEach((n, i) => { if (n.aberto) return; const d = Math.hypot(perto(n.x, v.x) - v.x, n.y - v.y, perto(n.z, v.z) - v.z); n.choca = lim(n.choca + (d < 105 ? dt / 1.1 : -dt * 0.2)); if (n.choca >= 1) { n.aberto = true; fatos.push({ tipo: 'chocou', i, x: perto(n.x, v.x), y: n.y, z: perto(n.z, v.z) }); } });
      const b = baleia, fx = Math.sin(v.rumo), fz = Math.cos(v.rumo); descansa -= dt; sopro -= dt; baixo = v.y < 46 && chao(v.x, v.z) < -12 ? baixo + dt : Math.max(0, baixo - dt * 0.5);
      if (b.salta) { const antes = b.t; b.t += dt; for (const [q, tipo] of [[1.05, 'sobe'], [4.5, 'cai']]) if (antes < q && b.t >= q) fatos.push({ tipo, x: b.x + b.dx * SALTO.frente * q, z: b.z + b.dz * SALTO.frente * q }); if (b.t > SALTO.dura) { b.salta = false; descansa = 22 + sorte() * 14; baixo = 0; } return fatos; }
      if (baixo > 2.6 && descansa <= 0) { // cruza na frente dela, de lado, para a baleia inteira aparecer
        for (const k of [1, -1]) { const lado = k * (v.curva > 0.15 ? 1 : v.curva < -0.15 ? -1 : (b.saltos % 2 ? -1 : 1)), F = 66 + (v.vel - 5) * 2.9, x = v.x + fx * F + fz * lado * 62, z = v.z + fz * F - fx * lado * 62; const a = v.rumo - lado * 1.3; if (!soMar(x + Math.sin(a) * 60, z + Math.cos(a) * 60, 80)) continue; Object.assign(b, { salta: true, t: 0, x, z, dx: Math.sin(a), dz: Math.cos(a), lado, saltos: b.saltos + 1 }); break; }
        if (!b.salta) descansa = 0.8;
      } else if (sopro <= 0 && v.y < 330) { const d = 190 + sorte() * 170, a = v.rumo + (sorte() - 0.5) * 0.8, x = v.x + Math.sin(a) * d, z = v.z + Math.cos(a) * d; if (soMar(x, z, 50)) { sopro = 11 + sorte() * 9; fatos.push({ tipo: 'sopro', x, z }); } else sopro = 1; }
      return fatos;
    },
  };
}
