// Revisão da Fase D (2026-11-30): regras que a revisão acrescentou ao modo Parque do Dino
// (seção 1.5 do plano: brincadeiras em sequência sorteada, o dino anda entre as estações) e às
// brincadeiras (esconde, ninho, música). Ver o bloco “Revisão da Fase D” no plano da P18.
import { describe, expect, it } from 'vitest';
import {
  DURACAO_MAX_CAMINHADA_DINO, VELOCIDADE_DINO_PARQUE, comprimentoDaRota, duracaoCaminhadaDino,
  rotaDoDinoNoParque,
} from '../rael/passeio-na-cidade/animacoes.js';
import {
  DURACAO_FESTA_PARQUE, avancarPasseio, blocosTocaveis, criarPasseio, saidasDisponiveis,
} from '../rael/passeio-na-cidade/jogo.js';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import '../rael/passeio-na-cidade/missoes.js';
import { DURACAO_CHOCAR_OVOS, INSTANTE_CASCA_ABRE } from '../rael/passeio-na-cidade/parque/ninho.js';
import { obterBrincadeira } from '../rael/passeio-na-cidade/parque/registro.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

const ESTACOES = ['pulos', 'musica', 'lanche', 'esconde', 'ninho'];

function toqueCerto(estado) {
  const br = estado.brincadeira;
  if (!blocosTocaveis(estado, MAPA) || !br?.ativo) return null;
  if (br.nome === 'lanche') {
    if (br.animacao) return null;
    const p = br.pedido.find(x => (br.restante?.[x.tipo] || 0) > 0);
    const f = p ? br.frutas.find(x => !x.pega && x.tipo === p.tipo) : null;
    return f ? f.id : null;
  }
  if (br.nome === 'esconde') return br.fase === 'procurando' ? br.esconderijoId : null;
  if (br.nome === 'ninho') return br.fase === 'escolhendo' ? `ninho-${br.ovoAtual}` : null;
  if (br.nome === 'musica') {
    return br.fase === 'repetindo' && !br.pulo && !br.posPulo ? `bloco-${br.sequencia[br.indiceResposta]}` : null;
  }
  return !br.pulo && br.proximo ? `bloco-${br.proximo}` : null;
}

describe('Passeio na Cidade — modo Parque do Dino (revisão da Fase D)', () => {
  it('a caminhada entre estações é a 1,5 m/s, mas nunca passa de 4,5 s', () => {
    for (const de of ESTACOES) {
      for (const para of ESTACOES) {
        const d = duracaoCaminhadaDino(de, para, MAPA);
        const metros = comprimentoDaRota(rotaDoDinoNoParque(de, para, MAPA));
        if (de === para) expect(d).toBe(0);
        else expect(d).toBeCloseTo(Math.min(metros / VELOCIDADE_DINO_PARQUE, DURACAO_MAX_CAMINHADA_DINO), 6);
        expect(d).toBeLessThanOrEqual(DURACAO_MAX_CAMINHADA_DINO);
      }
    }
    // Ninho → esconde (a rota mais comprida, ~38 m) levava 25 s.
    expect(duracaoCaminhadaDino('ninho', 'esconde', MAPA)).toBe(DURACAO_MAX_CAMINHADA_DINO);
  });

  it('entre duas brincadeiras: festa, pedido da próxima, caminhada e só então vale o toque', () => {
    let estado = criarPasseio({ nivel: 'curto', modo: 'parque', sortear: geradorComSemente(17) });
    const primeira = estado.brincadeira.nome;
    let tempo = 0;
    const linha = [];
    for (let i = 0; i < 6000 && !estado.concluido; i += 1) {
      const antes = estado.intervaloParque?.fase || null;
      const res = avancarPasseio(estado, 1 / 30, { tocou: toqueCerto(estado), seta: 'baixo' }, MAPA);
      estado = res.estado;
      tempo += 1 / 30;
      for (const ev of res.eventos) {
        if (['brincadeiraConcluida', 'brincadeiraAnunciada', 'brincadeiraComecou'].includes(ev.tipo)) {
          linha.push({ tipo: ev.tipo, nome: ev.nome, tempo });
        }
      }
      const agora = estado.intervaloParque?.fase || null;
      if (agora) {
        // Na festa e na caminhada nada responde ao toque, e o carro não sai do lugar.
        expect(blocosTocaveis(estado, MAPA)).toBe(false);
        expect(Object.values(saidasDisponiveis(estado, MAPA)).some(Boolean)).toBe(false);
        expect(estado.carro.trecho).toBeFalsy();
      }
      if (antes === 'festa' && agora === 'caminhada') {
        expect(estado.brincadeira.ativo).toBe(false);
        expect(estado.brincadeira.nome).not.toBe(primeira);
      }
    }
    expect(estado.concluido).toBe(true);
    const fim1 = linha.find(e => e.tipo === 'brincadeiraConcluida');
    const anuncio = linha.find(e => e.tipo === 'brincadeiraAnunciada');
    const comeco = linha.find(e => e.tipo === 'brincadeiraComecou');
    expect(fim1.nome).toBe(primeira);
    expect(anuncio.tempo - fim1.tempo).toBeCloseTo(DURACAO_FESTA_PARQUE, 1);
    const caminhada = duracaoCaminhadaDino(
      obterBrincadeira(primeira).estacao,
      obterBrincadeira(anuncio.nome).estacao,
      MAPA,
    );
    expect(comeco.tempo - anuncio.tempo).toBeCloseTo(caminhada, 1);
    expect(comeco.nome).toBe(anuncio.nome);
  });

  it('esconde: o dino só some no escuro e o acerto avisa se ainda há rodada', () => {
    const def = obterBrincadeira('esconde');
    let b = def.criar('curto', geradorComSemente(9));
    expect(b.visualEsconderijoId).toBeNull();
    b = def.avancar(b, 0.3, {}).b;
    expect(b.visualEsconderijoId).toBeNull();
    b = def.avancar(b, 0.2, {}).b;
    expect(b.escuro).toBeGreaterThan(0.4);
    expect(b.visualEsconderijoId).toBe(b.esconderijoId);

    const ultimas = [];
    for (let i = 0; i < 400 && !b.concluida; i += 1) {
      const res = def.avancar(b, 1 / 30, { tocou: b.fase === 'procurando' ? b.esconderijoId : null });
      b = res.b;
      for (const ev of res.eventos) if (ev.tipo === 'brincadeiraPasso' && ev.certo) ultimas.push(ev.ultima);
    }
    expect(ultimas).toEqual([false, false, true]);
  });

  it('ninho: a casca abre depois do tremor e os filhotes ficam à mostra até o fim', () => {
    expect(INSTANTE_CASCA_ABRE).toBeGreaterThan(1.5);
    expect(DURACAO_CHOCAR_OVOS - INSTANTE_CASCA_ABRE).toBeGreaterThanOrEqual(2);
  });
});
