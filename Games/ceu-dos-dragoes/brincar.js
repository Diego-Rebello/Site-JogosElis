// brincar.js — o que o dragão faz com o céu: abre túnel, sopra fogo, levanta água e gira num anel de névoa.
import * as THREE from 'three';
import { BASE, CELULA, NY, abrir, crescer, densidadeEm, solEm } from './nuvem.js';
import { AGUA, ESPUMA, FOGO, NEVOA } from './cena/particulas.js';

const { sin, cos, random, min, max, PI } = Math, entre = (a, b) => a + (b - a) * random(), suave = (t) => { const v = min(1, max(0, t)); return v * v * (3 - 2 * v); };

/** Até onde o fogo fura, em metros a partir da boca. */
export const ALCANCE = 110;

export function criarBrincar(ceu, part, fogos, chao, chuva, raio) {
  const bolas = [], clarao = [0, 1, 2, 3, 4, 5, 6].map(() => ({ x: 0, y: 0, z: 0, f: 0 })), F = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(), T = new THREE.Vector3(), caroco = new THREE.Vector3();
  let sobraFogo = 0, sobraSopro = 0, sobraJunta = 0, sobraGota = 0, passa = 0, sobraIncha = 0, sobraFiapo = 0, sobraBola = 0, sobraAgua = 0, sobraNevoa = 0,  anel = false, tremor = 0, chama = 0;
  const estado = { mostra: 0, fogo: 0, dentro: 0, agua: 0, furou: 0, junta: 0, chuva: 0 }, pe = (x, z) => { for (let y = BASE + CELULA / 2; y < BASE + NY * CELULA; y += CELULA) if (densidadeEm(ceu, x, y, z) > 0.25) return y; return 300; }; // pe: onde começa a nuvem, de baixo para cima
  const nevoa = (p, v, r0, r1, vida, alfa) => part.nascer({ tipo: NEVOA, p, v, r0, r1, vida, alfa, freio: 1.2 });
  return {
    estado,
    /** Água que espirra do mar: a baleia que sobe, que cai (`forca` 1) ou só sopra (0). */
    espirrar(x, z, forca) {
      if (forca === 0) { for (let i = 0; i < 34; i += 1) nevoa([x + entre(-0.6, 0.6), 1, z + entre(-0.6, 0.6)], [entre(-2.6, 2.6), entre(9, 24), entre(-2.6, 2.6)], 0.7, entre(4, 9), entre(1.6, 3.4), entre(0.35, 0.65)); return; }
      for (let i = 0; i < 230 * forca; i += 1) { const a = entre(0, 6.283), r = entre(1, 7) * forca, k = entre(3, 15) * forca; part.nascer({ tipo: AGUA, p: [x + cos(a) * r, 0.4, z + sin(a) * r], v: [cos(a) * k, entre(8, 27) * (0.45 + 0.55 * forca), sin(a) * k], r0: entre(0.05, 0.14), r1: entre(0.08, 0.2), vida: entre(1.2, 2.8), alfa: 0.75, freio: 0.25, peso: 14, estica: 2.2 }); }
      for (let i = 0; i < 74 * forca; i += 1) { const a = entre(0, 6.283), r = entre(1, 6) * forca, k = entre(2, 11) * forca; nevoa([x + cos(a) * r, 0.8, z + sin(a) * r], [cos(a) * k, entre(5, 21) * forca, sin(a) * k], 1.4, entre(5, 12) * (0.5 + 0.5 * forca), entre(1.3, 3), entre(0.4, 0.8)); }
      for (let i = 0; i < 22 * forca; i += 1) { const a = entre(0, 6.283), k = entre(1, 8) * forca; part.nascer({ tipo: ESPUMA, p: [x + cos(a) * k, 0.35, z + sin(a) * k], v: [cos(a) * k * 0.7, 0, sin(a) * k * 0.7], r0: entre(2, 4), r1: entre(9, 17) * forca, vida: entre(4, 8), alfa: 0.7, freio: 0.5, roda: 0 }); }
    },
    /** Fagulhas de festa: um ovo que abre, um amigo que chega. */
    festejar(x, y, z, n = 90) { for (let i = 0; i < n; i += 1) { const a = entre(0, 6.283), b = entre(-1, 1), h = Math.sqrt(1 - b * b), k = entre(5, 24); part.nascer({ tipo: FOGO, cor: [1, 1, 2], p: [x + cos(a) * h * 2, y + b * 2, z + sin(a) * h * 2], v: [cos(a) * h * k, b * k + 5, sin(a) * h * k], r0: entre(0.16, 0.42), r1: 0.05, vida: entre(1.2, 3), alfa: 1, freio: 1, peso: 1.5, estica: 0.4 }); if (i % 5 === 0) part.nascer({ tipo: NEVOA, p: [x, y, z], v: [cos(a) * h * 9, b * 9 + 2, sin(a) * h * 9], r0: 1.5, r1: entre(5, 9), vida: entre(1, 2), alfa: 0.4, cor: [1.9, 1.5, 0.9], freio: 1.2 }); } },
    fagulha(x, y, z) { const e = () => entre(-38, 38); part.nascer({ tipo: FOGO, cor: [1, 1, 2], p: [x + e(), y + e(), z + e()], v: [entre(-4, 4), entre(1, 7), entre(-4, 4)], r0: entre(0.7, 1.3), r1: 0.2, vida: entre(2, 4), alfa: 1, estica: 0.1 }); },
    /** Um amigo sopra junto: filhote solta faísca, adulto solta labareda. `p`: a boca; `d`: para onde. */
    amigoSopra(p, d, vel, porte, dt) { if (p.y < -900 || random() > dt * (porte > 0.6 ? 90 : 52)) return; const V = entre(38, 58) + vel; for (let i = 0; i < (porte > 0.6 ? 2 : 1); i += 1) part.nascer({ tipo: FOGO, p: [p.x, p.y, p.z], v: [d.x * V + entre(-2, 2), d.y * V + entre(-2, 2), d.z * V + entre(-2, 2)], r0: 0.2 * porte, r1: entre(2, 4.4) * porte, vida: entre(0.3, 0.6), alfa: 0.9, freio: 0.4, peso: -5, estica: 0.6 }); },
    /** Água que escorre do corpo da baleia no ar. */
    escorrer(x, y, z, vx, vz) { if (y < 0) return; part.nascer({ tipo: AGUA, p: [x + entre(-3, 3), y - 2, z + entre(-3, 3)], v: [vx + entre(-3, 3), entre(-4, 3), vz + entre(-3, 3)], r0: 0.09, r1: 0.16, vida: entre(0.8, 1.8), alfa: 0.7, peso: 12, estica: 2.5 }); if (random() < 0.3) nevoa([x, y - 2, z], [vx + entre(-3, 3), entre(-5, 1), vz + entre(-3, 3)], 0.8, entre(2.5, 5), entre(0.7, 1.4), 0.4); },
    /** `boca` e `mira`: de onde sai e para onde vai o fogo. `pontas`: as pontas das asas. */
    andar(dt, v, c, boca, mira, pontas) {
      F.set(sin(v.rumo) * cos(v.subida), sin(v.subida), cos(v.rumo) * cos(v.subida)); D.set(-cos(v.rumo), 0, sin(v.rumo)); U.crossVectors(D, F).normalize(); const q = 1 - Math.exp(-dt * 14);
      // ---- túnel: abre à frente dele, para a parede passar perto dos lados
      const adiante = 14 + v.vel * 0.42, gira = suave(v.giro * 4) * (v.giro > 0 ? 1 : 0); let saiu = 0;
      for (const a of [0, adiante * 0.5, adiante]) saiu += abrir(ceu, v.x + F.x * a, v.y + F.y * a + 3, v.z + F.z * a, 60 + 48 * gira, q * (a ? 0.75 : 1)); saiu += abrir(ceu, v.x - F.x * 24, v.y - F.y * 24 + 6, v.z - F.z * 24, 58, q);
      estado.dentro += ((saiu > 0.12 ? 1 : 0) - estado.dentro) * (1 - Math.exp(-dt * (saiu > 0.12 ? 7 : 1.6)));
      sobraNevoa += dt * (saiu > 0.1 ? 95 : estado.dentro * 26);
      while (sobraNevoa > 1) { sobraNevoa -= 1; const a = entre(0, 6.283), perto = random() < 0.4, r = perto ? entre(3, 12) : entre(13, 27), f = perto ? entre(8, 30) : entre(20, 60), k = entre(0.1, 0.4) * v.vel; T.set(v.x, v.y, v.z).addScaledVector(F, f).addScaledVector(D, cos(a) * r).addScaledVector(U, sin(a) * r + 2); nevoa([T.x, T.y, T.z], [F.x * k + D.x * -sin(a) * 5, F.y * k + U.y * cos(a) * 5, F.z * k + D.z * -sin(a) * 5], perto ? 1 : entre(2, 4), perto ? entre(3, 7) : entre(8, 15), entre(1.1, 2.2), perto ? entre(0.2, 0.42) : entre(0.12, 0.3)); }

      // ---- fogo
      const sopra = c.fogo && v.giro === 0; chama += ((sopra ? 1 : 0) - chama) * (1 - Math.exp(-dt * (sopra ? 16 : 7))); estado.fogo = chama; estado.mostra += ((sopra || c.junta ? 1 : 0) - estado.mostra) * (1 - Math.exp(-dt * (sopra || c.junta ? 2 : 0.7)));
      if (sopra) {
        sobraFogo += dt * 190; sobraBola += dt * 15;
        while (sobraFogo > 1) { sobraFogo -= 1; const V = entre(78, 102) + v.vel, e = 0.05, atras = random() * dt * V; part.nascer({ tipo: FOGO, p: [boca.x + mira.x * atras, boca.y + mira.y * atras, boca.z + mira.z * atras], v: [mira.x * V + (random() - 0.5) * V * e, mira.y * V + (random() - 0.5) * V * e, mira.z * V + (random() - 0.5) * V * e], r0: entre(0.3, 0.5), r1: entre(3, 6.5) + 6 * random() ** 3, vida: entre(0.5, 0.95), alfa: entre(0.7, 1), freio: 0.3, peso: -6, estica: entre(0.3, 0.9) });
          if (random() < 0.14) part.nascer({ tipo: FOGO, cor: [1, 1, 2], p: [boca.x + mira.x * 4, boca.y + mira.y * 4, boca.z + mira.z * 4], v: [mira.x * V * 0.8 + entre(-13, 13), mira.y * V * 0.8 + entre(-9, 15), mira.z * V * 0.8 + entre(-13, 13)], r0: entre(0.12, 0.26), r1: 0.05, vida: entre(0.9, 2), alfa: 1, freio: 0.8, peso: -3, estica: 0.8 }); }
        while (sobraBola > 1) { sobraBola -= 1; bolas.push({ p: boca.clone(), v: mira.clone().multiplyScalar(120 + v.vel), resta: ALCANCE, andou: 0 }); }
      } else { sobraFogo = 0; sobraBola = 0; }
      tremor += dt * 23; fogos[0].set(boca.x + mira.x * 26, boca.y + mira.y * 26, boca.z + mira.z * 26, chama * (0.62 + 0.25 * sin(tremor) + 0.15 * sin(tremor * 2.7)));
      estado.furou *= Math.exp(-dt * 3);
      for (let i = bolas.length - 1; i >= 0; i -= 1) {
        const b = bolas[i]; const passo = b.v.length() * dt; b.resta -= passo; b.andou += passo; b.p.addScaledVector(b.v, dt); const h = chao(b.p.x, b.p.z), bateu = b.p.y < max(h, 0) + 1;
        if (bateu) { for (let n = 0; n < 5; n += 1) nevoa([b.p.x + entre(-5, 5), max(h, 0) + 2, b.p.z + entre(-5, 5)], [entre(-5, 5), entre(6, 16), entre(-5, 5)], 3, entre(12, 20), entre(1.4, 2.6), h > 0 ? 0.25 : 0.4); acende(b.p, 0.7); bolas.splice(i, 1); continue; }
        if (b.andou > 15 && densidadeEm(ceu, b.p.x, b.p.y, b.p.z) > 0.09) {
          b.andou = 0; const s = abrir(ceu, b.p.x, b.p.y, b.p.z, 66, 0.6); if (s > 0.3) { estado.furou = 1; acende(b.p, 1.5); raio.chamar(b.p.x, b.p.y, b.p.z); for (let n = 0; n < 5; n += 1) { const a = entre(0, 6.283), y = entre(-1, 1), r = Math.sqrt(1 - y * y), R = entre(32, 54), X = cos(a) * r, Z = sin(a) * r; part.nascer({ tipo: FOGO, cor: [1, 1, 2], p: [b.p.x + X * R, b.p.y + y * R, b.p.z + Z * R], v: [X * 9 + entre(-6, 6), entre(-2, 12), Z * 9 + entre(-6, 6)], r0: entre(0.5, 1.1), r1: 0.1, vida: entre(1.8, 4), alfa: 1, freio: 0.5, peso: -1, estica: 0.15 }); } if (random() < 0.12) part.nascer({ tipo: NEVOA, p: [b.p.x, b.p.y, b.p.z], v: [entre(-9, 9), entre(4, 12), entre(-9, 9)], r0: 6, r1: entre(16, 26), vida: entre(1.4, 2.6), alfa: 0.4, cor: [0.34, 0.27, 0.25], freio: 1 }); if (random() < 0.5) { const a = entre(0, 6.283), r = entre(32, 50); nevoa([b.p.x + cos(a) * r, b.p.y + sin(a) * r, b.p.z + entre(-20, 20)], [cos(a) * 14, sin(a) * 14 + 3, entre(-6, 6)], 8, entre(20, 32), entre(1.2, 2.4), 0.3); } }
        }
        if (b.resta <= 0) bolas.splice(i, 1);
      }
      clarao.forEach((k, i) => { k.f *= Math.exp(-dt * 0.6); fogos[i + 1].set(k.x, k.y, k.z, k.f * (0.9 + 0.2 * sin(tremor * 1.6 + i * 2))); });

      // ---- junta nuvem: um sopro frio e branco que vira nuvem lá na frente
      const junta = c.junta && !sopra && v.giro === 0; estado.junta += ((junta ? 1 : 0) - estado.junta) * (1 - Math.exp(-dt * (junta ? 10 : 5)));
      if (junta) {
        const L = 118 + v.vel * 0.5; T.copy(boca).addScaledVector(mira, L); sobraSopro += dt * 70; sobraJunta += dt * 9;
        while (sobraSopro > 1) { sobraSopro -= 1; const V = entre(80, 118) + v.vel, e = 0.1; part.nascer({ tipo: NEVOA, p: [boca.x, boca.y, boca.z], v: [mira.x * V + (random() - 0.5) * V * e, mira.y * V + (random() - 0.5) * V * e, mira.z * V + (random() - 0.5) * V * e], r0: 0.3, r1: entre(4, 11), vida: entre(0.8, 1.35), alfa: entre(0.16, 0.34), cor: [1.25, 1.25, 1.3], freio: 0.35, peso: -3 }); }
        while (sobraJunta > 1) { sobraJunta -= 1; passa -= 1; if (passa <= 0) { passa = 7; caroco.set(T.x + entre(-26, 26), T.y + entre(-14, 30), T.z + entre(-26, 26)); } // um caroço e, na casca dele, bolas menores para cima: sai com cara de cúmulo
          const a = entre(0, 6.283), y = entre(-0.25, 1), casca = passa < 5, r = casca ? Math.sqrt(1 - y * y * 0.9) * 50 : 0, R = casca ? entre(33, 45) : 60; crescer(ceu, caroco.x + cos(a) * r, caroco.y + (casca ? y * 50 : 0), caroco.z + sin(a) * r, R, casca ? 0.95 : 0.6); nevoa([T.x + cos(a) * r, T.y + y * 40, T.z + sin(a) * r], [cos(a) * 9, entre(2, 9), sin(a) * 9], 6, entre(18, 34), entre(1, 2), 0.35); }
        sobraFiapo += dt * 46; while (sobraFiapo > 1) { sobraFiapo -= 1; const a = entre(0, 6.283), r = entre(70, 105), k = entre(38, 60), g = entre(26, 40); nevoa([T.x + D.x * cos(a) * r, T.y + sin(a) * r, T.z + D.z * cos(a) * r], [-D.x * (cos(a) * k + sin(a) * g), -sin(a) * k + cos(a) * g, -D.z * (cos(a) * k + sin(a) * g)], 7, 2.5, entre(1, 1.5), 0.5); } // fiapos em espiral, sugados para a nuvem
        chuva.somar(T.x, T.z, dt, pe);
      }
      sobraIncha += dt * 11; if (sobraIncha > 1) { sobraIncha = 0; for (const n of chuva.chuvas) if (n.idade < 5) { const a = entre(0, 6.283), r = Math.sqrt(random()) * 112, R = entre(44, 62); crescer(ceu, n.x + cos(a) * r, n.y + entre(24, 62) + (1 - r / 112) * entre(0, 60), n.z + sin(a) * r, R, 0.7); } } // antes de chover, a nuvem incha para os lados
      chuva.andar(dt); const molha = chuva.em(v.x, v.z, v.y); estado.chuva += (molha - estado.chuva) * (1 - Math.exp(-dt * 3));
      if (molha > 0.05) { sobraGota += dt * molha * 420; while (sobraGota > 1) { sobraGota -= 1; const a = entre(0, 6.283), r = entre(3, 34); T.set(v.x, v.y + entre(4, 24), v.z).addScaledVector(F, entre(-14, 40)); part.nascer({ tipo: AGUA, p: [T.x + cos(a) * r, T.y, T.z + sin(a) * r], v: [6, -46, -4], r0: 0.035, r1: 0.05, vida: 0.7, alfa: 0.42, estica: 14 }); } }

      // ---- rente ao mar: as asas levantam água
      const mar = chao(v.x, v.z) <= 0 ? suave((23 - v.y) / 13) : 0; estado.agua = mar;
      if (mar > 0.02) {
        sobraAgua += dt * mar * (170 + v.vel * 10); const sol = solEm(ceu, v.x, 90, v.z);
        while (sobraAgua > 1) {
          sobraAgua -= 1; const k = random() < 0.5 ? 1 : -1, ponta = pontas[k > 0 ? 0 : 1], baixa = suave((9 - ponta.y) / 7), larg = random() < 0.62 + baixa * 0.3 ? entre(0.8, 1) : entre(0.02, 0.3), px = v.x + (ponta.x - v.x) * larg + F.x * entre(-4, 9), pz = v.z + (ponta.z - v.z) * larg + F.z * entre(-4, 9), lado = k * entre(3, 11), tipo = random();
          if (tipo < 0.14) part.nascer({ tipo: ESPUMA, p: [px, 0.35, pz], v: [D.x * -lado * 0.4, 0, D.z * -lado * 0.4], r0: entre(0.8, 1.8), r1: entre(5, 9), vida: entre(1.6, 3.2), alfa: 0.55 * mar, roda: 0 });
          else if (tipo < 0.46) part.nascer({ tipo: NEVOA, p: [px, 0.6, pz], v: [F.x * v.vel * 0.86 - D.x * lado, entre(3, 9) * (0.5 + mar), F.z * v.vel * 0.86 - D.z * lado], r0: 0.35, r1: entre(2, 5.4), vida: entre(0.6, 1.2), cor: [1.6, 1.65, 1.7], alfa: 0.27 * mar * (0.6 + 0.4 * sol), freio: 0.7, peso: 5 });
          else part.nascer({ tipo: AGUA, p: [px, 0.3, pz], v: [F.x * v.vel * entre(0.7, 0.98) - D.x * lado, entre(5, 14) * (0.45 + 0.6 * mar + 0.4 * baixa), F.z * v.vel * entre(0.7, 0.98) - D.z * lado], r0: entre(0.02, 0.05), r1: entre(0.03, 0.09), vida: entre(0.6, 1.2), alfa: 0.55, freio: 0.35, peso: 17, estica: 3.5 });
        }
      } else sobraAgua = 0;

      // ---- pirueta: um anel de névoa se abre em volta
      if (v.giro > 0.16 && !anel) { anel = true; for (let i = 0; i < 150; i += 1) { const a = i / 150 * 2 * PI + entre(-0.05, 0.05), r = entre(8, 11), k = entre(16, 19); T.set(v.x, v.y, v.z).addScaledVector(F, 6 + entre(-1.5, 1.5)).addScaledVector(D, cos(a) * r).addScaledVector(U, sin(a) * r); part.nascer({ tipo: i % 3 ? NEVOA : FOGO, cor: i % 3 ? [1.7, 1.35, 0.95] : [1, 1, 2], freio: 1.2, estica: 0.3, r0: i % 3 ? 0.8 : 0.22, r1: i % 3 ? entre(1.6, 3) : 0.06, vida: entre(1, 1.6), alfa: i % 3 ? 0.62 : 1, p: [T.x, T.y, T.z], v: [D.x * cos(a) * k + U.x * sin(a) * k + F.x * v.vel * 0.86, U.y * sin(a) * k + F.y * v.vel * 0.86, D.z * cos(a) * k + U.z * sin(a) * k + F.z * v.vel * 0.86] }); } } else if (v.giro === 0) anel = false;
    },
  };
  function acende(p, f) { let k = clarao.find(o => (o.x - p.x) ** 2 + (o.y - p.y) ** 2 + (o.z - p.z) ** 2 < 2000); if (!k) { k = clarao.reduce((a, b) => (b.f < a.f ? b : a)); k.f = 0; k.x = p.x; k.y = p.y; k.z = p.z; } k.f = min(1.5, k.f + f * 0.5); }
}
