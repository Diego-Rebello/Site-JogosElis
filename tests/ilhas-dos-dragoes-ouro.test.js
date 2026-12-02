import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { espalharMundo } from '../Games/ilhas-dos-dragoes/espalhamento.js';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arred = v => Math.round(v * 100) / 100;

function resumir(lista) {
  const porTipo = new Map();
  for (const item of lista) {
    if (!porTipo.has(item.tipo)) porTipo.set(item.tipo, []);
    porTipo.get(item.tipo).push(item);
  }
  const out = {};
  for (const tipo of [...porTipo.keys()].sort()) {
    const itens = porTipo.get(tipo);
    out[tipo] = {
      total: itens.length,
      primeiros: itens.slice(0, 3).map(it => ({
        x: arred(it.x),
        y: arred(it.y),
        z: arred(it.z),
        giro: arred(it.giro),
        escala: arred(it.escala),
      })),
    };
  }
  return out;
}

describe('Ilhas dos Dragões — teste de ouro (Etapa A2 / B2, seção 3.9)', () => {
  it('mantém congeladas as contagens e posições do espalhamento, corais e algas', () => {
    const ouro = JSON.parse(readFileSync(resolve(RAIZ, 'tests/fixtures/ilhas-dos-dragoes-ouro.json'), 'utf8'));
    const { porIlha, corais, algas } = espalharMundo();

    const atual = {
      espalhamento: Object.fromEntries(
        Object.entries(porIlha).map(([id, lista]) => [id, resumir(lista)]),
      ),
      corais: resumir(corais),
      algas: resumir(algas),
      estrelas: ESTRELAS_DO_MUNDO.map(e => ({
        indice: e.indice,
        x: arred(e.x),
        y: arred(e.y),
        z: arred(e.z),
        lugar: e.lugar,
        tipo: e.tipo,
        submersa: e.submersa,
      })),
    };

    expect(atual).toEqual(ouro);
  });
});
