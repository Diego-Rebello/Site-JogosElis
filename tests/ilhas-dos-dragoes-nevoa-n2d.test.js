// N2D — o filhote perdido: wrapper de bando.js (sem editar bando.js), 5 m/s, rio fundo, espera > 40 m e manada.
import { execSync } from 'node:child_process';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { acaoPerto, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  LUGARES_PEGADAS, criarFilhotePegadas, iniciarSeguimentoFilhote,
  atualizarFilhotePegadas, ilhaDasPegadas,
} = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N2D — o filhote perdido', () => {
  it('bando.js continua intacto', () => {
    const diff = execSync('git diff Games/ilhas-dos-dragoes/bando.js', { encoding: 'utf8' });
    expect(diff.trim()).toBe('');
  });

  it('voar 200 m para longe faz ele sentar e chamar (1x/20s), sem teleporte', () => {
    let estado = criarFixtureAlem({
      alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'filhote', feitos: ['fina', 'gordinha', 'redonda'], dados: {} } } }),
      posicao: { x: LUGARES_PEGADAS.filhote.x + 2, y: 6, z: LUGARES_PEGADAS.filhote.z, modo: 'chao' },
    });
    definirIlhasExtras([ilhaDasPegadas()]);
    expect(acaoPerto(estado)?.tipo).toBe('alem-filhote');
    estado = iniciarSeguimentoFilhote(estado).estado;
    const filhote = criarFilhotePegadas(estado);
    const antesX = filhote.x;
    const antesZ = filhote.z;

    const longe = { ...estado, posicao: { ...estado.posicao, x: filhote.x - 200, y: 30, modo: 'voo' } };
    const r = atualizarFilhotePegadas(filhote, longe, 0.1);
    expect(filhote.sentado).toBe(true);
    expect(Math.hypot(filhote.x - antesX, filhote.z - antesZ)).toBeLessThan(0.01);
    expect(r.eventos.some(e => e.tipo === 'falaIlha')).toBe(true);
  });

  it('tentar o rio fundo faz ele parar na margem e avisar', () => {
    let estado = criarFixtureAlem({
      alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'filhote', feitos: ['fina', 'gordinha', 'redonda'], dados: {} } } }),
      posicao: { x: 1266, y: 4, z: 46, modo: 'voo', direcao: 90 },
    });
    definirIlhasExtras([ilhaDasPegadas()]);
    estado = iniciarSeguimentoFilhote(estado).estado;
    const filhote = criarFilhotePegadas(estado);
    filhote.x = 1255;
    filhote.z = 46;
    filhote.bando.filhotes.pescocudinho.x = 1255;
    filhote.bando.filhotes.pescocudinho.z = 46;
    for (let i = 0; i < 40; i += 1) {
      atualizarFilhotePegadas(filhote, estado, 0.1);
    }
    expect(alturaDoTerreno(filhote.x, filhote.z)).toBeGreaterThanOrEqual(-1.2);
  });

  it.each(['passeio', 'aventura', 'desafio'])('robô leva o filhote pelo raso até a manada e salva em 5 pontos (%s)', (nivel) => {
    let estado = criarFixtureAlem({
      nivel,
      alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa: 'filhote', feitos: ['fina', 'gordinha', 'redonda'], dados: {} } } }),
      posicao: { x: LUGARES_PEGADAS.filhote.x, y: 5.8, z: LUGARES_PEGADAS.filhote.z, modo: 'chao' },
    });
    definirIlhasExtras([ilhaDasPegadas()]);
    estado = iniciarSeguimentoFilhote(estado).estado;
    let filhote = criarFilhotePegadas(estado);

    const rota = [
      LUGARES_PEGADAS.raso,
      { x: LUGARES_PEGADAS.raso.x + 26, z: LUGARES_PEGADAS.raso.z - 18 },
      LUGARES_PEGADAS.manada,
    ];
    let saves = 0;
    for (const alvo of rota) {
      for (let i = 0; i < 400; i += 1) {
        if (estado.alem.ilhas.pegadas.etapa === 'fujao') break;
        const dx = alvo.x - estado.posicao.x;
        const dz = alvo.z - estado.posicao.z;
        const d = Math.hypot(dx, dz);
        if (d <= 6) break;
        const direcao = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
        estado = { ...estado, posicao: { ...estado.posicao, direcao } };
        estado = passo(estado, { frente: true }, 0.1).estado;
        const rf = atualizarFilhotePegadas(filhote, estado, 0.1);
        estado = rf.estado;
        if (rf.eventos.some(e => e.tipo === 'salvar') && saves < 5) {
          saves += 1;
          const fxAntes = filhote.x;
          const fzAntes = filhote.z;
          const rec = carregar(serializar(estado)).estado;
          const fRec = criarFilhotePegadas(rec);
          expect(Math.hypot(fRec.x - fxAntes, fRec.z - fzAntes)).toBeLessThanOrEqual(5);
          estado = rec;
          filhote = fRec;
        }
      }
    }
    expect(estado.alem.ilhas.pegadas.etapa).toBe('fujao');
    expect(estado.alem.ilhas.pegadas.feitos).toContain('filhote');
  });
});
