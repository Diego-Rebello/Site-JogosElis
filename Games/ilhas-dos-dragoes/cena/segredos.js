// cena/segredos.js — os segredos no mundo: objetos sob demanda, rio de lava e ponte, aurora, farol
// aceso, ovo dourado no Ninho e os 7 poleiros do Santuário (Etapa D1).

import * as THREE from 'three';
import { POLEIROS_SANTUARIO, ehNoite } from '../amigos.js';
import { FASE_ATIVA, faseAtiva } from '../caderno.js';
import { alturaDoTerreno } from '../mundo.js';
import { SEGREDOS_DADOS, SEGREDO_POR_ID, posicaoDoSegredo } from '../segredos.js';
import * as P from './pecas.js';
import { criarSegredo } from './pecas-segredos.js';
import { alturaDaMalha, criarRioDeLava } from './rios.js';
import { criarSuavizador } from './suavizar.js';

/** Do beiço da cratera até a encosta norte do Ninho, passando por baixo da ponte (10, −300). */
const CAMINHO_LAVA = {
  pontos: [[16, -316], [13, -307], [10, -300], [7, -290], [8, -278], [4, -266], [9, -254], [6, -243]],
  larguras: [1.3, 1.7, 2, 2.2, 2.4, 2.7, 3, 3.6],
};
const CAMINHO_PONTE = { pontos: [[12.2, -304.8], [10, -300], [8.4, -295]], larguras: [3, 3.4, 3.1] };

/** Estes têm jeito próprio de aparecer no mundo (ou são só um lugar, como o eco). */
const SEM_OBJETO = new Set(['eco-que-responde', 'farol-de-conchas', 'ponte-de-lava-fria', 'aurora-austral']);
const ALCANCE_OBJETO = 150;

/** A miniatura do segredo, já aberto, para a foto do Caderno. O ovo é o único que some do lugar. */
export function criarModeloSegredoEstudio(id) {
  return P.juntarComCores(criarSegredo(id, id !== 'ovo-dourado'), { sombra: false });
}

/** Três cortinas de luz dançando sobre o cume dos Picos: verdes embaixo, rosadas em cima. */
function criarAurora() {
  const SEG = 60;
  const pos = [];
  const uv = [];
  const ind = [];
  for (let c = 0; c < 3; c += 1) {
    for (let i = 0; i <= SEG; i += 1) {
      const u = i / SEG;
      for (const v of [0, 1]) {
        pos.push((u - 0.5) * (190 - c * 25), v * (46 + c * 8), c * 24 - 24);
        uv.push(u + c * 0.37, v);
      }
      if (i < SEG) {
        const a = c * (SEG + 1) * 2 + i * 2;
        ind.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uForca: { value: 0 } },
    vertexShader: `
      uniform float uT;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(uv.x * 9.0 + uT * 0.35) * 13.0 + sin(uv.x * 21.0 - uT * 0.5) * 4.0;
        p.y += sin(uv.x * 6.0 + uT * 0.25) * 6.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uT;
      uniform float uForca;
      varying vec2 vUv;
      void main() {
        float raios = 0.55 + 0.25 * sin(vUv.x * 95.0 + uT * 0.8) + 0.2 * sin(vUv.x * 41.0 - uT * 0.6);
        float altura = smoothstep(0.0, 0.12, vUv.y) * pow(1.0 - vUv.y, 1.3);
        float lados = smoothstep(0.0, 0.15, fract(vUv.x / 1.0001)) * 0.4 + 0.6;
        vec3 cor = mix(vec3(0.12, 1.0, 0.55), vec3(1.0, 0.3, 0.75), smoothstep(0.15, 0.7, vUv.y));
        gl_FragColor = vec4(cor, raios * altura * lados * uForca);
      }
    `,
  }));
  m.frustumCulled = false;
  m.visible = false;
  return m;
}

