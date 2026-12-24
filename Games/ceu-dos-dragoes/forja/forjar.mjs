// forjar.mjs — gera cena/dragao.bin. Uso: node forjar.mjs [célula do corpo em m]
// AMIGO=1 node forjar.mjs 0.085 gera cena/amigo.bin: o mesmo dragão, leve, sem sela nem cavaleira.
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as A from './anatomia.mjs';
import { V, cone, curva, dado, desvirar, lim, malhar, mix, passo, sombraDeDobra, tubo } from './esculpir.mjs';

const CEL = Number((isMainThread ? process.argv[2] : workerData.cel) ?? 0.034), t0 = performance.now();
const conta = m => console.log(m, ((performance.now() - t0) / 1000).toFixed(1), 's');
const I = A.indice, malhas = {};

// ---------------------------------------------------------------- pesos dos ossos
/** `lista` = [[osso, peso]…] → 4 ossos e 4 pesos que somam 255 */
function fechar(lista) {
  const m = new Map(); for (const [o, p] of lista) if (p > 0.002) m.set(o, (m.get(o) ?? 0) + p);
  const v = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), s = v.reduce((a, b) => a + b[1], 0) || 1; while (v.length < 4) v.push([0, 0]);
  const w = v.map(e => Math.round(e[1] / s * 255)); w[0] += 255 - w.reduce((a, b) => a + b);
  return [v.map(e => e[0]), w];
}
/** Numa fila de ossos com juntas em `cortes`, reparte o peso suavemente em volta de cada junta. */
function fila(valor, cortes, ossos, folga) {
  const w = []; let resto = 1;
  for (let i = ossos.length - 1; i > 0; i -= 1) { const f = passo(-folga, folga, valor - cortes[i - 1]); w.push([ossos[i], resto * f]); resto *= 1 - f; }
  w.push([ossos[0], resto]); return w;
}
const CAUDA = A.Z_CAUDA.map((_, i) => I(`cauda${i}`)), PESCOCO = A.Z_PESCOCO.map((_, i) => I(`pescoco${i}`));
function pesosDaEspinha(z) {
  if (z < 0.15) return fila(-z, [0.15, ...A.Z_CAUDA.map(c => -c)], [I('peito'), I('quadril'), ...CAUDA], 0.5);
  return fila(z, [...A.Z_PESCOCO, A.CABECA[2] - 0.1], [I('peito'), ...PESCOCO, I('cabeca')], 0.26);
}
const aoLongo = (p, a, b) => { const d = V.menos(b, a); return V.ponto(V.menos(p, a), d) / V.ponto(d, d) * V.tam(d); };
function pesosDoMembro(p, juntas, ossos, folga) {
  // em que pedaço do membro está: distância a cada segmento
  const w = []; let total = 0;
  for (let i = 0; i < juntas.length - 1; i += 1) { const d = Math.max(0, cone(...p, juntas[i], juntas[i + 1], 0, 0)), v = 1 / (d ** 4 + folga ** 4 * 0.05); w.push([ossos[i], v]); total += v; }
  return w.map(([o, v]) => [o, v / total]);
}
const mistura = (a, b, t) => [...a.map(([o, p]) => [o, p * (1 - t)]), ...b.map(([o, p]) => [o, p * t])];

const MEMBROS = {
  perna: { juntas: [A.PERNA.quadril, A.PERNA.joelho, A.PERNA.tornozelo, A.PERNA.pe, [0.86, -2.4, -2.55]], ossos: ['coxa', 'joelho', 'tornozelo', 'pe'], raio: [0.34, 0.19, 0.12, 0.1, 0.08], voltas: 22 },
  braco: { juntas: [A.BRACO.ombro, A.BRACO.cotovelo, A.BRACO.pulso, [0.74, -1.3, 2.02]], ossos: ['braco', 'antebraco', 'mao'], raio: [0.2, 0.12, 0.075, 0.06], voltas: 16 },
  asa: { juntas: [A.ASA.ombro, A.ASA.cotovelo, A.ASA.pulso], ossos: ['ombro', 'cotovelo'], raio: [0.27, 0.14, 0.1], voltas: 20 },
};
/** Desenho das escamas num membro: (volta, comprimento) medidos em escamas. */
function desenhoDoMembro(p, m) {
  let melhor = 1e9, r = null, v0 = 0;
  for (let i = 0; i < m.juntas.length - 1; i += 1) {
    const a = m.juntas[i], b = m.juntas[i + 1], T = V.uni(V.menos(b, a)), L = V.tam(V.menos(b, a)), t = lim(aoLongo(p, a, b) / L), c = V.soma(a, T, t * L), d = V.tam(V.menos(p, c)), k = m.voltas / (2 * Math.PI * (m.raio[i] + m.raio[i + 1]) / 2);
    if (d < melhor) { melhor = d; const lado = V.uni(V.cruz(T, [0.2, 0.3, 1])), alto = V.cruz(lado, T), q = V.menos(p, c); r = [Math.atan2(V.ponto(q, lado), V.ponto(q, alto)) / (2 * Math.PI) * m.voltas, -(v0 + t * L * k)]; }
    v0 += L * k;
  }
  return r;
}

