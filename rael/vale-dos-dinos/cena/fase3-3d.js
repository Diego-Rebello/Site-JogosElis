// fase3-3d.js — peças 3D da Fase 3 (Etapa 3B: Missão 7 — Banho dos filhotes).
// Nas etapas 3C e 3D entram também M8 (Escorregador) e M9 (Esqueleto gigante).
import * as THREE from 'three';
import { FIGURA_GOTA, MISSAO_POR_ID } from '../dados.js';
import { criarAmigoSusto, dispararSusto, passoSusto } from '../susto.js';
import * as V from '../vale.js';
import { criarDino, posar } from './dinos.js';

const giroDoRumo = rumo => Math.PI - (rumo * Math.PI) / 180;
const DIST_VISIVEL = 72;
const DURACAO_JATO_S = 0.55;
const GOTAS_JATO = 16;

const CORES_FILHOTES_M7 = [
  ['tri', 0xffb347, 0xd97b1f],
  ['rex', 0x6cc9c0, 0x2f8f8a],
  ['tri', 0xf2849e, 0xc74d6e],
];

const OFFSETS_LAMA = [
  [0.26, 0.55, 0.14],
  [-0.24, 0.62, -0.08],
  [0.08, 0.72, -0.28],
  [-0.14, 0.42, 0.34],
];

function recortarForaDaVista(dino, raio = 3.2) {
  dino.malha.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, dino.bebe ? 0.9 : 1.8, 0), raio);
  dino.malha.frustumCulled = true;
  return dino;
}

