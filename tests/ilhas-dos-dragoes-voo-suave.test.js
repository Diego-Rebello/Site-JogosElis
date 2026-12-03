import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ANEIS_DE_VENTO } from '../Games/ilhas-dos-dragoes/amigos.js';
import { aplicarPose, criarDragao, suavizarTrocaDePose } from '../Games/ilhas-dos-dragoes/cena/dragao.js';
import { criarEfeitos } from '../Games/ilhas-dos-dragoes/cena/efeitos.js';
import { ilhaFlutuante } from '../Games/ilhas-dos-dragoes/cena/pecas.js';
import {
  ALCANCE_DA_ESTRELA, ESTRELAS_DO_MUNDO, estrelasProximasParaColetar,
} from '../Games/ilhas-dos-dragoes/estrelas.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';
import { ILHAS_DO_CEU, alturaDoTerreno, topoDaIlhaDoCeu } from '../Games/ilhas-dos-dragoes/mundo.js';
import { circuloNaFaixa, criarObstaculos, obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { DADOS_IDADE, criarEstadoDoVoo, faixaDoCorpo, passoDoVoo } from '../Games/ilhas-dos-dragoes/voo.js';

const IDADES = ['filhote', 'jovem', 'adulto'];
const QUEM_VOA_LONGE = ['jovem', 'adulto'];
const H = 1 / 60;
const contexto = (idade, extra = {}) => ({
  alturaDoChao: alturaDoTerreno, idade, obstaculos: obstaculosPerto, poderes: ['rajada'], zonaDoCeu: true, ...extra,
});
const lado = (de, para) => ((para - de + 540) % 360) - 180;

/** Vira para a direita por `segundos`, solta e devolve quanto virou no total e o maior salto de giro. */
function curva(idade, segundos) {
  let s = { ...criarEstadoDoVoo({ x: 0, y: 60, z: 250, modo: 'voo' }), velocidade: DADOS_IDADE[idade].cruzeiro };
  const ctx = { alturaDoChao: -14, idade };
  let total = 0;
  let noFim = 0;
  let salto = 0;
  let saltoDoCorpo = 0;
  let giro = 0;
  for (let i = 0; i < 60 * (segundos + 1); i += 1) {
    const antes = s;
    s = passoDoVoo(s, { direita: i < segundos * 60 }, H, ctx).estadoDoVoo;
    const virou = lado(antes.direcao, s.direcao);
    total += virou;
    if (i < segundos * 60) noFim = total;
    salto = Math.max(salto, virou - giro);
    giro = virou;
    saltoDoCorpo = Math.max(saltoDoCorpo, Math.abs(s.inclinacao - antes.inclinacao));
  }
  return { total, sobra: total - noFim, salto, saltoDoCorpo, final: s };
}

describe('Ilhas dos Dragões — curvas suaves (pedido da Elis em 2026-12-02)', () => {
  it('a curva entra aos poucos, o corpo deita aos poucos e os dois voltam a zero', () => {
    for (const idade of IDADES) {
      const c = curva(idade, 1.5);
      // antes o giro inteiro entrava num quadro só
      expect(c.salto).toBeLessThan(((DADOS_IDADE[idade].giroAr * 180) / Math.PI) * H * 0.2);
      expect(c.saltoDoCorpo).toBeLessThan(0.06);
      expect(c.final.giro).toBe(0);
      expect(Math.abs(c.final.inclinacao)).toBeLessThan(0.01);
    }
  });

  it('um toque vira pouco (mira fina), segurar vira mais que antes, e soltar não passa do ponto', () => {
    for (const idade of IDADES) {
      const antes = (DADOS_IDADE[idade].giroAr * 180) / Math.PI;
      const toque = curva(idade, 0.1);
      expect(toque.total).toBeGreaterThan(1.5);
      expect(toque.total).toBeLessThan(antes * 0.1 * 0.75);
      const segurando = curva(idade, 2);
      expect(segurando.total).toBeGreaterThan(antes * 2 * 1.02);
      expect(segurando.sobra).toBeLessThan(9);
    }
  });

  it('vira igual a 30 e a 60 quadros por segundo', () => {
    const girar = (dt) => {
      let s = criarEstadoDoVoo({ x: 0, y: 60, z: 250, modo: 'voo' });
      for (let t = 0; t < 1.5 - 1e-9; t += dt) s = passoDoVoo(s, { direita: true }, dt, { alturaDoChao: -14, idade: 'jovem' }).estadoDoVoo;
      return s.direcao;
    };
    expect(Math.abs(girar(1 / 30) - girar(1 / 60))).toBeLessThan(2);
  });
});

describe('Ilhas dos Dragões — raspar a asa já pega a estrela', () => {
  it('o alcance cobre a ponta da asa aberta e a estrela, em todas as idades', () => {
    for (const idade of IDADES) {
      const d = criarDragao({ idade: DADOS_IDADE[idade].idadeNum });
      const { raio, centro } = ALCANCE_DA_ESTRELA[idade];
      for (const inclinacao of [-0.5, 0, 0.5]) {
        aplicarPose(d, 'planando', 0, { inclinacao });
        d.raiz.updateMatrixWorld(true);
        for (const asa of d.partes.asas) {
          const caixa = new THREE.Box3().setFromObject(asa.antebraco);
          const x = asa.lado > 0 ? caixa.max.x : caixa.min.x;
          const y = (caixa.min.y + caixa.max.y) / 2;
          // a estrela tem uns 0,9 m do meio à ponta
          expect(Math.hypot(x, y - centro) + 0.9, `${idade} ${inclinacao}`).toBeLessThan(raio);
        }
      }
    }
  });

  it('passando com a estrela na ponta da asa pega; a uma asa de distância, não', () => {
    const e = ESTRELAS_DO_MUNDO.find(q => q.lugar === 'floresta' && q.tipo === 'alto');
    const a = dx => estrelasProximasParaColetar({ x: e.x + dx, y: e.y, z: e.z }, [], [], 'adulto');
    expect(a(4.5)).toEqual([e.indice]);
    expect(a(9)).toEqual([]);
  });

  it('as do fundo do mar continuam só para quem mergulha', () => {
    for (const e of ESTRELAS_DO_MUNDO.filter(q => q.submersa)) {
      const em = y => estrelasProximasParaColetar({ x: e.x, y, z: e.z }, [], ['mergulho'], 'adulto');
      expect(em(0.2)).toEqual([]);
      expect(em(e.y)).toEqual([e.indice]);
    }
  });
});

describe('Ilhas dos Dragões — as Ilhas do Céu seguram o dragão', { timeout: 30000 }, () => {
  const ROCHAS = criarObstaculos().filter(o => o.tipo === 'ilhaDoCeu');

  /** Quanto o meio do corpo está dentro da rocha desenhada, sem folga nenhuma (≤ 0: fora). */
  function dentroDaRocha(s, idade) {
    let pior = -Infinity;
    for (const o of ROCHAS) {
      const c = circuloNaFaixa({ ...o, folga: 0 }, ...faixaDoCorpo(s, DADOS_IDADE[idade].escala));
      if (c) pior = Math.max(pior, c.raio - Math.hypot(s.x - c.x, s.z - c.z));
    }
    return pior;
  }

  it('são as 5, e o perfil cobre a rocha desenhada em volta toda', () => {
    expect(ROCHAS).toHaveLength(ILHAS_DO_CEU.length);
    const g = ilhaFlutuante(20);
    g.updateMatrixWorld(true);
    const raio = new THREE.Raycaster();
    for (const y of [-26, -22, -18, -14, -10, -6, -2, -0.5]) {
      const c = circuloNaFaixa({ ...ROCHAS[0], x: 0, y: 0, z: 0, escala: 20, topo: 0 }, y, y);
      let fora = 0;
      for (let k = 0; k < 24; k += 1) {
        const a = (k / 24) * Math.PI * 2 + 0.05;
        raio.set(new THREE.Vector3(Math.cos(a) * 60, y, Math.sin(a) * 60), new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a)));
        // a cachoeira e os cipós deixam passar
        const hit = raio.intersectObjects(g.children, true)
          .find(h => h.object.geometry.type !== 'PlaneGeometry' && h.object.scale.x !== 0.18);
        if (!hit) continue;
        const r = Math.hypot(hit.point.x, hit.point.z);
        expect(r, `y ${y}`).toBeLessThan(c.raio + 0.3);
        if (r > c.raio - 5.5) fora += 1;
      }
      expect(fora, `y ${y}`).toBeGreaterThan(8);
    }
  });

  it('voando contra ela de qualquer lado e altura, contorna sem atravessar, sem parar e sem tranco', () => {
    for (const idade of QUEM_VOA_LONGE) {
      for (const rajada of [false, true]) {
        for (const ic of ILHAS_DO_CEU) {
          for (const fy of [-1.1, -0.8, -0.4, -0.2]) {
            for (let k = 0; k < 6; k += 1) {
              const a = (k / 6) * 360 + 10;
              const rad = (a * Math.PI) / 180;
              const desvio = [0, 0.3, -0.6][k % 3] * ic.raio;
              const y = ic.y + fy * ic.raio;
              if (y > ic.y - 5) continue;
              let s = criarEstadoDoVoo({
                x: ic.x - Math.sin(rad) * (ic.raio + 45) + Math.cos(rad) * desvio,
                y,
                z: ic.z + Math.cos(rad) * (ic.raio + 45) + Math.sin(rad) * desvio,
                direcao: a,
                modo: 'voo',
              });
              s.velocidade = DADOS_IDADE[idade].rapida;
              let pior = -Infinity;
              let tranco = 0;
              for (let i = 0; i < 60 * 9; i += 1) {
                const antes = s;
                s = passoDoVoo({ ...s, y, vy: 0 }, { frente: true, rajada }, H, contexto(idade)).estadoDoVoo;
                pior = Math.max(pior, dentroDaRocha(s, idade));
                tranco = Math.max(tranco, Math.hypot(s.x - antes.x, s.z - antes.z) * 60);
              }
              const onde = `${idade} ${ic.id} ${fy} ${k} ${rajada}`;
              expect(pior, onde).toBeLessThan(0);
              expect(tranco, onde).toBeLessThan(DADOS_IDADE[idade][rajada ? 'rajada' : 'rapida'] * 2.2);
              expect(Math.hypot(s.x - ic.x, s.z - ic.z), onde).toBeGreaterThan(ic.raio + 10);
            }
          }
        }
      }
    }
  });

  it('subindo por baixo, escorrega pela encosta e sai na beirada, sem aparecer em cima de repente', () => {
    for (const idade of QUEM_VOA_LONGE) {
      for (const ic of ILHAS_DO_CEU) {
        for (const entrada of [{ subir: true, freio: true }, { subir: true }]) {
          for (let k = 0; k < 6; k += 1) {
            const r = (k / 6) * ic.raio * 0.9;
            const yBase = ic.y - ic.raio * 1.45 - 6;
            let s = criarEstadoDoVoo({ x: ic.x + Math.cos(k * 2) * r, y: yBase, z: ic.z + Math.sin(k * 2) * r, direcao: k * 60, modo: 'voo' });
            let pior = -Infinity;
            let pulo = 0;
            for (let i = 0; i < 60 * 14; i += 1) {
              const antes = s;
              s = passoDoVoo(s, entrada, H, contexto(idade)).estadoDoVoo;
              pior = Math.max(pior, dentroDaRocha(s, idade));
              pulo = Math.max(pulo, s.y - antes.y);
            }
            const onde = `${idade} ${ic.id} ${k} ${Boolean(entrada.freio)}`;
            expect(pior, onde).toBeLessThan(0.3);
            expect(pulo, onde).toBeLessThan(0.6);
            expect(s.y, onde).toBeGreaterThan(ic.y);
          }
        }
      }
    }
  });

  it('chegando 2 m abaixo da grama, sobe na beirada sozinho e pousa em cima', () => {
    for (const idade of QUEM_VOA_LONGE) {
      for (const ic of ILHAS_DO_CEU) {
        let s = criarEstadoDoVoo({ x: ic.x + ic.raio * 0.3, y: ic.y - 2, z: ic.z + ic.raio + 40, direcao: 0, modo: 'voo' });
        s.velocidade = DADOS_IDADE[idade].cruzeiro;
        let pior = -Infinity;
        let pulo = 0;
        for (let i = 0; i < 60 * 12 && s.z > ic.z + ic.raio * 0.75; i += 1) {
          const antes = s;
          s = passoDoVoo(s, {}, H, contexto(idade)).estadoDoVoo;
          pior = Math.max(pior, dentroDaRocha(s, idade));
          pulo = Math.max(pulo, s.y - antes.y);
        }
        expect(pior, `${idade} ${ic.id}`).toBeLessThan(0.3);
        expect(pulo, `${idade} ${ic.id}`).toBeLessThan(0.6);
        for (let i = 0; i < 60 * 8 && s.modo === 'voo'; i += 1) {
          s = passoDoVoo(s, { descer: true, freio: true }, H, contexto(idade)).estadoDoVoo;
        }
        expect(s.modo).toBe('chao');
        expect(s.y).toBeCloseTo(topoDaIlhaDoCeu(ic, s.x, s.z), 1);
      }
    }
  });

  it('nenhuma estrela nem anel de vento ficou preso na rocha', () => {
    for (const p of [...ESTRELAS_DO_MUNDO, ...ANEIS_DE_VENTO]) {
      for (const o of ROCHAS) {
        const c = circuloNaFaixa(o, p.y - 1, p.y + 1);
        if (c) expect(Math.hypot(p.x - c.x, p.z - c.z), JSON.stringify(p)).toBeGreaterThan(c.raio + 1);
      }
    }
  });
});

