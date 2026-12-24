// chuva.js — nuvem que ela junta demais no mesmo lugar escurece e chove; onde chove, a terra seca fica verde e floresce. Só cálculo, sem tela.
import { LADO, dado } from './nuvem.js';

export const PRECISA = 3.4, RAIO = 170, DURA = 46, LADO_VIDA = 128; // segundos juntando no mesmo lugar; metros; segundos de chuva; quadrados do mapa da vida
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), suave = (t) => { const v = lim(t); return v * v * (3 - 2 * v); }, perto = v => v - LADO * Math.round(v / LADO), volta = v => ((v % LADO_VIDA) + LADO_VIDA) % LADO_VIDA;

/** `secas`: ilhas que começam sem verde, como { x, z, raio }. */
export function criarChuva(secas = []) {
  const potes = [], chuvas = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0, idade: 1e9, f: 0 })), n = LADO_VIDA, vida = new Uint8Array(n * n * 4), passo = LADO / n;
  for (let k = 0, q = 0; k < n; k += 1) for (let i = 0; i < n; i += 1, q += 4) { let v = 1; const x = (i + 0.5) * passo - LADO / 2, z = (k + 0.5) * passo - LADO / 2; for (const s of secas) v = Math.min(v, suave((Math.hypot(perto(x - s.x), perto(z - s.z)) / s.raio - 1.05 + (dado(i, k, 5) - 0.5) * 0.12) / 0.3)); vida[q] = v * 255; vida[q + 3] = 255; }
  let rega = 0; const estado = { potes, chuvas, vida, mudou: true, arco: 0, comecou: 0 };
  /** Ela juntou nuvem aqui por `dt` segundos. `fundo`: altura do pé da nuvem. Devolve true quando começa a chover. */
  estado.somar = (x, z, dt, fundo) => {
    let p = potes.find(o => Math.hypot(perto(o.x - x), perto(o.z - z)) < RAIO); if (!p) { p = { x, z, m: 0 }; potes.push(p); if (potes.length > 12) potes.shift(); }
    p.m += dt; p.x += perto(x - p.x) * Math.min(1, dt * 0.8); p.z += perto(z - p.z) * Math.min(1, dt * 0.8); if (p.m < PRECISA) return false; p.m = 0;
    const ja = chuvas.find(c => c.f > 0 && Math.hypot(perto(c.x - x), perto(c.z - z)) < RAIO); if (ja) { ja.idade = Math.min(ja.idade, 5); return false; }
    const c = chuvas.reduce((a, b) => (b.idade > a.idade ? b : a)); Object.assign(c, { x: p.x, y: fundo(p.x, p.z), z: p.z, idade: 0, f: 0 }); estado.comecou += 1; return true;
  };
  estado.andar = (dt) => {
    for (const p of potes) p.m = Math.max(0, p.m - dt * 0.12); let maior = 0;
    for (const c of chuvas) { c.idade += dt; c.f = suave(c.idade / 5) * suave((DURA - c.idade) / 9); if (c.idade > 7 && c.idade < DURA + 30) maior = 1; }
    estado.arco += (maior - estado.arco) * (1 - Math.exp(-dt * 0.4)); rega += dt; if (rega < 0.2) return;
    for (const c of chuvas) {
      if (c.f < 0.3) continue; const r = Math.ceil(RAIO * 1.25 / passo), ci = Math.floor((c.x + LADO / 2) / passo), ck = Math.floor((c.z + LADO / 2) / passo);
      for (let k = -r; k <= r; k += 1) for (let i = -r; i <= r; i += 1) { const f = suave((1.25 - Math.hypot(i, k) * passo / RAIO) / 0.5) * rega * c.f; if (f <= 0) continue; const q = (volta(ck + k) * n + volta(ci + i)) * 4; vida[q] = Math.min(255, vida[q] + Math.ceil(f * 26)); vida[q + 1] = Math.min(255, vida[q + 1] + Math.ceil(f * 15)); }
      estado.mudou = true;
    }
    rega = 0;
  };
  /** Distância ao meio da chuva `c`: 1 é a beira. */
  estado.dentro = (c, x, z) => Math.hypot(perto(c.x - x), perto(c.z - z)) / RAIO;
  /** O quanto chove neste ponto, de 0 a 1. Acima do pé da nuvem não chove. */
  estado.em = (x, z, y = 0) => chuvas.reduce((m, c) => Math.max(m, (y > c.y + 25 ? 0 : c.f) * suave((1.1 - Math.hypot(perto(c.x - x), perto(c.z - z)) / RAIO) / 0.3)), 0);
  return estado;
}
