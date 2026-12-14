import { describe, expect, it } from 'vitest';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { ENTRADAS } from '../Games/ilhas-dos-dragoes/dados.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';
import { estrelasQueFaltam, pistaAtual, textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';

// Mitigação da regra dos 100% da Ilha Misteriosa (X2, seção 2.0 da proposta da expansão): quando
// não sobra nenhum ✨, a Coruja aponta as estrelas que faltam, sem contar da ilha nova.

/** As 9 estrelas que faltavam no mundo da Elis em 2026-12-13: a 13 da Floresta e 8 do Céu. */
const FALTAVAM_PARA_ELIS = [13, 82, 83, 84, 85, 86, 96, 97, 99];

function jogoQuaseCompleto(faltam = FALTAVAM_PARA_ELIS, extra = {}) {
  const base = criarEstado({ etapa: 'jogando', idade: 'adulto' });
  const caderno = {};
  for (const e of ENTRADAS) caderno[e.id] = { dia: 3, quadrado: 'D6' };
  const amigos = {};
  for (const id of AMIGOS_IDS) amigos[id] = { etapa: 'amigo', passo: 3, dados: {} };
  const fora = new Set(faltam);
  return {
    ...base,
    nivel: 'desafio',
    progressoTutorial: { andou: true, decolou: true, voou: true, pousouNoCampo: true, falouCoruja: true },
    relogioFeito: true,
    festival: true,
    mirantes: ['ninho', 'lagoa', 'floresta', 'gelo', 'canion', 'vulcao'],
    caderno,
    amigos,
    poderes: ['rajada', 'mergulho', 'canto', 'chama', 'gelo', 'nuvem', 'luz'],
    estrelas: Array.from({ length: 100 }, (_v, i) => i).filter(i => !fora.has(i)),
    relogio: { dia: 21, hora: 10 },
    posicao: { ...base.posicao, x: -18, y: 20, z: 262 },
    ...extra,
  };
}

describe('Ilhas dos Dragões — a Coruja aponta as estrelas que faltam', () => {
  it('com tudo feito menos 9 estrelas, a pista vira “estrelas” e aponta as Ilhas do Céu', () => {
    const e = jogoQuaseCompleto();
    expect(pistaAtual(e, 'D')).toBe('estrelas');

    const falta = estrelasQueFaltam(e);
    expect(falta).toMatchObject({ total: 9, lugar: 'ceu', quantas: 8, onde: 'nas Ilhas do Céu' });

    const desafio = textoDaPista('estrelas', e, 'desafio');
    expect(desafio.texto).toBe('Ainda faltam 9 estrelas! 8 delas estão nas Ilhas do Céu.');
    expect(desafio.texto).not.toMatch(/ilha nova|misteriosa/i);
    expect(desafio.marco).toBeNull();
    expect(desafio.quadrado).toBeNull();

    const aventura = textoDaPista('estrelas', e, 'aventura');
    expect(aventura.texto).toMatch(/^Ainda faltam 9 estrelas! 8 delas estão nas Ilhas do Céu\. Fica a .+ daqui\.$/);
    expect(aventura.marco).toMatchObject({ figura: 'estrela' });

    const passeio = textoDaPista('estrelas', e, 'passeio');
    expect(passeio.guia.y).toBeGreaterThan(100);
  });

  it('frases certas para 1 estrela, todas no mesmo lugar e só uma no lugar com mais', () => {
    expect(textoDaPista('estrelas', jogoQuaseCompleto([13]), 'desafio').texto)
      .toBe('Ainda falta 1 estrela! Ela está na Floresta dos Cogumelos.');
    expect(textoDaPista('estrelas', jogoQuaseCompleto([82, 83]), 'desafio').texto)
      .toBe('Ainda faltam 2 estrelas! Todas estão nas Ilhas do Céu.');
    // empate 1 a 1: vale o lugar mais perto dela (está no Ninho)
    expect(textoDaPista('estrelas', jogoQuaseCompleto([5, 82]), 'desafio').texto)
      .toBe('Ainda faltam 2 estrelas! Uma delas está na Ilha do Ninho.');
  });

  it('enquanto houver ✨ no caderno a pista continua “explorar”; com as 100 estrelas também', () => {
    const comBrilho = jogoQuaseCompleto();
    const caderno = { ...comBrilho.caderno };
    // uma entrada sem requisito, que brilha a qualquer hora
    const solta = ENTRADAS.find(e => e.onde && !['ceu', 'ilha'].includes(e.onde.tipo) && !e.requisito);
    delete caderno[solta.id];
    expect(pistaAtual({ ...comBrilho, caderno }, 'D')).toBe('explorar');

    const completo = jogoQuaseCompleto([]);
    expect(estrelasQueFaltam(completo)).toBeNull();
    expect(pistaAtual(completo, 'D')).toBe('explorar');
  });
});
