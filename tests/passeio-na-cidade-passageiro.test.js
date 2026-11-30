import { describe, expect, it } from 'vitest';
import {
  alvoAtualDe,
  avancarPasseio,
  criarPasseio,
  missaoAtualDe,
  rotaAteAlvo,
} from '../rael/passeio-na-cidade/jogo.js';
import { LOJAS, MAPA, PONTOS } from '../rael/passeio-na-cidade/mapa.js';
import { falaDaMissao, falaDeAcerto, falaDeErro } from '../rael/passeio-na-cidade/missoes.js';
import { BICHOS, LISTA_BICHOS } from '../rael/passeio-na-cidade/missoes/passageiro.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

function rodarAte(estadoInicial, parar, maxPassos = 4000) {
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

describe('Passeio na Cidade — passageiros (Etapa C4, seção 1.4)', () => {
  it('produz as falas exatas do Apêndice A.3 para cada bicho e loja', () => {
    const padaria = LOJAS.find(l => l.loja === 'padaria');
    const frutas = LOJAS.find(l => l.loja === 'frutas');
    for (const bicho of LISTA_BICHOS) {
      const m = { tipo: 'passageiro', bicho, destino: padaria };
      expect(falaDaMissao(m, { passageiro: null }))
        .toBe(`Tem um ${BICHOS[bicho].nome} esperando no ponto de ônibus!`);
      expect(falaDaMissao(m, { passageiro: { bicho } }))
        .toBe(`O ${BICHOS[bicho].nome} entrou! Ele quer ir à padaria.`);
      expect(falaDeAcerto(m, { tipo: 'ponto' }))
        .toBe(`O ${BICHOS[bicho].nome} entrou! Ele quer ir à padaria.`);
      expect(falaDeAcerto(m, { tipo: 'loja' }))
        .toBe(`Chegamos! Tchau, ${BICHOS[bicho].nome}!`);
    }
    expect(falaDeErro({ tipo: 'passageiro', destino: frutas }, { tipo: 'loja', loja: 'padaria' }))
      .toBe('Essa é a padaria. Procure a placa da maçã!');
  });

  it('embarca no ponto de ônibus, vai à loja certa e completa com 1 passageiro por vez', () => {
    const pontosVistos = new Set();
    const bichosVistos = new Set();
    let ultimoPonto = null;
    for (let semente = 1; semente <= 25; semente += 1) {
      const estado = criarPasseio({
        nivel: 'longo',
        missoes: [{ tipo: 'passageiro' }, { tipo: 'garagem' }],
        sortear: geradorComSemente(semente * 131),
        historico: ultimoPonto ? { passageiro: [ultimoPonto] } : {},
      });
      const m = missaoAtualDe(estado);
      expect(m.tipo).toBe('passageiro');
      expect(m.ponto.id).not.toBe(ultimoPonto);
      ultimoPonto = m.ponto.id;
      pontosVistos.add(m.ponto.id);
      bichosVistos.add(m.bicho);
      expect(alvoAtualDe(estado, MAPA)?.id).toBe(m.ponto.id);

      const embarque = rodarAte(estado, e => Boolean(e.passageiro));
      expect(embarque.estado.passageiro).toEqual({
        bicho: m.bicho,
        destino: m.destino.loja,
        lojaId: m.destino.id,
        pontoId: m.ponto.id,
      });
      expect(embarque.estado.indiceMissao).toBe(0);
      expect(alvoAtualDe(embarque.estado, MAPA)?.id).toBe(m.destino.id);
      expect(embarque.eventos.some(e => e.tipo === 'passageiroEntrou' && e.bicho === m.bicho)).toBe(true);

      const desembarque = rodarAte(embarque.estado, e => e.indiceMissao > 0);
      expect(desembarque.estado.indiceMissao).toBe(1);
      expect(desembarque.estado.passageiro).toBeNull();
      expect(desembarque.estado.feitos.passageiros).toBe(1);
      expect(desembarque.eventos.some(e => e.tipo === 'passageiroDesceu' && e.lojaId === m.destino.id)).toBe(true);
    }
    expect(pontosVistos.size).toBe(PONTOS.length);
    expect(bichosVistos.size).toBeGreaterThanOrEqual(3);
  });

  it('parar na loja errada com passageiro a bordo incrementa tentativas e mantém o passageiro', () => {
    let estado = criarPasseio({
      nivel: 'longo',
      missoes: [{ tipo: 'passageiro' }, { tipo: 'garagem' }],
      lugarForcado: 'ponto-a',
      sortear: geradorComSemente(77),
    });
    const embarque = rodarAte(estado, e => Boolean(e.passageiro));
    estado = embarque.estado;
    const m = missaoAtualDe(estado);
    // Escolhe uma loja errada e sentido contrário à rota certa para testar parada errada.
    let lojaErrada = null;
    let deId = null;
    let paraId = null;
    for (const cand of MAPA.lojas) {
      if (cand.id === m.destino.id) continue;
      const [a0, b0] = cand.aresta;
      for (const [dCand, pCand] of [[a0, b0], [b0, a0]]) {
        const aCand = MAPA.nos[dCand];
        const bCand = MAPA.nos[pCand];
        const dxC = bCand.x - aCand.x;
        const dzC = bCand.z - aCand.z;
        const compC = Math.hypot(dxC, dzC) || 1;
        const dirC = Math.abs(dxC) >= Math.abs(dzC)
          ? (dxC > 0 ? 'leste' : 'oeste')
          : (dzC > 0 ? 'sul' : 'norte');
        const distC = ((cand.parada.x - aCand.x) * dxC + (cand.parada.z - aCand.z) * dzC) / compC;
        const probe = {
          ...estado,
          carro: {
            ...estado.carro,
            no: null,
            direcao: dirC,
            paradoNoAlvo: null,
            trecho: {
              de: dCand,
              para: pCand,
              comprimento: compC,
              distancia: Math.max(0.5, distC - 5),
              direcaoAnterior: dirC,
            },
          },
        };
        const setaCand = { sul: 'cima', norte: 'baixo', leste: 'esquerda', oeste: 'direita' }[dirC];
        const rota = rotaAteAlvo(probe, MAPA);
        if (!rota || rota.proximaSeta !== setaCand) {
          lojaErrada = cand;
          deId = dCand;
          paraId = pCand;
          break;
        }
      }
      if (lojaErrada) break;
    }
    expect(lojaErrada).not.toBeNull();
    const a = MAPA.nos[deId];
    const b = MAPA.nos[paraId];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const comp = Math.hypot(dx, dz) || 1;
    const dir = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'leste' : 'oeste') : (dz > 0 ? 'sul' : 'norte');
    const dirParaSeta = { sul: 'cima', norte: 'baixo', leste: 'esquerda', oeste: 'direita' };
    const distEixo = ((lojaErrada.parada.x - a.x) * dx + (lojaErrada.parada.z - a.z) * dz) / comp;
    estado = {
      ...estado,
      carro: {
        ...estado.carro,
        no: null,
        direcao: dir,
        velocidade: 0,
        pedido: null,
        paradoNoAlvo: null,
        alvoIgnorado: null,
        setaRetidaAoParar: null,
        paradoNoSinal: false,
        trecho: {
          de: deId,
          para: paraId,
          comprimento: comp,
          distancia: Math.max(0.5, distEixo - 5),
          direcaoAnterior: dir,
        },
      },
    };
    const paradas = [];
    for (let i = 0; i < 300; i += 1) {
      const passo = avancarPasseio(estado, 1 / 30, { seta: dirParaSeta[dir], segurando: true }, MAPA);
      estado = passo.estado;
      paradas.push(...passo.eventos);
      if (passo.eventos.some(e => e.tipo === 'alvoErrado')) break;
    }
    expect(paradas.some(e => e.tipo === 'alvoErrado' && e.alvo?.id === lojaErrada.id)).toBe(true);
    expect(estado.tentativas).toBe(1);
    expect(estado.passageiro?.bicho).toBe(m.bicho);
    expect(estado.indiceMissao).toBe(0);
  });

  it('completa o passeio longo com passageiro sem travar em 20 sementes', () => {
    for (let s = 1; s <= 20; s += 1) {
      const estado = criarPasseio({
        nivel: 'longo',
        missoes: [{ tipo: 'passageiro' }, { tipo: 'garagem' }],
        sortear: geradorComSemente(s * 509),
      });
      const { estado: fim } = rodarAte(estado, e => e.indiceMissao >= e.missoes.length - 1, 9000);
      expect(fim.feitos.passageiros).toBe(1);
      expect(fim.passageiro).toBeNull();
    }
  });
});
