// escavadeira-3d.js — a escavadeira de brinquedo: lataria amarela, esteiras que rodam e pistões que esticam de verdade.
import * as THREE from 'three';
import { alturaEm, suave } from '../areia.js';
import { BRACO, CONCHA, PERFIL, dobrarBraco } from '../maquina.js';
import { areiaCarregada, caixa, chapa, cil, deitado, fundir, materiais, peca, pistao } from './pecas.js';

const ELOS = 30, RODA = 0.115, MEIO = 0.33;
const VOLTA = MEIO * 4 + Math.PI * 2 * RODA;

export function criarEscavadeira(cena) {
  const M = materiais();
  const raiz = new THREE.Group();
  cena.add(raiz);

  // ------------------------------------------------------------------ esteiras
  const elo = new THREE.InstancedMesh(caixa(0.2, 0.026, VOLTA / ELOS * 0.86, 0.008), M.borracha, ELOS * 2);
  elo.castShadow = true; elo.receiveShadow = true; elo.frustumCulled = false;
  const garra = new THREE.InstancedMesh(caixa(0.2, 0.022, 0.016, 0.005), M.borracha, ELOS * 2);
  garra.castShadow = true; garra.frustumCulled = false;
  raiz.add(elo, garra);
  const rodas = [];
  for (const lado of [-1, 1]) {
    const x = lado * 0.3;
    peca(raiz, caixa(0.1, 0.1, MEIO * 2, 0.03), M.grafite, x, 0.13, 0);
    peca(raiz, caixa(0.02, 0.055, MEIO * 1.5, 0.008), M.amarelo, x + lado * 0.055, 0.14, 0);
    for (const z of [-MEIO, MEIO]) {
      const r = peca(raiz, deitado(RODA - 0.018, 0.15, 28), M.grafite, x, 0.13, z);
      peca(r, deitado(0.05, 0.17, 18), M.amarelo);
      for (let k = 0; k < 6; k += 1) peca(r, deitado(0.009, 0.176, 8), M.aco, 0, Math.cos(k * 1.047) * 0.033, Math.sin(k * 1.047) * 0.033, false);
      rodas.push([r, lado > 0 ? 1 : 0]);
    }
    for (const z of [-0.2, -0.07, 0.07, 0.2]) rodas.push([peca(raiz, deitado(0.045, 0.15, 16), M.aco, x, 0.065, z), lado > 0 ? 1 : 0]);
  }
  peca(raiz, caixa(0.46, 0.09, 0.36, 0.03), M.grafite, 0, 0.17, 0);
  peca(raiz, cil(0.21, 0.07, 40), M.aco, 0, 0.245, 0);

  // ------------------------------------------------------------------ corpo que gira
  const torre = new THREE.Group();
  torre.position.y = 0.28;
  raiz.add(torre);
  peca(torre, caixa(0.6, 0.075, 0.74, 0.03), M.grafite, 0, 0.035, -0.07);
  peca(torre, caixa(0.28, 0.24, 0.5, 0.05), M.amarelo, 0.155, 0.18, -0.14);
  peca(torre, chapa([[-0.52, 0.03], [-0.55, 0.14], [-0.5, 0.29], [-0.4, 0.33], [-0.27, 0.33], [-0.27, 0.03]], 0.6, 0.035), M.amarelo);
  peca(torre, caixa(0.5, 0.05, 0.02, 0.01), M.grafite, 0, 0.12, -0.578);
  for (let k = 0; k < 5; k += 1) peca(torre, caixa(0.012, 0.012, 0.16, 0.004), M.grafite, 0.298, 0.13 + k * 0.026, -0.14, false);
  for (const x of [-0.2, 0.2]) peca(torre, caixa(0.07, 0.035, 0.02, 0.008), M.vermelho, x, 0.2, -0.572, false);
  peca(torre, cil(0.026, 0.17, 18), M.grafite, 0.2, 0.38, -0.33);
  peca(torre, cil(0.032, 0.03, 18, 0.028), M.aco, 0.2, 0.46, -0.33);
  peca(torre, cil(0.045, 0.03, 20), M.grafite, 0.09, 0.345, -0.37);
  for (const x of [0.03, 0.28]) peca(torre, cil(0.007, 0.13, 8), M.aco, x, 0.36, 0.08);
  peca(torre, deitado(0.007, 0.25, 8), M.aco, 0.155, 0.425, 0.08);

  // Cabine, com o motorista
  const cab = new THREE.Group();
  cab.position.set(-0.165, 0.07, 0.02);
  torre.add(cab);
  peca(cab, caixa(0.27, 0.16, 0.38, 0.03), M.amarelo, 0, 0.08, 0);
  peca(cab, caixa(0.3, 0.035, 0.43, 0.016), M.amarelo, 0, 0.475, -0.005);
  for (const [x, z] of [[-0.123, 0.178], [0.123, 0.178], [-0.123, -0.178], [0.123, -0.178]]) peca(cab, caixa(0.024, 0.32, 0.024, 0.008), M.grafite, x, 0.31, z);
  const vidro = peca(cab, caixa(0.245, 0.3, 0.352, 0.01), M.vidro, 0, 0.31, 0, false);
  vidro.renderOrder = 6; vidro.receiveShadow = false;
  peca(cab, caixa(0.05, 0.018, 0.02, 0.006), M.grafite, -0.135, 0.22, 0.03, false);
  peca(cab, new THREE.CapsuleGeometry(0.06, 0.07, 6, 18), M.azul, 0, 0.21, -0.03);
  const cabeca = peca(cab, new THREE.SphereGeometry(0.066, 28, 20), M.pele, 0, 0.335, -0.02);
  for (const x of [-0.023, 0.023]) peca(cabeca, new THREE.SphereGeometry(0.0085, 10, 8), M.borracha, x, 0.006, 0.062, false);
  peca(cabeca, new THREE.TorusGeometry(0.022, 0.0045, 6, 14, Math.PI).rotateZ(Math.PI), M.vermelho, 0, -0.016, 0.06, false);
  peca(cabeca, new THREE.SphereGeometry(0.074, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), M.branco, 0, 0.014, 0);
  peca(cabeca, cil(0.09, 0.009, 28), M.branco, 0, 0.018, 0.01);
  for (const x of [-0.05, 0.05]) { const a = peca(cab, caixa(0.012, 0.09, 0.012, 0.005), M.grafite, x, 0.2, 0.09, false); a.rotation.x = 0.3; }
  peca(torre, cil(0.028, 0.045, 20, 0.022), M.giroflex, -0.165, 0.585, -0.1);
  for (const x of [-0.25, -0.08]) {
    peca(torre, deitado(0.026, 0.04, 18).rotateY(Math.PI / 2), M.grafite, x, 0.545, 0.235);
    peca(torre, deitado(0.02, 0.008, 18).rotateY(Math.PI / 2), M.luz, x, 0.545, 0.256, false);
  }

  // ------------------------------------------------------------------ braço
  const yT = BRACO.y - 0.28;
  for (const x of [-0.075, 0.075]) peca(torre, chapa([[0.05, 0.03], [0.32, 0.03], [0.29, 0.13], [BRACO.r + 0.04, yT + 0.05], [BRACO.r - 0.05, yT + 0.04], [0.06, 0.12]], 0.028, 0.006), M.grafite, x + 0.02, 0, 0);
  const A = BRACO.lanca, B = BRACO.antebraco, meioX = 0.02;
  const lanca = new THREE.Group();
  torre.add(lanca);
  peca(lanca, chapa([[-0.05, -0.04], [-0.05, 0.05], [0.2, 0.17], [0.42, 0.235], [0.56, 0.225], [A - 0.03, 0.06], [A + 0.045, 0.03], [A + 0.045, -0.035], [A - 0.05, -0.04], [0.55, 0.1], [0.42, 0.105], [0.22, 0.04], [0.03, -0.055]], 0.115), M.amarelo);
  for (const lado of [-1, 1]) {
    const f = peca(lanca, chapa([[0.6, 0.12], [0.85, 0.045], [0.85, 0.075], [0.6, 0.18]], 0.004, 0), M.grafite, lado * 0.0585, 0, 0, false);
    f.castShadow = false;
  }
  peca(lanca, deitado(0.045, 0.16), M.aco);
  peca(lanca, deitado(0.038, 0.17), M.aco, 0, 0, A);
  const antebraco = new THREE.Group();
  torre.add(antebraco);
  peca(antebraco, chapa([[-0.2, 0.055], [-0.15, 0.1], [0.03, 0.085], [B - 0.02, 0.035], [B + 0.03, 0.02], [B + 0.03, -0.025], [B - 0.04, -0.035], [0.05, -0.055], [-0.05, -0.05]], 0.095), M.amarelo);
  peca(antebraco, deitado(0.03, 0.14), M.aco, 0, 0, B);
  lanca.position.x = meioX; antebraco.position.x = meioX;

  // Mangueirinhas pretas de óleo, acompanhando a lança
  for (const x of [-0.03, 0.03]) {
    const c = new THREE.CatmullRomCurve3([[0, 0.05, 0.06], [0, 0.2, 0.2], [0, 0.262, 0.44], [0, 0.25, 0.58], [0, 0.13, 0.86], [0, 0.1, 1.0]].map(p => new THREE.Vector3(...p)));
    peca(lanca, new THREE.TubeGeometry(c, 30, 0.009, 8), M.borracha, x);
  }

  // ------------------------------------------------------------------ concha
  const concha = new THREE.Group();
  concha.position.x = meioX;
  torre.add(concha);
  const larg = CONCHA.largura - 0.02;
  const dentro = PERFIL.map(([z, y], i) => { const k = i === 0 || i === PERFIL.length - 1 ? 0.97 : 0.9; return [-0.15 + (z + 0.15) * k, -0.02 + (y + 0.02) * k]; });
  peca(concha, chapa([...PERFIL, ...dentro.reverse()], larg, 0.005), M.grafite);
  for (const lado of [-1, 1]) peca(concha, chapa(PERFIL, 0.018, 0.004), M.grafite, lado * (larg / 2 - 0.004), 0, 0);
  for (let k = 0; k < 5; k += 1) {
    const d = peca(concha, new THREE.ConeGeometry(0.02, 0.085, 4).rotateY(Math.PI / 4).rotateX(-Math.PI / 2), M.aco, (k - 2) * 0.072, -0.035, -0.375);
    d.rotation.x = 0.42;
  }
  for (const x of [-0.058, 0.058]) peca(concha, chapa([[-0.05, -0.01], [0.035, 0.05], [0.09, -0.02], [0.07, -0.13], [0.04, -0.12], [0.02, 0]], 0.02, 0.004), M.amarelo, x);

  // A areia que ele carrega
  const carga = peca(concha, ...areiaCarregada(), 0, -0.1, -0.157);

  const pistoes = {
    lancaE: pistao(torre, M, 0.028, meioX - 0.085), lancaD: pistao(torre, M, 0.028, meioX + 0.085),
    ante: pistao(torre, M, 0.027, meioX), concha: pistao(torre, M, 0.021, meioX),
  };

  fundir(raiz, ...rodas.map(([r]) => r)); fundir(concha, carga);
  [torre, cab, cabeca, lanca, antebraco].forEach(g => fundir(g));
  for (const [r] of rodas) fundir(r);

  // ------------------------------------------------------------------ a cada quadro
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), um = new THREE.Vector3(1, 1, 1), eixo = new THREE.Vector3(1, 0, 0);
  const cima = new THREE.Vector3(0, 1, 0), nMedia = new THREE.Vector3(0, 1, 0), qInclina = new THREE.Quaternion(), qFrente = new THREE.Quaternion();
  let alturaBase = null, piso = 0;
  const vai = (c, z, y, a) => [c[0] + Math.cos(a) * z - Math.sin(a) * y, c[1] + Math.sin(a) * z + Math.cos(a) * y];

  return {
    raiz,
    mover(m, areia, dt, tempo) {
      // Senta no chão: a inclinação vem dos quatro cantos das esteiras.
      const s = Math.sin(m.frente), c = Math.cos(m.frente);
      const h = (lado, frente) => alturaEm(areia, m.x + c * lado * 0.3 + s * frente * 0.3, m.z - s * lado * 0.3 + c * frente * 0.3);
      const fe = h(-1, 1), fd = h(1, 1), te = h(-1, -1), td = h(1, -1);
      const media = Math.max((fe + fd + te + td) / 4, Math.max(fe, fd, te, td) - 0.09) - 0.012;
      const inclinaZ = (te + td - fe - fd) / 1.2, inclinaX = (fe + te - fd - td) / 1.2;
      nMedia.lerp(pv.set(inclinaX * c + inclinaZ * s, 1, -inclinaX * s + inclinaZ * c).normalize(), alturaBase === null ? 1 : Math.min(1, dt * 7)).normalize();
      alturaBase = alturaBase === null ? media : alturaBase + (media - alturaBase) * Math.min(1, dt * 9);
      const tremor = Math.sin(tempo * 47) * 0.0008 * (1 + m.esforco * 4);
      raiz.position.set(m.x, alturaBase + tremor, m.z);
      raiz.quaternion.copy(qInclina.setFromUnitVectors(cima, nMedia)).multiply(qFrente.setFromAxisAngle(cima, m.frente));
      raiz.updateMatrixWorld(true);

      for (let lado = 0; lado < 2; lado += 1) {
        for (let k = 0; k < ELOS; k += 1) {
          let d = ((k / ELOS) * VOLTA + m.andado[lado]) % VOLTA;
          if (d < 0) d += VOLTA;
          let z, y, a;
          const reta = MEIO * 2, arco = Math.PI * RODA;
          if (d < reta) { z = MEIO - d; y = -RODA; a = Math.PI; } else if (d < reta + arco) { const t = (d - reta) / RODA; z = -MEIO - Math.sin(t) * RODA; y = -Math.cos(t) * RODA; a = Math.PI + t; } else if (d < reta * 2 + arco) { z = -MEIO + (d - reta - arco); y = RODA; a = 0; } else { const t = (d - reta * 2 - arco) / RODA; z = MEIO + Math.sin(t) * RODA; y = Math.cos(t) * RODA; a = t; }
          q.setFromAxisAngle(eixo, a);
          mtx.compose(pv.set(lado ? 0.3 : -0.3, 0.13 + y, z), q, um);
          elo.setMatrixAt(lado * ELOS + k, mtx);
          mtx.compose(pv.set(lado ? 0.3 : -0.3, 0.13 + y + Math.cos(a) * 0.02, z + Math.sin(a) * 0.02), q, um);
          garra.setMatrixAt(lado * ELOS + k, mtx);
        }
      }
      elo.instanceMatrix.needsUpdate = true; garra.instanceMatrix.needsUpdate = true;
      for (const [r, lado] of rodas) r.rotation.x = m.andado[lado] / RODA;

      // O pino da concha está no mundo; o braço se resolve no corpo já inclinado, e por isso sempre alcança.
      const p = raiz.worldToLocal(pv.set(m.pino.x, m.pino.y, m.pino.z));
      const giro = Math.atan2(p.x, p.z) - Math.asin(Math.min(0.5, meioX / Math.max(0.3, Math.hypot(p.x, p.z))));
      torre.rotation.y = giro;
      const pr = Math.hypot(p.x, p.z), py = p.y - 0.28;
      const ombro = [BRACO.r, yT];
      const a = dobrarBraco(pr - ombro[0], py - ombro[1]);
      const cot = [ombro[0] + Math.cos(a.ombro) * A, ombro[1] + Math.sin(a.ombro) * A];
      const pino = [cot[0] + Math.cos(a.cotovelo) * B, cot[1] + Math.sin(a.cotovelo) * B];
      lanca.position.z = ombro[0]; lanca.position.y = ombro[1]; lanca.rotation.x = -a.ombro;
      antebraco.position.z = cot[0]; antebraco.position.y = cot[1]; antebraco.rotation.x = -a.cotovelo;
      concha.position.z = pino[0]; concha.position.y = pino[1]; concha.rotation.x = -m.vira;

      const l1 = vai(ombro, 0.44, 0.12, a.ombro);
      pistoes.lancaE(0.3, 0.07, l1[0], l1[1], 0.3); pistoes.lancaD(0.3, 0.07, l1[0], l1[1], 0.3);
      const l2 = vai(ombro, 0.46, 0.265, a.ombro), l3 = vai(cot, -0.16, 0.075, a.cotovelo);
      pistoes.ante(l2[0], l2[1], l3[0], l3[1], 0.34);
      const l4 = vai(cot, 0.1, 0.115, a.cotovelo), l5 = vai(pino, 0.075, 0.0, m.vira);
      pistoes.concha(l4[0], l4[1], l5[0], l5[1], 0.36);

      const cheia = m.carga / CONCHA.cabe;
      carga.visible = cheia > 0.03;
      const t = 0.62 + 0.38 * Math.min(1, cheia * 1.3);
      carga.scale.set((larg / 2 - 0.02), (0.03 + 0.1 * cheia) * (1 - 0.7 * suave(0.45, 1.3, m.vira)), 0.185 * t); // boca virada: o monte não fica colado de pé
      carga.position.y = -0.235 + 0.205 * Math.min(1, cheia * 1.15);
      carga.position.z = -0.15 - 0.01 * cheia;

      cabeca.rotation.y = Math.sin(tempo * 0.6) * 0.25;
      cabeca.position.y = 0.335 + Math.sin(tempo * 9) * 0.002 * (1 + m.esforco * 3);
      piso = Math.max(0, Math.sin(tempo * 5)) ** 3;
      M.giroflex.emissiveIntensity = 0.25 + piso * (m.modo === 'passeia' && Math.abs(m.velocidade) < 0.05 ? 0.5 : 3.4);
    },
  };
}
