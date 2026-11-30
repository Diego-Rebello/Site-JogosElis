import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DURACAO_PASSO_ACAO,
  FALAS_LEMBRETE_ACAO,
  INTERVALO_SEGURAR_ACAO,
  TEMPO_LEMBRETE_ACAO,
  avancarAcao,
  criarAcao,
} from '../rael/passeio-na-cidade/acao.js';

describe('Passeio na Cidade — ação de 3 passos (Etapa B2, seção 1.3)', () => {
  it('acao.js é puro (sem three, sem DOM, sem localStorage)', () => {
    const bruto = readFileSync('rael/passeio-na-cidade/acao.js', 'utf8');
    const semComentarios = bruto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(semComentarios).not.toMatch(/\bthree\b|localStorage|document\.|window\./);
  });

  it('completa 3 passos com toques e guarda no máximo 1 toque durante a animação', () => {
    let acao = criarAcao('agua');
    const p1 = avancarAcao(acao, 0.1, { acaoToque: true });
    acao = p1.acao;
    expect(acao.passo).toBe(1);
    expect(p1.eventos).toEqual([{ tipo: 'acaoPasso', acao: 'agua', passo: 1, total: 3 }]);

    // Dois toques durante a animação do passo 1 guardam apenas 1 passo extra.
    acao = avancarAcao(acao, 0.2, { acaoToque: true }).acao;
    acao = avancarAcao(acao, 0.2, { acaoToque: true }).acao;
    expect(acao.guardado).toBe(1);

    // Ao terminar os 0,8 s do passo 1, dispara automaticamente o passo 2 guardado.
    const fimP1 = avancarAcao(acao, 0.4, {});
    acao = fimP1.acao;
    expect(acao.passo).toBe(2);
    expect(acao.guardado).toBe(0);
    expect(fimP1.eventos).toEqual([{ tipo: 'acaoPasso', acao: 'agua', passo: 2, total: 3 }]);

    // Espera terminar passo 2, dá o 3º toque e termina a animação.
    acao = avancarAcao(acao, DURACAO_PASSO_ACAO, {}).acao;
    expect(acao.animando).toBe(0);
    const p3 = avancarAcao(acao, 0.05, { acaoToque: true });
    acao = p3.acao;
    expect(acao.passo).toBe(3);

    const fim = avancarAcao(acao, DURACAO_PASSO_ACAO, {});
    expect(fim.acao).toBeNull();
    expect(fim.eventos).toEqual([{ tipo: 'acaoConcluida', acao: 'agua' }]);
  });

  it('segurar o botão ou tecla dispara 1 passo a cada 0,9 s até concluir', () => {
    let acao = criarAcao('cimento');
    const passos = [];
    let concluiu = false;
    for (let i = 0; i < 60 && !concluiu; i += 1) {
      const res = avancarAcao(acao, 0.1, { acaoSegurando: true });
      acao = res.acao;
      for (const ev of res.eventos) {
        if (ev.tipo === 'acaoPasso') passos.push(Number(((i + 1) * 0.1).toFixed(1)));
        if (ev.tipo === 'acaoConcluida') concluiu = true;
      }
    }
    expect(concluiu).toBe(true);
    expect(passos).toHaveLength(3);
    expect(passos[1] - passos[0]).toBeCloseTo(INTERVALO_SEGURAR_ACAO, 1);
    expect(passos[2] - passos[1]).toBeCloseTo(INTERVALO_SEGURAR_ACAO, 1);
  });

  it('emite o lembrete aos 8 s uma única vez se a criança não tocar', () => {
    let acao = criarAcao('combustivel');
    const lembretes = [];
    for (let i = 0; i < 150; i += 1) {
      const res = avancarAcao(acao, 0.1, {});
      acao = res.acao;
      for (const ev of res.eventos) {
        if (ev.tipo === 'acaoLembrete') lembretes.push({ t: Number(((i + 1) * 0.1).toFixed(1)), ev });
      }
    }
    expect(lembretes).toHaveLength(1);
    expect(lembretes[0].t).toBe(TEMPO_LEMBRETE_ACAO);
    expect(FALAS_LEMBRETE_ACAO[lembretes[0].ev.acao]).toBe('Aperta o botão para abastecer!');
  });
});
