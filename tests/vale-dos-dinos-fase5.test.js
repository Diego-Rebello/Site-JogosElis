import { describe, expect, it } from 'vitest';
import * as V from '../rael/vale-dos-dinos/vale.js';
import { MISSOES } from '../rael/vale-dos-dinos/dados.js';
import { DANCAS, FOGOS, RAIO_COMECAR, RAIO_DA_FESTA, TEMPO_ANOITECER, TEMPO_DANCA, criarFesta, dancar, dancasQueFaltam, passoFesta, podeDancar } from '../rael/vale-dos-dinos/festa.js';
import { criarEstadoMissoes, passoMissoes, sincronizarSalvoMissoes } from '../rael/vale-dos-dinos/missoes.js';
import { iconeAcaoContextual } from '../rael/vale-dos-dinos/acao-contextual.js';
import { formaDoFogo, gestoDaDanca, lugarNoCeu } from '../rael/vale-dos-dinos/cena/festa-3d.js';

const TODOS = ['rex', 'tri', 'braq', 'ptero'];
const ONZE = MISSOES.filter(m => m.id !== 'm12').map(m => m.id);
const feitas = (ids = ONZE) => Object.fromEntries(ids.map(id => [id, { feita: true, vezes: 1 }]));
const pronto = (ids, extra = {}) => criarEstadoMissoes({ nascidos: TODOS, missoes: feitas(ids), ...extra });
const noNinho = { x: V.NINHO.x, z: V.NINHO.z + 6, y: 0, especie: 'rex', voo: null };

