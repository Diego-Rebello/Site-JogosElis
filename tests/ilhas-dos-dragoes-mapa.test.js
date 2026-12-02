import { describe, expect, it } from 'vitest';
import {
  BYTES_NEVOA,
  alternarAlfinete,
  ativarMirante,
  criarNevoaVazia,
  deBase64,
  estaVisto,
  explorar,
  paraBase64,
  podeAtivarMirante,
  revelarIlha,
} from '../Games/ilhas-dos-dragoes/mapa.js';
import { ILHAS, LUGARES, alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';

describe('Ilhas dos Dragões — mapa, névoa, mirantes e alfinete (Etapa A6)', () => {
  it('faz ida e volta exata da base64 de 128 bytes', () => {
    const original = criarNevoaVazia();
    for (let i = 0; i < BYTES_NEVOA; i += 1) {
      original[i] = (i * 37 + 13) & 255;
    }
    const texto = paraBase64(original);
    const volta = deBase64(texto);
    expect(volta).toEqual(original);
  });

  it('explorar marca apenas células a até 90 m e ignora acima de 200 m de altura', () => {
    const { bits, mudou } = explorar(criarNevoaVazia(), 25, 225, 15);
    expect(mudou).toBe(true);
    expect(estaVisto(bits, 25, 225)).toBe(true);
    expect(estaVisto(bits, 85, 225)).toBe(true);
    expect(estaVisto(bits, 150, 225)).toBe(false);

    const alto = explorar(criarNevoaVazia(), 25, 225, 210);
    expect(alto.mudou).toBe(false);
    expect(estaVisto(alto.bits, 25, 225)).toBe(false);
  });

  it('mirante ativa a 10 m do topo e não ativa a 11 m; pousado ativa a 12 m da base', () => {
    const mirante = LUGARES.find(l => l.id === 'mirante-ninho');
    const topoY = Math.max(0, alturaDoTerreno(mirante.x, mirante.z)) + 13;

    expect(podeAtivarMirante({ x: mirante.x, y: topoY + 10, z: mirante.z, modo: 'voo' }, mirante)).toBe(true);
    expect(podeAtivarMirante({ x: mirante.x, y: topoY + 11, z: mirante.z, modo: 'voo' }, mirante)).toBe(false);
    expect(podeAtivarMirante({ x: mirante.x + 12, y: topoY - 13, z: mirante.z, modo: 'chao' }, mirante)).toBe(true);
    expect(podeAtivarMirante({ x: mirante.x + 13, y: topoY - 13, z: mirante.z, modo: 'chao' }, mirante)).toBe(false);
  });

  it('revelarIlha cobre o raio * 1,2 e ativarMirante calcula 3 vistas', () => {
    const floresta = ILHAS.find(i => i.id === 'floresta');
    const bits = revelarIlha(criarNevoaVazia(), 'floresta');
    expect(estaVisto(bits, floresta.x, floresta.z)).toBe(true);
    expect(estaVisto(bits, floresta.x + floresta.raio * 1.1, floresta.z)).toBe(true);

    const e0 = criarEstado({ etapa: 'jogando' });
    const res = ativarMirante(e0, 'ninho');
    expect(res.novo).toBe(true);
    expect(res.estado.mirantes).toContain('ninho');
    expect(res.vistas).toHaveLength(3);

    const p = alternarAlfinete(res.estado, { x: 100, z: 200 });
    expect(p.alfinete).toEqual({ x: 100, z: 200 });
    expect(alternarAlfinete(p, { x: 110, z: 210 }).alfinete).toBeNull();
  });
});
