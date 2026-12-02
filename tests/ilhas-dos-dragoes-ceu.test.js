import { describe, expect, it } from 'vitest';
import { ILHAS } from '../Games/ilhas-dos-dragoes/mundo.js';
import {
  DURACAO_HORA_DIA,
  climaDoDia,
  estadoClima,
  estrelaCadenteNoInstante,
} from '../Games/ilhas-dos-dragoes/tempo.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { podeDescobrir } from '../Games/ilhas-dos-dragoes/caderno.js';

describe('Ilhas dos Dragões — clima determinístico, arco-íris e estrelas cadentes (Etapa B3)', () => {
  it('escolhe deterministicamente 1 ilha e janela de chuva entre 10h e 16h, com arco-íris 1 min depois', () => {
    const c1 = climaDoDia(1);
    const c1Bis = climaDoDia(1);
    expect(c1).toEqual(c1Bis);
    expect(ILHAS.map(i => i.id)).toContain(c1.ilhaChuva);
    expect(c1.inicioChuva).toBeGreaterThanOrEqual(10);
    expect(c1.fimChuva).toBeLessThanOrEqual(16);
    expect(c1.inicioArcoIris).toBeCloseTo(c1.fimChuva + 60 / DURACAO_HORA_DIA, 6);

    const duranteChuva = estadoClima({ dia: 1, hora: c1.inicioChuva + 0.01 });
    expect(duranteChuva.chovendo).toBe(true);
    expect(duranteChuva.arcoIris).toBe(false);

    const duranteArco = estadoClima({ dia: 1, hora: c1.inicioArcoIris + 0.01 });
    expect(duranteArco.chovendo).toBe(false);
    expect(duranteArco.arcoIris).toBe(true);
  });

  it('gera estrelas cadentes apenas à noite de forma determinística pelo dia e hora (intervalos de 70 a 110 s)', () => {
    expect(estrelaCadenteNoInstante({ dia: 2, hora: 14 }).ativa).toBe(false);

    const achadas = [];
    for (let s = 0; s < 300; s += 1) {
      const hora = 19 + s / 30;
      const e = estrelaCadenteNoInstante({ dia: 2, hora: hora >= 24 ? hora - 24 : hora });
      if (e.ativa && (achadas.length === 0 || s - achadas[achadas.length - 1] > 10)) {
        achadas.push(s);
      }
    }
    expect(achadas.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < achadas.length; i += 1) {
      const dt = achadas[i] - achadas[i - 1];
      expect(dt).toBeGreaterThanOrEqual(70);
      expect(dt).toBeLessThanOrEqual(110);
    }

    const amostraHora = 19 + achadas[0] / 30;
    expect(estrelaCadenteNoInstante({ dia: 2, hora: amostraHora })).toEqual(
      estrelaCadenteNoInstante({ dia: 2, hora: amostraHora }),
    );
  });

  it('permite descobrir nuvem-de-chuva, arco-iris e estrela-cadente quando ativos e na mira', () => {
    const entNuvem = ENTRADA_POR_ID['nuvem-de-chuva'];
    expect(podeDescobrir(entNuvem, {
      posDragao: { x: 10, y: 20, z: 250 },
      posCamera: { x: 10, y: 20, z: 250 },
      dirCamera: { x: 0, y: 0.7, z: 0 },
      direcoesCeu: { posChuva: { x: 0, y: 68, z: 250 } },
    }, 0.85)).toBe(true);
    expect(podeDescobrir(entNuvem, {
      posDragao: { x: 200, y: 20, z: 250 },
      dirCamera: { x: 0, y: 0.7, z: 0 },
      direcoesCeu: { posChuva: { x: 0, y: 68, z: 250 } },
    }, 0.85)).toBe(false);

    const entArco = ENTRADA_POR_ID['arco-iris'];
    expect(podeDescobrir(entArco, {
      dirCamera: { x: 0, y: 0.3, z: 1 },
      direcoesCeu: { 'arco-iris': { x: 0, y: 0.3, z: 1 } },
    }, 0.85)).toBe(true);

    const entCadente = ENTRADA_POR_ID['estrela-cadente'];
    expect(podeDescobrir(entCadente, {
      hora: 21,
      dirCamera: { x: 0.4, y: 0.5, z: -0.7 },
      direcoesCeu: { 'estrela-cadente': { x: 0.4, y: 0.5, z: -0.7 } },
    }, 0.85)).toBe(true);
    expect(podeDescobrir(entCadente, {
      hora: 12,
      dirCamera: { x: 0.4, y: 0.5, z: -0.7 },
      direcoesCeu: { 'estrela-cadente': { x: 0.4, y: 0.5, z: -0.7 } },
    }, 0.85)).toBe(false);
  });
});
