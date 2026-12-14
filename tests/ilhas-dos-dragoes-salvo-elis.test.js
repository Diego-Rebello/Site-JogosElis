import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { jogoCompleto } from '../Games/ilhas-dos-dragoes/ilha-nova.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

const CAMINHO_ELIS = process.env.ILHAS_SALVO_ELIS;

afterEach(() => {
  definirIlhasExtras([]);
});

describe.skipIf(!CAMINHO_ELIS)('Ilhas dos Dragões — mundo real da Elis (local, X15)', () => {
  it('abre sem erros, tem 91 estrelas (jogoCompleto = false até somar 9) e migra v1 → v2 sem perdas', () => {
    const bruto = readFileSync(CAMINHO_ELIS, 'utf8');
    const original = JSON.parse(bruto);
    const res = carregar(bruto);

    expect(res.ok).toBe(true);
    expect(jogoCompleto(res.estado)).toBe(false);

    const atuais = new Set(res.estado.estrelas);
    const faltantes = ESTRELAS_DO_MUNDO
      .map(e => e.indice)
      .filter(idx => !atuais.has(idx));
    expect(faltantes).toHaveLength(9);

    const comTodas = {
      ...res.estado,
      estrelas: [...res.estado.estrelas, ...faltantes].sort((a, b) => a - b),
    };
    expect(jogoCompleto(comTodas)).toBe(true);

    const migrado = JSON.parse(serializar(res.estado));
    expect(migrado.versao).toBe(2);
    const camposHoje = [
      'criadoEm', 'nivel', 'dragao', 'posicao', 'relogio', 'caderno',
      'estrelas', 'mapa', 'mirantes', 'alfinete', 'amigos', 'poderes',
      'poderEscolhido', 'lua', 'segredos', 'festival', 'relogioFeito',
      'progressoTutorial', 'tempoDeJogo', 'estrelasDoPassaporte', 'opcoes',
    ];
    for (const campo of camposHoje) {
      if (campo in original) {
        expect(migrado[campo]).toEqual(original[campo]);
      }
    }
  });
});
