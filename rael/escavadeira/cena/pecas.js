// pecas.js — as peças com que se montam os brinquedos: lataria, rodas, chapas recortadas e pistões.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { comSol, comuns } from './luz.js';

let prontos = null;
export function materiais() {
  if (prontos) return prontos;
  const lata = (color, poeira = 0.35, extra = {}) => comSol(new THREE.MeshPhysicalMaterial({ color, roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.16, ...extra }), { poeira });
  prontos = {
    amarelo: lata(0xf7a300),
    grafite: lata(0x2b2d31, 0.26, { roughness: 0.55, clearcoat: 0.2 }),
    borracha: lata(0x1c1c1e, 0.62, { roughness: 0.85, clearcoat: 0 }),
    vermelho: lata(0xd62f1f, 0.1),
    branco: lata(0xf3efe4, 0.1),
    aco: comSol(new THREE.MeshStandardMaterial({ color: 0xaab0b8, roughness: 0.34, metalness: 1 }), { poeira: 0.42 }),
    cromo: comSol(new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.07, metalness: 1 })),
    pele: lata(0xf0b98a, 0, { roughness: 0.6, clearcoat: 0.3 }),
    azul: lata(0x2f6fd0, 0),
    vidro: new THREE.MeshPhysicalMaterial({ color: 0xbfe3f2, roughness: 0.04, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false }),
    luz: new THREE.MeshStandardMaterial({ color: 0xfff4d0, emissive: 0xffd98a, emissiveIntensity: 1.6, roughness: 0.2 }),
    giroflex: new THREE.MeshPhysicalMaterial({ color: 0xff7a12, emissive: 0xff5a00, emissiveIntensity: 0.4, roughness: 0.15, clearcoat: 1 }),
  };
  return prontos;
}

export function peca(pai, geo, mat, x = 0, y = 0, z = 0, sombra = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = sombra;
  m.receiveShadow = true;
  pai.add(m);
  return m;
}
/** Junta as peças soltas de um grupo numa só por material: o desenho é o mesmo, com muito menos trabalho por quadro. As que se mexem vão em `menos`. */
export function fundir(grupo, ...menos) {
  const porMaterial = new Map();
  for (const m of grupo.children.filter(o => o.isMesh && !o.isInstancedMesh && !o.children.length && !o.renderOrder && !menos.includes(o))) {
    m.updateMatrix();
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix);
    for (const nome of Object.keys(g.attributes)) if (nome !== 'position' && nome !== 'normal') g.deleteAttribute(nome);
    if (!porMaterial.has(m.material)) porMaterial.set(m.material, []);
    porMaterial.get(m.material).push([g, m]);
  }
  for (const [material, lista] of porMaterial) {
    grupo.remove(...lista.map(([, m]) => m));
    peca(grupo, mergeGeometries(lista.map(([g]) => g)), material, 0, 0, 0, lista.some(([, m]) => m.castShadow));
  }
  return grupo;
}
export const caixa = (l, a, c, r = 0.03) => new RoundedBoxGeometry(l, a, c, 3, Math.min(r, l / 2.01, a / 2.01, c / 2.01));
export const cil = (r, a, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, a, n);
export const deitado = (r, a, n = 24) => cil(r, a, n).rotateZ(Math.PI / 2);

/** Uma chapa desenhada de lado (z para a frente, y para cima), com cantos arredondados. */
export function chapa(pontos, largura, chanfro = 0.014) {
  const f = new THREE.Shape(pontos.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(f, { depth: largura - chanfro * 2, bevelEnabled: chanfro > 0, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -(largura - chanfro * 2) / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}

/** Pistão entre dois pontos do plano do braço: a camisa fica, a haste cromada desliza. */
export function pistao(pai, mat, raio, x) {
  const g = new THREE.Group();
  g.position.x = x;
  pai.add(g);
  const camisa = peca(g, cil(raio, 1, 18).rotateX(Math.PI / 2).translate(0, 0, 0.5), mat.grafite);
  const anel = peca(g, cil(raio * 1.22, 0.035, 18).rotateX(Math.PI / 2), mat.aco);
  const haste = peca(g, cil(raio * 0.56, 1, 14).rotateX(Math.PI / 2).translate(0, 0, -0.5), mat.cromo);
  peca(g, deitado(raio * 1.3, raio * 2.6, 14), mat.aco);
  const olho = peca(g, deitado(raio * 1.2, raio * 2.6, 14), mat.aco);
  return (z1, y1, z2, y2, tamanho) => {
    const d = Math.hypot(z2 - z1, y2 - y1);
    g.position.z = z1; g.position.y = y1;
    g.rotation.x = -Math.atan2(y2 - y1, z2 - z1);
    camisa.scale.z = tamanho; anel.position.z = tamanho;
    haste.position.z = d; haste.scale.z = Math.max(0.02, d - tamanho * 0.6);
    olho.position.z = d;
  };
}

/** O montinho de areia que se carrega: [forma, material], de -1 a 1 em x e z. */
export function areiaCarregada() {
  const gCarga = new THREE.PlaneGeometry(2, 2, 18, 16).rotateX(-Math.PI / 2);
  const pos = gCarga.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const u = pos.getX(i), v = pos.getZ(i);
    pos.setY(i, (1 - u * u) * (1 - v * v) + (Math.sin(i * 12.9) * 0.5) * 0.07);
  }
  gCarga.computeVertexNormals();
  const mCarga = comSol(new THREE.MeshStandardMaterial({ color: 0xb88a5a, roughness: 1 }), { poeira: 1.2 });
  mCarga.normalMap = comuns.uGrao.value;
  mCarga.normalScale.set(0.9, 0.9);
  return [gCarga, mCarga];
}
