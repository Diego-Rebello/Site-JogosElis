import { describe, expect, it } from 'vitest';
import {
  avancarPasseio,
  criarPasseio,
  missaoAtualDe,
  rotaAteAlvo,
} from '../rael/passeio-na-cidade/jogo.js';
import { LOJAS, MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { falaDaMissao, falaDeAcerto, falaDeErro } from '../rael/passeio-na-cidade/missoes.js';
import { missaoLoja } from '../rael/passeio-na-cidade/missoes/loja.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

function rodarAte(estadoInicial, parar, maxPassos = 3000) {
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

describe('Passeio na Cidade — missão loja e bagageiro (Etapa C2, seção 1.4)', () => {
  it('produz as falas exatas do Apêndice A.3 para todas as 4 lojas', () => {
    expect(falaDaMissao({ tipo: 'loja', loja: 'bolo' })).toBe('Vamos à loja de bolo! Procure a placa do bolo!');
    expect(falaDaMissao({ tipo: 'loja', loja: 'pizzaria' })).toBe('Vamos à pizzaria! Procure a placa da pizza!');
    expect(falaDaMissao({ tipo: 'loja', loja: 'padaria' })).toBe('Vamos à padaria! Procure a placa do pão!');
    expect(falaDaMissao({ tipo: 'loja', loja: 'frutas' })).toBe('Vamos à loja de frutas! Procure a placa da maçã!');

    expect(falaDeAcerto({ tipo: 'loja', loja: 'bolo' })).toBe('Chegou na loja de bolo! Pegou o bolo!');
    expect(falaDeAcerto({ tipo: 'loja', loja: 'pizzaria' })).toBe('Chegou na pizzaria! Pegou a pizza!');
    expect(falaDeAcerto({ tipo: 'loja', loja: 'padaria' })).toBe('Chegou na padaria! Pegou o pão!');
    expect(falaDeAcerto({ tipo: 'loja', loja: 'frutas' })).toBe('Chegou na loja de frutas! Pegou as frutas!');

    expect(falaDeErro({ tipo: 'loja', loja: 'pizzaria' }, { tipo: 'loja', loja: 'bolo' }))
      .toBe('Essa é a loja de bolo. Procure a placa da pizza!');
  });

  it('sorteia lojas diferentes sem repetir a última e completa todas as 4 com o robô', () => {
    const vistas = new Set();
    let ultima = null;
    for (let semente = 1; semente <= 25; semente += 1) {
      const estado = criarPasseio({
        nivel: 'curto',
        missoes: [{ tipo: 'loja' }, { tipo: 'garagem' }],
        // Sementes espaçadas evitam o viés do primeiro valor do mulberry32 em múltiplos pequenos.
        sortear: geradorComSemente(semente * 7919 + 97),
        historico: ultima ? { loja: [ultima] } : {},
      });
      const missao = missaoAtualDe(estado);
      expect(missao.tipo).toBe('loja');
      expect(missao.lugar.id).not.toBe(ultima);
      ultima = missao.lugar.id;
      vistas.add(missao.loja);

      const { estado: fim, eventos } = rodarAte(estado, e => e.indiceMissao > 0);
      expect(fim.indiceMissao).toBe(1);
      expect(fim.itens).toEqual([missao.item]);
      expect(fim.feitos.lojas).toContain(missao.loja);
      expect(eventos.some(e => e.tipo === 'itemNoCarro' && e.item === missao.item)).toBe(true);
    }
    expect(vistas.size).toBe(LOJAS.length);
  });

  it('parar na loja errada conta tentativa e emite fala de erro sem cumprir a missão', () => {
    const bolo = MAPA.lojas.find(l => l.id === 'loja-bolo');
    const pizzaria = MAPA.lojas.find(l => l.id === 'loja-pizzaria');
    let estado = criarPasseio({
      nivel: 'curto',
      missoes: [{ tipo: 'loja' }, { tipo: 'garagem' }],
      lugarForcado: 'loja-pizzaria',
    });
    // Coloca o carro na rua z = -22 indo para oeste (sentido contrário à pizzaria) antes da loja de bolo.
    estado = {
      ...estado,
      carro: {
        ...estado.carro,
        no: null,
        direcao: 'oeste',
        trecho: {
          de: 'x0z-22',
          para: 'x-22z-22',
          comprimento: 22,
          distancia: 5,
          direcaoAnterior: 'oeste',
        },
      },
    };
    let res = { estado, eventos: [] };
    for (let i = 0; i < 200 && res.estado.tentativas === 0; i += 1) {
      const passo = avancarPasseio(res.estado, 1 / 30, { seta: 'direita', segurando: true }, MAPA);
      res.estado = passo.estado;
      res.eventos.push(...passo.eventos);
    }
    const erro = res.eventos.find(e => e.tipo === 'alvoErrado');
    expect(erro).toBeDefined();
    expect(erro.alvo.id).toBe(bolo.id);
    expect(res.estado.tentativas).toBe(1);
    expect(res.estado.indiceMissao).toBe(0);
    expect(missaoLoja.ehCerto(missaoAtualDe(res.estado), pizzaria)).toBe(true);
  });
});
