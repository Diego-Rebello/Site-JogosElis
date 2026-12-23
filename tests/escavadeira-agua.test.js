import { describe, expect, it } from 'vitest';
import { BACIA, FUNDO, LAGO, NIVEL, criarAreia, depositar, escorrer, volumeTotal } from '../rael/escavadeira/areia.js';
import { aguaEm, correr, criarAgua, volumeDeAgua } from '../rael/escavadeira/agua.js';
import { criarMaquina, mover } from '../rael/escavadeira/maquina.js';

const DT = 1 / 60;
/** Joga com o "mouse" e devolve tudo; os grãos caem na hora embaixo da concha. */
function jogar() {
  const areia = criarAreia(), agua = criarAgua(areia), m = criarMaquina();
  const levar = (x, z, apertado, segundos) => {
    for (let t = 0; t < segundos; t += DT) {
      mover(m, areia, { x, z, apertado }, DT, v => depositar(areia, m.concha.x, m.concha.z, v));
      escorrer(areia);
      correr(agua, areia, DT);
    }
  };
  return { areia, agua, m, levar };
}

describe('Escavadeira: a água', () => {
  it('fica quieta no laguinho enquanto ninguém cava', () => {
    const { agua, levar } = jogar();
    const antes = volumeDeAgua(agua);
    levar(0.5, 0.5, false, 8);
    expect(volumeDeAgua(agua)).toBeLessThan(antes * 1.03);
    expect(Math.abs(aguaEm(agua, LAGO.x, LAGO.z).nivel - LAGO.nivel)).toBeLessThan(0.025);
    expect(aguaEm(agua, BACIA.x, BACIA.z).fundura).toBe(0);
  });
  it('corre por um canal até a bacia do barquinho e não inunda a caixa', () => {
    const { areia, agua, m, levar } = jogar();
    const passos = 50;
    for (let i = 0; i <= passos; i += 1) {
      const t = i / passos;
      levar(LAGO.x + (BACIA.x - LAGO.x) * t, LAGO.z + (BACIA.z - LAGO.z) * t, true, 0.22);
    }
    const areiaAntes = volumeTotal(areia) + m.carga;
    levar(0, 2, false, 25);
    expect(volumeTotal(areia) + m.carga).toBeCloseTo(areiaAntes, 2);
    expect(aguaEm(agua, BACIA.x, BACIA.z).fundura).toBeGreaterThan(0.08);
    for (let k = 0; k < agua.d.length; k += 1) if (agua.d[k] > 0.02) expect(agua.chao[k] + agua.d[k]).toBeLessThan(NIVEL + 0.03);
    expect(Math.min(...areia.h)).toBeGreaterThanOrEqual(FUNDO - 0.03);
  });
});
