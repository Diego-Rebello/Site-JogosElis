import { describe, expect, it } from 'vitest';
import {
  criarEstadoMissoes,
  derrubarItensComRugido,
  passoMissoes,
  sincronizarSalvoMissoes,
} from '../rael/vale-dos-dinos/missoes.js';
import { criarSalvoPadrao, normalizar } from '../rael/vale-dos-dinos/salvar.js';
import * as V from '../rael/vale-dos-dinos/vale.js';

describe('Vale dos Dinos — Etapa 1D: motor de missões e Missão 1 (Ovos perdidos)', () => {
  it('inicia automaticamente ao chegar perto da mamãe ou encostar no ovo', () => {
    const est1 = criarEstadoMissoes(criarSalvoPadrao());
    const mae = V.PONTO_POR_ID['m1-mae'];
    const rMae = passoMissoes(est1, { x: mae.x, z: mae.z + 6 });
    expect(rMae.iniciou).toBe('m1');
    expect(est1.atual).toEqual({ id: 'm1', itens: [false, false, false] });

    const est2 = criarEstadoMissoes(criarSalvoPadrao());
    const ovo1 = V.PONTO_POR_ID['m1-ovo-1'];
    const rOvo = passoMissoes(est2, { x: ovo1.x, z: ovo1.z });
    expect(rOvo.iniciou).toBe('m1');
    expect(rOvo.pegou).toEqual({ missaoId: 'm1', indice: 0 });
    expect(est2.carregando).toEqual({ missaoId: 'm1', indice: 0 });
  });

  it('leva um ovo por vez, entrega no ninho, preserva ao recarregar e conclui na 3ª entrega', () => {
    const salvo = criarSalvoPadrao();
    const est = criarEstadoMissoes(salvo);

    // Pega ovo 1
    const o1 = V.PONTO_POR_ID['m1-ovo-1'];
    expect(passoMissoes(est, { x: o1.x, z: o1.z }).pegou).toEqual({ missaoId: 'm1', indice: 0 });

    // Tentar pegar ovo 2 com o 1 na mão não troca nem duplica
    const o2 = V.PONTO_POR_ID['m1-ovo-2'];
    expect(passoMissoes(est, { x: o2.x, z: o2.z }).pegou).toBeNull();
    expect(est.carregando).toEqual({ missaoId: 'm1', indice: 0 });

    // Entrega ovo 1 no ninho
    const ent1 = passoMissoes(est, { x: V.NINHO.x, z: V.NINHO.z + 3 });
    expect(ent1.entregou).toHaveLength(1);
    expect(ent1.concluiu).toBeNull();
    expect(est.atual.itens).toEqual([true, false, false]);

    // Pega ovo 2, NÃO entrega e salva/recarrega: ovo 1 fica, ovo 2 volta para o chão
    passoMissoes(est, { x: o2.x, z: o2.z });
    expect(est.carregando).toEqual({ missaoId: 'm1', indice: 1 });
    sincronizarSalvoMissoes(est, salvo);
    const recarregado = normalizar(JSON.stringify(salvo));
    const est2 = criarEstadoMissoes(recarregado);
    expect(est2.atual).toEqual({ id: 'm1', itens: [true, false, false] });
    expect(est2.carregando).toBeNull();

    // Completa ovos 2 e 3
    passoMissoes(est2, { x: o2.x, z: o2.z });
    passoMissoes(est2, { x: V.NINHO.x, z: V.NINHO.z });
    const o3 = V.PONTO_POR_ID['m1-ovo-3'];
    passoMissoes(est2, { x: o3.x, z: o3.z });
    const fim = passoMissoes(est2, { x: V.NINHO.x, z: V.NINHO.z });
    expect(fim.concluiu).toEqual({ id: 'm1', totalFeitas: 1, chocar: null });
    expect(est2.concluidas.m1).toEqual({ feita: true, vezes: 1 });
    expect(est2.atual).toBeNull();
  });

  it('Missões 2 e 3: frutas caem com rugido, 4 filhotes entregam no destino fixo e 3ª missão nasce o Tricerátops', () => {
    const est = criarEstadoMissoes({
      ...criarSalvoPadrao(),
      missoes: { m1: { feita: true, vezes: 1 } },
    });

    // M2: antes do rugido não pega fruta
    const a1 = V.PONTO_POR_ID['m2-arvore-1'];
    expect(passoMissoes(est, { x: a1.x, z: a1.z + 1.5 }).pegou).toBeNull();

    // Rugido longe (> 7 m) não derruba
    expect(derrubarItensComRugido(est, { x: a1.x, z: a1.z + 10 })).toHaveLength(0);

    // Derruba e entrega as 3 frutas
    const filhote = V.PONTO_POR_ID['m2-filhote'];
    for (const id of ['m2-arvore-1', 'm2-arvore-2', 'm2-arvore-3']) {
      const a = V.PONTO_POR_ID[id];
      const derr = derrubarItensComRugido(est, { x: a.x, z: a.z + 4 });
      expect(derr).toHaveLength(1);
      const p = derr[0].para;
      expect(passoMissoes(est, { x: p.x, z: p.z }).pegou?.missaoId).toBe('m2');
      passoMissoes(est, { x: filhote.x, z: filhote.z });
    }
    expect(est.concluidas.m2?.feita).toBe(true);

    // M3: junta os 4 filhotes e entrega na posição fixa de m3-mae
    for (const id of ['m3-filhote-1', 'm3-filhote-2', 'm3-filhote-3', 'm3-filhote-4']) {
      const f = V.PONTO_POR_ID[id];
      passoMissoes(est, { x: f.x, z: f.z });
    }
    expect(est.seguindo).toHaveLength(4);
    const mae3 = V.PONTO_POR_ID['m3-mae'];
    const fimM3 = passoMissoes(est, { x: mae3.x, z: mae3.z, nascidos: ['rex'] });
    expect(fimM3.entregou).toHaveLength(4);
    expect(fimM3.concluiu).toEqual({ id: 'm3', totalFeitas: 3, chocar: 'tri' });
  });

  it('trocar de missão e recarregar não perde o que já foi entregue em nenhuma', () => {
    const salvo = criarSalvoPadrao();
    const est = criarEstadoMissoes(salvo);
    const P = V.PONTO_POR_ID;
    passoMissoes(est, P['m1-ovo-1']);
    passoMissoes(est, V.NINHO);
    expect(passoMissoes(est, P['m2-filhote']).iniciou).toBe('m2');
    sincronizarSalvoMissoes(est, salvo);

    const est2 = criarEstadoMissoes(normalizar(JSON.stringify(salvo)));
    expect(est2.atual.id).toBe('m2');
    expect(est2.parciais.m1).toEqual([true, false, false]);
    expect(passoMissoes(est2, P['m1-mae']).iniciou).toBe('m1');
    expect(est2.atual.itens).toEqual([true, false, false]);

    // Missão já feita não volta para o alto da tela, mesmo com um salvo estranho.
    const est3 = criarEstadoMissoes({ missoes: { m1: { feita: true, vezes: 1 } }, atual: { id: 'm1', itens: [true] } });
    expect(est3.atual).toBeNull();
  });

  it('a fruta só é pega depois de cair no chão', () => {
    const est = criarEstadoMissoes(criarSalvoPadrao());
    const a = V.PONTO_POR_ID['m2-arvore-1'];
    const [{ para }] = derrubarItensComRugido(est, { x: a.x, z: a.z + 2 });
    expect(passoMissoes(est, { ...para, dt: 0.1 }).pegou).toBeNull();
    let t = 0.1;
    while (!passoMissoes(est, { ...para, dt: 0.05 }).pegou) t += 0.05;
    expect(t).toBeGreaterThan(0.4);
    expect(t).toBeLessThan(0.7);
  });
});
