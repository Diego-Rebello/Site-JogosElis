// N1A — a metade rasgada: abertura, pista, cartão, aba “Além da Névoa” e 3 entradas.
import { existsSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { abrirAlemSeNaHora, criarEstadoAlem, diaAbreAposFesta } from '../Games/ilhas-dos-dragoes/alem-base.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { contagens } from '../Games/ilhas-dos-dragoes/caderno.js';
import { ABAS_CADERNO, ENTRADAS, ENTRADAS_ORIGINAIS, ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { jogoCompleto } from '../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { conversarComCoruja, dormirNoNinho, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { listaDePedidos } from '../Games/ilhas-dos-dragoes/parte3.js';
import { ORDEM_PISTAS, pistaAtual, textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const ler = arq => readFileSync(new URL(`../${arq}`, import.meta.url), 'utf8');

beforeEach(() => {
  definirAlem(pedacoAlem);
});
afterEach(() => {
  definirAlem(null);
});

describe('N1A — caderno e entradas (3.11)', () => {
  it('ENTRADAS_ORIGINAIS continua com 96 e jogoCompleto segue verdadeiro', () => {
    expect(ENTRADAS_ORIGINAIS).toHaveLength(96);
    expect(ENTRADAS).toHaveLength(181);
    expect(ABAS_CADERNO.find(a => a.id === 'alem')).toEqual({
      id: 'alem',
      titulo: 'Além da Névoa',
      rotuloConta: 'Além da Névoa',
      total: 32,
    });
    const base = criarFixtureAlem({ alem: criarEstadoAlem() });
    expect(jogoCompleto(base)).toBe(true);
    expect(contagens(base).total).toBe(96);
    expect(contagens(base).totalMaximo).toBe(96);
    expect(contagens(base).porAba.alem).toEqual({ tem: 0, total: 32 });
    expect(contagens(base).porIlha.alem).toEqual({ tem: 0, total: 32 });
  });

  it('a lista de pedidos dos filhotes continua com 25 entradas na mesma ordem', () => {
    const lista = listaDePedidos();
    expect(lista).toHaveLength(25);
    expect(lista.every(id => ENTRADAS_ORIGINAIS.some(e => e.id === id))).toBe(true);
  });

  it('as 3 entradas novas usam ilha "alem" e onde "historia"', () => {
    for (const id of ['nevoa-do-mar', 'a-passagem', 'o-acampamento']) {
      const e = ENTRADA_POR_ID[id];
      expect(e.aba).toBe('alem');
      expect(e.ilha).toBe('alem');
      expect(e.onde).toEqual({ tipo: 'historia' });
      expect(e.fase).toBe('D');
    }
  });
});

describe('N1A — abertura (3.4 e V6)', () => {
  it('sem a Parte 3 no fim, nada abre e não há pista', () => {
    const base = criarFixtureAlem({ alem: criarEstadoAlem() });
    const antesDoFim = {
      ...base,
      relogio: { dia: 60, hora: 9 },
      ilhaNova: { ...base.ilhaNova, parte3: { ...base.ilhaNova.parte3, etapa: 'escola' } },
    };
    expect(abrirAlemSeNaHora(antesDoFim).abriu).toBe(false);
    expect(ORDEM_PISTAS.indexOf('alem')).toBe(ORDEM_PISTAS.indexOf('casas') - 1);
    expect(pistaAtual(antesDoFim)).not.toBe('alem');
  });

  it('festa às 23 h do dia 30 abre no dia 31 às 6 h; festa às 2 h do dia 31 abre no dia 31 às 6 h (V6)', () => {
    expect(diaAbreAposFesta({ dia: 30, hora: 23 })).toBe(31);
    expect(diaAbreAposFesta({ dia: 31, hora: 2 })).toBe(31);
    expect(diaAbreAposFesta({ dia: 31, hora: 5.9 })).toBe(31);
    expect(diaAbreAposFesta({ dia: 31, hora: 6 })).toBe(32);
  });

  it('abre jogando e abre dormindo, uma vez só', () => {
    const base = criarFixtureAlem({
      alem: { ...criarEstadoAlem(), diaAbre: 51 },
    });
    const noite = { ...base, relogio: { dia: 50, hora: 23 } };
    const dormiu = dormirNoNinho(noite);
    expect(dormiu.abriuAlem).toBe(true);
    expect(dormiu.estado.alem.aberta).toBe(true);
    expect(dormiu.estado.alem.etapa).toBe('chamado');
    expect(dormiu.estado.relogio).toEqual({ dia: 51, hora: 6 });

    // Segunda vez não reabre
    expect(abrirAlemSeNaHora(dormiu.estado).abriu).toBe(false);

    // Abre jogando às 6 h
    const quase = { ...base, relogio: { dia: 51, hora: 5.99 } };
    const jogou = passo(quase, {}, 1);
    expect(jogou.estado.alem.aberta).toBe(true);
    expect(jogou.eventos.some(ev => ev.tipo === 'alemAbriu')).toBe(true);
  });

  it('salvo que já estava no fim antes desta versão abre na manhã seguinte', () => {
    const bruto = criarFixtureAlem({ alem: criarEstadoAlem() });
    bruto.relogio = { dia: 51, hora: 6 };
    const migrado = carregar(serializar(bruto)).estado;
    expect(migrado.alem.diaAbre).toBe(51);
    const abriu = abrirAlemSeNaHora(migrado);
    expect(abriu.abriu).toBe(true);
    expect(abriu.estado.alem.etapa).toBe('chamado');
  });
});

describe('N1A — pistas, cartão e ativos', () => {
  it('na folha 1, em acampamento ou depois, a pista não é mais alem', () => {
    const base = criarFixtureAlem({ alem: criarAlem('chamado'), posicao: { x: 0, z: 250 } });
    expect(pistaAtual(base)).toBe('alem');
    const concluida = pedacoAlem.concluirFolhaRasgada(base).estado;
    expect(concluida.alem.etapa).toBe('passagem');
    expect(pistaAtual(concluida)).toBe('alem');
    expect(textoDaPista('alem', concluida, 'desafio')).toMatchObject({ quadrado: 'H5', texto: expect.stringContaining('parede branca') });
    expect(textoDaPista('alem', concluida, 'passeio').guia).toBeTruthy();

    const depois = criarFixtureAlem({ alem: criarAlem('acampamento'), posicao: { x: 0, z: 250 } });
    expect(pistaAtual(depois)).not.toBe('alem');

    const naFolha2 = criarFixtureAlem({ alem: criarAlem('acampamento'), posicao: { x: 1094, z: 20 } });
    expect(pistaAtual(naFolha2)).toBe('alem');
  });

  it('sem o pedaço, a Coruja conversa como hoje', () => {
    definirAlem(null);
    const base = criarFixtureAlem({ alem: criarAlem('chamado') });
    expect(() => conversarComCoruja(base)).not.toThrow();
    expect(textoDaPista('alem', base, 'desafio').texto).toContain('Coruja');
  });

  it('as 3 figuras estão em public/figuras/dragoes e o CSS usa #eef4f6', () => {
    for (const nome of ['nevoa', 'barraca', 'pegada']) {
      expect(existsSync(new URL(`../public/figuras/dragoes/${nome}.svg`, import.meta.url))).toBe(true);
    }
    const css = ler('Games/ilhas-dos-dragoes/ilhas-dos-dragoes.css');
    expect(css).toContain('background: #eef4f6');
    expect(css).toContain('.cortina-nevoa');
    expect(css).toContain('.rasgada__mapas');
    expect(pedacoAlem.COR_NEVOA.branco.toString(16)).toBe('eef4f6');
  });
});
