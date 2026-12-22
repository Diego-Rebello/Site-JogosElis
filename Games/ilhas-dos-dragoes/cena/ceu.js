import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { LUGARES, alturaDoTerreno, criarSorteio, noChao, todasAsIlhas } from '../mundo.js';
import { RAIO_COLUNA_CHUVA } from '../caderno.js';
import {
  direcaoDaLua, direcaoDoSol, faseDaLua, noiteDoRelogio, pesosDoCeu,
} from '../tempo.js';
import * as P from './pecas.js';
import { QUALIDADES } from './renderizador.js';

// `horizonte` também é a cor da névoa: é ela que faz o mar e as ilhas sumirem no céu sem degrau.
export const CEU = Object.freeze({
  amanhecer: {
    topo: 0x4264c4,
    horizonte: 0xffb795,
    baixo: 0xffb795,
    hemi: [0xffe8d8, 0x9b8868, 1.2],
    sol: [0xffcfb0, 1.9],
    solDir: [0.88, 0.35, -0.2],
  },
  dia: {
    topo: 0x1a72e6,
    horizonte: 0xc6e9ff,
    baixo: 0xc6e9ff,
    hemi: [0xe4f3ff, 0xb5a07e, 1.5],
    sol: [0xfff1dc, 2.7],
    solDir: [0.45, 0.82, -0.42],
  },
  tarde: {
    topo: 0x4a70ca,
    horizonte: 0xffbb84,
    baixo: 0xffbb84,
    hemi: [0xffe6d0, 0x8a7a5a, 1.35],
    sol: [0xffd2a0, 2.5],
    solDir: [-0.75, 0.42, -0.2],
  },
  noite: {
    topo: 0x050b22,
    horizonte: 0x14264e,
    baixo: 0x14264e,
    hemi: [0x5a74c8, 0x1a2238, 0.55],
    sol: [0xbcd0ff, 0.75],
    solDir: [-0.3, 0.75, 0.55],
  },
});

const KEYS_PALETA = ['amanhecer', 'dia', 'tarde', 'noite'];
const PRE_CORES = Object.fromEntries(
  KEYS_PALETA.map(k => [
    k,
    {
      topo: new THREE.Color(CEU[k].topo),
      horizonte: new THREE.Color(CEU[k].horizonte),
      baixo: new THREE.Color(CEU[k].baixo),
      hemiCeu: new THREE.Color(CEU[k].hemi[0]),
      hemiChao: new THREE.Color(CEU[k].hemi[1]),
      hemiInt: CEU[k].hemi[2],
      solCor: new THREE.Color(CEU[k].sol[0]),
      solInt: CEU[k].sol[1],
    },
  ]),
);

const ORIGEM = new THREE.Vector3(0, 0, 0);
const PARA_CIMA = new THREE.Vector3(0, 1, 0);
const matrizOlhar = new THREE.Matrix4();

/** Vira um astro para o meio da abóbada (que anda com a câmera), qualquer que seja o lugar dela. */
function virarParaOMeio(obj, alvo = ORIGEM) {
  matrizOlhar.lookAt(alvo, obj.position, PARA_CIMA);
  obj.quaternion.setFromRotationMatrix(matrizOlhar);
}

/** Junta os pontos repetidos e refaz as normais: a mesma bola de facetas fica fofa, sem triângulo a mais. */
function amaciar(geometria) {
  geometria.deleteAttribute('normal');
  const macia = mergeVertices(geometria, 0.01);
  macia.computeVertexNormals();
  return macia;
}

const BRILHO_NUVEM = 0.42;
const COR_NUVEM_DIA = new THREE.Color(0xffffff);
const COR_NUVEM_NOITE = new THREE.Color(0x3a4a78);

/**
 * Monta o domo do céu em degradê, a luz de hemisfério, o Sol com sombra, a Lua com fases,
 * as 1.600 estrelas, Cruzeiro do Sul, Três Marias, Vênus, vaga-lumes e a lanterna do ninho.
 */
