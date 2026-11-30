import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAPA, NO_LARGADA } from '../rael/passeio-na-cidade/mapa.js';
import { avancarPasseio, criarEstadoInicial, linhaDoSemaforo, rotaAteAlvo } from '../rael/passeio-na-cidade/jogo.js';
import {
  FALAS_VEICULOS,
  VEICULOS,
  ehVeiculoDeTrabalho,
  frenteDoVeiculo,
  lerVeiculoSalvo,
  salvarVeiculo,
  traseiraDoVeiculo,
} from '../rael/passeio-na-cidade/veiculos.js';

describe('Passeio na Cidade — veículos de trabalho e escolha no convite (Etapa B1)', () => {
  it('veiculos.js é puro (sem three, sem DOM, sem localStorage direto)', () => {
    const bruto = readFileSync('rael/passeio-na-cidade/veiculos.js', 'utf8');
    const semComentarios = bruto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(semComentarios).not.toMatch(/\bthree\b|localStorage|document\.|window\./);
  });

  it('confere frenteDoVeiculo, traseiraDoVeiculo e propriedades da seção 2.4', () => {
    expect(VEICULOS.map(v => v.id)).toEqual(['carro', 'bombeiros', 'policia', 'betoneira', 'tanque']);

    expect(frenteDoVeiculo('carro')).toBe(1.56);
    expect(traseiraDoVeiculo('carro')).toBe(1.56);
    expect(frenteDoVeiculo('bombeiros')).toBe(2.48);
    expect(traseiraDoVeiculo('bombeiros')).toBe(2.43);
    expect(frenteDoVeiculo('policia')).toBe(1.56);
    expect(traseiraDoVeiculo('policia')).toBe(1.56);
    expect(frenteDoVeiculo('betoneira')).toBe(2.48);
    expect(traseiraDoVeiculo('betoneira')).toBe(3.09);
    expect(frenteDoVeiculo('tanque')).toBe(2.48);
    expect(traseiraDoVeiculo('tanque')).toBe(2.10);

    expect(ehVeiculoDeTrabalho('carro')).toBe(false);
    expect(ehVeiculoDeTrabalho('bombeiros')).toBe(true);
    expect(FALAS_VEICULOS.cartao.bombeiros).toBe('Caminhão de bombeiros! Uóóó, uóóó!');
  });

  it('guarda e lê o veículo salvo, usando carro azul como padrão sem localStorage', () => {
    expect(lerVeiculoSalvo(null)).toBe('carro');
    expect(lerVeiculoSalvo(undefined)).toBe('carro');
    expect(lerVeiculoSalvo({ getItem: () => { throw new Error('bloqueado'); } })).toBe('carro');
    expect(lerVeiculoSalvo({ getItem: () => 'inexistente' })).toBe('carro');

    const mapaStorage = new Map();
    const storage = {
      getItem: k => mapaStorage.get(k) ?? null,
      setItem: (k, v) => mapaStorage.set(k, v),
    };
    expect(lerVeiculoSalvo(storage)).toBe('carro');
    salvarVeiculo('betoneira', storage);
    expect(lerVeiculoSalvo(storage)).toBe('betoneira');
    salvarVeiculo('invalido', storage);
    expect(lerVeiculoSalvo(storage)).toBe('carro');
  });

  it('bombeiros para com a frente no ponto da casa e desconta frenteDoVeiculo no semáforo', () => {
    const casaAlvo = MAPA.alvos.find(a => a.tipo === 'casa' && a.numero === 1);
    const linhaCarro = linhaDoSemaforo(MAPA, 'carro');
    const linhaBombeiros = linhaDoSemaforo(MAPA, 'bombeiros');
    expect(linhaCarro.distancia - linhaBombeiros.distancia).toBeCloseTo(
      frenteDoVeiculo('bombeiros') - frenteDoVeiculo('carro'),
      6,
    );

    let estado = criarEstadoInicial({
      nivel: 'curto',
      veiculo: 'bombeiros',
      missoes: [{ tipo: 'casa', numero: 1 }],
      noInicial: NO_LARGADA,
    });
    for (let i = 0; i < 2000 && estado.indiceMissao === 0; i += 1) {
      const rota = rotaAteAlvo(estado, MAPA);
      estado = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA).estado;
    }
    expect(estado.indiceMissao).toBe(1);
    expect(estado.carro.paradoNoAlvo).toBe(casaAlvo.id);
    const noDe = MAPA.nos[estado.carro.trecho.de];
    const noPara = MAPA.nos[estado.carro.trecho.para];
    const ux = (noPara.x - noDe.x) / estado.carro.trecho.comprimento;
    const uz = (noPara.z - noDe.z) / estado.carro.trecho.comprimento;
    const centroX = noDe.x + ux * estado.carro.trecho.distancia;
    const centroZ = noDe.z + uz * estado.carro.trecho.distancia;
    const frenteX = centroX + ux * frenteDoVeiculo('bombeiros');
    const frenteZ = centroZ + uz * frenteDoVeiculo('bombeiros');
    expect(Math.hypot(frenteX - casaAlvo.parada.x, frenteZ - casaAlvo.parada.z)).toBeLessThan(0.15);
  });

  it('acionar sirene liga luzes por 3 s e emite sireneLigada', () => {
    const inicial = criarEstadoInicial({ nivel: 'curto', veiculo: 'policia' });
    const p1 = avancarPasseio(inicial, 1 / 30, { sirene: true }, MAPA);
    expect(p1.eventos.some(e => e.tipo === 'sireneLigada')).toBe(true);
    expect(p1.estado.sirene).toBe(3);
    const p2 = avancarPasseio(p1.estado, 0.1, {}, MAPA);
    expect(p2.estado.sirene).toBeLessThan(p1.estado.sirene);
  });
});
