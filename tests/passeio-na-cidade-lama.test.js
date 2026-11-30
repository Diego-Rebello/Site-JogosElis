import { describe, expect, it } from 'vitest';
import {
  VELOCIDADE_POR_NIVEL,
  alvoAtualDe,
  avancarPasseio,
  criarPasseio,
  missaoAtualDe,
  pularParaMissao,
  rotaAteAlvo,
} from '../rael/passeio-na-cidade/jogo.js';
import { MAPA, POCAS } from '../rael/passeio-na-cidade/mapa.js';
import { falaDaMissao, falaDeAcerto } from '../rael/passeio-na-cidade/missoes.js';
import { FATOR_VELOCIDADE_LAVAGEM } from '../rael/passeio-na-cidade/missoes/lavaRapido.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

function rodarAte(estadoInicial, parar, maxPassos = 5000) {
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

describe('Passeio na Cidade — lama e lava-rápido (Etapa C6, seção 1.4)', () => {
  it('produz as falas exatas do Apêndice A.3', () => {
    expect(falaDeAcerto({ tipo: 'lama' })).toBe('Ih! O carro ficou sujo de lama!');
    expect(falaDaMissao({ tipo: 'lavaRapido' })).toBe('Vamos ao lava-rápido deixar o carro limpinho!');
    expect(falaDeAcerto({ tipo: 'lavaRapido' })).toBe('Que carro limpinho e brilhante!');
  });

  it('passar na poça suja o carro sem parar nem reduzir velocidade fora do lava-rápido', () => {
    for (const poca of POCAS) {
      const estado = criarPasseio({
        nivel: 'longo',
        missoes: [{ tipo: 'lama' }, { tipo: 'lavaRapido' }, { tipo: 'garagem' }],
        lugarForcado: poca.id,
      });
      const { estado: aposLama, eventos } = rodarAte(estado, e => e.indiceMissao >= 1);
      expect(aposLama.sujo).toBe(true);
      expect(aposLama.indiceMissao).toBe(1);
      expect(eventos.some(e => e.tipo === 'carroSujou' && e.pocaId === poca.id)).toBe(true);
      expect(eventos.some(e => e.tipo === 'paradaNoAlvo')).toBe(false);

      // Carro sujo mantém velocidade normal na rua (até 5 m/s no longo) fora do pórtico.
      let acelerando = aposLama;
      let vMaxObservada = 0;
      for (let i = 0; i < 300 && !acelerando.lavando; i += 1) {
        const rota = rotaAteAlvo(acelerando, MAPA);
        const p = avancarPasseio(acelerando, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA);
        acelerando = p.estado;
        vMaxObservada = Math.max(vMaxObservada, acelerando.carro.velocidade);
      }
      expect(vMaxObservada).toBeCloseTo(VELOCIDADE_POR_NIVEL.longo, 1);
    }
  });

  it('lava-rápido reduz velocidade a 0,4x dentro do pórtico e limpa o carro ao sair', () => {
    let estado = pularParaMissao(
      criarPasseio({ nivel: 'longo', sortear: geradorComSemente(12) }),
      'lavaRapido',
      MAPA,
    );
    expect(estado.sujo).toBe(true);
    expect(missaoAtualDe(estado)?.tipo).toBe('lavaRapido');
    expect(alvoAtualDe(estado, MAPA)?.id).toBe('lava-rapido');

    const velocidadesDentro = [];
    const eventos = [];
    for (let i = 0; i < 1200 && missaoAtualDe(estado)?.tipo === 'lavaRapido'; i += 1) {
      const rota = rotaAteAlvo(estado, MAPA);
      const p = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA);
      estado = p.estado;
      eventos.push(...p.eventos);
      if (estado.lavando) velocidadesDentro.push(estado.carro.velocidade);
    }
    expect(velocidadesDentro.length).toBeGreaterThan(10);
    const tetoLavando = VELOCIDADE_POR_NIVEL.longo * FATOR_VELOCIDADE_LAVAGEM;
    expect(Math.min(...velocidadesDentro)).toBeLessThanOrEqual(tetoLavando + 0.05);
    expect(velocidadesDentro.at(-1)).toBeCloseTo(tetoLavando, 1);
    expect(estado.sujo).toBe(false);
    expect(estado.lavando).toBe(false);
    expect(estado.feitos.lavagens).toBe(1);
    expect(eventos.some(e => e.tipo === 'lavandoComecou')).toBe(true);
    expect(eventos.some(e => e.tipo === 'carroLavado')).toBe(true);
  });

  it('passeio livre suja ao passar na poça e limpa no lava-rápido', () => {
    let estado = criarPasseio({ nivel: 'livre' });
    estado = {
      ...estado,
      carro: {
        ...estado.carro,
        no: null,
        direcao: 'sul',
        trecho: {
          de: 'x22z-22',
          para: 'x22z0',
          comprimento: 22,
          distancia: 12,
          direcaoAnterior: 'sul',
        },
      },
    };
    const evLama = [];
    for (let i = 0; i < 150 && !estado.sujo; i += 1) {
      const p = avancarPasseio(estado, 1 / 30, { seta: 'cima', segurando: true }, MAPA);
      estado = p.estado;
      evLama.push(...p.eventos);
    }
    expect(estado.sujo).toBe(true);
    expect(evLama.some(e => e.tipo === 'carroSujou')).toBe(true);

    estado = {
      ...estado,
      carro: {
        ...estado.carro,
        no: null,
        direcao: 'sul',
        velocidade: 0,
        trecho: {
          de: 'x-22z-22',
          para: 'x-22z0',
          comprimento: 22,
          distancia: 6,
          direcaoAnterior: 'sul',
        },
      },
    };
    const evLava = [];
    for (let i = 0; i < 240; i += 1) {
      const p = avancarPasseio(estado, 1 / 30, { seta: 'cima', segurando: true }, MAPA);
      estado = p.estado;
      evLava.push(...p.eventos);
      if (p.eventos.some(e => e.tipo === 'carroLavado')) break;
    }
    expect(estado.sujo).toBe(false);
    expect(estado.lavando).toBe(false);
    expect(evLava.some(e => e.tipo === 'lavandoComecou')).toBe(true);
    expect(evLava.some(e => e.tipo === 'carroLavado')).toBe(true);
  });

  it('completa o passeio longo com lama e lava-rápido em 20 sementes sem travar', () => {
    for (let s = 1; s <= 20; s += 1) {
      const estado = criarPasseio({
        nivel: 'longo',
        missoes: [{ tipo: 'lama' }, { tipo: 'lavaRapido' }, { tipo: 'garagem' }],
        sortear: geradorComSemente(s * 613),
      });
      const { estado: fim } = rodarAte(estado, e => e.indiceMissao >= e.missoes.length - 1, 11000);
      expect(fim.sujo).toBe(false);
      expect(fim.lavando).toBe(false);
      expect(fim.feitos.lavagens).toBe(1);
    }
  });
});
