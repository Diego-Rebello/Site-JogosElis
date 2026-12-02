import { describe, expect, it } from 'vitest';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { deveCrescer } from '../Games/ilhas-dos-dragoes/caderno.js';
import { ENTRADAS } from '../Games/ilhas-dos-dragoes/dados.js';
import {
  concluirFestival,
  criarEstado,
  executarAcaoE,
  iniciarFestival,
  passo,
  podeIniciarFestival,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { LUGARES } from '../Games/ilhas-dos-dragoes/mundo.js';
import { pistaAtual } from '../Games/ilhas-dos-dragoes/pistas.js';
import { estrelasDoPassaporte } from '../Games/ilhas-dos-dragoes/salvar.js';

const NINHO = LUGARES.find(l => l.id === 'ninho');

function amigosCompletos(qtd = 7) {
  const mapa = {};
  for (let i = 0; i < qtd; i += 1) {
    mapa[AMIGOS_IDS[i]] = { etapa: 'amigo', passo: 3, dados: {} };
  }
  return mapa;
}

describe('Ilhas dos Dragões — Adulto e Festival dos Dragões (Etapa D2, seções 1.5, 1.14, D5, D10)', () => {
  it('promove de jovem para adulto apenas com 4 amigos e 40 descobertas (D5)', () => {
    const caderno39 = Object.fromEntries(ENTRADAS.slice(0, 39).map(e => [e.id, { dia: 2, quadrado: 'D6' }]));
    const quase = {
      ...criarEstado({ etapa: 'jogando', idade: 'jovem' }),
      amigos: amigosCompletos(4),
      caderno: caderno39,
    };
    expect(deveCrescer(quase)).toBeNull();

    const tresAmigos40 = {
      ...criarEstado({ etapa: 'jogando', idade: 'jovem' }),
      amigos: amigosCompletos(3),
      caderno: Object.fromEntries(ENTRADAS.slice(0, 40).map(e => [e.id, { dia: 2, quadrado: 'D6' }])),
    };
    expect(deveCrescer(tresAmigos40)).toBeNull();

    const pronto = {
      ...tresAmigos40,
      amigos: amigosCompletos(4),
    };
    expect(deveCrescer(pronto)).toBe('adulto');
  });

  it('Festival só começa com os 7 amigos e à noite (seção 1.14 / D2)', () => {
    const com6Noite = {
      ...criarEstado({ etapa: 'jogando', idade: 'jovem', x: NINHO.x, z: NINHO.z, modo: 'chao' }),
      amigos: amigosCompletos(6),
      relogio: { dia: 5, hora: 21 },
    };
    expect(podeIniciarFestival(com6Noite)).toBe(false);

    const com7Dia = {
      ...com6Noite,
      amigos: amigosCompletos(7),
      relogio: { dia: 5, hora: 14 },
    };
    expect(podeIniciarFestival(com7Dia)).toBe(false);

    const com7Noite21 = { ...com7Dia, relogio: { dia: 5, hora: 21 } };
    const com7Madrugada = { ...com7Dia, relogio: { dia: 6, hora: 2 } };
    expect(podeIniciarFestival(com7Noite21)).toBe(true);
    expect(podeIniciarFestival(com7Madrugada)).toBe(true);

    const acao = executarAcaoE(com7Noite21).acao;
    expect(acao?.tipo).toBe('festival');
  });

  it('pistaAtual aponta festival com 7 amigos e volta para explorar após concluir (A.3 / D2)', () => {
    const e = {
      ...criarEstado({ etapa: 'jogando', idade: 'jovem' }),
      progressoTutorial: {
        andou: true, decolou: true, voou: true, pousouNoCampo: true, falouCoruja: true,
      },
      relogioFeito: true,
      mirantes: ['ninho'],
      caderno: {
        ...criarEstado({ etapa: 'jogando' }).caderno,
        'corrente-de-ar': { dia: 2, quadrado: 'D4' },
      },
      amigos: amigosCompletos(7),
      relogio: { dia: 6, hora: 15 },
    };
    expect(pistaAtual(e, 'D')).toBe('festival');

    const rPasso = passo(e, {}, 0.1);
    expect(rPasso.eventos.some(ev => ev.tipo === 'conviteFestival')).toBe(true);

    const fim = concluirFestival(rPasso.estado, { faseAtual: 'D' }).estado;
    expect(pistaAtual(fim, 'D')).toBe('explorar');
  });

  it('concluirFestival (inclusive ao pular com Esc) promove a adulto e dá 3 estrelas no passaporte (D10 / D2)', () => {
    const base = {
      ...criarEstado({ etapa: 'jogando', idade: 'jovem', x: NINHO.x, z: NINHO.z, modo: 'chao' }),
      amigos: amigosCompletos(7),
      relogio: { dia: 7, hora: 22 },
    };
    expect(estrelasDoPassaporte(base)).toBe(2);

    const ini = iniciarFestival(base);
    expect(ini.estado.festivalEmCurso).toBe(true);

    const fim = concluirFestival(ini.estado);
    expect(fim.estado.festival).toBe(true);
    expect(fim.estado.festivalEmCurso).toBe(false);
    expect(fim.estado.dragao.idade).toBe('adulto');
    expect(fim.eventos.some(ev => ev.tipo === 'crescer' && ev.idade === 'adulto')).toBe(true);
    expect(fim.eventos.some(ev => ev.tipo === 'partida' && ev.estrelas === 3)).toBe(true);
    expect(estrelasDoPassaporte(fim.estado)).toBe(3);
  });
});
