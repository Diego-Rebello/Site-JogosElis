import { describe, expect, it } from 'vitest';
import { criarEstadoAndar, obstaculosDoVale, passoAndar } from '../rael/vale-dos-dinos/andar.js';
import { escolherAlvoAjuda } from '../rael/vale-dos-dinos/ajuda.js';
import { CAPITULOS_PRONTOS, MISSAO_POR_ID, estrelasDisponiveis } from '../rael/vale-dos-dinos/dados.js';
import { criarEstadoEstrelas, passoEstrelas } from '../rael/vale-dos-dinos/estrelas.js';
import { criarJogo } from '../rael/vale-dos-dinos/jogo.js';
import { alvoDaMissao, argolaDaVez, criarEstadoMissoes, largarOQueSoOutroLeva, passoMissoes } from '../rael/vale-dos-dinos/missoes.js';
import { criarSalvoPadrao, normalizar } from '../rael/vale-dos-dinos/salvar.js';
import * as V from '../rael/vale-dos-dinos/vale.js';
import { alvosDoVoo, decolar, estaNoAlto, lugarDePouso, passoVoar, pousar } from '../rael/vale-dos-dinos/voar.js';

const TODOS = ['rex', 'tri', 'braq', 'ptero'];
const NOVE = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`m${i + 1}`, { feita: true, vezes: 1 }]));
const obstaculos = obstaculosDoVale();
const DT = 1 / 60;
const erroDeRumo = (e, a) => (((Math.atan2(a.x - e.x, -(a.z - e.z)) * 180) / Math.PI - e.rumo + 540) % 360 + 360) % 360 - 180;

/** Aperta só ↑ ← →, como uma criança: vira para o alvo e voa. */
function apontar(e, alvo) {
  const erro = erroDeRumo(e, alvo);
  return { frente: Math.abs(erro) < 50, esquerda: erro < -8, direita: erro > 8 };
}

function noAr(x, z, rumo = 0) {
  const e = criarEstadoAndar({ especie: 'ptero', x, z, rumo });
  decolar(e);
  for (let i = 0; i < 180; i += 1) passoVoar(e, {}, DT, { obstaculos });
  return e;
}

