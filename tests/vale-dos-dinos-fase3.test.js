import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { escolherAlvoAjuda } from '../rael/vale-dos-dinos/ajuda.js';
import { criarEstadoAndar, obstaculosDoVale, passoAndar } from '../rael/vale-dos-dinos/andar.js';
import { calcularCaminho, criarGradeCaminho } from '../rael/vale-dos-dinos/caminho.js';
import { escolherLadoDaViagem, resolverPosicaoCamera } from '../rael/vale-dos-dinos/cena/camera.js';
import { LONGE_DA_PEDRA, criarAcoesBraq, virarPara } from '../rael/vale-dos-dinos/cena/acoes-braq.js';
import { DISTANCIA_LONGE, criarAoLonge, geometriaDeLonge } from '../rael/vale-dos-dinos/cena/ao-longe.js';
import { criarDino, descartarDino, posar } from '../rael/vale-dos-dinos/cena/dinos.js';
import { OBSTACULOS_FASE3, criarFase3_3d, pontosCurvaEscorregador } from '../rael/vale-dos-dinos/cena/fase3-3d.js';
import { OBSTACULOS_MISSOES } from '../rael/vale-dos-dinos/cena/missoes-3d.js';
import { criarLago } from '../rael/vale-dos-dinos/cena/lago.js';
import { CAPITULOS_PRONTOS, estrelasDisponiveis } from '../rael/vale-dos-dinos/dados.js';
import {
  criarEstadoEstrelas,
  passoEstrelas,
  pegarEstrelasComPescoco,
  podePegarEstrela,
} from '../rael/vale-dos-dinos/estrelas.js';
import {
  CARGAS_AGUA_BOCA,
  PONTO_ENCHER_BOCA,
  acionarEscorregador,
  criarEstadoMissoes,
  esguicharBanho,
  passoMissoes,
  sincronizarSalvoMissoes,
} from '../rael/vale-dos-dinos/missoes.js';
import { criarSalvoPadrao, normalizar } from '../rael/vale-dos-dinos/salvar.js';
import { criarAmigoSusto, dispararSusto } from '../rael/vale-dos-dinos/susto.js';
import * as V from '../rael/vale-dos-dinos/vale.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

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
      m7: { feita: true, vezes: 1 },
      m8: { feita: true, vezes: 1 },
      m9: { feita: true, vezes: 1 },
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

describe('Vale dos Dinos — Etapa 3B: Missão 7 (Banho dos filhotes)', () => {
  it('entrar no lago enche a boca com 3 cargas; sem filhote por perto não gasta água; limpar os 3 conclui M7', () => {
    const salvo = { ...criarSalvoPadrao(), nascidos: ['rex', 'tri', 'braq'] };
    const est = criarEstadoMissoes(salvo);

    // Sem Braquiossauro não enche boca e M7 espera
    expect(passoMissoes(est, { x: PONTO_ENCHER_BOCA.x, z: PONTO_ENCHER_BOCA.z, especie: 'rex', nascidos: ['rex'] }).encheuBoca).toBe(false);
    const av = passoMissoes(est, { ...V.PONTO_POR_ID['m7-praia'], especie: 'rex', nascidos: ['rex'] });
    expect(av.iniciou).toBeNull();
    expect(av.avisoDino).toEqual({ especieNecessaria: 'braq', nascido: false });

    // Braquiossauro entrando no lago enche a boca (3 cargas)
    const rEnche = passoMissoes(est, { x: PONTO_ENCHER_BOCA.x, z: PONTO_ENCHER_BOCA.z, especie: 'braq', nascidos: ['rex', 'tri', 'braq'] });
    expect(rEnche.encheuBoca).toBe(true);
    expect(est.aguaNaBoca).toBe(CARGAS_AGUA_BOCA);

    // Esguichar longe de filhote faz graça e NÃO gasta água
    const rLonge = esguicharBanho(est, { x: 0, z: 34, especie: 'braq', nascidos: ['rex', 'tri', 'braq'] });
    expect(rLonge.esguichou).toBe(true);
    expect(rLonge.gastou).toBe(false);
    expect(est.aguaNaBoca).toBe(CARGAS_AGUA_BOCA);

    // Outro dino não esguicha
    expect(esguicharBanho(est, { ...V.PONTO_POR_ID['m7-filhote-1'], especie: 'rex', nascidos: ['rex', 'tri', 'braq'] }).esguichou).toBe(false);

    // Limpar os 3 filhotes conclui M7 e gasta 1 carga por filhote
    for (const [i, id] of ['m7-filhote-1', 'm7-filhote-2', 'm7-filhote-3'].entries()) {
      const p = V.PONTO_POR_ID[id];
      const r = esguicharBanho(est, { x: p.x + 5, z: p.z, especie: 'braq', nascidos: ['rex', 'tri', 'braq'] });
      expect(r.gastou).toBe(true);
      expect(r.alvo?.indice).toBe(i);
      expect(est.aguaNaBoca).toBe(CARGAS_AGUA_BOCA - i - 1);
      if (i === 2) expect(r.concluiu?.id).toBe('m7');
    }
    expect(est.concluidas.m7?.feita).toBe(true);
  });

  it('ajuda da M7 aponta para o lago sem água e para o filhote sujo com água na boca', () => {
    const salvo = {
      ...criarSalvoPadrao(),
      nascidos: ['rex', 'tri', 'braq'],
      missoes: {
        m1: { feita: true, vezes: 1 },
        m2: { feita: true, vezes: 1 },
        m3: { feita: true, vezes: 1 },
        m4: { feita: true, vezes: 1 },
        m5: { feita: true, vezes: 1 },
        m6: { feita: true, vezes: 1 },
      },
      atual: { id: 'm7', itens: [false, false, false] },
    };
    const est = criarEstadoMissoes(salvo);
    const semAgua = escolherAlvoAjuda({ salvo, dino: 'braq', x: 44, z: 7, estadoMissoes: est, capitulos: 3 });
    expect(semAgua.chave).toBe('m:m7:lago');

    est.aguaNaBoca = 2;
    const comAgua = escolherAlvoAjuda({ salvo, dino: 'braq', x: 44, z: 7, estadoMissoes: est, capitulos: 3 });
    expect(comAgua.chave).toMatch(/^m:m7:item:/);
  });
});