// ---------------------------------------------------------------- pele
function pele(nome, min, max, cel, alcance, filtro) {
  const m = malhar(A.corpo, min, max, cel), n = m.pos.length / 3; conta(`${nome}: ${n} vértices`);
  const uv = new Float32Array(n * 2), info = new Uint8Array(n * 4), tom = new Uint8Array(n * 4), oss = new Uint8Array(n * 4), pes = new Uint8Array(n * 4), zona = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) {
    const p = Array.from(m.pos.subarray(i * 3, i * 3 + 3)), nn = Array.from(m.nor.subarray(i * 3, i * 3 + 3)), q = A.partes(...p), lado = p[0] >= 0 ? 'E' : 'D', ap = [Math.abs(p[0]), p[1], p[2]];
    const nomes = ['tronco', 'cabeca', 'perna', 'braco', 'asa'], d = nomes.map(k => q[k]), menor = Math.min(...d), z = d.indexOf(menor);
    const tau = 0.075, w = d.map(v => Math.exp(-(v - menor) / tau)), soma = w.reduce((a, b) => a + b);
    let pesos = [];
    nomes.forEach((k, j) => {
      const f = w[j] / soma; if (f < 0.01) return;
      if (k === 'tronco') pesos.push(...pesosDaEspinha(q.e.z).map(([o, v]) => [o, v * f]));
      else if (k === 'cabeca') { const c = A.naCabeca(...p), queixo = passo(-0.09, -0.13, c[1]) * passo(0.2, 0.36, c[2]); pesos.push([I('cabeca'), f * (1 - queixo)], [I('queixo'), f * queixo]); }
      else pesos.push(...pesosDoMembro(ap, MEMBROS[k].juntas, MEMBROS[k].ossos.map(o => I(o + lado)), k === 'asa' ? 0.34 : 0.22).map(([o, v]) => [o, v * f]));
    });
    const [o4, p4] = fechar(pesos); oss.set(o4, i * 4); pes.set(p4, i * 4);
    let u = 0, v = 0, barriga = 0;
    const ang = Math.atan2(p[0], Math.cos(q.e.ang) * Math.abs(q.e.r)); // com o lado certo
    const angReal = p[0] >= 0 ? q.e.ang : -q.e.ang;
    if (z === 0) { u = angReal / (2 * Math.PI) * A.ESCAMAS_EM_VOLTA; v = q.e.v; barriga = passo(2.0, 2.35, Math.abs(q.e.ang)); }
    else if (z === 1) { const c = A.naCabeca(...p); u = Math.atan2(c[0], c[1] + 0.05) / (2 * Math.PI) * 44; v = c[2] * 24; barriga = passo(-0.12, -0.2, c[1]) * passo(1.25, 0.9, c[2]) * passo(0.2, 0.1, Math.abs(c[0])); }
    else { const r = desenhoDoMembro(ap, MEMBROS[nomes[z]]); u = p[0] >= 0 ? r[0] : -r[0]; v = r[1]; }
    uv.set([u, v], i * 2); zona[i] = z;
    const nariz = z === 1 ? passo(1.18, 1.34, A.naCabeca(...p)[2]) : 0, claro = (1 - (soma - 1) * 0.55) * (1 - nariz * 0.8); // perto da emenda entre duas partes a escama some e fica pele lisa
    const lap = A.corpo(p[0] + nn[0] * 0.05, p[1] + nn[1] * 0.05, p[2] + nn[2] * 0.05);
    let viz = 0; const t1 = V.uni(V.cruz(nn, Math.abs(nn[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), t2 = V.cruz(nn, t1), h = 0.045;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) viz += A.corpo(...V.soma(V.soma(p, t1, a * h), t2, b * h));
    info.set([sombraDeDobra(A.corpo, p, nn, alcance) * 255, lim(claro) * 255, barriga * 255, lim(0.5 + viz / 4 / h * 2.2) * 255], i * 4);
    const doTronco = Math.abs(q.e.ang) / Math.PI, ventre = z === 0 ? doTronco : z === 1 ? passo(0.12, -0.2, A.naCabeca(...p)[1]) * (1 - 0.5 * nariz) : mix(doTronco, passo(0.4, -0.9, nn[1]) * 0.55, passo(0.02, 0.42, q.tronco));
    tom.set([lim(ventre) * 255, z === 1 ? 255 : passo(3.5, 4.3, p[2]) * 255, z >= 2 ? 255 : 0, lim(lap / 0.05) * 128], i * 4);
  }
  // costura do desenho: triângulo que dá a volta ganha cópias dos vértices
  const novo = { pos: [...m.pos], nor: [...m.nor], uv: [...uv], info: [...info], tom: [...tom], oss: [...oss], pes: [...pes] }, copia = new Map(), idx = [];
  const VOLTA = [A.ESCAMAS_EM_VOLTA, 44, 22, 16, 20];
  for (let i = 0; i < m.idx.length; i += 3) {
    const t = [m.idx[i], m.idx[i + 1], m.idx[i + 2]]; if (filtro && !filtro(t.map(k => m.pos[k * 3 + 2]))) continue;
    const us = t.map(k => uv[k * 2]), W = VOLTA[zona[t[0]]], muda = zona[t[0]] !== zona[t[1]] || zona[t[0]] !== zona[t[2]];
    if (!muda && Math.max(...us) - Math.min(...us) > W / 2) t.forEach((k, j) => { if (us[j] < 0) { const c = `${k}+`; if (!copia.has(c)) { copia.set(c, novo.pos.length / 3); for (const [a, s] of [['pos', 3], ['nor', 3], ['info', 4], ['tom', 4], ['oss', 4], ['pes', 4]]) for (let e = 0; e < s; e += 1) novo[a].push(novo[a][k * s + e]); novo.uv.push(uv[k * 2] + W, uv[k * 2 + 1]); } t[j] = copia.get(c); } });
    else if (muda) { const base = t[0], c0 = [uv[base * 2], uv[base * 2 + 1]]; t.forEach((k, j) => { if (zona[k] === zona[base]) return; const c = `${k}/${base}`; if (!copia.has(c)) { copia.set(c, novo.pos.length / 3); for (const [a, s] of [['pos', 3], ['nor', 3], ['info', 4], ['tom', 4], ['oss', 4], ['pes', 4]]) for (let e = 0; e < s; e += 1) novo[a].push(novo[a][k * s + e]); novo.uv.push(...c0); } t[j] = copia.get(c); }); }
    idx.push(...t);
  }
  novo.idx = idx; return novo;
}
function somar(...ms) {
  const r = {}; let base = 0;
  for (const m of ms) { for (const k of Object.keys(m)) { r[k] ??= []; if (k === 'idx') for (const v of m.idx) r.idx.push(v + base); else for (const v of m[k]) r[k].push(v); } base += m.pos.length / 3; }
  return r;
}
const CORTE = 3.85, SOLTO = Boolean(process.env.AMIGO);
// as três malhas pesadas são esculpidas ao mesmo tempo, cada uma num processo
const campoDela = (x, y, z) => A.cavaleira(x, y, z).d;
const PESADAS = {
  ...Object.fromEntries([[-11.3, -1.3], [-1.3, 0.75], [0.75, CORTE]].map(([a, b], i) => [`corpo${i}`, () => pele(`corpo ${i}`, [-4.7, -2.7, a - CEL * 2], [4.7, 1.8, b + CEL * 3], CEL, 1.0, zs => Math.min(...zs) < b && Math.max(...zs) > a)])),
  cabeca: () => pele('cabeça', [-0.85, 0.55, CORTE - 0.08], [0.85, 2.35, 6.7], CEL * 0.42, 0.5, zs => Math.max(...zs) > CORTE - 0.04),
  cavaleira: () => { const m = malhar(campoDela, [-1.15, -1.1, 0.1], [1.15, 2.1, 3.05], CEL * 0.42), tudo = (x, y, z) => Math.min(campoDela(x, y, z), A.corpo(x, y, z)), n = m.pos.length / 3, ao = new Float32Array(n), peca = []; for (let i = 0; i < n; i += 1) { const p = Array.from(m.pos.subarray(i * 3, i * 3 + 3)); ao[i] = sombraDeDobra(tudo, p, Array.from(m.nor.subarray(i * 3, i * 3 + 3)), 0.3); peca.push(A.cavaleira(...p).peca); } conta(`cavaleira e sela: ${n} vértices`); return { ...m, sombra: ao, peca }; },
};
if (!isMainThread) { parentPort.postMessage(PESADAS[workerData.qual]()); process.exit(0); }
const [mCorpo0, mCorpo1, mCorpo2, mCabeca, mDela] = await Promise.all(Object.keys(PESADAS).filter(q => !SOLTO || q !== 'cavaleira').map(qual => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { qual, cel: CEL } }); w.on('message', ok); w.on('error', no); })));
malhas.pele = somar(mCorpo0, mCorpo1, mCorpo2, mCabeca);

