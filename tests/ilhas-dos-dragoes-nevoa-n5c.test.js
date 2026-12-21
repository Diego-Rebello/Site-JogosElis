// N5C — O nome, a cena final de 40 s e o cartão “O mapa inteiro”.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import {
  DURACAO_CENA_FINAL, SUGESTOES_NOME_NEVOA, concluirCenaNevoaFinal, confirmarNomeDragaoNevoa,
} from '../Games/ilhas-dos-dragoes/alem-fase5.js';
import { ilhaDaNevoa } from '../Games/ilhas-dos-dragoes/ilha-da-nevoa.js';
import { normalizarNome } from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const { ilhaDasPegadas, jardimGigante, buracoAzul } = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas(), jardimGigante(), buracoAzul(), ilhaDaNevoa()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N5C — Nome, cena final e cartão', () => {
  it('sugere Sereno, Nimbo e Vovô; nome vazio vira Sereno e respeita normalizarNome', () => {
    expect(SUGESTOES_NOME_NEVOA).toEqual(['Sereno', 'Nimbo', 'Vovô']);
    const base = criarFixtureAlem({ alem: criarAlem('nome', { presentes: { ramo: 'entregue', flor: 'entregue', concha: 'entregue' } }) });

    const rVazio = confirmarNomeDragaoNevoa(base, '   ', normalizarNome);
    expect(rVazio.nome).toBe('Sereno');
    expect(rVazio.estado.alem.etapa).toBe('festa');
    expect(rVazio.estado.alem.nome).toBe('Sereno');
    expect(rVazio.eventos.some(ev => ev.tipo === 'iniciarCenaNevoaFinal')).toBe(true);

    const rCustom = confirmarNomeDragaoNevoa(base, 'Nimbo★Azul muito longo para testar limite', normalizarNome);
    expect(rCustom.nome.length).toBeGreaterThan(0);
    expect(rCustom.nome.length).toBeLessThanOrEqual(20);
  });

  it('concluir (ou pular) a cena de 40 s grava etapa fim ANTES do cartão', () => {
    expect(DURACAO_CENA_FINAL).toBe(40);
    const e = criarFixtureAlem({ alem: criarAlem('festa', { nome: 'Vovô', presentes: { ramo: 'entregue', flor: 'entregue', concha: 'entregue' } }) });
    const r = concluirCenaNevoaFinal(e);
    expect(r.estado.alem.etapa).toBe('fim');
    expect(r.estado.alem.dados.cartaoVisto).toBe(true);
    expect(r.eventos.some(ev => ev.tipo === 'abrirCartaoMapaInteiro')).toBe(true);
    expect(r.eventos.some(ev => ev.tipo === 'salvar')).toBe(true);

    const rec = carregar(serializar(r.estado)).estado;
    expect(rec.alem.etapa).toBe('fim');
    expect(rec.alem.nome).toBe('Vovô');
  });
});
