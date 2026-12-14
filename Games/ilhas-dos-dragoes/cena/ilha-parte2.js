// cena/ilha-parte2.js — peças 3D fixas e progressivas da Parte 2 na Ilha Misteriosa.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ILHA_MISTERIOSA, LADOS, PRAIA_DO_BERCARIO } from '../ilha-misteriosa.js';
import { PISCINA, TUBO, VIVEIRO, pedrasDoRecife, pedraBoa } from '../ilha-parte2.js';
import { posicaoHomeFilhoteParte2 } from '../parte2.js';
import { animarBicho, criarBicho } from './bichos.js';
import { aplicarPose } from './dragao.js';
import { estatuaDoDragao, montarDragao } from './dragao-pele.js';
import { ovoDaEspecie } from './pecas-ilha.js';
import { bocaDoTubo, colunaDeBolhas, pedraDoRecife, piscinaNatural, viveiroDeCorais } from './pecas-parte2.js';
import { alga, rocha } from './pecas.js';
import { alturaDoTerreno, ilhasExtras } from '../mundo.js';

const DISTANCIA_VISIVEL = 1050;
const DISTANCIA_VIVEIRO = 350;
const DISTANCIA_ESTATUA = 16;
const GRAU = Math.PI / 180;
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));
const fora = (P, graus, dist) => ({
  x: P.x + Math.cos(graus * GRAU) * dist,
  z: P.z + Math.sin(graus * GRAU) * dist,
});

function chaveDoMaterial(mat, renderOrder, castShadow, receiveShadow) {
  const cor = mat.color ? mat.color.getHex() : 0xffffff;
  const rough = typeof mat.roughness === 'number' ? Math.round(mat.roughness * 100) : -1;
  const metal = typeof mat.metalness === 'number' ? Math.round(mat.metalness * 100) : -1;
  return [
    mat.isMeshBasicMaterial ? 'B' : 'S',
    cor,
    mat.transparent ? 1 : 0,
    Math.round((mat.opacity ?? 1) * 100),
    mat.depthWrite === false ? 0 : 1,
    mat.side ?? THREE.FrontSide,
    mat.flatShading ? 1 : 0,
    rough,
    metal,
    mat.vertexColors ? 1 : 0,
    renderOrder,
    castShadow ? 1 : 0,
    receiveShadow ? 1 : 0,
  ].join('|');
}

function inverterWinding(geo) {
  for (const nome of ['position', 'normal', 'color']) {
    const attr = geo.attributes[nome];
    if (!attr) continue;
    const arr = attr.array;
    const stride = attr.itemSize;
    for (let i = 0; i + 2 < attr.count; i += 3) {
      for (let k = 0; k < stride; k += 1) {
        const a = (i + 1) * stride + k;
        const b = (i + 2) * stride + k;
        const tmp = arr[a];
        arr[a] = arr[b];
        arr[b] = tmp;
      }
    }
    attr.needsUpdate = true;
  }
}