describe('Etapa 4A: voar', () => {
  it('só o Pteranodonte decola, e em 3 s está uns 14 m acima do chão, parado no lugar', () => {
    for (const especie of ['rex', 'tri', 'braq']) expect(decolar(criarEstadoAndar({ especie }))).toBe(false);
    const e = noAr(0, 34);
    expect(e.y - V.alturaDoChao(e.x, e.z)).toBeGreaterThan(12);
    expect(e.y - V.alturaDoChao(e.x, e.z)).toBeLessThan(16);
    expect(Math.hypot(e.x, e.z - 34)).toBeLessThan(0.1);
    expect(estaNoAlto(e)).toBe(true);
  });

  it('200 mil passos ao acaso: nunca entra no chão nem no vulcão, nem sai do vale', () => {
    let semente = 20261221;
    const sorte = () => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente / 2147483648; };
    const e = noAr(0, 0);
    const mi = criarEstadoMissoes({ missoes: NOVE, nascidos: TODOS });
    const alvos = alvosDoVoo(mi, criarEstadoEstrelas({}));
    let entrada = {};
    let menorFolga = Infinity;
    let maiorDist = 0;
    let maiorPulo = 0;
    for (let i = 0; i < 200000; i += 1) {
      if (i % 90 === 0) {
        const s = sorte();
        entrada = { frente: s < 0.85, tras: s > 0.95, esquerda: sorte() < 0.25, direita: sorte() < 0.25 };
      }
      const antes = e.y;
      passoVoar(e, entrada, DT, { obstaculos, alvos });
      menorFolga = Math.min(menorFolga, e.y - V.alturaDoChao(e.x, e.z));
      maiorDist = Math.max(maiorDist, Math.hypot(e.x, e.z));
      maiorPulo = Math.max(maiorPulo, Math.abs(e.y - antes));
      if (!Number.isFinite(e.x + e.y + e.z + e.rumo)) throw new Error(`quebrou no passo ${i}`);
    }
    expect(menorFolga).toBeGreaterThan(3);
    expect(maiorDist).toBeLessThanOrEqual(V.RAIO_DO_VALE + 1e-6);
    expect(maiorPulo).toBeLessThan(0.2); // sem tranco na altura
  }, 60000);

  it('de frente para o vulcão, sobe antes e passa por cima sem parar', () => {
    for (const rumo of [0, 90, 180, 270]) {
      const r = (rumo * Math.PI) / 180;
      const e = noAr(V.CRATERA.x - Math.sin(r) * 30 , Math.min(100, V.CRATERA.z + Math.cos(r) * 30), rumo);
      let folga = Infinity;
      let passou = false;
      for (let i = 0; i < 600 && !passou; i += 1) {
        passoVoar(e, { frente: true }, DT, { obstaculos });
        folga = Math.min(folga, e.y - V.alturaDoChao(e.x, e.z));
        passou = (e.x - V.CRATERA.x) * Math.sin(r) - (e.z - V.CRATERA.z) * Math.cos(r) > 12;
      }
      expect(passou, `rumo ${rumo}`).toBe(true);
      expect(folga, `rumo ${rumo}`).toBeGreaterThan(5);
    }
  });

  it('na borda do vale ele vira sozinho e continua voando', () => {
    for (const rumo of [0, 40, 90, 135, 200, 270, 320]) {
      const r = (rumo * Math.PI) / 180;
      const e = noAr(Math.sin(r) * 85, -Math.cos(r) * 85, rumo);
      let andou = 0;
      for (let i = 0; i < 900; i += 1) {
        const [x, z] = [e.x, e.z];
        passoVoar(e, { frente: true }, DT, { obstaculos });
        if (i > 600) andou += Math.hypot(e.x - x, e.z - z);
      }
      expect(andou / 5, `rumo ${rumo}`).toBeGreaterThan(8); // m/s nos últimos 5 s
    }
  });

  it('só com ↑ ← → e apontando, pega as 5 estrelas `voo`, de qualquer lado e em qualquer ordem', () => {
    const doAr = estrelasDisponiveis(4).filter(e => e.como === 'voo');
    expect(doAr).toHaveLength(5);
    for (const [ox, oz] of [[0, 34], [-70, -20], [70, -40], [0, -100], [30, -30]]) {
      const est = criarEstadoEstrelas({});
      const e = noAr(ox, oz);
      for (const alvo of [...doAr].sort((a, b) => Math.hypot(a.x - ox, a.z - oz) - Math.hypot(b.x - ox, b.z - oz))) {
        let i = 0;
        for (; i < 60 * 25 && !est.pegas.has(alvo.id); i += 1) {
          passoVoar(e, apontar(e, alvo), DT, { obstaculos, alvos: alvosDoVoo(null, est) });
          passoEstrelas(est, { x: e.x, y: e.y, z: e.z, especie: 'ptero', nascidos: TODOS, voando: true }, DT);
        }
        expect(est.pegas.has(alvo.id), `${alvo.id} saindo de ${ox},${oz}`).toBe(true);
        expect(i / 60, `${alvo.id} saindo de ${ox},${oz}`).toBeLessThan(20);
      }
    }
  });

  it('voando alto não pega estrela do chão nem mostra balão; no chão, embaixo da estrela do ar, o balão pede o Pteranodonte', () => {
    const est = criarEstadoEstrelas({});
    const chao = V.ESTRELAS.find(e => e.como === 'chao');
    const cab = V.ESTRELAS.find(e => e.como === 'cabecada');
    const y = V.alturaDoChao(chao.x, chao.z) + 14;
    expect(passoEstrelas(est, { x: chao.x, y, z: chao.z, especie: 'ptero', voando: true }, DT).coletadas).toHaveLength(0);
    expect(passoEstrelas(est, { x: cab.x, y, z: cab.z, especie: 'ptero', voando: true }, DT).avisoDino).toBeNull();
    const voo = V.ESTRELAS.find(e => e.como === 'voo');
    expect(passoEstrelas(est, { x: voo.x, y: 0, z: voo.z, especie: 'rex', nascidos: TODOS }, DT).avisoDino).toMatchObject({ especieNecessaria: 'ptero', nascido: true });
    expect(passoEstrelas(est, { x: voo.x, y: V.alturaDaEstrela(voo) - 8, z: voo.z, especie: 'ptero', voando: true }, DT).coletadas).toHaveLength(0);
  });

  it('pousa em chão livre em até 3 s: sobre o lago, a cratera, uma pedra e na borda do vale', () => {
    const pedra = obstaculos.find(o => o.tipo === 'pedra');
    const casos = [[70, -2], [V.CRATERA.x, V.CRATERA.z], [pedra.x, pedra.z], [0, 106], [-60, 85], [12, -80]];
    for (const [x, z] of casos) {
      const e = noAr(x, z, 45);
      expect(pousar(e, { obstaculos })).toBe(true);
      let i = 0;
      for (; i < 400 && e.voo; i += 1) {
        passoVoar(e, { frente: true, esquerda: true }, DT, { obstaculos });
        expect(e.y).toBeGreaterThanOrEqual(V.alturaDoChao(e.x, e.z) - 1e-6);
      }
      expect(e.voo, `${x},${z}`).toBeNull();
      expect(i / 60, `${x},${z}`).toBeLessThanOrEqual(3.1);
      const y = V.alturaDoChao(e.x, e.z);
      expect(y, `${x},${z}`).toBeGreaterThan(-0.9);
      const [px, pz] = [e.x, e.z];
      passoAndar(e, {}, DT, { obstaculos });
      expect(Math.hypot(e.x - px, e.z - pz), `${x},${z}: ninguém o empurra depois`).toBeLessThan(0.01);
    }
  });

  it('Espaço no meio do pouso volta a subir', () => {
    const e = noAr(0, 34);
    pousar(e, { obstaculos });
    for (let i = 0; i < 30; i += 1) passoVoar(e, {}, DT, { obstaculos });
    expect(decolar(e)).toBe(true);
    for (let i = 0; i < 180; i += 1) passoVoar(e, {}, DT, { obstaculos });
    expect(e.y - V.alturaDoChao(e.x, e.z)).toBeGreaterThan(12);
  });

  it('salvar voando sobre o lago ou a cratera guarda um lugar no chão, e o jogo volta ali', () => {
    for (const [x, z] of [[70, -2], [V.CRATERA.x, V.CRATERA.z]]) {
      const salvo = { ...criarSalvoPadrao(), nascidos: TODOS };
      const e = noAr(x, z);
      criarJogo(salvo).sincronizar(e, { obstaculos });
      const lido = normalizar(JSON.stringify(salvo));
      expect(lido.dino).toBe('ptero');
      expect(Math.hypot(lido.posicao.x - x, lido.posicao.z - z)).toBeLessThan(30); // e não na largada
      expect(V.alturaDoChao(lido.posicao.x, lido.posicao.z)).toBeGreaterThan(-0.9);
    }
    expect(lugarDePouso(0, 34, { obstaculos })).toEqual({ x: 0, z: 34 });
  });
});

