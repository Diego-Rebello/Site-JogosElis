import { describe, expect, it } from 'vitest';
import {
  obterConfiguracoes,
  obterProgresso,
  registrarPartida,
  zerarProgresso,
} from '../shared/progresso.js';
import {
  estrelasDoPassaporte,
  zerarSalvo,
} from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';

function criarStorageFake() {
  const dados = new Map();
  return {
    getItem: k => (dados.has(k) ? dados.get(k) : null),
    setItem: (k, v) => { dados.set(k, String(v)); },
    removeItem: k => { dados.delete(k); },
  };
}

describe('Ilhas dos Dragões — passaporte e integração com o site (Etapa A7)', () => {
  it('calcula 0 antes de chocar, 1 ao chocar, 2 com 4 amigos e 3 no Festival (D10)', () => {
    const inicial = criarEstado({ etapa: 'inicio' });
    expect(estrelasDoPassaporte(inicial)).toBe(0);

    const chocou = criarEstado({ etapa: 'jogando' });
    expect(estrelasDoPassaporte(chocou)).toBe(1);

    const com3 = {
      ...chocou,
      amigos: {
        folha: { etapa: 'amigo' },
        brasa: { etapa: 'amigo' },
        gelo: { etapa: 'amigo' },
      },
    };
    expect(estrelasDoPassaporte(com3)).toBe(1);

    const com4 = {
      ...com3,
      amigos: { ...com3.amigos, agua: { etapa: 'amigo' } },
    };
    expect(estrelasDoPassaporte(com4)).toBe(2);

    const festival = { ...com4, festival: true };
    expect(estrelasDoPassaporte(festival)).toBe(3);
  });

  it('configurações padrão trazem Ilhas dos Dragões em aventura e registrarPartida atualiza melhorEstrelas', () => {
    const storage = criarStorageFake();
    expect(obterConfiguracoes(storage).niveis['ilhas-dos-dragoes']).toBe('aventura');

    // Simula a regra da sessão: 1 chamada na primeira descoberta e nova chamada só se subir estrelas
    registrarPartida('ilhas-dos-dragoes', { estrelas: 1 }, storage);
    let prog = obterProgresso(storage);
    expect(prog['ilhas-dos-dragoes'].partidas).toBe(1);
    expect(prog['ilhas-dos-dragoes'].melhorEstrelas).toBe(1);

    registrarPartida('ilhas-dos-dragoes', { estrelas: 2 }, storage);
    prog = obterProgresso(storage);
    expect(prog['ilhas-dos-dragoes'].partidas).toBe(2);
    expect(prog['ilhas-dos-dragoes'].melhorEstrelas).toBe(2);

    zerarProgresso(storage);
    zerarSalvo(storage);
    expect(obterProgresso(storage)).toEqual({});
  });
});
