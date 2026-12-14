import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('Ilhas dos Dragões — opções de inspeção só em DEV (Etapa A3, seção 2.5 / C1)', () => {
  it('lê location.search e parâmetros de inspeção exclusivamente dentro de import.meta.env.DEV', () => {
    const tela = readFileSync(resolve(RAIZ, 'Games/ilhas-dos-dragoes/tela.js'), 'utf8');
    // Fora do bloco protegido por import.meta.env.DEV só se lê o `?medir` (PLANO-J16-VISUAL, Etapa 0).
    // Ele fica até a Validação V-A no computador da Elis e sai antes da branch j16-visual ir para a main.
    const ocorrenciasSearch = [...tela.matchAll(/location\.search/g)];
    expect(ocorrenciasSearch).toHaveLength(2);

    const idxDev = tela.indexOf('if (import.meta.env.DEV)');
    expect(idxDev).toBeGreaterThan(-1);
    expect(ocorrenciasSearch[0].index).toBeGreaterThan(idxDev);

    const publicado = tela.slice(tela.lastIndexOf('\n', ocorrenciasSearch[1].index));
    expect(publicado.trimStart()).toMatch(/^\} else if \(new URLSearchParams\(window\.location\.search\)\.has\('medir'\)\) \{\n(\s*\/\/.*\n)*\s*opcoesDev\.medir = true;\n\}/);

    // window.__cena também só pode estar dentro de import.meta.env.DEV
    const idxCena = tela.indexOf('window.__cena');
    expect(idxCena).toBeGreaterThan(-1);
    const antes = tela.slice(Math.max(0, idxCena - 80), idxCena);
    expect(antes).toContain('import.meta.env.DEV');
  });
});
