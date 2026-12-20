import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { definirExpansao, expansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import { passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PASTA_JOGO = resolve(RAIZ, 'Games/ilhas-dos-dragoes');

function extrairImportsEstaticos(codigo) {
  const caminhos = [];
  const regex = /(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"](\.[^'"]+)['"]/g;
  let m;
  while ((m = regex.exec(codigo)) !== null) {
    // Ignora import() dinâmico (ex.: import('./expansao.js') na ponte).
    const antes = codigo.slice(Math.max(0, m.index - 20), m.index);
    if (antes.endsWith('import(')) continue;
    caminhos.push(m[1]);
  }
  return caminhos;
}

function coletarGrafoEstatico(entradaAbs) {
  const visitados = new Set();
  const fila = [entradaAbs];
  while (fila.length > 0) {
    const atual = fila.pop();
    if (visitados.has(atual)) continue;
    visitados.add(atual);
    const codigo = readFileSync(atual, 'utf8');
    for (const rel of extrairImportsEstaticos(codigo)) {
      if (!rel.endsWith('.js')) continue;
      const prox = resolve(dirname(atual), rel);
      if (!visitados.has(prox)) fila.push(prox);
    }
  }
  return [...visitados].map(p => relative(PASTA_JOGO, p).replace(/\\/g, '/'));
}

beforeEach(() => {
  definirExpansao(null);
  definirIlhasExtras([]);
});

afterEach(() => {
  definirExpansao(null);
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 2A: expansão em separado', () => {
  it('nenhum arquivo da expansão é alcançável por import estático a partir da entrada do jogo', () => {
    const html = readFileSync(resolve(PASTA_JOGO, 'index.html'), 'utf8');
    const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]);
    expect(scripts).toContain('./tela.js');

    const alcancaveis = new Set();
    for (const src of scripts) {
      const entrada = src.startsWith('/') ? resolve(RAIZ, 'public', src.slice(1)) : resolve(PASTA_JOGO, src);
      for (const arq of coletarGrafoEstatico(entrada)) {
        alcancaveis.add(arq);
      }
    }

    const proibidos = [
      'expansao.js',
      'ilha-nova.js',
      'ilha-misteriosa.js',
      'companhia.js',
      'cena/ilha-nova.js',
      'cena/pecas-ilha.js',
      'ilha-parte2.js',
      'parte2.js',
      'parte2-telas.js',
      'cena/ilha-parte2.js',
      'cena/pecas-parte2.js',
    ];
    for (const arq of proibidos) {
      expect(alcancaveis.has(arq), `${arq} não pode entrar no bundle principal`).toBe(false);
    }
    expect(alcancaveis.has('expansao-ponte.js')).toBe(true);
    expect(alcancaveis.has('ilha-nova-base.js')).toBe(true);
  });

  it('com a ponte devolvendo null, 600 passos de passo() com a ilha aberta não quebram e não mudam ilhaNova', () => {
    expect(expansao()).toBeNull();
    const base = JSON.parse(readFileSync(resolve(RAIZ, 'tests/fixtures/ilhas-salvo-completo-v1.json'), 'utf8'));
    base.versao = 2;
    base.ilhaNova = {
      aberta: true,
      dia: 20,
      fase: 3,
      capitulo: 4,
      etapa: 'esperar',
      dados: { esperarVisto: true, ovosProntos: ['agua'] },
      bercario: { x: -257.2, z: 417.1 },
      filhotes: {
        brasa: { nome: 'Fagulha', dia: 20 },
        nuvem: { nome: 'Garoa', dia: 20 },
        folha: { nome: 'Broto', dia: 21 },
      },
      terra: [{ x: -290.7, z: 399.2 }],
      mudas: [{ tipo: 'coqueiro', x: -252.3, z: 413.6 }],
      ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
      parte2: {
        capitulo: 4,
        etapa: 'viveiro',
        feitos: [],
        marcas: [],
        dados: { teste: 1 },
        recife: [],
        medidas: [],
        ninho: null,
      },
    };
    base.caderno['erupcao-no-mar'] = { dia: 20, quadrado: 'C7' };

    const resCarregar = carregar(JSON.stringify(base));
    expect(resCarregar.ok).toBe(true);
    expect(resCarregar.estado.ilhaNova).toEqual(base.ilhaNova);
    expect(resCarregar.estado.caderno['erupcao-no-mar']).toEqual({ dia: 20, quadrado: 'C7' });

    const ilhaInicial = structuredClone(resCarregar.estado.ilhaNova);
    let est = resCarregar.estado;
    for (let i = 0; i < 600; i += 1) {
      const entrada = i % 120 < 60 ? { frente: true } : { frente: true, esquerda: true };
      const r = passo(est, entrada, 1 / 30, { temposMira: new Map() });
      est = r.estado;
    }
    expect(est.ilhaNova).toEqual(ilhaInicial);
  });

  it('o normalizador raso valida os tipos de topo e preserva o salvo sem o pedaço', () => {
    const base = JSON.parse(readFileSync(resolve(RAIZ, 'tests/fixtures/ilhas-salvo-completo-v1.json'), 'utf8'));
    base.versao = 2;
    base.ilhaNova = {
      aberta: true,
      dia: 25,
      fase: 2,
      capitulo: 3,
      etapa: 'sementes',
      dados: { sementes: { vento: true, agua: false } },
      bercario: { x: -257.2, z: 417.1 },
      filhotes: { brasa: { nome: 'Fagulha', dia: 21 } },
      terra: [{ x: -290.7, z: 399.2 }],
      mudas: [],
      ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
      parte2: {
        capitulo: null,
        etapa: null,
        feitos: [],
        marcas: [],
        dados: {},
        recife: [],
        medidas: [],
        ninho: null,
      },
    };

    const res = carregar(JSON.stringify(base));
    expect(res.ok).toBe(true);
    const reserializado = JSON.parse(serializar(res.estado));
    expect(reserializado.ilhaNova).toEqual(base.ilhaNova);

    base.ilhaNova.fase = 99;
    base.ilhaNova.capitulo = -3;
    const clamped = carregar(JSON.stringify(base));
    expect(clamped.estado.ilhaNova.fase).toBe(3);
    expect(clamped.estado.ilhaNova.capitulo).toBe(0);
  });
});
