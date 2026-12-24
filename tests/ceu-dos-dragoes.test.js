import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { altura } from '../Games/ceu-dos-dragoes/cena/terra.js';
import { BASE, CELULA, FECHA, LADO, NX, NY, NZ, abrir, caminho, crescer, criarCeu, criarRonda, desmanchar, dado, densidadeEm, furar, iluminar, juntar, montarCanion, solEm } from '../Games/ceu-dos-dragoes/nuvem.js';
import { DURA, LADO_VIDA, PRECISA, criarChuva } from '../Games/ceu-dos-dragoes/chuva.js';
import { TETO, criarVoo, voar } from '../Games/ceu-dos-dragoes/voo.js';
import { MAIOR, MAX, criarGotas } from '../Games/ceu-dos-dragoes/gotas.js';
import { DESCANSO, criarRaio } from '../Games/ceu-dos-dragoes/raio.js';
import { acharNinhos, criarSurpresas } from '../Games/ceu-dos-dragoes/surpresas.js';
import { TURMA, criarAmigos } from '../Games/ceu-dos-dragoes/amigos.js';
import { empacotar, porNoCeu, vale } from '../Games/ceu-dos-dragoes/guardar.js';

const SOL = [0.605, 0.229, -0.762], soma = c => c.dens.reduce((a, b) => a + b, 0);

describe('nuvem', () => {
  it('juntar só põe e furar só tira', () => {
    const c = criarCeu(); juntar(c, 0, 400, 0, 120); const cheia = c.dens.slice(), s = soma(c); expect(s).toBeGreaterThan(100);
    furar(c, 40, 400, 0, 90); expect(soma(c)).toBeLessThan(s); expect(c.dens.every((v, i) => v <= cheia[i])).toBe(true); expect(densidadeEm(c, 40, 400, 0)).toBe(0);
    const furada = c.dens.slice(); juntar(c, 40, 400, 0, 60); expect(c.dens.every((v, i) => v >= furada[i] && v <= 1)).toBe(true);
  });
  it('a nuvem na beira do mundo continua do outro lado', () => { const c = criarCeu(); juntar(c, LADO / 2, 400, 0, 100); expect(densidadeEm(c, LADO / 2 - 20, 400, 0)).toBeGreaterThan(0.5); expect(densidadeEm(c, -LADO / 2 + 20, 400, 0)).toBeGreaterThan(0.5); });
  it('o passeio inteiro fica livre, e há nuvem dos lados', () => {
    const c = criarCeu(); montarCanion(c); let lados = 0;
    for (let i = 0; i < 300; i += 1) { const [x, y, z] = caminho(i / 300); for (const d of [-20, 0, 20]) expect(densidadeEm(c, x + d, y, z)).toBeLessThan(0.02); const [a, , b] = caminho(i / 300 + 0.003), l = Math.hypot(a - x, b - z); if ([-260, 260].some(k => densidadeEm(c, x + (b - z) / l * k, y, z - (a - x) / l * k) > 0.1)) lados += 1; }
    expect(lados).toBeGreaterThan(120);
  });
  it('faz sombra do lado de lá do sol, e a distância guardada nunca pula uma nuvem', () => {
    const c = criarCeu(); juntar(c, 0, 400, 0, 150); iluminar(c, SOL); const L = 300;
    expect(solEm(c, SOL[0] * L, 400 + SOL[1] * L, SOL[2] * L)).toBeGreaterThan(0.97); expect(solEm(c, -SOL[0] * L, 400 - SOL[1] * L, -SOL[2] * L)).toBeLessThan(0.5);
    const cheias = []; for (let q = 0; q < c.dens.length; q += 1) if (c.dens[q] > 0.004) cheias.push([q % NX, Math.floor(q / NX) % NY, Math.floor(q / NX / NY)]);
    for (let n = 0; n < 200; n += 1) { const q = (n * 7919 * 131) % c.dens.length, p = [q % NX, Math.floor(q / NX) % NY, Math.floor(q / NX / NY)], d = c.dados[q * 4 + 2] / 4, real = Math.min(...cheias.map(e => Math.abs(e[1] - p[1]) + [0, 2].reduce((s, k) => { const a = Math.abs(e[k] - p[k]); return s + Math.min(a, (k ? NZ : NX) - a); }, 0))); expect(d).toBeLessThanOrEqual(real); }
    expect(BASE + NY * CELULA).toBeGreaterThan(800);
  });
});

