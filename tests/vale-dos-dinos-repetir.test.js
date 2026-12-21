import { describe, expect, it } from 'vitest';
import * as V from '../rael/vale-dos-dinos/vale.js';
import { MISSAO_POR_ID, MISSOES } from '../rael/vale-dos-dinos/dados.js';
import { obstaculosDoVale } from '../rael/vale-dos-dinos/andar.js';
import { calcularCaminho, criarGradeCaminho } from '../rael/vale-dos-dinos/caminho.js';
import { escolherAlvoAjuda } from '../rael/vale-dos-dinos/ajuda.js';
import { ARVORES_COM_FRUTA, CAMINHOS_DE_ARGOLAS, LUGARES, PEDRAS_QUE_ESCONDEM, lugarAgora, lugarDoItem, rodadaDaMissao } from '../rael/vale-dos-dinos/lugares.js';
import { acionarEscorregador, criarEstadoMissoes, derrubarItensComRugido, destinoDaMissao, esguicharBanho, passoMissoes, posicaoDoFilhoteEscondido, quebrarItemDaMissao, sincronizarSalvoMissoes, temConvite } from '../rael/vale-dos-dinos/missoes.js';
import { carregarSalvo, normalizar } from '../rael/vale-dos-dinos/salvar.js';
import { feitosDoVale } from '../rael/vale-dos-dinos/album.js';
import { alvosDoVoo } from '../rael/vale-dos-dinos/voar.js';
import { OBSTACULOS_MISSOES } from '../rael/vale-dos-dinos/cena/missoes-3d.js';
import { OBSTACULOS_FASE3 } from '../rael/vale-dos-dinos/cena/fase3-3d.js';
import { OBSTACULOS_FASE4 } from '../rael/vale-dos-dinos/cena/fase4-3d.js';

const TODOS = ['rex', 'tri', 'braq', 'ptero'];
const IDS = MISSOES.map(m => m.id);
const salvoCheio = (extra = {}) => ({ versao: 1, nascidos: TODOS, missoes: Object.fromEntries(IDS.map(id => [id, { feita: true, vezes: 1 }])), parciais: {}, atual: null, ...extra });
const itens = V.espalhar();
const obstaculos = [...obstaculosDoVale(itens), ...OBSTACULOS_MISSOES, ...OBSTACULOS_FASE3, ...OBSTACULOS_FASE4];
const CHAO = { m1: 2, m3: 1.8, m4: 3.2, m7: 2, m9: 2.2, m11: 3 }; // folga (m) de cada coisa solta no chão
/** O que a missão pede encostar: para a M5, o filhote, e não a pedra. */
const ondeEncostar = (id, l) => (id === 'm5' ? { x: l.filhoteX, z: l.filhoteZ } : l);

