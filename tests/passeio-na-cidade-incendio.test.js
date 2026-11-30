import { describe, expect, it } from 'vitest';
import { MAPA, NO_LARGADA } from '../rael/passeio-na-cidade/mapa.js';
import {
  avancarPasseio, criarEstadoInicial, prepararMissaoAtual, rotaAteAlvo, saidasDisponiveis,
} from '../rael/passeio-na-cidade/jogo.js';
import { falaDaMissao, falaDeAcerto, textoDaMissao } from '../rael/passeio-na-cidade/missoes.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

describe('Passeio na Cidade — incêndio e bombeiros (Etapa B2, seção 1.3)', () => {
  it('falas exatas do Apêndice A.2 (com e sem número, sem cor do telhado)', () => {
    const comNumero = { tipo: 'incendio', lugar: { id: 'c1', numero: 2 } };
    const semNumero = { tipo: 'incendio', lugar: { id: 'c2', numero: null } };
    expect(falaDaMissao(comNumero)).toBe('Fogo na casa número dois! Siga a fumaça!');
    expect(falaDaMissao(semNumero)).toBe('Fogo numa casa! Siga a fumaça!');
    expect(falaDeAcerto(comNumero)).toBe('Apagou o fogo! Os bombeiros salvaram a casa!');
    expect(textoDaMissao(comNumero)).toBe('Incêndio na casa 2');
  });

  it('robô com semente apaga 20 incêndios seguidos sem travar e sem repetir a mesma casa em seguida', () => {
    const sortear = geradorComSemente(2026);
    const missoes = Array.from({ length: 20 }, () => ({ tipo: 'incendio' }));
    missoes.push({ tipo: 'garagem' });

    let estado = criarEstadoInicial({
      nivel: 'longo',
      veiculo: 'bombeiros',
      missoes,
      noInicial: NO_LARGADA,
      semente: 777,
    });
    estado = prepararMissaoAtual(estado, MAPA, { sortear }).estado;

    const casas = [];
    let verificouSetasDesligadas = false;
    let verificouSireneDuranteAcao = false;
    let passos = 0;

    while (!estado.concluido && passos < 40000) {
      const m = estado.missoes[estado.indiceMissao];
      if (m?.tipo === 'incendio' && m.lugar && casas.at(-1) !== m.lugar.id) {
        casas.push(m.lugar.id);
      }
      if (estado.acao) {
        const disp = saidasDisponiveis(estado, MAPA);
        expect(disp).toEqual({ cima: false, baixo: false, esquerda: false, direita: false });
        verificouSetasDesligadas = true;
        if (!verificouSireneDuranteAcao) {
          const comSirene = avancarPasseio(estado, 1 / 30, { sirene: true, seta: 'cima' }, MAPA);
          expect(comSirene.eventos.some(e => e.tipo === 'sireneLigada')).toBe(true);
          expect(comSirene.estado.carro.trecho).toEqual(estado.carro.trecho);
          verificouSireneDuranteAcao = true;
        }
      }
      const rota = estado.acao ? null : rotaAteAlvo(estado, MAPA);
      const entrada = estado.acao
        ? { acaoToque: estado.acao.animando <= 0 }
        : { seta: rota?.proximaSeta || null };
      estado = avancarPasseio(estado, 1 / 30, entrada, MAPA).estado;
      passos += 1;
    }

    expect(estado.concluido).toBe(true);
    expect(estado.feitos.incendios).toBe(20);
    expect(casas).toHaveLength(20);
    for (let i = 1; i < casas.length; i += 1) {
      expect(casas[i]).not.toBe(casas[i - 1]);
    }
    expect(verificouSetasDesligadas).toBe(true);
    expect(verificouSireneDuranteAcao).toBe(true);
  });
});
