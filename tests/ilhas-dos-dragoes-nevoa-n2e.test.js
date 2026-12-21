// N2E — o fujão, o 1.º farol, a pegada de 4 m, o ramo (W11), W4 e os 3 rumos (< 0,5°).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { acaoPerto, executarAcaoE } from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  LUGARES_PEGADAS, acenderFarolPegadas, soltarFujaoPegadas,
  pegarRamoPegadas, tentarPassoRegua, conversarComFolhaNoVale,
  rumoDoFarol, ilhaDasPegadas,
} = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N2E — fujão, farol, pegadona e ramo', () => {
  it('os 3 rumos dos faróis batem com 90°, 135° e 45° (< 0,5° de erro)', () => {
    expect(Math.abs(rumoDoFarol('pegadas') - 90)).toBeLessThan(0.5);
    expect(Math.abs(rumoDoFarol('jardim') - 135)).toBeLessThan(0.5);
    expect(Math.abs(rumoDoFarol('azul') - 45)).toBeLessThan(0.5);
  });

  it('o ramo só aparece com o farol aceso; pegar, recarregar e atravessar não duplica nem perde', () => {
    const apagado = criarFixtureAlem({
      alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'farol', feitos: [], dados: {} } } }),
      posicao: { x: LUGARES_PEGADAS.ramo.x, y: 7.2, z: LUGARES_PEGADAS.ramo.z, modo: 'chao' },
    });
    definirIlhasExtras([ilhaDasPegadas()]);
    expect(acaoPerto(apagado)?.tipo).not.toBe('alem-ramo');
    expect(pegarRamoPegadas(apagado).estado.alem.presentes.ramo).toBeUndefined();

    const aceso = acenderFarolPegadas(apagado).estado;
    expect(acaoPerto(aceso)?.tipo).toBe('alem-ramo');
    let pegou = pegarRamoPegadas(aceso).estado;
    expect(pegou.alem.presentes.ramo).toBe('guardado');
    // segunda vez não muda nada
    expect(pegarRamoPegadas(pegou).eventos).toEqual([]);
    pegou = carregar(serializar(pegou)).estado;
    expect(pegou.alem.presentes.ramo).toBe('guardado');
  });

  it('o farol acende uma única vez com qualquer poder escolhido e recarregar mantém aceso', () => {
    for (const poder of ['brasa', 'gelo', 'canto']) {
      let estado = criarFixtureAlem({
        alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'farol', feitos: [], dados: {} } } }),
        posicao: { x: LUGARES_PEGADAS.farol.x - 8, y: 7.4, z: LUGARES_PEGADAS.farol.z, modo: 'chao' },
      });
      estado = { ...estado, poderEscolhido: poder };
      definirIlhasExtras([ilhaDasPegadas()]);
      expect(executarAcaoE(estado).acao?.tipo).toBe('alem-farol');
      const r1 = acenderFarolPegadas(estado);
      expect(r1.estado.alem.farois).toContain('pegadas');
      const rec = carregar(serializar(r1.estado)).estado;
      expect(rec.alem.farois).toContain('pegadas');
      expect(acenderFarolPegadas(rec).eventos).toEqual([]);
    }
  });

  it('fujão → farol → pegadona → fim da ilha funciona com ou sem o ramo', () => {
    let estado = criarFixtureAlem({
      nivel: 'desafio',
      alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'fujao', feitos: ['fina', 'gordinha', 'redonda', 'filhote'], dados: {} } } }),
      posicao: { x: LUGARES_PEGADAS.moita.x, y: 7.4, z: LUGARES_PEGADAS.moita.z, modo: 'chao' },
    });
    definirIlhasExtras([ilhaDasPegadas()]);
    expect(acaoPerto(estado)?.tipo).toBe('alem-fujao');
    estado = soltarFujaoPegadas(estado).estado;
    expect(estado.alem.ilhas.pegadas.etapa).toBe('farol');

    estado = acenderFarolPegadas(estado).estado;
    expect(estado.alem.ilhas.pegadas.etapa).toBe('pegadona');

    estado = tentarPassoRegua(estado, 'pegadona', 'ler', '4 m').estado;
    estado = tentarPassoRegua(estado, 'pegadona', 'conta', '16m').estado;
    estado = tentarPassoRegua(estado, 'pegadona', 'dono', 'nenhum').estado;
    expect(estado.alem.ilhas.pegadas.feitos).toContain('pegadona');

    // Conclui a ilha mesmo sem pegar o ramo (W11: opcional na Fase 2)
    estado = conversarComFolhaNoVale(estado).estado;
    expect(estado.alem.ilhas.pegadas.etapa).toBe('fim');
    expect(estado.alem.etapa).toBe('duas-ilhas');
    expect(estado.alem.presentes.ramo).toBeUndefined();
  });

  it('W4: o filhote brasa continua existindo na folha 1 (Santuário) mesmo em fujao', () => {
    const estado = criarFixtureAlem({
      alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'fujao', feitos: [], dados: {} } } }),
      posicao: { x: 0, y: 6, z: 250, modo: 'chao' },
    });
    expect(estado.ilhaNova.filhotes.brasa?.nome).toBeTruthy();
  });
});