describe('Ilhas dos Dragões — sopro em voo rápido', () => {
  /** Sopra voando em frente e devolve, quadro a quadro, quanto cada chama viva está à frente da boca. */
  function soprarVoando(velocidade, idade = 'adulto') {
    const cena = new THREE.Scene();
    const efeitos = criarEfeitos(cena);
    const dragao = criarDragao({ idade: DADOS_IDADE[idade].idadeNum });
    cena.add(dragao.raiz);
    let estado = criarEstado({ etapa: 'jogando', idade, poderes: ['brasa', 'rajada'], x: 0, y: 60, z: 250, modo: 'voo' });
    const quadros = [];
    const boca = new THREE.Vector3();
    for (let i = 0; i < 80; i += 1) {
      estado = { ...estado, posicao: { ...estado.posicao, velocidade, z: estado.posicao.z - velocidade * H } };
      const { x, y, z } = estado.posicao;
      dragao.raiz.position.set(x, y, z);
      dragao.raiz.rotation.y = Math.PI;
      aplicarPose(dragao, 'soprando', i * H, { noAr: true, planando: true });
      dragao.raiz.updateMatrixWorld(true);
      dragao.partes.boca.getWorldPosition(boca);
      if (i === 3) efeitos.dispararSopro('brasa', boca, { x: 0, y: -0.08, z: -1 }, { doJogador: true });
      efeitos.atualizar(i * H, estado, { hora: 9, dragao });
      const sopro = cena.getObjectByName('sopro');
      const pos = sopro.geometry.attributes.position;
      const vida = sopro.geometry.attributes.aIdade;
      const frente = [];
      for (let k = 0; k < pos.count; k += 1) if (vida.getX(k) < 1) frente.push(boca.z - pos.getZ(k));
      quadros.push({ frente, visivel: sopro.visible });
    }
    return quadros;
  }

  it('o fogo sai para a frente da boca, parado, em cruzeiro e na Rajada, e nunca fica para trás', () => {
    for (const v of [0, 20, 30, 48]) {
      const quadros = soprarVoando(v);
      const todas = quadros.flatMap(q => q.frente);
      expect(todas.length).toBeGreaterThan(500);
      expect(Math.min(...todas), `${v} m/s`).toBeGreaterThan(-0.5);
      expect(Math.max(...todas), `${v} m/s`).toBeGreaterThan(5);
      expect(Math.max(...todas), `${v} m/s`).toBeLessThan(18);
      expect(quadros.at(-1)).toEqual({ frente: [], visivel: false });
    }
  });

  it('trocar de pose leva as asas aos poucos em vez de saltar', () => {
    const d = criarDragao({ idade: 1 });
    const asa = d.partes.asas[0].ombro;
    const antes = new THREE.Quaternion();
    let salto = 0;
    for (let i = 0; i < 120; i += 1) {
      const pose = i < 40 ? 'planando' : (i < 80 ? 'voando' : 'parado');
      antes.copy(asa.quaternion);
      aplicarPose(d, pose, i * H, {});
      suavizarTrocaDePose(d, pose, H);
      if (i > 0) salto = Math.max(salto, antes.angleTo(asa.quaternion));
    }
    expect(salto).toBeLessThan(0.3);
    const solto = criarDragao({ idade: 1 });
    aplicarPose(solto, 'parado', 119 * H, {});
    expect(solto.partes.asas[0].ombro.quaternion.angleTo(asa.quaternion)).toBeLessThan(0.01);
  });

  it('a estrela pega voa até o dragão e some nele', () => {
    const cena = new THREE.Scene();
    const efeitos = criarEfeitos(cena);
    const e = ESTRELAS_DO_MUNDO[0];
    const estado = { ...criarEstado({ etapa: 'jogando', x: e.x + 3, y: e.y, z: e.z, modo: 'voo' }), estrelas: [e.indice] };
    const inst = cena.getObjectByName('estrelas-do-ceu');
    const m = new THREE.Matrix4();
    const ver = () => {
      inst.getMatrixAt(0, m);
      return { x: m.elements[12], tamanho: m.getMaxScaleOnAxis() };
    };
    efeitos.atualizar(1, estado, {});
    expect(ver().tamanho).toBe(0);
    efeitos.puxarEstrela(e.indice);
    efeitos.atualizar(1.04, estado, {});
    const a = ver();
    for (let i = 1; i <= 5; i += 1) efeitos.atualizar(1.04 + i * 0.04, estado, {});
    const depois = ver();
    expect(a.tamanho).toBeGreaterThan(depois.tamanho);
    expect(depois.x).toBeGreaterThan(a.x + 0.8);
    for (let i = 1; i <= 6; i += 1) efeitos.atualizar(1.24 + i * 0.04, estado, {});
    expect(ver().tamanho).toBe(0);
  });
});
