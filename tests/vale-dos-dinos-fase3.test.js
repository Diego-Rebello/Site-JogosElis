import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { escolherAlvoAjuda } from '../rael/vale-dos-dinos/ajuda.js';
import { criarEstadoAndar, obstaculosDoVale, passoAndar } from '../rael/vale-dos-dinos/andar.js';
import { calcularCaminho, criarGradeCaminho } from '../rael/vale-dos-dinos/caminho.js';
import { resolverPosicaoCamera } from '../rael/vale-dos-dinos/cena/camera.js';
import { criarDino, descartarDino, posar } from '../rael/vale-dos-dinos/cena/dinos.js';
import { criarLago } from '../rael/vale-dos-dinos/cena/lago.js';
import { CAPITULOS_PRONTOS, estrelasDisponiveis } from '../rael/vale-dos-dinos/dados.js';
import {
  criarEstadoEstrelas,
  passoEstrelas,
  pegarEstrelasComPescoco,
  podePegarEstrela,
} from '../rael/vale-dos-dinos/estrelas.js';
import { criarSalvoPadrao } from '../rael/vale-dos-dinos/salvar.js';
import * as V from '../rael/vale-dos-dinos/vale.js';

function pontoMaisFundoDoLago() {
  let melhor = { x: 70, z: -2, y: V.alturaDoChao(70, -2) };
  for (let x = 50; x <= 90; x += 1) {
    for (let z = -22; z <= 18; z += 1) {
      const y = V.alturaDoChao(x, z);
      if (y < melhor.y) melhor = { x, z, y };
    }
  }
  return melhor;
}

