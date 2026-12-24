// guardar.js — a caixa fica como ele deixou: areia, água, máquinas e brinquedos numa chave só deste jogo. Sem three.js.
import { LARGURA, PISTA, PROFUNDIDADE, limitar } from './areia.js';
import { CONCHA, MARGEM } from './maquina.js';
import { CACAMBA } from './caminhao.js';

export const CHAVE = 'jogos-elis:escavadeira';
export const CHAVE_ANTES = `${CHAVE}:antes`; // a caixa de antes da areia nova, para desfazer
const VERSAO = 2; // 2 = a caixa maior, de 400 × 304
const TETO = 3; // altura máxima guardada

const deBytes = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const paraBytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const em16 = (v, teto) => { const u = new Uint16Array(v.length); for (let k = 0; k < v.length; k += 1) u[k] = Math.round(limitar(v[k] / teto, 0, 1) * 65535); return deBytes(new Uint8Array(u.buffer)); };
const de16 = (t, n, teto) => { const b = paraBytes(t); if (b.length !== n * 2) throw new Error('tamanho'); const u = new Uint16Array(b.buffer), v = new Float32Array(n); for (let k = 0; k < n; k += 1) v[k] = (u[k] / 65535) * teto; return v; };
const em8 = (v) => { const u = new Uint8Array(v.length); for (let k = 0; k < v.length; k += 1) u[k] = Math.round(limitar(v[k], 0, 1) * 255); return deBytes(u); };
const de8 = (t, n) => { const b = paraBytes(t); if (b.length !== n) throw new Error('tamanho'); return Float32Array.from(b, x => x / 255); };
const so = (o, nomes) => Object.fromEntries(nomes.map(n => [n, typeof o[n] === 'number' ? +o[n].toFixed(5) : o[n]]));

const DA_MAQUINA = ['x', 'z', 'frente', 'giro', 'r', 'umidade', 'carga', 'cavadas', 'despejadas'];
const DO_CAMINHAO = ['x', 'estado', 'carga', 'umidade', 'viagens', 'tomba'];
const DA_BOLINHA = ['x', 'y', 'z', 'estado', 'vaga'];
const DO_BARCO = ['x', 'z', 'rumo', 'boia', 'enterrado'];

export function empacotar({ areia, agua, m, caminhao, coisas }) {
  return JSON.stringify({
    versao: VERSAO, h: em16(areia.h, TETO), umidade: em8(areia.umidade), d: em16(agua.d, 1), acordados: areia.proximos.join(''),
    m: so(m, DA_MAQUINA), caminhao: so(caminhao, DO_CAMINHAO),
    bolinhas: coisas.bolinhas.map(b => so(b, DA_BOLINHA)), barcos: coisas.barcos.map(b => so(b, DO_BARCO)), dino: { acordou: coisas.dino.acordou, ...so(coisas.dino, ['x', 'z']) },
  });
}

/** Lê e confere tudo antes de mexer em qualquer coisa: ou volta a caixa inteira, ou nada (e fica a caixa nova). */
export function desempacotar(texto, { areia, agua, m, caminhao, coisas }) {
  try {
    const s = JSON.parse(texto);
    if (s?.versao !== VERSAO) return false;
    const h = de16(s.h, areia.h.length, TETO), umidade = de8(s.umidade, areia.h.length), d = de16(s.d, agua.d.length, 1);
    const num = (v, a, b) => { if (!Number.isFinite(v)) throw new Error('número'); return limitar(v, a, b); };
    const naCaixa = (o) => ({ x: num(o.x, -LARGURA / 2 + 0.1, LARGURA / 2 - 0.1), z: num(o.z, -PROFUNDIDADE / 2 + 0.1, PROFUNDIDADE / 2 - 0.1) });
    if (!/^[01]+$/.test(s.acordados) || s.acordados.length !== areia.proximos.length) return false;
    if (s.bolinhas.length !== coisas.bolinhas.length || s.barcos.length !== coisas.barcos.length) return false;
    if (!['espera', 'sai', 'vira', 'volta'].includes(s.caminhao.estado)) return false;
    const novaM = {
      x: num(s.m.x, -MARGEM.x, MARGEM.x), z: num(s.m.z, -MARGEM.z, MARGEM.z), mira: null, frente: num(s.m.frente, -9, 9), giro: num(s.m.giro, -1e6, 1e6), r: num(s.m.r, 0.7, 1.8), umidade: num(s.m.umidade, 0, 1),
      carga: num(s.m.carga, 0, CONCHA.cabe), cavadas: num(s.m.cavadas, 0, 1e9), despejadas: num(s.m.despejadas, 0, 1e9),
    };
    const novoC = { x: num(s.caminhao.x, PISTA.fundo, PISTA.vaga), estado: s.caminhao.estado, tempo: 0, carga: num(s.caminhao.carga, 0, CACAMBA.cabe * 1.5), umidade: num(s.caminhao.umidade, 0, 1), viagens: num(s.caminhao.viagens, 0, 1e9), tomba: num(s.caminhao.tomba, 0, 1) };
    const bolinhas = s.bolinhas.map((b) => {
      if (!['enterrada', 'solta', 'concha', 'cacamba'].includes(b.estado)) throw new Error('bolinha');
      return { ...naCaixa(b), y: num(b.y, 0, 4), estado: b.estado, vaga: b.vaga === 1 ? 1 : -1 };
    });
    const barcos = s.barcos.map(b => ({ ...naCaixa(b), rumo: num(b.rumo, -1e6, 1e6), boia: b.boia === true, ...(b.enterrado === true ? { enterrado: true } : { enterrado: false, y: 0 }) }));
    const dino = s.dino?.acordou === true ? { acordou: true, dePe: 1, ...naCaixa(s.dino) } : {};
    areia.h.set(h); areia.umidade.set(umidade); agua.d.set(d);
    areia.proximos.set(Array.from(s.acordados, Number)); // só continua escorrendo o que já escorria: o castelo fica em pé
    areia.mudou = true;
    Object.assign(m, novaM); Object.assign(caminhao, novoC);
    bolinhas.forEach((b, i) => Object.assign(coisas.bolinhas[i], b));
    Object.assign(coisas.dino, dino);
    barcos.forEach((b, i) => Object.assign(coisas.barcos[i], b));
    return true;
  } catch {
    return false;
  }
}

const gaveta = () => { try { return globalThis.localStorage; } catch { return null; } };
export function guardar(estado, onde = gaveta()) { try { onde.setItem(CHAVE, empacotar(estado)); return true; } catch { return false; } }
export function recuperar(estado, onde = gaveta()) { try { const t = onde.getItem(CHAVE); return t ? desempacotar(t, estado) : false; } catch { return false; } }
const mudar = (de, para, onde) => { try { const t = onde.getItem(de); onde.removeItem(de); if (t) onde.setItem(para, t); return Boolean(t); } catch { return false; } };
/** Areia nova: a caixa de agora vira a "de antes". */
export const trocarPorNova = (onde = gaveta()) => mudar(CHAVE, CHAVE_ANTES, onde);
export const desfazerNova = (onde = gaveta()) => mudar(CHAVE_ANTES, CHAVE, onde);
export function temAntes(onde = gaveta()) { try { return onde.getItem(CHAVE_ANTES)?.startsWith(`{"versao":${VERSAO},`) ?? false; } catch { return false; } }
export function esquecerAntes(onde = gaveta()) { try { onde.removeItem(CHAVE_ANTES); } catch { /* sem gaveta */ } }