describe('Vale dos Dinos — Etapa 3C: Missão 8 (Escorregador)', () => {
  it('funciona dos 4 lados de cada pedra alta, exige Braquiossauro e conclui M8 na 3ª', () => {
    const nascidos = ['rex', 'tri', 'braq'];
    const lados = [[0, -3.5], [0, 3.5], [-3.5, 0], [3.5, 0]];
    for (const [dx, dz] of lados) {
      const est = criarEstadoMissoes({ ...criarSalvoPadrao(), nascidos });
      for (const [i, p] of V.PEDRAS_ESCORREGADOR.entries()) {
        expect(acionarEscorregador(est, { x: p.x + dx, z: p.z + dz, especie: 'rex', nascidos }).ativou).toBe(false);
        const r = acionarEscorregador(est, { x: p.x + dx, z: p.z + dz, especie: 'braq', nascidos });
        expect(r.ativou, `${p.id} lado ${dx},${dz}`).toBe(true);
        expect(r.indice).toBe(i);
        if (i === 2) expect(r.concluiu?.id).toBe('m8');
      }
      expect(est.concluidas.m8?.feita).toBe(true);
    }
  });

  it('virado para a pedra, de 4 lados e 2 distâncias, o filhote desce por cima do corpo e nunca por dentro', () => {
    const nomes = ['cabeca', 'pescoco3', 'pescoco2', 'pescoco', 'peito', 'quadril', 'cauda1', 'cauda2', 'cauda3'];
    const braq = criarDino('braq');
    const v = new THREE.Vector3();
    const pos = braq.malha.geometry.attributes.position;
    let menorFolga = Infinity;
    try {
      for (const pedra of V.PEDRAS_ESCORREGADOR) {
        const topoY = V.alturaDoChao(pedra.x, pedra.z) + pedra.altura - 0.1;
        for (const dist of [LONGE_DA_PEDRA, 6]) {
          for (const [ux, uz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
            const e = { x: pedra.x + ux * dist, z: pedra.z + uz * dist, rumo: 77 };
            for (let i = 0; i < 200; i += 1) virarPara(e, pedra, 1 / 60);
            braq.raiz.position.set(e.x, V.alturaDoChao(e.x, e.z), e.z);
            braq.raiz.rotation.y = Math.PI - (e.rumo * Math.PI) / 180;
            posar(braq, { modo: 'escorregador', forca: 1 });
            braq.raiz.updateMatrixWorld(true);
            const ossosMundo = {};
            for (const nome of nomes) ossosMundo[nome] = braq.ossos[nome].getWorldPosition(v).toArray();
            const pele = [];
            for (let i = 0; i < pos.count; i += 1) {
              pele.push(braq.malha.applyBoneTransform(i, v.fromBufferAttribute(pos, i)).applyMatrix4(braq.malha.matrixWorld).toArray());
            }
            const pts = pontosCurvaEscorregador([pedra.x, topoY, pedra.z], ossosMundo, V.alturaDoChao);
            const curva = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
            for (let s = 0; s <= 40; s += 1) {
              const p = curva.getPointAt(s / 40);
              expect(p.y).toBeGreaterThanOrEqual(V.alturaDoChao(p.x, p.z) - 0.05);
              let topo = -Infinity;
              for (const q of pele) {
                const [dx, dz] = [q[0] - p.x, q[2] - p.z];
                if (dx * dx + dz * dz < 0.0144 && q[1] > topo) topo = q[1];
              }
              if (Number.isFinite(topo)) menorFolga = Math.min(menorFolga, p.y - topo);
            }
          }
        }
      }
    } finally {
      descartarDino(braq);
    }
    expect(menorFolga).toBeGreaterThan(-0.1); // os pés encostam na pele; o corpo do filhote tem mais de 1 m
  });

  it('filhote no alto da pedra (noAlto: true) não corre no sustinho', () => {
    const p = V.PEDRAS_ESCORREGADOR[0];
    const filhote = criarAmigoSusto({ id: p.id, x: p.x, z: p.z, noAlto: true });
    const res = dispararSusto([filhote], { x: p.x + 4, z: p.z });
    expect(res.afetados).toEqual([]);
    expect(filhote.fase).toBe('normal');
  });
});

describe('Vale dos Dinos — Etapa 3D: Missão 9 (Esqueleto gigante) e nascimento do Pteranodonte', () => {
  it('osso.svg existe em public/figuras/dinos/', () => {
    expect(existsSync(resolve(RAIZ, 'public/figuras/dinos/osso.svg'))).toBe(true);
  });

  it('salvo com 3 ossos volta com 3 no lugar (e osso na mão volta ao chão); 5 ossos concluem M9 e chocam o Pteranodonte', () => {
    const salvo = {
      ...criarSalvoPadrao(),
      nascidos: ['rex', 'tri', 'braq'],
      missoes: {
        m1: { feita: true, vezes: 1 },
        m2: { feita: true, vezes: 1 },
        m3: { feita: true, vezes: 1 },
        m4: { feita: true, vezes: 1 },
        m5: { feita: true, vezes: 1 },
        m6: { feita: true, vezes: 1 },
        m7: { feita: true, vezes: 1 },
        m8: { feita: true, vezes: 1 },
      },
    };
    const est = criarEstadoMissoes(salvo);
    const dest = V.PONTO_POR_ID['m9-esqueleto'];
    const ossos = ['m9-osso-1', 'm9-osso-2', 'm9-osso-3', 'm9-osso-4', 'm9-osso-5'];

    // Chegar perto do esqueleto inicia M9
    expect(passoMissoes(est, { x: dest.x, z: dest.z + 6, nascidos: salvo.nascidos }).iniciou).toBe('m9');

    // Entrega 3 ossos
    for (let i = 0; i < 3; i += 1) {
      expect(passoMissoes(est, { ...V.PONTO_POR_ID[ossos[i]], nascidos: salvo.nascidos }).pegou?.indice).toBe(i);
      expect(passoMissoes(est, { ...dest, nascidos: salvo.nascidos }).entregou).toHaveLength(1);
    }

    // Pega o 4º osso e recarrega sem entregar: 3 permanecem montados, 4º volta para o chão
    passoMissoes(est, { ...V.PONTO_POR_ID[ossos[3]], nascidos: salvo.nascidos });
    expect(est.carregando).toEqual({ missaoId: 'm9', indice: 3 });
    sincronizarSalvoMissoes(est, salvo);
    const est2 = criarEstadoMissoes(normalizar(JSON.stringify(salvo)));
    expect(est2.atual).toEqual({ id: 'm9', itens: [true, true, true, false, false] });
    expect(est2.carregando).toBeNull();

    // Ajuda aponta para o osso faltante mais perto (m9-osso-5 está a 20,4 m; m9-osso-4 a 24 m) e, com um na mão, para o esqueleto
    const alvoOsso = escolherAlvoAjuda({ salvo, dino: 'braq', x: dest.x, z: dest.z, estadoMissoes: est2, capitulos: 3 });
    expect(alvoOsso.chave).toBe('m:m9:item:4');

    passoMissoes(est2, { ...V.PONTO_POR_ID[ossos[3]], nascidos: salvo.nascidos });
    const alvoDest = escolherAlvoAjuda({ salvo, dino: 'braq', x: dest.x, z: dest.z, estadoMissoes: est2, capitulos: 3 });
    expect(alvoDest.chave).toBe('m:m9:entrega');

    passoMissoes(est2, { ...dest, nascidos: salvo.nascidos });
    passoMissoes(est2, { ...V.PONTO_POR_ID[ossos[4]], nascidos: salvo.nascidos });
    const fim = passoMissoes(est2, { ...dest, nascidos: salvo.nascidos });
    expect(fim.concluiu).toEqual({ id: 'm9', totalFeitas: 9, chocar: 'ptero' });
  });

  it('câmera do “Olha ali!” acha lado livre para todos os pontos da Fase 3', () => {
    const obs = [...obstaculosDoVale(), ...OBSTACULOS_MISSOES, ...OBSTACULOS_FASE3];
    const pontos = [
      'm7-praia', 'm7-filhote-1', 'm7-filhote-2', 'm7-filhote-3',
      'm8-mae', 'm8-pedra-1', 'm8-pedra-2', 'm8-pedra-3',
      'm9-esqueleto', 'm9-osso-1', 'm9-osso-2', 'm9-osso-3', 'm9-osso-4', 'm9-osso-5',
    ].map(id => V.PONTO_POR_ID[id]);
    const tapados = pontos.filter(a => escolherLadoDaViagem(a, V.LARGADA, obs).tapa > 0.35);
    expect(tapados.map(a => a.id)).toEqual([]);
  });

  it('rabo do esqueleto gigante fica conectado à espinha (sem flutuar)', () => {
    const f3 = criarFase3_3d();
    f3.prepararVistaOssos();
    f3.grupo.updateMatrixWorld(true);
    const esq = f3.grupo.getObjectByName('esqueleto-gigante');
    expect(esq).toBeTruthy();
    const raboPivo = esq.children[3];
    const malhaRabo = raboPivo.children[0];
    malhaRabo.geometry.computeBoundingBox();
    const box = malhaRabo.geometry.boundingBox.clone().applyMatrix4(malhaRabo.matrixWorld);
    const chao = V.alturaDoChao(V.PONTO_POR_ID['m9-esqueleto'].x, V.PONTO_POR_ID['m9-esqueleto'].z);
    expect(box.min.y).toBeGreaterThan(chao + 0.4);
    expect(box.max.y).toBeLessThan(chao + 5.2);
  });
});

describe('Vale dos Dinos — Revisão da Fase 3', () => {
  const montar = (salvo = {}) => {
    const estadoMissoes = criarEstadoMissoes({ nascidos: ['rex', 'tri', 'braq'], ...salvo });
    const chamadas = [];
    const fim = {};
    const acoes = criarAcoesBraq({
      estadoMissoes,
      estadoEstrelas: { pegas: new Set(), voando: [], regioesCompletas: new Set() },
      salvo: { nascidos: ['rex', 'tri', 'braq'] },
      capitulos: CAPITULOS_PRONTOS,
      fase3: {
        iniciarJato: (_, alvo, { aoChegar } = {}) => { chamadas.push(alvo ? 'jato' : 'graca'); fim.agora = aoChegar; },
        iniciarEscorregador: (i, _, { aoTerminar }) => { chamadas.push(`desce${i}`); fim.agora = aoTerminar; },
      },
      aoSom: () => {},
      aoPegarEstrelas: () => {},
      aoEntregar: e => chamadas.push(`entregou ${e.missaoId}`),
      aoConcluir: () => {},
      tracarRota: null,
    });
    const rodar = (e, s) => { for (let t = 0; t < s; t += 1 / 60) {
        acoes.atualizar(e, {}, 1 / 60);
        passoAndar(e, acoes.entrada(), 1 / 60, { obstaculos: [...obstaculosDoVale(), ...OBSTACULOS_FASE3] });
      } };
    return { estadoMissoes, acoes, chamadas, fim, rodar };
  };

  it('escorregador: ele freia, vira para a pedra e a missão só conta quando o filhote chega ao chão', () => {
    const { estadoMissoes, acoes, chamadas, fim, rodar } = montar();
    const p = V.PEDRAS_ESCORREGADOR[1];
    const e = criarEstadoAndar({ especie: 'braq', x: p.x, z: p.z - 3, rumo: 0 }); // de costas e encostado na pedra
    e.velocidade = 7;
    acoes.executar(e);
    expect(e.velocidade).toBe(0);
    expect(acoes.ocupado()).toBe(true);
    rodar(e, 0.5);
    expect(chamadas).toEqual([]); // ainda virando
    rodar(e, 1.7);
    expect(Math.abs(e.rumo - 180)).toBeLessThan(0.5);
    expect(Math.hypot(e.x - p.x, e.z - p.z)).toBeGreaterThan(LONGE_DA_PEDRA - 0.1); // deu o passinho para trás
    expect(chamadas).toEqual(['desce1']);
    expect(estadoMissoes.parciais.m8?.[1] ?? false).toBe(false); // sair agora não perde nem conta nada
    acoes.executar(e); // Espaço de novo no meio não faz nada
    fim.agora();
    expect(estadoMissoes.atual).toEqual({ id: 'm8', itens: [false, true, false] });
    expect(chamadas).toEqual(['desce1', 'entregou m8']);
    expect(acoes.ocupado()).toBe(false);
    rodar(e, 0.5);
    expect(acoes.ativo()).toBe(false);
  });

  it('banho: o corpo para ao lado do filhote, a cabeça vira o resto e a água só é gasta quando chega', () => {
    const { estadoMissoes, acoes, chamadas, fim, rodar } = montar();
    estadoMissoes.aguaNaBoca = 3;
    const p = V.PONTO_POR_ID['m7-filhote-2'];
    const e = criarEstadoAndar({ especie: 'braq', x: p.x, z: p.z + 7, rumo: 90 }); // filhote à esquerda
    acoes.executar(e);
    rodar(e, 1);
    expect(e.rumo).toBeGreaterThan(30);
    expect(e.rumo).toBeLessThan(42);
    expect(acoes.pose().olhar).toBeGreaterThan(0.5);
    expect(chamadas).toEqual(['jato']);
    expect(estadoMissoes.aguaNaBoca).toBe(3);
    fim.agora();
    expect(estadoMissoes.aguaNaBoca).toBe(2);
    expect(estadoMissoes.atual.itens).toEqual([false, true, false]);
  });

  it('com água e sem filhote por perto, só faz graça: não gasta, não prende o dino', () => {
    const { estadoMissoes, acoes, chamadas, rodar } = montar();
    estadoMissoes.aguaNaBoca = 3;
    const e = criarEstadoAndar({ especie: 'braq', x: 68, z: -2, rumo: 0 });
    acoes.executar(e);
    expect(acoes.ocupado()).toBe(false);
    rodar(e, 1);
    expect(chamadas).toEqual(['graca']);
    expect(estadoMissoes.aguaNaBoca).toBe(3);
    expect(acoes.ativo()).toBe(false);
  });

  it('ninguém some de longe: cada amigo aparece no modelo de perto ou no de longe, nunca nos dois', () => {
    for (const especie of ['rex', 'tri', 'braq']) {
      expect(geometriaDeLonge({ especie, bebe: true }).attributes.position.count / 3).toBeLessThan(1300);
    }
    const dinos = [criarDino('tri', { detalhe: 'leve' }), criarDino('rex', { bebe: true })];
    dinos[1].raiz.position.set(0, 0, DISTANCIA_LONGE + 20);
    const longe = criarAoLonge({ dinos });
    const camera = new THREE.PerspectiveCamera();
    longe.atualizar(camera);
    expect(dinos.map(d => d.malha.visible)).toEqual([true, false]);
    expect([0, 1].map(i => longe.malha.getVisibleAt(i))).toEqual([false, true]);
    camera.position.set(0, 0, DISTANCIA_LONGE + 20);
    longe.atualizar(camera);
    expect(dinos.map(d => d.malha.visible)).toEqual([false, true]);
    expect([0, 1].map(i => longe.malha.getVisibleAt(i))).toEqual([true, false]);
    dinos.forEach(descartarDino);
  });

  it('a lama está na pele dos 3 filhotes e sai com o banho', () => {
    const cena = criarFase3_3d();
    const filhotes = cena.dinos.slice(2, 5);
    const cores = d => d.malha.geometry.attributes.color;
    const sujas = filhotes.map(cores);
    const estado = criarEstadoMissoes({ nascidos: ['rex', 'tri', 'braq'], parciais: { m7: [true, true, false] } });
    cena.atualizar(1 / 60, 0, estado);
    expect(cores(filhotes[2])).toBe(sujas[2]);
    for (const i of [0, 1]) {
      const limpa = cores(filhotes[i]);
      let mudou = 0;
      for (let k = 0; k < limpa.count; k += 1) {
        if (Math.abs(limpa.getX(k) - sujas[i].getX(k)) + Math.abs(limpa.getY(k) - sujas[i].getY(k)) > 0.08) mudou += 1;
      }
      expect(mudou / limpa.count).toBeGreaterThan(0.25);
    }
  });
});
