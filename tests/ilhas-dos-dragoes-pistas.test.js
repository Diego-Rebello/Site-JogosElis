import { describe, expect, it } from 'vitest';
import {
  ORDEM_PISTAS,
  avancarRelogioDeSol,
  criarEstadoRelogio,
  iniciarRelogioDeSol,
  pistaAtual,
  rumoEntre,
  textoDaPista,
  verificarMarcoRelogio,
} from '../Games/ilhas-dos-dragoes/pistas.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';

describe('Ilhas dos Dragões — pistas da Coruja e Relógio de Sol (Etapa A6)', () => {
  it('segue a ordem exata do Apêndice A.3 e troca automaticamente ao concluir cada passo', () => {
    expect(ORDEM_PISTAS).toEqual([
      'andar', 'decolar', 'voar', 'pousar', 'coruja', 'relogio', 'crescer',
      'mirante-ninho', 'folha', 'brasa', 'agua', 'gelo', 'cristal',
      'corrente', 'nuvem', 'festival', 'alem', 'casas', 'ilha', 'estrelas', 'explorar',
    ]);

    let e = criarEstado({ etapa: 'jogando' });
    expect(pistaAtual(e)).toBe('andar');

    e = { ...e, progressoTutorial: { ...e.progressoTutorial, andou: true } };
    expect(pistaAtual(e)).toBe('decolar');

    e = { ...e, progressoTutorial: { ...e.progressoTutorial, decolou: true } };
    expect(pistaAtual(e)).toBe('voar');

    e = { ...e, progressoTutorial: { ...e.progressoTutorial, voou: true } };
    expect(pistaAtual(e)).toBe('pousar');

    e = { ...e, progressoTutorial: { ...e.progressoTutorial, pousouNoCampo: true } };
    expect(pistaAtual(e)).toBe('coruja');

    e = { ...e, progressoTutorial: { ...e.progressoTutorial, falouCoruja: true } };
    expect(pistaAtual(e)).toBe('relogio');

    e = { ...e, relogioFeito: true };
    expect(pistaAtual(e)).toBe('crescer');

    e = { ...e, dragao: { ...e.dragao, idade: 'jovem' } };
    expect(pistaAtual(e)).toBe('mirante-ninho');

    e = { ...e, mirantes: ['ninho'] };
    expect(pistaAtual(e, 'A')).toBe('explorar');
    expect(pistaAtual(e, 'C')).toBe('folha');

    // Lua passa na frente de todas só à noite quando jovem e lua não é amigo
    const noiteJovem = { ...e, relogio: { dia: 2, hora: 21 } };
    expect(pistaAtual(noiteJovem, 'C')).toBe('lua');
  });

  it('calcula rumo entre pontos e formata pistas de Passeio, Aventura e Desafio', () => {
    expect(rumoEntre({ x: 0, z: 0 }, { x: 100, z: -100 })).toBe('NE');
    expect(rumoEntre({ x: 0, z: 0 }, { x: 0, z: -50 })).toBe('N');
    expect(rumoEntre({ x: 0, z: 0 }, { x: 50, z: 0 })).toBe('L');

    const e = criarEstado({
      etapa: 'jogando',
      x: 10,
      z: 270,
    });

    const pasRel = textoDaPista('relogio', e, 'passeio');
    expect(pasRel.quadrado).toBe('E6');
    expect(pasRel.guia).toBeTruthy();

    const aveRel = textoDaPista('relogio', e, 'aventura');
    expect(aveRel.quadrado).toBe('E6');
    expect(aveRel.texto).toContain('E6');
    expect(aveRel.texto).toContain(aveRel.rumo);
    expect(aveRel.guia).toBeNull();

    const desRel = textoDaPista('relogio', e, 'desafio');
    expect(desRel.quadrado).toBeNull();
    expect(desRel.marco).toBeNull();
    expect(desRel.texto).toContain('minha casa');
    expect(desRel.texto).not.toContain('E6');
  });

  it('executa a máquina de estados do Relógio de Sol nos 3 níveis sem som nem regressão ao errar', () => {
    let r = criarEstadoRelogio();
    expect(r.etapa).toBe('inativo');

    r = iniciarRelogioDeSol(r, 9);
    expect(r.etapa).toBe('animando');

    const meio = avancarRelogioDeSol(r, 2, 'aventura');
    expect(meio.estadoRelogio.etapa).toBe('animando');
    expect(meio.horaJogo).toBeCloseTo(10.5, 5);

    const fimAnim = avancarRelogioDeSol(meio.estadoRelogio, 2, 'aventura');
    expect(fimAnim.estadoRelogio.etapa).toBe('esperando_pouso');
    expect(fimAnim.horaJogo).toBe(12);

    // Marco errado (sul = 4) não muda a etapa
    const erro = verificarMarcoRelogio(fimAnim.estadoRelogio, 4, 'aventura');
    expect(erro.acertou).toBe(false);
    expect(erro.concluir).toBe(false);
    expect(erro.estadoRelogio.etapa).toBe('esperando_pouso');

    // Marco certo (norte = 0) em Passeio/Aventura conclui
    const acerto = verificarMarcoRelogio(erro.estadoRelogio, 0, 'aventura');
    expect(acerto.acertou).toBe(true);
    expect(acerto.concluir).toBe(true);
    expect(acerto.estadoRelogio.etapa).toBe('concluido');

    // No Desafio o marco certo é leste (2) e norte (0) ensina sem regredir
    let d = iniciarRelogioDeSol(criarEstadoRelogio(), 8);
    d = avancarRelogioDeSol(d, 4, 'desafio').estadoRelogio;
    expect(verificarMarcoRelogio(d, 0, 'desafio').acertou).toBe(false);
    expect(verificarMarcoRelogio(d, 2, 'desafio').concluir).toBe(true);
  });
});