describe('dragão esculpido', () => {
  const b = gunzipSync(readFileSync('Games/ceu-dos-dragoes/cena/dragao.bin')), t = b.readUInt32LE(0), cab = JSON.parse(b.subarray(4, 4 + t)), ler = (m, k, T) => { const e = cab.malhas[m][k]; return new T(b.buffer.slice(b.byteOffset + 4 + t + e.de, b.byteOffset + 4 + t + e.de + e.n * T.BYTES_PER_ELEMENT)); };
  it('todo ponto pertence a ossos que existem, com pesos completos, e todo triângulo a pontos que existem', () => {
    for (const nome of Object.keys(cab.malhas)) {
      const pes = ler(nome, 'pes', Uint8Array), oss = ler(nome, 'oss', Uint8Array), idx = ler(nome, 'idx', Uint32Array), n = cab.malhas[nome].pos.n / 4; let ruins = 0;
      for (let i = 0; i < n; i += 1) if (pes[i * 4] + pes[i * 4 + 1] + pes[i * 4 + 2] + pes[i * 4 + 3] !== 255 || Math.max(...oss.subarray(i * 4, i * 4 + 4)) >= cab.ossos.length) ruins += 1;
      expect(ruins, nome).toBe(0); expect(idx.every(v => v < n), nome).toBe(true);
    }
  });
});

describe('mexer no céu durante o jogo', () => {
  const pronto = () => { const c = criarCeu(); juntar(c, 0, 400, 0, 170); iluminar(c, SOL); return c; };
  it('a ronda chega à mesma luz que o cálculo inteiro', () => {
    const c = pronto(), r = criarRonda(c, SOL); abrir(c, 40, 420, 20, 90); r(NZ * 2, 0.001); const outro = criarCeu(); outro.dens.set(c.dens); iluminar(outro, SOL);
    let pior = 0; for (let q = 0; q < c.dens.length; q += 1) for (const e of [1, 3]) pior = Math.max(pior, Math.abs(c.dados[q * 4 + e] - outro.dados[q * 4 + e])); expect(pior).toBeLessThanOrEqual(2);
  });
  it('o furo fecha devagar, volta à forma de antes e nunca passa dela', () => {
    const c = pronto(), forma = c.dens.slice(), r = criarRonda(c, SOL); let t = 0; r(NZ, t); abrir(c, 0, 400, 0, 90); expect(densidadeEm(c, 0, 400, 0)).toBe(0);
    for (; t < FECHA * 0.2; t += 5) r(NZ, t); expect(densidadeEm(c, 0, 400, 0)).toBeLessThan(0.5); expect(c.dens.every((v, i) => v <= forma[i])).toBe(true);
    for (; t < FECHA * 3; t += 5) r(NZ, t); expect(c.dens.every((v, i) => Math.abs(v - forma[i]) < 1e-6)).toBe(true); expect(c.furada.some(Boolean)).toBe(false);
  });
});

