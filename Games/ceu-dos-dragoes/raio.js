// raio.js — relâmpago dentro da nuvem escura: de tempo em tempo, ou quando ela sopra fogo na nuvem que chove. Só cálculo, sem tela.
export const DESCANSO = 1.8; // nunca pisca mais que uma vez a cada tanto: não cansa o olho
export function criarRaio(chuva, sorte = Math.random) {
  const r = { x: 0, y: 0, z: 0, f: 0, t: 1e9, semente: 0, conta: 0 }; let espera = 5;
  const cair = (x, y, z) => { if (r.t < DESCANSO) return false; Object.assign(r, { x, y, z, t: 0, semente: sorte() * 100, conta: r.conta + 1 }); espera = 5 + sorte() * 6; return true; };
  /** Fogo na nuvem escura chama o raio na hora. */
  r.chamar = (x, y, z) => { const c = chuva.chuvas.find(o => o.f > 0.25 && chuva.dentro(o, x, z) < 1 && y > o.y - 40); return c ? cair(x, y, z) : false; };
  r.andar = (dt) => {
    r.t += dt; const t = r.t; r.f = t > 1.1 ? 0 : Math.exp(-t * 9) + (t > 0.17 ? 0.75 * Math.exp(-(t - 0.17) * 7) : 0); // dois clarões, o segundo mais macio
    const c = chuva.chuvas.find(o => o.f > 0.6); if (!c) return; espera -= dt; if (espera <= 0) { const a = sorte() * 6.283, d = Math.sqrt(sorte()) * 95; cair(c.x + Math.cos(a) * d, c.y + 45 + sorte() * 50, c.z + Math.sin(a) * d); }
  };
  return r;
}
