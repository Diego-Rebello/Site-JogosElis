import { describe, expect, it } from 'vitest';
import { criarSorteio } from '../Games/ilhas-dos-dragoes/mundo.js';
import { PROFUNDIDADE_LIMITE, criarEstadoAndar, obstaculosDoVale, passoAndar } from '../rael/vale-dos-dinos/andar.js';
import { DIST_TELEPORTE, RECUO_FORA_DA_VISTA, criarFila, entrarNaFila, passoFila } from '../rael/vale-dos-dinos/fila.js';
import { criarEstadoMissoes, passoMissoes } from '../rael/vale-dos-dinos/missoes.js';
import { criarSalvoPadrao } from '../rael/vale-dos-dinos/salvar.js';
import {
  RAIO_SUSTO,
  TEMPO_TOTAL_MAX,
  criarAmigoSusto,
  dispararSusto,
  passoSusto,
} from '../rael/vale-dos-dinos/susto.js';
import * as V from '../rael/vale-dos-dinos/vale.js';

const OBSTACULOS_M2 = ['m2-arvore-1', 'm2-arvore-2', 'm2-arvore-3'].map((id) => {
  const p = V.PONTO_POR_ID[id];
  return { x: p.x, z: p.z, raio: 0.45, tipo: 'samambaiacu' };
});

