import { describe, expect, it } from 'vitest';
import { NX, PISTA, criarAreia, depositar, escorrer, volumeTotal, xDe, zDe } from '../rael/escavadeira/areia.js';
import { criarAgua } from '../rael/escavadeira/agua.js';
import { centroDaCacamba, criarCaminhao, moverCaminhao, receber } from '../rael/escavadeira/caminhao.js';
import { criarCoisas } from '../rael/escavadeira/coisas.js';
import { CHAVE, desempacotar, desfazerNova, empacotar, guardar, recuperar, temAntes, trocarPorNova } from '../rael/escavadeira/guardar.js';
import { CONCHA, criarMaquina, mover } from '../rael/escavadeira/maquina.js';

const DT = 1 / 60;
/** Sem grãos no ar: o que sai da concha cai na hora, na caçamba ou no chão. */
function jogar() {
  const areia = criarAreia(), m = criarMaquina(), caminhao = criarCaminhao(), eventos = [];
  const levar = (x, z, botao, segundos, anda = 0) => { // x nulo: o braço fica como está
    for (let t = 0; t < segundos; t += DT) {
      mover(m, areia, { x, z, mira: x !== null, cava: botao === 'cava', solta: botao === 'solta', anda }, DT, (v) => { if (!receber(caminhao, m.boca.x, caminhao.y + 0.2, m.boca.z, v)) depositar(areia, m.boca.x, m.boca.z, v); }, caminhao);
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
    const morro = () => { let s = 0; for (let k = 0; k < areia.h.length; k += 1) if (xDe(k % NX) < -1.5 && zDe(Math.floor(k / NX)) > PISTA.z - 0.4) s += areia.h[k]; return s; };
    const chao = morro();
    Object.assign(m, { x: 0.8, z: 1.7 }); // perto da vaga
    for (let k = 0; k < 3; k += 1) {
      expect(caminhao.estado).toBe('espera');
      levar(0.2 - k * 0.35, 0.6, 'cava', 0.1); levar(0.2 - k * 0.35, 0.6, '', 2.5);
      levar(meio.x, meio.z, 'solta', 0.1); levar(meio.x, meio.z, '', 3.2);
    }
    levar(1, 0, '', 14);
    expect(caminhao).toMatchObject({ estado: 'espera', carga: 0, viagens: 1, x: PISTA.vaga });
    expect(morro()).toBeGreaterThan(chao + 30);
    expect(total()).toBeCloseTo(antes, 3);
    for (const e of ['buzina', 'partiu', 're', 'virou', 'chegou']) expect(eventos).toContain(e);
    expect(m.despejadas).toBe(3);
  });
  it('com a concha vazia ele só buzina, com os dois botões; e a escavadeira nunca entra na pista', () => {
    const { m, eventos, levar, caminhao, areia } = jogar();
    Object.assign(m, { x: 0.8, z: 1.7 });
    const antes = volumeTotal(areia);
    for (const botao of ['solta', 'cava']) { levar(0.2, PISTA.z, botao, 0.4); levar(0.2, PISTA.z, '', 1); }
    expect(eventos.filter(e => e === 'buzina')).toHaveLength(2);
    expect(m.cavadas).toBe(0);
    expect(volumeTotal(areia)).toBeCloseTo(antes, 4);
    for (const [x, z, frente] of [[-2, 0.8, 0], [-1, 1.8, 0.7], [2.5, 2.6, -Math.PI / 2], [2.5, 2.7, -1.2]]) {
      Object.assign(m, { x, z, frente });
      for (let k = 0; k < 16; k += 1) { levar(null, null, '', 0.25, 1); expect(m.x < PISTA.limiteX - 1e-6 && m.z > PISTA.limiteZ + 1e-6).toBe(false); }
    }
    expect(caminhao.estado).toBe('espera');
  });
  it('rente ao caminhão, cava do lado dele em vez de não fazer nada', () => {
    for (const [x, z] of [[0.1, 2.6], [0.75, 2.9], [0.6, 2.55]]) {
      const { m, caminhao, levar } = jogar();
      Object.assign(m, { x: 0.9, z: 1.5 });
      levar(x, z, '', 1); levar(x, z, 'cava', 0.1); levar(x, z, '', 2);
      expect(m.carga).toBeGreaterThan(CONCHA.cabe * 0.5);
      expect(caminhao).toMatchObject({ estado: 'espera', carga: 0 });
    }
  });
  it('longe demais para o braço, ele buzina e a areia fica na concha', () => {
    const { m, eventos, levar } = jogar();
    Object.assign(m, { x: 1, z: -1.5, carga: 0.02 });
    levar(-0.2, PISTA.z, 'solta', 0.1); levar(-0.2, PISTA.z, '', 1.5);
    expect(eventos).toContain('buzina');
    expect(m).toMatchObject({ carga: 0.02, modo: 'passeia' });
  });
  it('de todo lugar de onde alcança, a areia cai inteira na caçamba', () => {
    for (const [x, z] of [[-1.2, 1.8], [-0.2, 2.07], [0.9, 1.8], [1.5, 2.7], [0.2, 1.3]]) {
      const { m, caminhao, levar } = jogar();
      Object.assign(m, { x, z, carga: 0.02 });
      levar(0.3, PISTA.z, 'solta', 0.1); levar(0.3, PISTA.z, '', 3.5);
      expect([x, z, m.carga, +caminhao.carga.toFixed(4)]).toEqual([x, z, 0, 0.02]);
    }
  });
  it('viagem após viagem ele vai até o fundo da pista, e o monte é que anda', () => {
    const { caminhao, eventos, levar, total } = jogar();
    levar(1, 0, '', 1);
    for (let k = 1; k <= 10; k += 1) {
      caminhao.carga += 0.067;
      const antes = total();
      let fundo = 9;
      for (let t = 0; t < 16 && caminhao.viagens < k; t += 0.25) { levar(-1.6, PISTA.z, '', 0.25); fundo = Math.min(fundo, caminhao.x); } // mouse parado em cima da pista
      expect(caminhao.viagens).toBe(k);
      expect(fundo).toBeLessThan(PISTA.fundo + 0.02);
      expect(caminhao.y).toBeLessThan(0.95);
      expect(total()).toBeCloseTo(antes, 3);
    }
    expect(eventos.filter(e => e === 'chegou')).toHaveLength(10);
  });
  it('pedido com ele viajando não se perde: volta e a concha despeja', () => {
    const { m, caminhao, eventos, levar } = jogar();
    Object.assign(m, { x: 0.8, z: 1.7, carga: 0.02 });
    Object.assign(caminhao, { estado: 'volta', x: -0.6 });
    levar(-0.3, PISTA.z, 'solta', 0.1); levar(1, 0, '', 9);
    expect(eventos).toContain('jaVou');
    expect(m.carga).toBe(0);
    expect(caminhao.carga).toBeGreaterThan(0.015);
  });
  it('com a escavadeira na beira da vaga, ele chega mesmo assim', () => {
    const { m, caminhao, levar } = jogar();
    Object.assign(m, { x: PISTA.limiteX, z: 2.8 });
    Object.assign(caminhao, { estado: 'volta', x: -1 });
    levar(2.8, 2.8, '', 6);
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
    expect(gaveta.get(CHAVE).length).toBeLessThan(650_000);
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
    const ruins = ['', 'xx', 'null', '[]', '{}', { ...bom, versao: 1 }, { ...bom, h: bom.h.slice(8) }, { ...bom, d: '%%%' }, { ...bom, m: { ...bom.m, x: null } },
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
