import { describe, expect, it } from 'vitest';
import { criarSorteio } from '../Games/ilhas-dos-dragoes/mundo.js';
import { CHAVE_SALVO } from '../rael/vale-dos-dinos/chaves.js';
import { CAPITULOS_PRONTOS, ORDEM_DINOS, estrelasDisponiveis } from '../rael/vale-dos-dinos/dados.js';
import {
  RAIO_IMA,
  criarEstadoEstrelas,
  derrubarEstrelasComRugido,
  passoEstrelas,
  resumoRegiao,
} from '../rael/vale-dos-dinos/estrelas.js';
import {
  carregarSalvo,
  criarSalvoPadrao,
  gravarSalvo,
  normalizar,
} from '../rael/vale-dos-dinos/salvar.js';
import * as V from '../rael/vale-dos-dinos/vale.js';

function criarArmazenamento(inicial = {}) {
  const mapa = new Map(Object.entries(inicial));
  return {
    getItem: k => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => { mapa.set(k, String(v)); },
    removeItem: k => { mapa.delete(k); },
  };
}

describe('Vale dos Dinos — Etapa 1A: estrelas e jogo salvo', () => {
  it('pega estrela do chão com ímã (<= 2,4 m) e uma única vez', () => {
    const salvo = criarSalvoPadrao();
    const est = criarEstadoEstrelas(salvo, { capitulos: CAPITULOS_PRONTOS });
    const e1 = V.ESTRELAS.find(e => e.id === 'e01');

    // Longe do ímã não pega.
    const longe = passoEstrelas(est, { x: e1.x, z: e1.z + RAIO_IMA + 0.3, especie: 'rex' }, 0.05);
    expect(longe.coletadas).toHaveLength(0);
    expect(est.pegas.has('e01')).toBe(false);

    // Dentro do ímã pega e entra em voo.
    const perto = passoEstrelas(est, { x: e1.x, z: e1.z + RAIO_IMA - 0.1, especie: 'rex' }, 0.05);
    expect(perto.coletadas.map(e => e.id)).toEqual(['e01']);
    expect(est.pegas.has('e01')).toBe(true);
    expect(est.voando).toHaveLength(1);

    // Passar de novo não duplica.
    const deNovo = passoEstrelas(est, { x: e1.x, z: e1.z, especie: 'rex' }, 0.05);
    expect(deNovo.coletadas).toHaveLength(0);
    expect(est.pegas.size).toBe(1);
  });

  it('estrela rugido só pode ser pega depois de cair da árvore', () => {
    const est = criarEstadoEstrelas(criarSalvoPadrao(), { capitulos: CAPITULOS_PRONTOS });
    const eRugido = V.ESTRELAS.find(e => e.como === 'rugido');

    // Antes do rugido não pega.
    const antes = passoEstrelas(est, { x: eRugido.x, z: eRugido.z, especie: 'rex' }, 0.05);
    expect(antes.coletadas).toHaveLength(0);

    // Rugir perto derruba.
    const derrubadas = derrubarEstrelasComRugido(est, { x: eRugido.x, z: eRugido.z + 4 });
    expect(derrubadas.map(e => e.id)).toContain(eRugido.id);

    for (let i = 0; i < 60; i += 1) {
      passoEstrelas(est, { x: 0, z: 34, especie: 'rex' }, 0.05);
    }
    expect(est.caidas.has(eRugido.id)).toBe(true);

    // Agora pega.
    const depois = passoEstrelas(est, { x: eRugido.x, z: eRugido.z, especie: 'rex' }, 0.05);
    expect(depois.coletadas.map(e => e.id)).toEqual([eRugido.id]);
  });

  it('disponíveis na Fase 1 são só chao e rugido; completar região dispara evento uma vez', () => {
    const disp = estrelasDisponiveis(1);
    expect(disp.every(e => e.como === 'chao' || e.como === 'rugido')).toBe(true);
    expect(resumoRegiao(criarEstadoEstrelas(criarSalvoPadrao()), 'clareira').total).toBe(10);

    const est = criarEstadoEstrelas(criarSalvoPadrao(), { capitulos: 1 });
    const daClareira = disp.filter(e => e.regiao === 'clareira');
    let concluiu = null;
    for (const e of daClareira) {
      const r = passoEstrelas(est, { x: e.x, z: e.z, especie: 'rex' }, 0.05);
      if (r.completouRegiao) concluiu = r.completouRegiao;
    }
    expect(concluiu).toBe('clareira');
    expect(resumoRegiao(est, 'clareira').pegas).toBe(10);
  });

  it('gravarSalvo e carregarSalvo devolvem o mesmo estado e lidam com armazenamento bloqueado', () => {
    const arm = criarArmazenamento();
    const estado = {
      versao: 1,
      dino: 'tri',
      nascidos: ['rex', 'tri'],
      estrelas: ['e01', 'e02', 'e03'],
      missoes: { m1: { feita: true, vezes: 1 } },
      parciais: { m1: [false, true, false] },
      atual: { id: 'm2', itens: [true, false, false] },
      posicao: { x: 4.5, z: 22.25, rumo: 90 },
    };
    expect(gravarSalvo(estado, arm)).toBe(true);
    expect(carregarSalvo(arm)).toEqual(estado);

    // Armazenamento bloqueado não quebra.
    const bloqueado = {
      getItem() { throw new Error('SecurityError'); },
      setItem() { throw new Error('QuotaExceededError'); },
    };
    expect(carregarSalvo(bloqueado)).toEqual(criarSalvoPadrao());
    expect(gravarSalvo(estado, bloqueado)).toBe(false);
    expect(carregarSalvo(null)).toEqual(criarSalvoPadrao());
    expect(gravarSalvo(estado, null)).toBe(false);
  });

  it('500 salvos estragados ao acaso não quebram e sempre devolvem um estado válido', () => {
    const sorteio = criarSorteio(20261221);
    const idsEstrelas = new Set(V.ESTRELAS.map(e => e.id));
    const lixo = [
      null, undefined, '', '{quebrado', '[]', '123', 'true', 'null',
      0, -1, NaN, Infinity, true, false, [], ['rex', 99],
      { versao: 99, dino: 'dragao', nascidos: 'nao', estrelas: [1, 'e99', 'e01', 'e01'] },
      { dino: 'braq', nascidos: ['rex'], posicao: { x: 70, z: -2, rumo: 0 } },
      { dino: 'rex', nascidos: ['rex'], posicao: { x: 0, z: -72, rumo: NaN } },
      { dino: 'rex', nascidos: ['rex'], posicao: { x: 999, z: 999, rumo: -45 } },
      { missoes: { m1: 'x', m99: { feita: true, vezes: 2 }, __proto__: { hacked: true } } },
      { atual: { id: 'm1', itens: ['sim', 0, null, true] } },
      { atual: { id: 'm99', itens: [true] } },
    ];

    for (let i = 0; i < 500; i += 1) {
      let bruto;
      if (i < lixo.length) {
        bruto = lixo[i];
      } else {
        const tipo = Math.floor(sorteio() * 5);
        if (tipo === 0) bruto = JSON.stringify({ x: sorteio() }).slice(0, Math.floor(sorteio() * 10));
        else if (tipo === 1) bruto = { dino: sorteio() < 0.5 ? 'tri' : 'invalido', nascidos: sorteio() < 0.5 ? ['tri', 42] : null };
        else if (tipo === 2) bruto = { posicao: { x: (sorteio() - 0.5) * 400, z: (sorteio() - 0.5) * 400, rumo: (sorteio() - 0.5) * 720 } };
        else if (tipo === 3) bruto = { estrelas: Array.from({ length: 6 }, () => (sorteio() < 0.5 ? `e0${Math.ceil(sorteio() * 9)}` : 'e99')) };
        else bruto = { missoes: { m1: { feita: sorteio() < 0.5, vezes: (sorteio() - 0.5) * 10 } }, atual: { id: `m${Math.ceil(sorteio() * 15)}`, itens: [sorteio() < 0.5, 'x'] } };
      }

      const norm = normalizar(bruto);
      expect(norm.versao).toBe(1);
      expect(ORDEM_DINOS).toContain(norm.dino);
      expect(norm.nascidos).toContain('rex');
      expect(norm.nascidos).toContain(norm.dino);
      expect(new Set(norm.estrelas).size).toBe(norm.estrelas.length);
      for (const id of norm.estrelas) expect(idsEstrelas.has(id)).toBe(true);
      expect(Number.isFinite(norm.posicao.x)).toBe(true);
      expect(Number.isFinite(norm.posicao.z)).toBe(true);
      expect(Number.isFinite(norm.posicao.rumo)).toBe(true);
      expect(Math.hypot(norm.posicao.x, norm.posicao.z)).toBeLessThanOrEqual(V.RAIO_DO_VALE + 1e-6);
      if (norm.atual) {
        expect(norm.atual.id).toMatch(/^m([1-9]|1[0-2])$/);
        expect(norm.atual.itens.every(v => typeof v === 'boolean')).toBe(true);
      }
      expect(CHAVE_SALVO).toBe('jogos-elis:vale-dos-dinos');
    }
  });
});