describe('5B — os lugares novos', () => {
  it('usa árvores e pedras que já existem no vale', () => {
    for (const [x, z, escala] of ARVORES_COM_FRUTA) {
      expect(itens.some(i => i.tipo === 'samambaiacu' && Math.hypot(i.x - x, i.z - z) < 0.02 && Math.abs(i.escala - escala) < 0.02)).toBe(true);
    }
    for (const [x, z, raio] of PEDRAS_QUE_ESCONDEM) {
      expect(itens.some(i => i.tipo === 'pedra' && Math.hypot(i.x - x, i.z - z) < 0.02 && Math.abs(i.r * i.escala - raio) < 0.02)).toBe(true);
    }
  });

  it('as coisas soltas ficam em chão seco, plano e livre, longe das estrelas', () => {
    for (const [id, folga] of Object.entries(CHAO)) {
      for (const l of LUGARES[id].slice(MISSAO_POR_ID[id].itens.length)) {
        expect(V.alturaDoChao(l.x, l.z), `${id} ${l.x}`).toBeGreaterThan(0.9);
        expect(V.inclinacao(l.x, l.z, 2), `${id} ${l.x}`).toBeLessThan(0.46);
        for (const o of obstaculos) expect(Math.hypot(o.x - l.x, o.z - l.z) - o.raio, `${id} ${l.x},${l.z} em ${o.tipo}`).toBeGreaterThan(folga);
        for (const e of V.ESTRELAS) if (e.como !== 'voo') expect(Math.hypot(e.x - l.x, e.z - l.z)).toBeGreaterThan(3.9);
      }
    }
  });

  it('dá para chegar a pé a todos, e o filhote escondido não fica dentro de nada', () => {
    const grade = criarGradeCaminho(obstaculos, { podeAgua: false });
    for (const [id, lugares] of Object.entries(LUGARES)) {
      for (const l of lugares) {
        const alvo = ondeEncostar(id, l);
        const fim = calcularCaminho(grade, V.LARGADA, alvo).at(-1);
        expect(Math.hypot(fim.x - alvo.x, fim.z - alvo.z), `${id} ${l.x},${l.z}`).toBeLessThan(3);
        if (id === 'm5') for (const o of obstaculos) expect(Math.hypot(o.x - alvo.x, o.z - alvo.z) - o.raio).toBeGreaterThan(0.5);
      }
    }
  });

  it('a primeira vez é a do plano; as outras mudam de lugar, sem dois itens juntos', () => {
    for (const [id, lugares] of Object.entries(LUGARES)) {
      const n = MISSAO_POR_ID[id].itens.length;
      const rodada = v => Array.from({ length: n }, (_, i) => lugares.indexOf(lugarDoItem(id, i, v)));
      expect(rodada(0)).toEqual(Array.from({ length: n }, (_, i) => i));
      for (let v = 1; v <= 60; v += 1) {
        const r = rodada(v);
        expect(new Set(r).size).toBe(n);
        expect(r).toEqual(rodada(v));
        const repetidos = r.filter(i => rodada(v - 1).includes(i)).length;
        if (v <= 24) expect(repetidos, `${id} rodada ${v}`).toBe(Math.max(0, n * 2 - lugares.length));
      }
    }
    expect(lugarDoItem('m1', 0, NaN)).toBe(LUGARES.m1[0]);
    expect(lugarDoItem('m1', 0, 1e9)).toBeTruthy();
  });

  it('os 3 caminhos de argolas têm 5 cada, no vale, acima do chão e das copas', () => {
    for (const caminho of CAMINHOS_DE_ARGOLAS) {
      expect(caminho).toHaveLength(5);
      caminho.forEach(([x, y, z], i) => {
        expect(Math.hypot(x, z)).toBeLessThan(V.RAIO_DO_VALE - 8);
        expect(y - V.alturaDoChao(x, z)).toBeGreaterThan(9);
        if (i > 0) expect(Math.hypot(x - caminho[i - 1][0], z - caminho[i - 1][2])).toBeGreaterThan(16);
      });
    }
    expect(lugarDoItem('m10', 5, 0)).toBeNull();
  });
});

