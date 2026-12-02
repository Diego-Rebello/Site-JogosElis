import { describe, expect, it } from 'vitest';
import {
  CORES_PADRAO,
  PALETA_CORES,
  confirmarNomeECores,
  criarEstado,
  escolherCores,
  irParaNivel,
  irParaOvo,
  normalizarNome,
  tocarOvo,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { PISTAS_TUTORIAL } from '../Games/ilhas-dos-dragoes/falas.js';

describe('Ilhas dos Dragões — começo, ovo, nome e cores (Etapa A4, seção 1.15 e A.1–A.2)', () => {
  it('E três vezes choca o ovo; a 2.ª vez só racha', () => {
    let e = irParaOvo(irParaNivel(criarEstado()));
    expect(e.etapa).toBe('ovo');
    expect(e.toquesOvo).toBe(0);

    const t1 = tocarOvo(e);
    expect(t1.rachou).toBe(false);
    expect(t1.chocou).toBe(false);
    expect(t1.estado.toquesOvo).toBe(1);
    expect(t1.estado.etapa).toBe('ovo');

    const t2 = tocarOvo(t1.estado);
    expect(t2.rachou).toBe(true);
    expect(t2.chocou).toBe(false);
    expect(t2.estado.toquesOvo).toBe(2);
    expect(t2.estado.etapa).toBe('ovo');

    const t3 = tocarOvo(t2.estado);
    expect(t3.chocou).toBe(true);
    expect(t3.estado.toquesOvo).toBe(3);
    expect(t3.estado.etapa).toBe('nome');
    expect(t3.estado.descobertas).toContain('faisca');
  });

  it('nome vazio ou só com espaços vira "Faísca"', () => {
    expect(normalizarNome('')).toBe('Faísca');
    expect(normalizarNome('    ')).toBe('Faísca');
    expect(normalizarNome('\t\n  ')).toBe('Faísca');
    expect(normalizarNome(undefined)).toBe('Faísca');
  });

  it('corta o nome em 12 letras sem quebrar letras acentuadas', () => {
    const entrada = 'ÁguiaDouradá123';
    const resultado = normalizarNome(entrada);
    expect(Array.from(resultado)).toHaveLength(12);
    expect(resultado).toBe('ÁguiaDouradá');

    const comEmoji = 'Faísca🐉Dragão';
    const cortado = normalizarNome(comEmoji);
    expect(Array.from(cortado)).toHaveLength(12);
    expect(cortado).toBe('Faísca🐉Dragã');
  });

  it('aceita apenas cores presentes na PALETA_CORES', () => {
    const e0 = criarEstado();
    const corValida = PALETA_CORES[3];
    const e1 = escolherCores(e0, {
      corpo: corValida,
      barriga: 0x123456, // fora da paleta
      asa: 0xdeadbe, // fora da paleta
    });
    expect(e1.dragao.cores.corpo).toBe(corValida);
    expect(e1.dragao.cores.barriga).toBe(CORES_PADRAO.barriga);
    expect(e1.dragao.cores.asa).toBe(CORES_PADRAO.asa);
  });

  it('a primeira pista depois de confirmar o nome é a "andar" (Apêndice A.3)', () => {
    let e = irParaOvo(irParaNivel(criarEstado()));
    e = tocarOvo(tocarOvo(tocarOvo(e).estado).estado).estado;
    const res = confirmarNomeECores(e, {
      nome: 'Coral',
      cores: { corpo: PALETA_CORES[6], barriga: PALETA_CORES[8], asa: PALETA_CORES[5] },
    });
    expect(res.estado.etapa).toBe('jogando');
    expect(res.estado.dragao.nome).toBe('Coral');
    expect(res.estado.pistaAtual).toBe('andar');
    expect(res.estado.pistaTexto).toBe(PISTAS_TUTORIAL.andar);
    expect(res.eventos).toEqual([{ tipo: 'pista', id: 'andar' }]);
  });
});
