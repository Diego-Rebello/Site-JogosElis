import { describe, expect, it } from 'vitest';
import { criarSorteio } from '../Games/ilhas-dos-dragoes/mundo.js';
import {
  DADOS_ANDAR,
  DISTANCIA_CABECADA,
  PROFUNDIDADE_LIMITE,
  criarEstadoAndar,
  iniciarCabecada,
  obstaculosDoVale,
  passoAndar,
} from '../rael/vale-dos-dinos/andar.js';
import { CAPITULOS_PRONTOS, estrelasDisponiveis } from '../rael/vale-dos-dinos/dados.js';
import {
  criarEstadoEstrelas,
  passoEstrelas,
  podePegarEstrela,
  quebrarEstrelaCabecada,
} from '../rael/vale-dos-dinos/estrelas.js';
import { criarSalvoPadrao } from '../rael/vale-dos-dinos/salvar.js';
import * as V from '../rael/vale-dos-dinos/vale.js';

describe('Vale dos Dinos — Etapa 2A: cabeçada, pedras rachadas e 6 estrelas cabecada', () => {
  it('CAPITULOS_PRONTOS é >= 2 e estrelasDisponiveis(2) inclui as 6 estrelas cabecada', () => {
    expect(CAPITULOS_PRONTOS).toBeGreaterThanOrEqual(2);
    const disp = estrelasDisponiveis(2);
    const cab = disp.filter(e => e.como === 'cabecada');
    expect(cab).toHaveLength(6);
    expect(disp).toHaveLength(48);
  });

  it('só o Tricerátops dá cabeçada e percorre cerca de 3 m em chão livre', () => {
    const rex = criarEstadoAndar({ especie: 'rex', x: 0, z: 34, rumo: 0, alturaDoChao: () => 2 });
    expect(iniciarCabecada(rex)).toBe(false);

    const tri = criarEstadoAndar({ especie: 'tri', x: 0, z: 34, rumo: 0, alturaDoChao: () => 2 });
    expect(iniciarCabecada(tri)).toBe(true);
    expect(iniciarCabecada(tri)).toBe(false); // já em cabeçada

    let total = 0;
    for (let i = 0; i < 60; i += 1) {
      const r = passoAndar(tri, {}, 0.02);
      total += r.andou;
    }
    expect(tri.cabecada).toBeNull();
    expect(total).toBeCloseTo(DISTANCIA_CABECADA, 1);
  });

  it('cabeçada quebra pedra rachada, solta estrela cabecada e permite coleta no ímã', () => {
    const est = criarEstadoEstrelas(criarSalvoPadrao(), { capitulos: 2 });
    const eCab = V.ESTRELAS.find(e => e.como === 'cabecada');
    expect(podePegarEstrela(eCab, { quebrada: false })).toBe(false);

    // Antes de quebrar, não coleta
    expect(passoEstrelas(est, { x: eCab.x, z: eCab.z, especie: 'tri', capitulos: 2 }, 0.05).coletadas).toHaveLength(0);

    // Rex perto gera aviso de dino necessário
    const aviso = passoEstrelas(est, { x: eCab.x, z: eCab.z + 2.4, especie: 'rex', nascidos: ['rex', 'tri'], capitulos: 2 }, 0.05).avisoDino;
    expect(aviso).toEqual({ estrelaId: eCab.id, especieNecessaria: 'tri', nascido: true });

    // Tricerátops dá cabeçada na pedra rachada
    const pedra = { id: eCab.id, origem: 'estrela', x: eCab.x, z: eCab.z, raio: 1.45, tipo: 'pedraRachada' };
    const tri = criarEstadoAndar({ especie: 'tri', x: eCab.x, z: eCab.z + 3.2, rumo: 0 });
    expect(iniciarCabecada(tri)).toBe(true);

    let quebrou = null;
    for (let i = 0; i < 40; i += 1) {
      const r = passoAndar(tri, {}, 0.02, { obstaculos: [pedra] });
      if (r.impacto?.tipo === 'quebrou') quebrou = r.impacto.obstaculo;
    }
    expect(quebrou?.id).toBe(eCab.id);
    // Nunca fica dentro da pedra
    expect(Math.hypot(tri.x - pedra.x, tri.z - pedra.z)).toBeGreaterThanOrEqual(pedra.raio + DADOS_ANDAR.tri.raio);

    expect(quebrarEstrelaCabecada(est, eCab.id, { capitulos: 2 })?.id).toBe(eCab.id);
    expect(est.quebradas.has(eCab.id)).toBe(true);
    expect(quebrarEstrelaCabecada(est, eCab.id, { capitulos: 2 })).toBeNull();

    // Avança a queda curta da estrela
    for (let i = 0; i < 30; i += 1) {
      passoEstrelas(est, { x: tri.x, z: tri.z, especie: 'tri', capitulos: 2 }, 0.03);
    }
    const coletada = passoEstrelas(est, { x: eCab.x, z: eCab.z, especie: 'tri', capitulos: 2 }, 0.03).coletadas;
    expect(coletada.map(e => e.id)).toEqual([eCab.id]);
  });

  it('cabeçada em pedra normal dá boing, não quebra e não atravessa', () => {
    const pedra = { x: 0, z: 24, raio: 1.4, tipo: 'pedra' };
    const tri = criarEstadoAndar({ especie: 'tri', x: 0, z: 27.2, rumo: 0, alturaDoChao: () => 2 });
    iniciarCabecada(tri);
    let deuBoing = false;
    for (let i = 0; i < 50; i += 1) {
      const r = passoAndar(tri, {}, 0.02, { obstaculos: [pedra], alturaDoChao: () => 2 });
      if (r.impacto?.tipo === 'boing') deuBoing = true;
      expect(tri.z).toBeGreaterThan(pedra.z + pedra.raio + DADOS_ANDAR.tri.raio - 0.05);
    }
    expect(deuBoing).toBe(true);
    expect(tri.cabecada).toBeNull();
  });

  it('5.000 cabeçadas ao acaso: nunca entra em obstáculo > 0,2 s, nunca sai do vale nem afunda', () => {
    const obstaculos = obstaculosDoVale();
    const sorteio = criarSorteio(20262026);
    const tri = criarEstadoAndar({ especie: 'tri', x: -46, z: 66, rumo: 0 });
    const dados = DADOS_ANDAR.tri;
    const dt = 0.03;

    for (let c = 0; c < 5000; c += 1) {
      if (c % 25 === 0) {
        tri.rumo = sorteio() * 360;
      }
      iniciarCabecada(tri);
      let tempoDentro = 0;
      for (let s = 0; s < 12; s += 1) {
        passoAndar(tri, {}, dt, { obstaculos });
        expect(Number.isFinite(tri.x) && Number.isFinite(tri.z)).toBe(true);
        expect(Math.hypot(tri.x, tri.z)).toBeLessThanOrEqual(V.RAIO_DO_VALE + 1e-3);
        expect(tri.y).toBeGreaterThanOrEqual(PROFUNDIDADE_LIMITE - 1e-3);
        const dentro = obstaculos.some(o => Math.hypot(tri.x - o.x, tri.z - o.z) < o.raio + dados.raio - 0.02);
        tempoDentro = dentro ? tempoDentro + dt : 0;
        expect(tempoDentro).toBeLessThanOrEqual(0.2);
      }
    }
  });
});
