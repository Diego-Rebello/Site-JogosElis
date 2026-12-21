// N4C — A caverna lateral, a pergunta da estalactite e o caminho de 6 luzes.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import {
  alternarLanternaAzul, atualizarFase4, gruposLuzesDoNivel, orientarNoFundoDoPoco, responderEstalactite,
} from '../Games/ilhas-dos-dragoes/alem-fase4.js';
import { CAVERNA_AZUL, POCO_AZUL, buracoAzul, raioLivreNoPoco } from '../Games/ilhas-dos-dragoes/buraco-azul.js';
import { alturaDoTerreno, criarSorteio, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarEstadoDoVoo, passoDoVoo } from '../Games/ilhas-dos-dragoes/voo.js';
import { criarFixtureFase4 } from './apoio/ilhas-alem.js';

const { ilhaDasPegadas, jardimGigante } = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas(), jardimGigante(), buracoAzul()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N4C — caverna, estalactites e caminho de luzes', () => {
  const ctx = {
    alturaDoChao: alturaDoTerreno,
    idade: 'adulto',
    poderes: ['mergulho'],
    parede: true,
    caverna: CAVERNA_AZUL,
    poco: { x: POCO_AZUL.x, z: POCO_AZUL.z, raio: POCO_AZUL.raio, fundoY: POCO_AZUL.fundoY, raioLivre: raioLivreNoPoco },
  };

  it('entra e sai da caverna 10 vezes de frente e de lado sem prender', () => {
    for (let i = 0; i < 10; i += 1) {
      let s = criarEstadoDoVoo({ x: CAVERNA_AZUL.x - 10, y: CAVERNA_AZUL.y, z: CAVERNA_AZUL.z + (i % 3) - 1, direcao: 90, modo: 'mergulho' });
      for (let k = 0; k < 180; k += 1) s = passoDoVoo(s, { frente: true }, 1 / 60, ctx).estadoDoVoo;
      expect(s.x).toBeGreaterThan(CAVERNA_AZUL.x + 2);
      s = { ...s, direcao: 270 };
      for (let k = 0; k < 220; k += 1) s = passoDoVoo(s, { frente: true }, 1 / 60, ctx).estadoDoVoo;
      expect(s.x).toBeLessThan(CAVERNA_AZUL.x - 2);
    }
  });

  it('solto na caverna com teclas sorteadas por 60 s, sai quando aperta para oeste', () => {
    const sorteio = criarSorteio(4043);
    let s = criarEstadoDoVoo({ x: CAVERNA_AZUL.x + 10, y: CAVERNA_AZUL.y, z: CAVERNA_AZUL.z, direcao: 90, modo: 'mergulho' });
    for (let k = 0; k < 60 * 10; k += 1) {
      s = passoDoVoo(s, { frente: true, esquerda: sorteio() > 0.5, direita: sorteio() > 0.5 }, 0.1, ctx).estadoDoVoo;
    }
    s = { ...s, direcao: 270 };
    for (let k = 0; k < 300; k += 1) s = passoDoVoo(s, { frente: true }, 1 / 60, ctx).estadoDoVoo;
    expect(s.x).toBeLessThan(CAVERNA_AZUL.x);
  });

  it('pergunta da estalactite dá dicas sem repetir e avança para luzes', () => {
    const e = criarFixtureFase4('caverna');
    const r1 = responderEstalactite(e, 'rio', { tentativa: 0 });
    const r2 = responderEstalactite(e, 'mar', { tentativa: 1 });
    expect(r1.acertou).toBe(false);
    expect(r2.dica).not.toBe(r1.dica);
    const ok = responderEstalactite(e, 'seco');
    expect(ok.acertou).toBe(true);
    expect(ok.estado.alem.ilhas.azul.etapa).toBe('luzes');
    expect(ok.estado.caderno.estalactite).toBeTruthy();
  });

  it('o caminho das 6 luzes termina nos 3 níveis (Passeio até 28 m)', () => {
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      let e = criarFixtureFase4('luzes', { nivel });
      e = alternarLanternaAzul(e).estado;
      expect(e.alem.ilhas.azul.dados.lanternaApagada).toBe(true);
      const grupos = gruposLuzesDoNivel(nivel);
      expect(grupos).toHaveLength(6);
      if (nivel === 'passeio') {
        expect(Math.max(...grupos.map(g => -g.y))).toBeLessThanOrEqual(28);
      }
      for (const g of grupos) {
        e = { ...e, posicao: { ...e.posicao, x: g.x, y: g.y, z: g.z, modo: 'mergulho' } };
        e = atualizarFase4(e, {}, 0.1).estado;
      }
      expect(e.alem.ilhas.azul.etapa).toBe('baleia');
      expect(e.caderno['bichos-que-brilham']).toBeTruthy();
    }
  });

  it('recarregar no fundo vira o dragão para o centro do poço', () => {
    const e = criarFixtureFase4('luzes', { posicao: { x: POCO_AZUL.x + 25, y: -50, z: POCO_AZUL.z, direcao: 90, modo: 'mergulho' } });
    const ori = orientarNoFundoDoPoco(e);
    expect(ori.posicao.direcao).toBeCloseTo(270, 0);
  });
});
