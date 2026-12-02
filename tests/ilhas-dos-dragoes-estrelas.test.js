import { describe, expect, it } from 'vitest';
import {
  DISTANCIA_MINIMA_ESTRELAS,
  DISTRIBUICAO_ESTRELAS,
  ENFEITES,
  ESTRELAS_DO_MUNDO,
  enfeitesDesbloqueados,
  estrelasDoMundo,
  estrelasProximasParaColetar,
} from '../Games/ilhas-dos-dragoes/estrelas.js';
import { ILHAS_DO_CEU, alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import { escolherEnfeite, criarEstado, passo } from '../Games/ilhas-dos-dragoes/jogo.js';

describe('Ilhas dos Dragões — 100 estrelas e 10 enfeites (Etapa B3)', () => {
  it('gera exatas 100 estrelas com a distribuição 12/14/14/14/14/14/18 e índices 0..99', () => {
    expect(ESTRELAS_DO_MUNDO).toHaveLength(100);
    expect(ESTRELAS_DO_MUNDO).toEqual(estrelasDoMundo());

    const contagem = {};
    const contagemTipo = {};
    ESTRELAS_DO_MUNDO.forEach((e, idx) => {
      expect(e.indice).toBe(idx);
      contagem[e.lugar] = (contagem[e.lugar] || 0) + 1;
      contagemTipo[e.tipo] = (contagemTipo[e.tipo] || 0) + 1;
    });
    expect(contagem).toEqual(DISTRIBUICAO_ESTRELAS);
    expect(contagemTipo).toEqual({ chao: 40, alto: 30, trilha: 30 });
  });

  it('mantém >= 25 m entre quaisquer duas estrelas e nunca coloca estrelas dentro do chão', () => {
    for (let i = 0; i < ESTRELAS_DO_MUNDO.length; i += 1) {
      const a = ESTRELAS_DO_MUNDO[i];
      const h = alturaDoTerreno(a.x, a.z);
      if (a.submersa) {
        expect(a.lugar).toBe('lagoa');
        expect(a.y).toBeGreaterThanOrEqual(-8);
        expect(a.y).toBeLessThanOrEqual(-3);
        expect(a.y).toBeGreaterThanOrEqual(h + 1.2);
      } else {
        expect(a.y, `estrela ${a.indice}`).toBeGreaterThanOrEqual(h + 1.5);
        for (const ic of ILHAS_DO_CEU) {
          if (Math.hypot(a.x - ic.x, a.z - ic.z) <= ic.raio * 0.9 && a.y >= ic.y - 1) {
            expect(a.y).toBeGreaterThanOrEqual(ic.y + 1.5);
          }
        }
      }
      for (let j = i + 1; j < ESTRELAS_DO_MUNDO.length; j += 1) {
        const b = ESTRELAS_DO_MUNDO[j];
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeGreaterThanOrEqual(DISTANCIA_MINIMA_ESTRELAS - 1e-6);
      }
    }

    expect(ESTRELAS_DO_MUNDO.filter(e => e.submersa)).toHaveLength(4);
  });

  it('coleta estrelas próximas, respeita Mergulho para as 4 submersas e desbloqueia enfeites a cada 10', () => {
    expect(ENFEITES).toHaveLength(10);
    expect(enfeitesDesbloqueados(9)).toEqual([]);
    expect(enfeitesDesbloqueados(10)).toEqual(['lenco']);
    expect(enfeitesDesbloqueados(30)).toEqual(['lenco', 'chapeu', 'oculos']);
    expect(enfeitesDesbloqueados(100)).toHaveLength(10);

    const sub = ESTRELAS_DO_MUNDO.find(e => e.submersa);
    const aero = ESTRELAS_DO_MUNDO.find(e => !e.submersa && e.lugar === 'ninho');

    expect(estrelasProximasParaColetar(sub, [], [])).toEqual([]);
    expect(estrelasProximasParaColetar(sub, [], ['mergulho'])).toEqual([sub.indice]);
    expect(estrelasProximasParaColetar(aero, [aero.indice], [])).toEqual([]);

    // Estado com 9 estrelas ganha a 10ª ao encostar em `aero` e desbloqueia o Lenço
    const inicial = {
      ...criarEstado({
        etapa: 'jogando',
        idade: 'jovem',
        x: aero.x,
        y: aero.y,
        z: aero.z,
        modo: 'voo',
      }),
      estrelas: ESTRELAS_DO_MUNDO.filter(e => e.indice !== aero.indice).slice(0, 9).map(e => e.indice),
    };
    const res = passo(inicial, {}, 0.016, {});
    expect(res.estado.estrelas).toHaveLength(10);
    expect(res.estado.dragao.enfeites).toContain('lenco');
    const ev = res.eventos.find(e => e.tipo === 'estrela');
    expect(ev?.novoEnfeite?.id).toBe('lenco');

    // Escolher enfeite desbloqueado funciona e bloqueado não muda
    const comLenco = escolherEnfeite(res.estado, 'lenco');
    expect(comLenco.dragao.enfeiteUsado).toBe('lenco');
    const bloqueado = escolherEnfeite(comLenco, 'coroa-estrelas');
    expect(bloqueado.dragao.enfeiteUsado).toBe('lenco');
    const sem = escolherEnfeite(comLenco, null);
    expect(sem.dragao.enfeiteUsado).toBeNull();
  });
});