describe('Vale dos Dinos — Etapa 3A: Braquiossauro, lago e pescoço', () => {
  it('CAPITULOS_PRONTOS >= 3 inclui as 3 estrelas agua e 4 pescoco (55 no total)', () => {
    expect(CAPITULOS_PRONTOS).toBeGreaterThanOrEqual(3);
    const disp = estrelasDisponiveis(3);
    expect(disp).toHaveLength(55);
    expect(disp.filter(e => e.como === 'agua')).toHaveLength(3);
    expect(disp.filter(e => e.como === 'pescoco')).toHaveLength(4);
    expect(disp.filter(e => e.regiao === 'lago')).toHaveLength(10);
    expect(disp.filter(e => e.regiao === 'vulcao')).toHaveLength(5);
    expect(disp.filter(e => e.como === 'voo')).toHaveLength(0);
  });

  it('estrelas agua só são coletadas pelo Braquiossauro', () => {
    const eAgua = V.ESTRELAS.find(e => e.como === 'agua');
    expect(podePegarEstrela(eAgua, { especie: 'braq' })).toBe(true);
    expect(podePegarEstrela(eAgua, { especie: 'rex' })).toBe(false);
    expect(podePegarEstrela(eAgua, { especie: 'tri' })).toBe(false);
    expect(podePegarEstrela(eAgua, { especie: 'ptero' })).toBe(false);

    const est = criarEstadoEstrelas(criarSalvoPadrao(), { capitulos: 3 });
    const rRex = passoEstrelas(est, { x: eAgua.x, z: eAgua.z, especie: 'rex', nascidos: ['rex', 'tri', 'braq'], capitulos: 3 }, 0.05);
    expect(rRex.coletadas).toHaveLength(0);
    expect(rRex.avisoDino).toEqual({ estrelaId: eAgua.id, especieNecessaria: 'braq', nascido: true });

    const rBraq = passoEstrelas(est, { x: eAgua.x, z: eAgua.z, especie: 'braq', nascidos: ['rex', 'tri', 'braq'], capitulos: 3 }, 0.05);
    expect(rBraq.coletadas.map(e => e.id)).toEqual([eAgua.id]);
    expect(est.pegas.has(eAgua.id)).toBe(true);
  });

  it('estrelas pescoco exigem Espaço com o Braquiossauro (encostar não coleta)', () => {
    const ePesc = V.ESTRELAS.find(e => e.como === 'pescoco');
    expect(podePegarEstrela(ePesc, { especie: 'braq' })).toBe(false);

    const est = criarEstadoEstrelas(criarSalvoPadrao(), { capitulos: 3 });
    // Encostar sem Espaço não pega e outro dino recebe aviso
    expect(passoEstrelas(est, { x: ePesc.x, z: ePesc.z, especie: 'braq', capitulos: 3 }, 0.05).coletadas).toHaveLength(0);
    const aviso = passoEstrelas(est, { x: ePesc.x, z: ePesc.z, especie: 'rex', nascidos: ['rex', 'tri', 'braq'], capitulos: 3 }, 0.05).avisoDino;
    expect(aviso).toEqual({ estrelaId: ePesc.id, especieNecessaria: 'braq', nascido: true });

    // Outro dino tentando esticar não coleta
    expect(pegarEstrelasComPescoco(est, { x: ePesc.x, z: ePesc.z, especie: 'rex', capitulos: 3 }).coletadas).toHaveLength(0);

    // Braquiossauro esticando o pescoço coleta uma única vez (inclusive com a cabeça à frente)
    const r1 = pegarEstrelasComPescoco(est, { x: ePesc.x, z: ePesc.z + 4.2, rumo: 0, especie: 'braq', capitulos: 3 });
    expect(r1.coletadas.map(e => e.id)).toEqual([ePesc.id]);
    const r2 = pegarEstrelasComPescoco(est, { x: ePesc.x, z: ePesc.z, especie: 'braq', capitulos: 3 });
    expect(r2.coletadas).toHaveLength(0);
  });

  it('ajuda escolhe agua/pescoco conforme o dino atual e se o Braquiossauro já nasceu', () => {
    const eAgua = V.ESTRELAS.find(e => e.como === 'agua');
    const todasMissoes = {
      m1: { feita: true, vezes: 1 },
      m2: { feita: true, vezes: 1 },
      m3: { feita: true, vezes: 1 },
      m4: { feita: true, vezes: 1 },
      m5: { feita: true, vezes: 1 },
      m6: { feita: true, vezes: 1 },
    };
    const semChao = V.ESTRELAS.filter(e => e.como !== 'agua' && e.como !== 'pescoco' && e.como !== 'voo').map(e => e.id);

    const alvoBraq = escolherAlvoAjuda({
      salvo: { nascidos: ['rex', 'tri', 'braq'], estrelas: semChao, missoes: todasMissoes },
      dino: 'braq',
      x: eAgua.x,
      z: eAgua.z + 2,
      capitulos: 3,
    });
    expect(alvoBraq).toMatchObject({ tipo: 'estrela', estrelaId: eAgua.id });

    const alvoRexComBraq = escolherAlvoAjuda({
      salvo: { nascidos: ['rex', 'tri', 'braq'], estrelas: semChao, missoes: todasMissoes },
      dino: 'rex',
      x: eAgua.x,
      z: eAgua.z + 2,
      capitulos: 3,
    });
    expect(alvoRexComBraq).toMatchObject({ tipo: 'estrelaOutroDino', especieNecessaria: 'braq' });

    const alvoRexSemBraq = escolherAlvoAjuda({
      salvo: { nascidos: ['rex', 'tri'], estrelas: semChao, missoes: todasMissoes },
      dino: 'rex',
      x: eAgua.x,
      z: eAgua.z + 2,
      capitulos: 3,
    });
    expect(alvoRexSemBraq.tipo).toBe('tudo');
  });

  it('Braquiossauro entra no lago com evento entrouNaAgua e alcança o ponto mais fundo sem respingo de barreira', () => {
    const obstaculos = obstaculosDoVale();
    const e = criarEstadoAndar({ especie: 'braq', x: 46, z: -2, rumo: 90 });
    let entrou = false;
    let respingoBarreira = false;
    let esteveNaAgua = false;
    let minY = e.y;
    for (let i = 0; i < 140; i += 1) {
      const ev = passoAndar(e, { frente: true }, 0.05, { obstaculos });
      if (ev.entrouNaAgua) entrou = true;
      if (ev.respingo) respingoBarreira = true;
      if (e.y < -2.0 && e.naAgua) esteveNaAgua = true;
      if (e.y < minY) minY = e.y;
    }
    expect(entrou).toBe(true);
    expect(respingoBarreira).toBe(false);
    expect(esteveNaAgua).toBe(true);
    expect(minY).toBeLessThan(-3.2);
  });

  it('no ponto mais fundo do lago, a cabeça do Braquiossauro e a câmera ficam bem acima da água', () => {
    const fundo = pontoMaisFundoDoLago();
    expect(fundo.y).toBeLessThan(-3.0);

    const braq = criarDino('braq');
    try {
      const cabecaY = (modo, forca = 1) => {
        posar(braq, { modo, t: 0.4, passo: 0.8, forca });
        braq.raiz.position.set(fundo.x, fundo.y, fundo.z);
        braq.raiz.updateMatrixWorld(true);
        const v = new THREE.Vector3();
        braq.ossos.cabeca.getWorldPosition(v);
        return v.y;
      };

      const yParado = cabecaY('parado');
      const yAndar = cabecaY('andar');
      const yEsticar = cabecaY('esticar', 1);
      expect(yParado).toBeGreaterThan(V.NIVEL_DA_AGUA + 1.0);
      expect(yAndar).toBeGreaterThan(V.NIVEL_DA_AGUA + 1.0);
      expect(yEsticar).toBeGreaterThan(yParado + 0.5);

      // No chão seco, esticar o pescoço alcança acima das estrelas `pescoco` (5,4 m).
      posar(braq, { modo: 'esticar', t: 0.4, forca: 1 });
      braq.raiz.position.set(0, 0, 0);
      braq.raiz.updateMatrixWorld(true);
      const topo = new THREE.Vector3();
      braq.ossos.cabeca.getWorldPosition(topo);
      expect(topo.y).toBeGreaterThanOrEqual(5.4);
    } finally {
      descartarDino(braq);
    }

    // Câmera acima da superfície da água em todo o lago e em todas as direções.
    const obs = obstaculosDoVale();
    for (let x = 56; x <= 84; x += 7) {
      for (let z = -16; z <= 12; z += 7) {
        const y = V.alturaDoChao(x, z);
        for (const rumo of [0, 90, 180, 270]) {
          const cam = resolverPosicaoCamera({ x, y, z, rumo, especie: 'braq', alturaDoChao: V.alturaDoChao, obstaculos: obs });
          expect(cam.pos[1]).toBeGreaterThanOrEqual(V.NIVEL_DA_AGUA + 1.4 - 1e-4);
        }
      }
    }
  });

  it('caminho A* com podeAgua: true alcança todas as estrelas agua em < 8 ms', () => {
    const grade = criarGradeCaminho(obstaculosDoVale(), { podeAgua: true });
    for (const e of V.ESTRELAS.filter(item => item.como === 'agua')) {
      const t0 = performance.now();
      const rota = calcularCaminho(grade, { x: 44, z: -2 }, { x: e.x, z: e.z });
      expect(performance.now() - t0).toBeLessThan(8);
      expect(rota.length).toBeGreaterThanOrEqual(2);
      expect(rota.at(-1)).toMatchObject({ x: e.x, z: e.z });
    }
  });

  it('lago.js anima o peixinho: visível no salto, invisível submerso e emite respingo', () => {
    const lago = criarLago({ qualidade: 'normal' });
    expect(lago.agua.isMesh).toBe(true);
    expect(lago.peixe).toBeTruthy();

    lago.atualizar(0, { parado: true });
    expect(lago.peixe.visible).toBe(true);
    expect(lago.peixe.position.y).toBeGreaterThan(V.NIVEL_DA_AGUA);

    // Durante o tempo submerso (entre 1,5 s e 5,0 s), fica invisível.
    lago.atualizar(3.0, { parado: false });
    expect(lago.peixe.visible).toBe(false);

    // No próximo salto (~5,6–6,6 s), aparece e emite respingo.
    let respingos = 0;
    for (let t = 5.4; t <= 7.0; t += 0.08) {
      if (lago.atualizar(t, { parado: false }).respingoPeixe) respingos += 1;
    }
    expect(respingos).toBeGreaterThanOrEqual(1);
  });
});