export function criarFase3_3d() {
  const grupo = new THREE.Group();
  grupo.name = 'fase3-3d';

  const vBoca = new THREE.Vector3();
  const matriz = new THREE.Matrix4();
  const posTmp = new THREE.Vector3();
  const quatTmp = new THREE.Quaternion();
  const escTmp = new THREE.Vector3();

  // ---- Missão 7: mamãe Braquiossauro na praia e 3 filhotes com lama
  const m7MaePos = V.PONTO_POR_ID['m7-praia'];
  const m7Mae = recortarForaDaVista(criarDino('braq', { detalhe: 'leve' }));
  m7Mae.raiz.scale.setScalar(0.78);
  m7Mae.raiz.position.set(m7MaePos.x, V.alturaDoChao(m7MaePos.x, m7MaePos.z), m7MaePos.z);
  m7Mae.raiz.rotation.y = giroDoRumo(240);
  grupo.add(m7Mae.raiz);

  const filhotesM7 = ['m7-filhote-1', 'm7-filhote-2', 'm7-filhote-3'].map((id, i) => {
    const p = V.PONTO_POR_ID[id];
    const [especie, cor, escuro] = CORES_FILHOTES_M7[i];
    const dino = recortarForaDaVista(criarDino(especie, { bebe: true, cor, escuro }), 2.0);
    dino.malha.castShadow = false; // mantém a cena do lago <= 250 mil triângulos olhando para oeste
    const rumo = 220 + i * 28;
    dino.raiz.position.set(p.x, V.alturaDoChao(p.x, p.z), p.z);
    dino.raiz.rotation.y = giroDoRumo(rumo);
    grupo.add(dino.raiz);
    return { id, origem: p, rumo, dino, indice: i, limpo: false, sacodeTimer: 0 };
  });

  // ---- Manchas de lama nos filhotes sujos (1 InstancedMesh, 0 chamadas quando limpos)
  const lamaMalha = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 6, 5),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95 }),
    filhotesM7.length * OFFSETS_LAMA.length,
  );
  lamaMalha.castShadow = false;
  lamaMalha.receiveShadow = false;
  lamaMalha.frustumCulled = false;
  lamaMalha.count = 0;
  lamaMalha.visible = false;
  grupo.add(lamaMalha);

  // ---- Bolha azul na boca do Braquiossauro quando cheia (1..3 cargas)
  const bolhaBoca = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0x5ad8ff,
      emissive: 0x2aa8e0,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.78,
      roughness: 0.15,
    }),
  );
  bolhaBoca.visible = false;
  bolhaBoca.castShadow = false;
  grupo.add(bolhaBoca);

  // ---- Jato d'água animado (1 InstancedMesh de 16 gotas, 0 chamadas quando inativo)
  const jatoMalha = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 7, 5),
    new THREE.MeshStandardMaterial({
      color: 0x8be9ff,
      emissive: 0x45c8ff,
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.85,
      roughness: 0.18,
    }),
    GOTAS_JATO,
  );
  jatoMalha.castShadow = false;
  jatoMalha.receiveShadow = false;
  jatoMalha.frustumCulled = false;
  jatoMalha.count = 0;
  jatoMalha.visible = false;
  grupo.add(jatoMalha);

  let jato = null; // { de: Vector3, para: Vector3, idade, duracao }
  let festaM7 = 0;

  // ---- Sustinho (D9) dos amigos da Fase 3
  const amigosSusto = [
    criarAmigoSusto({ id: 'm7-praia', x: m7MaePos.x, z: m7MaePos.z, rumo: 240, raio: 1.0 }),
    ...filhotesM7.map(f => criarAmigoSusto({ id: f.id, x: f.origem.x, z: f.origem.z, rumo: f.rumo, raio: 0.45 })),
  ];
  const sustoPorId = new Map(amigosSusto.map(a => [a.id, a]));
  const ultimaPos = new Map();

  function poseDoAmigo(dino, s, t) {
    const u = ultimaPos.get(s.id) ?? { x: s.x, z: s.z, passo: 0 };
    u.passo += Math.hypot(s.x - u.x, s.z - u.z) * (dino.bebe ? 2.2 : 1.1);
    u.x = s.x;
    u.z = s.z;
    ultimaPos.set(s.id, u);
    posar(dino, { modo: s.fase === 'correndo' || s.fase === 'voltando' ? 'andar' : 'parado', t, passo: u.passo });
  }

  function aplicarSustoNoDino(dino, s, yExtra = 0) {
    dino.raiz.position.set(s.x, V.alturaDoChao(s.x, s.z) + yExtra + s.puloY, s.z);
    dino.raiz.rotation.y = giroDoRumo(s.rumo);
    if (dino.ossos?.cabeca) {
      const base = dino.bebe ? (dino.especie === 'braq' ? 2.3 : 1.5) : 1;
      dino.ossos.cabeca.scale.setScalar(s.olhosGrandes ? base * 1.12 : base);
    }
  }

  function obterPosicaoBoca(dinoAtivo) {
    if (!dinoAtivo) return new THREE.Vector3(0, 3, 0);
    dinoAtivo.raiz.updateMatrixWorld(true);
    const osso = dinoAtivo.ossos?.boca ?? dinoAtivo.ossos?.cabeca;
    if (osso) {
      osso.getWorldPosition(vBoca);
      return vBoca.clone();
    }
    return dinoAtivo.raiz.position.clone().add(new THREE.Vector3(0, 4.8, 0));
  }

  function iniciarJato(dinoAtivo, alvo = null) {
    const de = obterPosicaoBoca(dinoAtivo);
    const para = new THREE.Vector3();
    if (alvo) {
      para.set(alvo.x, V.alturaDoChao(alvo.x, alvo.z) + 0.9, alvo.z);
    } else {
      const yaw = dinoAtivo ? dinoAtivo.raiz.rotation.y : 0;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const tx = de.x + fx * 7.0;
      const tz = de.z + fz * 7.0;
      para.set(tx, Math.max(V.NIVEL_DA_AGUA, V.alturaDoChao(tx, tz)) + 0.4, tz);
    }
    jato = { de, para, idade: 0, duracao: DURACAO_JATO_S };
  }

  function celebrarEntrega(missaoId, indice) {
    if (missaoId === 'm7' && filhotesM7[indice]) {
      filhotesM7[indice].limpo = true;
      filhotesM7[indice].sacodeTimer = 1.4;
      festaM7 = 1.3;
    }
  }

  function celebrarConclusao(missaoId) {
    if (missaoId === 'm7') festaM7 = 3.2;
  }

  function acionarSusto({ x, z, obstaculos = [] }) {
    return dispararSusto(amigosSusto, { x, z, obstaculos });
  }

  function atualizar(dt, t, estadoMissoes, dinoAtivo = null, { camera = null, parado = false } = {}) {
    let comecouARir = false;
    if (!parado) {
      ({ comecouARir } = passoSusto(amigosSusto, dt, {
        xRex: dinoAtivo?.raiz.position.x ?? 0,
        zRex: dinoAtivo?.raiz.position.z ?? 0,
      }));
    }

    const distM7 = camera
      ? Math.hypot(camera.position.x - m7MaePos.x, camera.position.z - m7MaePos.z)
      : 0;
    const visivelM7 = distM7 <= DIST_VISIVEL;
    m7Mae.raiz.visible = visivelM7;

    const sM7 = sustoPorId.get('m7-praia');
    let extraM7 = 0;
    if (festaM7 > 0 && !parado) {
      festaM7 = Math.max(0, festaM7 - dt);
      extraM7 = Math.abs(Math.sin(t * 7)) * 0.42;
    }
    poseDoAmigo(m7Mae, sM7, t);
    aplicarSustoNoDino(m7Mae, sM7, extraM7);

    const m7Concluida = Boolean(estadoMissoes?.concluidas?.m7?.feita);
    const m7Itens = estadoMissoes?.atual?.id === 'm7'
      ? estadoMissoes.atual.itens
      : (estadoMissoes?.parciais?.m7 ?? [false, false, false]);

    let lamaIdx = 0;
    for (let i = 0; i < filhotesM7.length; i += 1) {
      const f = filhotesM7[i];
      const sf = sustoPorId.get(f.id);
      if (m7Concluida || m7Itens[i]) f.limpo = true;
      f.dino.raiz.visible = visivelM7;
      if (!visivelM7) continue;

      if (f.sacodeTimer > 0 && !parado) {
        f.sacodeTimer = Math.max(0, f.sacodeTimer - dt);
      }
      const sacode = f.sacodeTimer > 0;
      const yExtra = sacode
        ? Math.abs(Math.sin(t * 14)) * 0.28
        : (f.limpo && festaM7 > 0 ? Math.abs(Math.sin(t * 8 + i)) * 0.35 : 0);

      poseDoAmigo(f.dino, sf, t);
      aplicarSustoNoDino(f.dino, sf, yExtra);
      if (sacode) {
        f.dino.raiz.rotation.z = Math.sin(t * 28) * 0.24;
      } else {
        f.dino.raiz.rotation.z = 0;
      }

      if (!f.limpo) {
        for (let k = 0; k < OFFSETS_LAMA.length; k += 1) {
          const [ox, oy, oz] = OFFSETS_LAMA[k];
          posTmp.set(f.dino.raiz.position.x + ox, f.dino.raiz.position.y + oy, f.dino.raiz.position.z + oz);
          escTmp.setScalar(k % 2 ? 0.95 : 1.15);
          matriz.compose(posTmp, quatTmp, escTmp);
          lamaMalha.setMatrixAt(lamaIdx, matriz);
          lamaIdx += 1;
        }
      }
    }
    lamaMalha.count = lamaIdx;
    lamaMalha.visible = lamaIdx > 0 && visivelM7;
    if (lamaIdx > 0) lamaMalha.instanceMatrix.needsUpdate = true;

    // Bolha azul na boca do Braquiossauro
    const cargas = estadoMissoes?.aguaNaBoca ?? 0;
    if (dinoAtivo?.especie === 'braq' && cargas > 0) {
      const boca = obterPosicaoBoca(dinoAtivo);
      const yaw = dinoAtivo.raiz.rotation.y;
      bolhaBoca.position.set(boca.x + Math.sin(yaw) * 0.42, boca.y - 0.02, boca.z + Math.cos(yaw) * 0.42);
      const pulso = parado ? 1 : 1 + Math.sin(t * 5.2) * 0.08;
      bolhaBoca.scale.setScalar((0.68 + cargas * 0.24) * pulso);
      bolhaBoca.visible = true;
    } else {
      bolhaBoca.visible = false;
    }

    // Jato d'água animado
    if (jato && !parado) {
      jato.idade += dt;
      if (jato.idade >= jato.duracao) {
        jato = null;
        jatoMalha.count = 0;
        jatoMalha.visible = false;
      } else {
        const progresso = jato.idade / jato.duracao;
        for (let i = 0; i < GOTAS_JATO; i += 1) {
          const atraso = i * 0.032;
          const u = Math.max(0, Math.min(1, (progresso - atraso) / 0.55));
          const x = jato.de.x + (jato.para.x - jato.de.x) * u + Math.sin(i * 2.1 + t * 9) * 0.08;
          const y = jato.de.y + (jato.para.y - jato.de.y) * u + Math.sin(u * Math.PI) * 1.1;
          const z = jato.de.z + (jato.para.z - jato.de.z) * u + Math.cos(i * 1.7 + t * 9) * 0.08;
          posTmp.set(x, y, z);
          const ativo = progresso >= atraso && progresso <= atraso + 0.62;
          escTmp.setScalar(ativo ? 0.8 + (1 - u) * 0.6 : 0.001);
          matriz.compose(posTmp, quatTmp, escTmp);
          jatoMalha.setMatrixAt(i, matriz);
        }
        jatoMalha.count = GOTAS_JATO;
        jatoMalha.visible = true;
        jatoMalha.instanceMatrix.needsUpdate = true;
      }
    } else if (!jato) {
      jatoMalha.count = 0;
      jatoMalha.visible = false;
    }

    return { comecouARir };
  }

  function balaoAtivo(estadoMissoes, foco) {
    if (!foco || estadoMissoes?.concluidas?.m7?.feita) return null;
    const dist = Math.hypot(m7MaePos.x - foco.x, m7MaePos.z - foco.z);
    if (dist >= 34) return null;
    const def = MISSAO_POR_ID.m7;
    const itens = estadoMissoes?.atual?.id === 'm7'
      ? estadoMissoes.atual.itens
      : (estadoMissoes?.parciais?.m7 ?? def.itens.map(() => false));
    const faltam = itens.filter(v => !v).length;
    if (faltam <= 0) return null;
    return {
      dist,
      mundo: [m7Mae.raiz.position.x, m7Mae.raiz.position.y + 4.9, m7Mae.raiz.position.z],
      figura: FIGURA_GOTA,
      quantidade: faltam,
    };
  }

  function debugEstado() {
    return {
      limposM7: filhotesM7.map(f => f.limpo),
      bolhaVisivel: bolhaBoca.visible,
      jatoAtivo: Boolean(jato),
    };
  }

  return {
    grupo,
    amigosSusto,
    iniciarJato,
    celebrarEntrega,
    celebrarConclusao,
    acionarSusto,
    atualizar,
    balaoAtivo,
    debugEstado,
  };
}
