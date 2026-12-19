import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('Ilhas dos Dragões — opções de inspeção só em DEV (Etapa A3, seção 2.5 / C1)', () => {
  it('lê location.search e parâmetros de inspeção exclusivamente dentro de import.meta.env.DEV', () => {
    const tela = readFileSync(resolve(RAIZ, 'Games/ilhas-dos-dragoes/tela.js'), 'utf8');
    // O jogo publicado não lê nenhuma opção do endereço: o `?medir` saiu do ar em 2026-12-19.
    const ocorrenciasSearch = [...tela.matchAll(/location\.search/g)];
    expect(ocorrenciasSearch).toHaveLength(1);

    const idxDev = tela.indexOf('if (import.meta.env.DEV)');
    expect(idxDev).toBeGreaterThan(-1);
    expect(ocorrenciasSearch[0].index).toBeGreaterThan(idxDev);

    const fimDoDev = tela.indexOf('\n}\n', idxDev);
    expect(ocorrenciasSearch[0].index).toBeLessThan(fimDoDev);

    // window.__cena também só pode estar dentro de import.meta.env.DEV
    const idxCena = tela.indexOf('window.__cena');
    expect(idxCena).toBeGreaterThan(-1);
    const antes = tela.slice(Math.max(0, idxCena - 80), idxCena);
    expect(antes).toContain('import.meta.env.DEV');
  });
});