/** Mescla malhas agrupando por propriedades do material + ordem de desenho (reduz chamadas). */
function juntarPorMaterial(raiz, { qualidade = 'normal', sombraNoBonito = true } = {}) {
  raiz.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert();
  const grupos = new Map();
  const bon = qualidade === 'bonito';

  raiz.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const mat = mats[0];
    if (!mat) return;
    const transparent = Boolean(mat.transparent);
    const renderOrder = o.renderOrder || 0;
    const castShadow = Boolean(sombraNoBonito && bon && !transparent && renderOrder === 0 && o.castShadow !== false);
    const receiveShadow = Boolean(!transparent && renderOrder === 0 && o.receiveShadow !== false);

    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const usaCores = Boolean(mat.vertexColors && g.attributes.color);
    for (const nome of Object.keys(g.attributes)) {
      if (nome !== 'position' && nome !== 'normal' && !(usaCores && nome === 'color')) {
        g.deleteAttribute(nome);
      }
    }
    const local = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    g.applyMatrix4(local);
    if (local.determinant() < 0) inverterWinding(g);
    if (!g.attributes.normal) g.computeVertexNormals();

    const chave = chaveDoMaterial(mat, renderOrder, castShadow, receiveShadow);
    if (!grupos.has(chave)) {
      grupos.set(chave, {
        material: mat,
        renderOrder,
        castShadow,
        receiveShadow,
        opaco: !transparent && renderOrder === 0,
        podeSombraNoBonito: Boolean(sombraNoBonito && !transparent && renderOrder === 0 && o.castShadow !== false),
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
    if (!mesclada) continue;
    mesclada.computeBoundingSphere();
    const mesh = new THREE.Mesh(mesclada, item.material);
    mesh.renderOrder = item.renderOrder;
    mesh.castShadow = item.castShadow;
    mesh.receiveShadow = item.receiveShadow;
    mesh.userData.podeSombraNoBonito = item.podeSombraNoBonito;
    saida.add(mesh);
  }
  return saida;
}

function limparGrupo(grupo) {
  if (!grupo) return;
  grupo.traverse((o) => {
    if (o.isMesh && o.geometry) o.geometry.dispose();
  });
}

function parte2AtivaNoMundo() {
  return ilhasExtras().some(i => i.id === 'misteriosa' && Array.isArray(i.marcas));
}

/** Cria e gerencia as peças 3D fixas e do recife da Parte 2 na Ilha Misteriosa. */
export function criarIlhaParte2Cena(cena, { qualidade = 'normal' } = {}) {
  let modoQualidade = qualidade;
  const raiz = new THREE.Group();
  raiz.name = 'ilha-parte2-cena';
  raiz.visible = false;
  cena.add(raiz);

  const raizViveiro = new THREE.Group();
  raizViveiro.name = 'viveiro-parte2-cena';
  raizViveiro.visible = false;
  cena.add(raizViveiro);

  let grupoTubo = null;
  let grupoRecife = null;
  let assinaturaRecife = null;
  let grupoViveiro = null;
  let assinaturaViveiro = null;
  let grupoPiscina = null;
  let assinaturaPiscina = null;
  const peixesPiscina = [];
  let estatuaPeixes = null;

  const modelosFilhotes = new Map();
  const estatuasFilhotes = new Map();
  const posFilhotesAtuais = {};
  const felizFilhoteAte = new Map();
  const posTmp = new THREE.Vector3();
  let ultimoT = 0;

  let cenaOvoAgua = null;

  function garantirViveiro(marcas, recifeLista) {
    const temRecife = Array.isArray(marcas) && marcas.includes('recife');
    const mudas = temRecife ? 4 : Math.max(4, 12 - (Array.isArray(recifeLista) ? recifeLista.length : 0));
    const ass = `${mudas}`;
    if (ass === assinaturaViveiro && grupoViveiro) return;
    assinaturaViveiro = ass;

    if (grupoViveiro) {
      raizViveiro.remove(grupoViveiro);
      limparGrupo(grupoViveiro);
      grupoViveiro = null;
    }

    const y0 = alturaDoTerreno(VIVEIRO.x, VIVEIRO.z);
    const cru = new THREE.Group();
    const viv = viveiroDeCorais({ fundo: Math.max(1, -y0), mudas });
    viv.position.set(VIVEIRO.x, y0, VIVEIRO.z);
    viv.rotation.y = VIVEIRO.giro;
    cru.add(viv);
    grupoViveiro = juntarPorMaterial(cru, { qualidade: modoQualidade, sombraNoBonito: true });
    grupoViveiro.name = 'viveiro-de-corais-cena';
    raizViveiro.add(grupoViveiro);
  }

  function garantirPiscina(marcas, vistaPiscina = false) {
    const ativa = vistaPiscina || (Array.isArray(marcas) && marcas.includes('recife'));
    if (!ativa) {
      if (grupoPiscina) grupoPiscina.visible = false;
      return;
    }
    if (!grupoPiscina || assinaturaPiscina !== '1') {
      assinaturaPiscina = '1';
      if (grupoPiscina) {
        raiz.remove(grupoPiscina);
        limparGrupo(grupoPiscina);
      }
      const y0 = alturaDoTerreno(PISCINA.x, PISCINA.z);
      const cru = new THREE.Group();
      const pisc = piscinaNatural({
        raio: PISCINA.raio,
        y0,
        relevo: (dx, dz) => alturaDoTerreno(PISCINA.x + dx, PISCINA.z + dz) - y0,
      });
      pisc.position.set(PISCINA.x, y0, PISCINA.z);
      cru.add(pisc);
      grupoPiscina = juntarPorMaterial(cru, { qualidade: modoQualidade, sombraNoBonito: true });
      grupoPiscina.name = 'piscina-natural-cena';
      raiz.add(grupoPiscina);

      if (peixesPiscina.length === 0) {
        const cruPeixes = new THREE.Group();
        for (let i = 0; i < 6; i += 1) {
          const a = i * 1.1;
          const r = 1 + (i % 3);
          const p = criarBicho('peixe-palhaco');
          p.raiz.scale.setScalar(0.9);
          p.raiz.position.set(PISCINA.x + Math.cos(a) * r, -0.45, PISCINA.z + Math.sin(a) * r);
          p.raiz.rotation.y = a + Math.PI / 2;
          grupoPiscina.add(p.raiz);
          peixesPiscina.push({ bicho: p, raio: r, fase: a, vel: 0.45 + (i % 2) * 0.15 });

          const clone = p.raiz.clone();
          cruPeixes.add(clone);
        }
        estatuaPeixes = juntarPorMaterial(cruPeixes, { qualidade: 'normal', sombraNoBonito: false });
        estatuaPeixes.visible = false;
        grupoPiscina.add(estatuaPeixes);
      }
    }
    grupoPiscina.visible = true;
  }

  function atualizarPeixesPiscina(t, posCamera, { movimentoReduzido = false, vistaPiscina = false } = {}) {
    if (!grupoPiscina || !grupoPiscina.visible) return;
    const dist = posCamera ? Math.hypot(posCamera.x - PISCINA.x, posCamera.z - PISCINA.z) : 0;
    const animar = vistaPiscina || (dist <= DISTANCIA_ESTATUA && modoQualidade !== 'leve');
    if (estatuaPeixes) estatuaPeixes.visible = !animar;
    for (let i = 0; i < peixesPiscina.length; i += 1) {
      const item = peixesPiscina[i];
      item.bicho.raiz.visible = animar;
      if (!animar) continue;
      const a = item.fase + (movimentoReduzido ? 0 : t * item.vel);
      item.bicho.raiz.position.set(
        PISCINA.x + Math.cos(a) * item.raio,
        -0.45 + (movimentoReduzido ? 0 : Math.sin(t * 2 + i) * 0.05),
        PISCINA.z + Math.sin(a) * item.raio,
      );
      item.bicho.raiz.rotation.y = -a;
      if (!movimentoReduzido) animarBicho('peixe-palhaco', item.bicho, t + i * 0.4);
    }
  }

  function garantirTubo() {
    if (grupoTubo) return;
    const cru = new THREE.Group();
    const tubo = bocaDoTubo({ largura: TUBO.largura, comprimento: TUBO.comprimento });
    tubo.position.set(TUBO.x, TUBO.y, TUBO.z);
    tubo.rotation.y = TUBO.giro;
    cru.add(tubo);
    grupoTubo = juntarPorMaterial(cru, { qualidade: modoQualidade, sombraNoBonito: true });
    grupoTubo.name = 'tubo-ilha-parte2';
    raiz.add(grupoTubo);
  }

  function reconstruirRecife(marcas, recifeLista, vistaRecife = false) {
    const pedrasComMuda = new Set(Array.isArray(recifeLista) ? recifeLista : []);
    if (vistaRecife && pedrasComMuda.size === 0) pedrasComMuda.add(0);
    const mostrarBolhas = !Array.isArray(marcas) || !marcas.includes('recife');
    const assinatura = `${mostrarBolhas ? '1' : '0'}|${vistaRecife ? '1' : '0'}|${[...pedrasComMuda].sort((a, b) => a - b).join(',')}`;
    if (assinatura === assinaturaRecife && grupoRecife) return;
    assinaturaRecife = assinatura;

    if (grupoRecife) {
      raiz.remove(grupoRecife);
      limparGrupo(grupoRecife);
      grupoRecife = null;
    }

    const cru = new THREE.Group();
    const pedras = pedrasDoRecife();
    const boas = [];
    for (let i = 0; i < pedras.length; i += 1) {
      const p = pedras[i];
      const y0 = alturaDoTerreno(p.x, p.z);
      const comMuda = pedrasComMuda.has(i);
      if (pedraBoa(p.prof, 'aventura')) boas.push(p);
      const pedra = pedraDoRecife({ comMuda, i });
      pedra.position.set(p.x, y0, p.z);
      pedra.scale.setScalar(1.5);
      pedra.rotation.y = i * 1.3;
      cru.add(pedra);

      if (mostrarBolhas && !comMuda && y0 < -0.3) {
        const bolhas = colunaDeBolhas(Math.max(0.5, -y0), i);
        bolhas.position.set(p.x, y0, p.z);
        cru.add(bolhas);
      }
    }

    // Algas perto das primeiras pedras boas do recife (mesmo conjunto da R2, mescladas em grupoRecife)
    for (const [idxP, p] of boas.slice(0, 3).entries()) {
      for (let k = 0; k < 3; k += 1) {
        const qx = p.x + Math.cos(k * 2.1 + idxP) * 2.6;
        const qz = p.z + Math.sin(k * 2.1 + idxP) * 2.6;
        const al = alga();
        al.position.set(qx, alturaDoTerreno(qx, qz), qz);
        al.rotation.y = k;
        al.scale.setScalar(0.8);
        cru.add(al);
      }
    }

    grupoRecife = juntarPorMaterial(cru, { qualidade: modoQualidade, sombraNoBonito: true });
    grupoRecife.name = 'recife-ilha-parte2';
    raiz.add(grupoRecife);
  }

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

  function comemorarFilhote(especie, duracao = 2.5) {
    felizFilhoteAte.set(especie, ultimoT + duracao);
  }

  function atualizarFilhotesParte2(t, estado, posCamera, { movimentoReduzido = false, ocultarEspecie = null } = {}) {
    const filhotes = estado?.ilhaNova?.filhotes ?? {};
    const pJog = estado?.posicao ?? { x: 0, y: 0, z: 0 };
    for (const esp of ['agua']) {
      const tem = Boolean(filhotes[esp]) && ocultarEspecie !== esp;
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
      const home = posicaoHomeFilhoteParte2(esp);
      const dJog = Math.hypot(pJog.x - home.x, pJog.z - home.z);
      const pertoJog = dJog < 10;
      const ang = t * 0.45;
      const rPasseio = pertoJog || movimentoReduzido ? 0 : 2.8;
      const fx = home.x + Math.cos(ang) * rPasseio;
      const fz = home.z + Math.sin(ang) * rPasseio;
      const fy = -0.15;
      posFilhotesAtuais[esp] = { x: fx, y: fy, z: fz };
      const rotY = pertoJog
        ? Math.atan2(pJog.x - fx, pJog.z - fz)
        : (movimentoReduzido ? 0 : -ang);

      const distCam = posCamera ? posTmp.set(fx, fy, fz).distanceTo(posCamera) : 0;
      const usarInteiro = modoQualidade !== 'leve' && distCam <= DISTANCIA_ESTATUA;
      const feliz = (felizFilhoteAte.get(esp) ?? -1) > t;
      const pose = feliz ? 'feliz' : (pertoJog ? 'parado' : 'planando');

      if (usarInteiro) {
        me.visible = false;
        md.raiz.visible = true;
        const sombra = modoQualidade === 'bonito' && distCam <= DISTANCIA_ESTATUA;
        if (md.raiz.userData.castShadow !== sombra) {
          md.raiz.userData.castShadow = sombra;
          md.raiz.traverse((o) => { if (o.isMesh) o.castShadow = sombra; });
        }
        md.raiz.position.set(fx, fy, fz);
        md.raiz.rotation.y = rotY;
        aplicarPose(md, pose, t, { inclinacao: pose === 'planando' ? 0.1 : 0 });
      } else {
        md.raiz.visible = false;
        me.visible = true;
        for (const m of me.children) m.castShadow = false;
        me.position.set(fx, fy, fz);
        me.rotation.set(0, rotY, 0);
      }
    }
  }

  function garantirCenaOvoAgua() {
    if (cenaOvoAgua) return cenaOvoAgua;
    const grupo = new THREE.Group();
    grupo.name = 'cena-ovo-agua';
    grupo.visible = false;

    const ovoEm = fora(PISCINA, LADOS.piscina + 150, 2.2);
    const pedra = rocha(0x5a504c);
    pedra.scale.set(0.9, 0.45, 0.8);
    pedra.position.set(ovoEm.x, alturaDoTerreno(ovoEm.x, ovoEm.z), ovoEm.z);
    grupo.add(pedra);

    const ovo = ovoDaEspecie('agua', 0.95);
    ovo.rotation.z = 0.5;
    ovo.position.set(ovoEm.x - 0.1, 0.1, ovoEm.z);
    grupo.add(ovo);

    const adulto = montarDragao({ especie: 'agua', idade: 1 });
    const ovoPatas = ovoDaEspecie('agua', 0.82);
    ovoPatas.position.set(0, -adulto.parametros.P.corpoAlt * 0.25, adulto.parametros.P.corpoComp * 0.82);
    adulto.partes.corpoG.add(ovoPatas);
    grupo.add(adulto.raiz);

    const filhote = montarDragao({ especie: 'agua', idade: 0 });
    filhote.raiz.visible = false;
    grupo.add(filhote.raiz);

    cena.add(grupo);
    cenaOvoAgua = { grupo, ovo, ovoPatas, adulto, filhote, ovoEm };
    return cenaOvoAgua;
  }

  function atualizarCenaOvoAgua(t, tempo, estado, _posCam, { ativo = false } = {}) {
    if (!ativo) {
      if (cenaOvoAgua) cenaOvoAgua.grupo.visible = false;
      return;
    }
    const c = garantirCenaOvoAgua();
    c.grupo.visible = true;

    const b = estado?.ilhaNova?.bercario ?? PRAIA_DO_BERCARIO;
    const dirB = chao(b.x, b.z);
    const destAdulto = fora(PISCINA, LADOS.piscina - 40, 2.5);
    const E = fora(PISCINA, LADOS.piscina + 180, PISCINA.raio + 8);
    const giroPara = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);

    if (tempo < 4.5) {
      const u = Math.min(1, Math.max(0, tempo / 4.5));
      const s = u * u * (3 - 2 * u);
      const ax = b.x + (destAdulto.x - b.x) * s;
      const ay = (dirB + 4) + (-0.85 - (dirB + 4)) * s + Math.sin(u * Math.PI) * 14;
      const az = b.z + (destAdulto.z - b.z) * s;
      c.adulto.raiz.position.set(ax, ay, az);
      c.adulto.raiz.rotation.y = giroPara(b.x, b.z, destAdulto.x, destAdulto.z);
      aplicarPose(c.adulto, 'voando', t, { noAr: true });
      c.ovoPatas.visible = true;
      c.ovo.visible = false;
      c.filhote.raiz.visible = false;
    } else if (tempo < 8.2) {
      c.adulto.raiz.position.set(destAdulto.x, -0.85, destAdulto.z);
      c.adulto.raiz.rotation.y = giroPara(destAdulto.x, destAdulto.z, E.x, E.z);
      aplicarPose(c.adulto, 'parado', t);
      c.ovoPatas.visible = false;
      c.ovo.visible = true;
      const bal = tempo >= 6.2 ? Math.sin(t * 24) * 0.25 * Math.min(1, (tempo - 6.2) / 1.5) : 0;
      c.ovo.rotation.z = 0.5 + bal;
      c.filhote.raiz.visible = false;
    } else {
      c.adulto.raiz.position.set(destAdulto.x, -0.85, destAdulto.z);
      c.adulto.raiz.rotation.y = giroPara(destAdulto.x, destAdulto.z, E.x, E.z);
      aplicarPose(c.adulto, 'feliz', t);
      c.ovoPatas.visible = false;
      c.ovo.visible = false;
      c.filhote.raiz.visible = true;
      c.filhote.raiz.position.set(c.ovoEm.x, 0.25, c.ovoEm.z);
      c.filhote.raiz.rotation.y = giroPara(c.ovoEm.x, c.ovoEm.z, E.x, E.z);
      aplicarPose(c.filhote, 'feliz', t);
    }
  }

  function atualizar(t, estado, posCamera, {
    movimentoReduzido = false,
    vistaRecife = false,
    vistaPiscina = false,
    ocultarFilhoteEspecie = null,
  } = {}) {
    ultimoT = t;
    const ativa = parte2AtivaNoMundo() || vistaRecife || vistaPiscina;
    if (!ativa) {
      raiz.visible = false;
      raizViveiro.visible = false;
      return;
    }
    const p2 = estado?.ilhaNova?.parte2;
    const marcas = p2?.marcas ?? [];
    const recifeLista = p2?.recife ?? [];

    const distViv = posCamera ? Math.hypot(posCamera.x - VIVEIRO.x, posCamera.z - VIVEIRO.z) : 0;
    if (distViv <= DISTANCIA_VIVEIRO) {
      garantirViveiro(marcas, recifeLista);
      raizViveiro.visible = true;
    } else {
      raizViveiro.visible = false;
    }

    const dist = posCamera
      ? Math.hypot(posCamera.x - ILHA_MISTERIOSA.x, posCamera.z - ILHA_MISTERIOSA.z)
      : 0;
    if (dist > DISTANCIA_VISIVEL) {
      raiz.visible = false;
      atualizarFilhotesParte2(t, estado, posCamera, { movimentoReduzido, ocultarEspecie: ocultarFilhoteEspecie });
      return;
    }

    garantirTubo();
    reconstruirRecife(marcas, recifeLista, vistaRecife);
    garantirPiscina(marcas, vistaPiscina);
    atualizarPeixesPiscina(t, posCamera, { movimentoReduzido, vistaPiscina });
    atualizarFilhotesParte2(t, estado, posCamera, { movimentoReduzido, ocultarEspecie: ocultarFilhoteEspecie });
    raiz.visible = true;
  }

  function aplicarQualidade(q) {
    modoQualidade = q;
    const bon = q === 'bonito';
    for (const r of [raiz, raizViveiro]) {
      r.traverse((o) => {
        if (o.isMesh && o.userData.podeSombraNoBonito) {
          o.castShadow = bon;
        }
      });
    }
  }

  function descartar() {
    limparGrupo(raiz);
    limparGrupo(raizViveiro);
    cena.remove(raiz);
    cena.remove(raizViveiro);
    if (cenaOvoAgua) {
      limparGrupo(cenaOvoAgua.grupo);
      cena.remove(cenaOvoAgua.grupo);
    }
    for (const d of modelosFilhotes.values()) cena.remove(d.raiz);
    for (const e of estatuasFilhotes.values()) cena.remove(e);
  }

  return {
    raiz,
    atualizar,
    atualizarCenaOvoAgua,
    comemorarFilhote,
    posicoesFilhotes: () => posFilhotesAtuais,
    aplicarQualidade,
    descartar,
  };
}
