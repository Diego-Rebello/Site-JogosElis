import { describe, expect, it } from 'vitest';
import { PISTA, criarAreia, depositar, escorrer, volumeTotal } from '../rael/escavadeira/areia.js';
import { criarAgua } from '../rael/escavadeira/agua.js';
import { centroDaCacamba, criarCaminhao, moverCaminhao, receber } from '../rael/escavadeira/caminhao.js';
import { criarCoisas } from '../rael/escavadeira/coisas.js';
import { CHAVE, desempacotar, desfazerNova, empacotar, guardar, recuperar, temAntes, trocarPorNova } from '../rael/escavadeira/guardar.js';
import { CONCHA, criarMaquina, mover } from '../rael/escavadeira/maquina.js';

const DT = 1 / 60;
/** Sem grãos no ar: o que sai da concha cai na hora, na caçamba ou no chão. */
function jogar() {
  const areia = criarAreia(), m = criarMaquina(), caminhao = criarCaminhao(), eventos = [];
  const levar = (x, z, apertado, segundos) => {
    for (let t = 0; t < segundos; t += DT) {
      mover(m, areia, { x, z, apertado }, DT, (v) => { if (!receber(caminhao, m.boca.x, caminhao.y + 0.2, m.boca.z, v)) depositar(areia, m.boca.x, m.boca.z, v); }, caminhao);
      eventos.push(...moverCaminhao(caminhao, areia, m, DT, (v, o) => depositar(areia, o.x - 0.1, o.z, v, 0.2)));
      escorrer(areia);
    }
  };
  const total = () => volumeTotal(areia) + m.carga + caminhao.carga;
  return { areia, m, caminhao, eventos, levar, total };
}
const estadoNovo = () => { const areia = criarAreia(); return { areia, agua: criarAgua(areia), m: criarMaquina(), caminhao: criarCaminhao(), coisas: criarCoisas() }; };

describe('Escavadeira: o caminhão', () => {
  it('com três conchas ele vai, vira, faz um monte e volta vazio, sem sumir areia', () => {
    const { areia, m, caminhao, eventos, levar, total } = jogar();
    const antes = total(), meio = centroDaCacamba(caminhao);
    const morro = () => { let s = 0; for (let k = 0; k < areia.h.length; k += 1) if (k % 320 < 100 && k / 320 > 190) s += areia.h[k]; return s; };
    const chao = morro();
    for (let k = 0; k < 3; k += 1) {
      expect(caminhao.estado).toBe('espera');
      levar(0.9 + k * 0.35, 0.2, true, 0.1); levar(0.9 + k * 0.35, 0.2, false, 3);
      levar(meio.x, meio.z, true, 0.1); levar(meio.x, meio.z, false, 3.2);
    }
    levar(1, 0, false, 14);
    expect(caminhao).toMatchObject({ estado: 'espera', carga: 0, viagens: 1, x: PISTA.vaga });
    expect(morro()).toBeGreaterThan(chao + 30);
    expect(total()).toBeCloseTo(antes, 3);
    for (const e of ['buzina', 'partiu', 're', 'virou', 'chegou']) expect(eventos).toContain(e);
    expect(m.despejadas).toBe(3);
  });
  it('com a concha vazia, apertar o caminhão só buzina; a escavadeira nunca entra na pista', () => {
    const { m, eventos, levar, caminhao, areia } = jogar();
    const antes = volumeTotal(areia);
    levar(0.2, PISTA.z, true, 0.4);
    levar(0.2, PISTA.z, false, 1);
    expect(eventos).toContain('buzina');
    expect(m.cavadas).toBe(0);
    expect(volumeTotal(areia)).toBeCloseTo(antes, 4);
    for (const [x, z] of [[-3.6, 2.7], [2.6, 2.6], [-0.3, 2.75], [-3, 1], [2.5, 2.4]]) {
      for (let k = 0; k < 24; k += 1) { levar(x, z, false, 0.25); expect(m.x < PISTA.limiteX - 1e-6 && m.z > PISTA.limiteZ + 1e-6).toBe(false); }
      expect(Math.hypot(m.concha.x - x, m.concha.z - z)).toBeLessThan(0.2);
    }
    expect(caminhao.estado).toBe('espera');
  });
  it('viagem após viagem ele vai até o fundo da pista, e o monte é que anda', () => {
    const { caminhao, eventos, levar, total } = jogar();
    levar(1, 0, false, 1);
    for (let k = 1; k <= 10; k += 1) {
      caminhao.carga += 0.067;
      const antes = total();
      let fundo = 9;
      for (let t = 0; t < 16 && caminhao.viagens < k; t += 0.25) { levar(-1.6, 2.15, false, 0.25); fundo = Math.min(fundo, caminhao.x); } // mouse parado em cima da pista
      expect(caminhao.viagens).toBe(k);
      expect(fundo).toBeLessThan(PISTA.fundo + 0.02);
      expect(caminhao.y).toBeLessThan(0.95);
      expect(total()).toBeCloseTo(antes, 3);
    }
    expect(eventos.filter(e => e === 'chegou')).toHaveLength(10);
  });
  it('pedido com ele viajando não se perde: volta e a concha despeja', () => {
    const { m, caminhao, eventos, levar } = jogar();
    Object.assign(m, { carga: 0.02 });
    Object.assign(caminhao, { estado: 'volta', x: -0.6 });
    levar(-0.6, 2.15, true, 0.1); levar(1, 0, false, 9);
    expect(eventos).toContain('jaVou');
    expect(m.carga).toBe(0);
    expect(caminhao.carga).toBeGreaterThan(0.015);
  });
  it('com a escavadeira na beira da vaga, ele chega mesmo assim', () => {
    const { m, caminhao, levar } = jogar();
    Object.assign(m, { x: PISTA.limiteX, z: 2 });
    Object.assign(caminhao, { estado: 'volta', x: -1 });
    levar(2.8, 2, false, 6);
    expect(caminhao.estado).toBe('espera');
  });
});

