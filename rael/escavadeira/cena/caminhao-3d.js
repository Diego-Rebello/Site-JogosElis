// caminhao-3d.js — o caminhão basculante de brinquedo: cabine vermelha, caçamba amarela que vira e tampa que abre sozinha.
import * as THREE from 'three';
import { alturaEm } from '../areia.js';
import { CACAMBA } from '../caminhao.js';
import { comSol } from './luz.js';
import { areiaCarregada, caixa, chapa, cil, deitado, fundir, materiais, peca, pistao } from './pecas.js';

const RODA = 0.12;

export function criarCaminhao3d(cena) {
  const M = materiais();
  const verm = comSol(new THREE.MeshPhysicalMaterial({ color: 0xd42a1c, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.14 }), { poeira: 0.06 });
  const pisca = new THREE.MeshPhysicalMaterial({ color: 0xffa01e, emissive: 0xff8a00, emissiveIntensity: 0.2, roughness: 0.2, clearcoat: 1 });
  const farol = M.luz.clone();
  const raiz = new THREE.Group();
  cena.add(raiz);

  // ------------------------------------------------------------------ chassi e rodas
  for (const x of [-0.1, 0.1]) peca(raiz, caixa(0.05, 0.07, 1.16, 0.015), M.grafite, x, 0.2, -0.02);
  peca(raiz, caixa(0.46, 0.07, 0.07, 0.03), M.grafite, 0, 0.16, 0.62);
  peca(raiz, caixa(0.44, 0.05, 0.03, 0.012), M.grafite, 0, 0.17, -0.6);
  peca(raiz, deitado(0.055, 0.17, 24).rotateY(Math.PI / 2), M.aco, 0.21, 0.2, 0.12);
  peca(raiz, caixa(0.1, 0.1, 0.16, 0.02), M.grafite, -0.21, 0.2, 0.12);
  const perfil = [[0.05, -0.05], [0.1, -0.052], [0.116, -0.04], [RODA, -0.02], [RODA, 0.02], [0.116, 0.04], [0.1, 0.052], [0.05, 0.05]].map(([r, y]) => new THREE.Vector2(r, y));
  const gPneu = new THREE.LatheGeometry(perfil, 36).rotateZ(Math.PI / 2), gGomo = caixa(0.1, 0.014, 0.022, 0.005);
  const rodas = [];
  for (const x of [-1, 1]) {
    for (const z of [0.42, -0.22, -0.46]) {
      const r = peca(raiz, gPneu, M.borracha, x * 0.215, RODA, z);
      const gomos = new THREE.InstancedMesh(gGomo, M.borracha, 18), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), eixo = new THREE.Vector3(1, 0, 0), um = new THREE.Vector3(1, 1, 1);
      for (let k = 0; k < 18; k += 1) { const a = (k / 18) * Math.PI * 2; gomos.setMatrixAt(k, mt.compose(new THREE.Vector3(0, Math.cos(a) * RODA, Math.sin(a) * RODA), q.setFromAxisAngle(eixo, a), um)); }
      r.add(gomos);
      peca(r, deitado(0.062, 0.086, 24), M.amarelo);
      peca(r, deitado(0.022, 0.108, 16), M.aco);
      for (let k = 0; k < 5; k += 1) peca(r, deitado(0.008, 0.094, 8), M.aco, 0, Math.cos(k * 1.257) * 0.042, Math.sin(k * 1.257) * 0.042, false);
      rodas.push(r);
    }
    peca(raiz, chapa([[-0.61, 0.25], [-0.6, 0.275], [-0.08, 0.275], [-0.07, 0.25]], 0.1, 0.004), M.grafite, x * 0.215);
    peca(raiz, chapa([[0.26, 0.17], [0.28, 0.25], [0.35, 0.285], [0.49, 0.285], [0.56, 0.25], [0.58, 0.17], [0.62, 0.17], [0.62, 0.3], [0.24, 0.3], [0.24, 0.17]], 0.1, 0.006), verm, x * 0.215);
  }

  // ------------------------------------------------------------------ cabine
  const cab = new THREE.Group();
  cab.position.set(0, 0.28, 0.42);
  raiz.add(cab);
  peca(cab, chapa([[-0.17, 0], [-0.17, 0.17], [0.16, 0.17], [0.205, 0.13], [0.205, 0]], 0.5, 0.022), verm);
  peca(cab, caixa(0.5, 0.035, 0.36, 0.016), verm, 0, 0.375, -0.015);
  for (const x of [-0.222, 0.222]) {
    peca(cab, caixa(0.028, 0.2, 0.03, 0.008), verm, x, 0.27, -0.152);
    const f = peca(cab, caixa(0.026, 0.21, 0.026, 0.008), verm, x, 0.27, 0.152); f.rotation.x = -0.12;
    peca(cab, caixa(0.012, 0.075, 0.045, 0.01), M.grafite, x * 1.24, 0.25, 0.17);
    peca(cab, caixa(0.04, 0.012, 0.012, 0.004), M.grafite, x * 1.13, 0.28, 0.165, false);
    peca(cab, caixa(0.008, 0.016, 0.055, 0.004), M.cromo, x * 1.155, 0.12, -0.09, false);
  }
  peca(cab, caixa(0.44, 0.2, 0.02, 0.008), verm, 0, 0.27, -0.158);
  const vidro = peca(cab, caixa(0.45, 0.19, 0.3, 0.01), M.vidro, 0, 0.268, 0, false);
  vidro.renderOrder = 6; vidro.receiveShadow = false;
  for (let k = 0; k < 4; k += 1) peca(cab, caixa(0.24, 0.014, 0.014, 0.005), M.cromo, 0, 0.035 + k * 0.026, 0.232, false);
  for (const x of [-0.185, 0.185]) {
    peca(cab, cil(0.036, 0.02, 24).rotateX(Math.PI / 2), M.cromo, x, 0.075, 0.226);
    peca(cab, cil(0.029, 0.024, 24).rotateX(Math.PI / 2), farol, x, 0.075, 0.229, false);
  }
  for (const x of [-0.17, 0, 0.17]) peca(cab, new THREE.SphereGeometry(0.03, 18, 12), pisca, x, 0.4, 0.1, false);
  for (const x of [-0.2, 0.2]) peca(raiz, caixa(0.05, 0.03, 0.015, 0.006), pisca, x, 0.17, -0.618, false);
  peca(cab, cil(0.018, 0.34, 16), M.cromo, 0.275, 0.22, -0.2);
  peca(cab, new THREE.CapsuleGeometry(0.052, 0.05, 6, 16), M.amarelo, -0.1, 0.21, -0.03);
  const cabeca = peca(cab, new THREE.SphereGeometry(0.056, 24, 18), M.pele, -0.1, 0.302, -0.02);
  for (const x of [-0.02, 0.02]) peca(cabeca, new THREE.SphereGeometry(0.0075, 10, 8), M.borracha, x, 0.006, 0.053, false);
  peca(cabeca, new THREE.SphereGeometry(0.061, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), M.azul, 0, 0.01, 0);
  const volante = peca(cab, new THREE.TorusGeometry(0.045, 0.007, 8, 24), M.grafite, -0.1, 0.22, 0.09, false); volante.rotation.x = -0.6;

  // ------------------------------------------------------------------ caçamba: gira na traseira
  const cac = new THREE.Group();
  cac.position.set(0, CACAMBA.piso - 0.03, -0.6);
  raiz.add(cac);
  const L = 0.8, A = CACAMBA.borda - CACAMBA.piso + 0.03;
  peca(cac, caixa(0.5, 0.03, L, 0.01), M.amarelo, 0, 0.015, L / 2);
  for (const x of [-1, 1]) {
    peca(cac, chapa([[0, 0], [0, A], [L - 0.02, A + 0.03], [L, 0]], 0.026, 0.006), M.amarelo, x * 0.248);
    peca(cac, caixa(0.044, 0.03, L, 0.01), M.amarelo, x * 0.25, A + 0.012, L / 2).rotation.x = -0.037;
    for (const z of [0.1, 0.3, 0.5, 0.7]) peca(cac, caixa(0.022, A, 0.03, 0.006), M.amarelo, x * 0.268, A / 2, z);
  }
  peca(cac, caixa(0.5, A + 0.05, 0.028, 0.008), M.amarelo, 0, (A + 0.05) / 2, L);
  const aba = peca(cac, caixa(0.5, 0.022, 0.24, 0.01), M.amarelo, 0, A + 0.115, L + 0.1); aba.rotation.x = -0.12;
  const tampa = new THREE.Group();
  tampa.position.set(0, A, 0);
  cac.add(tampa);
  peca(tampa, caixa(0.47, A - 0.02, 0.022, 0.008), M.amarelo, 0, -A / 2 + 0.005, -0.012);
  for (const x of [-0.15, 0, 0.15]) peca(tampa, caixa(0.026, A - 0.05, 0.016, 0.005), M.amarelo, x, -A / 2 + 0.005, -0.028);
  const carga = peca(cac, ...areiaCarregada(), 0, 0.06, L / 2);
  const macaco = pistao(raiz, M, 0.03, 0);

  fundir(cac, carga);
  [raiz, cab, cabeca, tampa, ...rodas].forEach(g => fundir(g));

  const cima = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), qI = new THREE.Quaternion(), qF = new THREE.Quaternion();
  let cheia = -1;
  return {
    raiz,
    mover(c, areia, dt, tempo) {
      const h = (dx, dz) => alturaEm(areia, c.x + dx, c.z + dz);
      const f = h(0.42, -0.2) + h(0.42, 0.2), t = h(-0.34, -0.2) + h(-0.34, 0.2), a = h(-0.34, -0.2) + h(0.42, -0.2), b = h(-0.34, 0.2) + h(0.42, 0.2);
      n.lerp(v.set((t - f) / 1.52, 1, (a - b) / 0.8).normalize(), Math.min(1, dt * 6)).normalize();
      raiz.position.set(c.x, c.y - 0.012 + Math.sin(tempo * 39) * 0.0007, c.z);
      raiz.quaternion.copy(qI.setFromUnitVectors(cima, n)).multiply(qF.setFromAxisAngle(cima, c.frente));
      for (const r of rodas) r.rotation.x = c.andado / RODA;
      // Chamando, a caçamba dá uns pulinhos: “põe aqui!”
      const pulo = c.chamando ? Math.max(0, Math.sin(c.chamando * 7)) * 0.07 * (c.chamando % 2.7 < 0.95 ? 1 : 0) : 0;
      cac.rotation.x = -c.tomba - pulo;
      tampa.rotation.x = c.tomba * 1.15; // solta, fica a prumo
      const s = Math.sin(c.tomba), g = Math.cos(c.tomba);
      macaco(0.12, 0.2, -0.6 + 0.62 * g + 0.01 * s, CACAMBA.piso - 0.04 + 0.62 * s, 0.05 + 0.24 * Math.min(1, c.tomba * 1.6));
      const q = Math.min(1.1, c.carga / CACAMBA.cabe);
      if (cheia < 0) cheia = q;
      cheia += (q - cheia) * Math.min(1, dt * 6);
      carga.visible = cheia > 0.02;
      const corre = Math.min(1, c.tomba) * 0.12; // virando, a areia desce para a traseira
      carga.scale.set(0.232, 0.05 + 0.13 * cheia, 0.385 - corre);
      carga.position.set(0, 0.032 + 0.17 * cheia, L / 2 - corre);
      cabeca.rotation.y = c.velocidade < -0.05 ? 2.4 : Math.sin(tempo * 0.5 + 2) * 0.3; // de ré, olha para trás
      const aceso = c.pisca > 0 || c.estado !== 'espera' ? (Math.sin(tempo * 9) > 0 ? 7 : 0.2) : 0.2;
      farol.emissiveIntensity = 1.6 + (c.chamando ? pisca.emissiveIntensity : 0);
      pisca.emissiveIntensity += (aceso - pisca.emissiveIntensity) * Math.min(1, dt * 25);
    },
  };
}
