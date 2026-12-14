import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  ESPECIES, aplicarEnfeiteDragao, aplicarPose, atualizarCoresDragao, criarDragao,
  definirBrilhoLua, juntarDragao,
} from '../Games/ilhas-dos-dragoes/cena/dragao.js';
import {
  descartarDragao, estatuaDoDragao, montarDragao,
} from '../Games/ilhas-dos-dragoes/cena/dragao-pele.js';
import { LISTA_ENFEITES } from '../Games/ilhas-dos-dragoes/cena/enfeites.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function contarMalhasETriangulos(raiz) {
  let malhas = 0;
  let triangulos = 0;
  raiz.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    malhas += 1;
    const g = o.geometry;
    triangulos += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
  });
  return { malhas, triangulos };
}

function estaLigadoARaiz(no, raiz) {
  let atual = no;
  while (atual) {
    if (atual === raiz) return true;
    atual = atual.parent;
  }
  return false;
}

describe('Ilhas dos Dragões — dragao.js (Etapa A3, seção 2.4 item 1)', () => {
  it('juntarDragao mantém <= 30 malhas e <= 20 mil triângulos nas 8 espécies e 3 idades', () => {
    const especies = Object.keys(ESPECIES);
    expect(especies).toHaveLength(8);
    const idades = [0, 0.5, 1];

    for (const especie of especies) {
      for (const idade of idades) {
        const d = juntarDragao(criarDragao({ especie, idade }));
        const { malhas, triangulos } = contarMalhasETriangulos(d.raiz);
        expect(malhas, `${especie} idade=${idade}`).toBeLessThanOrEqual(30);
        expect(triangulos, `${especie} idade=${idade}`).toBeLessThanOrEqual(20000);
        expect(estaLigadoARaiz(d.partes.cabeca, d.raiz), `${especie} cabeca`).toBe(true);
        expect(estaLigadoARaiz(d.partes.boca, d.raiz), `${especie} boca`).toBe(true);
        for (const o of d.partes.olhos) expect(estaLigadoARaiz(o, d.raiz)).toBe(true);
        for (const c of d.partes.elosDaCauda) expect(estaLigadoARaiz(c, d.raiz)).toBe(true);
        for (const a of d.partes.asas) {
          expect(estaLigadoARaiz(a.ombro, d.raiz)).toBe(true);
          expect(estaLigadoARaiz(a.antebraco, d.raiz)).toBe(true);
        }
      }
    }
  });

  it('juntarDragao preserva o tamanho da caixa envolvente na pose voando (t = 0,97)', () => {
    const bruto = criarDragao({ especie: 'elis', idade: 0.5 });
    const juntado = juntarDragao(criarDragao({ especie: 'elis', idade: 0.5 }));
    aplicarPose(bruto, 'voando', 0.97, { inclinacao: -0.12 });
    aplicarPose(juntado, 'voando', 0.97, { inclinacao: -0.12 });
    bruto.raiz.updateMatrixWorld(true);
    juntado.raiz.updateMatrixWorld(true);

    const caixaDosVertices = (raiz) => {
      const box = new THREE.Box3();
      const v = new THREE.Vector3();
      raiz.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i += 1) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
          box.expandByPoint(v);
        }
      });
      return box;
    };

    const tamB = caixaDosVertices(bruto.raiz).getSize(new THREE.Vector3());
    const tamJ = caixaDosVertices(juntado.raiz).getSize(new THREE.Vector3());
    expect(Math.abs(tamB.x - tamJ.x)).toBeLessThan(0.05);
    expect(Math.abs(tamB.y - tamJ.y)).toBeLessThan(0.05);
    expect(Math.abs(tamB.z - tamJ.z)).toBeLessThan(0.05);
  });

  it('aplicarPose roda nas 8 poses sem erro após juntarDragao', () => {
    const d = juntarDragao(criarDragao({ especie: 'elis', idade: 0.5 }));
    const poses = ['parado', 'voando', 'planando', 'andando', 'sentado', 'soprando', 'carregando', 'feliz'];
    for (const pose of poses) {
      expect(() => aplicarPose(d, pose, 0.97, { inclinacao: -0.12, subida: 0.1 })).not.toThrow();
    }
  });
});