describe('juntar nuvem e fazer chover', () => {
  it('a nuvem dela fica, e a tela nunca pula por cima dela', () => {
    const c = criarCeu(); juntar(c, -900, 400, -900, 120); iluminar(c, SOL); const antes = c.dens.slice(); for (let i = 0; i < 12; i += 1) crescer(c, 300 + i * 9, 400 + i * 4, LADO / 2 - 20 + i * 6, 48, 0.6); expect(densidadeEm(c, 350, 420, LADO / 2 + 10)).toBeGreaterThan(0.4); expect(c.dens.every((v, i) => v >= antes[i] && v <= 1)).toBe(true);
    const r = criarRonda(c, SOL); for (let t = 0; t < 400; t += 5) r(NZ, t); expect(densidadeEm(c, 350, 420, LADO / 2 + 10)).toBeGreaterThan(0.4);
    const cheias = []; for (let q = 0; q < c.dens.length; q += 1) if (c.dens[q] > 0.004 && antes[q] === 0) cheias.push([q % NX, Math.floor(q / NX) % NY, Math.floor(q / NX / NY)]); expect(cheias.length).toBeGreaterThan(50);
    for (let n = 0; n < 4000; n += 1) { const q = (n * 7919 * 131) % c.dens.length, p = [q % NX, Math.floor(q / NX) % NY, Math.floor(q / NX / NY)], volta = (a, m) => Math.min(Math.abs(a), m - Math.abs(a)), real = Math.min(...cheias.map(e => Math.hypot(volta(e[0] - p[0], NX), e[1] - p[1], volta(e[2] - p[2], NZ)))) * CELULA, pula = (c.dados[q * 4 + 2] / 4 - 1.6) * 10.4; if (real < 250) expect(Math.min(pula, 150)).toBeLessThanOrEqual(real + CELULA); }
  });
  it('furar a nuvem dela também fecha, voltando à forma que ela deu', () => { const c = criarCeu(); iluminar(c, SOL); crescer(c, 0, 400, 0, 90); const forma = c.dens.slice(), r = criarRonda(c, SOL); r(NZ, 0); abrir(c, 0, 400, 0, 60); expect(densidadeEm(c, 0, 400, 0)).toBe(0); for (let t = 0; t < FECHA * 3; t += 5) r(NZ, t); expect(c.dens.every((v, i) => Math.abs(v - forma[i]) < 1e-6)).toBe(true); });
  it('só chove quando ela junta no mesmo lugar; a ilha seca fica verde e a chuva acaba', () => {
    const seca = { x: 200, z: -680, raio: 200 }, c = criarChuva([seca]), q = (Math.floor((seca.z + LADO / 2) / LADO * LADO_VIDA) * LADO_VIDA + Math.floor((seca.x + LADO / 2) / LADO * LADO_VIDA)) * 4; expect(c.vida[q]).toBe(0);
    for (let i = 0; i < 40; i += 1) expect(c.somar(-1400 + i * 70, 500, 0.1, () => 300)).toBe(false); expect(c.chuvas.every(o => o.f === 0)).toBe(true);
    let choveu = false; for (let t = 0; t < PRECISA + 0.2; t += 0.1) choveu = c.somar(seca.x, seca.z, 0.1, () => 300) || choveu; expect(choveu).toBe(true);
    for (let t = 0; t < 20; t += 0.1) c.andar(0.1); expect(c.em(seca.x, seca.z)).toBeGreaterThan(0.9); expect(c.em(seca.x + 600, seca.z)).toBe(0); for (let t = 0; t < DURA; t += 0.1) c.andar(0.1); expect(c.em(seca.x, seca.z)).toBe(0); expect(c.vida[q]).toBeGreaterThan(240); expect(c.vida[q + 1]).toBeGreaterThan(200);
  });
});

