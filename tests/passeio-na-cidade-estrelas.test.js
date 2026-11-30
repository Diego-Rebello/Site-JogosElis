import { describe, expect, it } from 'vitest';
import {
  alvoAtualDe,
  avancarPasseio,
  criarPasseio,
  missaoAtualDe,
  rotaAteAlvo,
} from '../rael/passeio-na-cidade/jogo.js';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { falaDaMissao, falaDeAcerto } from '../rael/passeio-na-cidade/missoes.js';
import { CONTAGEM_FEMININA, ESTRELAS_POR_NIVEL } from '../rael/passeio-na-cidade/missoes/estrelas.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

function rodarAte(estadoInicial, parar, maxPassos = 4500) {
  let estado = estadoInicial;
  const eventos = [];
  for (let i = 0; i < maxPassos && !parar(estado); i += 1) {
    const rota = rotaAteAlvo(estado, MAPA);
    const passo = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA);
    estado = passo.estado;
    eventos.push(...passo.eventos);
  }
  return { estado, eventos };
}

describe('Passeio na Cidade — estrelas (Etapa C5, seção 1.4)', () => {
  it('produz as falas exatas do Apêndice A.3 no pedido, contagem feminina e fim', () => {
    expect(falaDaMissao({ tipo: 'estrelas', quantidade: 3 })).toBe('Tem estrelas na rua! Vamos pegar e contar!');
    expect([...CONTAGEM_FEMININA]).toEqual(['Uma', 'Duas', 'Três', 'Quatro', 'Cinco']);
    expect(falaDeAcerto({ tipo: 'estrelas', quantidade: 3 })).toBe('Três estrelas! Muito bem!');
    expect(falaDeAcerto({ tipo: 'estrelas', quantidade: 4 })).toBe('Quatro estrelas! Muito bem!');
    expect(falaDeAcerto({ tipo: 'estrelas', quantidade: 5 })).toBe('Cinco estrelas! Muito bem!');
  });

  it('usa 3/4/5 estrelas por nível e nunca pula nem repete número na coleta de passagem', () => {
    for (const nivel of ['curto', 'medio', 'longo']) {
      const esperado = ESTRELAS_POR_NIVEL[nivel];
      const estado = criarPasseio({
        nivel,
        missoes: [{ tipo: 'estrelas' }, { tipo: 'garagem' }],
        sortear: geradorComSemente(19),
      });
      const m = missaoAtualDe(estado);
      expect(m.quantidade).toBe(esperado);
      expect(m.lugar.pontos.length).toBeGreaterThanOrEqual(esperado);

      const { estado: fim, eventos } = rodarAte(estado, e => e.indiceMissao > 0);
      expect(fim.indiceMissao).toBe(1);
      expect(fim.feitos.estrelas).toBe(esperado);
      expect(fim.tentativas).toBe(0);
      expect(eventos.some(e => e.tipo === 'paradaNoAlvo')).toBe(false);

      const pegas = eventos.filter(e => e.tipo === 'estrelaPega');
      expect(pegas.map(e => e.numero)).toEqual(
        Array.from({ length: esperado }, (_, idx) => idx + 1),
      );
    }
  });

  it('sair do beco antes emite estrelasSaiuAntes sem contar erro e preserva estrelas restantes', () => {
    let estado = criarPasseio({
      nivel: 'longo',
      missoes: [{ tipo: 'estrelas' }, { tipo: 'garagem' }],
      lugarForcado: 'estrelas-leste',
    });
    // Entra em estrelas-leste até pegar 2 estrelas.
    const { estado: comDuas, eventos: ev1 } = rodarAte(
      estado,
      e => (missaoAtualDe(e)?.pegas || 0) >= 2,
      2500,
    );
    expect(missaoAtualDe(comDuas).pegas).toBe(2);
    expect(ev1.filter(e => e.tipo === 'estrelaPega').map(e => e.numero)).toEqual([1, 2]);

    // Dá meia-volta e sai do beco (leste -> oeste = seta 'direita' na câmera).
    let saiu = comDuas;
    const evSaida = [];
    for (let i = 0; i < 400; i += 1) {
      const passo = avancarPasseio(saiu, 1 / 30, { seta: 'direita', segurando: true }, MAPA);
      saiu = passo.estado;
      evSaida.push(...passo.eventos);
      if (passo.eventos.some(e => e.tipo === 'estrelasSaiuAntes')) break;
    }
    expect(evSaida.some(e => e.tipo === 'estrelasSaiuAntes')).toBe(true);
    expect(saiu.tentativas).toBe(0);
    expect(missaoAtualDe(saiu).pegas).toBe(2);
    expect(alvoAtualDe(saiu, MAPA)?.parada.x).toBe(missaoAtualDe(saiu).pontos[2].x);

    // Volta pelo robô e completa de 3 a 5 sem repetir nem pular número.
    const { estado: fim, eventos: evFim } = rodarAte(saiu, e => e.indiceMissao > 0);
    expect(fim.indiceMissao).toBe(1);
    expect(fim.feitos.estrelas).toBe(5);
    expect(evFim.filter(e => e.tipo === 'estrelaPega').map(e => e.numero)).toEqual([3, 4, 5]);
  });

  it('completa passeios médio e longo com estrelas em 20 sementes sem travar', () => {
    for (let s = 1; s <= 10; s += 1) {
      const medio = criarPasseio({
        nivel: 'medio',
        missoes: [{ tipo: 'estrelas' }, { tipo: 'garagem' }],
        sortear: geradorComSemente(s * 173),
      });
      const resMedio = rodarAte(medio, e => e.indiceMissao >= e.missoes.length - 1, 8000);
      expect(resMedio.estado.feitos.estrelas).toBe(4);

      const longo = criarPasseio({
        nivel: 'longo',
        missoes: [{ tipo: 'estrelas' }, { tipo: 'garagem' }],
        sortear: geradorComSemente(s * 317),
      });
      const resLongo = rodarAte(longo, e => e.indiceMissao >= e.missoes.length - 1, 10000);
      expect(resLongo.estado.feitos.estrelas).toBe(5);
    }
  });
});
