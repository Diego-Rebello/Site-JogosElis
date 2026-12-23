import * as THREE from 'three';
import {
  alcanceBrilho,
  entradasComBrilho,
  pontoMaisProximo,
} from '../caderno.js';
import { ESTRELAS_DO_MUNDO } from '../estrelas.js';
import { folhaDe } from '../folhas.js';
import { alturaDoTerreno } from '../mundo.js';
import { alvosFaroProximos } from '../poderes.js';
import { PEROLAS_LAGOA, POLEIROS_SANTUARIO } from '../amigos.js';
import { momentoDoFestival } from '../jogo.js';
import { pontaDaAsa } from './enfeites.js';
import * as P from './pecas.js';
import { alturaDaMalha } from './rios.js';

const MAX_BRILHOS = 128;
const MAX_PEGADAS_FARO = 32;
const PARTICULAS_CRESCER = 36;

/** Pegada de dragão deitada no chão: a almofada e três dedos, que apontam para +z. */
function geometriaDaPegada() {
  const bola = (x, z, rx, rz) => {
    const forma = new THREE.Shape();
    forma.absellipse(x, z, rx, rz, 0, Math.PI * 2);
    return forma;
  };
  const geo = new THREE.ShapeGeometry([
    bola(0, -0.14, 0.36, 0.3), bola(-0.36, 0.34, 0.13, 0.2), bola(0, 0.46, 0.14, 0.23), bola(0.36, 0.34, 0.13, 0.2),
  ], 5);
  geo.rotateX(Math.PI / 2); // o “para cima” do desenho vira +z
  return geo;
}

/**
 * Gerencia efeitos visuais leves da cena:
 * - brilhos ✨ (um único THREE.Points que pisca para entradas ainda não descobertas)
 * - brilho dourado de crescimento por 3 s em volta do dragão
 */