describe('Escavadeira: guardar a caixa', () => {
  it('volta igual: areia, água, máquina, caminhão e brinquedos', () => {
    const a = estadoNovo(), b = estadoNovo();
    depositar(a.areia, -1, 0, 0.2, 0.3);
    Object.assign(a.m, { x: 1.5, z: -1, carga: 0.01, cavadas: 7 });
    Object.assign(a.caminhao, { x: -0.7, estado: 'vira', carga: 0.05, viagens: 2, tomba: 0.5 });
    Object.assign(a.coisas.bolinhas[0], { x: 2, z: 2, y: 0.9, estado: 'cacamba', vaga: 1 });
    a.coisas.barcos[0].x = -2.5;
    const gaveta = new Map(), onde = { getItem: k => gaveta.get(k) ?? null, setItem: (k, v) => gaveta.set(k, v) };
    expect(guardar(a, onde)).toBe(true);
    expect([...gaveta.keys()]).toEqual([CHAVE]);
    expect(gaveta.get(CHAVE).length).toBeLessThan(450_000);
    expect(recuperar(b, onde)).toBe(true);
    expect(volumeTotal(b.areia)).toBeCloseTo(volumeTotal(a.areia), 2);
    for (let k = 0; k < a.areia.h.length; k += 53) expect(Math.abs(a.areia.h[k] - b.areia.h[k])).toBeLessThan(0.0001);
    for (let k = 0; k < a.agua.d.length; k += 53) expect(Math.abs(a.agua.d[k] - b.agua.d[k])).toBeLessThan(0.0001);
    expect(b.m).toMatchObject({ x: 1.5, z: -1, carga: 0.01, cavadas: 7, modo: 'passeia' });
    expect(b.caminhao).toMatchObject({ x: -0.7, estado: 'vira', carga: 0.05, viagens: 2 });
    expect(b.coisas.bolinhas[0]).toMatchObject({ estado: 'cacamba', vaga: 1 });
    expect(b.coisas.barcos[0].x).toBe(-2.5);
  });
  it('um guardado estragado não quebra nem mexe pela metade: fica a caixa nova', () => {
    const bom = JSON.parse(empacotar(estadoNovo()));
    const ruins = ['', 'xx', 'null', '[]', '{}', { ...bom, versao: 2 }, { ...bom, h: bom.h.slice(8) }, { ...bom, d: '%%%' }, { ...bom, m: { ...bom.m, x: null } },
      { ...bom, caminhao: { ...bom.caminhao, estado: 'voa' } }, { ...bom, bolinhas: [] }, { ...bom, barcos: null }, { ...bom, m: { ...bom.m, carga: 'muita' } }];
    for (const r of ruins) {
      const e = estadoNovo(), antes = empacotar(e);
      expect(desempacotar(typeof r === 'string' ? r : JSON.stringify(r), e)).toBe(false);
      expect(empacotar(e)).toBe(antes);
    }
    const e = estadoNovo();
    expect(desempacotar(JSON.stringify({ ...bom, m: { ...bom.m, carga: 99 } }), e)).toBe(true);
    expect(e.m.carga).toBe(CONCHA.cabe);
    expect(recuperar(e, null)).toBe(false);
    expect(guardar(e, { setItem() { throw new Error('cheio'); } })).toBe(false);
  });
  it('a areia nova guarda a caixa de antes, e dá para desfazer', () => {
    const gaveta = new Map(), onde = { getItem: k => gaveta.get(k) ?? null, setItem: (k, v) => gaveta.set(k, v), removeItem: k => gaveta.delete(k) };
    guardar(estadoNovo(), onde);
    const texto = gaveta.get(CHAVE);
    expect(temAntes(onde)).toBe(false);
    trocarPorNova(onde);
    expect([gaveta.has(CHAVE), temAntes(onde)]).toEqual([false, true]);
    desfazerNova(onde);
    expect([gaveta.get(CHAVE), temAntes(onde)]).toEqual([texto, false]);
  });
});