export function criarCeu(cena, { hora = 'dia', qualidade = 'normal' } = {}) {
  let paletas = PRE_CORES;
  let nevoaDaFolha = null; // { dia: [perto, longe], noite: [perto, longe] } na folha 2; null na folha 1
  const faixa = CEU[hora] ? hora : 'dia';
  const cfg = CEU[faixa];
  const q = QUALIDADES[qualidade] ?? QUALIDADES.normal;

  cena.fog = new THREE.Fog(cfg.horizonte, q.nevoa[0], q.nevoa[1]);

  // Tudo o que fica “no infinito” (domo, Sol, Lua, estrelas, arco-íris) mora neste grupo, que anda
  // com a câmera: o arquipélago tem 1,5 km, e com o céu parado na origem o Sol, a Lua e o arco-íris
  // mudavam até 20° de lugar conforme a ilha.
  const abobada = new THREE.Group();
  abobada.name = 'abobada';
  cena.add(abobada);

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
        uSol: { value: new THREE.Vector3(...cfg.solDir) },
        uCorSol: { value: new THREE.Color(cfg.sol[0]) },
        uForcaSol: { value: faixa === 'noite' ? 0 : 1 },
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      // Só o sRGB no final, sem o tom: é assim que o three pinta a névoa, e as duas cores têm de ser iguais
      // no horizonte (antes o céu saía sem conversão nenhuma, e aparecia uma faixa dura).
      fragmentShader: `uniform vec3 topo; uniform vec3 horizonte; uniform vec3 baixo;
        uniform vec3 uSol; uniform vec3 uCorSol; uniform float uForcaSol; varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 c = d.y > 0.0 ? mix(horizonte, topo, pow(smoothstep(0.0, 0.58, d.y), 0.62)) : mix(horizonte, baixo, 1.0 - smoothstep(-0.2, 0.0, d.y));
          float s = max(0.0, dot(d, normalize(uSol)));
          c += uForcaSol * uCorSol * (pow(s, 700.0) * 0.9 + pow(s, 24.0) * 0.16 + pow(s, 5.0) * 0.07);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  abobada.add(domo);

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
  const dirLua = new THREE.Vector3(...CEU.noite.solDir).normalize();

  // Disco do Sol
  const astro = new THREE.Mesh(
    new THREE.CircleGeometry(70, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfff6d8,
      fog: false,
      transparent: true,
      opacity: faixa === 'noite' ? 0 : 0.9,
    }),
  );
  astro.position.copy(dirSol).multiplyScalar(2300);
  virarParaOMeio(astro);
  astro.visible = faixa !== 'noite';
  // O brilho em volta do Sol segue o disco, e não `dirSol`, que à noite vira a direção da Lua.
  domo.material.uniforms.uSol.value = astro.position;
  abobada.add(astro);

  // Disco da Lua com shader de fases (crescente iluminado À ESQUERDA como um "C" no sul)
  const astroLua = new THREE.Mesh(
    new THREE.CircleGeometry(40, 32),
    new THREE.ShaderMaterial({
      fog: false,
      transparent: true,
      uniforms: {
        uFase: { value: 2 }, // 0=nova, 1=crescente("C"), 2=cheia, 3=minguante
        uOpacidade: { value: faixa === 'noite' ? 1 : 0 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform float uFase;
        uniform float uOpacidade;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          float z = sqrt(1.0 - r2);
          vec3 n = vec3(p.x, p.y, z);
          float lit = 1.0;
          if (uFase < 0.5) {
            lit = 0.08;
          } else if (uFase < 1.5) {
            // Quarto crescente no hemisfério sul: lado ESQUERDO (-x) iluminado formando "C"
            // (metade do disco: “quarto” é a Lua com a metade acesa)
            vec3 lDir = vec3(-1.0, 0.0, 0.0);
            lit = mix(0.08, 1.0, smoothstep(-0.08, 0.14, dot(n, lDir)));
          } else if (uFase > 2.5) {
            // Quarto minguante: lado DIREITO (+x) iluminado
            vec3 lDir = vec3(1.0, 0.0, 0.0);
            lit = mix(0.08, 1.0, smoothstep(-0.08, 0.14, dot(n, lDir)));
          }
          vec3 corBase = vec3(0.957, 0.945, 0.863);
          gl_FragColor = vec4(corBase * lit, uOpacidade);
        }
      `,
    }),
  );
  astroLua.position.copy(dirLua).multiplyScalar(2300);
  virarParaOMeio(astroLua);
  astroLua.visible = faixa === 'noite';
  abobada.add(astroLua);

  // 34 nuvens em 3 InstancedMesh (material dedicado para escurecer à noite suavemente)
  const instNuvens = [];
  const matNuvem = new THREE.MeshStandardMaterial({
    color: faixa === 'noite' ? 0x3a4a78 : 0xffffff,
    roughness: 1,
    emissive: cfg.horizonte,
    emissiveIntensity: BRILHO_NUVEM + (faixa === 'noite' ? 0.5 : 0),
  });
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
    for (let f = 0; f < 3; f += 1) {
      const modelo = P.nuvem(f);
      const juntado = P.juntar(modelo);
      const mesh = juntado.children[0];
      const matrizes = matrizesPorFormato[f];
      const inst = new THREE.InstancedMesh(amaciar(mesh.geometry), matNuvem, matrizes.length);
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

  // ---------------- Elementos noturnos ----------------
  const sorteioNoite = criarSorteio(777);
  const posEstrelas = [];
  for (let i = 0; i < 1600; i += 1) {
    const az = sorteioNoite() * Math.PI * 2;
    const alt = Math.asin(0.08 + sorteioNoite() * 0.92);
    posEstrelas.push(
      Math.cos(alt) * Math.sin(az) * 2400,
      Math.sin(alt) * 2400,
      Math.cos(alt) * Math.cos(az) * 2400,
    );
  }
  const geoEstrelas = new THREE.BufferGeometry();
  geoEstrelas.setAttribute('position', new THREE.Float32BufferAttribute(posEstrelas, 3));
  const matEstrelas = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 2.2,
    sizeAttenuation: false,
    fog: false,
    transparent: true,
    opacity: faixa === 'noite' ? 1 : 0,
  });
  const pontosEstrelas = new THREE.Points(geoEstrelas, matEstrelas);
  pontosEstrelas.visible = faixa === 'noite';
  abobada.add(pontosEstrelas);

  // Cruzeiro do Sul (mesma posição/escala da referência cena.js)
  const cruz = new THREE.Group();
  const estrelasDaCruz = [[0, -1.0, 4.2], [0, 1.15, 3.6], [-0.62, 0.2, 3.4], [0.7, 0.32, 3.0], [0.32, -0.42, 2.2]];
  const matCruz = new THREE.MeshBasicMaterial({
    color: 0xfff8e0,
    fog: false,
    transparent: true,
    opacity: faixa === 'noite' ? 1 : 0,
  });
  for (const [x, y, r] of estrelasDaCruz) {
    const e = new THREE.Mesh(new THREE.CircleGeometry(r * 2.4, 12), matCruz);
    e.position.set(x * 80, y * 80, 0);
    cruz.add(e);
  }
  cruz.position.set(-260, Math.sin(0.44) * 2200, Math.cos(0.44) * 2200);
  cruz.lookAt(0, 0, 0);
  cruz.rotateZ(-0.35);
  cruz.visible = faixa === 'noite';
  abobada.add(cruz);
  const dirCruzeiro = cruz.position.clone().normalize();

  // Três Marias a leste (+x, 14° de altura)
  const tresMarias = new THREE.Group();
  const matMarias = new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    fog: false,
    transparent: true,
    opacity: faixa === 'noite' ? 1 : 0,
  });
  for (const [dx, dy] of [[-1, -0.6], [0, 0], [1, 0.6]]) {
    const e = new THREE.Mesh(new THREE.CircleGeometry(8.5, 12), matMarias);
    e.position.set(dx * 55, dy * 55, 0);
    tresMarias.add(e);
  }
  const rad14 = (14 * Math.PI) / 180;
  tresMarias.position.set(Math.cos(rad14) * 2200, Math.sin(rad14) * 2200, 0);
  tresMarias.lookAt(0, 0, 0);
  tresMarias.visible = faixa === 'noite';
  abobada.add(tresMarias);
  const dirTresMarias = tresMarias.position.clone().normalize();

  // Estrela-d'alva (Vênus) a oeste (-x, 8° de altura, forte entre 17h30 e 20h)
  const matVenus = new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
    fog: false,
    transparent: true,
    opacity: 0,
  });
  const venus = new THREE.Mesh(new THREE.CircleGeometry(14, 14), matVenus);
  const rad8 = (8 * Math.PI) / 180;
  venus.position.set(-Math.cos(rad8) * 2200, Math.sin(rad8) * 2200, -140);
  venus.lookAt(0, 0, 0);
  venus.visible = false;
  abobada.add(venus);
  const dirVenus = venus.position.clone().normalize();

  // Constelação desenhada pela Elis (Parte 4, 4J): EXATAMENTE 2 chamadas (1 Points + 1 LineSegments).
  const geoConsPts = new THREE.BufferGeometry();
  geoConsPts.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(7 * 3), 3));
  geoConsPts.setDrawRange(0, 0);
  const matConsPts = new THREE.PointsMaterial({
    color: 0xfff3b0,
    size: 11,
    sizeAttenuation: false,
    fog: false,
    transparent: true,
    opacity: faixa === 'noite' ? 1 : 0,
  });
  // Estrela redonda e com o meio mais claro: sem isto, o ponto é um quadrado.
  matConsPts.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_particle_fragment>', `#include <map_particle_fragment>
      float raioEstrela = length(gl_PointCoord - 0.5) * 2.0;
      if (raioEstrela > 1.0) discard;
      diffuseColor.a *= 1.0 - smoothstep(0.45, 1.0, raioEstrela);`);
  };
  const consPontos = new THREE.Points(geoConsPts, matConsPts);
  consPontos.visible = false;
  consPontos.frustumCulled = false;

  const geoConsLin = new THREE.BufferGeometry();
  geoConsLin.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12 * 6), 3));
  geoConsLin.setDrawRange(0, 0);
  const matConsLin = new THREE.LineBasicMaterial({
    color: 0xffe680,
    fog: false,
    transparent: true,
    opacity: faixa === 'noite' ? 0.9 : 0,
  });
  const consLinhas = new THREE.LineSegments(geoConsLin, matConsLin);
  consLinhas.visible = false;
  consLinhas.frustumCulled = false;
  abobada.add(consPontos, consLinhas);

  let temConstelacao = false;
  /** `{ pontos: 7 lugares, linhas: [[a, b]…] }`. Sem linhas, só as estrelas (a cena em que elas sobem). `null` apaga. */
  function atualizarConstelacao(dadosCeu) {
    if (!dadosCeu || !Array.isArray(dadosCeu.pontos) || dadosCeu.pontos.length !== 7) {
      temConstelacao = false;
      consPontos.visible = false;
      consLinhas.visible = false;
      geoConsPts.setDrawRange(0, 0);
      geoConsLin.setDrawRange(0, 0);
      return;
    }
    const arrPts = geoConsPts.attributes.position.array;
    for (let i = 0; i < 7; i += 1) {
      const p = dadosCeu.pontos[i];
      arrPts[i * 3] = p[0];
      arrPts[i * 3 + 1] = p[1];
      arrPts[i * 3 + 2] = p[2];
    }
    geoConsPts.attributes.position.needsUpdate = true;
    geoConsPts.setDrawRange(0, 7);

    const arrLin = geoConsLin.attributes.position.array;
    const nLin = Math.min(12, dadosCeu.linhas?.length ?? 0);
    for (let i = 0; i < nLin; i += 1) {
      const [a, b] = dadosCeu.linhas[i];
      const pa = dadosCeu.pontos[a];
      const pb = dadosCeu.pontos[b];
      arrLin.set([pa[0], pa[1], pa[2], pb[0], pb[1], pb[2]], i * 6);
    }
    geoConsLin.attributes.position.needsUpdate = true;
    geoConsLin.setDrawRange(0, nLin * 2);
    temConstelacao = true;
  }

  // Vaga-lumes na Ilha do Ninho
  const vlPos = [];
  for (let i = 0; i < 90; i += 1) {
    const x = -60 + sorteioNoite() * 130;
    const z = 200 + sorteioNoite() * 110;
    vlPos.push(x, alturaDoTerreno(x, z) + 1 + sorteioNoite() * 4, z);
  }
  const geoVagalumes = new THREE.BufferGeometry();
  geoVagalumes.setAttribute('position', new THREE.Float32BufferAttribute(vlPos, 3));
  const matVagalumes = new THREE.PointsMaterial({
    color: 0xfff27a,
    size: 4,
    sizeAttenuation: false,
    transparent: true,
    opacity: faixa === 'noite' ? 1 : 0,
  });
  const pontosVagalumes = new THREE.Points(geoVagalumes, matVagalumes);
  pontosVagalumes.visible = faixa === 'noite';
  cena.add(pontosVagalumes);

  // Lanterninha no Ninho
  const n = noChao(LUGARES.find(l => l.id === 'ninho'));
  const luzNinho = new THREE.PointLight(0xffb060, faixa === 'noite' ? 45 : 0, 22, 1.6);
  cena.add(luzNinho);
  /** Na festa a lanterninha vai para perto do amigo da vez (`angulo` em volta do Ninho). */
  function iluminarFesta(angulo = null) {
    const a = ((angulo ?? 45) * Math.PI) / 180;
    const r = angulo === null ? 4.2 : 18;
    const x = n.x + Math.cos(a) * r;
    const z = n.z + Math.sin(a) * r;
    luzNinho.position.set(x, alturaDoTerreno(x, z) + (angulo === null ? 4 : 7), z);
    luzNinho.color.set(angulo === null ? 0xffb060 : 0xfff0dc);
    if (angulo !== null) luzNinho.intensity = 170;
  }
  iluminarFesta();

  // ---------------- Clima (chuva e arco-íris) e estrela cadente (Etapa B3) ----------------
  const grupoChuva = new THREE.Group();
  grupoChuva.name = 'clima-chuva';
  grupoChuva.visible = false;
  const matNuvemChuva = new THREE.MeshStandardMaterial({
    color: 0x8592a5, emissive: 0x7688a3, emissiveIntensity: 0.6, roughness: 1,
  });
  const nuvensChuva = new THREE.Group();
  for (const [x, y, z, esc, semente] of [[0, 2, 0, 4.6, 0], [-20, 0, 9, 3.4, 1], [19, 1, -10, 3.6, 2], [3, -1, 20, 3, 3]]) {
    const n2 = P.nuvem(semente);
    n2.position.set(x, y, z);
    n2.scale.setScalar(esc);
    n2.traverse((o) => {
      if (o.isMesh) o.material = matNuvemChuva;
    });
    nuvensChuva.add(n2);
  }
  const nuvensJuntas = P.juntar(nuvensChuva);
  for (const o of nuvensJuntas.children) o.geometry = amaciar(o.geometry);
  grupoChuva.add(nuvensJuntas);

  // Pingos: risquinhos de 2 m que caem da nuvem até o chão de verdade embaixo de cada um. A conta do
  // chão é feita uma vez por dia de chuva (`assentarChuva`), e cada quadro só muda a altura.
  const GOTAS = 420;
  const VELOCIDADE_GOTA = 34;
  const gotas = [];
  const sorteioGota = criarSorteio(8421);
  for (let i = 0; i < GOTAS; i += 1) {
    const a = sorteioGota() * Math.PI * 2;
    const r = Math.sqrt(sorteioGota()) * RAIO_COLUNA_CHUVA;
    gotas.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, fase: sorteioGota(), queda: 60 });
  }
  const posGotas = new Float32Array(GOTAS * 6);
  const attrGotas = new THREE.BufferAttribute(posGotas, 3);
  attrGotas.setUsage(THREE.DynamicDrawUsage);
  const geoGotas = new THREE.BufferGeometry();
  geoGotas.setAttribute('position', attrGotas);
  const riscosChuva = new THREE.LineSegments(
    geoGotas,
    new THREE.LineBasicMaterial({ color: 0xc4e8ff, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  riscosChuva.frustumCulled = false;
  grupoChuva.add(riscosChuva);
  cena.add(grupoChuva);

  // Arco-íris (7 faixas curvadas, oposto ao Sol)
  const grupoArcoIris = new THREE.Group();
  grupoArcoIris.name = 'clima-arco-iris';
  grupoArcoIris.visible = false;
  const CORES_ARCO = [0xff5b5b, 0xffa042, 0xffe44d, 0x6ed45e, 0x4db8f0, 0x5c6ce6, 0xa86cf0];
  CORES_ARCO.forEach((cor, i) => {
    const r = 240 - i * 7.5;
    const matFaixa = new THREE.MeshBasicMaterial({
      color: cor,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 7.5, r, 48, 1, 0, Math.PI), matFaixa);
    grupoArcoIris.add(ring);
  });
  abobada.add(grupoArcoIris);

  // Estrela cadente
  const grupoCadente = new THREE.Group();
  grupoCadente.name = 'estrela-cadente';
  grupoCadente.visible = false;
  const matCadente = new THREE.MeshBasicMaterial({ color: 0xfff8c8, transparent: true, opacity: 0.95, fog: false });
  const cabecaCadente = new THREE.Mesh(new THREE.SphereGeometry(6, 8, 8), matCadente);
  // A cauda afina para trás: a ponta do cone fica do lado de onde a estrela veio.
  const rastroCadente = new THREE.Mesh(
    new THREE.ConeGeometry(4.5, 190, 6),
    new THREE.MeshBasicMaterial({ color: 0xffe885, transparent: true, opacity: 0.55, fog: false }),
  );
  rastroCadente.position.z = -95;
  rastroCadente.rotation.x = -Math.PI / 2;
  grupoCadente.add(cabecaCadente, rastroCadente);
  grupoCadente.scale.setScalar(2); // dura 2,4 s: precisa saltar aos olhos
  abobada.add(grupoCadente);

  const dirArcoIris = new THREE.Vector3(0, 0.3, 1).normalize();
  const dirEstrelaCadente = new THREE.Vector3(0, 0.4, 1).normalize();
  const posChuva = { x: 0, y: 80, z: 0 };
  const alvoArco = new THREE.Vector3();
  const alvoCadente = new THREE.Vector3();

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

  const corTmpTopo = new THREE.Color();
  const corTmpHor = new THREE.Color();
  const corTmpBaixo = new THREE.Color();
  const corTmpHemiCeu = new THREE.Color();
  const corTmpHemiChao = new THREE.Color();
  const corTmpSol = new THREE.Color();

  function acumularCor(dest, src, peso) {
    dest.r += src.r * peso;
    dest.g += src.g * peso;
    dest.b += src.b * peso;
  }

  /** Atualiza céu, luzes, Sol, Lua, estrelas, vaga-lumes e nuvens pela hora/dia do jogo. */
  function atualizarTempo(horaNum, dia = 1, { ehVistaFixa = false } = {}) {
    const h = ((horaNum % 24) + 24) % 24;
    const w = pesosDoCeu(h);
    const fatorNoite = w.noite;

    if (!ehVistaFixa) {
      corTmpTopo.setRGB(0, 0, 0);
      corTmpHor.setRGB(0, 0, 0);
      corTmpBaixo.setRGB(0, 0, 0);
      corTmpHemiCeu.setRGB(0, 0, 0);
      corTmpHemiChao.setRGB(0, 0, 0);
      corTmpSol.setRGB(0, 0, 0);
      let hemiInt = 0;
      let solInt = 0;

      for (const k of KEYS_PALETA) {
        const peso = w[k];
        if (!peso) continue;
        const p = paletas[k];
        acumularCor(corTmpTopo, p.topo, peso);
        acumularCor(corTmpHor, p.horizonte, peso);
        acumularCor(corTmpBaixo, p.baixo, peso);
        acumularCor(corTmpHemiCeu, p.hemiCeu, peso);
        acumularCor(corTmpHemiChao, p.hemiChao, peso);
        acumularCor(corTmpSol, p.solCor, peso);
        hemiInt += p.hemiInt * peso;
        solInt += p.solInt * peso;
      }

      domo.material.uniforms.topo.value.copy(corTmpTopo);
      domo.material.uniforms.horizonte.value.copy(corTmpHor);
      domo.material.uniforms.baixo.value.copy(corTmpBaixo);
      if (!submersoAtual) cena.fog.color.copy(corTmpHor);
      hemi.color.copy(corTmpHemiCeu);
      hemi.groundColor.copy(corTmpHemiChao);
      hemi.intensity = hemiInt;
      sol.color.copy(corTmpSol);
      sol.intensity = solInt;

      if (nevoaDaFolha) aplicarNevoaDaFolha(fatorNoite);

      // Posições de Sol e Lua
      const vSol = direcaoDoSol(h);
      const solAcima = h >= 6 && h <= 18;
      if (solAcima) {
        dirSol.set(vSol.x, Math.max(0.08, vSol.y), vSol.z).normalize();
      }
      astro.visible = solAcima;
      domo.material.uniforms.uForcaSol.value = solAcima ? Math.min(1, Math.max(0, vSol.y * 4)) : 0;
      domo.material.uniforms.uCorSol.value.copy(corTmpSol);
      if (solAcima) {
        astro.material.opacity = Math.min(0.95, Math.max(0, vSol.y * 4));
        astro.position.set(vSol.x, vSol.y, vSol.z).multiplyScalar(2300);
        virarParaOMeio(astro);
      }

      const vLua = direcaoDaLua(h);
      const luaAcima = h >= 18 || h <= 6;
      dirLua.set(vLua.x, Math.max(0.05, vLua.y), vLua.z).normalize();
      if (!solAcima) {
        dirSol.copy(dirLua);
      }
      const opLua = luaAcima ? Math.min(1, Math.max(fatorNoite, vLua.y * 2)) : 0;
      astroLua.visible = luaAcima && opLua > 0.02;
      astroLua.material.uniforms.uFase.value = faseDaLua(noiteDoRelogio({ dia, hora: h }));
      astroLua.material.uniforms.uOpacidade.value = opLua;
      astroLua.position.set(vLua.x, vLua.y, vLua.z).multiplyScalar(2300);
      virarParaOMeio(astroLua);

      // Nuvens escurecem à noite
      matNuvem.color.copy(COR_NUVEM_DIA).lerp(COR_NUVEM_NOITE, fatorNoite);
      matNuvem.emissive.copy(corTmpHor);
      matNuvem.emissiveIntensity = BRILHO_NUVEM + 0.5 * fatorNoite;

      // Estrelas, Cruzeiro, Três Marias, vaga-lumes e luz do Ninho
      const opEstrelas = Math.min(1, Math.max(0, (fatorNoite - 0.1) / 0.7));
      pontosEstrelas.visible = opEstrelas > 0.02;
      matEstrelas.opacity = opEstrelas;
      consPontos.visible = temConstelacao && opEstrelas > 0.02;
      consLinhas.visible = temConstelacao && opEstrelas > 0.02;
      matConsPts.opacity = opEstrelas;
      matConsLin.opacity = opEstrelas * 0.9;
      cruz.visible = opEstrelas > 0.02;
      matCruz.opacity = opEstrelas;
      tresMarias.visible = opEstrelas > 0.02;
      matMarias.opacity = opEstrelas;
      pontosVagalumes.visible = opEstrelas > 0.02;
      matVagalumes.opacity = opEstrelas;
      luzNinho.intensity = 45 * fatorNoite;

      // Vênus brilha ao entardecer e início da noite (17h30–20h30)
      const opVenus = h >= 17.5 && h <= 20.5
        ? Math.sin(((h - 17.5) / 3.0) * Math.PI)
        : 0;
      venus.visible = opVenus > 0.05;
      matVenus.opacity = opVenus;
    }

    return fatorNoite;
  }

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

  let submersoAtual = false;
  let nevoaNormal = [q.nevoa[0], q.nevoa[1]];
  const corSubmersa = new THREE.Color(0x1d6f93);
  const corAbisso = new THREE.Color(0x051428);
  const corSubmersaTemp = new THREE.Color();
  let profSubmersa = 0;

  /**
   * `profundidade` só vem no Buraco Azul (folha 2): a água fecha de 60 m na superfície para 45 m na caverna e 30 m no
   * fundo, e escurece (seção 3.7). No resto do mar, e na folha 1 inteira, a água é a de sempre.
   */
  function definirSubmerso(submerso, profundidade = 0) {
    if (submerso) {
      const prof = Math.max(0, Number(profundidade) || 0);
      if (submersoAtual && prof === profSubmersa) return;
      profSubmersa = prof;
      abobada.visible = false;
      const t = Math.min(1, Math.max(0, (prof - 10) / 50));
      corSubmersaTemp.copy(corSubmersa).lerp(corAbisso, t);
      cena.background = corSubmersaTemp;
      cena.fog.color.copy(corSubmersaTemp);
      cena.fog.near = 5 - t * 2;
      cena.fog.far = prof <= 26 ? 60 - (prof / 26) * 15 : Math.max(30, 45 - ((prof - 26) / 34) * 15);
      submersoAtual = true;
    } else if (submersoAtual) {
      submersoAtual = false;
      abobada.visible = true;
      cena.background = null;
      cena.fog.color.copy(domo.material.uniforms.horizonte.value);
      cena.fog.near = nevoaNormal[0];
      cena.fog.far = nevoaNormal[1];
    }
  }

  function aplicarNevoaDaFolha(fatorNoite) {
    const { dia: deDia, noite: deNoite } = nevoaDaFolha;
    aplicarNevoa(
      THREE.MathUtils.lerp(deDia[0], deNoite[0], fatorNoite),
      THREE.MathUtils.lerp(deDia[1], deNoite[1], fatorNoite),
    );
  }

  /** Atualiza suavemente o alcance da névoa da folha 2 (ex.: 430 → 650 m em 4 s ao acender um farol). */
  function definirNevoaDaFolha(near, far) {
    if (!nevoaDaFolha) return;
    // Quem chama já conta com a hora (`nevoaAlvoFolha2`): descontar a noite aqui também encurtava a névoa a cada quadro.
    nevoaDaFolha = { dia: [near, far], noite: [near, far] };
    aplicarNevoa(near, far);
  }

  /**
   * Troca o céu para o de outra folha do mapa, antes de montar o resto da cena: as cores, a névoa (a mesma
   * em todas as qualidades) e o lugar das nuvens. Vaga-lumes, lanterna do Ninho e chuva ficam na folha 1.
   * O amanhecer e a tarde guardam um pouco da cor de sempre por baixo da névoa.
   */
  function vestirFolha({ x, z, nevoa, ceu: cores }) {
    const comNevoa = (k, { topo, horizonte }, quanto) => {
      const p = PRE_CORES[k];
      const cor = p.horizonte.clone().lerp(new THREE.Color(horizonte), quanto);
      return { ...p, topo: p.topo.clone().lerp(new THREE.Color(topo), quanto), horizonte: cor, baixo: cor };
    };
    paletas = {
      amanhecer: comNevoa('amanhecer', cores.dia, 0.65),
      dia: comNevoa('dia', cores.dia, 1),
      tarde: comNevoa('tarde', cores.dia, 0.65),
      noite: comNevoa('noite', cores.noite, 1),
    };
    nevoaDaFolha = nevoa;
    for (const inst of instNuvens) inst.position.set(x, 0, z);
    cena.remove(pontosVagalumes, luzNinho, grupoChuva);
    atualizarTempo(faixa === 'noite' ? 22 : 9);
  }

  let nevoaTempGuardada = null;
  function pintarNevoaTemporaria(cor, [near, far], { alto = null } = {}) {
    if (!nevoaTempGuardada) {
      nevoaTempGuardada = {
        corFog: cena.fog.color.clone(),
        near: cena.fog.near,
        far: cena.fog.far,
        topo: domo.material.uniforms.topo.value.clone(),
        horizonte: domo.material.uniforms.horizonte.value.clone(),
        baixo: domo.material.uniforms.baixo.value.clone(),
      };
    }
    cena.fog.color.set(cor);
    cena.fog.near = near;
    cena.fog.far = far;
    domo.material.uniforms.horizonte.value.set(cor);
    domo.material.uniforms.baixo.value.set(cor);
    if (alto !== null) domo.material.uniforms.topo.value.set(alto);
  }

  function restaurarNevoaTemporaria() {
    if (!nevoaTempGuardada) return;
    cena.fog.color.copy(nevoaTempGuardada.corFog);
    cena.fog.near = nevoaTempGuardada.near;
    cena.fog.far = nevoaTempGuardada.far;
    domo.material.uniforms.topo.value.copy(nevoaTempGuardada.topo);
    domo.material.uniforms.horizonte.value.copy(nevoaTempGuardada.horizonte);
    domo.material.uniforms.baixo.value.copy(nevoaTempGuardada.baixo);
    nevoaTempGuardada = null;
  }

  function aplicarNevoa(near, far) {
    nevoaNormal = [near, far];
    if (!submersoAtual && !nevoaTempGuardada) {
      cena.fog.near = near;
      cena.fog.far = far;
    }
  }

  function aplicarQualidade(modo) {
    const qNovo = QUALIDADES[modo] ?? QUALIDADES.normal;
    // Na folha 2 a névoa é da história: trocar de qualidade não pode trazer a da folha 1 de volta.
    if (!nevoaDaFolha) aplicarNevoa(qNovo.nevoa[0], qNovo.nevoa[1]);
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

  /** Leva a abóbada do céu para cima da câmera (só o jogo chama; as vistas fixas não). */
  function seguirCamera(pos) {
    abobada.position.set(pos.x, 0, pos.z);
  }

  let chuvaAssentadaEm = null;
  /** Põe a nuvem em cima da ilha sorteada e mede até onde cada pingo cai. */
  function assentarChuva(ilha) {
    if (chuvaAssentadaEm === ilha.id) return;
    chuvaAssentadaEm = ilha.id;
    const topo = Number.isFinite(ilha.altura) ? ilha.altura : 52;
    posChuva.x = ilha.x;
    posChuva.y = topo + 38;
    posChuva.z = ilha.z;
    grupoChuva.position.set(posChuva.x, posChuva.y, posChuva.z);
    for (const g of gotas) {
      const chao = Math.max(0, alturaDoTerreno(ilha.x + g.x, ilha.z + g.z));
      g.queda = Math.max(10, posChuva.y - chao);
    }
  }

  function atualizarClima(clima, estrelaCadente, t = 0) {
    const ilhaChuva = clima?.chovendo ? todasAsIlhas().find(i => i.id === clima.ilhaChuva) : null;
    const ativoChuva = Boolean(ilhaChuva);
    if (ilhaChuva) {
      assentarChuva(ilhaChuva);
      for (let i = 0; i < GOTAS; i += 1) {
        const g = gotas[i];
        const y = -((t * VELOCIDADE_GOTA + g.fase * g.queda) % g.queda);
        posGotas.set([g.x, y, g.z, g.x, Math.max(-g.queda, y - 2), g.z], i * 6);
      }
      attrGotas.needsUpdate = true;
    }
    grupoChuva.visible = ativoChuva && !submersoAtual;

    const ativoArco = Boolean(clima?.arcoIris);
    grupoArcoIris.visible = ativoArco;
    if (ativoArco) {
      // Sempre do lado contrário ao do Sol, visto de onde ela estiver.
      let ox = -dirSol.x;
      let oz = -dirSol.z;
      const magH = Math.hypot(ox, oz) || 1;
      ox /= magH;
      oz /= magH;
      const entra = Math.min(1, (clima.progressoArcoIris ?? 0.5) * 8, (1 - (clima.progressoArcoIris ?? 0.5)) * 8);
      for (const faixaArco of grupoArcoIris.children) faixaArco.material.opacity = 0.52 * Math.max(0.05, entra);
      grupoArcoIris.position.set(ox * 520, -30, oz * 520);
      virarParaOMeio(grupoArcoIris, alvoArco.set(0, -30, 0));
      dirArcoIris.set(ox * 520, 110, oz * 520).normalize();
    }

    const ativaCadente = Boolean(estrelaCadente?.ativa);
    grupoCadente.visible = ativaCadente;
    if (ativaCadente) {
      const p = estrelaCadente.progresso ?? 0;
      const az = (estrelaCadente.azimute ?? 0) + (p - 0.5) * 0.45;
      const alt = Math.max(0.12, (estrelaCadente.elevacao ?? 0.45) - (p - 0.5) * 0.25);
      const distC = 2100;
      const px = Math.cos(alt) * Math.sin(az) * distC;
      const py = Math.sin(alt) * distC;
      const pz = Math.cos(alt) * Math.cos(az) * distC;
      grupoCadente.position.set(px, py, pz);
      const azProx = az + 0.08;
      const altProx = Math.max(0.08, alt - 0.05);
      virarParaOMeio(grupoCadente, alvoCadente.set(
        Math.cos(altProx) * Math.sin(azProx) * distC,
        Math.sin(altProx) * distC,
        Math.cos(altProx) * Math.cos(azProx) * distC,
      ));
      dirEstrelaCadente.set(px, py, pz).normalize();
    }

    return {
      posChuva: ativoChuva ? posChuva : null,
      dirArcoIris: ativoArco ? dirArcoIris : null,
      dirEstrelaCadente: ativaCadente ? dirEstrelaCadente : null,
    };
  }

  return {
    hora: faixa,
    cfg,
    sol,
    hemi,
    domo,
    astro,
    astroLua,
    dirSol,
    dirLua,
    dirCruzeiro,
    dirTresMarias,
    dirVenus,
    dirArcoIris,
    dirEstrelaCadente,
    posChuva,
    atualizarTempo,
    atualizarClima,
    atualizarConstelacao,
    seguirCamera,
    focarSombra,
    iluminarFesta,
    configurarSombraGeral,
    aplicarNevoa,
    pintarNevoaTemporaria,
    restaurarNevoaTemporaria,
    vestirFolha,
    definirNevoaDaFolha,
    definirSubmerso,
    get submerso() {
      return submersoAtual;
    },
    aplicarQualidade,
  };
}
