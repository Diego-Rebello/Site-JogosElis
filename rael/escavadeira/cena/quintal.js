// quintal.js — em volta da areia: a caixa de madeira, a grama desfocada, a mangueira e os brinquedos.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CASTELO, LAGO, LARGURA, NIVEL, PROFUNDIDADE } from '../areia.js';
import { FONTE } from '../agua.js';
import { comSol, comuns } from './luz.js';

const sorteio = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const sombra = (m, projeta = true) => { m.castShadow = projeta; m.receiveShadow = true; return m; };

function texturaDeMadeira() {
  const W = 1024, H = 256, c = document.createElement('canvas'), r = sorteio(12);
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#a9774a'; g.fillRect(0, 0, W, H);
  const nos = [[250, 90, 26], [690, 170, 20]];
  for (let i = 0; i < 240; i += 1) {
    const y0 = r() * H, claro = r();
    g.strokeStyle = claro > 0.5 ? `rgba(214,164,112,${0.12 + r() * 0.25})` : `rgba(84,48,22,${0.08 + r() * 0.3})`;
    g.lineWidth = 0.6 + r() * 2.4;
    g.beginPath();
    for (let x = 0; x <= W; x += 16) {
      let y = y0 + Math.sin(x * 0.006 + y0 * 0.05) * 7 + Math.sin(x * 0.021 + i) * 1.4;
      for (const [nx, ny, nr] of nos) { const dx = (x - nx) / (nr * 3), dy = y - ny; y += Math.sign(dy || 1) * nr * 1.1 * Math.exp(-dx * dx - (dy / (nr * 2.2)) ** 2); }
      if (x) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
  }
  for (const [x, y, n] of nos) { const d = g.createRadialGradient(x, y, 2, x, y, n); d.addColorStop(0, 'rgba(50,24,8,.95)'); d.addColorStop(0.6, 'rgba(92,50,22,.7)'); d.addColorStop(1, 'rgba(92,50,22,0)'); g.fillStyle = d; g.fillRect(x - n, y - n, n * 2, n * 2); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

export function criarQuintal(cena, { tufos }) {
  const r = sorteio(7);
  // ------------------------------------------------------------------ a caixa
  const madeira = texturaDeMadeira();
  const mMadeira = comSol(new THREE.MeshStandardMaterial({ map: madeira, bumpMap: madeira, bumpScale: 1.2, roughness: 0.78 }), { poeira: 0.3 });
  const E = 0.3, A = 1.0;
  const tabua = (comp, x, z, vira, y, alt) => {
    const g = new RoundedBoxGeometry(comp, alt, E, 4, 0.035);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / 3.2 + z * 0.3 + y, (Math.abs(n.getY(i)) > 0.6 ? p.getZ(i) : p.getY(i)) / 0.8 + x * 0.27 + y * 1.7);
    const m = sombra(new THREE.Mesh(g, mMadeira));
    m.position.set(x, y, z);
    m.rotation.y = vira;
    cena.add(m);
  };
  const lx = LARGURA / 2 + E / 2 - 0.03, lz = PROFUNDIDADE / 2 + E / 2 - 0.03;
  for (const [y, alt] of [[A * 0.24, A * 0.47], [A * 0.75, A * 0.5]]) {
    tabua(LARGURA + E * 2, 0, -lz, 0, y, alt);
    tabua(LARGURA + E * 2, 0, lz, 0, y, alt);
    tabua(PROFUNDIDADE - 0.02, -lx, 0, Math.PI / 2, y, alt);
    tabua(PROFUNDIDADE - 0.02, lx, 0, Math.PI / 2, y, alt);
  }
  const parafuso = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 20), new THREE.MeshStandardMaterial({ color: 0x8d8f94, metalness: 1, roughness: 0.4 }), 8);
  const mt = new THREE.Matrix4();
  let np = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const d of [0, 0.22]) parafuso.setMatrixAt(np++, mt.makeTranslation(sx * (lx - d), A + 0.004, sz * lz));
  cena.add(sombra(parafuso));
  // Areia derramada em cima da madeira
  const grao = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.011, 0), comSol(new THREE.MeshStandardMaterial({ color: 0xcfa36c, roughness: 1 })), 1500);
  for (let i = 0; i < 1500; i += 1) {
    const lado = i % 4, u = (r() - 0.5), b = Math.sin(u * 23 + lado * 5) * 0.5 + Math.sin(u * 9 + lado) * 0.5;
    const fora = (0.02 + r() * r() * (0.1 + 0.16 * Math.max(0, b)));
    const x = lado < 2 ? u * LARGURA : (lado === 2 ? -1 : 1) * (LARGURA / 2 + fora), z = lado < 2 ? (lado ? -1 : 1) * (PROFUNDIDADE / 2 + fora) : u * PROFUNDIDADE;
    const e = 0.5 + r() * 0.8;
    mt.makeScale(e, e, e).setPosition(x, A + 0.004, z);
    grao.setMatrixAt(i, mt);
  }
  grao.receiveShadow = true;
  cena.add(grao);

  // ------------------------------------------------------------------ grama
  const chao = sombra(new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), comSol(new THREE.MeshStandardMaterial({ color: 0x3d5a1c, roughness: 1 }))), false);
  cena.add(chao);
  const folha = new THREE.PlaneGeometry(0.038, 1, 1, 3).translate(0, 0.5, 0);
  const pf = folha.attributes.position;
  for (let i = 0; i < pf.count; i += 1) { const y = pf.getY(i); pf.setX(i, pf.getX(i) * (1 - y * 0.85)); pf.setZ(i, y * y * 0.35); }
  folha.computeVertexNormals();
  const mGrama = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide });
  mGrama.onBeforeCompile = (s) => {
    s.uniforms.uTempo = comuns.uTempo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTempo;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 o = instanceMatrix[3].xyz; float f = position.y * position.y;
          transformed.x += (sin(uTempo * 1.6 + o.x * 1.3 + o.z) * .09 + sin(uTempo * 3.1 + o.z * 3.) * .03) * f; }`)
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz + normalMatrix * mat3(instanceMatrix) * objectNormal * .35);');
  };
  // Em canteiros: com a câmera atrás da máquina, os que ficaram fora da tela nem são desenhados.
  const canteiros = new Map(), LADO = 5;
  const cor = new THREE.Color(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Vector3(), eu = new THREE.Euler();
  for (let i = 0; i < tufos; i += 1) {
    let x, z;
    // Mais cheia perto da caixa, rala longe, onde o desfoque completa.
    do {
      const longe = r() * r() * 8.5, lado = r() < 0.55;
      x = lado ? (r() - 0.5) * 2 * (lx + longe) : (r() < 0.5 ? -1 : 1) * (lx + longe);
      z = lado ? (r() < 0.5 ? -1 : 1) * (lz + longe) : (r() - 0.5) * 2 * (lz + longe);
    } while (Math.abs(x) < lx + 0.17 && Math.abs(z) < lz + 0.17);
    pos.set(x, 0, z);
    q.setFromEuler(eu.set(r() * 0.35, r() * 6.3, 0));
    e.set(1, 0.42 + r() * 0.55, 1);
    const qual = `${Math.floor(x / LADO)},${Math.floor(z / LADO)}`;
    if (!canteiros.has(qual)) canteiros.set(qual, []);
    canteiros.get(qual).push([mt.compose(pos, q, e).clone(), cor.setHSL(0.2 + r() * 0.075, 0.62, 0.17 + r() * 0.16).clone()]);
  }
  for (const folhas of canteiros.values()) {
    const grama = new THREE.InstancedMesh(folha, mGrama, folhas.length);
    folhas.forEach(([onde, tinta], i) => { grama.setMatrixAt(i, onde); grama.setColorAt(i, tinta); });
    grama.receiveShadow = true;
    grama.computeBoundingSphere();
    cena.add(grama);
  }
  // Margaridas e dentes-de-leão, que viram bolinhas de luz no desfoque
  const flor = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 12, 8).scale(1, 0.45, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), 170);
  for (let i = 0; i < 170; i += 1) {
    let x, z;
    do { x = (r() - 0.5) * 24; z = (r() - 0.5) * 21; } while (Math.abs(x) < lx + 0.35 && Math.abs(z) < lz + 0.35);
    flor.setMatrixAt(i, mt.makeTranslation(x, 0.7 + r() * 0.25, z));
    flor.setColorAt(i, cor.set([0xfff6ea, 0xffd21e, 0xff8fb0][i % 5 === 0 ? 2 : i % 2]));
  }
  cena.add(flor);

  // ------------------------------------------------------------------ mangueira
  const plastico = (color, extra = {}) => comSol(new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, ...extra }));
  const boca = new THREE.Vector3(FONTE.x - 0.1, 1.17, FONTE.z - 0.34);
  const curva = new THREE.CatmullRomCurve3([[-15, 0.2, -7.4], [-9.5, 0.2, -6.2], [-6.6, 0.18, -5.5], [-5.2, 0.55, -4.75], [-4.4, 1.13, -4.1], [boca.x - 0.12, 1.24, boca.z - 0.3], [boca.x, boca.y, boca.z]].map(p => new THREE.Vector3(...p)));
  cena.add(sombra(new THREE.Mesh(new THREE.TubeGeometry(curva, 140, 0.062, 14), plastico(0x1f8f4e))));
  const direcao = curva.getTangent(1);
  const latao = new THREE.MeshStandardMaterial({ color: 0xd8a441, metalness: 1, roughness: 0.25 });
  const bico = sombra(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.078, 0.2, 24), latao));
  bico.position.copy(boca).addScaledVector(direcao, 0.05);
  bico.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direcao);
  cena.add(bico);
  // O fio de água: um tubo que engrossa quando a mangueira abre
  const saida = boca.clone().addScaledVector(direcao, 0.14), cai = new THREE.Vector3(FONTE.x, LAGO.nivel - 0.05, FONTE.z);
  const arco = new THREE.QuadraticBezierCurve3(saida, new THREE.Vector3(cai.x - 0.02, saida.y - 0.06, cai.z - 0.02), cai);
  const gFio = new THREE.TubeGeometry(arco, 24, 1, 12);
  const uAbre = { value: 0 };
  const mFio = new THREE.MeshPhysicalMaterial({ color: 0xcfeef5, roughness: 0.04, transparent: true, opacity: 0.42, envMapIntensity: 2.4, clearcoat: 1, depthWrite: false });
  mFio.onBeforeCompile = (s) => {
    s.uniforms.uTempo = comuns.uTempo; s.uniforms.uAbre = uAbre;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTempo, uAbre;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float g = (.013 + .024 * uAbre) * (1. - uv.x * .3 + .16 * sin(uv.x * 26. - uTempo * 21.) + .1 * sin(uv.x * 61. - uTempo * 33.)); transformed = position - normal * (1. - g); }`);
  };
  const fio = new THREE.Mesh(gFio, mFio);
  fio.renderOrder = 6; fio.frustumCulled = false;
  cena.add(fio);

  // ------------------------------------------------------------------ brinquedos em volta
  const balde = new THREE.Group();
  const perfil = [[0, 0], [0.36, 0], [0.38, 0.02], [0.5, 0.78], [0.545, 0.78], [0.545, 0.84], [0.47, 0.84], [0.35, 0.05], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y));
  balde.add(sombra(new THREE.Mesh(new THREE.LatheGeometry(perfil, 48), plastico(0xe23a2a, { side: THREE.DoubleSide }))));
  const alca = sombra(new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.022, 10, 40, Math.PI), plastico(0xfff3dc)));
  alca.position.y = 0.78; alca.rotation.x = 1.15;
  balde.add(alca);
  balde.position.set(6.0, 0.45, -4.5); balde.rotation.set(0.1, 0.5, -0.12); balde.scale.setScalar(1.25);
  cena.add(balde);
  const bola = new THREE.Group(), cores = [0xe5402f, 0xfff4e2, 0x2a7de0, 0xfff4e2, 0xffc21a, 0xfff4e2];
  cores.forEach((c, i) => bola.add(sombra(new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 32, (i * Math.PI) / 3, Math.PI / 3), plastico(c)))));
  bola.position.set(1.6, 0.95, -6.0); bola.rotation.set(0.6, 0.2, 0.7);
  cena.add(bola);
  // Pazinha azul espetada na areia
  const pa = new THREE.Group(), azul = plastico(0x1d7fe0);
  const lam = new THREE.Shape(); lam.moveTo(-0.16, 0.2); lam.lineTo(0.16, 0.2); lam.quadraticCurveTo(0.18, -0.12, 0, -0.24); lam.quadraticCurveTo(-0.18, -0.12, -0.16, 0.2);
  pa.add(sombra(new THREE.Mesh(new THREE.ExtrudeGeometry(lam, { depth: 0.02, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), azul)));
  const cabo = sombra(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 16), azul)); cabo.position.set(0, 0.48, 0.01); pa.add(cabo);
  const punho = sombra(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 12, 28), azul)); punho.position.set(0, 0.86, 0.01); pa.add(punho);
  pa.position.set(4.55, NIVEL + 0.1, -3.42); pa.rotation.set(-0.22, -0.35, 0.16);
  cena.add(pa);
  // Bandeirinha do castelo
  const haste = sombra(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.55, 8), comSol(new THREE.MeshStandardMaterial({ color: 0xe9d2a4, roughness: 0.8 }))));
  haste.position.set(CASTELO.x, NIVEL + 0.84, CASTELO.z);
  const gb = new THREE.PlaneGeometry(0.27, 0.17, 12, 2).translate(0.135, 0, 0);
  const bandeira = sombra(new THREE.Mesh(gb, comSol(new THREE.MeshStandardMaterial({ color: 0xf0402f, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xc02010, emissiveIntensity: 0.3 }))));
  bandeira.position.y = 0.185;
  haste.add(bandeira);
  cena.add(haste);

  return {
    haste,
    mover(tempo, mangueira) {
      uAbre.value += (mangueira - uAbre.value) * 0.06;
      const p = gb.attributes.position;
      for (let i = 0; i < p.count; i += 1) { const x = p.getX(i); p.setZ(i, Math.sin(x * 19 - tempo * 6) * 0.1 * x); }
      p.needsUpdate = true;
      gb.computeVertexNormals();
    },
  };
}