describe('Vale dos Dinos — Etapa 1E: sustinho (D9) e fila de filhotes', () => {
  it('10 mil rugidos ao acaso: todo amigo volta em <= 5 s, sem entrar em obstáculo/água e sem mudar a missão', () => {
    const obstaculos = [...obstaculosDoVale(), ...OBSTACULOS_M2];
    const sorteio = criarSorteio(424242);
    const estMissoes = criarEstadoMissoes(criarSalvoPadrao());
    const maePos = V.PONTO_POR_ID['m1-mae'];
    passoMissoes(estMissoes, { x: maePos.x, z: maePos.z + 2 });
    const snapshotMissao = JSON.stringify({ atual: estMissoes.atual, concluidas: estMissoes.concluidas });

    const amigosBase = ['m1-mae', 'm2-filhote', 'm3-mae'].map((id) => {
      const p = V.PONTO_POR_ID[id];
      return { id, x: p.x, z: p.z, raio: id === 'm2-filhote' ? 0.5 : 0.9 };
    });

    for (let i = 0; i < 10000; i += 1) {
      const base = amigosBase[i % amigosBase.length];
      const amigo = criarAmigoSusto({ id: base.id, x: base.x, z: base.z, raio: base.raio });
      const ang = sorteio() * Math.PI * 2;
      const dist = sorteio() * (RAIO_SUSTO + 2);
      const rx = base.x + Math.cos(ang) * dist;
      const rz = base.z + Math.sin(ang) * dist;

      dispararSusto([amigo], { x: rx, z: rz, obstaculos });
      if (amigo.fase === 'normal') continue;

      let tempo = 0;
      const dt = 0.2;
      while (amigo.fase !== 'normal' && tempo <= TEMPO_TOTAL_MAX + 0.25) {
        passoSusto([amigo], dt, { xRex: rx, zRex: rz });
        tempo += dt;
        // Checa nunca entrar em água funda nem em obstáculo
        if (V.alturaDoChao(amigo.x, amigo.z) < PROFUNDIDADE_LIMITE) {
          throw new Error(`Amigo ${amigo.id} entrou na água funda em (${amigo.x}, ${amigo.z})`);
        }
        if (Math.hypot(amigo.x, amigo.z) > V.RAIO_DO_VALE) {
          throw new Error(`Amigo ${amigo.id} saiu do vale`);
        }
        if (amigo.fase === 'correndo' || amigo.fase === 'voltando') {
          for (let j = 0; j < obstaculos.length; j += 1) {
            const o = obstaculos[j];
            if (Math.hypot(amigo.x - o.x, amigo.z - o.z) < o.raio + amigo.raio * 0.5) {
              throw new Error(`Amigo ${amigo.id} entrou em obstáculo ${o.tipo}`);
            }
          }
        }
      }
      if (amigo.fase !== 'normal') throw new Error(`Amigo ${amigo.id} não voltou: ${amigo.fase}`);
      if (tempo > TEMPO_TOTAL_MAX + 0.25) throw new Error(`Tempo excessivo: ${tempo}`);
      if (amigo.x !== amigo.origemX || amigo.z !== amigo.origemZ) {
        throw new Error(`Posição final diferente da origem para ${amigo.id}`);
      }
    }

    expect(JSON.stringify({ atual: estMissoes.atual, concluidas: estMissoes.concluidas })).toBe(snapshotMissao);
  });

  it('respeita naFila, noAlto, escondido, festa e não reinicia durante corrida', () => {
    const pos = V.PONTO_POR_ID['m1-mae'];
    const naFila = criarAmigoSusto({ id: 'f1', x: pos.x, z: pos.z, naFila: true });
    const noAlto = criarAmigoSusto({ id: 'a1', x: pos.x, z: pos.z, noAlto: true });
    const escondido = criarAmigoSusto({ id: 'e1', x: pos.x, z: pos.z, escondido: true });
    const normal = criarAmigoSusto({ id: 'n1', x: pos.x, z: pos.z });

    // Na festa ninguém corre
    expect(dispararSusto([normal], { x: pos.x + 2, z: pos.z, festa: true }).riu).toBe(false);
    expect(normal.fase).toBe('normal');

    const res = dispararSusto([naFila, noAlto, escondido, normal], { x: pos.x + 2, z: pos.z });
    expect(res.riu).toBe(true);
    expect(naFila.fase).toBe('puloCurto');
    expect(noAlto.fase).toBe('normal');
    expect(escondido.fase).toBe('normal');
    expect(escondido.riu).toBe(true);
    expect(normal.fase).toBe('pulo');

    // Avança normal para correndo e ruge de novo: não reinicia
    passoSusto([normal], 0.2, { xRex: pos.x + 2, z: pos.z });
    passoSusto([normal], 0.2, { xRex: pos.x + 2, z: pos.z });
    expect(normal.fase).toBe('correndo');
    const tAntes = normal.tFase;
    dispararSusto([normal], { x: pos.x + 1, z: pos.z });
    expect(normal.fase).toBe('correndo');
    expect(normal.tFase).toBe(tAntes);
  });

  it('fila de 4 filhotes em curvas fechadas por 60 s não trava, não treme e teleporta > 25 m', () => {
    const obstaculos = [...obstaculosDoVale(), ...OBSTACULOS_M2];
    const fila = criarFila();
    const lider = criarEstadoAndar({ especie: 'rex', x: -58, z: 4, rumo: 0 });
    ['f1', 'f2', 'f3', 'f4'].forEach((id, i) => {
      entrarNaFila(fila, id, { x: lider.x - i * 1.5, z: lider.z + 2 + i });
    });

    const dt = 1 / 60;
    for (let step = 0; step < 3600; step += 1) {
      const esquerda = (Math.floor(step / 90) % 2) === 0;
      passoAndar(lider, { frente: true, esquerda, direita: !esquerda }, dt, { obstaculos });
      passoFila(fila, lider, dt, { obstaculos });

      for (const id of fila.ordem) {
        const f = fila.filhotes[id];
        expect(Number.isFinite(f.x) && Number.isFinite(f.z)).toBe(true);
        expect(V.alturaDoChao(f.x, f.z)).toBeGreaterThanOrEqual(PROFUNDIDADE_LIMITE - 0.1);
        expect(Math.hypot(f.x - lider.x, f.z - lider.z)).toBeLessThanOrEqual(26);
      }
    }

    // Parado por 1 s: filhotes estabilizam sem tremer
    for (let step = 0; step < 60; step += 1) {
      passoFila(fila, lider, dt, { obstaculos });
    }
    const antes = fila.ordem.map(id => ({ x: fila.filhotes[id].x, z: fila.filhotes[id].z }));
    for (let step = 0; step < 30; step += 1) {
      passoFila(fila, lider, dt, { obstaculos });
    }
    fila.ordem.forEach((id, i) => {
      expect(Math.hypot(fila.filhotes[id].x - antes[i].x, fila.filhotes[id].z - antes[i].z)).toBeLessThan(0.05);
    });

    // Líder longe demais: reaparecem atrás da câmera (fora da vista) e alcançam andando, sem outro salto.
    lider.x = 0;
    lider.z = 34;
    lider.rumo = 0;
    passoFila(fila, lider, dt, { obstaculos });
    for (const id of fila.ordem) {
      const f = fila.filhotes[id];
      expect(f.z - lider.z).toBeGreaterThan(RECUO_FORA_DA_VISTA - 3); // olhando para o norte, atrás é +z
      expect(Math.hypot(f.x - lider.x, f.z - lider.z)).toBeLessThanOrEqual(DIST_TELEPORTE);
    }
    for (let step = 0; step < 300; step += 1) passoFila(fila, lider, dt, { obstaculos });
    expect(Math.hypot(fila.filhotes.f1.x - lider.x, fila.filhotes.f1.z - lider.z)).toBeLessThan(3);
  });

  it('com o líder andando, a fila anda lisa: velocidade constante e a pose não pisca', () => {
    for (const [nome, entrada] of [['reto', () => ({ frente: true })], ['curvas', s => ({ frente: true, esquerda: s % 240 > 120 })]]) {
      const fila = criarFila();
      const lider = criarEstadoAndar({ especie: 'rex', x: 0, z: 60, rumo: 0 });
      ['f1', 'f2', 'f3', 'f4'].forEach((id, i) => entrarNaFila(fila, id, { x: i, z: 62 + i }));
      const dt = 1 / 60;
      let trocas = 0;
      let maiorTranco = 0;
      const antes = {};
      for (let step = 0; step < 720; step += 1) {
        passoAndar(lider, entrada(step), dt, { obstaculos: [] });
        passoFila(fila, lider, dt, { obstaculos: [] });
        for (const id of fila.ordem) {
          const f = fila.filhotes[id];
          const a = antes[id];
          const vel = a ? Math.hypot(f.x - a.x, f.z - a.z) / dt : 0;
          if (a && step > 180) {
            if (a.andando !== f.andando) trocas += 1;
            maiorTranco = Math.max(maiorTranco, Math.abs(vel - a.vel));
          }
          antes[id] = { x: f.x, z: f.z, andando: f.andando, vel };
        }
      }
      expect(trocas, `${nome}: trocas de pose`).toBe(0);
      expect(maiorTranco, `${nome}: maior mudança de velocidade num quadro (m/s)`).toBeLessThan(1.2);
    }
  });

  it('a risadinha começa depois do pulo e da corrida, não junto com o rugido', () => {
    const pos = V.PONTO_POR_ID['m1-mae'];
    const amigo = criarAmigoSusto({ id: 'n1', x: pos.x, z: pos.z });
    dispararSusto([amigo], { x: pos.x + 2, z: pos.z });
    let riuEm = null;
    let vezes = 0;
    for (let t = 0; t < 5.2; t += 1 / 60) {
      if (passoSusto([amigo], 1 / 60, {}).comecouARir) { vezes += 1; riuEm ??= t; }
    }
    expect(vezes).toBe(1);
    expect(riuEm).toBeGreaterThan(1.2);
  });
});
