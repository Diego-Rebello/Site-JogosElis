import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  ILHAS_DO_CEU, LUGARES, RIOS, alturaDoTerreno, topoDaIlhaDoCeu,
} from '../Games/ilhas-dos-dragoes/mundo.js';
import { CAMINHO_CACHOEIRA } from '../Games/ilhas-dos-dragoes/amigos.js';
import { BICHOS_DADOS, posicaoDoBicho } from '../Games/ilhas-dos-dragoes/bichos.js';
import { criarEfeitos } from '../Games/ilhas-dos-dragoes/cena/efeitos.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';
import { ENTRADAS } from '../Games/ilhas-dos-dragoes/dados.js';
import { espalharMundo } from '../Games/ilhas-dos-dragoes/espalhamento.js';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { circuloNaFaixa, obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';
import {
  QUADRA_DA_RELVA, criarRelva, estaProibidoNaRelva, gerarQuadra,
} from '../Games/ilhas-dos-dragoes/cena/relva.js';

function pontosDaQuadra(q) {
  const pts = [];
  for (let i = 0; i < q.tufosN; i += 1) {
    const o = i * 16;
    pts.push({ tipo: 'tufo', x: q.tufosMat[o + 12], y: q.tufosMat[o + 13], z: q.tufosMat[o + 14] });
  }
  for (let i = 0; i < q.floresN; i += 1) {
    const o = i * 16;
    pts.push({ tipo: 'flor', x: q.floresMat[o + 12], y: q.floresMat[o + 13], z: q.floresMat[o + 14] });
  }
  return pts;
}

function quadrasNoRaio(cx, cz, raio) {
  const qx0 = Math.floor((cx - raio) / QUADRA_DA_RELVA);
  const qx1 = Math.floor((cx + raio) / QUADRA_DA_RELVA);
  const qz0 = Math.floor((cz - raio) / QUADRA_DA_RELVA);
  const qz1 = Math.floor((cz + raio) / QUADRA_DA_RELVA);
  const lista = [];
  for (let qx = qx0; qx <= qx1; qx += 1) {
    for (let qz = qz0; qz <= qz1; qz += 1) {
      lista.push([qx, qz]);
    }
  }
  return lista;
}

function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq <= 1e-8) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

