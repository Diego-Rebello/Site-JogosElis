import { describe, expect, it } from 'vitest';
import { BAU, MORRO, NIVEL, NX, alturaEm, criarAreia, cavar, escorrer, noDino, xDe, zDe } from '../rael/escavadeira/areia.js';
import { aguaEm, correr, criarAgua, volumeDeAgua } from '../rael/escavadeira/agua.js';
import { criarCoisas, moverCoisas } from '../rael/escavadeira/coisas.js';
import { desempacotar, empacotar } from '../rael/escavadeira/guardar.js';
import { criarMaquina, mover } from '../rael/escavadeira/maquina.js';
import { criarCaminhao } from '../rael/escavadeira/caminhao.js';

const DT = 1 / 60;
function novo() {
  const areia = criarAreia(), agua = criarAgua(areia), m = criarMaquina(), coisas = criarCoisas(), caminhao = criarCaminhao(), eventos = [];
  const correrTempo = (segundos) => {
    for (let t = 0; t < segundos; t += DT) { escorrer(areia); correr(agua, areia, DT); eventos.push(...moverCoisas(coisas, areia, agua, m, DT, t, caminhao)); }
  };
  const buraco = (x, z, base = 0.37) => cavar(areia, { x, z, rumo: 0, largura: 0.34, comprimento: 0.27, base }, 1);
  return { areia, agua, m, coisas, caminhao, eventos, correrTempo, buraco };
}