// ---------------------------------------------------------------- coisas duras: chifres, espinhos, garras, dedos da asa, sela e cavaleira
const duro = { pos: [], nor: [], uv: [], cor: [], ao: [], oss: [], pes: [], idx: [] };
function guardar(m, cor, pesos, ao = () => 1) {
  desvirar(m); const base = duro.pos.length / 3, n = m.pos.length / 3;
  for (let i = 0; i < n; i += 1) { const p = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], t = m.t?.[i] ?? 0, c = cor(t, p, i), [o, w] = fechar(pesos(t, p, i)); duro.cor.push(...c.map(v => Math.round(lim(v) * 255))); duro.ao.push(Math.round(ao(t, p, i) * 255), 0, 0, 0); duro.oss.push(...o); duro.pes.push(...w); duro.uv.push(m.uv?.[i * 2] ?? 0, m.uv?.[i * 2 + 1] ?? 0); }
  for (const v of m.pos) duro.pos.push(v); for (const v of m.nor) duro.nor.push(v); for (const v of m.idx) duro.idx.push(v + base);
}
const osso = (nome, l = '') => { const k = I(nome + l); if (k < 0) throw new Error(nome + l); return () => [[k, 1]]; };
const OSSO_ESC = [0.05, 0.042, 0.045], OSSO_CLARO = [0.5, 0.36, 0.22], AZUL = [0.03, 0.045, 0.085], COBRE = [0.42, 0.16, 0.06];
const corDoChifre = (t) => [...V.mix(OSSO_ESC, OSSO_CLARO, passo(0.25, 1, t)), mix(0.62, 0.4, t)];
const corDoEspinho = t => [...V.mix(AZUL, COBRE, passo(0.15, 0.95, t)), 0.55];
for (const [L, k] of [['E', 1], ['D', -1]]) {
  const cab = p => { const q = A.daCabeca(p); return [q[0] * k, q[1], q[2]]; }, esp = p => [p[0] * k, p[1], p[2]];
  const chifre = (pts, r, aneis, cor = corDoChifre) => guardar(tubo(curva(pts.map(cab), 26), t => { const g = r * (1 - t ** 1.5) * (1 + 0.075 * Math.sin(t * aneis * 6.283) * (1 - t)) + 0.004; return [g, g * 0.92]; }, { lados: 12, perfil: a => 1 + 0.05 * Math.cos(a * 5) }), cor, osso('cabeca'), t => mix(0.45, 1, passo(0, 0.25, t)));
  chifre([[0.17, 0.17, 0.2], [0.26, 0.4, -0.08], [0.36, 0.56, -0.5], [0.42, 0.6, -0.95], [0.4, 0.72, -1.35]], 0.09, 13);
  chifre([[0.25, 0.08, 0.1], [0.4, 0.13, -0.08], [0.52, 0.09, -0.32], [0.58, 0.1, -0.56]], 0.058, 9);
  // leque de espinhos atrás da mandíbula
  [[0.0, 0.62], [-0.08, 0.6], [-0.16, 0.52], [-0.23, 0.42], [-0.29, 0.3]].forEach(([y, c], i) => chifre([[0.25 - i * 0.03, y, 0.05 + i * 0.05], [0.33 - i * 0.03 + c * 0.3, y - 0.02 - i * 0.015, 0.0 - c * 0.42 + i * 0.05], [0.33 - i * 0.03 + c * 0.38, y - 0.01 - i * 0.03, 0.0 - c + i * 0.05]], 0.048, 0, corDoEspinho));
  [[0.2, 0.29, 0.52, 0.17], [0.22, 0.285, 0.63, 0.12], [0.19, 0.24, 0.74, 0.08]].forEach(([x, y, z, c]) => chifre([[x, y, z], [x + c * 0.25, y + c * 0.45, z - c * 0.6], [x + c * 0.3, y + c * 0.6, z - c * 1.3]], 0.028, 0, corDoEspinho));
  if (k === 1) [[1.2, 0.05], [1.06, 0.07], [0.91, 0.09], [0.75, 0.12], [0.57, 0.15], [0.37, 0.19], [0.14, 0.22]].forEach(([z, h]) => { const y0 = z > 0.6 ? 0.225 - (z - 0.6) * 0.13 : 0.24 + 0.05 * passo(0.6, 0.2, z); chifre([[0, y0 - 0.03, z], [0, y0 + h * 0.55, z - h * 0.5], [0, y0 + h * 0.8, z - h * 1.35]], h * 0.36, 0, corDoEspinho); });
  chifre([[0.06, -0.19, 1.2], [0.07, -0.27, 1.14], [0.07, -0.32, 1.02]], 0.024, 0, corDoEspinho);
  // garras
  const garra = (a, b, r, c, baixo, os) => { const T = V.uni(V.menos(b, a)), p1 = V.soma(b, T, c * 0.5), p2 = V.soma(V.soma(b, T, c * 0.8), baixo, c * 0.55); guardar(tubo(curva([V.soma(b, T, -r * 0.7), p1, p2].map(esp), 10), t => { const g = r * (1 - t ** 1.6) + 0.002; return [g * 0.8, g * 1.1]; }, { lados: 8 }), t => [...V.mix([0.07, 0.055, 0.045], [0.46, 0.36, 0.25], passo(0.1, 0.9, t)), 0.3], os, t => mix(0.5, 1, t)); };
  for (const [, m, e] of A.DEDOS_PE) garra(m, e, 0.075, 0.36, [0, -0.6, -0.8], osso('pe', L));
  for (const [, m, e] of A.DEDOS_MAO) garra(m, e, 0.055, 0.23, [0, -0.7, -0.7], osso('mao', L));
  guardar(tubo(curva([[4.36, 1.42, 1.82], [4.52, 1.52, 2.15], [4.5, 1.42, 2.42]].map(esp), 12), t => { const g = 0.075 * (1 - t ** 1.7) + 0.002; return [g, g]; }, { lados: 9 }), t => [...V.mix(AZUL, [0.3, 0.23, 0.16], passo(0.2, 0.8, t)), 0.35], osso('pulso', L));
  // dedos da asa
  A.DEDOS_ASA.forEach((d, i) => guardar(tubo(curva(d.map(esp), 40), (t) => { const no = 1 + 0.35 * Math.exp(-(((t - 0.333) / 0.022) ** 2)) + 0.3 * Math.exp(-(((t - 0.667) / 0.02) ** 2)), g = (0.118 - 0.098 * t) * no * (t > 0.985 ? 0.4 : 1); return [g, g * 1.05]; }, { lados: 9 }), t => [...V.mix(AZUL, [0.12, 0.05, 0.03], passo(0.1, 0.8, t)), 0.6], t => fila(t, [0.333, 0.667], ['a', 'b', 'c'].map(s => I(`dedo${i}${s}${L}`)), 0.07), t => mix(0.7, 1, t)));
}
// crista: lâminas da nuca à cauda, menos onde ela senta
{
  let n = 0;
  for (let k = 0, s = 0.35; ; k += 1) {
    const e = A.espinha.find(v => v.s >= s); if (!e) break;
    const h = e.z > 2.6 ? mix(0.32, 0.24, passo(2.6, 4.2, e.z)) : e.z > -2.4 ? 0.3 : 0.05 + 0.32 * passo(-10.8, -4.5, e.z);
    if ((SOLTO || !(e.z > 0.95 && e.z < 2.78)) && e.z < 4.2) {
      const N = [0, e.tz, -e.ty], T = [0, e.ty, e.tz], b = V.soma([0, e.y, e.z], N, e.ru * 0.94), z = e.z;
      const pts = [b, V.soma(V.soma(b, N, h * 0.55), T, -h * 0.35), V.soma(V.soma(b, N, h * 0.95), T, -h * 1.05)];
      guardar(tubo(curva(pts, 10), (t) => { const g = h * 0.42 * (1 - t ** 1.25) + 0.002; return [g * 0.3, g]; }, { lados: 10, cima: N, perfil: a => 1 + 0.12 * Math.cos(a * 2) }), t => corDoEspinho(lim(t + dado(k) * 0.15)), () => pesosDaEspinha(z), t => mix(0.4, 1, passo(0, 0.4, t))); n += 1;
      if (z < -2.4) for (const lado of [1, -1]) { // fileiras menores dos lados
        const a = 0.62, c = V.soma(V.soma([lado * Math.sin(a) * e.rx, e.y, e.z], N, Math.cos(a) * e.ru * 0.97), T, -0.12), M = V.uni([lado * Math.sin(a), Math.cos(a) * e.tz, -Math.cos(a) * e.ty]), g = h * 0.78;
        guardar(tubo(curva([c, V.soma(V.soma(c, M, g * 0.5), T, -g * 0.5), V.soma(V.soma(c, M, g * 0.75), T, -g * 1.3)], 7), (t) => { const r = g * 0.3 * (1 - t ** 1.3) + 0.002; return [r * 0.45, r]; }, { lados: 7, cima: M }), corDoEspinho, () => pesosDaEspinha(z), t => mix(0.4, 1, passo(0, 0.4, t)));
      }
    }
    s += 0.16 + h * 0.62;
  }
  conta(`${n} lâminas na crista`);
}
// cavaleira e sela
if (!SOLTO) {
  const m = { pos: mDela.pos, nor: mDela.nor, idx: mDela.idx };
  guardar(m, (t, p, i) => { const cor = A.COR[mDela.peca[i]]; return [...cor, A.PECAS[mDela.peca[i]].rug]; },
    (t, p, i) => { const peca = mDela.peca[i], o = A.PECAS[peca].osso; if (!o) return pesosDaEspinha(A.naEspinha(...p).z); if (o === 'rosto') return [[I('rosto'), 1]]; const y = (p[1] - A.nela([0, 0, 0])[1]) / 1.14; return peca === 'colete' || peca === 'tunica' ? fila(y, [0.24], [I('cavaleira'), I('tronco')], 0.07) : [[I(o), 1]]; },
    (t, p, i) => mDela.sombra[i]);
  for (const k of [1, -1]) {
    const bola = (c, r, cor) => { const m = tubo(Array.from({ length: 9 }, (_, i) => A.nela([k * c[0], c[1], c[2] - r[2] * Math.cos(i / 8 * Math.PI)])), t => [Math.sin(Math.PI * t) * r[0] + 1e-4, Math.sin(Math.PI * t) * r[1] + 1e-4], { lados: 12 }); guardar(m, () => cor, osso('rosto')); };
    bola([0.038, 0.738, 0.443], [0.026, 0.031, 0.017], [0.8, 0.77, 0.73, 0.2]); bola([0.0385, 0.737, 0.4505], [0.0195, 0.0245, 0.0148], [0.13, 0.055, 0.02, 0.12]); bola([0.0385, 0.737, 0.4562], [0.0115, 0.015, 0.0112], [0.008, 0.006, 0.006, 0.1]); bola([0.0385 - 0.006 * k, 0.746, 0.4655], [0.0045, 0.005, 0.003], [1, 1, 1, 0.3]);
    guardar(tubo(curva([[k * 0.013, 0.757, 0.4585], [k * 0.038, 0.7705, 0.4545], [k * 0.064, 0.755, 0.437]].map(A.nela), 8), () => [0.0048, 0.0042], { lados: 6 }), () => [0.03, 0.015, 0.01, 0.6], osso('rosto')); // cílio
    guardar(tubo(curva([[k * 0.016, 0.786, 0.456], [k * 0.038, 0.795, 0.449], [k * 0.062, 0.784, 0.43]].map(A.nela), 8), () => [0.0065, 0.0045], { lados: 6 }), () => [0.1, 0.045, 0.02, 0.7], osso('rosto'));
    guardar(tubo(curva([[0, 0.672, 0.4665], [k * 0.018, 0.6755, 0.463], [k * 0.034, 0.688, 0.4515]].map(A.nela), 8), t => [0.006 * (1 - t * 0.6), 0.005 * (1 - t * 0.5)], { lados: 6 }), () => [0.5, 0.17, 0.13, 0.5], osso('rosto'));
  }
  // cabelo ao vento: mechas presas na nuca
  for (let i = 0; i < 170; i += 1) {
    const a = (dado(i) - 0.5) * 2.5, h = dado(i + 200), l = 0.4 + dado(Math.floor(i / 9) + 400) * 0.26 + dado(i + 440) * 0.12, ab = (dado(Math.floor(i / 9) + 600) - 0.5) * 0.26 + (dado(i + 640) - 0.5) * 0.07, r0 = [Math.sin(a) * 0.105, 0.7 + h * 0.15, 0.33 - Math.cos(a) * 0.1];
    const pts = [r0, [r0[0] * 1.15, r0[1] + 0.005, r0[2] - 0.08], [r0[0] * 0.9 + ab * 0.35, r0[1] - 0.02 + 0.05 * Math.sin(Math.floor(i / 9) * 2.1), r0[2] - 0.08 - l * 0.45], [r0[0] * 0.8 + ab, r0[1] - 0.06 + 0.07 * Math.sin(Math.floor(i / 9) * 1.7) + 0.02 * Math.sin(i), r0[2] - 0.08 - l]].map(A.nela), z = [0.16, -0.05].map(v => A.nela([0, 0, v])[2]), g = 0.75 + dado(i + 800) * 0.75;
    guardar(tubo(curva(pts, 14), t => { const m = (0.017 + 0.012 * dado(i + 70)) * Math.sin(Math.PI * (0.22 + 0.78 * t)) ** 0.7; return [m + 0.001, m * 0.55 + 0.001]; }, { lados: 7, perfil: a => 1 + 0.12 * Math.cos(a * 3) }), t => [...V.vezes(A.COR.cabelo, g * mix(1, 1.7, t)), 0.42], (t, p) => fila(-p[2], [-z[0] - 0.08, -z[0] + 0.06, -z[1]], [I('rosto'), I('cabelo0'), I('cabelo1'), I('cabelo2')], 0.06), t => mix(0.55, 1, t));
  }
  // mechas que nascem na testa e correm por cima da cabeça para trás
  for (let i = 0; i < 74; i += 1) {
    const a = (i / 73 - 0.5) * 3.5 + (dado(i + 900) - 0.5) * 0.05, s = 0.99 + dado(i + 930) * 0.07, p = [];
    for (let j = 0; j <= 8; j += 1) { const f = j / 8, tz = mix(0.92, -1.02, f), r = Math.sqrt(Math.max(0, 1 - (tz * 0.93) ** 2)), an = a * (0.62 + 0.12 * f); p.push(A.nela([Math.sin(an) * r * 0.106 * s, 0.752 + Math.cos(an) * r * 0.117 * s - (1 - r) * 0.015, 0.337 + tz * 0.118 * s])); }
    const g = 0.75 + dado(i + 960) * 0.7; guardar(tubo(curva(p, 14), t => { const m = 0.0125 * Math.sin(Math.PI * (0.12 + 0.8 * t)) ** 0.6; return [m, m * 0.6]; }, { lados: 6 }), t => [...V.vezes(A.COR.cabelo, g * (1 + 0.25 * t)), 0.42], osso('rosto'), () => 0.85);
  }
  // lenço
  for (let i = 0; i < 2; i += 1) { const k = i ? 1 : -1, pts = [[0.03 * k, 0.6, 0.2], [0.07 * k, 0.6, 0.02], [0.13 * k, 0.53, -0.25], [0.17 * k, 0.6, -0.5], [0.15 * k, 0.55, -0.8 - i * 0.12]].map(A.nela), z = A.nela([0, 0, 0.0])[2]; guardar(tubo(curva(pts, 14), t => [0.11 * (0.45 + 0.75 * t), 0.008], { lados: 10 }), t => [...V.vezes(A.COR.lenco, 1 - t * 0.2), 0.8], (t, p) => fila(-p[2], [-z - 0.12, -z + 0.05, -z + 0.2], [I('tronco'), I('cabelo0'), I('cabelo1'), I('cabelo2')], 0.07)); }
}
// barbatana da ponta da cauda: varetas
const LEQUE = [[-7.9, 0.75], [-8.6, 1.02], [-9.3, 1.0], [-10.0, 0.74], [-10.7, 0.42]].map(([z, c]) => { const e = A.espinha.reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a)); return { z, c, y: e.y, r: e.rx }; });
const vareta = (v, k) => curva([[k * v.r * 0.5, v.y, v.z], [k * (v.r + v.c * 0.45), v.y + 0.09, v.z - v.c * 0.3], [k * (v.r + v.c * 0.85), v.y + 0.06, v.z - v.c * 0.85]], 14);
for (const k of [1, -1]) for (const v of LEQUE) guardar(tubo(vareta(v, k), t => [0.03 * (1 - t * 0.85), 0.03 * (1 - t * 0.85)], { lados: 7 }), t => corDoEspinho(t * 0.6), () => pesosDaEspinha(v.z));
malhas.duro = duro;

