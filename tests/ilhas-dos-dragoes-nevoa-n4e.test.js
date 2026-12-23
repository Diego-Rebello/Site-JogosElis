// N4E — O 3.º farol (45°), a concha, o canto grave, as duas ordens e o caderno (28 entradas).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import {
  acenderFarolAzul, alternarLanternaAzul, anotarCorAzul, atualizarFase4,
  conversarComAgua, dispararCantoGrave,
  gruposLuzesDoNivel, pegarConchaAzul, responderEstalactite, soltarFujaoAzul,
} from '../Games/ilhas-dos-dragoes/alem-fase4.js';
import { textoDaPistaAlem } from '../Games/ilhas-dos-dragoes/alem-fase1.js';
import { rumoDoFarol } from '../Games/ilhas-dos-dragoes/alem-ilhas.js';
import { ABAS_CADERNO, ENTRADAS, ENTRADAS_ORIGINAIS } from '../Games/ilhas-dos-dragoes/dados.js';
import { BURACO_AZUL, CAVERNA_AZUL, POCO_AZUL, buracoAzul } from '../Games/ilhas-dos-dragoes/buraco-azul.js';
import { JARDIM_GIGANTE } from '../Games/ilhas-dos-dragoes/jardim-gigante.js';
import { atualizarFase3 } from '../Games/ilhas-dos-dragoes/alem-fase3.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarFixtureFase4, guiarFilhoteDeBaleia } from './apoio/ilhas-alem.js';