describe('Ilhas dos Dragões — capim e flores (PLANO-J16-VISUAL, Etapa A4)', () => {
  it('gera sempre as mesmas posições e cores para a mesma quadra (passo 4)', () => {
    const amostras = [
      [0, 31],     // Ilha do Ninho
      [-45, 19],   // Floresta dos Cogumelos
      [52, 31],    // Lagoa de Cristal
      [-12, -12],  // Ilha do Céu 1
    ];
    for (const [qx, qz] of amostras) {
      const a = gerarQuadra(qx, qz);
      const b = gerarQuadra(qx, qz);
      expect(a.tufosN).toBe(b.tufosN);
      expect(a.floresN).toBe(b.floresN);
      expect(Array.from(a.tufosMat)).toEqual(Array.from(b.tufosMat));
      expect(Array.from(a.tufosCor)).toEqual(Array.from(b.tufosCor));
      expect(Array.from(a.floresMat)).toEqual(Array.from(b.floresMat));
      expect(Array.from(a.floresCor)).toEqual(Array.from(b.floresCor));
    }
    expect(gerarQuadra(0, 31).tufosN).toBeGreaterThan(0);
    expect(gerarQuadra(-45, 19).tufosN).toBeGreaterThan(0);
    expect(gerarQuadra(-12, -12).tufosN).toBeGreaterThan(0);
  });

  it('não nasce dentro de lugares planos, obstáculos, rios, segredos, bichos, plantas do caderno nem estrelas (passo 3)', () => {
    // 1. Lugares com plano
    for (const l of LUGARES) {
      if (!l.plano) continue;
      expect(estaProibidoNaRelva(l.x, l.z, Math.max(0, alturaDoTerreno(l.x, l.z)))).toBe(true);
      for (const [qx, qz] of quadrasNoRaio(l.x, l.z, l.plano + 2)) {
        for (const p of pontosDaQuadra(gerarQuadra(qx, qz))) {
          expect(Math.hypot(p.x - l.x, p.z - l.z), `${l.id} (${p.tipo})`).toBeGreaterThanOrEqual(l.plano - 0.01);
        }
      }
    }

    // 2. Obstáculos (troncos e pedras) nas ilhas verdes e nas Ilhas do Céu
    const centros = [
      { x: 0, z: 250, r: 90 },
      { x: -395, z: 85, r: 90 },
      { x: 435, z: 235, r: 90 },
      { x: -95, z: -95, r: 40 },
    ];
    for (const c of centros) {
      for (const [qx, qz] of quadrasNoRaio(c.x, c.z, c.r)) {
        for (const p of pontosDaQuadra(gerarQuadra(qx, qz))) {
          for (const o of obstaculosPerto(p.x, p.z)) {
            if (o.tipo === 'ilhaDoCeu') continue;
            const circ = circuloNaFaixa(o, p.y - 0.4, p.y + 0.8);
            if (circ) {
              expect(Math.hypot(p.x - circ.x, p.z - circ.z), `${o.tipo} em ${p.x},${p.z}`).toBeGreaterThanOrEqual(circ.raio + 0.99);
            }
          }
        }
      }
    }

    // 3. Fitas dos rios e cachoeira
    for (const caminho of [RIOS.riacho, RIOS.geleira, CAMINHO_CACHOEIRA]) {
      const curva = new THREE.CatmullRomCurve3(
        caminho.pontos.map(([x, z], i) => new THREE.Vector3(x, caminho.larguras[i], z)),
        false,
        'centripetal',
      );
      const segs = [];
      const total = Math.max(2, Math.round(curva.getLength() / 1.5));
      let ant = curva.getPointAt(0);
      for (let i = 1; i <= total; i += 1) {
        const atual = curva.getPointAt(i / total);
        segs.push({ ax: ant.x, az: ant.z, bx: atual.x, bz: atual.z, r: Math.max(ant.y, atual.y) });
        ant = atual;
      }
      const xs = caminho.pontos.map(pt => pt[0]);
      const zs = caminho.pontos.map(pt => pt[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      const raio = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + 12;
      for (const [qx, qz] of quadrasNoRaio(cx, cz, raio)) {
        for (const p of pontosDaQuadra(gerarQuadra(qx, qz))) {
          for (const s of segs) {
            expect(distSeg(p.x, p.z, s.ax, s.az, s.bx, s.bz)).toBeGreaterThanOrEqual(s.r + 0.8);
          }
        }
      }
    }

    // 4. Segredos no chão
    for (const s of SEGREDOS_DADOS) {
      if (s.id === 'aurora-austral' || (s.y !== null && s.y < 0)) continue;
      for (const [qx, qz] of quadrasNoRaio(s.x, s.z, 8)) {
        for (const p of pontosDaQuadra(gerarQuadra(qx, qz))) {
          expect(Math.hypot(p.x - s.x, p.z - s.z), `segredo ${s.id}`).toBeGreaterThanOrEqual(2.49);
        }
      }
    }

    // 5. Bichos pequenos (base e trajetória)
    for (const b of BICHOS_DADOS) {
      if (b.jeito !== 'andar' && b.jeito !== 'parado') continue;
      if (b.yFixo !== undefined && b.yFixo < 0) continue;
      const pontosBicho = [posicaoDoBicho(b, 0), posicaoDoBicho(b, 11), posicaoDoBicho(b, 22), posicaoDoBicho(b, 33)];
      for (const [qx, qz] of quadrasNoRaio(b.x, b.z, (b.raio || 2) + 8)) {
        for (const p of pontosDaQuadra(gerarQuadra(qx, qz))) {
          expect(Math.hypot(p.x - b.x, p.z - b.z), `bicho ${b.id}`).toBeGreaterThanOrEqual(1.49);
          for (const pb of pontosBicho) {
            expect(Math.hypot(p.x - pb.x, p.z - pb.z), `trajeto ${b.id}`).toBeGreaterThanOrEqual(1.45);
          }
        }
      }
    }

    // 6. Plantas do caderno (espalhadas e pontos fixos)
    const { porIlha } = espalharMundo();
    const tiposCaderno = new Set([
      'denteLeao', 'samambaia', 'liquen', 'musgo', 'edelvais',
      'arbusto', 'cogumelo1', 'cogumelo2', 'cogumelo3', 'araucaria', 'palmeira', 'mandacaru',
    ]);
    const plantas = [];
    for (const itens of Object.values(porIlha)) {
      for (const it of itens) {
        if (tiposCaderno.has(it.tipo)) plantas.push({ id: it.tipo, x: it.x, z: it.z, y: null });
      }
    }
    for (const e of ENTRADAS) {
      if (e.aba !== 'plantas') continue;
      if (e.onde?.tipo === 'ponto' && (e.onde.y === undefined || e.onde.y >= 0)) {
        plantas.push({ id: e.id, x: e.onde.x, z: e.onde.z, y: e.onde.y ?? null });
      } else if (e.onde?.tipo === 'pontos') {
        for (const pt of e.onde.pontos) plantas.push({ id: e.id, x: pt.x, z: pt.z, y: null });
      }
    }
    for (const pl of plantas) {
      for (const [qx, qz] of quadrasNoRaio(pl.x, pl.z, 4)) {
        for (const p of pontosDaQuadra(gerarQuadra(qx, qz))) {
          if (pl.y !== null && Math.abs(p.y - pl.y) > 5) continue;
          expect(Math.hypot(p.x - pl.x, p.z - pl.z), `planta ${pl.id}`).toBeGreaterThanOrEqual(1.49);
        }
      }
    }

    // 7. Estrelas perto do chão e nas Ilhas do Céu
    for (const est of ESTRELAS_DO_MUNDO) {
      if (est.submersa) continue;
      for (const [qx, qz] of quadrasNoRaio(est.x, est.z, 4)) {
        for (const p of pontosDaQuadra(gerarQuadra(qx, qz))) {
          if (Math.abs(p.y - est.y) > 5) continue;
          expect(Math.hypot(p.x - est.x, p.z - est.z), `estrela ${est.indice}`).toBeGreaterThanOrEqual(1.49);
        }
      }
    }
  });

  it('cobre o topo das Ilhas do Céu usando topoDaIlhaDoCeu (passo 5)', () => {
    for (const ic of [ILHAS_DO_CEU[0], ILHAS_DO_CEU[1]]) {
      let total = 0;
      for (const [qx, qz] of quadrasNoRaio(ic.x, ic.z, ic.raio)) {
        for (const p of pontosDaQuadra(gerarQuadra(qx, qz))) {
          if (p.y < ic.y - 5) continue;
          total += 1;
          expect(Math.hypot(p.x - ic.x, p.z - ic.z)).toBeLessThanOrEqual(ic.raio * 0.94 + 0.01);
          expect(p.y).toBeCloseTo(topoDaIlhaDoCeu(ic, p.x, p.z), 2);
        }
      }
      expect(total).toBeGreaterThan(0);
    }
  });

  it('some acima de 34 m, desliga no Leve, congela com movimento reduzido e só recebe sombra (passos 6 e 7)', () => {
    const relva = criarRelva(new THREE.Scene(), { qualidade: 'normal' });
    expect(relva.capim.castShadow).toBe(false);
    expect(relva.flores.castShadow).toBe(false);
    expect(relva.capim.receiveShadow).toBe(true);
    expect(relva.flores.receiveShadow).toBe(true);

    const x = 10;
    const z = 250;
    const h = alturaDoTerreno(x, z);
    relva.atualizar(1.5, new THREE.Vector3(x, h + 1, z), { imediato: true });
    expect(relva.capim.visible).toBe(true);
    expect(relva.capim.count).toBeGreaterThan(0);
    expect(relva.uTempo.value).toBe(1.5);

    relva.atualizar(3.2, new THREE.Vector3(x, h + 1, z), { congelarVento: true });
    expect(relva.uTempo.value).toBe(1.5);

    // Acima de 34 m do chão some
    relva.atualizar(4.0, new THREE.Vector3(x, h + 35, z));
    expect(relva.capim.visible).toBe(false);
    expect(relva.flores.visible).toBe(false);

    // Na Ilha do Céu aparece mesmo acima de 120 m do mar, e some acima de +34 m da própria ilha
    const ic = ILHAS_DO_CEU[0];
    relva.atualizar(5.0, new THREE.Vector3(ic.x, ic.y + 4, ic.z), { imediato: true });
    expect(relva.capim.visible).toBe(true);
    expect(relva.capim.count).toBeGreaterThan(0);
    relva.atualizar(6.0, new THREE.Vector3(ic.x, ic.y + 39, ic.z));
    expect(relva.capim.visible).toBe(false);

    // Modo Leve desliga tudo e volta ao Normal
    relva.aplicarQualidade('leve');
    expect(relva.capim.visible).toBe(false);
    expect(relva.capim.count).toBe(0);
    relva.atualizar(7.0, new THREE.Vector3(x, h + 1, z), { imediato: true });
    expect(relva.capim.visible).toBe(false);
    expect(relva.capim.count).toBe(0);

    relva.aplicarQualidade('normal');
    relva.atualizar(8.0, new THREE.Vector3(x, h + 1, z), { imediato: true });
    expect(relva.capim.visible).toBe(true);
    expect(relva.capim.count).toBeGreaterThan(0);
  });

  // Mede tempo de relógio: com a suíte inteira em paralelo (ou um Chrome sem janela aberto), um
  // quadro às vezes passa de 4 ms por causa da máquina, não do capim. Por isso pode repetir.
  it('mantém o custo por quadro abaixo de 4 ms em voo raso e Rajada, gerando aos poucos (passo 2 e aceite)', { retry: 2 }, () => {
    const relva = criarRelva(new THREE.Scene(), { qualidade: 'normal' });
    // Quadro inicial aquece a vista do Ninho
    relva.atualizar(0, new THREE.Vector3(0, alturaDoTerreno(0, 250) + 4, 250), { imediato: false });

    const tempos = [];
    const contagens = [];
    const foco = new THREE.Vector3();
    for (let i = 1; i <= 120; i += 1) {
      // Voo a 48 m/s (0,8 m/quadro a 60 fps) atravessando área nova em direção à Floresta
      const x = -i * 0.8 - 250;
      const z = 85 + Math.sin(i * 0.08) * 18;
      const y = Math.max(3, alturaDoTerreno(x, z) + 3);
      foco.set(x, y, z);
      const t0 = performance.now();
      relva.atualizar(i / 60, foco);
      tempos.push(performance.now() - t0);
      contagens.push(relva.capim.count);
    }
    const ordenados = [...tempos].sort((a, b) => a - b);
    const p95 = ordenados[Math.floor(ordenados.length * 0.95)];
    const media = tempos.reduce((s, v) => s + v, 0) / tempos.length;
    expect(media).toBeLessThan(2.5);
    expect(p95).toBeLessThan(4);
    expect(contagens[0]).toBeGreaterThan(0);
    expect(contagens[contagens.length - 1]).toBeGreaterThan(contagens[0]);
  });

  it('capim e flores compilam o mesmo shader, então nenhum depende de quem compila primeiro', () => {
    // O three escolhe o programa pelo texto do onBeforeCompile; se os dois textos dessem shaders
    // diferentes, um deles sairia com o shader do outro (era assim com o `clarear` só no capim).
    const relva = criarRelva(new THREE.Scene(), { qualidade: 'normal' });
    const compilar = (material) => {
      const shader = {
        uniforms: {},
        vertexShader: '#include <common>\n#include <begin_vertex>\n#include <defaultnormal_vertex>',
        fragmentShader: '#include <common>\n#include <normal_fragment_begin>\n#include <color_fragment>',
      };
      material.onBeforeCompile(shader, null);
      return shader;
    };
    const a = compilar(relva.capim.material);
    const b = compilar(relva.flores.material);
    expect(a.vertexShader).toBe(b.vertexShader);
    expect(a.fragmentShader).toBe(b.fragmentShader);
    expect(relva.capim.material.customProgramCacheKey()).toBe(relva.flores.material.customProgramCacheKey());
    expect(Object.keys(a.uniforms)).toEqual(expect.arrayContaining(['uTrilha', 'uComTrilha']));
  });

  it('abre caminho para as pegadas do Faro: a trilha vai dos efeitos para o shader do capim', () => {
    // Trevo-de-quatro-folhas a 23 m, no gramado aberto da Ilha do Ninho.
    const cena = new THREE.Scene();
    const efeitos = criarEfeitos(cena);
    const relva = criarRelva(cena, { qualidade: 'normal' });
    const x = -30;
    const z = 202;
    const estado = criarEstado({ etapa: 'jogando', poderes: ['faro'], x, y: alturaDoTerreno(x, z), z, modo: 'chao' });
    efeitos.atualizar(1, estado, {});
    const trilha = efeitos.trilhaDoFaro();
    expect(trilha).not.toBeNull();
    expect(cena.getObjectByName('pegadas-faro').count).toBeGreaterThan(8);
    expect(trilha.ax).toBeCloseTo(x, 5);
    expect(trilha.az).toBeCloseTo(z, 5);
    expect(Math.hypot(trilha.bx - x, trilha.bz - z)).toBeGreaterThan(16);

    relva.atualizar(1, estado.posicao, { imediato: true, trilha });
    expect(relva.uComTrilha.value).toBe(1);
    expect(relva.uTrilha.value.toArray()).toEqual([trilha.ax, trilha.az, trilha.bx, trilha.bz]);

    // Sem o Faro não há pegadas, e o capim volta inteiro.
    const semFaro = { ...estado, poderes: [] };
    efeitos.atualizar(1.1, semFaro, {});
    expect(efeitos.trilhaDoFaro()).toBeNull();
    relva.atualizar(1.1, semFaro.posicao, { trilha: efeitos.trilhaDoFaro() });
    expect(relva.uComTrilha.value).toBe(0);
  });
});