const estadoNovo = () => criarEstadoMissoes({ missoes: NOVE, nascidos: TODOS });

describe('Etapa 4B: argolas no céu', () => {
  /** Atravessa a argola `i` em linha reta, a `lateral` metros do centro. Devolve os eventos. */
  function atravessar(est, i, lateral = 0, { ang = 0.7, alto = 0, especie = 'ptero', voando = true } = {}) {
    const [ax, ay, az] = V.ARGOLAS[i];
    const [fx, fz] = [Math.sin(ang), Math.cos(ang)];
    const eventos = [];
    for (let s = -20; s <= 20; s += 0.2) {
      eventos.push(passoMissoes(est, { x: ax + fx * s + fz * lateral, y: ay + alto, z: az + fz * s - fx * lateral, especie, nascidos: TODOS, voando, noAlto: voando, dt: DT }));
    }
    return eventos.flatMap(e => e.entregou).filter(e => e.missaoId === 'm10');
  }

  it('por dentro conta uma vez, de qualquer lado; por fora, por cima ou a pé não acontece nada e ela espera', () => {
    for (const ang of [0, 0.9, 2, 3.4, 5]) {
      const est = estadoNovo();
      for (const fora of [{ lateral: 5 }, { lateral: -5.5 }, { alto: 5 }, { alto: -6 }, { voando: false }, { especie: 'rex' }]) {
        expect(atravessar(est, 0, fora.lateral ?? 0, { ang, ...fora })).toHaveLength(0);
        expect(argolaDaVez(est)).toBe(0);
      }
      expect(atravessar(est, 0, 3.8, { ang })).toHaveLength(1);
      expect(argolaDaVez(est)).toBe(1);
      expect(est.atual.id).toBe('m10');
    }
  });

  it('é uma por vez: a segunda só conta depois da primeira', () => {
    const est = estadoNovo();
    expect(atravessar(est, 1)).toHaveLength(0);
    expect(atravessar(est, 0)).toHaveLength(1);
    expect(atravessar(est, 1)).toHaveLength(1);
  });

  it('voando só com ↑ ← →, um piloto passa pelas 5 e conclui a missão em menos de 90 s', () => {
    const est = estadoNovo();
    const e = noAr(0, -30);
    let i = 0;
    for (; i < 60 * 90 && !est.concluidas.m10?.feita; i += 1) {
      const vez = argolaDaVez(est);
      passoVoar(e, apontar(e, { x: V.ARGOLAS[vez][0], z: V.ARGOLAS[vez][2] }), DT, { obstaculos, alvos: alvosDoVoo(est, criarEstadoEstrelas({})) });
      passoMissoes(est, { ...e, voando: true, noAlto: estaNoAlto(e), nascidos: TODOS, dt: DT });
    }
    expect(est.concluidas.m10?.feita).toBe(true);
    expect(i / 60).toBeLessThan(60);
  });

  it('a ajuda aponta a argola da vez com a altura dela, e com outro dino pede o Pteranodonte', () => {
    const est = estadoNovo();
    const base = { salvo: { nascidos: TODOS }, x: 0, z: -36, estadoMissoes: est, estadoEstrelas: criarEstadoEstrelas({}), capitulos: CAPITULOS_PRONTOS };
    passoMissoes(est, { x: 0, z: -36, especie: 'rex', nascidos: TODOS });
    expect(est.atual.id).toBe('m10');
    expect(escolherAlvoAjuda({ ...base, dino: 'ptero' })).toMatchObject({ missaoId: 'm10', x: -22, y: 16, z: -46, trocarPara: null });
    expect(escolherAlvoAjuda({ ...base, dino: 'rex' }).trocarPara).toBe('ptero');
  });

  it('antes de o Pteranodonte nascer, as Missões 10 e 11 não sobem à tela', () => {
    const est = criarEstadoMissoes({});
    const nascidos = ['rex', 'tri', 'braq'];
    for (const [x, z] of [[0, -36], [V.CRATERA.x + 7.4, V.CRATERA.z]]) {
      const ev = passoMissoes(est, { x, z, especie: 'rex', nascidos });
      expect(est.atual?.id).not.toBe('m10');
      expect(est.atual?.id).not.toBe('m11');
      if (z === -36) expect(ev.avisoDino).toEqual({ especieNecessaria: 'ptero', nascido: false }); // a pedra mostra o ovo
    }
  });
});

