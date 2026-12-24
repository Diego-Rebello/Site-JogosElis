// achados-3d.js — o que está enterrado: o esqueleto de dinossauro, deitado como num museu, e o baú do tesouro com o X em cima.
import * as THREE from 'three';
import { BAU, DINO, alturaEm } from '../areia.js';
import { comSol } from './luz.js';
import { caixa, chapa, cil, fundir, materiais, peca } from './pecas.js';

const v3 = (u, v, y = 0) => new THREE.Vector3(v, y, u); // u = para o focinho, v = para as costas

export function criarAchados(cena, coisas) {
  const M = materiais();
  const osso = comSol(new THREE.MeshPhysicalMaterial({ color: 0xfff3da, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 }), { poeira: 0.06 });

  // ------------------------------------------------------------------ o dinossauro
  const dino = new THREE.Group();
  dino.position.set(DINO.x, DINO.y, DINO.z); dino.rotation.y = DINO.rumo;
  cena.add(dino);
  const espinha = new THREE.CatmullRomCurve3([v3(0.62, 0.34, 0.01), v3(0.5, 0.25), v3(0.32, 0.14), v3(0.08, 0.11), v3(-0.14, 0.13), v3(-0.42, 0.18), v3(-0.68, 0.2), v3(-0.96, 0.1)]);
  const vertebras = [], VERT = 30;
  for (let i = 0; i < VERT; i += 1) {
    const t = i / (VERT - 1), p = espinha.getPointAt(t), rumo = espinha.getTangentAt(t);
    const g = new THREE.Group(), tam = t < 0.2 ? 0.03 : 0.036 * (1 - Math.max(0, t - 0.4) * 1.15) + 0.004;
    g.position.copy(p); g.rotation.y = Math.atan2(rumo.x, rumo.z);
    peca(g, new THREE.SphereGeometry(tam, 14, 10).scale(1, 0.85, 0.72), osso);
    peca(g, new THREE.ConeGeometry(tam * 0.42, tam * 2.1, 8).rotateZ(Math.PI / 2), osso, -tam * 1.3, 0, 0); // a pontinha das costas
    fundir(g); dino.add(g); vertebras.push(g);
  }
  const tubo = (pontos, raio, pai = dino) => peca(pai, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos), 16, raio, 9), osso);
  const longo = (a, b, raio, pai = dino) => { // osso com as duas cabeças
    tubo([a, a.clone().lerp(b, 0.5), b], raio, pai);
    for (const p of [a, b]) peca(pai, new THREE.SphereGeometry(raio * 1.6, 12, 10), osso, p.x, p.y, p.z);
  };
  for (let k = 0; k < 7; k += 1) { // costelas
    const u = 0.36 - k * 0.062, c = 0.27 - Math.abs(k - 2.6) * 0.025;
    for (const s of [-1, 1]) tubo([v3(u, 0.12), v3(u - 0.025, 0.12 - c * 0.42, s * 0.075), v3(u + 0.005, 0.12 - c * 0.82, s * 0.055), v3(u + 0.04, 0.12 - c, 0)], 0.015);
  }
  peca(dino, new THREE.SphereGeometry(0.085, 18, 12).scale(1, 0.34, 1.25), osso, 0.08, 0, -0.1); // bacia
  longo(v3(-0.08, 0.04, 0.05), v3(0.1, -0.14, 0.07), 0.03); longo(v3(0.1, -0.14, 0.07), v3(-0.06, -0.31, 0.065), 0.024); longo(v3(-0.06, -0.31, 0.065), v3(0.03, -0.42, 0.06), 0.02);
  longo(v3(-0.14, 0.03, -0.05), v3(-0.06, -0.17, -0.07), 0.03); longo(v3(-0.06, -0.17, -0.07), v3(-0.24, -0.31, -0.065), 0.024); longo(v3(-0.24, -0.31, -0.065), v3(-0.17, -0.42, -0.06), 0.02);
  for (const [u, v, y] of [[0.03, -0.42, 0.06], [-0.17, -0.42, -0.06]]) for (const dy of [-0.05, 0, 0.05]) tubo([v3(u, v, y), v3(u + 0.06, v + 0.012, y + dy * 0.6), v3(u + 0.13, v - 0.008, y + dy)], 0.014);
  for (const s of [-1, 1]) { longo(v3(0.36, 0.02, s * 0.05), v3(0.41, -0.07, s * 0.06), 0.015); longo(v3(0.41, -0.07, s * 0.06), v3(0.49, -0.03, s * 0.05), 0.012); }

  // Crânio de lado: buraco do olho e do nariz, boca que abre
  const cabeca = new THREE.Group();
  cabeca.position.copy(v3(0.62, 0.36, 0.015));
  cabeca.rotation.y = -0.12;
  dino.add(cabeca);
  const deitar = g => g.rotateX(-Math.PI / 2).rotateY(-Math.PI / 2); // do papel (x = focinho, y = costas) para o chão
  const buraco = (x, y, a, b) => new THREE.Path().absellipse(x, y, a, b, 0, Math.PI * 2);
  const cranio = new THREE.Shape();
  cranio.moveTo(-0.07, -0.06); cranio.bezierCurveTo(-0.1, 0.02, -0.07, 0.11, 0.03, 0.115); cranio.bezierCurveTo(0.14, 0.12, 0.2, 0.075, 0.33, 0.06);
  cranio.bezierCurveTo(0.39, 0.045, 0.385, -0.015, 0.34, -0.03); cranio.lineTo(0.1, -0.035); cranio.bezierCurveTo(0.04, -0.04, 0.0, -0.085, -0.07, -0.06);
  cranio.holes.push(buraco(0.045, 0.045, 0.034, 0.031), buraco(0.155, 0.035, 0.036, 0.022), buraco(0.315, 0.025, 0.014, 0.011));
  const espessa = (f, d) => deitar(new THREE.ExtrudeGeometry(f, { depth: d, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 4, curveSegments: 18 }).translate(0, 0, -d / 2));
  peca(cabeca, espessa(cranio, 0.1), osso);
  const queixo = new THREE.Group();
  queixo.position.copy(v3(-0.03, -0.055));
  cabeca.add(queixo);
  const maxila = new THREE.Shape();
  maxila.moveTo(-0.02, 0.01); maxila.lineTo(0.14, -0.015); maxila.lineTo(0.34, -0.005); maxila.bezierCurveTo(0.37, -0.03, 0.34, -0.05, 0.3, -0.05); maxila.lineTo(0.1, -0.065); maxila.bezierCurveTo(0.03, -0.065, -0.03, -0.04, -0.02, 0.01);
  peca(queixo, espessa(maxila, 0.08), osso);
  const dente = new THREE.ConeGeometry(0.009, 0.034, 7).rotateZ(-Math.PI / 2);
  for (let k = 0; k < 8; k += 1) {
    for (const s of [-1, 1]) {
      const d = peca(cabeca, dente, osso, -0.05, s * 0.05, 0.13 + k * 0.026, false); d.rotation.y = Math.PI;
      if (k < 7) peca(queixo, dente, osso, 0.008, s * 0.04, 0.17 + k * 0.026, false);
    }
  }

  [dino, cabeca, queixo].forEach(g => fundir(g));

  // ------------------------------------------------------------------ o baú
  const bau = new THREE.Group();
  cena.add(bau);
  const madeira = comSol(new THREE.MeshPhysicalMaterial({ color: 0x7a3f1a, roughness: 0.55, clearcoat: 0.3 }), { poeira: 0.3 });
  const ouro = comSol(new THREE.MeshStandardMaterial({ color: 0xffc234, metalness: 1, roughness: 0.22, emissive: 0x7a4300, emissiveIntensity: 0.55 }));
  bau.scale.setScalar(1.4);
  const L = 0.44, P = 0.3, A = 0.21;
  peca(bau, caixa(L, 0.03, P, 0.01), madeira, 0, 0.015, 0);
  for (const s of [-1, 1]) { peca(bau, caixa(L, A, 0.028, 0.01), madeira, 0, A / 2, s * (P / 2 - 0.014)); peca(bau, caixa(0.028, A, P, 0.01), madeira, s * (L / 2 - 0.014), A / 2, 0); }
  for (const x of [-0.15, 0.15]) for (const s of [-1, 1]) peca(bau, caixa(0.036, A + 0.006, 0.012, 0.004), ouro, x, A / 2, s * (P / 2 + 0.002));
  const tampa = new THREE.Group();
  tampa.position.set(0, A, -P / 2);
  bau.add(tampa);
  const meiaLua = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [P / 2 - Math.cos(a) * (P / 2), Math.sin(a) * 0.12 + 0.004]; });
  peca(tampa, chapa(meiaLua, L, 0.008), madeira);
  for (const x of [-0.15, 0.15]) peca(tampa, chapa(meiaLua.map(([z, y]) => [P / 2 + (z - P / 2) * 1.03, y * 1.05]), 0.036, 0.004), ouro, x, 0, 0);
  peca(tampa, caixa(0.07, 0.08, 0.02, 0.01), ouro, 0, -0.005, P + 0.004);
  const moeda = cil(0.034, 0.009, 20), joias = [0xe0263c, 0x18b26b, 0x2a6df0];
  for (let i = 0; i < 46; i += 1) {
    const a = i * 2.4, r = Math.sqrt(i / 46);
    const m = peca(bau, moeda, ouro, Math.cos(a) * r * 0.165, 0.235 - r * r * 0.07 + (i % 3) * 0.006, Math.sin(a) * r * 0.1, false);
    m.rotation.set(Math.sin(i * 7) * 0.5, 0, Math.cos(i * 5) * 0.5);
  }
  joias.forEach((c, i) => peca(bau, new THREE.OctahedronGeometry(0.03), comSol(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, clearcoat: 1, emissive: c, emissiveIntensity: 0.35 })), -0.09 + i * 0.09, 0.262, 0.03 - (i % 2) * 0.05, false));

  [bau, tampa].forEach(g => fundir(g));

  // O X: dois palitos vermelhos em cima da areia
  const palitos = [0.75, -0.75].map((a) => { const p = peca(cena, caixa(0.075, 0.03, 0.62, 0.012), M.vermelho); p.rotation.order = 'YXZ'; p.rotation.y = a; return p; });

  let abre = coisas.barcos[2].enterrado ? 0 : 1, velocidade = 0;
  return {
    mover(areia, dt, tempo) {
      const d = coisas.dino, b = coisas.barcos[2];
      // Acordou: sacode a areia, fica em pé (e um pouco maior), abre a boca três vezes e abana o rabo.
      const t = d.desde, vivo = t < 3.6 ? Math.sin((t / 3.6) * Math.PI) : 0, pe = d.dePe, tam = 1 + 0.35 * pe;
      dino.position.set(d.x, d.y + 0.44 * tam * pe + (t < 1.6 ? Math.sin(t * 38) * 0.008 * (1.6 - t) : 0) + Math.abs(Math.sin(t * 5.6)) * 0.06 * vivo * pe, d.z);
      dino.scale.setScalar(tam);
      dino.rotation.set(0, DINO.rumo + Math.sin(t * 2.8) * 0.14 * vivo * pe, pe * Math.PI * 0.5, 'YXZ');
      cabeca.rotation.y = -0.12 - 0.3 * vivo + Math.sin(tempo * 0.9) * 0.05 * pe;
      cabeca.rotation.x = Math.sin(tempo * 0.6) * 0.12 * pe;
      queixo.rotation.y = 0.06 + Math.max(0, Math.sin(t * 5.6)) * 0.42 * vivo;
      vertebras.forEach((g, i) => { const rabo = Math.max(0, i - 13) / 16, p = espinha.getPointAt(i / (VERT - 1)); g.position.y = p.y + (Math.sin(t * 9 - i * 0.28) * 0.12 * vivo + Math.sin(tempo * 1.4 - i * 0.2) * 0.03 * pe) * rabo; });

      velocidade += ((b.enterrado ? 0 : 1) - abre) * 60 * dt - velocidade * 7 * dt; // a tampa abre com um balancinho
      abre += velocidade * dt;
      tampa.rotation.x = -abre * 1.9;
      bau.position.set(b.x, b.y, b.z);
      bau.rotation.set(b.arfa, b.rumo, b.tomba, 'YXZ');
      ouro.emissiveIntensity = 0.55 + Math.sin(tempo * 3) * 0.15;
      palitos.forEach((p, i) => {
        p.visible = b.enterrado;
        if (!p.visible) return;
        const s = Math.sin(p.rotation.y) * 0.28, c = Math.cos(p.rotation.y) * 0.28;
        const f = alturaEm(areia, BAU.x + s, BAU.z + c), k = alturaEm(areia, BAU.x - s, BAU.z - c);
        p.position.set(BAU.x, Math.max((f + k) / 2, alturaEm(areia, BAU.x, BAU.z)) + 0.014 + i * 0.02, BAU.z);
        p.rotation.x = -Math.atan2(f - k, 0.56);
      });
    },
  };
}
