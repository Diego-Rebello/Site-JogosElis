import { describe, expect, it } from 'vitest';
import {
  criarEstadoMissoes,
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
});