describe('Ilhas dos Dragões — dragao-pele.js (Etapa B1)', () => {
  it('montarDragao mantém <= 30 malhas e <= 20 mil triângulos nas 8 espécies e 3 idades', () => {
    for (const especie of Object.keys(ESPECIES)) {
      for (const idade of [0, 0.5, 1]) {
        const d = montarDragao({ especie, idade });
        const { malhas, triangulos } = contarMalhasETriangulos(d.raiz);
        expect(malhas, `${especie} idade=${idade}`).toBeLessThanOrEqual(30);
        expect(triangulos, `${especie} idade=${idade}`).toBeLessThanOrEqual(20000);
        expect(d.partes.pele).toBeInstanceOf(THREE.SkinnedMesh);
        expect(d.partes.pele.parent).toBe(d.partes.escala);
        expect(d.partes.pele.skeleton.bones.length).toBeGreaterThan(0);
        expect(estaLigadoARaiz(d.partes.boca, d.raiz)).toBe(true);
        descartarDragao(d);
      }
    }
  });

  it('atualizarCoresDragao e definirBrilhoLua atualizam a pele e o brilho da asa', () => {
    const d = montarDragao({ especie: 'elis', idade: 0.5 });
    atualizarCoresDragao(d, { corpo: 0xe5553a, barriga: 0xffe6b0, asa: 0x4fb4f5 });
    const coresPele = d.partes.pele.material.userData.cores;
    expect(coresPele.uCorpo.value.getHex()).toBe(0xe5553a);
    expect(coresPele.uBarriga.value.getHex()).toBe(0xffe6b0);
    expect(d.partes.materiais.asa.emissive.getHex()).toBe(0x4fb4f5);

    const malhaAsa = d.partes.meshesJuntadas.find(m => m.userData.papeis?.some(p => p.papel === 'asa'));
    expect(malhaAsa).toBeTruthy();
    const segAsa = malhaAsa.userData.papeis.find(p => p.papel === 'asa');
    const cAsa = new THREE.Color(0x4fb4f5);
    expect(malhaAsa.geometry.attributes.color.getX(segAsa.inicio)).toBeCloseTo(cAsa.r, 3);
    expect(malhaAsa.geometry.attributes.aEmissive.getX(segAsa.inicio)).toBeCloseTo(cAsa.r * 0.16, 3);

    definirBrilhoLua(d, 0.35);
    expect(d.partes.pele.material.userData.uBrilhoLua.value).toBe(0.35);
    expect(d.partes.meshesJuntadas[0].material.userData.uBrilhoLua.value).toBe(0.35);
    descartarDragao(d);
  });

  it('boca mantém a mesma posição mundial que criarDragao e todas as 8 poses funcionam', () => {
    const poses = ['parado', 'voando', 'planando', 'andando', 'sentado', 'soprando', 'carregando', 'feliz'];
    for (const idade of [0, 0.5, 1]) {
      const antigo = criarDragao({ especie: 'elis', idade });
      const novo = montarDragao({ especie: 'elis', idade });
      for (const pose of poses) {
        aplicarPose(antigo, pose, 0.97, { inclinacao: -0.1, subida: 0.05 });
        aplicarPose(novo, pose, 0.97, { inclinacao: -0.1, subida: 0.05 });
        antigo.raiz.updateMatrixWorld(true);
        novo.raiz.updateMatrixWorld(true);
        const pAntigo = antigo.partes.boca.getWorldPosition(new THREE.Vector3());
        const pNovo = novo.partes.boca.getWorldPosition(new THREE.Vector3());
        expect(pAntigo.distanceTo(pNovo), `idade=${idade} pose=${pose}`).toBeLessThan(1e-4);
      }
      descartarDragao(novo);
    }
  });

  it('os 10 enfeites aplicam nas 3 idades e asas-arco-iris acompanha a vela curva', () => {
    expect(LISTA_ENFEITES).toHaveLength(10);
    for (const idade of [0, 0.5, 1]) {
      const d = montarDragao({ especie: 'elis', idade });
      for (const enf of LISTA_ENFEITES) {
        expect(() => aplicarEnfeiteDragao(d, enf.id)).not.toThrow();
        if (enf.id === 'asas-arco-iris') {
          const ys = [];
          d.raiz.traverse((o) => {
            if (o.name === 'enfeite-dragao') {
              o.traverse((m) => {
                if (!m.isMesh) return;
                const pos = m.geometry.attributes.position;
                for (let i = 0; i < pos.count; i += 1) ys.push(pos.getY(i));
              });
            }
          });
          const variacaoY = Math.max(...ys) - Math.min(...ys);
          expect(variacaoY, `curva arco-iris idade=${idade}`).toBeGreaterThan(0.055);
        }
      }
      aplicarEnfeiteDragao(d, null);
      descartarDragao(d);
    }
  });

  it('nenhum módulo fora de dragao.js e dragao-pele.js chama criarDragao diretamente (B1 passo 1)', () => {
    const pasta = resolve(RAIZ, 'Games/ilhas-dos-dragoes');
    const arquivos = [];
    const andar = (dir) => {
      for (const ent of readdirSync(dir, { withFileTypes: true })) {
        const full = resolve(dir, ent.name);
        if (ent.isDirectory()) andar(full);
        else if (ent.name.endsWith('.js')) arquivos.push(full);
      }
    };
    andar(pasta);
    for (const arq of arquivos) {
      const rel = arq.slice(pasta.length + 1);
      if (rel === 'cena/dragao.js' || rel === 'cena/dragao-pele.js') continue;
      expect(readFileSync(arq, 'utf8'), `${rel} não deve chamar criarDragao`).not.toMatch(/\bcriarDragao\s*\(/);
    }
  });
});

describe('Ilhas dos Dragões — os 7 amigos (Etapa B2)', () => {
  it('dragão-brasa mantém brilhoBarriga e dragão-lua mantém brilho azul e pintas luminosas fora da pele', () => {
    const brasa = montarDragao({ especie: 'brasa', idade: 0.75 });
    expect(brasa.partes.pele.material.userData.uBrilhoBarriga.value).toBe(0.55);
    expect(brasa.partes.pele.material.userData.uBrilhoCorpo.value.getHex()).toBe(0);
    descartarDragao(brasa);

    const lua = montarDragao({ especie: 'lua', idade: 0.75 });
    const brilhoCorpo = lua.partes.pele.material.userData.uBrilhoCorpo.value;
    expect(brilhoCorpo.r + brilhoCorpo.g + brilhoCorpo.b).toBeGreaterThan(0.1);

    // Verifica na malha juntada do corpoG que os vértices das 7 pintas brilhantes (aEmissive > 0.9) existem
    const malhaCorpo = lua.partes.meshesJuntadas.find(m => m.parent === lua.partes.corpoG);
    const em = malhaCorpo.geometry.attributes.aEmissive;
    let verticesPinta = 0;
    for (let i = 0; i < em.count; i += 1) {
      if (em.getX(i) > 0.9 && em.getY(i) > 0.9) verticesPinta += 1;
    }
    // 7 esferas baixa (12x8) têm milhares de vértices juntas
    expect(verticesPinta).toBeGreaterThan(200);
    descartarDragao(lua);
  });

  it('estatuaDoDragao congela a pose sentada com cores e brilhos e preserva a pele', () => {
    for (const especie of ['brasa', 'lua', 'folha']) {
      const d = montarDragao({ especie, idade: 0.75 });
      aplicarPose(d, 'sentado', 2);
      const estatua = estatuaDoDragao(d);

      expect(d.partes.pele.parent).toBe(d.partes.escala);
      expect(estatua.children.length).toBeLessThanOrEqual(2);
      const malha = estatua.children[0];
      const cores = malha.geometry.attributes.color;
      const brilho = malha.geometry.attributes.aBrilho;
      let temCorNaoBranca = false;
      let maxBrilho = 0;
      for (let i = 0; i < cores.count; i += 1) {
        if (cores.getX(i) < 0.95 || cores.getY(i) < 0.95 || cores.getZ(i) < 0.95) temCorNaoBranca = true;
        maxBrilho = Math.max(maxBrilho, brilho.getX(i), brilho.getY(i), brilho.getZ(i));
      }
      expect(temCorNaoBranca, `${especie} não pode ficar branco`).toBe(true);
      expect(maxBrilho, `${especie} deve manter emissivo`).toBeGreaterThan(especie === 'folha' ? 0.01 : 0.25);

      estatua.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
      descartarDragao(d);
    }
  });

  it('as 7 espécies mantêm triângulos de suas formas próprias após montarDragao', () => {
    const semPele = {};
    for (const esp of Object.keys(ESPECIES)) {
      if (esp === 'elis') continue;
      const d = montarDragao({ especie: esp, idade: 0.75 });
      const { triangulos } = contarMalhasETriangulos(d.raiz);
      semPele[esp] = triangulos;
      expect(triangulos, esp).toBeGreaterThan(5000);
      expect(triangulos, esp).toBeLessThanOrEqual(20000);
      descartarDragao(d);
    }
    // cristal e nuvem têm peças extras próprias em comparação a dragões lisos
    expect(semPele.cristal).toBeGreaterThan(semPele.gelo);
    expect(semPele.nuvem).toBeGreaterThan(semPele.gelo);
  });
});
