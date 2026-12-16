import { describe, expect, it } from 'vitest';
import { MAPA, retanguloDaConstrucao } from '../rael/passeio-na-cidade/mapa.js';
import {
  CAMERA_SEGUIR_BASE,
  FOV_SEGUIR,
  avancarEstadoCameraSeguir,
  calcularPoseAcao,
  calcularPoseSeguir,
  resolverOclusaoCamera,
} from '../rael/passeio-na-cidade/cena/camera.js';
import { criarPasseio, pularParaMissao } from '../rael/passeio-na-cidade/jogo.js';
import { tipoDaMissao } from '../rael/passeio-na-cidade/missoes.js';
import { poseCanonicoDoAlvo } from '../rael/passeio-na-cidade/chegada.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

describe('Passeio na Cidade — câmera de trás e desvio de prédios (Etapa A4)', () => {
  it('posiciona a câmera 7,5 m atrás e 3,2 m acima do carro, mirando 4 m à frente e 1 m acima (FOV 55)', () => {
    const carro = { x: 0, y: 0.06, z: 0, rumo: Math.PI }; // olhando para o sul (+z)
    const pose = calcularPoseSeguir({ carro, mapa: MAPA, veiculo: 'carro' });

    expect(pose.fov).toBe(FOV_SEGUIR);
    expect(pose.obstruida).toBe(false);
    expect(pose.posicao.x).toBeCloseTo(0, 4);
    expect(pose.posicao.y).toBeCloseTo(0.06 + CAMERA_SEGUIR_BASE.altura, 4);
    expect(pose.posicao.z).toBeCloseTo(-CAMERA_SEGUIR_BASE.distancia, 4);
    expect(pose.foco.x).toBeCloseTo(0, 4);
    expect(pose.foco.y).toBeCloseTo(0.06 + CAMERA_SEGUIR_BASE.miraAltura, 4);
    expect(pose.foco.z).toBeCloseTo(CAMERA_SEGUIR_BASE.miraFrente, 4);
  });

  it('cresce a distância e altura para caminhões maiores que o carrinho', () => {
    const carro = { x: 0, y: 0.06, z: 0, rumo: Math.PI };
    const pCarro = calcularPoseSeguir({ carro, mapa: MAPA, veiculo: 'carro' });
    const pBomb = calcularPoseSeguir({ carro, mapa: MAPA, veiculo: 'bombeiros' });

    expect(pBomb.posicao.y).toBeGreaterThan(pCarro.posicao.y);
    expect(Math.abs(pBomb.posicao.z)).toBeGreaterThan(Math.abs(pCarro.posicao.z));
  });

  it('suaviza a curva com atraso ~0,3 s e não gira para a frente na ré', () => {
    const inicial = avancarEstadoCameraSeguir(null, {
      carro: { x: 0, y: 0.06, z: 0, rumo: Math.PI },
      mapa: MAPA,
      imediato: true,
    });

    // Carro vira 90° para o leste (-π/2)
    const virou = avancarEstadoCameraSeguir(inicial, {
      carro: { x: 0, y: 0.06, z: 0, rumo: -Math.PI / 2 },
      mapa: MAPA,
      dt: 0.15,
    });
    // Com atraso de ~0,3 s, em 0,15 s o ângulo da câmera percorreu parte do arco (~39%)
    expect(virou.rumoCam).not.toBeCloseTo(Math.PI, 2);
    expect(virou.rumoCam).not.toBeCloseTo(-Math.PI / 2, 2);

    // Em ré (carro segue com mesmo rumo -π/2 recuando), câmera continua atrás, sem virar
    const emRe = avancarEstadoCameraSeguir(virou, {
      carro: { x: -2, y: 0.06, z: 0, rumo: -Math.PI / 2 },
      mapa: MAPA,
      dt: 0.1,
    });
    expect(emRe.posicao.x).toBeLessThan(emRe.foco.x);
  });

  it('aproxima e sobe a câmera quando uma construção fica entre o carro e a posição desejada', () => {
    const predio = MAPA.construcoes.find(c => c.tipo === 'predio');
    const ret = retanguloDaConstrucao(predio);
    const cx = (ret.x0 + ret.x1) / 2;

    const origem = { x: cx, y: 1.0, z: ret.z1 + 1.5 };
    const desejada = { x: cx, y: 3.2, z: ret.z0 - 3.0 }; // atravessa o prédio inteiro!

    const res = resolverOclusaoCamera({ origem, desejada, mapa: MAPA });
    expect(res.obstruida).toBe(true);
    expect(res.t).toBeLessThan(1);
    expect(res.z).toBeGreaterThan(ret.z1 - 0.1);
    expect(res.y).toBeGreaterThan(desejada.y * res.t);
  });

  it('não atravessa nem encosta no semáforo na curva, mas não dá tranco ao passar reto por ele', () => {
    // Pose medida no piloto da revisão: virando à esquerda no cruzamento do semáforo, a caixa das
    // luzes enchia um terço da tela.
    const naCurva = calcularPoseSeguir({ carro: { x: 2.06, y: 0.06, z: 0.34, rumo: -1.93 }, mapa: MAPA });
    expect(naCurva.obstruida).toBe(true);
    const s = MAPA.semaforo;
    expect(Math.hypot(naCurva.posicao.x - s.x, naCurva.posicao.z - s.z)).toBeGreaterThan(1.2);

    // Reto pela faixa da direita, passando pelo semáforo: a câmera fica no lugar de sempre.
    for (const z of [-6, -3, 0, 3, 6]) {
      const reto = calcularPoseSeguir({ carro: { x: -1.1, y: 0.06, z, rumo: Math.PI }, mapa: MAPA });
      expect(reto.obstruida, `z = ${z}`).toBe(false);
    }
  });

  it('não para dentro da copa de uma árvore grande nem de um poste que fique atrás do carro', () => {
    const arvore = MAPA.arvores.find(a => !a.pequena);
    // Carro 4 m a leste da árvore, indo para o leste (de costas para ela): a câmera, 7,5 m atrás,
    // passaria pela copa.
    const carro = { x: arvore.x + 4, y: 0.06, z: arvore.z, rumo: -Math.PI / 2 };
    const pose = calcularPoseSeguir({ carro, mapa: MAPA });
    expect(pose.obstruida).toBe(true);
    expect(pose.posicao.x).toBeGreaterThan(arvore.x + 1.1);

    const poste = MAPA.postes[0];
    const poseP = calcularPoseSeguir({ carro: { x: poste.x + 4, y: 0.06, z: poste.z, rumo: -Math.PI / 2 }, mapa: MAPA });
    expect(poseP.obstruida).toBe(true);
    expect(poseP.posicao.x).toBeGreaterThan(poste.x + 0.3);
  });

  it('não fica do outro lado do cavalete da rua sem saída quando o carro vira encostado nele', () => {
    // Revisão da Fase B: o carro dava meia-volta encostado no cavalete (x0z-38, em z = -41) e a
    // câmera, 7,5 m atrás, ia para o outro lado; a placa (2,4 m) tampava o carro.
    const cavalete = MAPA.interdicoes.find(i => i.no === 'x0z-38');
    const carro = { x: 1.1, y: 0.06, z: cavalete.z + 1.6, rumo: Math.PI };
    const pose = calcularPoseSeguir({ carro, mapa: MAPA });
    expect(pose.obstruida).toBe(true);
    expect(pose.posicao.z).toBeGreaterThan(cavalete.z + 0.3);

    // Indo para o cavalete (de frente para ele), a câmera fica onde estava.
    const deFrente = calcularPoseSeguir({ carro: { ...carro, rumo: 0 }, mapa: MAPA });
    expect(deFrente.obstruida).toBe(false);
  });

  it('câmera da ação posiciona do lado aberto da rua fora de construções e volta suavemente após a ação', () => {
    const casos = [
      { veiculo: 'bombeiros', tipo: 'incendio' },
      { veiculo: 'betoneira', tipo: 'obra' },
      { veiculo: 'betoneira', tipo: 'buraco' },
      { veiculo: 'tanque', tipo: 'combustivel' },
      { veiculo: 'ambulancia', tipo: 'socorro' },
    ];
    for (const c of casos) {
      const ini = criarPasseio({
        nivel: 'curto',
        veiculo: c.veiculo,
        direcao: 'livre',
        sortear: geradorComSemente(7),
      });
      const est = pularParaMissao(ini, c.tipo, MAPA);
      const missao = est.missoes[est.indiceMissao];
      const def = tipoDaMissao(missao.tipo);
      const enq = typeof def.enquadramentoDaAcao === 'function'
        ? def.enquadramentoDaAcao(missao, est, MAPA)
        : def.enquadramentoDaAcao;
      const poseCanon = poseCanonicoDoAlvo(missao.lugar, missao, est, MAPA);
      const poseAcao = calcularPoseAcao({
        carro: { x: poseCanon.x, y: 0.06, z: poseCanon.z, rumo: poseCanon.rumo },
        pontoAlvo: enq.pontoAlvo || missao.lugar,
        enquadramento: enq,
        mapa: MAPA,
      });

      expect(poseAcao.distancia).toBeGreaterThan(4);
      const dentroDePredio = MAPA.construcoes.some(k => {
        const r = retanguloDaConstrucao(k);
        return poseAcao.posicao.x > r.x0 && poseAcao.posicao.x < r.x1
          && poseAcao.posicao.z > r.z0 && poseAcao.posicao.z < r.z1;
      });
      expect(dentroDePredio, `câmera da ação dentro de construção em ${c.tipo}`).toBe(false);
    }

    // Transição suave ida e volta
    const carro = { x: 0, y: 0.06, z: 0, rumo: Math.PI };
    const cam0 = avancarEstadoCameraSeguir(null, { carro, mapa: MAPA, imediato: true });
    const poseAcao = calcularPoseAcao({
      carro,
      pontoAlvo: { x: 4, z: 0 },
      enquadramento: { modo: 'rua', distanciaLateral: 7, distanciaFrontal: 2, altura: 4.2, alturaFoco: 1.2 },
      mapa: MAPA,
    });
    const camAcao = avancarEstadoCameraSeguir(cam0, { carro, mapa: MAPA, dt: 0.5, poseAlvo: poseAcao });
    expect(Math.hypot(camAcao.posicao.x - poseAcao.posicao.x, camAcao.posicao.z - poseAcao.posicao.z))
      .toBeLessThan(Math.hypot(cam0.posicao.x - poseAcao.posicao.x, cam0.posicao.z - poseAcao.posicao.z));
    const camVolta = avancarEstadoCameraSeguir(camAcao, { carro, mapa: MAPA, dt: 1.0 });
    expect(Math.abs(camVolta.posicao.x)).toBeLessThan(Math.abs(camAcao.posicao.x));
  });
});