describe('5B — repetir uma missão (D10)', () => {
  const visitar = (e, p, extra = {}) => passoMissoes(e, { x: p.x, z: p.z, especie: 'rex', nascidos: TODOS, dt: 0.1, ...extra });
  const LONGE = { x: 0, z: 34 };

  it('só depois das 12, só quando ele se afasta e volta, e só de mãos livres', () => {
    const mae = V.PONTO_POR_ID['m3-mae'];
    const quase = criarEstadoMissoes(salvoCheio({ missoes: { ...salvoCheio().missoes, m12: undefined } }));
    visitar(quase, LONGE);
    expect(visitar(quase, mae).repetiu).toBeNull();
    const e = criarEstadoMissoes(salvoCheio());
    expect(visitar(e, mae).repetiu).toBeNull(); // acabou de terminar: não começa outra na mesma hora
    expect(temConvite(e, 'm3')).toBe(false);
    visitar(e, LONGE);
    expect(temConvite(e, 'm3')).toBe(true);
    e.carregando = { missaoId: 'm1', indice: 0 };
    expect(visitar(e, mae).repetiu).toBeNull();
    e.carregando = null;
    expect(visitar(e, mae).repetiu).toMatchObject({ id: 'm3' });
    expect(e.atual).toMatchObject({ id: 'm3', itens: [false, false, false, false] });
    expect(rodadaDaMissao(e, 'm3')).toBe(1);
  });

  /** Joga uma missão inteira nos lugares de agora. */
  function jogar(e, id) {
    const def = MISSAO_POR_ID[id];
    const eventos = [];
    const lugares = def.itens.map((_, i) => lugarAgora(e, id, i));
    lugares.forEach((l, i) => {
      if (id === 'm4') eventos.push(quebrarItemDaMissao(e, { missaoId: 'm4', indice: i, nascidos: TODOS }));
      else if (id === 'm5') eventos.push(visitar(e, posicaoDoFilhoteEscondido(i, e)));
      else if (id === 'm7') { e.aguaNaBoca = 3; eventos.push(esguicharBanho(e, { x: l.x + 3, z: l.z, nascidos: TODOS })); } else if (id === 'm8') eventos.push(acionarEscorregador(e, { x: l.x + 4, z: l.z, nascidos: TODOS }));
      else if (id === 'm10') {
        const [antes, depois] = [6, -6].map(d => ({ x: l.x + d, y: l.y, z: l.z, especie: 'ptero', voando: true, noAlto: true }));
        visitar(e, { x: l.x + 30, z: l.z }, { ...antes, x: l.x + 30 });
        visitar(e, antes, antes);
        eventos.push(visitar(e, depois, depois));
      } else {
        if (def.requerRugido) {
          derrubarItensComRugido(e, { x: l.x + 3, z: l.z });
          visitar(e, LONGE, { dt: 1 });
        }
        const onde = def.requerRugido ? e.derrubados[id][i] : l;
        const quem = { especie: def.dino ?? 'rex' };
        expect(visitar(e, onde, quem).pegou, `${id} item ${i}`).toMatchObject({ missaoId: id, indice: i });
        eventos.push(visitar(e, destinoDaMissao(def), quem));
      }
    });
    return eventos.map(v => v.concluiu).filter(Boolean);
  }

  it.each(IDS.filter(id => !['m6', 'm12'].includes(id)))('%s: joga de novo, em outros lugares, conta a vez e não choca ninguém', (id) => {
    const e = criarEstadoMissoes(salvoCheio());
    const antes = MISSAO_POR_ID[id].itens.map((_, i) => lugarAgora(e, id, i));
    visitar(e, LONGE);
    const convite = { m4: V.PONTO_POR_ID['m4-pedra-2'], m9: V.PONTO_POR_ID['m9-esqueleto'], m11: V.CRATERA }[id] ?? V.PONTO_POR_ID[MISSAO_POR_ID[id].amigo];
    expect(visitar(e, convite).repetiu).toMatchObject({ id });
    const agora = MISSAO_POR_ID[id].itens.map((_, i) => lugarAgora(e, id, i));
    expect(agora).not.toEqual(antes);
    const ajuda = escolherAlvoAjuda({ salvo: salvoCheio(), dino: 'rex', x: 0, z: 34, estadoMissoes: e });
    expect(ajuda).toMatchObject({ tipo: 'missao', missaoId: id });
    expect(jogar(e, id)).toEqual([{ id, totalFeitas: 12, chocar: null }]);
    expect(e.concluidas[id]).toEqual({ feita: true, vezes: 2 });
    expect(MISSAO_POR_ID[id].itens.map((_, i) => lugarAgora(e, id, i))).toEqual(agora); // o desenho não pula ao terminar
  });

  it('fechar o jogo no meio guarda o que foi entregue, e nada volta para trás', () => {
    const e = criarEstadoMissoes(salvoCheio());
    visitar(e, LONGE);
    visitar(e, V.PONTO_POR_ID['m1-mae']);
    visitar(e, lugarAgora(e, 'm1', 1));
    visitar(e, V.NINHO);
    const lugares = [0, 1, 2].map(i => lugarAgora(e, 'm1', i));
    const salvo = normalizar(salvoCheio());
    sincronizarSalvoMissoes(e, salvo);
    const guardado = JSON.stringify(salvo);
    const de = carregarSalvo({ getItem: () => guardado });
    const volta = criarEstadoMissoes(de);
    expect(volta.parciais.m1).toEqual([false, true, false]);
    expect(volta.concluidas.m1).toEqual({ feita: true, vezes: 1 });
    expect([0, 1, 2].map(i => lugarAgora(volta, 'm1', i))).toEqual(lugares);
  });

  it('o voo procura as argolas e as pedras da rodada', () => {
    const e = criarEstadoMissoes(salvoCheio({ parciais: { m10: [true, false, false, false, false], m11: [true, false, false] }, atual: { id: 'm11', itens: [true, false, false] } }));
    const alvos = alvosDoVoo(e, { pegas: new Set(V.ESTRELAS.map(s => s.id)) });
    expect(alvos.find(a => a.tipo === 'argola')).toMatchObject(lugarDoItem('m10', 1, 1));
    expect(alvos.filter(a => a.tipo === 'pedra').map(a => [a.x, a.z])).toEqual([1, 2].map(i => { const p = lugarDoItem('m11', i, 1); return [p.x, p.z]; }));
  });
});

describe('5B — o que o vale conta para o álbum', () => {
  const pegas = n => ({ pegas: new Set(V.ESTRELAS.slice(0, n).map(e => e.id)) });

  it('tira o retrato do jogo salvo, inclusive no meio de uma missão', () => {
    const novo = criarEstadoMissoes({ nascidos: TODOS, missoes: {}, parciais: { m5: [true, false, true], m10: [true, false, false, false, false] } });
    expect(feitosDoVale(pegas(7), novo)).toEqual({ estrelas: 7, filhotes: 2, esqueleto: 0, argolas: 1, festa: 0 });
    expect(feitosDoVale(pegas(60), criarEstadoMissoes(salvoCheio()))).toEqual({ estrelas: 60, filhotes: 3, esqueleto: 1, argolas: 5, festa: 1 });
  });
});