// ---------------------------------------------------------------- membranas
const mem = { pos: [], nor: [], uv: [], info: [], infla: [], oss: [], pes: [], idx: [] };
const em = (c, t) => { const u = lim(t) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(u)); return V.mix(c[i], c[i + 1], u - i); };
function painel({ c0, c1, d0, d1, nu, nv, pesos, bojo, uv, espelho, solto = 1 }) {
  const base = mem.pos.length / 3, P = [], Q = [];
  for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) {
    const u = i / nu, v = j / nv, q = [0, 1, 2].map(e => (1 - u) * em(c0, v)[e] + u * em(c1, v)[e] + (1 - v) * em(d0, u)[e] + v * em(d1, u)[e] - ((1 - u) * (1 - v) * c0[0][e] + u * (1 - v) * c1[0][e] + (1 - u) * v * c0.at(-1)[e] + u * v * c1.at(-1)[e]));
    P.push(q);
  }
  const L = nu + 1, normal = (G) => G.map((_, k) => { const i = k % L, j = Math.floor(k / L), a = V.menos(G[j * L + Math.min(nu, i + 1)], G[j * L + Math.max(0, i - 1)]), b = V.menos(G[Math.min(nv, j + 1) * L + i], G[Math.max(0, j - 1) * L + i]); let n = V.cruz(b, a); if (V.tam(n) < 1e-7) n = [0, 1, 0]; n = V.uni(n); return n[1] < 0 ? V.vezes(n, -1) : n; });
  const bo = P.map((_, k) => { const u = (k % L) / nu, v = Math.floor(k / L) / nv; return Math.sin(Math.PI * u) * passo(0, 0.55, v) * bojo * solto; });
  P.forEach((p, k) => Q.push(V.soma(p, [0, 1, 0], bo[k] * 0.35))); // já nasce um pouco inflada
  const n1 = normal(Q), n2 = normal(Q.map((p, k) => V.soma(p, [0, 1, 0], bo[k]))), k = espelho ? -1 : 1;
  Q.forEach((p, q) => {
    const u = (q % L) / nu, v = Math.floor(q / L) / nv, dn = V.menos(n2[q], n1[q]), [o, w] = fechar(pesos(u, v));
    mem.pos.push(p[0] * k, p[1], p[2]); mem.nor.push(n1[q][0] * k, n1[q][1], n1[q][2]); mem.uv.push(...uv(u, v));
    mem.info.push(Math.min(u, 1 - u) * 510, v * 255, 255, 0); mem.infla.push(dn[0] * k, dn[1], dn[2], bo[q]); mem.oss.push(...o); mem.pes.push(...w);
  });
  const ini = mem.idx.length;
  for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) { const q = base + j * L + i; if (espelho) mem.idx.push(q, q + 1, q + L, q + 1, q + L + 1, q + L); else mem.idx.push(q, q + L, q + 1, q + 1, q + L, q + L + 1); }
  const certo = desvirar({ pos: mem.pos, nor: mem.nor, idx: mem.idx.slice(ini) }).idx; mem.idx.length = ini; for (const v of certo) mem.idx.push(v);
}
for (const [L, esp] of [['E', false], ['D', true]]) {
  const dedos = A.DEDOS_ASA.map(d => curva(d, 40)), n = (i, v) => fila(v, [0.333, 0.667], ['a', 'b', 'c'].map(s => I(`dedo${i}${s}${L}`)), 0.07), W = A.ASA.pulso;
  // borda de trás: recortada para dentro entre as pontas, com um rasgadinho ou outro
  const borda = (a, b, fundo, sem) => Array.from({ length: 61 }, (_, i) => { const t = i / 60, p = V.mix(a, b, t), arco = Math.sin(Math.PI * t) ** 0.8, rasgo = 0.035 * (dado(sem * 97 + Math.floor(t * 17)) - 0.3) * Math.sin(Math.PI * t) + (Math.abs(t - 0.3 - dado(sem) * 0.4) < 0.02 ? 0.05 : 0); return V.mix(p, W, arco * fundo + rasgo); });
  for (let i = 0; i < 3; i += 1) painel({ c0: dedos[i], c1: dedos[i + 1], d0: [W, W], d1: borda(dedos[i].at(-1), dedos[i + 1].at(-1), [0.17, 0.17, 0.2][i], i + 1), nu: 26, nv: 40, bojo: 0.42, espelho: esp, pesos: (u, v) => mistura(n(i, v), n(i + 1, v), u), uv: (u, v) => [(i + u) / 5, v] });
  // da asa ao corpo
  const flanco = curva([[0.62, 0.66, 1.0], [0.74, 0.5, 0.3], [0.66, 0.38, -0.6], [0.54, 0.26, -1.3], [0.4, 0.2, -1.75]], 40), braco = curva([W, [3.4, 1.23, 1.05], A.ASA.cotovelo, [1.35, 0.84, 0.72], flanco[0]], 40), pontas = [dedos[3].at(-1), flanco.at(-1)];
  const pb = u => (u < 0.5 ? [[I(`cotovelo${L}`), 1]] : fila(u, [0.5, 0.93], [I(`cotovelo${L}`), I(`ombro${L}`), I('peito')], 0.09));
  painel({ c0: dedos[3], c1: flanco, d0: braco, d1: borda(...pontas, 0.22, 7), nu: 44, nv: 40, bojo: 0.55, espelho: esp, uv: (u, v) => [(3 + u) / 5, v], pesos: (u, v) => mistura(mistura(pb(u), n(3, v), (1 - u) ** 1.5 * passo(0, 0.12, v)), pesosDaEspinha(em(flanco, v)[2]), passo(0.25, 1, u) * passo(0, 0.6, v)) });
  // na frente do cotovelo
  const frente = curva([W, [3.3, 1.28, 1.62], [2.1, 1.1, 1.35], [1.0, 0.76, 1.45], [0.42, 0.5, 1.7]], 40), tras = curva([W, [3.4, 1.23, 1.05], A.ASA.cotovelo, [1.35, 0.84, 0.72], [0.45, 0.55, 1.15]], 40);
  painel({ c0: tras, c1: frente, d0: [W, W], d1: [tras.at(-1), frente.at(-1)], nu: 12, nv: 34, bojo: -0.06, espelho: esp, uv: (u, v) => [(4 + u) / 5, v], pesos: (u, v) => mistura(fila(v, [0.5], [I(`cotovelo${L}`), I(`ombro${L}`)], 0.2), [[I('peito'), 1]], passo(0.72, 0.97, v)) });
  // leque da cauda
  for (let i = 0; i < LEQUE.length - 1; i += 1) { const a = vareta(LEQUE[i], 1), b = vareta(LEQUE[i + 1], 1), c = V.mix(a.at(-1), b.at(-1), 0.5), f = V.mix(a[0], b[0], 0.5); painel({ c0: a, c1: b, d0: [a[0], b[0]], d1: curva([a.at(-1), V.mix(c, f, 0.24), b.at(-1)], 16), nu: 10, nv: 14, bojo: 0.05, espelho: esp, uv: (u, v) => [(i % 3 + u) / 5, v * 0.7 + 0.3], pesos: u => pesosDaEspinha(mix(LEQUE[i].z, LEQUE[i + 1].z, u)) }); }
}
malhas.membrana = mem;