const { ilhaDasPegadas, jardimGigante } = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas(), jardimGigante(), buracoAzul()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N4E — farol, concha, canto grave e fechamento', () => {
  it('o rumo da névoa do Buraco Azul até a ilha do Dragão-Névoa é 45° (< 0,5°)', () => {
    expect(Math.abs(rumoDoFarol('azul') - 45)).toBeLessThan(0.5);
  });

  it('a concha só aparece após o farol, sobrevive a reload e é opcional', () => {
    let e = criarFixtureFase4('farol', { farois: ['pegadas', 'jardim'] });
    expect(pegarConchaAzul(e).estado.alem.presentes.concha).toBeUndefined();
    e = acenderFarolAzul(e).estado;
    expect(e.alem.farois).toContain('azul');
    expect(-CAVERNA_AZUL.y).toBeLessThanOrEqual(30); // alcançável no Passeio (W8/W9)
    e = pegarConchaAzul(e).estado;
    expect(e.alem.presentes.concha).toBe('guardado');
    const rec = carregar(serializar(e)).estado;
    expect(rec.alem.presentes.concha).toBe('guardado');
  });

  it('soltar fujão -> farol -> canto grave conclui a ilha', () => {
    let e = criarFixtureFase4('fujao');
    e = soltarFujaoAzul(e).estado;
    expect(e.alem.ilhas.azul.etapa).toBe('farol');
    e = acenderFarolAzul(e).estado;
    expect(e.alem.ilhas.azul.etapa).toBe('canto');
    const r = dispararCantoGrave(e);
    expect(r.estado.alem.ilhas.azul.etapa).toBe('fim');
    expect(r.eventos.some(ev => ev.tipo === 'ondaCantoMae')).toBe(true);
    expect(r.eventos.some(ev => ev.tipo === 'ondaCantoGrave')).toBe(true);
  });

  it('com os 3 faróis acesos e Fase 5 pronta, promove para tres-rumos e aponta para a Mesa do Mapa', () => {
    const e = criarFixtureFase4('fim', { farois: ['pegadas', 'jardim', 'azul'], jardimEtapa: 'fim' });
    const p = pedacoAlem.promoverParaTresRumosSePronto(e);
    expect(p.alem.etapa).toBe('tres-rumos');
    const pista = textoDaPistaAlem({ ...p, posicao: { x: 1094, y: 3, z: 20, modo: 'chao' } }, 'desafio');
    expect(pista.texto).toMatch(/Mesa do Mapa/i);
  });

  it('aba alem chega a 32 entradas mantendo ENTRADAS_ORIGINAIS = 96', () => {
    expect(ENTRADAS_ORIGINAIS).toHaveLength(96);
    expect(ABAS_CADERNO.find(a => a.id === 'alem')?.total).toBe(32);
    expect(ENTRADAS.filter(e => e.aba === 'alem')).toHaveLength(32);
  });

  it('Jardim e Buraco Azul funcionam nas duas ordens e misturados nos 3 níveis', () => {
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      // Ordem 1: Jardim pronto, começa Buraco Azul
      const o1 = criarFixtureFase4('cores', { nivel, jardimEtapa: 'fim', farois: ['pegadas', 'jardim'], posicao: { x: 1094, y: 3, z: 20, modo: 'chao' } });
      expect(textoDaPistaAlem(o1, nivel).texto).toMatch(/poço azul/i);

      // Ordem 2: Buraco Azul pronto, começa Jardim
      const o2 = {
        ...criarFixtureFase4('fim', { nivel, jardimEtapa: 'danca', jardimFeitos: [], jardimDados: {}, farois: ['pegadas', 'azul'], posicao: { x: 1094, y: 3, z: 20, modo: 'chao' } }),
      };
      o2.alem = { ...o2.alem, daVez: 'jardim' };
      expect(textoDaPistaAlem(o2, nivel).texto).toMatch(/abelha/i);

      // Misturado: começa Jardim, visita Buraco Azul (daVez -> azul), volta ao Jardim (daVez -> jardim)
      let m = criarFixtureFase4('cores', { nivel, jardimEtapa: 'danca', jardimFeitos: [], jardimDados: {}, farois: ['pegadas'] });
      m.alem = { ...m.alem, daVez: 'jardim' };
      m = { ...m, posicao: { ...m.posicao, x: BURACO_AZUL.x, y: 10, z: BURACO_AZUL.z } };
      m = atualizarFase4(m, {}, 0.1).estado;
      expect(m.alem.daVez).toBe('azul');
      m = { ...m, posicao: { ...m.posicao, x: JARDIM_GIGANTE.x, y: 10, z: JARDIM_GIGANTE.z } };
      m = atualizarFase3(m, {}, 0.1).estado;
      // Mantém progresso das duas ilhas sem perder nenhuma
      expect(m.alem.ilhas.azul.etapa).toBe('cores');
      expect(m.alem.ilhas.jardim.etapa).toBe('danca');
    }
  });

  it('robô da Fase 4 inteira salva e carrega em cada etapa sem perder progresso', () => {
    const recarregar = st => carregar(serializar(st)).estado;
    let e = criarFixtureFase4('amigo', { nivel: 'desafio' });
    e = recarregar(conversarComAgua(e).estado);
    expect(e.alem.ilhas.azul.etapa).toBe('cores');

    e = { ...e, posicao: { ...e.posicao, x: POCO_AZUL.x, y: -13, z: POCO_AZUL.z, modo: 'mergulho' } };
    e = recarregar(anotarCorAzul(e, 'vermelho').estado);
    e = { ...e, posicao: { ...e.posicao, y: -29 } };
    e = recarregar(anotarCorAzul(e, 'amarelo').estado);
    e = { ...e, posicao: { ...e.posicao, y: -42 } };
    e = recarregar(anotarCorAzul(e, 'verde').estado);
    expect(e.alem.ilhas.azul.etapa).toBe('caverna');

    e = recarregar(responderEstalactite(e, 'seco').estado);
    expect(e.alem.ilhas.azul.etapa).toBe('luzes');

    e = alternarLanternaAzul(e).estado;
    for (const g of gruposLuzesDoNivel('desafio')) {
      e = { ...e, posicao: { ...e.posicao, x: g.x, y: g.y, z: g.z, modo: 'mergulho' } };
      e = recarregar(atualizarFase4(e, {}, 0.1).estado);
    }
    expect(e.alem.ilhas.azul.etapa).toBe('baleia');

    e = recarregar(guiarFilhoteDeBaleia(pedacoAlem, e).estado);
    expect(e.alem.ilhas.azul.etapa).toBe('fujao');

    e = recarregar(soltarFujaoAzul(e).estado);
    expect(e.alem.ilhas.azul.etapa).toBe('farol');

    e = recarregar(acenderFarolAzul(e).estado);
    expect(e.alem.ilhas.azul.etapa).toBe('canto');
    expect(e.alem.farois).toContain('azul');

    e = recarregar(pegarConchaAzul(e).estado);
    expect(e.alem.presentes.concha).toBe('guardado');

    e = recarregar(dispararCantoGrave(e).estado);
    expect(e.alem.ilhas.azul.etapa).toBe('fim');
    expect(e.alem.presentes.concha).toBe('guardado');
  });
});
