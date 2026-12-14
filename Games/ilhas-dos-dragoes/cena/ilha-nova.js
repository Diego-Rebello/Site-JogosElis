// cena/ilha-nova.js — peças da Ilha Misteriosa na cena 3D (fumarolas, cratera, lago, riacho, mar fervendo).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  CHEGADA, CRATERA, FUMAROLAS, ILHA_MISTERIOSA, LAGO_DA_CRATERA, PRAIA_DO_BERCARIO, RIACHO_DA_ILHA,
} from '../ilha-misteriosa.js';
import { ORDEM_AMIGOS_PROLOGO, posicaoHomeFilhote } from '../ilha-nova.js';
import { alturaDoTerreno, ilhasExtras } from '../mundo.js';
import { aplicarPose } from './dragao.js';
import { estatuaDoDragao, montarDragao } from './dragao-pele.js';
import {
  ORDEM_DOS_OVOS, RAIO_DO_BERCARIO, colunaDeVapor, discoNoChao, fumarola, lagoDaCratera, marFervendo,
  nuvemDeChuva, ovoDaEspecie,
} from './pecas-ilha.js';
import * as P from './pecas.js';
import { criarRiacho } from './rios.js';

const C = ILHA_MISTERIOSA;
const DISTANCIA_VISIVEL = 1050;
const DISTANCIA_ESTATUA_FILHOTE = 16;
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));

function juntarComOrdem(grupo, { sombra = false } = {}) {
  grupo.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(grupo.matrixWorld).invert();
  const grupos = new Map();

  grupo.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const local = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const nome of Object.keys(g.attributes)) {
      if (nome !== 'position' && nome !== 'normal') g.deleteAttribute(nome);
    }
    g.applyMatrix4(local);
    if (!g.attributes.normal) g.computeVertexNormals();

    const ehVapor = Boolean(o.material.transparent && o.material.depthWrite === false);
    const renderOrder = o.renderOrder || (ehVapor ? 5 : 0);
    const castShadow = sombra && !ehVapor && Boolean(o.castShadow);
    const receiveShadow = !ehVapor && Boolean(o.receiveShadow);
    const chave = `${o.material.uuid}|${renderOrder}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}`;
    if (!grupos.has(chave)) {
      grupos.set(chave, {
        material: o.material,
        renderOrder,
        castShadow,
        receiveShadow,
        geometrias: [],
      });
    }
    grupos.get(chave).geometrias.push(g);
  });

  const saida = new THREE.Group();
  for (const item of grupos.values()) {
    const mesclada = item.geometrias.length === 1
      ? item.geometrias[0]
      : mergeGeometries(item.geometrias, false);
    if (item.geometrias.length > 1) {
      for (const g of item.geometrias) g.dispose();
    }
    mesclada.computeBoundingSphere();
    const mesh = new THREE.Mesh(mesclada, item.material);
    mesh.renderOrder = item.renderOrder;
    mesh.castShadow = item.castShadow;
    mesh.receiveShadow = item.receiveShadow;
    saida.add(mesh);
  }
  return saida;
}

/**
 * Monta e atualiza as peças da Ilha Misteriosa para a fase carregada e o estado em curso.
 * O relevo, água, obstáculos e espalhamento dependem de `ilhasExtras()` na carga (seção 3.2).
 */
