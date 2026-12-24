import { describe, expect, it } from 'vitest';
import { BACIA, FUNDO, LAGO, NIVEL, criarAreia, depositar, escorrer, volumeTotal } from '../rael/escavadeira/areia.js';
import { aguaEm, correr, criarAgua, volumeDeAgua } from '../rael/escavadeira/agua.js';
import { criarMaquina, mover } from '../rael/escavadeira/maquina.js';

const DT = 1 / 60;
function novo() {
  const areia = criarAreia(), agua = criarAgua(areia), m = criarMaquina();
  const jogar = (segundos, mando = {}) => {
    for (let t = 0; t < segundos; t += DT) {
      mover(m, areia, mando, DT, v => depositar(areia, m.concha.x, m.concha.z, v));
      escorrer(areia);
      correr(agua, areia, DT);
    }
  };
  /** Só a água e a areia, até o barco poder boiar (ou desistir). */
  const ateBoiar = (limite) => {
    let t = 0;
    for (; t < limite && aguaEm(agua, BACIA.x, BACIA.z).fundura < 0.055; t += DT) { escorrer(areia); correr(agua, areia, DT); }
    return t;
  };
  return { areia, agua, m, jogar, ateBoiar };
}

describe('Escavadeira: a água', () => {
  it('fica quieta no laguinho enquanto ninguém cava', () => {
    const { agua, jogar } = novo();
    const antes = volumeDeAgua(agua);
    jogar(8);
    expect(volumeDeAgua(agua)).toBeLessThan(antes * 1.03);
    expect(Math.abs(aguaEm(agua, LAGO.x, LAGO.z).nivel - LAGO.nivel)).toBeLessThan(0.025);
    expect(aguaEm(agua, BACIA.x, BACIA.z).fundura).toBe(0);
  });
  it('dando ré com o botão de cavar apertado, do barquinho ao lago, a água corre até a bacia e não inunda a caixa', () => {
    const { areia, agua, m, jogar, ateBoiar } = novo();
    const rumo = Math.atan2(BACIA.x - LAGO.x, BACIA.z - LAGO.z), s = Math.sin(rumo), c = Math.cos(rumo);
    Object.assign(m, { x: BACIA.x - s * 2, z: BACIA.z - c * 2, frente: rumo, giro: rumo });
    jogar(0.5, { cava: true });
    jogar(7.2, { cava: true, anda: -1 }); // até encostar na beirada, atrás do lago
    jogar(1, { cava: true, mira: true, x: LAGO.x + s * 0.5, z: LAGO.z + c * 0.5 }); // e o braço puxa até a água
    const areiaAntes = volumeTotal(areia) + m.carga;
    expect(ateBoiar(30)).toBeLessThan(28);
    expect(volumeTotal(areia) + m.carga).toBeCloseTo(areiaAntes, 2);
    let nivel = 0, fundo = 9;
    for (let k = 0; k < agua.d.length; k += 1) if (agua.d[k] > 0.02 && !agua.guarda[k]) nivel = Math.max(nivel, agua.chao[k] + agua.d[k]);
    for (const h of areia.h) fundo = Math.min(fundo, h);
    expect(nivel).toBeLessThan(NIVEL + 0.03);
    expect(fundo).toBeGreaterThanOrEqual(FUNDO - 0.03);
  });
  it('cavando de frente, a esteira passa por cima do canal sem tampar', () => {
    const { m, jogar, ateBoiar } = novo();
    const rumo = Math.atan2(BACIA.x - LAGO.x, BACIA.z - LAGO.z), s = Math.sin(rumo), c = Math.cos(rumo);
    Object.assign(m, { x: BACIA.x + s * 0.6, z: BACIA.z + c * 0.6, frente: rumo + Math.PI, giro: rumo + Math.PI, r: 1 });
    jogar(9, { cava: true, anda: 1 });
    expect(ateBoiar(30)).toBeLessThan(28);
  });
});
