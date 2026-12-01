import * as THREE from 'three';
import { criarSorteio } from '../mundo.js';
import * as P from './pecas.js';
import { QUALIDADES } from './renderizador.js';

export const CEU = Object.freeze({
  dia: {
    topo: 0x4f9fea,
    horizonte: 0xcdebff,
    baixo: 0xb8e2f5,
    hemi: [0xe4f3ff, 0xb5a07e, 1.5],
    sol: [0xfff1dc, 2.7],
    solDir: [0.45, 0.82, -0.42],
    agua: 0x3bb3d3,
  },
  tarde: {
    topo: 0x6a8fd8,
    horizonte: 0xffd2a8,
    baixo: 0xf3c9a6,
    hemi: [0xffe6d0, 0x8a7a5a, 1.35],
    sol: [0xffd2a0, 2.5],
    solDir: [-0.75, 0.42, -0.2],
    agua: 0x3fa6c8,
  },
  noite: {
    topo: 0x081433,
    horizonte: 0x1f3768,
    baixo: 0x16284f,
    hemi: [0x5a74c8, 0x1a2238, 0.55],
    sol: [0xbcd0ff, 0.75],
    solDir: [-0.3, 0.75, 0.55],
    agua: 0x1d4f84,
  },
});

/**
 * Monta o domo do céu em degradê, a luz de hemisfério, o Sol com sombra e a névoa.
 */
export function criarCeu(cena, { hora = 'dia', qualidade = 'normal' } = {}) {
  const faixa = CEU[hora] ? hora : 'dia';
  const cfg = CEU[faixa];
  const q = QUALIDADES[qualidade] ?? QUALIDADES.normal;

  cena.fog = new THREE.Fog(cfg.horizonte, q.nevoa[0], q.nevoa[1]);

  const domo = new THREE.Mesh(
    new THREE.SphereGeometry(2600, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topo: { value: new THREE.Color(cfg.topo) },
        horizonte: { value: new THREE.Color(cfg.horizonte) },
        baixo: { value: new THREE.Color(cfg.baixo) },
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 topo; uniform vec3 horizonte; uniform vec3 baixo; varying vec3 vDir;
        void main(){ float h = vDir.y; vec3 c = h > 0.0 ? mix(horizonte, topo, pow(smoothstep(0.0, 0.55, h), 0.8)) : mix(horizonte, baixo, smoothstep(0.0, -0.2, h));
        gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  cena.add(domo);

  const hemi = new THREE.HemisphereLight(...cfg.hemi);
  cena.add(hemi);

  const sol = new THREE.DirectionalLight(...cfg.sol);
  sol.castShadow = q.sombra;
  const tamMapa = q.mapaSombra || 1024;
  sol.shadow.mapSize.set(tamMapa, tamMapa);
  sol.shadow.camera.left = -70;
  sol.shadow.camera.right = 70;
  sol.shadow.camera.top = 70;
  sol.shadow.camera.bottom = -70;
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 400;
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.4;
  cena.add(sol, sol.target);

  const dirSol = new THREE.Vector3(...cfg.solDir).normalize();

  const astro = new THREE.Mesh(
    new THREE.CircleGeometry(faixa === 'noite' ? 40 : 70, 32),
    new THREE.MeshBasicMaterial({
      color: faixa === 'noite' ? 0xf4f1dc : 0xfff6d8,
      fog: false,
      transparent: true,
      opacity: faixa === 'noite' ? 1 : 0.9,
    }),
  );
  astro.position.copy(dirSol).multiplyScalar(2300);
  astro.lookAt(0, 0, 0);
  cena.add(astro);

  // 34 nuvens em 3 InstancedMesh (um por formato)
  const instNuvens = [];
  {
    const sorteio = criarSorteio(4243);
    const matrizesPorFormato = [[], [], []];
    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpEsc = new THREE.Vector3();
    for (let i = 0; i < 34; i += 1) {
      const a = sorteio() * Math.PI * 2;
      const r = 150 + sorteio() * 650;
      const x = Math.cos(a) * r;
      const y = 95 + sorteio() * 60;
      const z = Math.sin(a) * r;
      const esc = 1.2 + sorteio() * 1.6;
      const m = new THREE.Matrix4().compose(
        tmpPos.set(x, y, z),
        tmpQuat,
        tmpEsc.set(esc, esc, esc),
      );
      matrizesPorFormato[i % 3].push(m);
    }
    const matNuvemNoite = P.mat(0x3a4a78, { flatShading: true, roughness: 1 });
    for (let f = 0; f < 3; f += 1) {
      const modelo = P.nuvem(f);
      if (faixa === 'noite') {
        modelo.traverse((o) => {
          if (o.isMesh) o.material = matNuvemNoite;
        });
      }
      const juntado = P.juntar(modelo);
      const mesh = juntado.children[0];
      const matrizes = matrizesPorFormato[f];
      const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, matrizes.length);
      for (let idx = 0; idx < matrizes.length; idx += 1) {
        inst.setMatrixAt(idx, matrizes[idx]);
      }
      inst.castShadow = false;
      inst.receiveShadow = false;
      inst.computeBoundingSphere();
      inst.userData.totalInstancias = matrizes.length;
      cena.add(inst);
      instNuvens.push(inst);
    }
  }

  function atualizarContagemNuvens(limiteTotal) {
    let restante = limiteTotal;
    for (let i = 0; i < instNuvens.length; i += 1) {
      const inst = instNuvens[i];
      const total = inst.userData.totalInstancias;
      const cota = i === instNuvens.length - 1 ? restante : Math.min(total, Math.ceil(limiteTotal / 3));
      inst.count = Math.min(total, Math.max(0, cota));
      restante -= inst.count;
    }
  }
  atualizarContagemNuvens(q.nuvens);

  function focarSombra(x, y, z) {
    sol.target.position.set(x, y, z);
    sol.position.set(x, y, z).addScaledVector(dirSol, 180);
  }

  function configurarSombraGeral() {
    sol.shadow.camera.left = -900;
    sol.shadow.camera.right = 900;
    sol.shadow.camera.top = 900;
    sol.shadow.camera.bottom = -900;
    sol.shadow.camera.far = 2400;
    sol.shadow.camera.updateProjectionMatrix();
    sol.position.copy(dirSol).multiplyScalar(1000);
    sol.target.position.set(0, 0, 0);
  }

  function aplicarNevoa(near, far) {
    cena.fog.near = near;
    cena.fog.far = far;
  }

  function aplicarQualidade(modo) {
    const qNovo = QUALIDADES[modo] ?? QUALIDADES.normal;
    cena.fog.near = qNovo.nevoa[0];
    cena.fog.far = qNovo.nevoa[1];
    sol.castShadow = qNovo.sombra;
    atualizarContagemNuvens(qNovo.nuvens);
    if (qNovo.mapaSombra) {
      sol.shadow.mapSize.set(qNovo.mapaSombra, qNovo.mapaSombra);
      if (sol.shadow.map) {
        sol.shadow.map.dispose();
        sol.shadow.map = null;
      }
    }
  }

  return {
    hora: faixa,
    cfg,
    sol,
    hemi,
    domo,
    astro,
    dirSol,
    focarSombra,
    configurarSombraGeral,
    aplicarNevoa,
    aplicarQualidade,
  };
}