describe('5A — a festa', () => {
  it('só abre com as outras 11 missões, e não pede as 60 estrelas', () => {
    expect(podeDancar(criarFesta(), pronto(ONZE.slice(0, 10)), noNinho)).toBe(false);
    expect(dancasQueFaltam(pronto(ONZE.slice(0, 10)))).toBe(0);
    expect(podeDancar(criarFesta(), pronto(), noNinho)).toBe(true);
    expect(dancasQueFaltam(pronto())).toBe(5);
  });

  it('começa só perto do ninho, no chão e de mãos livres', () => {
    const e = pronto();
    expect(podeDancar(criarFesta(), e, { ...noNinho, z: V.NINHO.z + RAIO_COMECAR + 0.5 })).toBe(false);
    expect(podeDancar(criarFesta(), e, { ...noNinho, voo: { fase: 'voando' } })).toBe(false);
    e.carregando = { missaoId: 'm9', indice: 0 };
    expect(podeDancar(criarFesta(), e, noNinho)).toBe(false);
  });

  it('5 danças diferentes, 5 fogos diferentes, e a missão fica pronta sem chocar ninguém', () => {
    const e = pronto();
    const f = criarFesta();
    const evs = [];
    for (let i = 0; i < 5; i += 1) {
      const ev = dancar(f, e, noNinho, { nascidos: TODOS });
      expect(ev).not.toBeNull();
      expect(dancar(f, e, noNinho)).toBeNull(); // no meio de uma dança o aperto não conta
      passoFesta(f, e, noNinho, TEMPO_DANCA + 0.01);
      evs.push(ev);
    }
    expect(evs.map(v => v.tipo)).toEqual(DANCAS);
    expect(evs.map(v => v.fogo)).toEqual(FOGOS);
    expect(evs.map(v => v.comecou)).toEqual([true, false, false, false, false]);
    expect(evs[4].concluiu).toMatchObject({ id: 'm12', totalFeitas: 12, chocar: null });
    expect(f.ativa).toBe(true); // a festa continua até ele ir embora
    expect(dancar(f, e, noNinho).entregou).toEqual([]);
    expect(e.concluidas.m12.vezes).toBe(1);
  });

  it('anoitece em 6 s, amanhece quando ele sai, e as danças feitas ficam guardadas', () => {
    const e = pronto();
    const f = criarFesta();
    dancar(f, e, noNinho);
    for (let t = 0; t < TEMPO_ANOITECER - 0.2; t += 0.1) passoFesta(f, e, noNinho, 0.1);
    expect(f.noite).toBeLessThan(1);
    for (let i = 0; i < 4; i += 1) passoFesta(f, e, noNinho, 0.1);
    expect(f.noite).toBe(1);
    const longe = { ...noNinho, z: V.NINHO.z + RAIO_DA_FESTA + 1 };
    expect(passoFesta(f, e, longe, 0.1).acabou).toBe(true);
    expect(passoFesta(f, e, longe, 0.1).acabou).toBe(false);
    expect(e.atual).toBeNull();
    for (let i = 0; i < 60; i += 1) passoFesta(f, e, longe, 0.1);
    expect(f.noite).toBe(0);
    const salvo = { missoes: {}, parciais: {}, atual: null };
    sincronizarSalvoMissoes(e, salvo);
    expect(salvo.parciais.m12).toEqual([true, false, false, false, false]);
    expect(dancasQueFaltam(e)).toBe(4);
  });

  it('pode repetir: conta outra vez e começa por outra dança', () => {
    const e = pronto([...ONZE, 'm12']);
    const f = criarFesta();
    expect(dancasQueFaltam(e)).toBe(0); // sem convite: o botão da dança já aparece perto do ninho
    let ev;
    for (let i = 0; i < 5; i += 1) {
      ev = dancar(f, e, noNinho, { nascidos: TODOS });
      if (i === 0) expect(ev.tipo).toBe(DANCAS[1]);
      passoFesta(f, e, noNinho, TEMPO_DANCA + 0.01);
    }
    expect(ev.concluiu).toMatchObject({ id: 'm12', chocar: null });
    expect(e.concluidas.m12).toEqual({ feita: true, vezes: 2 });
  });

  it('durante a festa, passar perto de um amigo não começa outra missão', () => {
    const e = criarEstadoMissoes({ nascidos: TODOS, missoes: {} });
    const amigo = V.PONTO_POR_ID['m1-mae'];
    expect(passoMissoes(e, { ...amigo, especie: 'rex', nascidos: TODOS, festa: true, dt: 0.1 }).iniciou).toBeNull();
    expect(e.atual).toBeNull();
    expect(passoMissoes(e, { ...amigo, especie: 'rex', nascidos: TODOS, dt: 0.1 }).iniciou).toBe('m1');
  });

  it('cada dança começa e acaba no lugar; com movimento reduzido ninguém roda nem pula', () => {
    for (const tipo of DANCAS) {
      for (const u of [0, 1]) expect(gestoDaDanca(tipo, u)).toEqual({ sobe: 0, gira: 0, inclina: 0, empina: 0 });
      const fim = gestoDaDanca(tipo, 0.999);
      expect(Math.abs(fim.sobe)).toBeLessThan(0.05);
      expect(Math.abs(Math.sin(fim.gira))).toBeLessThan(0.05);
      for (let u = 0.05; u < 1; u += 0.05) expect(gestoDaDanca(tipo, u, true)).toMatchObject({ sobe: 0, gira: 0, empina: 0 });
    }
  });

  it('os fogos cabem no raio e as estrelas do céu ficam acima das montanhas', () => {
    for (const forma of FOGOS) {
      for (let i = 0; i < 48; i += 1) {
        const [x, y] = formaDoFogo(forma, i, 48);
        expect(Math.hypot(x, y)).toBeLessThan(1.45);
      }
    }
    for (let i = 0; i < 60; i += 1) {
      const [x, y, z] = lugarNoCeu(i, 60);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 5);
      expect(y).toBeGreaterThan(0.19);
    }
  });
});

describe('o botão grande', () => {
  const vazio = { pegas: new Set(V.ESTRELAS.map(e => e.id)), caidas: new Set(), quebradas: new Set() };
  const icone = (estadoAndar, estadoMissoes) => iconeAcaoContextual({ estadoAndar, estadoMissoes, estadoEstrelas: vazio });

  it('mostra o som perto da árvore da fruta só enquanto falta fruta', () => {
    const p = V.PONTO_POR_ID['m2-arvore-1'];
    const aqui = { x: p.x + 2, z: p.z, especie: 'rex' };
    expect(icone(aqui, pronto([]))).toMatch(/som/);
    expect(icone(aqui, pronto(['m2']))).toBeNull();
    expect(icone(aqui, pronto([], { parciais: { m2: [true, false, false] } }))).toBeNull();
  });

  it('mostra o ovo perto do ninho só com o ovo na cabeça', () => {
    const e = pronto([]);
    expect(icone(noNinho, e)).toBeNull();
    e.carregando = { missaoId: 'm1', indice: 0 };
    expect(icone(noNinho, e)).toMatch(/ovo/);
  });
});
