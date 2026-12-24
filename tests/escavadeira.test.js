import { describe, expect, it } from 'vitest';
import { alturaEm, criarAreia, depositar, cavar, escorrer, volumeTotal } from '../rael/escavadeira/areia.js';
import { ALCANCE, BRACO, CONCHA, criarMaquina, dobrarBraco, mover } from '../rael/escavadeira/maquina.js';

const DT = 1 / 60;
/** Joga com o "mouse" e devolve tudo; os grãos caem na hora embaixo da concha. */
function jogar() {
  const areia = criarAreia(), m = criarMaquina();
  const levar = (x, z, apertado, segundos) => {
    for (let t = 0; t < segundos; t += DT) {
      mover(m, areia, { x, z, apertado }, DT, v => depositar(areia, m.concha.x, m.concha.z, v));
      escorrer(areia);
    }
  };
  return { areia, m, levar };
}

describe('Escavadeira: a areia', () => {
  it('não some nem aparece: cavar, empurrar e desmoronar conservam o volume', () => {
    const a = criarAreia(), antes = volumeTotal(a);
    let concha = 0;
    for (let i = 0; i < 90; i += 1) {
      concha += cavar(a, { x: i * 0.01, z: 0.4, rumo: 0.3, largura: 0.34, comprimento: 0.27, base: 0.45 }, 0.023 - concha).entrou;
      escorrer(a);
    }
    expect(concha).toBeCloseTo(0.023, 6);
    expect(volumeTotal(a) + concha).toBeCloseTo(antes, 3);
  });
  it('um monte alto escorre, para sozinho e fica com inclinação de areia', () => {
    const a = criarAreia();
    depositar(a, 0, 0, 0.12, 0.1);
    const pico = alturaEm(a, 0, 0);
    let andou = 1, passos = 0;
    while (andou > 0 && passos < 4000) { andou = escorrer(a); passos += 1; }
    expect(andou).toBe(0);
    expect(alturaEm(a, 0, 0)).toBeLessThan(pico / 3);
    const queda = (alturaEm(a, 0.12, 0) - alturaEm(a, 0.32, 0)) / 0.2;
    expect(queda).toBeGreaterThan(0.35);
    expect(queda).toBeLessThan(0.95);
  });
});

describe('Escavadeira: a máquina', () => {
  it('o braço chega na ponta pedida em todo o alcance', () => {
    for (let r = ALCANCE.min; r <= ALCANCE.max; r += 0.1) {
      for (let y = 0; y <= 1.1; y += 0.1) {
        const pr = r - BRACO.r, py = y - BRACO.y;
        if (Math.hypot(pr, py) > BRACO.lanca + BRACO.antebraco - 0.01) continue;
        const { ombro, cotovelo } = dobrarBraco(pr, py);
        expect(Math.cos(ombro) * BRACO.lanca + Math.cos(cotovelo) * BRACO.antebraco).toBeCloseTo(pr, 5);
        expect(Math.sin(ombro) * BRACO.lanca + Math.sin(cotovelo) * BRACO.antebraco).toBeCloseTo(py, 5);
      }
    }
  });
  it('um clique rápido cava, o seguinte despeja, e a areia muda de lugar', () => {
    const { areia, m, levar } = jogar();
    levar(0.9, 0.3, false, 1.5);
    const buraco = alturaEm(areia, 0.9, 0.3);
    levar(0.9, 0.3, true, 0.1);
    levar(0.9, 0.3, false, 1.6);
    expect(m.carga).toBeGreaterThan(CONCHA.cabe * 0.6);
    expect(alturaEm(areia, 0.9, 0.3)).toBeLessThan(buraco - 0.08);
    levar(0.2, 1, false, 1.2);
    const monte = alturaEm(areia, 0.2, 1);
    levar(0.2, 1, true, 0.1);
    levar(0.2, 1, false, 2.2);
    expect(m.carga).toBe(0);
    expect(m.modo).toBe('passeia');
    expect(alturaEm(areia, 0.2, 1)).toBeGreaterThan(monte + 0.05);
  });
  it('alcança qualquer canto da caixa sem sair dela', () => {
    const { m, levar } = jogar();
    for (const [x, z] of [[3.6, 2.6], [-3.6, 2.6], [-3.6, -2.6], [3.6, -2.6], [0, 0]]) {
      levar(x, z, false, 6);
      expect(Math.hypot(m.concha.x - x, m.concha.z - z)).toBeLessThan(0.2);
      expect(Math.abs(m.x)).toBeLessThanOrEqual(3.4);
      expect(Math.abs(m.z)).toBeLessThanOrEqual(2.4);
    }
  });
  it('num clique longe, vai erguida e cava só onde ele apertou', () => {
    const { areia, m, levar } = jogar();
    levar(0.9, 0.3, false, 1.5);
    const meio = alturaEm(areia, -0.4, 1.35), fim = alturaEm(areia, -1.6, 1.6);
    levar(-1.6, 1.6, true, 0.1);
    levar(-1.6, 1.6, false, 5);
    expect(m.cavadas).toBe(1);
    expect(Math.abs(alturaEm(areia, -0.4, 1.35) - meio)).toBeLessThan(0.04);
    expect(alturaEm(areia, -1.6, 1.6)).toBeLessThan(fim - 0.08);
  });
  it('um risco depressa vira canal inteiro, e com a concha cheia ela despeja e cava pelo risco', () => {
    const { areia, m, levar } = jogar();
    for (const [z, cavadas] of [[0.9, 1], [2, 2]]) {
      levar(-0.5, z, false, 2);
      for (let t = 0; t <= 1; t += 0.05) levar(-0.5 + 1.8 * t, z, true, 0.05);
      levar(1.3, z, false, 7);
      expect(m.cavadas).toBe(cavadas);
      for (const x of [0, 0.5, 1]) expect(alturaEm(areia, x, z)).toBeLessThan(0.66);
    }
    expect(m.despejadas).toBe(1);
  });
});