// ---------------------------------------------------------------- olhos
{
  const o = { pos: [], nor: [], uv: [], oss: [], pes: [], idx: [] };
  for (const k of [1, -1]) {
    const c = A.daCabeca(A.OLHO), r = A.RAIO_OLHO * 1.12, base = o.pos.length / 3, N = 22, frente = V.uni(V.menos(A.daCabeca([A.OLHO[0] + 1, A.OLHO[1] + 0.02, A.OLHO[2] + 0.42]), c)), lado = V.uni(V.cruz([0, 1, 0], frente)), alto = V.cruz(frente, lado);
    for (let j = 0; j <= N; j += 1) for (let i = 0; i <= N; i += 1) { const a = i / N * Math.PI * 2, b = j / N * Math.PI * 0.62, d = V.uni(V.soma(V.soma(V.vezes(frente, Math.cos(b)), lado, Math.sin(b) * Math.cos(a)), alto, Math.sin(b) * Math.sin(a))), p = V.soma(c, d, r); o.pos.push(p[0] * k, p[1], p[2]); o.nor.push(d[0] * k, d[1], d[2]); o.uv.push(Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a)); o.oss.push(I('cabeca'), 0, 0, 0); o.pes.push(255, 0, 0, 0); }
    for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const q = base + j * (N + 1) + i; o.idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
  }
  const metade = o.idx.length / 2, a = desvirar({ pos: o.pos, nor: o.nor, idx: o.idx.slice(0, metade) }), b = desvirar({ pos: o.pos, nor: o.nor, idx: o.idx.slice(metade) }); o.idx = [...a.idx, ...b.idx];
  malhas.olhos = o;
}

