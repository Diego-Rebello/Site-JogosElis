import { describe, expect, it } from 'vitest';
import { MAPA, NO_PARQUE } from '../rael/passeio-na-cidade/mapa.js';
import {
  DURACAO_ACHOU_ESCONDE,
  DURACAO_ESCONDER_METADE,
  DURACAO_SURPRESA_ESCONDE,
  OPACIDADE_ESCURO_ESCONDE,
  falaEscondeCerto,
  falaEscondeErrado,
} from '../rael/passeio-na-cidade/parque/esconde.js';
import { obterBrincadeira } from '../rael/passeio-na-cidade/parque/registro.js';
import { avancarPasseio, criarPasseio } from '../rael/passeio-na-cidade/jogo.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';
import '../rael/passeio-na-cidade/missoes.js';

describe('Passeio na Cidade — Esconde-esconde (Etapa D4)', () => {
  it('não repete o esconderijo em duas rodadas seguidas e ordena 1..4 da esquerda para a direita', () => {
    const def = obterBrincadeira('esconde');
    expect(def.falaPedido()).toBe('O dino se escondeu! Onde ele está?');
    expect(def.falaFim()).toBe('Você achou o dino três vezes!');

    for (let semente = 1; semente <= 40; semente += 1) {
      const b = def.criar('medio', geradorComSemente(semente));
      expect(b.sequencia).toHaveLength(3);
      expect(b.sequencia[1]).not.toBe(b.sequencia[0]);
      expect(b.sequencia[2]).not.toBe(b.sequencia[1]);
      expect(b.esconderijos.map(e => e.id)).toEqual([
        'esconderijo-arbusto', 'esconderijo-escorregador', 'esconderijo-casinha', 'esconderijo-arvore',
      ]);
      expect(b.esconderijos.map(e => e.lugar)).toEqual([
        'atrás do arbusto', 'no escorregador', 'na casinha', 'atrás da árvore',
      ]);
      expect(b.esconderijos.map(e => e.icone)).toEqual(['🌿', '🛝', '🏠', '🌳']);
      expect(b.esconderijos.map(e => e.tecla)).toEqual(['1', '2', '3', '4']);
    }
  });

  it('escurece até 60% em 0,4 s, troca de lugar no meio e clareia em 0,4 s', () => {
    const def = obterBrincadeira('esconde');
    let b = def.criar('curto', geradorComSemente(7));
    expect(b.fase).toBe('escondendo');
    expect(b.escuro).toBe(0);

    b = def.avancar(b, DURACAO_ESCONDER_METADE * 0.5, {}).b;
    expect(b.escuro).toBeCloseTo(OPACIDADE_ESCURO_ESCONDE * 0.5, 4);

    b = def.avancar(b, DURACAO_ESCONDER_METADE * 0.5, {}).b;
    expect(b.trocouPosicao).toBe(true);
    expect(b.escuro).toBeCloseTo(OPACIDADE_ESCURO_ESCONDE, 4);

    b = def.avancar(b, DURACAO_ESCONDER_METADE * 0.5, {}).b;
    expect(b.escuro).toBeCloseTo(OPACIDADE_ESCURO_ESCONDE * 0.5, 4);

    b = def.avancar(b, DURACAO_ESCONDER_METADE * 0.6, {}).b;
    expect(b.fase).toBe('procurando');
    expect(b.escuro).toBe(0);
  });

  it('errar solta surpresa por 1,2 s, liga raboForte no 2º erro e usa falas do Apêndice A.4', () => {
    const def = obterBrincadeira('esconde');
    let b = def.criar('curto', geradorComSemente(3), { parado: true });
    expect(b.fase).toBe('procurando');
    const errada = b.esconderijos.find(e => e.id !== b.esconderijoId);

    const erro1 = def.avancar(b, 1 / 30, { tocou: errada.tecla });
    b = erro1.b;
    expect(b.errosRodada).toBe(1);
    expect(b.raboForte).toBe(false);
    expect(b.surpresa).toMatchObject({ esconderijoId: errada.id, duracao: DURACAO_SURPRESA_ESCONDE });
    expect(['sapo.svg', 'borboleta.svg', 'passarinho.svg']).toContain(b.surpresa.arquivo);
    expect(falaEscondeErrado(b.surpresa.texto)).toBe(`Não está aqui! Olha, ${b.surpresa.texto}!`);

    // Após 1,2 s a surpresa some.
    b = def.avancar(b, DURACAO_SURPRESA_ESCONDE + 0.05, {}).b;
    expect(b.surpresa).toBeNull();

    // Segundo erro na rodada liga raboForte (ajuda).
    const erro2 = def.avancar(b, 1 / 30, { tocou: errada.id });
    b = erro2.b;
    expect(b.errosRodada).toBe(2);
    expect(b.raboForte).toBe(true);
  });

  it('completa 3 rodadas e conclui o passeio no parque', () => {
    let estado = criarPasseio({
      nivel: 'curto',
      modo: 'parque',
      sortear: geradorComSemente(11),
      missoes: [{ tipo: 'pulos', brincadeira: 'esconde', preparada: true }],
    });
    expect(estado.brincadeira.nome).toBe('esconde');

    const achados = [];
    for (let i = 0; i < 1200 && !estado.concluido; i += 1) {
      const br = estado.brincadeira;
      let tocou = null;
      if (br?.nome === 'esconde' && br.fase === 'procurando') {
        tocou = br.esconderijoId;
      } else if (br?.nome === 'lanche' && br.ativo && !br.animacao) {
        const p = br.pedido.find(x => (br.restante?.[x.tipo] || 0) > 0);
        const f = p ? br.frutas.find(x => !x.pega && x.tipo === p.tipo) : null;
        if (f) tocou = f.id;
      } else if (br?.nome === 'pulos' && br.ativo && !br.pulo && br.proximo) {
        tocou = `bloco-${br.proximo}`;
      }
      const passo = avancarPasseio(estado, 1 / 30, { tocou }, MAPA);
      estado = passo.estado;
      for (const ev of passo.eventos) {
        if (ev.tipo === 'brincadeiraPasso' && ev.nome === 'esconde' && ev.certo) {
          achados.push(falaEscondeCerto(ev.lugar));
        }
      }
    }
    expect(estado.concluido).toBe(true);
    expect(estado.feitos.esconde).toBe(3);
    expect(achados).toHaveLength(3);
    for (const fala of achados) expect(fala).toMatch(/^Achou! O dino estava /);
    expect(DURACAO_ACHOU_ESCONDE).toBe(1.2);
    expect(NO_PARQUE).toBe('parque');
  });
});
