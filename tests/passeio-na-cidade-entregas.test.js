import { describe, expect, it } from 'vitest';
import {
  avancarPasseio,
  criarPasseio,
  missaoAtualDe,
  rotaAteAlvo,
} from '../rael/passeio-na-cidade/jogo.js';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { falaDaMissao, falaDeAcerto, falaDeErro } from '../rael/passeio-na-cidade/missoes.js';
import { MAX_ITENS_NO_CARRO } from '../rael/passeio-na-cidade/missoes/levar.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

function rodarAte(estadoInicial, parar, maxPassos = 4000) {
  let estado = estadoInicial;
  const eventos = [];
  for (let i = 0; i < maxPassos && !parar(estado); i += 1) {
    const rota = rotaAteAlvo(estado, MAPA);
    const passo = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA);
    estado = passo.estado;
    eventos.push(...passo.eventos);
  }
  return { estado, eventos };
}

describe('Passeio na Cidade — entregas de loja (Etapa C3, seção 1.4)', () => {
  it('produz falas exatas do Apêndice A.3 e preserva falas do balão (P17) e da polícia (B3)', () => {
    expect(falaDaMissao({ tipo: 'levar', origem: 'loja', item: 'pizza', numero: 2 }))
      .toBe('Leve a pizza para a casa número dois!');
    expect(falaDaMissao({ tipo: 'levar', origem: 'loja', item: 'pao', numero: 1 }))
      .toBe('Leve o pão para a casa número um!');
    expect(falaDaMissao({ tipo: 'levar', origem: 'loja', item: 'frutas', numero: 5 }))
      .toBe('Leve as frutas para a casa número cinco!');
    expect(falaDaMissao({ tipo: 'levar', origem: 'loja', item: 'bolo', numero: 3 }))
      .toBe('Leve o bolo para a casa número três!');

    expect(falaDeAcerto({ tipo: 'levar', origem: 'loja', item: 'pizza', numero: 2 }))
      .toBe('Entregou a pizza! Que delícia!');
    expect(falaDeErro(
      { tipo: 'levar', origem: 'loja', item: 'bolo', numero: 3 },
      { tipo: 'casa', numero: 4 },
    )).toBe('Essa é a casa número quatro. Procura a casa número três!');

    // Regressão P17 (balão) e B3 (polícia devolvendo bolo)
    expect(falaDaMissao({ tipo: 'levar', item: 'balao', cor: 'azul', numero: 3 }))
      .toBe('Leve o balão azul para a casa número três!');
    expect(falaAcertoPolicia()).toBe('Devolveu o bolo! Muito bem, polícia!');
    function falaAcertoPolicia() {
      return falaDeAcerto({ tipo: 'levar', item: 'bolo', numero: 3 });
    }
  });

  it('robô completa loja -> entrega com todos os 4 itens e 5 casas em 20 sementes sem repetir a última casa', () => {
    const itensEntregues = new Set();
    const casasEntregues = new Set();
    let ultimaCasa = null;

    for (let semente = 1; semente <= 20; semente += 1) {
      let estado = criarPasseio({
        nivel: 'curto',
        missoes: [
          { tipo: 'loja' },
          { tipo: 'levar', origem: 'loja' },
          { tipo: 'garagem' },
        ],
        sortear: geradorComSemente(semente * 7919 + 13),
        historico: ultimaCasa ? { entrega: [ultimaCasa] } : {},
      });

      // Parte 1: vai até a loja e coloca o item no bagageiro
      const lojaRes = rodarAte(estado, e => e.indiceMissao > 0);
      estado = lojaRes.estado;
      expect(estado.indiceMissao).toBe(1);
      expect(estado.itens).toHaveLength(1);
      const item = estado.itens[0];

      // Parte 2: entrega na casa sorteada (sem repetir a última)
      const entregaMissao = missaoAtualDe(estado);
      expect(entregaMissao.tipo).toBe('levar');
      expect(entregaMissao.origem).toBe('loja');
      expect(entregaMissao.item).toBe(item);
      expect(entregaMissao.lugar.id).not.toBe(ultimaCasa);
      ultimaCasa = entregaMissao.lugar.id;

      const entregaRes = rodarAte(estado, e => e.indiceMissao > 1);
      estado = entregaRes.estado;
      expect(estado.indiceMissao).toBe(2);
      expect(estado.itens).toEqual([]);
      expect(estado.feitos.entregas).toBe(1);
      expect(estado.feitos.casas).toContain(entregaMissao.numero);
      expect(entregaRes.eventos.some(
        e => e.tipo === 'itemEntregue' && e.item === item && e.casa === entregaMissao.numero,
      )).toBe(true);

      itensEntregues.add(item);
      casasEntregues.add(entregaMissao.numero);
    }

    expect(itensEntregues).toEqual(new Set(['bolo', 'pizza', 'pao', 'frutas']));
    expect(casasEntregues).toEqual(new Set([1, 2, 3, 4, 5]));
  });

  it('limita o bagageiro a no máximo 2 itens no carro (seção 1.6)', () => {
    expect(MAX_ITENS_NO_CARRO).toBe(2);
    let estado = criarPasseio({
      nivel: 'curto',
      missoes: [{ tipo: 'loja' }, { tipo: 'loja' }, { tipo: 'loja' }, { tipo: 'garagem' }],
      sortear: geradorComSemente(5),
    });
    const res = rodarAte(estado, e => e.indiceMissao >= 3);
    expect(res.estado.itens.length).toBeLessThanOrEqual(2);
  });
});
