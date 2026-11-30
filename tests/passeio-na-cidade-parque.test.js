import { describe, expect, it } from 'vitest';
import { criarPasseio } from '../rael/passeio-na-cidade/jogo.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import '../rael/passeio-na-cidade/missoes.js';
import { listarBrincadeiras, obterBrincadeira, sortearDaBrincadeira } from '../rael/passeio-na-cidade/parque/registro.js';
import {
  DURACAO_FESTA_DINO,
  DURACAO_PULO_DINO,
  falaDePuloErrado,
  falaDoPulo,
} from '../rael/passeio-na-cidade/parque/pulos.js';
import {
  ROTACAO_DINO_ESTACAO,
  calcularPoseDino,
} from '../rael/passeio-na-cidade/animacoes.js';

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

  // Revisão da Fase A: as brincadeiras da Fase D sorteiam rodadas; com a mesma semente do
  // passeio (`?semente=`, testes) elas têm de sair iguais, sem `Math.random` dentro do jogo.
  it('a brincadeira usa a semente do passeio: mesma semente, mesmos números', () => {
    const a = criarPasseio({ nivel: 'medio', sortear: geradorComSemente(42) });
    const b = criarPasseio({ nivel: 'medio', sortear: geradorComSemente(42) });
    const c = criarPasseio({ nivel: 'medio', sortear: geradorComSemente(43) });
    expect(a.semente).toBe(b.semente);
    expect(a.semente).not.toBe(c.semente);
    const indice = a.missoes.findIndex(m => m.tipo === 'pulos');
    const sa = sortearDaBrincadeira(a, indice);
    const sb = sortearDaBrincadeira(b, indice);
    const numerosA = [sa(), sa(), sa()];
    expect([sb(), sb(), sb()]).toEqual(numerosA);
    expect(sortearDaBrincadeira(a, indice + 1)()).not.toBe(numerosA[0]);
  });
});

describe('Passeio na Cidade — Dino 2.0 (Etapa D1, seção 1.5)', () => {
  it('parado, o dino fica 3/4 de frente em todas as estações (nunca de costas)', () => {
    for (const [estacao, rot] of Object.entries(ROTACAO_DINO_ESTACAO)) {
      const pose = calcularPoseDino({ parado: true, estacao, tempo: 0 });
      expect(pose.rotacaoY).toBe(rot);
      expect(Math.cos(pose.rotacaoY)).toBeGreaterThan(0.8);
    }
  });

  it('respira (±2%), balança o rabo (±0,15 rad) e pisca a cada 3 s por 0,16 s', () => {
    const escalas = [];
    const rabos = [];
    for (let t = 0; t <= 4; t += 0.05) {
      const p = calcularPoseDino({ parado: true, tempo: t });
      escalas.push(p.escalaY);
      rabos.push(p.raboY);
    }
    expect(Math.max(...escalas)).toBeCloseTo(1.02, 2);
    expect(Math.min(...escalas)).toBeCloseTo(0.98, 2);
    expect(Math.max(...rabos)).toBeCloseTo(0.15, 2);
    expect(Math.min(...rabos)).toBeCloseTo(-0.15, 2);

    expect(calcularPoseDino({ parado: true, tempo: 0.08 }).olhoScaleY).toBeCloseTo(0.15, 2);
    expect(calcularPoseDino({ parado: true, tempo: 0.2 }).olhoScaleY).toBe(1);
    expect(calcularPoseDino({ parado: true, tempo: 3.08 }).olhoScaleY).toBeCloseTo(0.15, 2);
  });

  it('vira para o destino só durante o pulo e abre a boca na festa', () => {
    const de = { x: 14.4, y: 0.2, z: 21.8 };
    const para = { x: 12, y: 0.9, z: 22.5 };
    const meio = calcularPoseDino({ parado: false, de, para, tPulo: 0.45, estacao: 'pulos' });
    expect(meio.alturaSalto).toBeGreaterThan(0);
    expect(meio.rotacaoY).toBeCloseTo(Math.atan2(de.x - para.x, de.z - para.z), 5);
    expect(meio.boca).toBe(0);

    const festa = calcularPoseDino({ parado: false, de: para, para, tPulo: 0.3, festa: true, estacao: 'pulos' });
    expect(festa.boca).toBe(1);
    expect(festa.rotacaoY).toBe(ROTACAO_DINO_ESTACAO.pulos);
  });
});

