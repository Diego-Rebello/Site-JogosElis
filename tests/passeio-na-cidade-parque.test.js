import { describe, expect, it } from 'vitest';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import '../rael/passeio-na-cidade/missoes.js';
import { listarBrincadeiras, obterBrincadeira } from '../rael/passeio-na-cidade/parque/registro.js';
import {
  DURACAO_FESTA_DINO,
  DURACAO_PULO_DINO,
  falaDePuloErrado,
  falaDoPulo,
} from '../rael/passeio-na-cidade/parque/pulos.js';

describe('Passeio na Cidade — brincadeiras do parque e pulos (Etapa A3)', () => {
  it('registra pulos seguindo o contrato da seção 2.3', () => {
    const nomes = listarBrincadeiras().map(b => b.nome);
    expect(nomes).toContain('pulos');
    const def = obterBrincadeira('pulos');
    expect(def.estacao).toBe('pulos');
    expect(typeof def.criar).toBe('function');
    expect(typeof def.avancar).toBe('function');
    expect(typeof def.concluida).toBe('function');
    expect(typeof def.falaPedido).toBe('function');
    expect(typeof def.botoes).toBe('function');
    expect(typeof def.tocaveis).toBe('function');
  });

  it('pulos: cria rodadas por nível, gera botões DOM, tocáveis e falaPedido', () => {
    const def = obterBrincadeira('pulos');
    const curto = def.criar('curto');
    expect(curto).toMatchObject({ nome: 'pulos', ativo: true, quantidade: 3, proximo: 1, emCima: 0 });
    expect(def.botoes(curto)).toHaveLength(3);
    expect(def.botoes(curto)[0]).toEqual({ id: 'bloco-1', numero: 1, figura: null, tecla: '1' });
    expect(def.tocaveis(curto)).toEqual(['bloco-1', 'bloco-2', 'bloco-3', 'bloco-4', 'bloco-5']);
    expect(def.falaPedido(curto)).toBe('Ajude o dino a pular! Toque no bloco número um.');
    expect(def.concluida(curto)).toBe(false);

    const medio = def.criar('medio');
    expect(medio.quantidade).toBe(5);
    expect(def.botoes(medio)).toHaveLength(5);
  });

  it('pulos: avança sequência, emite puloCerto/puloErrado e conclui após festa', () => {
    const def = obterBrincadeira('pulos');
    let b = def.criar('curto');

    const erro = def.avancar(b, 1 / 30, { tocou: 'bloco-3' }, MAPA);
    expect(erro.eventos).toEqual([{ tipo: 'puloErrado', numero: 3, esperado: 1 }]);
    expect(erro.b.emCima).toBe(0);

    for (let n = 1; n <= 3; n += 1) {
      let res = def.avancar(b, 1 / 30, { tocou: `bloco-${n}` }, MAPA);
      expect(res.eventos).toContainEqual({ tipo: 'puloComecou', numero: n });
      expect(res.b.pulo.duracao).toBe(DURACAO_PULO_DINO);
      b = res.b;
      for (let q = 0; q < 27; q += 1) {
        res = def.avancar(b, 1 / 30, {}, MAPA);
        b = res.b;
      }
      expect(b.emCima).toBe(n);
    }

    expect(b.pulo).toMatchObject({ festa: true, duracao: DURACAO_FESTA_DINO });
    let eventosFim = [];
    for (let q = 0; q < 40 && !def.concluida(b); q += 1) {
      const res = def.avancar(b, 1 / 30, {}, MAPA);
      b = res.b;
      eventosFim.push(...res.eventos);
    }
    expect(def.concluida(b)).toBe(true);
    expect(b.ativo).toBe(false);
    expect(eventosFim).toContainEqual({ tipo: 'pulosCompletos', quantidade: 3 });
  });

  it('pulos livre permite pular para qualquer bloco sem festa e sem erro', () => {
    const def = obterBrincadeira('pulos');
    let b = def.criar('livre');
    const inicio = def.avancar(b, 1 / 30, { tocou: 'bloco-4' }, MAPA);
    expect(inicio.eventos).toEqual([{ tipo: 'puloComecou', numero: 4 }]);
    b = inicio.b;
    for (let q = 0; q < 27; q += 1) {
      b = def.avancar(b, 1 / 30, {}, MAPA).b;
    }
    expect(b.emCima).toBe(4);
    expect(b.pulo).toBeNull();
    expect(def.concluida(b)).toBe(false);
  });

  it('falas auxiliares do pulo conferem com o Apêndice A', () => {
    expect(falaDoPulo(2)).toBe('Dois!');
    expect(falaDePuloErrado(4, 3)).toBe('Esse é o quatro. Agora é o três!');
  });
});