describe('Escavadeira: o que há para achar', () => {
  it('sem ninguém cavar, nada aparece e o morro fica em pé, cheio de água', () => {
    const { areia, agua, eventos, correrTempo } = novo();
    const antes = Float32Array.from(areia.h), cheio = aguaEm(agua, MORRO.x, MORRO.z).fundura;
    expect(cheio).toBeGreaterThan(0.35);
    correrTempo(20);
    expect(eventos).toEqual([]);
    expect(aguaEm(agua, MORRO.x, MORRO.z).fundura).toBeCloseTo(cheio, 1);
    let mexeu = 0;
    for (let k = 0; k < antes.length; k += 1) if (Math.hypot(xDe(k % NX) - MORRO.x, zDe(Math.floor(k / NX)) - MORRO.z) < 1.5) mexeu = Math.max(mexeu, Math.abs(areia.h[k] - antes[k]));
    expect(mexeu).toBeLessThan(0.05);
  });
  it('abrindo a beirada do morro, a água desce e a caixa não inunda', () => {
    const { agua, eventos, correrTempo, buraco } = novo();
    const antes = aguaEm(agua, MORRO.x, MORRO.z).nivel;
    for (let z = MORRO.z + 0.4; z < MORRO.z + 1.5; z += 0.1) buraco(MORRO.x, z, 0.8);
    correrTempo(3);
    let molhou = 0;
    for (let z = MORRO.z + 1; z < MORRO.z + 2.4; z += 0.05) molhou = Math.max(molhou, aguaEm(agua, MORRO.x, z).fundura);
    expect(molhou).toBeGreaterThan(0.01);
    correrTempo(20);
    expect(aguaEm(agua, MORRO.x, MORRO.z).nivel).toBeLessThan(antes - 0.1);
    expect(volumeDeAgua(agua)).toBeGreaterThan(0);
    let nivel = 0;
    for (let k = 0; k < agua.d.length; k += 1) if (agua.d[k] > 0.03 && !agua.guarda[k]) nivel = Math.max(nivel, agua.chao[k] + agua.d[k]);
    expect(nivel).toBeLessThan(NIVEL + 0.25);
    expect(eventos).not.toContain('tesouro');
  });
  it('fechando a beirada, o laguinho do morro enche de novo', () => {
    const { agua, correrTempo } = novo();
    for (let k = 0; k < agua.d.length; k += 1) if (agua.guarda[k]) agua.d[k] = 0;
    correrTempo(16);
    expect(aguaEm(agua, MORRO.x, MORRO.z).fundura).toBeGreaterThan(0.3);
    expect(aguaEm(agua, MORRO.x, MORRO.z).nivel).toBeLessThan(MORRO.nivel + 0.02);
  });
  it('o baú pula para fora quando a tampa aparece, uma vez só', () => {
    const { areia, coisas, eventos, correrTempo, buraco } = novo();
    buraco(BAU.x + 0.55, BAU.z); correrTempo(1);
    expect(coisas.barcos[2].enterrado).toBe(true);
    buraco(BAU.x, BAU.z); buraco(BAU.x + 0.2, BAU.z); correrTempo(2);
    expect(coisas.barcos[2].enterrado).toBe(false);
    expect(coisas.barcos[2].y).toBeGreaterThan(alturaEm(areia, coisas.barcos[2].x, coisas.barcos[2].z) - 0.05);
    expect(eventos.filter(e => e === 'tesouro')).toHaveLength(1);
  });
  it('o dinossauro acorda quando a maior parte dos ossos aparece, e a caixa guardada lembra', () => {
    const { areia, agua, m, coisas, caminhao, eventos, correrTempo, buraco } = novo();
    const p = noDino(0.72, 0.36); buraco(p.x, p.z, 0.56); correrTempo(0.5);
    expect(coisas.dino.acordou).toBe(false);
    for (let u = -0.9; u <= 0.9; u += 0.2) for (let v = -0.4; v <= 0.4; v += 0.2) { const q = noDino(u, v); buraco(q.x, q.z, 0.56); }
    correrTempo(1);
    expect(eventos.filter(e => e === 'dino')).toHaveLength(1);
    const outra = novo();
    expect(desempacotar(empacotar({ areia, agua, m, caminhao, coisas }), outra)).toBe(true);
    outra.correrTempo(1);
    expect(outra.coisas.dino).toMatchObject({ acordou: true });
    expect(outra.coisas.dino.dePe).toBeGreaterThan(0.99);
    expect(outra.eventos).not.toContain('dino');
    // A escavadeira vai embora e volta: ele ruge de novo. E por cima dele ela não passa: ele sai da frente.
    Object.assign(outra.m, { x: 2, z: 0 }); outra.correrTempo(6);
    Object.assign(outra.m, { x: outra.coisas.dino.x + 0.3, z: outra.coisas.dino.z }); outra.correrTempo(1);
    expect(outra.eventos.filter(e => e === 'dino')).toHaveLength(1);
    expect(Math.hypot(outra.coisas.dino.x - outra.m.x, outra.coisas.dino.z - outra.m.z)).toBeGreaterThan(0.6);
  });
  it('uma criança desenterra o dinossauro com a concha, em poucas viagens', () => {
    const { areia, m, coisas, eventos, correrTempo } = novo();
    Object.assign(m, { x: -2.7, z: 1.5, frente: -Math.PI / 2, giro: -Math.PI / 2 });
    const jogar = (segundos, em, botao) => { for (let t = 0; t < segundos; t += DT) { mover(m, areia, { x: em[0], z: em[1], mira: true, cava: botao === 'cava', solta: botao === 'solta' }, DT, () => {}); escorrer(areia); } };
    let viagens = 0;
    for (; viagens < 14 && !coisas.dino.acordou; viagens += 1) {
      const z = 0.75 + (viagens % 7) * 0.27; // risca de fora para dentro e joga a areia longe
      jogar(0.5, [-4.35, z], ''); jogar(1.2, [-4.3, z], 'cava'); jogar(1.2, [-3.55, z], 'cava'); jogar(0.2, [-3.55, z], '');
      jogar(0.1, [-2, 0], 'solta'); jogar(1.4, [-2, 0], '');
      correrTempo(0.1);
    }
    expect(eventos).toContain('dino');
    expect(viagens).toBeLessThanOrEqual(12);
  });
});
