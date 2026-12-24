// amigos.js — os dragões que voam com ela. Dois andam soltos no céu e três nascem dos ninhos; quem se junta não vai mais embora. Só cálculo, sem tela.
import { caminho } from './nuvem.js';
import { perto } from './surpresas.js';

// lugar de cada um: [para o lado, para cima, para a frente]. O V se abre à frente dela, para caber na tela.
export const TURMA = [
  { cor: 'coral', escala: 0.44, lugar: [15, 1.5, 7], ninho: 0 }, { cor: 'lua', escala: 0.4, lugar: [-15, 2.5, 8], ninho: 1 }, { cor: 'ametista', escala: 0.47, lugar: [8, 3, 36], ninho: 2 },
  { cor: 'esmeralda', escala: 0.92, lugar: [31, 5, 27], passeio: 0.1 }, { cor: 'rubi', escala: 1.02, lugar: [-32, 6, 29], passeio: 0.55 },
];
const mix = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => Math.min(b, Math.max(a, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a)), suave = (t) => { const v = lim(t, 0, 1); return v * v * (3 - 2 * v); };

export function criarAmigos(chao) {
  const lista = TURMA.map((d, i) => ({ ...d, i, estado: d.ninho === undefined ? 'solto' : 'ovo', x: 0, y: -999, z: 0, ox: 0, oy: 0, oz: 0, rumo: 0, subida: 0, curva: 0, fase: i * 1.7, forca: 1, giro: 0, vez: -1, junto: 0, chega: 0, idade: 99, t: d.passeio ?? 0 }));
  let antes = 0;
  const entrar = (a, v) => { a.estado = 'junto'; a.ox = a.x - v.x; a.oy = a.y - v.y; a.oz = a.z - v.z; a.junto = 0; };
  return {
    lista,
    nascer(i, x, y, z, v) { const a = lista.find(o => o.ninho === i); if (!a || a.estado !== 'ovo') return null; Object.assign(a, { x, y: y + 3, z, rumo: v.rumo, idade: 0 }); entrar(a, v); return a; },
    /** Volta como estava no céu guardado. */
    lembrar(cores, v) { for (const a of lista) if (cores.includes(a.cor)) { a.x = v.x + a.lugar[0]; a.y = v.y + a.lugar[1]; a.z = v.z - 40; entrar(a, v); } },
    /** Devolve quem acabou de se juntar. */
    andar(dt, v) {
      const chegou = [], s = Math.sin(v.rumo), c = Math.cos(v.rumo), girou = v.giro > 0 && antes === 0; antes = v.giro;
      for (const a of lista) {
        if (a.estado === 'ovo') continue; const px = a.x, py = a.y, pz = a.z; a.idade += dt; let quer = 1;
        if (a.estado === 'solto') { // dá a volta dele no cânion, mais devagar que ela
          a.t = (a.t + dt * 21 / 5600) % 1; const [x, y, z] = caminho(a.t); a.x = perto(x, v.x); a.y = y + 14 * Math.sin(a.t * 60); a.z = perto(z, v.z); const [x1, , z1] = caminho(a.t + 0.004), alvo = Math.atan2(x1 - x, z1 - z); a.curva = mix(a.curva, lim(volta(alvo - a.rumo) * 6, -1, 1), dt); a.rumo = alvo; a.subida = 0;
          a.chega = Math.hypot(a.x - v.x, a.y - v.y, a.z - v.z) < 85 ? a.chega + dt : 0; if (a.chega > 1) { entrar(a, v); chegou.push(a); }
        } else {
          a.junto += dt; const [L, U, F] = a.lugar, nada = a.idade < 1 ? 0.2 : 1, k = 1 - Math.exp(-dt * mix(0.35, 1.7, suave(a.junto / 4)) * nada), t = v.tempo + a.i * 2.3, lado = L + 1.6 * Math.sin(t * 0.63), frente = F + 2.2 * Math.sin(t * 0.41), alto = U + 1.3 * Math.sin(t * 0.8) + v.curva * L * 0.12;
          a.ox = mix(a.ox, c * lado + s * frente, k); a.oz = mix(a.oz, -s * lado + c * frente, k); a.oy = mix(a.oy, alto, k); a.x = v.x + a.ox; a.y = v.y + a.oy; a.z = v.z + a.oz; const h = chao(a.x, a.z), piso = Math.max(h, 0) + (h > 0 ? 12 : 5); if (a.y < piso) { a.y = piso; a.oy = a.y - v.y; }
          if (dt > 0) { const X = a.x - px, Y = a.y - py, Z = a.z - pz, d = Math.hypot(X, Z), q = 1 - Math.exp(-dt * 4); if (d > dt * 6) { const r = volta(Math.atan2(X, Z) - v.rumo), alvo = v.rumo + lim(r, -0.6, 0.6); a.curva = mix(a.curva, lim(volta(alvo - a.rumo) * 1.6 + v.curva * 0.8, -1, 1), q); a.rumo += volta(alvo - a.rumo) * q; a.subida = mix(a.subida, lim(Math.atan2(Y, d), -0.7, 0.7), q); } }
          if (girou) a.vez = 0.28 + a.i * 0.16; if (a.vez > 0) { a.vez -= dt; if (a.vez <= 0) { a.vez = -1; a.giro = 1e-4; } } // a pirueta passa de um para o outro
          quer = lim(0.7 + 0.3 * Math.sin(t * 0.5) + a.subida, 0.15, 1.1);
        }
        if (a.giro > 0) { a.giro += dt / 1.15; if (a.giro >= 1) a.giro = 0; } a.forca = mix(a.forca, quer, 1 - Math.exp(-dt * 2)); a.fase += dt * (4 + 0.9 * a.forca) * (a.escala < 0.6 ? 1.55 : 1); // filhote bate a asa mais depressa
      }
      return chegou;
    },
  };
}
