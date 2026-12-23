// Duas abas no mesmo mundo e o farol que explica o que falta (2026-12-23: a Elis atravessou a névoa e não sabia o que fazer).
import { describe, expect, it } from 'vitest';
import '../Games/ilhas-dos-dragoes/alem.js';
import { falaDoFarolFrio } from '../Games/ilhas-dos-dragoes/alem-fase1.js';
import { candidatosAcaoPegadas } from '../Games/ilhas-dos-dragoes/alem-fase2.js';
import { criarEstadoAlem } from '../Games/ilhas-dos-dragoes/alem-base.js';
import { LUGARES_PEGADAS } from '../Games/ilhas-dos-dragoes/ilha-das-pegadas.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';
import { rumoEntre } from '../Games/ilhas-dos-dragoes/pistas.js';
import { CHAVE_SALVO, criarGravador } from '../Games/ilhas-dos-dragoes/salvar.js';

function caixaDoNavegador() {
  const caixa = new Map();
  return {
    getItem: k => caixa.get(k) ?? null,
    setItem: (k, v) => caixa.set(k, v),
    removeItem: k => caixa.delete(k),
  };
}
const mundo = dia => ({ ...criarEstado({ etapa: 'jogando' }), relogio: { dia, hora: 9 } });
const diaGuardado = arm => JSON.parse(arm.getItem(CHAVE_SALVO)).relogio.dia;

describe('gravador do mundo', () => {
  it('grava à vontade na mesma aba', () => {
    const arm = caixaDoNavegador();
    const g = criarGravador(arm);
    expect([1, 2, 3].map(d => g.gravar(mundo(d)))).toEqual(['ok', 'ok', 'ok']);
    expect(diaGuardado(arm)).toBe(3);
  });

  it('a aba velha não grava por cima do avanço da nova', () => {
    const arm = caixaDoNavegador();
    const velha = criarGravador(arm);
    velha.gravar(mundo(1));
    const nova = criarGravador(arm);
    expect(nova.gravar(mundo(8))).toBe('ok');
    expect(velha.mudouFora()).toBe(true);
    expect(velha.gravar(mundo(1))).toBe('outra-aba');
    expect(diaGuardado(arm)).toBe(8);
    expect(nova.gravar(mundo(9))).toBe('ok');
  });

  it('Novo jogo na própria aba não conta como outra aba', () => {
    const arm = caixaDoNavegador();
    const g = criarGravador(arm);
    g.gravar(mundo(5));
    arm.removeItem(CHAVE_SALVO);
    g.aceitarAtual();
    expect(g.gravar(mundo(1))).toBe('ok');
  });

  it('armazenamento cheio ou bloqueado devolve “falhou”, sem quebrar', () => {
    const cheio = { getItem: () => null, setItem: () => { throw new Error('cheio'); } };
    const bloqueado = { getItem: () => { throw new Error('não'); }, setItem: () => { throw new Error('não'); } };
    expect(criarGravador(cheio).gravar(mundo(1))).toBe('falhou');
    expect(criarGravador(bloqueado).gravar(mundo(1))).toBe('falhou');
  });
});

describe('o farol apagado diz o que fazer', () => {
  const F = LUGARES_PEGADAS.farol;
  const noFarol = (alem, nivel = 'desafio', y = F.altura) => ({
    ...criarEstado({ etapa: 'jogando' }),
    nivel,
    posicao: { x: F.x - 6, y, z: F.z, direcao: 90, modo: 'voo' },
    alem: { ...criarEstadoAlem(), aberta: true, ...alem },
  });
  const MESA = ['passagem', 'acampamento', 'pegadas'];

  it('recém-chegada: manda para a barraca, com o lado, nos 3 níveis', () => {
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      const fala = falaDoFarolFrio(noFarol({ etapa: 'acampamento' }, nivel), 'pegadas', { rumoEntre });
      expect(fala).toContain('barraca');
      expect(fala).toMatch(/Vá para o oeste: \d+ metros, quadrado J5\./);
    }
  });

  it('repete a pista da vez em cada etapa da ilha', () => {
    const em = (etapa, feitos = []) => falaDoFarolFrio(
      noFarol({ etapa: 'pegadas', mesa: MESA, ilhas: { pegadas: { etapa, feitos, dados: {} } } }), 'pegadas', { rumoEntre },
    );
    expect(em('amigo')).toContain('dragão-folha');
    expect(em('trilhas')).toMatch(/Meça as pegadas.*aperte E.*Vá para o .*quadrado \w\d/);
    expect(em('filhote', ['fina', 'gordinha', 'redonda'])).toContain('filhotinho');
    expect(em('fujao')).toContain('moita');
  });

  it('dá para acender voando na altura da lanterna, mas não de muito alto', () => {
    const alem = { etapa: 'pegadas', mesa: MESA, ilhas: { pegadas: { etapa: 'farol', feitos: [], dados: {} } } };
    const tipos = y => candidatosAcaoPegadas(noFarol(alem, 'desafio', y)).map(c => c.acao.tipo);
    expect(tipos(F.altura + 19)).toContain('alem-farol');
    expect(tipos(F.altura + 45)).not.toContain('alem-farol');
  });
});