export function criarIlhaNovaCena(cena, { qualidade = 'normal' } = {}) {
  const grupo = new THREE.Group();
  grupo.name = 'ilha-misteriosa';
  cena.add(grupo);

  const ilhaCarregada = ilhasExtras().find(i => i.id === 'misteriosa');
  const faseCarregada = ilhaCarregada?.fase ?? 0;

  let grupoMarFervendo = null;
  let grupoVaporCratera = null;
  let grupoFumarolas = null;
  let grupoAgua = null;

  function garantirMarFervendo() {
    if (grupoMarFervendo) return;
    const bruto = marFervendo(26);
    bruto.position.set(C.x, 0, C.z);
    grupoMarFervendo = juntarComOrdem(bruto, { sombra: false });
    grupoMarFervendo.name = 'mar-fervendo';
    grupoMarFervendo.position.set(C.x, 0, C.z);
    grupo.add(grupoMarFervendo);
  }

  if (faseCarregada >= 1) {
    const brutoFumarolas = new THREE.Group();
    for (const [i, f] of FUMAROLAS.entries()) {
      const y0 = chao(f.x, f.z);
      const p = fumarola(i + 1, (dx, dz) => chao(f.x + dx, f.z + dz) - y0);
      p.position.set(f.x, y0, f.z);
      brutoFumarolas.add(p);
    }
    grupoFumarolas = juntarComOrdem(brutoFumarolas, { sombra: false });
    grupoFumarolas.name = 'fumarolas-ilha';
    grupo.add(grupoFumarolas);

    if (faseCarregada === 1) {
      const brutoVapor = colunaDeVapor({ altura: 55, largura: 16, n: 8, opacidade: 0.5, semente: 11 });
      grupoVaporCratera = juntarComOrdem(brutoVapor, { sombra: false });
      grupoVaporCratera.name = 'vapor-cratera';
      grupoVaporCratera.position.set(CRATERA.x, CRATERA.fundo + 2, CRATERA.z);
      grupo.add(grupoVaporCratera);
    }
  }

  if (faseCarregada >= 2) {
    grupoAgua = new THREE.Group();
    grupoAgua.name = 'agua-ilha-nova';
    const lago = lagoDaCratera(LAGO_DA_CRATERA.raio);
    lago.position.set(LAGO_DA_CRATERA.x, LAGO_DA_CRATERA.nivel, LAGO_DA_CRATERA.z);
    grupoAgua.add(lago);
    const riacho = P.juntarComCores(criarRiacho(RIACHO_DA_ILHA, alturaDoTerreno), { sombra: false });
    riacho.name = 'riacho-ilha-nova';
    grupoAgua.add(riacho);
    grupo.add(grupoAgua);
  }

  let modoQualidade = qualidade;
  const modelosPrologo = new Map();
  const estatuasPrologo = new Map();
  const posTmpPrologo = new THREE.Vector3();

  function garantirPrologoDragoes() {
    if (modelosPrologo.size > 0) return;
    for (const id of ORDEM_AMIGOS_PROLOGO) {
      const d = montarDragao({ especie: id, idade: 1 });
      d.raiz.visible = false;
      cena.add(d.raiz);
      modelosPrologo.set(id, d);

      aplicarPose(d, 'sentado', 2);
      const est = estatuaDoDragao(d);
      est.visible = false;
      for (const m of est.children) m.receiveShadow = false;
      cena.add(est);
      estatuasPrologo.set(id, est);
    }
  }

  function atualizarCenaAmigos(t, tempo, duracao = 24, posCam = null, { ativo = false, amigoFalando = null } = {}) {
    if (!ativo) {
      for (const d of modelosPrologo.values()) d.raiz.visible = false;
      for (const e of estatuasPrologo.values()) e.visible = false;
      return;
    }
    garantirPrologoDragoes();

    const n = ORDEM_AMIGOS_PROLOGO.length;
    const states = [];
    for (let i = 0; i < n; i += 1) {
      const id = ORDEM_AMIGOS_PROLOGO[i];
      // Meia-lua na praia do berçário olhando para CHEGADA / mar a nordeste
      const frac = n > 1 ? i / (n - 1) : 0.5;
      const angArco = 0.72 * Math.PI + (frac - 0.5) * (Math.PI * 0.72);
      const raioArco = 11.5;
      const gx = PRAIA_DO_BERCARIO.x + Math.cos(angArco) * raioArco;
      const gz = PRAIA_DO_BERCARIO.z + Math.sin(angArco) * raioArco;
      const gy = Math.max(0, alturaDoTerreno(gx, gz));

      const origem = { x: PRAIA_DO_BERCARIO.x + 115 + i * 11, y: 38 + i * 2.5, z: PRAIA_DO_BERCARIO.z - 115 - i * 11 };
      const santuario = { x: -18 + (i - 3) * 14, y: 55 + (i % 2) * 5, z: 262 - 60 };

      let px = gx;
      let py = gy;
      let pz = gz;
      let rotY = Math.atan2(CHEGADA.x + 4 - gx, CHEGADA.z - 4 - gz);
      let pose = amigoFalando === id ? 'feliz' : 'parado';
      const tempoEntrada = 4.2 + i * 0.25;
      const inicioVolta = Math.max(tempoEntrada + 4, duracao - 4.0);

      if (tempo < tempoEntrada) {
        const u = Math.min(1, Math.max(0, tempo / tempoEntrada));
        const s = u * u * (3 - 2 * u);
        px = origem.x + (gx - origem.x) * s;
        py = origem.y + (gy - origem.y) * s;
        pz = origem.z + (gz - origem.z) * s;
        rotY = Math.atan2(gx - origem.x, gz - origem.z);
        pose = 'voando';
      } else if (tempo > inicioVolta) {
        const u = Math.min(1, Math.max(0, (tempo - inicioVolta) / Math.max(0.5, duracao - inicioVolta)));
        const s = u * u * (3 - 2 * u);
        px = gx + (santuario.x - gx) * s;
        py = gy + (santuario.y - gy) * s;
        pz = gz + (santuario.z - gz) * s;
        rotY = Math.atan2(santuario.x - gx, santuario.z - gz);
        pose = 'voando';
      }

      const distCam = posCam ? posTmpPrologo.set(px, py, pz).distanceTo(posCam) : i;
      states.push({ id, i, px, py, pz, rotY, pose, distCam });
    }

    // No máximo 2 dragões inteiros perto da câmera (e sempre o que está falando se possível); os demais em estátua.
    const ordenados = [...states].sort((a, b) => {
      if (a.id === amigoFalando) return -1;
      if (b.id === amigoFalando) return 1;
      return a.distCam - b.distCam;
    });
    const inteiros = new Set(ordenados.slice(0, 2).map(s => s.id));

    for (const s of states) {
      const d = modelosPrologo.get(s.id);
      const est = estatuasPrologo.get(s.id);
      const usarInteiro = inteiros.has(s.id) && modoQualidade !== 'leve';
      const sombra = usarInteiro && modoQualidade === 'bonito' && s.distCam <= 40;
      if (usarInteiro) {
        est.visible = false;
        d.raiz.visible = true;
        if (d.raiz.userData.castShadow !== sombra) {
          d.raiz.userData.castShadow = sombra;
          d.raiz.traverse((o) => { if (o.isMesh) o.castShadow = sombra; });
        }
        d.raiz.position.set(s.px, s.py, s.pz);
        d.raiz.rotation.y = s.rotY;
        aplicarPose(d, s.pose, t + s.i * 0.31, { noAr: s.pose === 'voando' });
      } else {
        d.raiz.visible = false;
        est.visible = true;
        for (const m of est.children) m.castShadow = false;
        est.position.set(s.px, s.py, s.pz);
        est.rotation.set(0, s.rotY, 0);
        est.scale.y = 1 + Math.sin(t * 2 + s.i) * 0.012;
      }
    }
  }

  function aplicarQualidade(modo) {
    modoQualidade = modo;
    if (grupoAgua) {
      grupoAgua.traverse((o) => {
        if (o.isMesh && o.material.transparent !== true) {
          o.receiveShadow = modoQualidade !== 'leve';
        }
      });
    }
  }
  aplicarQualidade(qualidade);

  let ultimoT = 0;

  function atualizar(t, estado, posCam, { mostrarTudo = false, movimentoReduzido = false, vistaChuva = false } = {}) {
    ultimoT = t;
    const dist = posCam ? Math.hypot(C.x - posCam.x, C.z - posCam.z) : 0;
    const visivel = mostrarTudo || dist <= DISTANCIA_VISIVEL;
    grupo.visible = visivel;
    if (!visivel) return;

    const aberta = Boolean(estado?.ilhaNova?.aberta);
    const mostrarMarFervendo = faseCarregada === 0 && aberta && (estado?.ilhaNova?.fase ?? 0) === 0;
    if (mostrarMarFervendo) {
      garantirMarFervendo();
      grupoMarFervendo.visible = true;
      if (!movimentoReduzido) {
        grupoMarFervendo.position.y = Math.sin(t * 2.2) * 0.08;
      } else {
        grupoMarFervendo.position.y = 0;
      }
    } else if (grupoMarFervendo) {
      grupoMarFervendo.visible = false;
    }

    if (grupoVaporCratera) {
      grupoVaporCratera.position.y = CRATERA.fundo + 2 + (movimentoReduzido ? 0 : Math.sin(t * 0.9) * 0.4);
    }

    atualizarNuvensCena(t, estado, { movimentoReduzido, vistaChuva });
    atualizarBercario(t, estado, { movimentoReduzido });
    atualizarFilhotes(t, estado, posCam, { movimentoReduzido });
  }

  // ---- Nuvens do Cap. 2 ----
  const grupoNuvens = new THREE.Group();
  grupoNuvens.name = 'nuvens-ilha-nova';
  grupo.add(grupoNuvens);
  const nuvensPecas = [];
  const NUVENS_VISTA_CHUVA = [[-6, 4, 0], [10, -3, 1], [2, -14, 2]];

  function garantirPoolNuvens(qtd) {
    while (nuvensPecas.length < qtd) {
      const idx = nuvensPecas.length;
      const g = nuvemDeChuva(idx, { altura: 34, largura: 22 });
      const riscos = g.children.find(c => c.isLineSegments) ?? null;
      const nuvemGrupo = g.children.find(c => !c.isLineSegments) ?? null;
      let matCinza = null;
      if (nuvemGrupo) {
        nuvemGrupo.traverse((m) => { if (m.isMesh && !matCinza) matCinza = m.material; });
      }
      g.visible = false;
      grupoNuvens.add(g);
      nuvensPecas.push({ grupo: g, riscos, nuvemGrupo, matCinza });
    }
  }

  function atualizarNuvensCena(t, estado, { movimentoReduzido = false, vistaChuva = false } = {}) {
    if (vistaChuva) {
      garantirPoolNuvens(NUVENS_VISTA_CHUVA.length);
      nuvensPecas.forEach((p, i) => {
        if (i < NUVENS_VISTA_CHUVA.length) {
          const [dx, dz] = NUVENS_VISTA_CHUVA[i];
          p.grupo.visible = true;
          p.grupo.position.set(C.x + dx, 84, C.z + dz);
          p.grupo.scale.setScalar(1);
          if (p.riscos) {
            p.riscos.visible = true;
            p.riscos.position.y = movimentoReduzido ? 0 : -((t * 14) % 3);
          }
        } else {
          p.grupo.visible = false;
        }
      });
      return;
    }

    const il = estado?.ilhaNova;
    const nuvens = il?.capitulo === 2 && ['nuvens', 'chuva', 'dormir'].includes(il.etapa)
      ? (il.dados?.nuvens ?? [])
      : [];
    if (nuvens.length === 0) {
      for (const p of nuvensPecas) p.grupo.visible = false;
      return;
    }

    garantirPoolNuvens(nuvens.length);
    const chovendo = il.etapa === 'chuva' || il.etapa === 'dormir';
    const tempoChuva = il.dados?.tempoChuva ?? 0;
    const juntaFator = chovendo ? Math.min(1, tempoChuva / 3) : 0;
    const riscosVisiveis = chovendo && tempoChuva >= 3 && tempoChuva < 40;

    nuvensPecas.forEach((p, i) => {
      const n = nuvens[i];
      if (!n) {
        p.grupo.visible = false;
        return;
      }
      p.grupo.visible = true;
      const dxAlvo = NUVENS_VISTA_CHUVA[i % 3][0];
      const dzAlvo = NUVENS_VISTA_CHUVA[i % 3][1];
      const px = chovendo ? n.x + (C.x + dxAlvo - n.x) * juntaFator : n.x;
      const py = chovendo ? n.y + (84 - n.y) * juntaFator : n.y;
      const pz = chovendo ? n.z + (C.z + dzAlvo - n.z) * juntaFator : n.z;
      p.grupo.position.set(px, py, pz);
      p.grupo.scale.setScalar(1 + juntaFator * 0.2);
      if (p.matCinza) {
        const tom = chovendo ? (1 - juntaFator * 0.22) : 1;
        p.matCinza.color.setHex(0x9aa4b0).multiplyScalar(tom);
      }
      if (p.riscos) {
        p.riscos.visible = riscosVisiveis;
        if (riscosVisiveis) {
          p.riscos.position.y = movimentoReduzido ? 0 : -((t * 14 + i * 0.9) % 3);
        }
      }
    });
  }

  // ---- Berçário e ovos ----
  let grupoBercario = null;
  let bercarioPosChave = '';
  const ovosMesh = new Map();
  const halosOvo = new Map();

  function garantirBercario(bx, bz) {
    const chave = `${bx},${bz}`;
    if (grupoBercario && bercarioPosChave === chave) return;
    if (grupoBercario) {
      grupo.remove(grupoBercario);
      grupoBercario = null;
      ovosMesh.clear();
      halosOvo.clear();
    }
    bercarioPosChave = chave;
    const y0 = chao(bx, bz);
    const relevo = (dx, dz) => chao(bx + dx, bz + dz) - y0;
    const dirMar = Math.atan2(CHEGADA.x - bx, CHEGADA.z - bz);
    const girar = (x, z) => [x * Math.cos(dirMar) + z * Math.sin(dirMar), -x * Math.sin(dirMar) + z * Math.cos(dirMar)];

    const brutoBase = new THREE.Group();
    brutoBase.add(discoNoChao(RAIO_DO_BERCARIO, 32, 0x6b5a4e, relevo, { acima: 0.07 }));
    const matPedra = new THREE.MeshStandardMaterial({ color: 0x2f2a2b, flatShading: true, roughness: 0.9 });
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2;
      const x = Math.cos(a) * (RAIO_DO_BERCARIO + 0.15);
      const z = Math.sin(a) * (RAIO_DO_BERCARIO + 0.15);
      const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26 + (i % 3) * 0.06, 0), matPedra);
      p.position.set(x, relevo(x, z) + 0.1, z);
      p.rotation.set(i, i * 0.7, 0);
      brutoBase.add(p);
    }

    grupoBercario = new THREE.Group();
    grupoBercario.name = 'bercario-ilha';
    grupoBercario.position.set(bx, y0, bz);
    const baseJunta = juntarComOrdem(brutoBase, { sombra: false });
    grupoBercario.add(baseJunta);

    const brilho = new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.9, depthWrite: false });
    ORDEM_DOS_OVOS.forEach((especie, i) => {
      const a = Math.PI * (0.1 + (i / (ORDEM_DOS_OVOS.length - 1)) * 0.8);
      const [x, z] = girar(Math.cos(a) * RAIO_DO_BERCARIO * 0.68, -Math.sin(a) * RAIO_DO_BERCARIO * 0.68 + 0.5);
      const o = juntarComOrdem(ovoDaEspecie(especie, 0.9), { sombra: false });
      o.name = `ovo-${especie}`;
      o.position.set(x, relevo(x, z) - 0.06, z);
      o.rotation.set(0.12 * Math.sin(i * 2), i * 0.8, 0.1 * Math.cos(i));
      grupoBercario.add(o);
      ovosMesh.set(especie, o);

      const halo = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 24), brilho);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(x, relevo(x, z) + 0.12, z);
      halo.visible = false;
      grupoBercario.add(halo);
      halosOvo.set(especie, halo);
    });
    grupo.add(grupoBercario);
  }

  let ovosVisiveisCena = null;
  let ovoChocandoEspecie = null;
  let ovoChocandoBalanco = 0;

  function atualizarBercario(t, estado, { movimentoReduzido = false } = {}) {
    const il = estado?.ilhaNova;
    const b = il?.bercario;
    if (!b) {
      if (grupoBercario) grupoBercario.visible = false;
      return;
    }
    garantirBercario(b.x, b.z);
    grupoBercario.visible = true;
    const filhotes = il.filhotes ?? {};
    const prontos = new Set(il.dados?.ovosProntos ?? []);
    for (const esp of ORDEM_DOS_OVOS) {
      const o = ovosMesh.get(esp);
      const halo = halosOvo.get(esp);
      if (!o || !halo) continue;
      const visivel = ovosVisiveisCena ? ovosVisiveisCena.has(esp) : !filhotes[esp];
      o.visible = visivel;
      halo.visible = visivel && prontos.has(esp);
      if (visivel && ovoChocandoEspecie === esp && !movimentoReduzido) {
        o.rotation.z = Math.sin(t * 24) * 0.25 * ovoChocandoBalanco;
      }
      if (halo.visible && !movimentoReduzido) {
        const s = 1 + Math.sin(t * 3.5) * 0.08;
        halo.scale.setScalar(s);
      }
    }
  }

  function atualizarCenaOvos(t, tempo, duracao = 24, posCam = null, bercario = null, { ativo = false, amigoFalando = null, ovosPostos = null } = {}) {
    if (!ativo) {
      ovosVisiveisCena = null;
      for (const d of modelosPrologo.values()) d.raiz.visible = false;
      for (const e of estatuasPrologo.values()) e.visible = false;
      return;
    }
    garantirPrologoDragoes();
    ovosVisiveisCena = ovosPostos ? new Set(ovosPostos) : new Set(ORDEM_DOS_OVOS);
    const b = bercario ?? PRAIA_DO_BERCARIO;
    const dirMar = Math.atan2(CHEGADA.x - b.x, CHEGADA.z - b.z);

    const n = ORDEM_DOS_OVOS.length;
    const states = [];
    for (let i = 0; i < n; i += 1) {
      const id = ORDEM_DOS_OVOS[i];
      const a = dirMar + Math.PI + (i - 3) * 0.32;
      const gx = b.x + Math.sin(a) * 8.5;
      const gz = b.z + Math.cos(a) * 8.5;
      const gy = chao(gx, gz);
      const origem = { x: b.x + 95 + i * 9, y: 36 + i * 2, z: b.z - 95 - i * 9 };
      const tempoEntrada = 2.6 + i * 0.25;
      const inicioVolta = Math.max(tempoEntrada + 4, duracao - 3.0);

      let px = gx;
      let py = gy;
      let pz = gz;
      let rotY = Math.atan2(b.x - gx, b.z - gz);
      let pose = amigoFalando === id ? 'feliz' : 'parado';
      if (tempo < tempoEntrada) {
        const u = Math.min(1, Math.max(0, tempo / tempoEntrada));
        const s = u * u * (3 - 2 * u);
        px = origem.x + (gx - origem.x) * s;
        py = origem.y + (gy - origem.y) * s;
        pz = origem.z + (gz - origem.z) * s;
        rotY = Math.atan2(gx - origem.x, gz - origem.z);
        pose = 'voando';
      } else if (tempo > inicioVolta) {
        const u = Math.min(1, Math.max(0, (tempo - inicioVolta) / Math.max(0.5, duracao - inicioVolta)));
        const s = u * u * (3 - 2 * u);
        const santuario = { x: -18 + (i - 3) * 14, y: 55, z: 202 };
        px = gx + (santuario.x - gx) * s;
        py = gy + (santuario.y - gy) * s;
        pz = gz + (santuario.z - gz) * s;
        rotY = Math.atan2(santuario.x - gx, santuario.z - gz);
        pose = 'voando';
      }
      const distCam = posCam ? posTmpPrologo.set(px, py, pz).distanceTo(posCam) : i;
      states.push({ id, i, px, py, pz, rotY, pose, distCam });
    }

    const ordenados = [...states].sort((a, b1) => {
      if (a.id === amigoFalando) return -1;
      if (b1.id === amigoFalando) return 1;
      return a.distCam - b1.distCam;
    });
    const inteiros = new Set(ordenados.slice(0, 2).map(s => s.id));
    for (const s of states) {
      const d = modelosPrologo.get(s.id);
      const est = estatuasPrologo.get(s.id);
      const usarInteiro = inteiros.has(s.id) && modoQualidade !== 'leve';
      if (usarInteiro) {
        est.visible = false;
        d.raiz.visible = true;
        const sombra = modoQualidade === 'bonito' && s.distCam <= 40;
        if (d.raiz.userData.castShadow !== sombra) {
          d.raiz.userData.castShadow = sombra;
          d.raiz.traverse((o) => { if (o.isMesh) o.castShadow = sombra; });
        }
        d.raiz.position.set(s.px, s.py, s.pz);
        d.raiz.rotation.y = s.rotY;
        aplicarPose(d, s.pose, t + s.i * 0.31, { noAr: s.pose === 'voando' });
      } else {
        d.raiz.visible = false;
        est.visible = true;
        for (const m of est.children) m.castShadow = false;
        est.position.set(s.px, s.py, s.pz);
        est.rotation.set(0, s.rotY, 0);
      }
    }
  }

  // ---- Filhotes na ilha e cena de chocar ----
  const modelosFilhotes = new Map();
  const estatuasFilhotes = new Map();
  const posFilhotesAtuais = {};
  const felizFilhoteAte = new Map();
  const posTmpFilhote = new THREE.Vector3();

  function garantirFilhote(especie) {
    if (modelosFilhotes.has(especie)) return;
    const d = montarDragao({ especie, idade: 0 });
    d.raiz.visible = false;
    cena.add(d.raiz);
    modelosFilhotes.set(especie, d);

    aplicarPose(d, 'sentado', 2);
    const est = estatuaDoDragao(d);
    est.visible = false;
    for (const m of est.children) m.receiveShadow = false;
    cena.add(est);
    estatuasFilhotes.set(especie, est);
  }

  function atualizarCenaChoca(t, tempo, especie, bercario, { ativo = false } = {}) {
    if (!ativo || !especie) {
      ovoChocandoEspecie = null;
      ovoChocandoBalanco = 0;
      return;
    }
    const b = bercario ?? PRAIA_DO_BERCARIO;
    const dirMar = Math.atan2(CHEGADA.x - b.x, CHEGADA.z - b.z);
    const ux = Math.sin(dirMar);
    const uz = Math.cos(dirMar);
    const px = Math.cos(dirMar);
    const pz = -Math.sin(dirMar);

    if (tempo < 1.5) {
      ovoChocandoEspecie = especie;
      ovoChocandoBalanco = Math.min(1, tempo / 1.5);
      ovosVisiveisCena = new Set(ORDEM_DOS_OVOS);
      const d = modelosFilhotes.get(especie);
      const est = estatuasFilhotes.get(especie);
      if (d) d.raiz.visible = false;
      if (est) est.visible = false;
    } else {
      ovoChocandoEspecie = null;
      ovoChocandoBalanco = 0;
      ovosVisiveisCena = new Set(ORDEM_DOS_OVOS.filter(e => e !== especie));
      garantirFilhote(especie);
      const d = modelosFilhotes.get(especie);
      const est = estatuasFilhotes.get(especie);
      if (est) est.visible = false;
      const fx = b.x + ux * 3.35;
      const fz = b.z + uz * 3.35;
      const fy = chao(fx, fz);
      const camX = b.x + ux * 9.5 + px * 1.2;
      const camZ = b.z + uz * 9.5 + pz * 1.2;
      d.raiz.visible = true;
      d.raiz.position.set(fx, fy, fz);
      d.raiz.rotation.y = Math.atan2(camX - fx, camZ - fz);
      aplicarPose(d, tempo < 3.2 ? 'feliz' : 'parado', t);
    }
  }

  function comemorarFilhote(especie, duracao = 2.5) {
    felizFilhoteAte.set(especie, ultimoT + duracao);
  }

  function atualizarFilhotes(t, estado, posCam, { movimentoReduzido = false } = {}) {
    if (ovoChocandoEspecie !== null || (ovosVisiveisCena !== null && !estado?.ilhaNova?.filhotes)) return;
    const filhotes = estado?.ilhaNova?.filhotes ?? {};
    const pJog = estado?.posicao ?? { x: 0, y: 0, z: 0 };
    for (const esp of ['brasa', 'nuvem', 'folha']) {
      const tem = Boolean(filhotes[esp]);
      const d = modelosFilhotes.get(esp);
      const est = estatuasFilhotes.get(esp);
      if (!tem) {
        if (d) d.raiz.visible = false;
        if (est) est.visible = false;
        delete posFilhotesAtuais[esp];
        continue;
      }
      garantirFilhote(esp);
      const md = modelosFilhotes.get(esp);
      const me = estatuasFilhotes.get(esp);
      const home = posicaoHomeFilhote(esp, estado.ilhaNova);
      const dJog = Math.hypot(pJog.x - home.x, pJog.z - home.z);
      const pertoJog = dJog < 10;
      const ang = t * 0.25 + (esp === 'nuvem' ? 2.1 : (esp === 'folha' ? 4.2 : 0));
      const rPasseio = pertoJog || movimentoReduzido ? 0 : 2.8;
      const fx = home.x + Math.cos(ang) * rPasseio;
      const fz = home.z + Math.sin(ang * 0.8) * rPasseio;
      const fy = chao(fx, fz);
      posFilhotesAtuais[esp] = { x: fx, y: fy, z: fz };
      const rotY = pertoJog
        ? Math.atan2(pJog.x - fx, pJog.z - fz)
        : (movimentoReduzido ? 0 : Math.atan2(-Math.sin(ang), Math.cos(ang * 0.8) * 0.8));

      const distCam = posCam ? posTmpFilhote.set(fx, fy, fz).distanceTo(posCam) : 0;
      const usarInteiro = modoQualidade !== 'leve' && distCam <= DISTANCIA_ESTATUA_FILHOTE;
      const feliz = (felizFilhoteAte.get(esp) ?? -1) > t;
      const pose = feliz ? 'feliz' : (pertoJog ? 'sentado' : 'andando');

      if (usarInteiro) {
        me.visible = false;
        md.raiz.visible = true;
        const sombra = modoQualidade === 'bonito' && distCam <= DISTANCIA_ESTATUA_FILHOTE;
        if (md.raiz.userData.castShadow !== sombra) {
          md.raiz.userData.castShadow = sombra;
          md.raiz.traverse((o) => { if (o.isMesh) o.castShadow = sombra; });
        }
        md.raiz.position.set(fx, fy, fz);
        md.raiz.rotation.y = rotY;
        aplicarPose(md, pose, t, { andando: pose === 'andando' });
      } else {
        md.raiz.visible = false;
        me.visible = true;
        for (const m of me.children) m.castShadow = false;
        me.position.set(fx, fy, fz);
        me.rotation.set(0, rotY, 0);
      }
    }
  }

  return {
    grupo,
    atualizar,
    atualizarCenaAmigos,
    atualizarCenaOvos,
    atualizarCenaChoca,
    comemorarFilhote,
    posicoesFilhotes: () => posFilhotesAtuais,
    aplicarQualidade,
    get faseCarregada() {
      return faseCarregada;
    },
  };
}