describe('voo', () => {
  const livre = { virar: 0, subir: 0, acelerar: 0, pirueta: false };
  it('nunca entra na pedra, no mar nem passa do teto, mesmo com comandos ao acaso, e o mundo não acaba', () => {
    let menor = 1e9, maior = 0; const v = criarVoo(0, 300, 0, 0);
    for (let n = 0; n < 12; n += 1) for (let i = 0; i < 60 * 25; i += 1) { const f = n * 97 + Math.floor(i / 90); voar(v, { virar: dado(f, 1) * 2 - 1, subir: dado(f, 2) * 2 - 1.5, acelerar: dado(f, 3) * 2 - 0.6, pirueta: dado(f, 4) < 0.1 }, 1 / 60, altura); menor = Math.min(menor, v.y - Math.max(0, altura(v.x, v.z))); maior = Math.max(maior, v.y); }
    expect(menor).toBeGreaterThanOrEqual(4.99); expect(maior).toBeLessThan(TETO + 25); expect(Number.isFinite(v.x + v.z)).toBe(true);
  });
  it('indo direto para uma ilha, sobe a tempo em vez de ser empurrado pela pedra', () => {
    let empurrao = 0; for (let n = 0; n < 40; n += 1) { const v = criarVoo(dado(n, 1) * LADO, 20, dado(n, 2) * LADO, dado(n, 3) * 6.28); v.y = Math.max(20, altura(v.x, v.z) + 25); for (let i = 0; i < 60 * 30; i += 1) { const y = v.y + Math.sin(v.subida) * v.vel / 60; voar(v, { ...livre, subir: -0.3, acelerar: n % 2 }, 1 / 60, altura); if (i > 240) empurrao = Math.max(empurrao, v.y - y); } } expect(empurrao).toBeLessThan(1.6);
  });
  it('vira, sobe, corre e completa a pirueta', () => {
    const a = criarVoo(0, 400, 0, 0); for (let i = 0; i < 120; i += 1) voar(a, { ...livre, virar: 1, subir: 1 }, 1 / 60, () => -40); expect(a.x).toBeGreaterThan(20); expect(a.y).toBeGreaterThan(425);
    const b = criarVoo(0, 400, 0, 0); for (let i = 0; i < 240; i += 1) voar(b, { ...livre, acelerar: 1, pirueta: i === 0 }, 1 / 60, () => -40); expect(b.vel).toBeGreaterThan(65); expect(b.giro).toBe(0); expect(b.rola).toBe(0);
  });
it('a terra é contínua, sem degrau seco, também onde o mundo emenda', () => { for (let i = 0; i < 20000; i += 1) { const x = dado(i, 1) * LADO * 2 - LADO, z = dado(i, 2) * LADO * 2 - LADO, h = altura(x, z), g = altura(x + 0.05, z + 0.03); if (Math.max(h, g) > 0) expect(Math.abs(h - g)).toBeLessThan(2); } });
  it('as ilhas se repetem junto com as nuvens', () => { for (let i = 0; i < 300; i += 1) { const x = (dado(i, 1) - 0.5) * LADO, z = (dado(i, 2) - 0.5) * LADO; expect(altura(x + LADO, z - 2 * LADO)).toBeCloseTo(altura(x, z), 3); } });
});

