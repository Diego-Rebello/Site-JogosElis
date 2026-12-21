// N2B — a régua de pegadas: contas, parser, dicas sem repetir, recarregar e robô no Desafio.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  TRILHAS_PEGADAS, analisarMedida, opcoesConta, opcoesRegua, opcoesDono,
  passoAtualRegua, tentarPassoRegua, ilhaDasPegadas,
} = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N2B — régua de pegadas', () => {
  it('as 3 contas dão número inteiro, as 3 respostas são diferentes e só 1 está certa (e pegadona também)', () => {
    for (const tr of TRILHAS_PEGADAS) {
      expect(Number.isInteger(tr.pegadaCm)).toBe(true);
      expect(Number.isInteger(tr.pernaCm)).toBe(true);
      expect(tr.pernaCm).toBe(tr.pegadaCm * 4);
      const ops = opcoesConta(tr.id);
      expect(ops).toHaveLength(3);
      expect(new Set(ops).size).toBe(3);
      expect(ops.filter(v => v === tr.pernaCm)).toHaveLength(1);
      expect(new Set(opcoesRegua(tr.id)).size).toBe(3);
    }
    expect([...opcoesConta('pegadona')].sort((a, b) => a - b)).toEqual([8, 12, 16]);
  });

  it('a resposta certa muda de botão: nem sempre o do meio, nem sempre a maior conta', () => {
    const certaDaRegua = TRILHAS_PEGADAS.map(t => opcoesRegua(t.id).indexOf(t.pegadaCm));
    const certaDaConta = TRILHAS_PEGADAS.map(t => opcoesConta(t.id).indexOf(t.pernaCm));
    expect(new Set(certaDaRegua).size).toBeGreaterThan(1);
    expect(new Set(certaDaConta).size).toBeGreaterThan(1);
  });

  it('parser aceita espaço, cm, m e zero na frente; letra não trava', () => {
    expect(analisarMedida(' 15 ')).toBe(15);
    expect(analisarMedida('015cm')).toBe(15);
    expect(analisarMedida('30 cm')).toBe(30);
    expect(analisarMedida('0075 CM')).toBe(75);
    expect(analisarMedida('4 m')).toBe(4);
    expect(analisarMedida('abc')).toBeNull();
    expect(analisarMedida('')).toBeNull();
  });

  it('10 erros seguidos em cada passo: dicas não vazias, sem "errado" e sem repetir a anterior', () => {
    const estado = criarFixtureAlem({
      nivel: 'desafio',
      alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'trilhas', feitos: [], dados: {} } } }),
    });
    for (const passo of ['ler', 'conta', 'dono']) {
      let anterior = '';
      for (let t = 1; t <= 10; t += 1) {
        const res = tentarPassoRegua(estado, 'fina', passo, 'errada', { tentativa: t, ultimaDica: anterior });
        expect(res.acertou).toBe(false);
        expect(res.dica.length).toBeGreaterThan(0);
        expect(res.dica.toLowerCase()).not.toContain('errado');
        expect(res.dica).not.toBe(anterior);
        anterior = res.dica;
      }
    }
  });

  it('fechar no meio e recarregar volta ao mesmo passo', () => {
    let estado = criarFixtureAlem({
      nivel: 'desafio',
      alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'trilhas', feitos: [], dados: {} } } }),
    });
    estado = tentarPassoRegua(estado, 'fina', 'ler', '15').estado;
    const rec = carregar(serializar(estado)).estado;
    expect(passoAtualRegua(rec, 'fina')).toBe('conta');
    expect(opcoesDono('fina', 'passeio')).toHaveLength(2);
    expect(opcoesDono('fina', 'desafio')).toHaveLength(3);
  });

  it('robô resolve as 3 trilhas no Desafio em qualquer ordem e avança para filhote', () => {
    let estado = criarFixtureAlem({
      nivel: 'desafio',
      alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'trilhas', feitos: [], dados: {} } } }),
    });
    for (const tr of [...TRILHAS_PEGADAS].reverse()) {
      estado = tentarPassoRegua(estado, tr.id, 'ler', `${tr.pegadaCm} cm`).estado;
      estado = tentarPassoRegua(estado, tr.id, 'conta', `0${tr.pernaCm}cm`).estado;
      estado = tentarPassoRegua(estado, tr.id, 'dono', tr.donoId).estado;
      estado = carregar(serializar(estado)).estado;
    }
    expect(estado.alem.ilhas.pegadas.etapa).toBe('filhote');
    expect(estado.alem.ilhas.pegadas.feitos.sort()).toEqual(['fina', 'gordinha', 'redonda']);
  });
});