export function criarEfeitos(cena, { folha = 1 } = {}) {
  // -------- Brilhos ✨ (um único THREE.Points) --------
  const posBrilhos = new Float32Array(MAX_BRILHOS * 3);
  const faseBrilhos = new Float32Array(MAX_BRILHOS);
  for (let i = 0; i < MAX_BRILHOS; i += 1) {
    faseBrilhos[i] = i * 1.37;
  }

  const geoBrilhos = new THREE.BufferGeometry();
  const attrPos = new THREE.BufferAttribute(posBrilhos, 3);
  attrPos.setUsage(THREE.DynamicDrawUsage);
  const attrFase = new THREE.BufferAttribute(faseBrilhos, 1);
  geoBrilhos.setAttribute('position', attrPos);
  geoBrilhos.setAttribute('aFase', attrFase);
  geoBrilhos.setDrawRange(0, 0);

  const matBrilhos = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTempo: { value: 0 },
    },
    vertexShader: `
      attribute float aFase;
      uniform float uTempo;
      varying float vPisca;
      void main() {
        vec3 p = position;
        p.y += sin(uTempo * 2.4 + aFase) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float pulse = 0.55 + 0.45 * sin(uTempo * 4.2 + aFase);
        vPisca = pulse;
        float dist = max(6.0, -mv.z);
        gl_PointSize = clamp((380.0 / dist) * (0.85 + 0.35 * pulse), 10.0, 42.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vPisca;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        // Estrela de 4 pontas + miolo macio
        float cruz = max(exp(-abs(uv.x) * 16.0) * exp(-abs(uv.y) * 5.0),
                         exp(-abs(uv.y) * 16.0) * exp(-abs(uv.x) * 5.0));
        float miolo = smoothstep(0.45, 0.0, d);
        float alpha = clamp(miolo * 0.75 + cruz * 0.9, 0.0, 1.0) * vPisca;
        vec3 cor = mix(vec3(1.0, 0.86, 0.35), vec3(1.0, 0.99, 0.9), clamp(cruz + miolo * 0.5, 0.0, 1.0));
        gl_FragColor = vec4(cor, alpha);
      }
    `,
  });

  const pontosBrilhos = new THREE.Points(geoBrilhos, matBrilhos);
  pontosBrilhos.frustumCulled = false;
  cena.add(pontosBrilhos);

  // -------- Efeito de crescimento (3 s) --------
  const posCrescer = new Float32Array(PARTICULAS_CRESCER * 3);
  const geoCrescer = new THREE.BufferGeometry();
  const attrCrescer = new THREE.BufferAttribute(posCrescer, 3);
  attrCrescer.setUsage(THREE.DynamicDrawUsage);
  geoCrescer.setAttribute('position', attrCrescer);

  // Pontinhos redondos e macios (o PointsMaterial puro desenhava quadrados brancos).
  const matCrescer = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      opacity: { value: 0.9 },
    },
    vertexShader: `
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(260.0 / max(4.0, -mv.z), 8.0, 30.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float opacity;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(mix(vec3(1.0, 0.82, 0.3), vec3(1.0, 0.98, 0.85), a), a * opacity);
      }
    `,
  });

  const pontosCrescer = new THREE.Points(geoCrescer, matCrescer);
  pontosCrescer.visible = false;
  pontosCrescer.frustumCulled = false;
  cena.add(pontosCrescer);

  // -------- Coluna de luz do alfinete (visível a 1 km) --------
  const matAlfinete = new THREE.MeshBasicMaterial({
    color: 0x6ef7ff,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const geoAlfinete = new THREE.CylinderGeometry(1.1, 1.8, 220, 12, 1, true);
  geoAlfinete.translate(0, 110, 0);
  const luzAlfinete = new THREE.Mesh(geoAlfinete, matAlfinete);
  luzAlfinete.visible = false;
  cena.add(luzAlfinete);

  // -------- Seta/fita guia do Passeio (20 m saindo do dragão, some a < 30 m do alvo) --------
  const matFita = new THREE.MeshBasicMaterial({
    color: 0xffe46b,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const geoFita = new THREE.PlaneGeometry(1.1, 20, 1, 10);
  geoFita.rotateX(-Math.PI / 2);
  geoFita.translate(0, 0, -10); // pivô na origem, ponta em -Z local (lookAt aponta +Z, ajustado abaixo)
  const fitaGuia = new THREE.Mesh(geoFita, matFita);
  fitaGuia.visible = false;
  cena.add(fitaGuia);

  const vOrigemFita = new THREE.Vector3();
  const vAlvoFita = new THREE.Vector3();

  // -------- As 100 estrelas douradas (1 único InstancedMesh, 1 chamada de desenho) --------
  const estrelaBruta = P.estrelaDoCeu();
  const meshEstrelaBase = estrelaBruta.children[0];
  const instEstrelas = new THREE.InstancedMesh(
    meshEstrelaBase.geometry,
    meshEstrelaBase.material,
    ESTRELAS_DO_MUNDO.length,
  );
  instEstrelas.name = 'estrelas-do-ceu';
  instEstrelas.castShadow = false;
  instEstrelas.receiveShadow = false;
  instEstrelas.frustumCulled = false;
  if (folha === 1) cena.add(instEstrelas); // as 100 estrelas moram na folha 1

  const matrizEstrela = new THREE.Matrix4();
  const posEstrelaV = new THREE.Vector3();
  const peitoV = new THREE.Vector3();
  const quatEstrela = new THREE.Quaternion();
  const eixoY = new THREE.Vector3(0, 1, 0);
  const escEstrela = new THREE.Vector3();
  const ESCALA_ZERO = new THREE.Vector3(0, 0, 0);

  // A estrela pega voa até o dragão e some nele, em vez de sumir no lugar: com o alcance das asas,
  // ela pode estar a uns metros dele.
  const TEMPO_DA_ESTRELA = 0.35;
  const estrelasVoando = new Map();

  function puxarEstrela(indice) {
    estrelasVoando.set(indice, 0);
  }

  // -------- Rastro de brilho nas asas (enfeite 'rastro-asas') --------
  // Cada ponta de asa vai soltando brilhos que ficam parados no ar e somem em 1,6 s.
  const RASTRO_MAX = 96;
  const RASTRO_VIDA = 1.6;
  const posRastro = new Float32Array(RASTRO_MAX * 3);
  const nasceuRastro = new Float32Array(RASTRO_MAX).fill(-100);
  const geoRastro = new THREE.BufferGeometry();
  const attrRastro = new THREE.BufferAttribute(posRastro, 3).setUsage(THREE.DynamicDrawUsage);
  const attrNasceu = new THREE.BufferAttribute(nasceuRastro, 1).setUsage(THREE.DynamicDrawUsage);
  geoRastro.setAttribute('position', attrRastro);
  geoRastro.setAttribute('aNasceu', attrNasceu);
  const matRastro = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTempo: { value: 0 }, uVida: { value: RASTRO_VIDA } },
    vertexShader: `
      attribute float aNasceu;
      uniform float uTempo;
      uniform float uVida;
      varying float vResta;
      varying float vLado;
      void main() {
        vResta = clamp(1.0 - (uTempo - aNasceu) / uVida, 0.0, 1.0);
        vLado = mod(float(gl_VertexID), 4.0) < 2.0 ? 0.0 : 1.0;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = vResta <= 0.0 ? 0.0 : clamp(300.0 / max(3.0, -mv.z), 6.0, 34.0) * (0.35 + 0.65 * vResta);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vResta;
      varying float vLado;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5 || vResta <= 0.0) discard;
        vec3 cor = mix(vec3(1.0, 0.82, 0.32), vec3(0.45, 0.93, 1.0), vLado);
        gl_FragColor = vec4(cor, smoothstep(0.5, 0.0, d) * vResta);
      }
    `,
  });
  const pontosRastro = new THREE.Points(geoRastro, matRastro);
  pontosRastro.visible = false;
  pontosRastro.frustumCulled = false;
  cena.add(pontosRastro);
  let proximoRastro = 0;
  let ultimoRastro = -1;
  const pontaV = new THREE.Vector3();

  // -------- Pegadas brilhantes do Faro (1 InstancedMesh, a cada 2 m até 60 m) --------
  const geoPegada = geometriaDaPegada();
  const matPegada = new THREE.MeshBasicMaterial({
    color: 0xfff3a0, // creme-dourado: o verde-claro sumia na grama
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const instPegadas = new THREE.InstancedMesh(geoPegada, matPegada, MAX_PEGADAS_FARO);
  instPegadas.name = 'pegadas-faro';
  instPegadas.count = 0;
  instPegadas.frustumCulled = false;
  cena.add(instPegadas);
  const matPegadaInst = new THREE.Matrix4();
  const posPegadaV = new THREE.Vector3();
  const quatPegada = new THREE.Quaternion();
  const normalPegada = new THREE.Vector3();
  const frentePegada = new THREE.Vector3();
  const ladoPegada = new THREE.Vector3();
  const basePegada = new THREE.Matrix4();
  const chaoDesenhado = (x, z) => Math.max(0, alturaDaMalha(alturaDoTerreno, x, z));
  const escPegada = new THREE.Vector3();

  // Onde estão as pegadas agora (do dragão até a última), para o capim abrir caminho (relva.js).
  let trilhaFaro = null;

  function atualizarPegadasFaro(t, estado, contexto) {
    trilhaFaro = null;
    const alvos = alvosFaroProximos(estado, estado.posicao, contexto);
    if (alvos.length === 0) {
      instPegadas.count = 0;
      return;
    }
    const alvo = alvos[0];
    const ref = estado.posicao;
    const dx = alvo.x - ref.x;
    const dz = alvo.z - ref.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.2) {
      instPegadas.count = 0;
      return;
    }
    const nx = dx / dist;
    const nz = dz / dist;
    const lx = -nz;
    const lz = nx;

    const qtd = Math.min(MAX_PEGADAS_FARO, Math.floor((dist - 1) / 2));
    for (let i = 0; i < qtd; i += 1) {
      const passoDist = 2 + i * 2;
      const lado = i % 2 === 0 ? 0.36 : -0.36;
      const px = ref.x + nx * passoDist + lx * lado;
      const pz = ref.z + nz * passoDist + lz * lado;
      const py = chaoDesenhado(px, pz) + 0.14;
      // deitada na ladeira, com os dedos apontando para o alvo
      normalPegada.set(
        chaoDesenhado(px - 0.6, pz) - chaoDesenhado(px + 0.6, pz),
        1.2,
        chaoDesenhado(px, pz - 0.6) - chaoDesenhado(px, pz + 0.6),
      ).normalize();
      ladoPegada.crossVectors(normalPegada, frentePegada.set(nx, 0, nz)).normalize();
      frentePegada.crossVectors(ladoPegada, normalPegada);
      quatPegada.setFromRotationMatrix(basePegada.makeBasis(ladoPegada, normalPegada, frentePegada));
      const pulso = 0.78 + Math.sin(t * 5 - i * 0.7) * 0.25;
      posPegadaV.set(px, py, pz);
      escPegada.setScalar(pulso);
      matPegadaInst.compose(posPegadaV, quatPegada, escPegada);
      instPegadas.setMatrixAt(i, matPegadaInst);
    }
    instPegadas.count = qtd;
    instPegadas.visible = qtd > 0;
    if (qtd > 0) {
      const ultima = 2 + (qtd - 1) * 2;
      trilhaFaro = { ax: ref.x, az: ref.z, bx: ref.x + nx * ultima, bz: ref.z + nz * ultima };
    }
    instPegadas.instanceMatrix.needsUpdate = true;
    matPegada.opacity = 0.84 + Math.sin(t * 4) * 0.12;
  }

  // -------- Brasa emprestada flutuando sobre a cabeça do dragão (1.10.2, C2) --------
  const grupoBrasaEmprestada = P.juntar(P.fogo(0.32));
  grupoBrasaEmprestada.name = 'brasa-emprestada';
  grupoBrasaEmprestada.visible = false;
  cena.add(grupoBrasaEmprestada);

  // -------- Partículas de sopro (brasa / gelo) em 1 único THREE.Points --------
  /** A baforada de cada poder; as que não são sopro aparecem nas brincadeiras e no Festival (1.14). */
  const CORES_SOPRO = {
    faro: [0x2f9e3a, 0xc9f58a],
    brasa: [0xff5a10, 0xffe169],
    gelo: [0x4bc8ff, 0xf0fbff],
    mergulho: [0x0f7fd6, 0xa8f4ff],
    canto: [0xd05cff, 0xffd9ff],
    rajada: [0x9fc4dc, 0xffffff],
    lua: [0x7a5cff, 0xf3eaff],
  };
  // É um jato: as chamas vão saindo da boca por SOPRO_JATO segundos e cada uma vive SOPRO_VIDA. No
  // sopro dela, todas andam junto com o dragão: antes elas saíam a 8–18 m/s e ele, a 20–48 m/s,
  // passava na frente do próprio fogo.
  const SOPRO_MAX = 110;
  const SOPRO_JATO = 0.5;
  const SOPRO_VIDA = 0.5;
  const posSopro = new Float32Array(SOPRO_MAX * 3);
  const idadeSopro = new Float32Array(SOPRO_MAX).fill(1);
  const velSopro = Array.from({ length: SOPRO_MAX }, () => new THREE.Vector3());
  const geoSopro = new THREE.BufferGeometry();
  const attrSopro = new THREE.BufferAttribute(posSopro, 3).setUsage(THREE.DynamicDrawUsage);
  const attrIdadeSopro = new THREE.BufferAttribute(idadeSopro, 1).setUsage(THREE.DynamicDrawUsage);
  geoSopro.setAttribute('position', attrSopro);
  geoSopro.setAttribute('aIdade', attrIdadeSopro);
  const matSopro = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // soma a luz mas também cobre um pouco o fundo: só somando, o fogo sumia contra o céu claro
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      uCorA: { value: new THREE.Color(0xff5a10) },
      uCorB: { value: new THREE.Color(0xffe169) },
      uAltura: { value: 768 },
      uTamanho: { value: 1 },
    },
    vertexShader: `
      attribute float aIdade;
      uniform float uAltura;
      uniform float uTamanho;
      varying float vIdade;
      void main() {
        vIdade = aIdade;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float metros = uTamanho * mix(0.5, 2.7, aIdade);
        gl_PointSize = aIdade >= 1.0 ? 0.0 : clamp(metros * uAltura * projectionMatrix[1][1] * 0.5 / max(1.0, -mv.z), 3.0, 130.0);
        gl_Position = aIdade >= 1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uCorA;
      uniform vec3 uCorB;
      varying float vIdade;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5)) * 2.0;
        if (d > 1.0) discard;
        float miolo = smoothstep(1.0, 0.0, d);
        float a = miolo * (1.0 - vIdade) * 0.8;
        vec3 cor = mix(uCorA, uCorB, clamp(miolo * 1.1 - vIdade * 0.8, 0.0, 1.0));
        gl_FragColor = vec4(linearToOutputTexel(vec4(cor, 1.0)).rgb * a, a * 0.6);
      }
    `,
  });
  const pontosSopro = new THREE.Points(geoSopro, matSopro);
  pontosSopro.name = 'sopro';
  pontosSopro.visible = false;
  pontosSopro.frustumCulled = false;
  const tamanhoDaTela = new THREE.Vector2();
  pontosSopro.onBeforeRender = (renderer) => {
    matSopro.uniforms.uAltura.value = renderer.getDrawingBufferSize(tamanhoDaTela).y;
  };
  cena.add(pontosSopro);

  const jato = {
    resta: 0, sobra: 0, proxima: 0, doJogador: false, origem: new THREE.Vector3(), dir: new THREE.Vector3(),
  };
  const ultimaPosSopro = new THREE.Vector3();
  let temUltimaPosSopro = false;
  const bocaV = new THREE.Vector3();

  /** Com `doJogador`, o jato sai da boca do dragão dela e acompanha o voo até o fim. */
  function dispararSopro(poder, origem, dir, { doJogador = false } = {}) {
    if (!origem || !dir) return;
    const [corA, corB] = CORES_SOPRO[poder] ?? CORES_SOPRO.brasa;
    matSopro.uniforms.uCorA.value.setHex(corA);
    matSopro.uniforms.uCorB.value.setHex(corB);
    jato.resta = SOPRO_JATO;
    jato.doJogador = doJogador;
    jato.origem.copy(origem);
    jato.dir.copy(dir).normalize();
    pontosSopro.visible = true;
  }

  function soltarChama(velocidade, atraso) {
    const i = jato.proxima;
    jato.proxima = (i + 1) % SOPRO_MAX;
    // quanto mais rápido ele voa, mais comprido e fino é o jato
    const rapido = Math.min(1, velocidade / 48);
    const abre = 0.3 * (1 - 0.4 * rapido);
    const vel = (17 + ((i * 7) % 11) * 1.1) * (1 + 0.4 * rapido);
    const v = velSopro[i].set(
      jato.dir.x + (((i * 73) % 100) / 50 - 1) * abre,
      jato.dir.y + (((i * 37) % 100) / 50 - 1) * abre * 0.7,
      jato.dir.z + (((i * 97) % 100) / 50 - 1) * abre,
    ).multiplyScalar(vel);
    posSopro[i * 3] = jato.origem.x + v.x * atraso;
    posSopro[i * 3 + 1] = jato.origem.y + v.y * atraso;
    posSopro[i * 3 + 2] = jato.origem.z + v.z * atraso;
    idadeSopro[i] = atraso / SOPRO_VIDA;
  }

  /** Aponta o jato para onde o dragão olha agora, saindo da boca dele. */
  function mirarJato(p, dragao) {
    const rad = ((p.direcao ?? 0) * Math.PI) / 180;
    const { y } = jato.dir;
    jato.dir.set(Math.sin(rad), 0, -Math.cos(rad)).multiplyScalar(Math.sqrt(1 - y * y));
    jato.dir.y = y;
    const boca = dragao?.partes?.boca;
    if (boca) jato.origem.copy(boca.getWorldPosition(bocaV));
    else jato.origem.set(p.x + jato.dir.x * 1.4, p.y + 1.4, p.z + jato.dir.z * 1.4);
  }

  function atualizarSopro(t, dt, estado, contexto) {
    const brasaEmprestada = Boolean(estado.amigos?.brasa?.dados?.brasaEmprestada);
    if (brasaEmprestada && estado.etapa === 'jogando') {
      const ref = estado.posicao;
      const esc = contexto.dragao?.parametros?.P?.escala ?? 1.065;
      grupoBrasaEmprestada.visible = true;
      grupoBrasaEmprestada.position.set(
        ref.x,
        ref.y + 2.2 * esc + Math.sin(t * 4) * 0.14,
        ref.z,
      );
      grupoBrasaEmprestada.rotation.y = t * 2.2;
    } else {
      grupoBrasaEmprestada.visible = false;
    }

    const p = estado.posicao;
    const andouX = temUltimaPosSopro ? p.x - ultimaPosSopro.x : 0;
    const andouY = temUltimaPosSopro ? p.y - ultimaPosSopro.y : 0;
    const andouZ = temUltimaPosSopro ? p.z - ultimaPosSopro.z : 0;
    ultimaPosSopro.set(p.x, p.y, p.z);
    temUltimaPosSopro = true;
    if (!pontosSopro.visible) return;

    // um salto grande é troca de lugar (dormir, carregar o mundo), não é voo
    const junto = jato.doJogador && Math.hypot(andouX, andouY, andouZ) < 12;
    const freio = Math.exp(-1.6 * dt);
    let vivas = 0;
    for (let i = 0; i < SOPRO_MAX; i += 1) {
      if (idadeSopro[i] >= 1) continue;
      idadeSopro[i] = Math.min(1, idadeSopro[i] + dt / SOPRO_VIDA);
      if (idadeSopro[i] >= 1) continue;
      vivas += 1;
      velSopro[i].multiplyScalar(freio);
      posSopro[i * 3] += velSopro[i].x * dt + (junto ? andouX : 0);
      posSopro[i * 3 + 1] += (velSopro[i].y + idadeSopro[i] * 1.6) * dt + (junto ? andouY : 0);
      posSopro[i * 3 + 2] += velSopro[i].z * dt + (junto ? andouZ : 0);
    }
    if (jato.resta > 0) {
      if (jato.doJogador) {
        mirarJato(p, contexto.dragao);
        matSopro.uniforms.uTamanho.value = contexto.dragao?.parametros?.P?.escala ?? 1;
      } else {
        matSopro.uniforms.uTamanho.value = 1;
      }
      const passo = Math.min(dt, jato.resta);
      jato.resta -= dt;
      jato.sobra += (passo * SOPRO_MAX) / (SOPRO_JATO + SOPRO_VIDA);
      const quantas = Math.floor(jato.sobra);
      jato.sobra -= quantas;
      for (let k = 0; k < quantas; k += 1) soltarChama(jato.doJogador ? Math.abs(p.velocidade ?? 0) : 0, (k / quantas) * passo);
      vivas += quantas;
    }
    attrSopro.needsUpdate = true;
    attrIdadeSopro.needsUpdate = true;
    pontosSopro.visible = vivas > 0 || jato.resta > 0;
  }

  // -------- Pérola ativa (C4) e bolhas debaixo d'água (C4) --------
  const perolaAtiva = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfff7e6,
      emissive: 0xffe4a8,
      emissiveIntensity: 1.0,
      roughness: 0.15,
    }),
  );
  perolaAtiva.visible = false;
  cena.add(perolaAtiva);

  // Clarão da pérola na flor da água: vista de cima, a 4 m de fundo, ela quase sumia no azul
  const clarao = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 24),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uForca: { value: 0.5 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform float uForca;
        varying vec2 vUv;
        void main() {
          float d = length(vUv * 2.0 - 1.0);
          float miolo = smoothstep(0.34, 0.22, d);
          float aura = pow(max(0.0, 1.0 - d), 1.4) * 0.75;
          gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.5), vec3(1.0, 0.98, 0.9), miolo), min(1.0, (aura + miolo) * uForca));
        }
      `,
    }),
  );
  clarao.rotation.x = -Math.PI / 2;
  clarao.renderOrder = 3; // depois da água, que também é transparente e o cobria
  clarao.visible = false;
  cena.add(clarao);

  const BOLHAS_MAX = 40;
  const posBolhas = new Float32Array(BOLHAS_MAX * 3);
  const faseBolhas = new Float32Array(BOLHAS_MAX);
  for (let i = 0; i < BOLHAS_MAX; i += 1) faseBolhas[i] = i * 0.73;
  const geoBolhas = new THREE.BufferGeometry();
  const attrBolhas = new THREE.BufferAttribute(posBolhas, 3).setUsage(THREE.DynamicDrawUsage);
  geoBolhas.setAttribute('position', attrBolhas);
  geoBolhas.setAttribute('aFase', new THREE.BufferAttribute(faseBolhas, 1));
  const matBolhas = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTempo: { value: 0 } },
    vertexShader: `
      attribute float aFase;
      uniform float uTempo;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp((180.0 + 40.0 * sin(uTempo * 2.0 + aFase)) / max(3.0, -mv.z), 5.0, 18.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float aro = smoothstep(0.18, 0.45, d) * (1.0 - smoothstep(0.45, 0.5, d));
        gl_FragColor = vec4(vec3(0.88, 0.98, 1.0), 0.25 + aro * 0.65);
      }
    `,
  });
  const pontosBolhas = new THREE.Points(geoBolhas, matBolhas);
  pontosBolhas.visible = false;
  pontosBolhas.frustumCulled = false;
  cena.add(pontosBolhas);

  function atualizarAguaEfeitos(t, estado) {
    const infoAgua = estado.amigos?.agua;
    if (infoAgua?.etapa === 'atividade') {
      const ordem = infoAgua.dados?.ordem ?? [0, 1, 2];
      const idx = ordem[infoAgua.passo ?? 0];
      const p = PEROLAS_LAGOA[idx];
      if (p) {
        perolaAtiva.visible = true;
        const chao = alturaDoTerreno(p.x, p.z);
        perolaAtiva.position.set(p.x, Math.min(-0.5, chao + 0.6) + Math.sin(t * 2.6) * 0.16, p.z);
        const dist = estado.posicao ? Math.hypot(estado.posicao.x - p.x, estado.posicao.z - p.z) : 999;
        const brilhaPasseio = estado.nivel === 'passeio' && dist <= 40;
        perolaAtiva.material.emissiveIntensity = brilhaPasseio ? 1.55 + Math.sin(t * 5) * 0.45 : 0.95;
        perolaAtiva.scale.setScalar(brilhaPasseio ? 1.25 : 1.0);
        clarao.position.set(p.x, 0.55, p.z);
        clarao.scale.setScalar((brilhaPasseio ? 1.7 : 1) * (1 + Math.sin(t * 3) * 0.08));
        clarao.material.uniforms.uForca.value = (brilhaPasseio ? 1.1 : 0.75) + Math.sin(t * 3) * 0.12;
      } else {
        perolaAtiva.visible = false;
      }
    } else {
      perolaAtiva.visible = false;
    }

    const submerso = estado.posicao?.modo === 'mergulho';
    clarao.visible = perolaAtiva.visible && !submerso;
    pontosBolhas.visible = submerso;
    if (submerso && estado.posicao) {
      matBolhas.uniforms.uTempo.value = t;
      const p = estado.posicao;
      for (let i = 0; i < BOLHAS_MAX; i += 1) {
        const ciclo = (t * 0.42 + i * 0.17) % 1;
        const a = i * 2.4 + t * 0.6;
        const r = 1.2 + (i % 5) * 1.1;
        const yMax = -0.15;
        const yMin = Math.min(-1.0, p.y - 2.5);
        posBolhas[i * 3] = p.x + Math.cos(a) * r;
        posBolhas[i * 3 + 1] = yMin + (yMax - yMin) * ciclo;
        posBolhas[i * 3 + 2] = p.z + Math.sin(a) * r;
      }
      attrBolhas.needsUpdate = true;
    }
  }

  // -------- Onda musical do Canto (C5) --------
  const ondaCanto = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.45, 28),
    new THREE.MeshBasicMaterial({
      color: 0xff8fd0,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ondaCanto.rotation.x = -Math.PI / 2;
  ondaCanto.visible = false;
  cena.add(ondaCanto);
  let tempoOndaCanto = 0;

  function dispararOndaCanto(pos) {
    if (!pos) return;
    ondaCanto.position.set(pos.x, (pos.y ?? 0) + 1.4, pos.z);
    ondaCanto.scale.setScalar(1);
    ondaCanto.visible = true;
    tempoOndaCanto = 0.65;
  }

  // -------- Riscos de vento da Rajada (C6) --------
  // Fitas finas e compridas que passam pelo dragão para trás; as pontas são transparentes.
  const RISCOS = 26;
  const posRiscos = new Float32Array(RISCOS * 6 * 3);
  const corRiscos = new Float32Array(RISCOS * 6 * 4).fill(1);
  const indiceRiscos = [];
  for (let i = 0; i < RISCOS; i += 1) {
    const k = i * 6; // [frente, meio, trás] × [lado, outro lado]
    indiceRiscos.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4, k + 4, k + 3, k + 5);
  }
  const geoRiscos = new THREE.BufferGeometry();
  const attrRiscos = new THREE.BufferAttribute(posRiscos, 3).setUsage(THREE.DynamicDrawUsage);
  const attrCorRiscos = new THREE.BufferAttribute(corRiscos, 4).setUsage(THREE.DynamicDrawUsage);
  geoRiscos.setAttribute('position', attrRiscos);
  geoRiscos.setAttribute('color', attrCorRiscos);
  geoRiscos.setIndex(indiceRiscos);
  const malhaRiscos = new THREE.Mesh(geoRiscos, new THREE.MeshBasicMaterial({
    color: 0xf2fbff, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  }));
  malhaRiscos.visible = false;
  malhaRiscos.frustumCulled = false;
  cena.add(malhaRiscos);

  function atualizarRajada(t, estado) {
    const p = estado.posicao;
    const voando = Boolean(p && p.modo === 'voo' && estado.poderes?.includes?.('rajada'));
    // aparecem e somem com a velocidade, sem ligar e desligar de uma vez
    const forca = voando ? Math.min(1, Math.max(0, ((p.velocidade ?? 0) - 31) / 7)) : 0;
    malhaRiscos.visible = forca > 0;
    if (!forca) return;
    const rad = ((p.direcao ?? 0) * Math.PI) / 180;
    const fx = Math.sin(rad);
    const fz = -Math.cos(rad);
    for (let i = 0; i < RISCOS; i += 1) {
      const ciclo = (t * (1.5 + (i % 5) * 0.16) + i * 0.381) % 1;
      const meio = 9 - ciclo * 26;
      const angulo = i * 2.39996;
      const longe = 2.6 + ((i * 7) % 10) * 0.55;
      const lado = Math.cos(angulo) * longe;
      const alto = 1.2 + Math.sin(angulo) * longe * 0.62;
      const comprido = 2.6 + (i % 4) * 0.8;
      const alfa = Math.sin(ciclo * Math.PI) * 0.6 * forca;
      for (let v = 0; v < 6; v += 1) {
        const ponta = 1 - Math.floor(v / 2);
        const largura = (v % 2 ? 1 : -1) * 0.045;
        const frente = meio + ponta * comprido;
        const k = i * 6 + v;
        posRiscos[k * 3] = p.x + fx * frente - fz * (lado + largura);
        posRiscos[k * 3 + 1] = p.y + alto + largura;
        posRiscos[k * 3 + 2] = p.z + fz * frente + fx * (lado + largura);
        corRiscos[k * 4 + 3] = ponta === 0 ? alfa : 0;
      }
    }
    attrRiscos.needsUpdate = true;
    attrCorRiscos.needsUpdate = true;
  }

  function atualizarRastro(t, estado, dragao) {
    const usa = estado.dragao?.enfeiteUsado === 'rastro-asas' && Boolean(dragao);
    pontosRastro.visible = usa;
    if (!usa) return;
    matRastro.uniforms.uTempo.value = t;
    const anda = Math.abs(estado.posicao?.velocidade ?? 0) > 2 && estado.posicao?.modo === 'voo';
    if (!anda || t - ultimoRastro < 0.035) return;
    ultimoRastro = t;
    const ponta = pontaDaAsa(dragao.parametros.P.asa);
    for (const asa of dragao.partes.asas) {
      asa.antebraco.localToWorld(pontaV.set(...ponta));
      posRastro.set([pontaV.x, pontaV.y, pontaV.z], proximoRastro * 3);
      nasceuRastro[proximoRastro] = t;
      proximoRastro = (proximoRastro + 1) % RASTRO_MAX;
    }
    attrRastro.needsUpdate = true;
    attrNasceu.needsUpdate = true;
  }

  // -------- Partículas rápidas (areia cavada, brincadeira de filhote) --------
  const MAX_PONTOS_ILHA = 36;
  const posPontosIlha = new Float32Array(MAX_PONTOS_ILHA * 3);
  const corPontosIlha = new Float32Array(MAX_PONTOS_ILHA * 3);
  const geoPontosIlha = new THREE.BufferGeometry();
  const attrPosPontosIlha = new THREE.BufferAttribute(posPontosIlha, 3).setUsage(THREE.DynamicDrawUsage);
  const attrCorPontosIlha = new THREE.BufferAttribute(corPontosIlha, 3).setUsage(THREE.DynamicDrawUsage);
  geoPontosIlha.setAttribute('position', attrPosPontosIlha);
  geoPontosIlha.setAttribute('color', attrCorPontosIlha);
  const malhaPontosIlha = new THREE.Points(geoPontosIlha, new THREE.PointsMaterial({
    size: 0.45,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  }));
  malhaPontosIlha.visible = false;
  malhaPontosIlha.frustumCulled = false;
  cena.add(malhaPontosIlha);
  const particulasIlha = [];

  function soltarParticulasIlha(pos, corHex, { quantidade = 22, vel = 4.2, gravidade = 9.5 } = {}) {
    if (!pos) return;
    const c = new THREE.Color(corHex);
    for (let i = 0; i < quantidade; i += 1) {
      if (particulasIlha.length >= MAX_PONTOS_ILHA) particulasIlha.shift();
      const a = (i / quantidade) * Math.PI * 2 + (i % 3) * 0.4;
      const r = 0.4 + (i % 5) * 0.35;
      particulasIlha.push({
        x: pos.x + Math.cos(a) * r,
        y: (pos.y ?? 0) + 0.3,
        z: pos.z + Math.sin(a) * r,
        vx: Math.cos(a) * vel * (0.6 + (i % 4) * 0.15),
        vy: vel * (0.7 + (i % 3) * 0.25),
        vz: Math.sin(a) * vel * (0.6 + (i % 4) * 0.15),
        g: gravidade,
        vida: 0.95,
        r: c.r,
        gCor: c.g,
        b: c.b,
      });
    }
    malhaPontosIlha.visible = true;
  }

  function dispararAreia(pos) {
    soltarParticulasIlha(pos, 0x5a5a61, { quantidade: 26, vel: 4.5, gravidade: 11 });
  }

  function dispararBrincadeiraFilhote(especie, pos) {
    const cores = { brasa: 0xff6e2e, nuvem: 0xdff6ff, folha: 0x78d65b };
    soltarParticulasIlha(pos, cores[especie] ?? 0xffe27a, { quantidade: 18, vel: 2.8, gravidade: 2.5 });
  }

  let ultimoT = -1;

  function atualizar(t, estado, contexto = {}) {
    const dt = ultimoT < 0 ? 0 : Math.min(0.05, Math.max(0, t - ultimoT));
    ultimoT = t;
    matBrilhos.uniforms.uTempo.value = t;

    // Atualiza as 100 estrelas colecionáveis
    const coletadas = new Set(estado.estrelas ?? []);
    for (let i = 0; i < ESTRELAS_DO_MUNDO.length; i += 1) {
      const est = ESTRELAS_DO_MUNDO[i];
      const voando = estrelasVoando.get(est.indice);
      if (voando !== undefined) {
        const u = Math.min(1, (voando + dt) / TEMPO_DA_ESTRELA);
        if (u >= 1) estrelasVoando.delete(est.indice);
        else estrelasVoando.set(est.indice, voando + dt);
        const p = estado.posicao;
        const peito = contexto.dragao?.parametros?.P?.escala ?? 1;
        posEstrelaV.set(est.x, est.y, est.z).lerp(peitoV.set(p.x, p.y + peito, p.z), u * u);
        quatEstrela.setFromAxisAngle(eixoY, t * 14);
        matrizEstrela.compose(posEstrelaV, quatEstrela, escEstrela.setScalar(1.05 * (1 - u * u * 0.85) * (u < 1 ? 1 : 0)));
      } else if (coletadas.has(est.indice)) {
        matrizEstrela.compose(posEstrelaV.set(est.x, est.y, est.z), quatEstrela, ESCALA_ZERO);
      } else {
        const flutua = est.y + Math.sin(t * 2.1 + est.indice * 0.7) * 0.25;
        posEstrelaV.set(est.x, flutua, est.z);
        quatEstrela.setFromAxisAngle(eixoY, t * 1.6 + est.indice * 0.5);
        escEstrela.setScalar(1.05);
        matrizEstrela.compose(posEstrelaV, quatEstrela, escEstrela);
      }
      instEstrelas.setMatrixAt(i, matrizEstrela);
    }
    instEstrelas.instanceMatrix.needsUpdate = true;

    const ref = estado.posicao;
    atualizarRastro(t, estado, contexto.dragao);
    atualizarPegadasFaro(t, estado, contexto);
    atualizarSopro(t, dt, estado, contexto);
    atualizarAguaEfeitos(t, estado);
    atualizarRajada(t, estado);
    if (particulasIlha.length > 0) {
      for (let i = particulasIlha.length - 1; i >= 0; i -= 1) {
        const pt = particulasIlha[i];
        pt.vida -= dt;
        if (pt.vida <= 0) {
          particulasIlha.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.vy -= pt.g * dt;
      }
      malhaPontosIlha.visible = particulasIlha.length > 0;
      for (let i = 0; i < particulasIlha.length; i += 1) {
        const pt = particulasIlha[i];
        posPontosIlha[i * 3] = pt.x;
        posPontosIlha[i * 3 + 1] = pt.y;
        posPontosIlha[i * 3 + 2] = pt.z;
        corPontosIlha[i * 3] = pt.r;
        corPontosIlha[i * 3 + 1] = pt.gCor;
        corPontosIlha[i * 3 + 2] = pt.b;
      }
      geoPontosIlha.setDrawRange(0, particulasIlha.length);
      attrPosPontosIlha.needsUpdate = true;
      attrCorPontosIlha.needsUpdate = true;
    } else if (malhaPontosIlha.visible) {
      malhaPontosIlha.visible = false;
    }
    if (tempoOndaCanto > 0) {
      tempoOndaCanto = Math.max(0, tempoOndaCanto - dt);
      const pOnda = 1 - tempoOndaCanto / 0.65;
      ondaCanto.scale.setScalar(1 + pOnda * 6.5);
      ondaCanto.material.opacity = (1 - pOnda) * 0.85;
      if (tempoOndaCanto <= 0) ondaCanto.visible = false;
    }

    const candidatas = entradasComBrilho(estado, contexto);
    const raio = alcanceBrilho(estado.nivel);

    let n = 0;
    for (const ent of candidatas) {
      if (n >= MAX_BRILHOS) break;
      const p = pontoMaisProximo(ent, ref, contexto);
      if (!p) continue;
      if (Math.hypot(p.x - ref.x, p.z - ref.z) > raio) continue;
      posBrilhos[n * 3] = p.x;
      posBrilhos[n * 3 + 1] = p.y + 1.8;
      posBrilhos[n * 3 + 2] = p.z;
      n += 1;
    }
    attrPos.needsUpdate = true;
    geoBrilhos.setDrawRange(0, n);

    // Alfinete
    if (estado.alfinete && folhaDe(estado.alfinete.x) === folha) {
      const distCam = Math.hypot(estado.alfinete.x - ref.x, estado.alfinete.z - ref.z);
      luzAlfinete.visible = distCam <= 1100;
      luzAlfinete.position.set(estado.alfinete.x, 0, estado.alfinete.z);
      matAlfinete.opacity = 0.36 + Math.sin(t * 2.5) * 0.12;
    } else {
      luzAlfinete.visible = false;
    }

    // Fita guia, com alvo a >= 30 m: no Passeio e, no “Além da névoa” (`sempre`), nos 3 níveis
    const guia = contexto.guia && folhaDe(contexto.guia.x) === folha ? contexto.guia : null;
    if (guia && (estado.nivel === 'passeio' || guia.sempre)) {
      const distAlvo = Math.hypot(guia.x - ref.x, guia.z - ref.z);
      if (distAlvo >= 30) {
        fitaGuia.visible = true;
        // A fita sai de baixo da barriga, 2,5 m à frente na direção do alvo. Saindo do meio do
        // dragão, ela clareava a cabeça (mistura aditiva) sempre que o alvo ficava para trás.
        const hx = guia.x - ref.x;
        const hz = guia.z - ref.z;
        const h = Math.hypot(hx, hz) || 1;
        // No chão a posição já é a altura da grama: ali a fita flutua um pouco acima dela, para o
        // morro não a engolir (com os -0,9 m do voo ela sumia debaixo da terra).
        const origemY = ref.modo === 'chao' ? ref.y + 0.8 : ref.y - 0.9;
        vOrigemFita.set(ref.x + (hx / h) * 2.5, origemY, ref.z + (hz / h) * 2.5);
        vAlvoFita.set(guia.x, (guia.y ?? ref.y + 4) + 1.5, guia.z);
        fitaGuia.position.copy(vOrigemFita);
        // Alinha o eixo -Z local da fita em direção ao alvo
        const dx = vAlvoFita.x - vOrigemFita.x;
        const dy = vAlvoFita.y - vOrigemFita.y;
        const dz = vAlvoFita.z - vOrigemFita.z;
        const compHoriz = Math.hypot(dx, dz) || 1;
        fitaGuia.rotation.set(0, Math.atan2(-dx, -dz), 0);
        fitaGuia.rotateX(Math.max(-0.6, Math.min(0.6, Math.atan2(dy, compHoriz))));
        matFita.opacity = 0.5 + Math.sin(t * 4) * 0.15;
      } else {
        fitaGuia.visible = false;
      }
    } else {
      fitaGuia.visible = false;
    }
  }

  function atualizarCrescimento(progresso, pos) {
    if (progresso <= 0 || progresso >= 1) {
      pontosCrescer.visible = false;
      return;
    }
    pontosCrescer.visible = true;
    matCrescer.uniforms.opacity.value = Math.sin(progresso * Math.PI) * 0.95;
    for (let i = 0; i < PARTICULAS_CRESCER; i += 1) {
      const a = (i / PARTICULAS_CRESCER) * Math.PI * 4 + progresso * 10;
      const r = 1.4 + Math.sin(progresso * Math.PI) * 2.2 + (i % 3) * 0.45;
      const h = ((i / PARTICULAS_CRESCER + progresso * 1.5) % 1) * 4.5;
      posCrescer[i * 3] = pos.x + Math.cos(a) * r;
      posCrescer[i * 3 + 1] = pos.y + 0.4 + h;
      posCrescer[i * 3 + 2] = pos.z + Math.sin(a) * r;
    }
    attrCrescer.needsUpdate = true;
  }

  // -------- Fogos de artifício do Festival por espécie (1 único THREE.Points, visível só na festa) --------
  const MAX_FOGOS = 270;
  const CORES_FOGOS = {
    folha: new THREE.Color(0x6fe06a),
    brasa: new THREE.Color(0xff6e2e),
    gelo: new THREE.Color(0x7fdfff),
    agua: new THREE.Color(0x2fa8ff),
    cristal: new THREE.Color(0xe57cff),
    nuvem: new THREE.Color(0xf4fbff),
    lua: new THREE.Color(0xa98aff),
  };
  const DOURADO = new THREE.Color(0xffd24d);
  const LISTA_FOGOS = Object.values(CORES_FOGOS);
  const posFogos = new Float32Array(MAX_FOGOS * 3);
  const corFogos = new Float32Array(MAX_FOGOS * 3);
  const alphaFogos = new Float32Array(MAX_FOGOS);
  const geoFogos = new THREE.BufferGeometry();
  const attrPosFogos = new THREE.BufferAttribute(posFogos, 3).setUsage(THREE.DynamicDrawUsage);
  const attrCorFogos = new THREE.BufferAttribute(corFogos, 3).setUsage(THREE.DynamicDrawUsage);
  const attrAlphaFogos = new THREE.BufferAttribute(alphaFogos, 1).setUsage(THREE.DynamicDrawUsage);
  geoFogos.setAttribute('position', attrPosFogos);
  geoFogos.setAttribute('aCor', attrCorFogos);
  geoFogos.setAttribute('aAlpha', attrAlphaFogos);
  const matFogos = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aCor;
      attribute float aAlpha;
      varying vec3 vCor;
      varying float vAlpha;
      void main() {
        vCor = aCor;
        vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aAlpha <= 0.0 ? 0.0 : clamp(520.0 / max(4.0, -mv.z), 8.0, 42.0) * (0.4 + 0.6 * aAlpha);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vCor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5 || vAlpha <= 0.0) discard;
        float a = smoothstep(0.5, 0.0, d) * vAlpha;
        gl_FragColor = vec4(mix(vCor, vec3(1.0), a * 0.45), a);
      }
    `,
  });
  const pontosFogos = new THREE.Points(geoFogos, matFogos);
  pontosFogos.visible = false;
  pontosFogos.frustumCulled = false;
  cena.add(pontosFogos);

  let coresDaFesta = null; // { de, cores, lista }: as cores de outra festa, convertidas uma vez
  /** `festa`: `{ momento(t) → { ato, amigo }, cores: { [id]: 0xrrggbb } }` no lugar das do Festival. */
  function atualizarFestivalFogos(tempoFestival, centroNinho, festa = null) {
    if (tempoFestival === null || tempoFestival === undefined || tempoFestival < 0) {
      pontosFogos.visible = false;
      return;
    }
    pontosFogos.visible = true;
    const nx = centroNinho?.x ?? -18;
    const ny = centroNinho?.y ?? 29;
    const nz = centroNinho?.z ?? 262;
    if (festa && coresDaFesta?.de !== festa.cores) {
      const cores = Object.fromEntries(Object.entries(festa.cores).map(([id, c]) => [id, new THREE.Color(c)]));
      coresDaFesta = { de: festa.cores, cores, lista: Object.values(cores) };
    }
    const momento = festa?.momento ?? momentoDoFestival;
    const coresFogos = festa ? coresDaFesta.cores : CORES_FOGOS;
    const listaFogos = festa ? coresDaFesta.lista : LISTA_FOGOS;
    const rajadas = 3;
    const porRajada = MAX_FOGOS / rajadas;
    const ciclo = 2.4;

    for (let r = 0; r < rajadas; r += 1) {
      // Cada rajada é de quem estava na vez quando ela estourou: a cor é a da espécie dele e ela
      // abre no céu, atrás do poleiro. Na abertura e enquanto o dragão dela cresce, são douradas.
      const fase = tempoFestival + (r * ciclo) / rajadas;
      const numero = Math.floor(fase / ciclo);
      const { ato, amigo } = momento(tempoFestival - (fase % ciclo));
      const prog = (fase % ciclo) / ciclo;
      const ang = amigo ? (POLEIROS_SANTUARIO[amigo].angulo * Math.PI) / 180 + (r - 1) * 0.28 : numero * 2.4 + r * 2.1;
      const dist = amigo ? 46 + (numero % 2) * 8 : 8 + (numero % 3) * 6;
      const cx = nx + Math.cos(ang) * dist;
      const poleiro = POLEIROS_SANTUARIO[amigo];
      const cy = (poleiro ? alturaDoTerreno(poleiro.x, poleiro.z) + 13 : ny + 17) + r * 3.5 + (numero % 2) * 3;
      const cz = nz + Math.sin(ang) * dist;
      const raio = 1 + Math.pow(prog, 0.5) * (ato === 'final' ? 11 : 8.5);
      const queda = prog * prog * 4.5;
      const brilho = prog < 0.08 ? prog / 0.08 : Math.pow(1 - (prog - 0.08) / 0.92, 0.7);

      for (let k = 0; k < porRajada; k += 1) {
        const i = r * porRajada + k;
        const phi = ((k * 2.39996) % (Math.PI * 2));
        const cosT = 1 - ((k + 0.5) / porRajada) * 2;
        const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
        posFogos[i * 3] = cx + Math.cos(phi) * sinT * raio;
        posFogos[i * 3 + 1] = cy + cosT * raio - queda;
        posFogos[i * 3 + 2] = cz + Math.sin(phi) * sinT * raio;
        const c = ato === 'final' ? listaFogos[(numero + k) % listaFogos.length] : (coresFogos[amigo] ?? DOURADO);
        corFogos[i * 3] = c.r;
        corFogos[i * 3 + 1] = c.g;
        corFogos[i * 3 + 2] = c.b;
        alphaFogos[i] = brilho;
      }
    }
    attrPosFogos.needsUpdate = true;
    attrCorFogos.needsUpdate = true;
    attrAlphaFogos.needsUpdate = true;
  }

  return {
    atualizar,
    atualizarCrescimento,
    atualizarFestivalFogos,
    dispararSopro,
    puxarEstrela,
    dispararOndaCanto,
    dispararAreia,
    dispararBrincadeiraFilhote,
    /** A seta do Passeio e a luz do alfinete: fora da foto. Devolve como pôr de volta. */
    esconderMarcas() {
      const antes = [luzAlfinete, fitaGuia].map(m => [m, m.visible]);
      for (const [m] of antes) m.visible = false;
      return () => { for (const [m, visivel] of antes) m.visible = visivel; };
    },
    /** Trecho das pegadas do Faro no último quadro (`{ ax, az, bx, bz }`) ou `null`. */
    trilhaDoFaro: () => trilhaFaro,
  };
}
