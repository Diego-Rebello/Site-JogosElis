import { describe, expect, it } from 'vitest';
import { LARGURA, PROFUNDIDADE, alturaEm, criarAreia, depositar, cavar, escorrer, volumeTotal } from '../rael/escavadeira/areia.js';
import { ALCANCE, BRACO, CONCHA, MARGEM, criarMaquina, dobrarBraco, mover } from '../rael/escavadeira/maquina.js';

const DT = 1 / 60;
/** `jogar` manda setas, mouse e botões; os grãos caem na hora embaixo da concha. */
function novo() {
  const areia = criarAreia(), m = criarMaquina();
  const jogar = (segundos, { em = null, botao = '', anda = 0, gira = 0 } = {}) => {
    for (let t = 0; t < segundos; t += DT) {
      mover(m, areia, { x: em?.[0], z: em?.[1], mira: Boolean(em), cava: botao === 'cava', solta: botao === 'solta', anda, gira }, DT, v => depositar(areia, m.concha.x, m.concha.z, v));
      escorrer(areia);
    }
  };
  return { areia, m, jogar };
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
  it('as setas andam e giram; o mouse nunca tira a máquina do lugar', () => {
    const { m, jogar } = novo();
    const { x, z, frente } = m;
    for (const em of [[3.6, 2.6], [-3.6, -2.6], [x, z], [x + 0.05, z - 0.05]]) jogar(1.5, { em });
    expect([m.x, m.z]).toEqual([x, z]);
    expect(m.frente).toBeCloseTo(frente, 9);
    jogar(1, { anda: 1 });
    const adiante = () => (m.x - x) * Math.sin(frente) + (m.z - z) * Math.cos(frente), foi = adiante();
    expect(foi).toBeGreaterThan(0.9);
    jogar(1, { anda: -1 });
    expect(adiante()).toBeLessThan(foi - 0.5);
    jogar(0.4);
    const [px, pz] = [m.x, m.z];
    jogar(0.5, { gira: 1 });
    expect(m.frente).toBeGreaterThan(frente + 0.5);
    expect(Math.hypot(m.x - px, m.z - pz)).toBeLessThan(0.01);
    jogar(1.2, { gira: -1 });
    expect(m.frente).toBeLessThan(frente);
  });
  it('andando, o braço vai junto, parado em relação à cabine', () => {
    const { m, jogar } = novo();
    jogar(1.5, { em: [m.x + 1.2, m.z + 0.3] });
    const antes = [m.giro - m.frente, m.r];
    jogar(0.8, { anda: 1, gira: 1 }); jogar(0.8, { anda: -1 }); jogar(0.5);
    expect(m.giro - m.frente).toBeCloseTo(antes[0], 1);
    expect(m.r).toBeCloseTo(antes[1], 1);
  });
  it('de um lado ao outro, o braço passa pela frente e nunca por trás', () => {
    const { m, jogar } = novo();
    const lado = a => [m.x + Math.sin(m.frente + a) * 1.3, m.z + Math.cos(m.frente + a) * 1.3];
    jogar(2, { em: lado(1.95) });
    for (const a of [-1.95, 1.95, -1.95]) {
      let maior = 0;
      for (let k = 0; k < 40; k += 1) { jogar(0.05, { em: lado(a) }); const g = m.giro - m.frente; maior = Math.max(maior, Math.abs(Math.atan2(Math.sin(g), Math.cos(g)))); }
      expect(maior).toBeLessThan(2.1);
      expect(Math.sign(Math.sin(m.giro - m.frente))).toBe(Math.sign(a));
    }
  });
  it('um clique do esquerdo cava, um do direito solta, e cada botão só faz a parte dele', () => {
    const { areia, m, jogar } = novo();
    const a = [-0.8, 0.1], b = [-1.6, 1.8];
    jogar(1.5, { em: a });
    const buraco = alturaEm(areia, ...a);
    jogar(0.05, { em: a, botao: 'cava' }); jogar(1.6, { em: a });
    const cheia = m.carga;
    expect(cheia).toBeGreaterThan(CONCHA.cabe * 0.6);
    expect(alturaEm(areia, ...a)).toBeLessThan(buraco - 0.08);
    jogar(0.05, { em: a, botao: 'cava' }); jogar(1.6, { em: a });
    expect(m.carga).toBeGreaterThanOrEqual(cheia); // o esquerdo nunca despeja
    jogar(1.2, { em: b });
    const monte = alturaEm(areia, ...b);
    jogar(0.05, { em: b, botao: 'solta' }); jogar(2.2, { em: b });
    expect(m).toMatchObject({ carga: 0, modo: 'passeia', cavadas: 2, despejadas: 1 });
    expect(alturaEm(areia, ...b)).toBeGreaterThan(monte + 0.05);
    const antes = volumeTotal(areia);
    jogar(0.05, { em: a, botao: 'solta' }); jogar(1.5, { em: a });
    expect(volumeTotal(areia)).toBeCloseTo(antes, 5); // o direito nunca cava
    expect(m).toMatchObject({ modo: 'passeia', despejadas: 1 });
  });
  it('soltar logo depois de cavar não se perde: espera a cavada acabar', () => {
    const { m, jogar } = novo();
    const a = [-0.8, 0.1];
    jogar(1.5, { em: a });
    jogar(0.05, { em: a, botao: 'cava' }); jogar(0.2, { em: a });
    jogar(0.05, { em: a, botao: 'solta' }); jogar(3.5, { em: a });
    expect(m).toMatchObject({ cavadas: 1, despejadas: 1, carga: 0, modo: 'passeia' });
  });
  it('soltar antes de a concha chegar na areia também espera a cavada', () => {
    const { m, jogar } = novo();
    const a = [-0.8, 0.1];
    jogar(1.5, { em: [-2.2, 1.9] });
    jogar(0.05, { em: a, botao: 'cava' }); jogar(0.05, { em: a });
    expect(m.modo).toBe('vai');
    jogar(0.05, { em: a, botao: 'solta' }); jogar(4.5, { em: a });
    expect(m).toMatchObject({ cavadas: 1, despejadas: 1, carga: 0, modo: 'passeia' });
  });
  it('no golpe, o braço puxa a concha para a cabine, ela fecha e levanta cheia', () => {
    const { m, jogar } = novo();
    const a = [m.x + 1.2, m.z], pino = () => Math.hypot(m.pino.x - m.x, m.pino.z - m.z);
    jogar(1.5, { em: a }); jogar(0.05, { em: a, botao: 'cava' });
    let longe = 0, aberta = 0, baixo = 9;
    for (let k = 0; k < 60 && !(m.modo === 'cava' && m.golpe.fase === 'levanta'); k += 1) { jogar(DT, { em: a }); jogar(DT, { em: a }); longe = Math.max(longe, pino()); aberta = Math.max(aberta, m.vira); baixo = Math.min(baixo, m.alto); }
    jogar(0.8, { em: a });
    expect(longe - pino()).toBeGreaterThan(0.4); // é o braço que puxa, não só a concha que gira
    expect(aberta).toBeGreaterThan(1.2);
    expect(m.vira).toBeLessThan(0.15);
    expect(m.alto).toBeGreaterThan(baixo + 0.4);
    expect(m.carga).toBeGreaterThan(CONCHA.cabe * 0.9);
  });
  it('segurando o esquerdo e dando ré, abre um canal inteiro', () => {
    const { areia, m, jogar } = novo();
    Object.assign(m, { x: 0.6, z: 0, frente: Math.PI / 2, giro: Math.PI / 2 });
    jogar(0.6, { botao: 'cava' });
    const de = m.concha.x;
    jogar(3.5, { botao: 'cava', anda: -1 });
    const ate = m.concha.x;
    jogar(2);
    expect(de - ate).toBeGreaterThan(1.8);
    expect(m.cavadas).toBe(1);
    for (let x = ate + 0.1; x < de - 0.1; x += 0.2) expect(alturaEm(areia, x, m.concha.z)).toBeLessThan(0.66);
  });
  it('dirigindo de qualquer jeito, máquina e concha ficam dentro da caixa', () => {
    const { m, jogar } = novo();
    for (let k = 0; k < 60; k += 1) {
      jogar(0.6, { anda: [1, 1, -1][k % 3], gira: [0, 1, 0, -1, 1][k % 5], botao: k % 4 ? '' : 'cava', em: k % 7 ? null : [Math.sin(k) * 5, Math.cos(k * 2) * 4] });
      expect(Math.abs(m.x)).toBeLessThanOrEqual(MARGEM.x);
      expect(Math.abs(m.z)).toBeLessThanOrEqual(MARGEM.z);
      expect(Math.abs(m.concha.x)).toBeLessThanOrEqual(LARGURA / 2 - 0.23);
      expect(Math.abs(m.concha.z)).toBeLessThanOrEqual(PROFUNDIDADE / 2 - 0.23);
    }
  });
});
