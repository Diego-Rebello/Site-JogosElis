// Parte 4, Etapa 4K: depois do fim, os 47 pedidos de passeio, 24/24 no caderno e robô do chamado ao cartão.
import {
  afterEach, beforeEach, describe, expect, it,
} from 'vitest';
import { DONOS_DAS_CASAS, IDS_DAS_CASAS } from '../Games/ilhas-dos-dragoes/casas-base.js';
import * as pedaco from '../Games/ilhas-dos-dragoes/casas.js';
import { definirCasas } from '../Games/ilhas-dos-dragoes/casas-ponte.js';
import { ENTRADA_POR_ID, ENTRADAS, ENTRADAS_ORIGINAIS } from '../Games/ilhas-dos-dragoes/dados.js';
import * as pedacoExpansao from '../Games/ilhas-dos-dragoes/expansao.js';
import { definirExpansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import {
  PEDIDOS_DAS_CASAS, listaDePedidos, listaDePedidosDasCasas, listaDePedidosDoAlem, pedidoDoDia, pontoDoPasseio,
} from '../Games/ilhas-dos-dragoes/parte3.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarCasas, criarFixtureParte4 } from './apoio/ilhas-parte4.js';

const recarregar = e => carregar(serializar(e)).estado;

beforeEach(() => {
  definirCasas(pedaco);
  definirExpansao(pedacoExpansao);
});
afterEach(() => {
  definirCasas(null);
  definirExpansao(null);
});

describe('4K — caderno e os 47 pedidos de passeio', () => {
  it('24 de 24 na aba “As Sete Casas”; 96, 29 e 32 intactas; total 181', () => {
    expect(ENTRADAS_ORIGINAIS).toHaveLength(96);
    expect(ENTRADAS.filter(e => e.aba === 'misteriosa')).toHaveLength(29);
    expect(ENTRADAS.filter(e => e.aba === 'alem')).toHaveLength(32);
    expect(ENTRADAS.filter(e => e.aba === 'casas')).toHaveLength(24);
    expect(ENTRADAS).toHaveLength(181);
    for (const id of IDS_DAS_CASAS) expect(ENTRADA_POR_ID[id]).toBeTruthy();
  });

  it('os 40 pedidos de antes ficam intactos e os 7 novos só entram depois do fim', () => {
    expect(listaDePedidos()).toHaveLength(25);
    expect(listaDePedidosDoAlem()).toHaveLength(15);
    expect(listaDePedidosDasCasas()).toHaveLength(7);
    const antes = criarFixtureParte4({ casas: criarCasas('casas', { luzes: ['brasa'] }) });
    for (let d = 71; d < 100; d += 1) {
      const p = pedidoDoDia(antes, d);
      if (p) expect(PEDIDOS_DAS_CASAS).not.toContain(p.entrada);
    }
    const fim = criarFixtureParte4({
      casas: criarCasas('fim', {
        luzes: [...DONOS_DAS_CASAS],
        casa: Object.fromEntries(DONOS_DAS_CASAS.map(id => [id, { etapa: 'pronta', feitos: [], dados: {} }])),
        constelacao: { nome: 'Sete Luzes', linhas: [[0, 1]] },
      }),
    });
    const comCaderno = { ...fim, caderno: { ...fim.caderno, ...Object.fromEntries(IDS_DAS_CASAS.map(id => [id, { dia: 75, quadrado: 'D6' }])) } };
    const vistosCasas = new Set();
    for (let d = 71; d < 130; d += 1) {
      const p = pedidoDoDia(comCaderno, d);
      if (p && PEDIDOS_DAS_CASAS.includes(p.entrada)) {
        vistosCasas.add(p.entrada);
        expect(pontoDoPasseio(p.entrada, { x: 0, y: 10, z: 0 })).toBeTruthy();
      }
    }
    expect(vistosCasas.size).toBe(7);
  });
});

describe('4K — robô completo do chamado ao cartão nos 3 níveis', () => {
  it.each(['passeio', 'aventura', 'desafio'])('%s: joga as 7 casas e a constelação, salvando em cada passo', (nivel) => {
    let e = criarFixtureParte4({ nivel, relogio: { hora: 22 } });
    e = recarregar(pedaco.concluirDesenhos(e).estado);
    expect(e.casas.etapa).toBe('casas');
    for (const id of ['brasa', 'gelo', 'folha', 'agua', 'nuvem', 'cristal', 'lua']) {
      e = { ...e, casas: { ...e.casas, casa: { ...e.casas.casa, [id]: { etapa: 'brinquedo', feitos: [], dados: {} } } } };
      e = recarregar(pedaco.concluirBrinquedo(e, id).estado);
      e = { ...e, casas: { ...e.casas, casa: { ...e.casas.casa, [id]: { ...e.casas.casa[id], etapa: 'luz' } } } };
      e = recarregar(pedaco.acenderLuz(e, id).estado);
      e = recarregar(pedaco.concluirCrescer(e, id).estado);
      expect(pedaco.jaCresceu(e, id)).toBe(true);
    }
    expect(e.casas.etapa).toBe('luzes');
    e = recarregar(pedaco.concluirConstelacao(e, { nome: 'Céu da Elis', linhas: [[0, 1], [1, 2], [2, 3]] }).estado);
    expect(e.casas.etapa).toBe('fim');
    for (const id of IDS_DAS_CASAS) expect(e.caderno[id], id).toBeTruthy();
    // Refazer constelação na luneta funciona
    const pLua = pedaco.pontoDaCasa('lua', pedaco.PECAS.lua.luneta.x, pedaco.PECAS.lua.luneta.z);
    const pertoLua = { ...e, posicao: { ...e.posicao, x: pLua.x, y: pedaco.CASAS.lua.piso, z: pLua.z, modo: 'chao' } };
    expect(pedaco.acaoDasCasas(pertoLua)?.tipo).toBe('casas-refazer-constelacao');
    const refeita = pedaco.concluirConstelacao(pertoLua, { nome: 'Nova Asa', linhas: [[0, 6]] }).estado;
    expect(refeita.casas.constelacao.nome).toBe('Nova Asa');
  });
});