// ---------------------------------------------------------------------- barquinho, pato e bolinhas
const CORES = [[0x1f6fff, 0x9fd0ff], [0xff5a1f, 0xffd08a], [0x18a558, 0xb9f5c9], [0xd8279b, 0xffc2ec], [0xf2b705, 0xfff0a8], [0x6a3df0, 0xd6c4ff]];

export function criarBrinquedos(cena, coisas) {
  const plastico = (color, extra = {}) => comSol(new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.2, ...extra }));
  const barco = new THREE.Group();
  const casco = new THREE.Shape();
  casco.moveTo(0, 0.33); casco.bezierCurveTo(0.15, 0.2, 0.15, -0.1, 0.11, -0.25); casco.lineTo(-0.11, -0.25); casco.bezierCurveTo(-0.15, -0.1, -0.15, 0.2, 0, 0.33);
  const gc = new THREE.ExtrudeGeometry(casco, { depth: 0.085, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 20 }).rotateX(Math.PI / 2).translate(0, 0.1, 0);
  const pc = gc.attributes.position;
  for (let i = 0; i < pc.count; i += 1) if (pc.getY(i) < 0.05) { pc.setX(i, pc.getX(i) * 0.62); pc.setZ(i, pc.getZ(i) * 0.82); }
  gc.computeVertexNormals();
  barco.add(sombra(new THREE.Mesh(gc, plastico(0xd9382a))));
  const conves = sombra(new THREE.Mesh(new THREE.ExtrudeGeometry(casco, { depth: 0.014, bevelEnabled: false, curveSegments: 20 }).rotateX(Math.PI / 2).scale(0.92, 1, 0.94).translate(0, 0.122, 0), comSol(new THREE.MeshStandardMaterial({ color: 0xd9a866, roughness: 0.6 }))));
  barco.add(conves);
  const mastro = sombra(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.56, 12), comSol(new THREE.MeshStandardMaterial({ color: 0xc89455, roughness: 0.6 }))));
  mastro.position.set(0, 0.39, 0.05); barco.add(mastro);
  const vela = (pts, x) => { const f = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ShapeGeometry(f, 4).rotateY(-Math.PI / 2); const m = sombra(new THREE.Mesh(g, comSol(new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x6b5a40, emissiveIntensity: 0.25 })))); m.position.x = x; barco.add(m); };
  vela([[0.035, 0.18], [0.035, 0.64], [-0.22, 0.2]], 0);
  vela([[0.07, 0.2], [0.07, 0.58], [0.27, 0.17]], 0);

  const pato = new THREE.Group(), amarelo = plastico(0xffc60a);
  const corpo = sombra(new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 24).scale(0.86, 0.68, 1.12), amarelo)); corpo.position.y = 0.065; pato.add(corpo);
  const rabo = sombra(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 20), amarelo)); rabo.position.set(0, 0.12, -0.12); rabo.rotation.x = -0.75; pato.add(rabo);
  const cab = sombra(new THREE.Mesh(new THREE.SphereGeometry(0.078, 28, 20), amarelo)); cab.position.set(0, 0.185, 0.06); pato.add(cab);
  const bico = sombra(new THREE.Mesh(new THREE.SphereGeometry(0.033, 18, 12).scale(1.1, 0.45, 1.2), plastico(0xff6a13))); bico.position.set(0, 0.175, 0.14); pato.add(bico);
  for (const x of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.1, clearcoat: 1 })); o.position.set(x * 0.034, 0.208, 0.122); pato.add(o);
    const asa = sombra(new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14).scale(0.35, 0.6, 1.1), amarelo)); asa.position.set(x * 0.097, 0.08, -0.02); pato.add(asa);
  }
  const modelos = { barco, pato };
  cena.add(barco, pato);

  const bolas = coisas.bolinhas.map((b) => {
    const [forte, claro] = CORES[b.cor % CORES.length], g = new THREE.Group();
    const fita = new THREE.Mesh(new THREE.TorusKnotGeometry(b.raio * 0.36, b.raio * 0.15, 48, 8, 1, 2).scale(1, 1, 0.55), new THREE.MeshStandardMaterial({ color: forte, emissive: forte, emissiveIntensity: 0.55, roughness: 0.4 }));
    const vidro = new THREE.Mesh(new THREE.SphereGeometry(b.raio, 32, 24), new THREE.MeshPhysicalMaterial({ color: claro, roughness: 0.02, transparent: true, opacity: 0.4, clearcoat: 1, envMapIntensity: 2.6, depthWrite: false }));
    fita.castShadow = true; vidro.castShadow = true; vidro.renderOrder = 7;
    g.add(fita, vidro);
    cena.add(g);
    return g;
  });
  const eixo = new THREE.Vector3(), giro = new THREE.Quaternion();
  return () => {
    coisas.barcos.forEach((b) => {
      const g = modelos[b.tipo];
      if (!g) return; // o baú é de achados-3d.js
      g.position.set(b.x, b.y, b.z);
      g.rotation.set(b.arfa, b.rumo, b.tomba, 'YXZ');
    });
    coisas.bolinhas.forEach((b, i) => {
      const g = bolas[i];
      g.visible = b.estado !== 'enterrada';
      const andou = b.rolou - (b.visto ?? 0);
      b.visto = b.rolou;
      if (andou) g.quaternion.premultiply(giro.setFromAxisAngle(eixo.set(b.dirZ, 0, -b.dirX), andou));
      g.position.set(b.x, b.y, b.z);
    });
  };
}
