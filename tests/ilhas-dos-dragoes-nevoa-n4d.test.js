// N4D — A baleia: `bando.js` intacto, sem encalhar em 5.000 passos, reload e salto.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { atualizarBaleiaAzul, criarFilhoteBaleia, dispararCantoBaleia } from '../Games/ilhas-dos-dragoes/alem-fase4.js';
import { LUGARES_AZUL, buracoAzul } from '../Games/ilhas-dos-dragoes/buraco-azul.js';
import { alturaDoTerreno, criarSorteio, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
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

describe('N4D — resgate do filhote de baleia', () => {
  it('guia o filhote até a abertura nos 3 níveis e ajusta o relógio para pôr do sol', () => {
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      let e = criarFixtureFase4('baleia', { nivel, hora: 10 });
      const b = criarFilhoteBaleia(e);
      e = dispararCantoBaleia(e, { x: 1542, z: LUGARES_AZUL.abertura.z }).estado;
      let chegou = false;
      for (let i = 0; i < 400 && !chegou; i += 1) {
        const r = atualizarBaleiaAzul(b, e, 0.1);
        e = r.estado;
        chegou = r.chegou;
      }
      expect(chegou).toBe(true);
      expect(e.alem.ilhas.azul.etapa).toBe('fujao');
      expect(e.relogio.hora).toBe(17.5);
      expect(e.caderno['baleia-jubarte']).toBeTruthy();
      expect(e.caderno['filhote-de-baleia']).toBeTruthy();
    }
  });

  it('de noite, o salto espera a manhã seguinte (6 h)', () => {
    let e = criarFixtureFase4('baleia', { hora: 22 });
    const b = criarFilhoteBaleia(e);
    e = dispararCantoBaleia(e, { x: 1542, z: LUGARES_AZUL.abertura.z }).estado;
    for (let i = 0; i < 400 && !b.chegou; i += 1) {
      e = atualizarBaleiaAzul(b, e, 0.1).estado;
    }
    expect(e.relogio.hora).toBe(6);
    expect(e.relogio.dia).toBe(52);
  });

  it('5.000 passos com cantos sorteados nunca encalham a baleia (fundo <= -3 m)', () => {
    const sorteio = criarSorteio(4044);
    let e = criarFixtureFase4('baleia');
    const b = criarFilhoteBaleia(e);
    for (let i = 0; i < 5000 && !b.chegou; i += 1) {
      if (i % 80 === 0) {
        const tx = 1540 + sorteio() * 260;
        const tz = 300 + sorteio() * 260;
        e = dispararCantoBaleia(e, { x: tx, z: tz }).estado;
      }
      e = atualizarBaleiaAzul(b, e, 0.05).estado;
      expect(alturaDoTerreno(b.x, b.z)).toBeLessThanOrEqual(-3.0);
    }
  });

  it('recarregar em 5 pontos restaura o filhote a até 5 m', () => {
    let e = criarFixtureFase4('baleia');
    const b = criarFilhoteBaleia(e);
    e = dispararCantoBaleia(e, { x: 1555, z: LUGARES_AZUL.abertura.z }).estado;
    for (let ponto = 0; ponto < 5; ponto += 1) {
      for (let i = 0; i < 25 && !b.chegou; i += 1) {
        e = atualizarBaleiaAzul(b, e, 0.1).estado;
      }
      if (b.chegou) break;
      const bRecarregado = criarFilhoteBaleia(e);
      expect(Math.hypot(bRecarregado.x - b.x, bRecarregado.z - b.z)).toBeLessThanOrEqual(5);
    }
  });
});