const sorteado = (s = 1) => { let i = 0; return () => { i += 1; return dado(i, s, 99); }; };
describe('água na lente', () => {
  it('gota pequena gruda parada; juntas, engordam, soltam e o vento leva para fora', () => {
    const g = criarGotas(sorteado()); g.por(1.4, 0.7, 0.009); for (let i = 0; i < 120; i += 1) g.andar(1 / 60, 0.2); expect(g.vivas).toHaveLength(1); expect(g.vivas[0].x).toBe(1.4);
    const h = criarGotas(sorteado()); for (let i = 0; i < 8; i += 1) h.por(1.4 + i * 0.004, 0.7, 0.013); const agua = h.vivas.reduce((a, o) => a + o.r ** 3, 0); h.andar(1e-4, 0); h.andar(1e-4, 0); h.andar(1e-4, 0); expect(h.vivas.length).toBeLessThan(3); expect(h.vivas.reduce((a, o) => a + o.r ** 3, 0)).toBeCloseTo(agua, 7); expect(h.vivas[0].r).toBeLessThanOrEqual(MAIOR);
    const x = h.vivas[0].x, y = h.vivas[0].y; for (let i = 0; i < 20; i += 1) h.andar(1 / 60, 1); expect(h.vivas[0].x).toBeGreaterThan(x); expect(h.vivas[0].y).toBeGreaterThan(y); expect(h.limpa.length).toBeGreaterThan(0);
  });
  it('na chuva forte não passa do limite, e depois ela seca de todo', () => {
    const g = criarGotas(sorteado(2)); for (let i = 0; i < 60 * 40; i += 1) { g.molhar(1 / 60, 1, 1.5); g.andar(1 / 60, 0.3); g.miudas.length = 0; expect(g.vivas.length).toBeLessThanOrEqual(MAX); expect(g.limpa.length).toBeLessThanOrEqual(6000); }
    for (let i = 0; i < 60 * 90; i += 1) { g.andar(1 / 60, 0.9); g.miudas.length = 0; } expect(g.vivas).toHaveLength(0); expect(g.molhada).toBe(0);
  });
});
describe('relâmpago', () => {
  it('só cai na nuvem que chove, e nunca pisca sem descanso', () => {
    const chuva = criarChuva([]), r = criarRaio(chuva, sorteado(3)); for (let i = 0; i < 60 * 30; i += 1) r.andar(1 / 60); expect(r.conta).toBe(0); expect(r.chamar(0, 400, 0)).toBe(false);
    Object.assign(chuva.chuvas[0], { x: 0, y: 300, z: 0, idade: 6 }); chuva.andar(0.01); expect(r.chamar(0, 400, 0)).toBe(true); expect(r.chamar(0, 400, 0)).toBe(false); let ultimo = 0, t = 0; const vezes = []; for (let i = 0; i < 60 * 30; i += 1) { t += 1 / 60; chuva.andar(1 / 60); r.andar(1 / 60); r.chamar(10, 400, 10); if (r.conta !== ultimo) { ultimo = r.conta; vezes.push(t); } }
    expect(vezes.length).toBeGreaterThan(5); expect(Math.min(...vezes.slice(2).map((v, i) => v - vezes[i + 1]))).toBeGreaterThanOrEqual(DESCANSO - 0.02);
  });
});
describe('surpresas, amigos e o céu guardado', () => {
  const c = criarCeu(); montarCanion(c); c.base = Uint8Array.from(c.dens, d => Math.round(d * 255)); const ninhos = acharNinhos(c, altura), novos = () => ninhos.map(n => ({ ...n, choca: 0, aberto: false }));
  it('há três ninhos, sempre nos mesmos lugares, bem dentro da nuvem e longe da pedra', () => { expect(ninhos).toHaveLength(3); expect(acharNinhos(c, altura)).toEqual(ninhos); for (const n of ninhos) { expect(n.cheio).toBeGreaterThan(0.7); expect(altura(n.x, n.z)).toBeLessThan(n.y - 60); } });
  it('chegando perto o ovo abre uma vez só, também na outra ponta do mundo', () => { const l = novos(), s = criarSurpresas(l, altura, sorteado(4)), v = { ...criarVoo(l[1].x + LADO, l[1].y + 20, l[1].z - LADO, 0) }; let n = 0; for (let i = 0; i < 300; i += 1) n += s.andar(1 / 60, v).filter(f => f.tipo === 'chocou').length; expect(n).toBe(1); expect(l.map(o => o.aberto)).toEqual([false, true, false]); });
  it('voando baixo no mar a baleia salta em água aberta; no alto, não', () => {
    const fundo = () => -40, s = criarSurpresas(novos(), fundo, sorteado(5)), v = criarVoo(0, 14, 0, 0.4); const fatos = []; for (let i = 0; i < 60 * 20; i += 1) { v.z += 34 / 60; fatos.push(...s.andar(1 / 60, v)); } expect(fatos.filter(f => f.tipo !== 'sopro').map(f => f.tipo)).toEqual(['sobe', 'cai']);
    const a = criarSurpresas(novos(), fundo, sorteado(6)); v.y = 300; for (let i = 0; i < 60 * 40; i += 1) a.andar(1 / 60, v); expect(a.baleia.saltos).toBe(0); const t = criarSurpresas(novos(), () => 20, sorteado(7)); v.y = 14; for (let i = 0; i < 60 * 40; i += 1) t.andar(1 / 60, v); expect(t.baleia.saltos).toBe(0);
  });
  it('quem se junta acompanha até na corrida e na curva, sem entrar na pedra', () => {
    const am = criarAmigos(altura), v = criarVoo(...caminho(0.2), 0); am.lembrar(TURMA.map(a => a.cor), v); expect(am.lista.every(a => a.estado === 'junto')).toBe(true);
    for (let i = 0; i < 60 * 60; i += 1) { const f = Math.floor(i / 90); voar(v, { virar: dado(f, 1) * 2 - 1, subir: dado(f, 2) * 2 - 1.2, acelerar: dado(f, 3) * 2 - 0.6, pirueta: i === 600 }, 1 / 60, altura); am.andar(1 / 60, v); if (i > 400) for (const a of am.lista) { expect(Math.hypot(a.x - v.x, a.z - v.z)).toBeLessThan(75); expect(a.y).toBeGreaterThan(Math.max(0, altura(a.x, a.z)) + 4); expect(Number.isFinite(a.rumo + a.subida)).toBe(true); } }
  });
  it('dragão solto se junta quando ela voa perto; filhote só depois do ovo', () => {
    const am = criarAmigos(altura), v = criarVoo(0, 400, 0, 0); am.andar(1 / 60, v); const solto = am.lista.find(a => a.cor === 'rubi'); let quem = []; for (let i = 0; i < 90; i += 1) { Object.assign(v, { x: solto.x + 30, y: solto.y, z: solto.z }); quem.push(...am.andar(1 / 60, v)); } expect(quem.map(a => a.cor)).toEqual(['rubi']); expect(am.lista.filter(a => a.estado === 'ovo')).toHaveLength(3);
    expect(am.nascer(0, v.x, v.y, v.z + 60, v).cor).toBe('coral'); expect(am.nascer(0, 0, 0, 0, v)).toBe(null);
  });
  it('guarda e volta igual; guardado estragado não vale', () => {
    const d = criarCeu(); d.dens.set(c.dens); d.base = c.base; iluminar(d, SOL); crescer(d, 100, 500, 100, 80, 1); const ch = criarChuva([{ x: 0, z: 0, raio: 200 }]); ch.vida[8] = 77; const am = criarAmigos(altura), v = criarVoo(0, 400, 0, 0); am.lembrar(['lua', 'rubi'], v); const l = novos(); l[1].aberto = true; const g = structuredClone(empacotar(d, ch, am, l));
    const e = criarCeu(), ce = criarChuva([]), l2 = novos(); expect(vale(g, e, ce)).toBe(true); porNoCeu(g, e, ce, l2); let pior = 0; for (let i = 0; i < e.dens.length; i += 1) pior = Math.max(pior, Math.abs(e.dens[i] - d.forma[i])); expect(pior).toBeLessThan(0.012); expect(ce.vida[8]).toBe(77); expect(l2.map(n => n.aberto)).toEqual([false, true, false]); expect(g.amigos).toEqual(['lua', 'rubi']);
    for (const ruim of [null, undefined, {}, { ...g, versao: 0 }, { ...g, forma: g.forma.slice(1) }, { ...g, vida: 'x' }, { ...g, amigos: 3 }]) expect(vale(ruim, e, ce)).toBe(false);
  });
  it('depois da chuva a nuvem dela se desmancha e o céu de antes não perde nada', () => {
    const d = criarCeu(); d.dens.set(c.dens); d.base = c.base; iluminar(d, SOL); const antes = d.forma.reduce((a, b) => a + b, 0); for (let i = 0; i < 30; i += 1) crescer(d, 100 + i * 5, 500, 100, 70, 0.8); const cheia = d.forma.reduce((a, b) => a + b, 0); expect(cheia).toBeGreaterThan(antes + 100); for (let i = 0; i < 60; i += 1) desmanchar(d, 170, 500, 100, 205, 0.035);
    expect(d.forma.reduce((a, b) => a + b, 0) - antes).toBeLessThan((cheia - antes) * 0.35); let perdeu = 0; for (let i = 0; i < d.forma.length; i += 1) if (d.forma[i] < c.base[i] / 255 - 0.005) perdeu += 1; expect(perdeu).toBe(0);
  });
});
