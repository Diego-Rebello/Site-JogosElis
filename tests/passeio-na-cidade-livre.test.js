import { describe, expect, it } from 'vitest';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import {
  avancarPasseio,
  criarPasseio,
  carroNaCabeceiraDaPonte,
  linhaDoSemaforo,
  saidasDisponiveis,
} from '../rael/passeio-na-cidade/jogo.js';
import { poseDoCarro } from '../rael/passeio-na-cidade/animacoes.js';

function simularLivre(estadoInicial, entradaFn, segundos) {
  let est = estadoInicial;
  const eventos = [];
  const passos = Math.round(segundos / 0.05);
  for (let i = 0; i < passos; i += 1) {
    const entrada = typeof entradaFn === 'function' ? entradaFn(i, est) : entradaFn;
    const res = avancarPasseio(est, 0.05, entrada, MAPA);
    est = res.estado;
    eventos.push(...res.eventos);
  }
  return { estado: est, eventos };
}

describe('Passeio na Cidade — integração da direção livre em jogo.js (Etapa A3)', () => {
  it('cria passeio livre em modo direcao = "livre" com as 4 setas liberadas e poseDoCarro contínua', () => {
    const estado = criarPasseio({ nivel: 'livre', direcao: 'livre' });
    expect(estado.direcao).toBe('livre');
    expect(estado.carro.x).toBeCloseTo(MAPA.carroInicial.x, 4);
    expect(estado.carro.z).toBeCloseTo(MAPA.carroInicial.z, 4);
    expect(saidasDisponiveis(estado, MAPA)).toEqual({
      cima: true, baixo: true, esquerda: true, direita: true,
    });

    const res = simularLivre(estado, { direcaoLivre: { frente: true } }, 1.0);
    expect(res.estado.carro.z).toBeGreaterThan(estado.carro.z + 1.5);
    const pose = poseDoCarro(res.estado, MAPA);
    expect(pose.x).toBeCloseTo(res.estado.carro.x, 5);
    expect(pose.z).toBeCloseTo(res.estado.carro.z, 5);
  });

  it('para no sinal vermelho com contagem 1-2-3 e libera no verde', () => {
    const linha = linhaDoSemaforo(MAPA, 'carro');
    let estado = criarPasseio({ nivel: 'livre', direcao: 'livre' });
    estado = {
      ...estado,
      carro: {
        ...estado.carro,
        x: linha.ponto.x,
        z: linha.ponto.z - 8,
        rumo: Math.PI,
      },
      semaforo: { cor: 'vermelho', tempo: 0, avisado: false, tempoAviso: 0, espera: null },
    };

    const ateParar = simularLivre(estado, { direcaoLivre: { frente: true } }, 2.2);
    expect(ateParar.estado.carro.paradoNoSinal).toBe(true);
    expect(ateParar.eventos.some(e => e.tipo === 'esperandoSinal')).toBe(true);
    expect(saidasDisponiveis(ateParar.estado, MAPA)).toEqual({
      cima: false, baixo: false, esquerda: false, direita: false,
    });

    const ateVerde = simularLivre(ateParar.estado, {}, 3.2);
    expect(ateVerde.estado.carro.paradoNoSinal).toBe(false);
    expect(ateVerde.estado.semaforo.cor).toBe('verde');
    const contagens = [...ateParar.eventos, ...ateVerde.eventos]
      .filter(e => e.tipo === 'contagemSinal')
      .map(e => e.numero);
    expect(contagens).toEqual([1, 2, 3]);
    expect(ateVerde.eventos.some(e => e.tipo === 'sinalVerde')).toBe(true);
  });

  it('suja na poça de lama e lava ao atravessar o pórtico do lava-rápido', () => {
    let estado = criarPasseio({ nivel: 'livre', direcao: 'livre' });
    const poca = MAPA.pocas[0];
    estado = {
      ...estado,
      carro: { ...estado.carro, x: poca.x, z: poca.z - 2.5, rumo: Math.PI },
    };

    const naLama = simularLivre(estado, { direcaoLivre: { frente: true } }, 1.2);
    expect(naLama.estado.sujo).toBe(true);
    expect(naLama.eventos.some(e => e.tipo === 'carroSujou')).toBe(true);

    // Coloca antes do lava-rápido na rua x = -22
    const lava = MAPA.lavaRapido;
    const antesLava = {
      ...naLama.estado,
      carro: {
        ...naLama.estado.carro,
        x: lava.x - 1.1,
        z: lava.z - 4.0,
        rumo: Math.PI,
        velocidade: 4.0,
        marchaAuto: true,
      },
    };
    const noLava = simularLivre(antesLava, { direcaoLivre: { frente: true } }, 3.2);
    expect(noLava.eventos.some(e => e.tipo === 'lavandoComecou')).toBe(true);
    expect(noLava.eventos.some(e => e.tipo === 'carroLavado')).toBe(true);
    expect(noLava.estado.sujo).toBe(false);
  });

  it('emite avisoBatidas em 3 batidas e libera com desatolar após 3 s preso', () => {
    let estado = criarPasseio({ nivel: 'livre', direcao: 'livre', nivelAjudas: 'longo' });
    estado = {
      ...estado,
      carro: { ...estado.carro, x: -10.5, z: 3.0, rumo: Math.PI },
    };

    const presoRes = simularLivre(estado, { direcaoLivre: { frente: true } }, 3.5);
    expect(presoRes.estado.carro.preso).toBe(true);
    // A criança não lê: o botão “Voltar para a rua” vem com fala (evento único, sem repetir).
    expect(presoRes.eventos.filter(e => e.tipo === 'ficouPreso')).toHaveLength(1);

    const solto = avancarPasseio(presoRes.estado, 0.05, { direcaoLivre: { desatolar: true } }, MAPA);
    expect(solto.estado.carro.preso).toBe(false);
    expect(solto.eventos.some(e => e.tipo === 'voltouParaRua')).toBe(true);
  });

  it('ponte erguida: barra o carro e oferece “Baixar a ponte” nas duas cabeceiras', () => {
    let estado = criarPasseio({ nivel: 'livre', direcao: 'livre' });
    // Do lado do parque, virado para o norte (rumo 0), perto da cabeceira sul.
    estado = { ...estado, carro: { ...estado.carro, x: 1.1, z: MAPA.rio.sul + 4, rumo: 0 } };
    const subiu = simularLivre(estado, (i) => (i === 0 ? { tocou: 'alavanca' } : {}), 3);
    expect(subiu.eventos.some(e => e.tipo === 'ponteSubindo')).toBe(true);
    expect(subiu.estado.ponte.baixa).toBe(false);
    expect(carroNaCabeceiraDaPonte(subiu.estado, MAPA)).toBe(true);

    // Segurando ↑, o carro não entra no vão da ponte erguida.
    const barrado = simularLivre(subiu.estado, { direcaoLivre: { frente: true } }, 2);
    expect(barrado.estado.carro.z).toBeGreaterThan(MAPA.rio.sul);

    // Do outro lado também aparece; longe da ponte, não.
    const norte = { ...subiu.estado, carro: { ...subiu.estado.carro, x: -1.1, z: MAPA.rio.norte - 3 } };
    expect(carroNaCabeceiraDaPonte(norte, MAPA)).toBe(true);
    const longe = { ...subiu.estado, carro: { ...subiu.estado.carro, x: -1.1, z: -8 } };
    expect(carroNaCabeceiraDaPonte(longe, MAPA)).toBe(false);

    // O botão baixa a ponte e o carro atravessa para a cidade.
    const baixou = simularLivre(barrado.estado, (i) => (i === 0 ? { tocou: 'alavanca' } : {}), 4);
    expect(baixou.estado.ponte.baixa).toBe(true);
    const atravessou = simularLivre(baixou.estado, { direcaoLivre: { frente: true } }, 3);
    expect(atravessou.estado.carro.z).toBeLessThan(MAPA.rio.norte);
  });
});