export function criarSegredosCena(cena) {
  const criados = new Map();
  const naMalha = (x, z) => Math.max(0, alturaDaMalha(alturaDoTerreno, x, z));
  const por = (obj, x, y, z) => {
    obj.position.set(x, y, z);
    obj.visible = false;
    cena.add(obj);
    return obj;
  };

  const lava = por(criarRioDeLava(CAMINHO_LAVA, alturaDoTerreno), 0, 0, 0);
  const ponte = por(criarRioDeLava(CAMINHO_PONTE, alturaDoTerreno, { ponte: true }), 0, 0, 0);
  const aurora = por(criarAurora(), SEGREDO_POR_ID['aurora-austral'].x, 168, SEGREDO_POR_ID['aurora-austral'].z);

  // Farol de conchas: a lanterna acesa na torre da ilhota e, de noite, o facho
  const farol = SEGREDO_POR_ID['farol-de-conchas'];
  const farolLuz = por(new THREE.Group(), farol.x, posicaoDoSegredo(farol).y + 4.4, farol.z);
  farolLuz.add(new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.9, 8), new THREE.MeshBasicMaterial({ color: 0xffdf70 })));
  const cone = new THREE.ConeGeometry(4, 34, 14, 1, true);
  // a luz vai sumindo até a ponta do facho (no brilho somado, preto é transparente)
  cone.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(
    { length: cone.attributes.position.count * 3 }, (_, i) => (cone.attributes.position.getY(Math.floor(i / 3)) > 0 ? 1 : 0),
  ), 3));
  const facho = new THREE.Mesh(
    cone,
    new THREE.MeshBasicMaterial({
      color: 0xffe885, vertexColors: true, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  facho.rotation.z = Math.PI / 2;
  facho.position.x = 17;
  farolLuz.add(facho);

  // O ovo dourado enfeita a beira do Ninho depois de achado (B.6)
  const ovoNoNinho = por(new THREE.Mesh(
    new THREE.SphereGeometry(1, 12, 9),
    new THREE.MeshStandardMaterial({ color: 0xffc933, emissive: 0xffb324, emissiveIntensity: 0.45, flatShading: true }),
  ), -20.6, naMalha(-20.6, 260.2) + 1.15, 260.2);
  ovoNoNinho.scale.set(0.5, 0.7, 0.5);

  const grupoPoleiros = new THREE.Group();
  const pedra = P.mat(0xa39c92, { flatShading: true });
  for (const pt of Object.values(POLEIROS_SANTUARIO)) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.9, 1.4, 8), pedra);
    m.position.set(pt.x, naMalha(pt.x, pt.z) - 0.22, pt.z);
    grupoPoleiros.add(m);
  }
  const poleiros = por(P.juntarComCores(grupoPoleiros, { sombra: false }), 0, 0, 0);

  function garantirObj(s, ativado, t) {
    const atual = criados.get(s.id);
    if (atual?.ativado === ativado) return atual;
    if (atual) {
      cena.remove(atual.obj);
      atual.obj.traverse(o => o.geometry?.dispose());
    }
    const g = criarSegredo(s.id, ativado);
    const soltos = g.children.filter(o => o.userData.anima);
    for (const a of soltos) g.remove(a);
    const obj = P.juntarComCores(g);
    const anima = soltos.map((a) => {
      const base = a.position.clone();
      a.position.set(0, 0, 0);
      const m = P.juntarComCores(a, { sombra: false });
      m.position.copy(base);
      obj.add(m);
      return { m, tipo: a.userData.anima, y: base.y };
    });
    const pos = posicaoDoSegredo(s);
    obj.position.set(pos.x, (s.y === null ? naMalha(pos.x, pos.z) : pos.y) - 0.1, pos.z);
    obj.rotation.y = (s.giro * Math.PI) / 180;
    if (s.id === 'pegadas-de-pedra') {
      // a laje deita na ladeira, por cima das dobras do chão
      obj.position.y += 0.4;
      const h = (dx, dz) => alturaDoTerreno(pos.x + dx, pos.z + dz);
      const normal = new THREE.Vector3(h(-3, 0) - h(3, 0), 6, h(0, -3) - h(0, 3)).normalize();
      obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    }
    cena.add(obj);
    // `desde` só conta quando ela acabou de abrir: o objeto dá um pulinho
    const reg = { obj, anima, ativado, desde: atual && ativado ? t : -9 };
    criados.set(s.id, reg);
    return reg;
  }

  const suavizarAurora = criarSuavizador(1.8);

  function atualizar(t, estado, posCam, { faseAtual = FASE_ATIVA } = {}) {
    const ativo = faseAtiva('D', faseAtual) && estado?.etapa === 'jogando';
    const feitos = new Set(ativo ? estado.segredos : []);
    const dist = (x, z) => Math.hypot(posCam.x - x, posCam.z - z);
    const noite = ehNoite(estado?.relogio?.hora ?? 9);
    const distNinho = dist(-18, 262);

    lava.visible = ativo && dist(10, -300) <= 700;
    ponte.visible = feitos.has('ponte-de-lava-fria') && dist(10, -300) <= 400;
    farolLuz.visible = feitos.has('farol-de-conchas') && dist(farol.x, farol.z) <= 700;
    facho.visible = noite;
    farolLuz.rotation.y = t * 0.5;
    ovoNoNinho.visible = feitos.has('ovo-dourado') && distNinho <= 200;
    poleiros.visible = ativo && distNinho <= 250 && Object.values(estado.amigos ?? {}).some(a => a?.etapa === 'amigo');

    // A aurora só aparece para quem já tem a Luz da lua, e acende devagar quando anoitece
    const querAurora = ativo && noite && estado.poderes?.includes('lua') && dist(aurora.position.x, aurora.position.z) <= 620;
    const forca = aurora.material.uniforms.uForca;
    forca.value = suavizarAurora(t, forca.value, querAurora ? 0.85 : 0);
    aurora.visible = forca.value > 0.01;
    aurora.material.uniforms.uT.value = t;

    for (const s of SEGREDOS_DADOS) {
      if (SEM_OBJETO.has(s.id)) continue;
      const ativado = feitos.has(s.id);
      // A Gruta Azul fica escondida pela água até a cachoeira virar escada
      const mostra = ativo && dist(s.x, s.z) <= ALCANCE_OBJETO && (ativado || s.id !== 'gruta-azul');
      if (!mostra) {
        const reg = criados.get(s.id);
        if (reg) reg.obj.visible = false;
        continue;
      }
      const { obj, anima, desde } = garantirObj(s, ativado, t);
      obj.visible = true;
      const u = Math.min(1, Math.max(0, (t - desde) / 0.7));
      obj.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.14);
      if (s.id === 'pedra-pomes') obj.position.y = s.y + Math.sin(t * 2.2) * 0.1;
      anima.forEach(({ m, tipo, y }, i) => {
        if (tipo === 'gira') {
          m.rotation.y = t * (i % 2 ? -0.5 : 0.7);
          return;
        }
        // o vapor sobe, cresce e some, uma baforada depois da outra
        const k = (t * 0.35 + i / anima.length) % 1;
        m.position.set(Math.sin(k * 5 + i) * 0.35, 1.9 + k * 5.5, 0);
        m.scale.setScalar(Math.max(0.01, Math.sin(Math.min(1, k * 1.15) * Math.PI) * (1.1 + k)));
      });
    }
  }

  return { atualizar };
}