describe('Etapa 4C: vulcão dorminhoco', () => {
  const def = MISSAO_POR_ID.m11;

  it('pega a pedra, voa até o vulcão, e ela cai sozinha; na terceira a missão termina', () => {
    const est = estadoNovo();
    est.concluidas.m10 = { feita: true, vezes: 1 };
    const e = noAr(0, -30);
    let i = 0;
    let total = null;
    for (; i < 60 * 150 && !est.concluidas.m11?.feita; i += 1) {
      const alvo = alvoDaMissao(def, est, e);
      const alvos = alvosDoVoo(est, criarEstadoEstrelas({ estrelas: V.ESTRELAS.map(s => s.id) }));
      // a pé ou voando, só com setas; sem Missão 11 no alto da tela ele pousa para pegar a primeira
      if (!est.atual && Math.hypot(alvo.x - e.x, alvo.z - e.z) < 5) pousar(e, { obstaculos });
      if (e.voo) passoVoar(e, apontar(e, alvo), DT, { obstaculos, alvos });
      else { passoAndar(e, apontar(e, alvo), DT, { obstaculos }); if (est.carregando) decolar(e); }
      const ev = passoMissoes(est, { ...e, voando: Boolean(e.voo), noAlto: estaNoAlto(e), nascidos: TODOS, dt: DT });
      total = ev.concluiu ?? total;
    }
    expect(total).toEqual({ id: 'm11', totalFeitas: 11, chocar: null });
    expect(i / 60).toBeLessThan(120);
  });

  it('com a missão na tela, desce até a pedra e pega voando, sem pousar', () => {
    const est = estadoNovo();
    est.parciais.m11 = [false, true, false];
    est.atual = { id: 'm11', itens: est.parciais.m11 };
    const p = V.PONTO_POR_ID['m11-pedra-3'];
    const e = noAr(p.x - 5, p.z + 34);
    for (let i = 0; i < 60 * 10 && !est.carregando; i += 1) {
      passoVoar(e, apontar(e, p), DT, { obstaculos, alvos: alvosDoVoo(est, criarEstadoEstrelas({ estrelas: V.ESTRELAS.map(s => s.id) })) });
      passoMissoes(est, { ...e, voando: true, noAlto: estaNoAlto(e), nascidos: TODOS, dt: DT });
    }
    expect(est.carregando).toEqual({ missaoId: 'm11', indice: 2 });
  });

  it('argolas prontas e nada na tela: voar por cima da pedra já desce até ela', () => {
    const feitas = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`m${i + 1}`, { feita: true, vezes: 1 }]));
    const pedras = est => alvosDoVoo(est, null).filter(a => a.tipo === 'pedra').length;
    expect(pedras(criarEstadoMissoes({ nascidos: TODOS, missoes: feitas }))).toBe(3);
    const semArgolas = { ...feitas };
    delete semArgolas.m10;
    expect(pedras(criarEstadoMissoes({ nascidos: TODOS, missoes: semArgolas }))).toBe(0);
    expect(pedras(criarEstadoMissoes({ nascidos: TODOS, missoes: { ...feitas, m11: { feita: true, vezes: 1 } } }))).toBe(0);
  });

  it('outro dino não leva a pedra: aparece o rosto do Pteranodonte; trocar de dino devolve a pedra', () => {
    const est = estadoNovo();
    const p = V.PONTO_POR_ID['m11-pedra-1'];
    const ev = passoMissoes(est, { x: p.x, z: p.z, especie: 'braq', nascidos: TODOS });
    expect(ev.pegou).toBeNull();
    expect(ev.avisoDino).toEqual({ especieNecessaria: 'ptero', nascido: true });
    passoMissoes(est, { x: p.x, z: p.z, especie: 'ptero', nascidos: TODOS });
    expect(est.carregando).toEqual({ missaoId: 'm11', indice: 0 });
    largarOQueSoOutroLeva(est, 'ptero');
    expect(est.carregando).not.toBeNull();
    largarOQueSoOutroLeva(est, 'rex');
    expect(est.carregando).toBeNull();
  });

  it('voando alto, passar por cima não pega ovo nem começa missão de amigo, mas entrega o que está levando', () => {
    const est = criarEstadoMissoes({ nascidos: TODOS });
    const alto = { voando: true, noAlto: true, especie: 'ptero', nascidos: TODOS };
    for (const id of ['m1-ovo-1', 'm3-filhote-1', 'm5-esconde-1', 'm6-amigo', 'm6-fim-certo', 'm9-osso-1', 'm11-pedra-1']) {
      const p = V.PONTO_POR_ID[id];
      const ev = passoMissoes(est, { x: p.x, y: 16, z: p.z, ...alto });
      expect(ev.pegou, id).toBeNull();
      expect(ev.entregou, id).toHaveLength(0);
      expect(est.atual, id).toBeNull();
    }
    est.carregando = { missaoId: 'm1', indice: 0 };
    expect(passoMissoes(est, { x: V.NINHO.x, y: 16, z: V.NINHO.z, ...alto }).entregou).toHaveLength(1);
  });

  it('salvo com 2 argolas e 1 pedra volta igual', () => {
    const salvo = normalizar({ nascidos: TODOS, missoes: NOVE, parciais: { m10: [true, true, false, false, false], m11: [false, true, false] } });
    const est = criarEstadoMissoes(salvo);
    expect(argolaDaVez(est)).toBe(2);
    expect(est.parciais.m11).toEqual([false, true, false]);
  });
});
