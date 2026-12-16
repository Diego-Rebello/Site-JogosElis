import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MAPA, NO_LARGADA } from '../rael/passeio-na-cidade/mapa.js';
import { avancarPasseio, criarEstadoInicial, linhaDoSemaforo, rotaAteAlvo } from '../rael/passeio-na-cidade/jogo.js';
import {
  abrirPortaLateral, abrirPortas, criarVeiculo, piscarLuzes,
} from '../rael/passeio-na-cidade/cena/veiculos.js';
import {
  FALAS_VEICULOS,
  VEICULOS,
  ehVeiculoDeTrabalho,
  frenteDoVeiculo,
  lerVeiculoSalvo,
  salvarVeiculo,
  traseiraDoVeiculo,
  veiculoDaBusca,
} from '../rael/passeio-na-cidade/veiculos.js';

describe('Passeio na Cidade — veículos de trabalho e escolha no convite (Etapa B1)', () => {
  it('veiculos.js é puro (sem three, sem DOM, sem localStorage direto)', () => {
    const bruto = readFileSync('rael/passeio-na-cidade/veiculos.js', 'utf8');
    const semComentarios = bruto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(semComentarios).not.toMatch(/\bthree\b|localStorage|document\.|window\./);
  });

  it('confere frenteDoVeiculo, traseiraDoVeiculo e propriedades da seção 2.4 e P19 A1', () => {
    expect(VEICULOS.map(v => v.id)).toEqual(['carro', 'bombeiros', 'policia', 'betoneira', 'tanque', 'ambulancia', 'familia', 'helicoptero']);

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
    expect(frenteDoVeiculo('ambulancia')).toBe(2.53);
    expect(traseiraDoVeiculo('ambulancia')).toBe(2.57);

    expect(ehVeiculoDeTrabalho('carro')).toBe(false);
    expect(ehVeiculoDeTrabalho('bombeiros')).toBe(true);
    expect(ehVeiculoDeTrabalho('ambulancia')).toBe(true);
    expect(FALAS_VEICULOS.cartao.bombeiros).toBe('Caminhão de bombeiros! Uóóó, uóóó!');
    expect(FALAS_VEICULOS.cartao.ambulancia).toBe('Ambulância! Ni-nó, ni-nó!');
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
    salvarVeiculo('ambulancia', storage);
    expect(lerVeiculoSalvo(storage)).toBe('ambulancia');
    salvarVeiculo('invalido', storage);
    expect(lerVeiculoSalvo(storage)).toBe('carro');
  });

  it('veiculoDaBusca lê ?veiculo= quando válido e devolve null nos demais casos (P19 A6)', () => {
    expect(veiculoDaBusca('?veiculo=ambulancia')).toBe('ambulancia');
    expect(veiculoDaBusca('?veiculo=xyz')).toBeNull();
    expect(veiculoDaBusca('')).toBeNull();
    expect(veiculoDaBusca('?outra=1')).toBeNull();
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

  it('criarVeiculo("ambulancia") tem 4 rodas, 4 luzes, 2 portas, porta lateral e caixa envolvente compatível (P19 A1, seção 2.5)', () => {
    const prevDoc = globalThis.document;
    globalThis.document = {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          createRadialGradient: () => ({ addColorStop: () => {} }),
          fillRect: () => {},
          fillStyle: '',
        }),
      }),
    };
    let amb;
    try {
      amb = criarVeiculo('ambulancia');
    } finally {
      globalThis.document = prevDoc;
    }

    expect(amb.userData.tipo).toBe('ambulancia');
    expect(amb.userData.rodas).toHaveLength(4);
    expect(amb.userData.luzes).toHaveLength(4);
    expect(amb.userData.portas).toHaveLength(2);
    expect(amb.userData.portaLateral?.pivo).toBeInstanceOf(THREE.Group);
    expect(amb.userData.portaLateral.pivo.visible).toBe(false);

    const caixa = new THREE.Box3().setFromObject(amb.userData.corpo);
    expect(Math.abs(caixa.min.z) * 1.2 + 0.15).toBeCloseTo(frenteDoVeiculo('ambulancia'), 1);
    expect(caixa.max.z * 1.2 + 0.15).toBeCloseTo(traseiraDoVeiculo('ambulancia'), 1);
    expect(Math.abs(Math.abs(caixa.min.z) * 1.2 + 0.15 - 2.53)).toBeLessThanOrEqual(0.03);
    expect(Math.abs(caixa.max.z * 1.2 + 0.15 - 2.57)).toBeLessThanOrEqual(0.03);

    abrirPortas(amb, 1);
    expect(amb.userData.portas[0].rotation.y).toBeCloseTo(-1.92, 6);
    expect(amb.userData.portas[1].rotation.y).toBeCloseTo(1.92, 6);

    // Porta lateral: uma peça só, vai para o lado pedido e some quando fechada.
    const { pivo, vao } = amb.userData.portaLateral;
    abrirPortaLateral(amb, -1, 1);
    expect(pivo.visible).toBe(true);
    expect(vao.visible).toBe(true);
    expect(pivo.position.x).toBeLessThan(0);
    expect(vao.position.x).toBeLessThan(0);
    abrirPortaLateral(amb, 1, 0.5);
    expect(pivo.position.x).toBeGreaterThan(0);
    abrirPortaLateral(amb, 1, 0);
    expect(pivo.visible).toBe(false);
    expect(vao.visible).toBe(false);
  });

  it('piscarLuzes alterna 4 luzes em pares/ímpares e preserva 2 luzes (P19 A1)', () => {
    const fazerLuz = () => ({ material: { emissiveIntensity: 0 }, userData: { brilho: { visible: false } } });
    const v4 = { userData: { luzes: [fazerLuz(), fazerLuz(), fazerLuz(), fazerLuz()] } };
    piscarLuzes(v4, 0, true);
    expect(v4.userData.luzes.map(l => l.userData.brilho.visible)).toEqual([true, false, true, false]);
    piscarLuzes(v4, 1 / 6, true);
    expect(v4.userData.luzes.map(l => l.userData.brilho.visible)).toEqual([false, true, false, true]);

    const v2 = { userData: { luzes: [fazerLuz(), fazerLuz()] } };
    piscarLuzes(v2, 0, true);
    expect(v2.userData.luzes.map(l => l.userData.brilho.visible)).toEqual([true, false]);
    piscarLuzes(v2, 1 / 6, true);
    expect(v2.userData.luzes.map(l => l.userData.brilho.visible)).toEqual([false, true]);
  });
});
