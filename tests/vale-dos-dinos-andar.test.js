import { describe, expect, it } from 'vitest';
import { criarSorteio } from '../Games/ilhas-dos-dragoes/mundo.js';
import * as V from '../rael/vale-dos-dinos/vale.js';
import {
  DADOS_ANDAR,
  PROFUNDIDADE_LIMITE,
  VELOCIDADE_RE,
  criarEstadoAndar,
  obstaculosDoVale,
  passoAndar,
} from '../rael/vale-dos-dinos/andar.js';
import { CAMERA_DE_TRAS, resolverPosicaoCamera } from '../rael/vale-dos-dinos/cena/camera.js';

const ESPECIES = Object.keys(DADOS_ANDAR);

describe('Vale dos Dinos — Etapa 0D: andar e câmera', () => {
  it('anda, acelera para correr após 1,2 s, freia em < 0,6 s, dá ré e vira parado', () => {
    for (const especie of ESPECIES) {
      const dados = DADOS_ANDAR[especie];
      const e = criarEstadoAndar({ especie, x: 0, z: 34, rumo: 0, alturaDoChao: () => 2 });

      // 0,8 s segurando frente: está na velocidade de andar
      for (let i = 0; i < 16; i += 1) passoAndar(e, { frente: true }, 0.05);
      expect(e.velocidade).toBeCloseTo(dados.andar, 1);
      expect(e.correndo).toBe(false);

      // até 2,0 s segurando frente: acelerou até correr
      for (let i = 0; i < 24; i += 1) passoAndar(e, { frente: true }, 0.05);
      expect(e.velocidade).toBeCloseTo(dados.correr, 1);
      expect(e.correndo).toBe(true);

      // soltou: para completamente em menos de 0,6 s
      for (let i = 0; i < 12; i += 1) passoAndar(e, {}, 0.05);
      expect(e.velocidade).toBe(0);

      // ré a 2,5 m/s
      for (let i = 0; i < 10; i += 1) passoAndar(e, { tras: true }, 0.05);
      expect(e.velocidade).toBeCloseTo(-VELOCIDADE_RE, 1);

      // parado: vira no lugar sem avançar a passada
      const p = criarEstadoAndar({ especie, x: 0, z: 34, rumo: 0, alturaDoChao: () => 2 });
      const evEsq = passoAndar(p, { esquerda: true }, 0.1);
      expect(evEsq.andou).toBe(0);
      expect(p.passo).toBe(0);
      expect(p.rumo).toBeGreaterThan(180);

      const p2 = criarEstadoAndar({ especie, x: 0, z: 34, rumo: 0, alturaDoChao: () => 2 });
      passoAndar(p2, { direita: true }, 0.1);
      expect(p2.rumo).toBeGreaterThan(0);
      expect(p2.rumo).toBeLessThan(180);
    }
  });

  it('de frente para uma pedra, o dino escorrega em volta e não trava', () => {
    const pedra = [{ x: 0, z: 24, raio: 1.5, tipo: 'pedra' }];
    const e = criarEstadoAndar({ especie: 'rex', x: 0, z: 30, rumo: 0, alturaDoChao: () => 2 });
    for (let i = 0; i < 120; i += 1) {
      passoAndar(e, { frente: true }, 0.05, { obstaculos: pedra });
    }
    expect(e.z).toBeLessThan(20);
  });

  it('só o braquiossauro entra em água funda (> 0,9 m); os outros param com respingo', () => {
    const obstaculos = obstaculosDoVale();
    for (const especie of ESPECIES) {
      const e = criarEstadoAndar({ especie, x: 46, z: -2, rumo: 90 });
      let respingou = false;
      let minY = e.y;
      for (let i = 0; i < 120; i += 1) {
        const ev = passoAndar(e, { frente: true }, 0.05, { obstaculos });
        if (ev.respingo) respingou = true;
        if (e.y < minY) minY = e.y;
      }
      if (especie === 'braq') {
        expect(minY).toBeLessThan(-2.5);
        expect(respingou).toBe(false);
      } else {
        expect(minY).toBeGreaterThanOrEqual(PROFUNDIDADE_LIMITE - 1e-3);
        expect(respingou).toBe(true);
      }
    }
  });

  it('200 mil passos com teclas ao acaso para os 4 dinos (nunca sai, nunca prende, nunca afunda)', () => {
    const obstaculos = obstaculosDoVale();
    const passosPorDino = 50000; // 4 × 50.000 = 200.000 passos no total
    const sorteio = criarSorteio(20261221);
    const dt = 0.05;

    for (const especie of ESPECIES) {
      const dados = DADOS_ANDAR[especie];
      const e = criarEstadoAndar({ especie, x: V.LARGADA.x, z: V.LARGADA.z, rumo: V.LARGADA.rumo });
      let entrada = { frente: true, tras: false, esquerda: false, direita: false };
      let trocarEm = 10;
      let tempoDentro = 0;
      let minY = e.y;

      for (let i = 0; i < passosPorDino; i += 1) {
        if (i >= trocarEm) {
          const r = sorteio();
          entrada = {
            frente: r < 0.72,
            tras: r >= 0.72 && r < 0.85,
            esquerda: sorteio() < 0.3,
            direita: sorteio() < 0.3,
          };
          trocarEm = i + 5 + Math.floor(sorteio() * 35);
        }

        passoAndar(e, entrada, dt, { obstaculos });

        expect(Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.z)).toBe(true);
        expect(Math.hypot(e.x, e.z)).toBeLessThanOrEqual(V.RAIO_DO_VALE + 1e-3);
        expect(e.y).toBeCloseTo(V.alturaDoChao(e.x, e.z), 6);

        if (e.y < minY) minY = e.y;
        if (especie !== 'braq') {
          expect(e.y).toBeGreaterThanOrEqual(PROFUNDIDADE_LIMITE - 1e-3);
        }

        const dentro = obstaculos.some(o => Math.hypot(e.x - o.x, e.z - o.z) < o.raio + dados.raio - 0.02);
        tempoDentro = dentro ? tempoDentro + dt : 0;
        expect(tempoDentro, `${especie} dentro de obstáculo > 0,2 s no passo ${i}`).toBeLessThanOrEqual(0.2);
      }
    }
  });

  it('câmera respeita tabela 4.2, nunca entra no chão e chega perto atrás de pedra', () => {
    for (const especie of ESPECIES) {
      const c = CAMERA_DE_TRAS[especie];
      const r = resolverPosicaoCamera({
        x: 0,
        y: 2,
        z: 20,
        rumo: 0,
        especie,
        alturaDoChao: () => 2,
      });
      expect(r.dist).toBeCloseTo(c.dist, 4);
      expect(r.pos[1]).toBeCloseTo(2 + c.alt, 4);
      expect(r.alvo[1]).toBeCloseTo(2 + c.mira, 4);

      const pedraNoMeio = [{ x: 0, z: 24, raio: 1.5 }];
      const rPerto = resolverPosicaoCamera({
        x: 0,
        y: 2,
        z: 20,
        rumo: 0,
        especie,
        alturaDoChao: () => 2,
        obstaculos: pedraNoMeio,
      });
      expect(rPerto.dist).toBeLessThan(c.dist);
    }

    // Varre centenas de pontos no vale inteiro (vulcão, serra, lago)
    const obs = obstaculosDoVale();
    for (let x = -100; x <= 100; x += 20) {
      for (let z = -100; z <= 100; z += 20) {
        if (Math.hypot(x, z) > V.RAIO_DO_VALE) continue;
        const y = V.alturaDoChao(x, z);
        for (const rumo of [0, 90, 180, 270]) {
          const r = resolverPosicaoCamera({ x, y, z, rumo, especie: 'rex', alturaDoChao: V.alturaDoChao, obstaculos: obs });
          expect(r.pos[1]).toBeGreaterThanOrEqual(V.alturaDoChao(r.pos[0], r.pos[2]) + 1.4 - 1e-4);
        }
      }
    }
  });
});
