// N3D — A flor da noite e os frutos gigantes.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { dormirNoNinho } from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  LUGARES_JARDIM, ilhasDoAlemProntas,
  atualizarFase3, candidatosAcaoJardim, dormirNoAcampamento, ehHoraFlorDaNoite,
} = pedacoAlem;

function fixtureNoite(etapa = 'noite', hora = 21, dados = {}) {
  return {
    ...criarFixtureAlem({
      nivel: 'desafio',
      alem: criarAlem('duas-ilhas', {
        mesa: ['passagem', 'acampamento', 'pegadas', 'jardim'],
        farois: ['pegadas'],
        daVez: 'jardim',
        ilhas: {
          pegadas: { etapa: 'fim', feitos: [], dados: {} },
          jardim: { etapa, feitos: ['flor-1', 'flor-2', 'flor-3'], dados },
        },
      }),
      posicao: { x: LUGARES_JARDIM.florDaNoite.x, y: 6, z: LUGARES_JARDIM.florDaNoite.z, modo: 'chao' },
    }),
    relogio: { dia: 51, hora },
  };
}

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras(ilhasDoAlemProntas());
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N3D — flor da noite e frutos', () => {
  it('de dia a flor está fechada e oferece ação explicativa', () => {
    expect(ehHoraFlorDaNoite(12)).toBe(false);
    expect(ehHoraFlorDaNoite(21)).toBe(true);
    const est = fixtureNoite('noite', 12);
    const cands = candidatosAcaoJardim(est);
    expect(cands.some(c => c.acao.tipo === 'alem-flor-noite-dia')).toBe(true);
  });

  it('ficar 4 s perto à noite com Luz da lua conclui a etapa; amanhecer no meio não perde progresso', () => {
    let est = fixtureNoite('noite', 22);
    for (let i = 0; i < 8; i += 1) {
      est = atualizarFase3(est, {}, 0.25).estado;
    }
    expect(est.alem.ilhas.jardim.etapa).toBe('noite');
    expect(est.alem.ilhas.jardim.dados.tempoLua).toBeGreaterThanOrEqual(1.5);
    // Amanhece no meio: progresso salvo permanece intacto
    est = { ...est, relogio: { dia: 52, hora: 9 } };
    est = atualizarFase3(est, {}, 0.25).estado;
    expect(est.alem.ilhas.jardim.dados.tempoLua).toBeGreaterThanOrEqual(1.5);
    // Volta à noite e termina os 4 s
    est = { ...est, relogio: { dia: 52, hora: 21 } };
    for (let i = 0; i < 12; i += 1) {
      est = atualizarFase3(est, {}, 0.25).estado;
    }
    expect(est.alem.ilhas.jardim.etapa).toBe('frutos');
    expect(est.alem.ilhas.jardim.feitos).toContain('flor-da-noite');
  });

  it('frutos aparecem uma vez dormindo no acampamento ou no Ninho', () => {
    const estAcamp = dormirNoAcampamento(fixtureNoite('frutos', 22)).estado;
    expect(estAcamp.alem.ilhas.jardim.etapa).toBe('fujao');
    expect(estAcamp.alem.ilhas.jardim.dados.jardimAberto).toBe(true);
    // Dormir de novo não duplica nem regride
    const estAcamp2 = dormirNoAcampamento(estAcamp).estado;
    expect(estAcamp2.alem.ilhas.jardim.feitos.filter(x => x === 'frutos')).toHaveLength(1);

    const estNinho = dormirNoNinho(fixtureNoite('frutos', 22)).estado;
    expect(estNinho.alem.ilhas.jardim.etapa).toBe('fujao');
    expect(estNinho.alem.ilhas.jardim.dados.jardimAberto).toBe(true);
  });

  it('acordada a noite toda, o jardim abre às 6h quando ela não estiver olhando', () => {
    let est = { ...fixtureNoite('frutos', 6.5), posicao: { x: 1094, y: 3, z: 20, direcao: 270, modo: 'chao' } };
    est = atualizarFase3(est, {}, 0.1).estado;
    expect(est.alem.ilhas.jardim.etapa).toBe('fujao');
    expect(est.alem.ilhas.jardim.dados.jardimAberto).toBe(true);
  });
});