// ---------------------------------------------------------------- arquivo
const TIPOS = { pos: ['q16', 3], nor: ['s8', 3], uv: ['f32', 2], info: ['u8', 4], tom: ['u8', 4], cor: ['u8', 4], ao: ['u8', 4], infla: ['f32', 4], oss: ['u8', 4], pes: ['u8', 4], idx: ['u32', 1] };
const LIM = 12, blocos = [], cab = { ossos: A.OSSOS, lim: LIM, malhas: {} }; let onde = 0;
for (const [nome, m] of Object.entries(malhas)) {
  cab.malhas[nome] = {}; if (m.pos.some(v => !Number.isFinite(v)) || m.nor.some(v => !Number.isFinite(v))) throw new Error(`número estragado em ${nome}`);
  for (const [k, v] of Object.entries(m)) {
    const [t, itens] = TIPOS[k]; let a;
    if (t === 'q16') { const n = v.length / 3; a = new Int16Array(n * 4); for (let i = 0; i < n; i += 1) for (let e = 0; e < 3; e += 1) a[i * 4 + e] = Math.round(v[i * 3 + e] / LIM * 32767); }
    else if (t === 's8') { const n = v.length / 3; a = new Int8Array(n * 4); for (let i = 0; i < n; i += 1) for (let e = 0; e < 3; e += 1) a[i * 4 + e] = Math.round(lim(v[i * 3 + e], -1, 1) * 127); }
    else a = t === 'f32' ? Float32Array.from(v) : t === 'u32' ? Uint32Array.from(v) : Uint8Array.from(v, x => Math.round(x));
    const b = Buffer.from(a.buffer); cab.malhas[nome][k] = { t, itens: t === 'q16' || t === 's8' ? 4 : itens, de: onde, n: a.length }; blocos.push(b); onde += b.length; const sobra = (4 - onde % 4) % 4; if (sobra) { blocos.push(Buffer.alloc(sobra)); onde += sobra; }
  }
  console.log(nome, m.pos.length / 3, 'vértices', m.idx.length / 3, 'triângulos');
}
let j = Buffer.from(JSON.stringify(cab)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]);
const tam = Buffer.alloc(4); tam.writeUInt32LE(j.length); const tudo = Buffer.concat([tam, j, ...blocos]);
writeFileSync(path.join(import.meta.dirname, SOLTO ? '../cena/amigo.bin' : '../cena/dragao.bin'), gzipSync(tudo, { level: 9 }));
conta(`${SOLTO ? 'amigo' : 'dragao'}.bin: ${(tudo.length / 1e6).toFixed(2)} MB, ${(gzipSync(tudo).length / 1e6).toFixed(2)} MB comprimido —`);
