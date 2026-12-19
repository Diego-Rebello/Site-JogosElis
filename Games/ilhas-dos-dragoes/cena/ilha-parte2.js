// cena/ilha-parte2.js — peças 3D fixas e progressivas da Parte 2 na Ilha Misteriosa.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BLOCOS_GELEIRA } from '../amigos.js';
import { ILHA_MISTERIOSA, LADOS, PRAIA_DO_BERCARIO } from '../ilha-misteriosa.js';
import {
  CAPIM_SECO, CAPINZAL, CASA_DOS_BICHOS, CASINHA, NINHO_TARTARUGA, PISCINA,
  TARTARUGA_DA_LAGOA, TUBO, VIVEIRO, pedrasDoRecife, pedraBoa,
} from '../ilha-parte2.js';
import { posicaoHomeFilhoteParte2 } from '../parte2.js';
import { animarBicho, criarBicho } from './bichos.js';
import { aplicarPose } from './dragao.js';
import { estatuaDoDragao, montarDragao } from './dragao-pele.js';
import { ovoDaEspecie } from './pecas-ilha.js';
import {
  blocoDeGelo, bocaDoTubo, caminhoDeLuz, capimSeco, casinhaDeGelo, colunaDeBolhas,
  fardoDePalha, ninhoDeTartaruga, nuvemDeGafanhotos, pedraDoRecife, piscinaNatural,
  rastroDeTartaruga, viveiroDeCorais,
} from './pecas-parte2.js';
import { alga, rocha, samambaia } from './pecas.js';
import { alturaDoTerreno, ilhasExtras } from '../mundo.js';

const DISTANCIA_VISIVEL = 1050;
const DISTANCIA_VIVEIRO = 350;
const DISTANCIA_CASA_GAF = 250;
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

  const raizGafCasa = new THREE.Group();
  raizGafCasa.name = 'gafanhoto-casa-parte2';
  raizGafCasa.visible = false;
  cena.add(raizGafCasa);

  const raizSeguindo = new THREE.Group();
  raizSeguindo.name = 'bicho-seguindo-parte2';
  raizSeguindo.visible = false;
  cena.add(raizSeguindo);

  const raizGeleira = new THREE.Group();
  raizGeleira.name = 'geleira-parte2';
  raizGeleira.visible = false;
  cena.add(raizGeleira);

  const raizTartaruga = new THREE.Group();
  raizTartaruga.name = 'tartaruga-parte2';
  raizTartaruga.visible = false;
  cena.add(raizTartaruga);

  let grupoTubo = null;
  let grupoOvoTubo = null;
  let grupoRecife = null;
  let assinaturaRecife = null;
  let grupoViveiro = null;
  let assinaturaViveiro = null;
  let grupoPiscina = null;
  let assinaturaPiscina = null;
  const peixesPiscina = [];
  let estatuaPeixes = null;

  let gafCasaAnim = null;
  let gafCasaEstatua = null;
  let gafCasaIniciado = false;

  let grupoCadeia = null;
  let assinaturaCadeia = null;
  let gafCapAnim = null;
  let gafCapEstatua = null;
  let calangoCap = null;
  let calangoCapEstatua = null;
  let gaviaoCap = null;
  let beijaCap = null;

  const modelosSeguindo = new Map();
  let cenaOvoCristal = null;

  let grupoCapimSeco = null;
  let grupoCasinha = null;
  let assinaturaCasinha = '';
  let geleiraIniciada = false;
  let blocoNoAmigoGelo = null;
  let cenaOvoGelo = null;

  let bichoTartaruga = null;
  let grupoNinhoAberto = null;
  let grupoNinhoFechado = null;
  let grupoRastro = null;
  let grupoTartaruguinhas = null;
  const itensTartaruguinhas = [];
  let luzLuaPonto = null;
  let grupoCaminhoLuz = null;
  let cenaTartarugaBotar = null;
  let cenaOvoLua = null;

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

    const dentro = fora(TUBO, LADOS.tubo + 180, 3.2);
    grupoOvoTubo = new THREE.Group();
    grupoOvoTubo.name = 'ovo-tubo-parte2';
    grupoOvoTubo.visible = false;
    const ovo = ovoDaEspecie('cristal', 1.0);
    ovo.position.set(dentro.x, TUBO.y - 0.1, dentro.z);
    const luz = new THREE.PointLight(0xd6b8ff, 18, 9, 1.6);
    luz.position.set(dentro.x, TUBO.y + 0.9, dentro.z);
    grupoOvoTubo.add(ovo, luz);
    raiz.add(grupoOvoTubo);
  }

  function compactarNuvem(nuvem, esc = 1.6) {
    const grupo = new THREE.Group();
    for (const q of nuvem.children) {
      const m = juntarPorMaterial(q, { qualidade: modoQualidade, sombraNoBonito: false });
      m.position.copy(q.position);
      m.rotation.copy(q.rotation);
      m.userData.baseY = q.position.y;
      grupo.add(m);
    }
    grupo.scale.setScalar(esc);
    const est = juntarPorMaterial(nuvem, { qualidade: 'normal', sombraNoBonito: false });
    est.scale.setScalar(esc);
    est.visible = false;
    return { anim: grupo, estatua: est };
  }

  function atualizarGafCasa(t, p2, posCamera, { movimentoReduzido = false } = {}) {
    const casa = CASA_DOS_BICHOS.gafanhoto;
    const naLista = (p2?.dados?.bichosNaIlha ?? []).includes('gafanhoto');
    const seguindo = p2?.dados?.seguindo?.bicho === 'gafanhoto';
    const mostrar = p2?.capitulo === 5 && !naLista && !seguindo;
    const dist = posCamera ? Math.hypot(posCamera.x - casa.x, posCamera.z - casa.z) : 0;
    if (!mostrar || dist > DISTANCIA_CASA_GAF) {
      raizGafCasa.visible = false;
      return;
    }
    if (!gafCasaIniciado) {
      gafCasaIniciado = true;
      const nuv = nuvemDeGafanhotos(7, 1.8);
      const { anim, estatua } = compactarNuvem(nuv, 1.6);
      const y0 = chao(casa.x, casa.z) + 0.1;
      anim.position.set(casa.x, y0, casa.z);
      estatua.position.set(casa.x, y0, casa.z);
      gafCasaAnim = anim;
      gafCasaEstatua = estatua;
      raizGafCasa.add(anim, estatua);
    }
    raizGafCasa.visible = true;
    const animar = dist <= DISTANCIA_ESTATUA && modoQualidade !== 'leve';
    if (gafCasaAnim) gafCasaAnim.visible = animar;
    if (gafCasaEstatua) gafCasaEstatua.visible = !animar;
    if (animar && gafCasaAnim && !movimentoReduzido) {
      gafCasaAnim.children.forEach((m, i) => {
        m.position.y = (m.userData.baseY ?? 0) + Math.abs(Math.sin(t * 4.5 + i * 1.1)) * 0.28;
      });
    }
  }

  function atualizarCadeiaCapinzal(t, p2, posCamera, nivel, { movimentoReduzido = false, vistaCadeia = false } = {}) {
    const temMarca = Array.isArray(p2?.marcas) && p2.marcas.includes('cadeia');
    const traz = new Set(p2?.dados?.bichosNaIlha ?? []);
    const temGaf = vistaCadeia || temMarca || traz.has('gafanhoto');
    const temCal = vistaCadeia || temMarca || traz.has('calango');
    const temGav = vistaCadeia || temMarca || traz.has('gaviao');
    const temBei = !vistaCadeia && (traz.has('beija-flor') || (temMarca && nivel === 'desafio'));
    const ass = `${temGaf ? 1 : 0}|${temCal ? 1 : 0}|${temGav ? 1 : 0}|${temBei ? 1 : 0}|${vistaCadeia ? 1 : 0}`;

    if (!temGaf && !temCal && !temGav && !temBei) {
      if (grupoCadeia) grupoCadeia.visible = false;
      return;
    }

    if (ass !== assinaturaCadeia || !grupoCadeia) {
      assinaturaCadeia = ass;
      if (grupoCadeia) {
        raiz.remove(grupoCadeia);
        limparGrupo(grupoCadeia);
      }
      grupoCadeia = new THREE.Group();
      grupoCadeia.name = 'cadeia-capinzal-parte2';
      gafCapAnim = null;
      gafCapEstatua = null;
      calangoCap = null;
      calangoCapEstatua = null;
      gaviaoCap = null;
      beijaCap = null;

      const K = CAPINZAL;
      const yK = chao(K.x, K.z);

      if (temGaf) {
        const { anim, estatua } = compactarNuvem(nuvemDeGafanhotos(8, 1.8), 1.6);
        anim.position.set(K.x, yK + 0.1, K.z);
        estatua.position.set(K.x, yK + 0.1, K.z);
        gafCapAnim = anim;
        gafCapEstatua = estatua;
        grupoCadeia.add(anim, estatua);
      }
      if (temCal) {
        const pCal = fora(K, LADOS.bercario - 60, 3.5);
        const yCal = chao(pCal.x, pCal.z);
        const cruPedra = new THREE.Group();
        const pedra = rocha(0x6f6863);
        pedra.scale.set(1.3, 0.7, 1.1);
        pedra.position.set(pCal.x, yCal - 0.1, pCal.z);
        cruPedra.add(pedra);
        const pedraM = juntarPorMaterial(cruPedra, { qualidade: modoQualidade, sombraNoBonito: true });
        grupoCadeia.add(pedraM);

        calangoCap = criarBicho('calango');
        calangoCap.raiz.scale.setScalar(1.3);
        calangoCap.raiz.position.set(pCal.x, yCal + 0.55, pCal.z);
        calangoCap.raiz.rotation.y = Math.atan2(K.x - pCal.x, K.z - pCal.z);
        grupoCadeia.add(calangoCap.raiz);

        calangoCapEstatua = juntarPorMaterial(calangoCap.raiz.clone(), { qualidade: 'normal', sombraNoBonito: false });
        calangoCapEstatua.position.copy(calangoCap.raiz.position);
        calangoCapEstatua.rotation.copy(calangoCap.raiz.rotation);
        calangoCapEstatua.visible = false;
        grupoCadeia.add(calangoCapEstatua);
      }
      if (temGav) {
        gaviaoCap = criarBicho('gaviao');
        gaviaoCap.raiz.scale.setScalar(1.6);
        if (vistaCadeia) {
          const vP = fora(K, LADOS.bercario + 150, 3);
          gaviaoCap.raiz.position.set(vP.x, yK + 9, vP.z);
          gaviaoCap.raiz.rotation.y = 2.2;
        } else {
          gaviaoCap.raiz.position.set(K.x, yK + 9, K.z);
        }
        grupoCadeia.add(gaviaoCap.raiz);
      }
      if (temBei) {
        const pBei = fora(K, LADOS.bercario + 80, 4.5);
        beijaCap = criarBicho('beija-flor');
        beijaCap.raiz.scale.setScalar(1.5);
        beijaCap.raiz.position.set(pBei.x, chao(pBei.x, pBei.z) + 2.2, pBei.z);
        grupoCadeia.add(beijaCap.raiz);
      }
      raiz.add(grupoCadeia);
    }

    grupoCadeia.visible = true;
    const dist = posCamera ? Math.hypot(posCamera.x - CAPINZAL.x, posCamera.z - CAPINZAL.z) : 0;
    const animar = !vistaCadeia && dist <= DISTANCIA_ESTATUA && modoQualidade !== 'leve';
    if (gafCapAnim && gafCapEstatua) {
      gafCapAnim.visible = animar;
      gafCapEstatua.visible = !animar;
      if (animar && !movimentoReduzido) {
        gafCapAnim.children.forEach((m, i) => {
          m.position.y = (m.userData.baseY ?? 0) + Math.abs(Math.sin(t * 4.5 + i * 1.1)) * 0.28;
        });
      }
    }
    if (calangoCap && calangoCapEstatua) {
      const animCal = vistaCadeia || animar;
      calangoCap.raiz.visible = animCal;
      calangoCapEstatua.visible = !animCal;
      if (!vistaCadeia && animar && !movimentoReduzido) animarBicho('calango', calangoCap, t);
    }
    if (gaviaoCap) {
      if (vistaCadeia) {
        animarBicho('gaviao', gaviaoCap, movimentoReduzido ? 0 : t);
      } else {
        const yK = chao(CAPINZAL.x, CAPINZAL.z);
        const a = movimentoReduzido ? 0 : t * 0.45;
        gaviaoCap.raiz.position.set(
          CAPINZAL.x + Math.cos(a) * 9,
          yK + 9 + Math.sin(t * 1.6) * 0.4,
          CAPINZAL.z + Math.sin(a) * 9,
        );
        gaviaoCap.raiz.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
        if (!movimentoReduzido && dist <= 45) animarBicho('gaviao', gaviaoCap, t);
      }
    }
    if (beijaCap) {
      const pBei = fora(CAPINZAL, LADOS.bercario + 80, 4.5);
      beijaCap.raiz.position.y = chao(pBei.x, pBei.z) + 2.2 + (movimentoReduzido ? 0 : Math.sin(t * 3.5) * 0.2);
      if (animar && !movimentoReduzido) animarBicho('beija-flor', beijaCap, t);
    }
  }

  function obterModeloSeguindo(bicho) {
    if (modelosSeguindo.has(bicho)) return modelosSeguindo.get(bicho);
    let obj;
    if (bicho === 'gafanhoto') {
      const { anim } = compactarNuvem(nuvemDeGafanhotos(7, 1.5), 1.5);
      obj = { tipo: 'nuvem', raiz: anim };
    } else {
      const b = criarBicho(bicho);
      b.raiz.scale.setScalar(bicho === 'gaviao' ? 1.6 : (bicho === 'calango' ? 1.25 : 1.45));
      obj = { tipo: 'bicho', id: bicho, bicho: b, raiz: b.raiz };
    }
    obj.raiz.visible = false;
    raizSeguindo.add(obj.raiz);
    modelosSeguindo.set(bicho, obj);
    return obj;
  }

  function atualizarSeguindoParte2(t, p2, modeloCristal, { movimentoReduzido = false } = {}) {
    const seg = p2?.capitulo === 5 && p2?.etapa === 'cantar' ? p2.dados?.seguindo : null;
    if (!seg) {
      raizSeguindo.visible = false;
      return;
    }
    raizSeguindo.visible = true;
    const item = obterModeloSeguindo(seg.bicho);
    for (const [id, m] of modelosSeguindo) m.raiz.visible = id === seg.bicho;

    if (seg.nasCostas && modeloCristal?.raiz?.visible && modeloCristal.partes?.corpoG) {
      modeloCristal.partes.corpoG.getWorldPosition(posTmp);
      item.raiz.position.set(posTmp.x, posTmp.y + 0.55, posTmp.z);
      item.raiz.rotation.y = modeloCristal.raiz.rotation.y;
    } else {
      const yExtra = seg.bicho === 'gaviao' ? 4 + Math.sin(t * 2) * 0.5 : 0;
      const xCirc = seg.bicho === 'gaviao' && !movimentoReduzido ? Math.cos(t * 2.2) * 3 : 0;
      const zCirc = seg.bicho === 'gaviao' && !movimentoReduzido ? Math.sin(t * 2.2) * 3 : 0;
      item.raiz.position.set(seg.x + xCirc, seg.y + yExtra, seg.z + zCirc);
      if (seg.bicho === 'gaviao') {
        item.raiz.rotation.y = Math.atan2(-Math.sin(t * 2.2), Math.cos(t * 2.2));
      }
    }

    if (!movimentoReduzido) {
      if (item.tipo === 'nuvem') {
        item.raiz.children.forEach((m, i) => {
          m.position.y = (m.userData.baseY ?? 0) + Math.abs(Math.sin(t * 5 + i * 1.1)) * 0.35;
        });
      } else {
        animarBicho(item.id, item.bicho, t);
      }
    }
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
    const p3Etapa = estado?.ilhaNova?.parte3?.etapa;
    const esconderAntigos = Boolean(p3Etapa && p3Etapa !== 'esperar');
    const filhotes = estado?.ilhaNova?.filhotes ?? {};
    const pJog = estado?.posicao ?? { x: 0, y: 0, z: 0 };
    for (const esp of ['agua', 'cristal', 'gelo', 'lua']) {
      const tem = !esconderAntigos && Boolean(filhotes[esp]) && ocultarEspecie !== esp;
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
      let fx;
      let fy;
      let fz;
      let rotY;
      let pertoJog = false;
      if (esp === 'agua') {
        const dJog = Math.hypot(pJog.x - home.x, pJog.z - home.z);
        pertoJog = dJog < 10;
        const ang = t * 0.45;
        const rPasseio = pertoJog || movimentoReduzido ? 0 : 2.8;
        fx = home.x + Math.cos(ang) * rPasseio;
        fz = home.z + Math.sin(ang) * rPasseio;
        fy = -0.15;
        rotY = pertoJog
          ? Math.atan2(pJog.x - fx, pJog.z - fz)
          : (movimentoReduzido ? 0 : -ang);
      } else if (esp === 'gelo') {
        const ang = movimentoReduzido ? (LADOS.sombra * GRAU) : t * 0.35;
        const dJogCentro = Math.hypot(pJog.x - home.x, pJog.z - home.z);
        pertoJog = dJogCentro < 10;
        const rG = pertoJog || movimentoReduzido ? 3.2 : 4.2;
        const aFinal = pertoJog || movimentoReduzido ? LADOS.sombra * GRAU : ang;
        fx = home.x + Math.cos(aFinal) * rG;
        fz = home.z + Math.sin(aFinal) * rG;
        fy = chao(fx, fz);
        rotY = pertoJog
          ? Math.atan2(pJog.x - fx, pJog.z - fz)
          : (movimentoReduzido ? (LADOS.sombra * GRAU) : -aFinal);
      } else if (esp === 'lua') {
        const N = NINHO_TARTARUGA;
        const pL = fora(N, N.rumoDoMar - 45, 2.6);
        const mar = fora(N, N.rumoDoMar, 34);
        fx = pL.x;
        fz = pL.z;
        fy = chao(fx, fz);
        const dJog = Math.hypot(pJog.x - fx, pJog.z - fz);
        pertoJog = dJog < 10;
        rotY = pertoJog
          ? Math.atan2(pJog.x - fx, pJog.z - fz)
          : Math.atan2(mar.x - fx, mar.z - fz);
      } else {
        const boca = fora(TUBO, LADOS.tubo, 2.2);
        fx = boca.x;
        fz = boca.z;
        fy = chao(fx, fz);
        const dJog = Math.hypot(pJog.x - fx, pJog.z - fz);
        pertoJog = dJog < 10;
        rotY = pertoJog
          ? Math.atan2(pJog.x - fx, pJog.z - fz)
          : TUBO.giro;
      }
      posFilhotesAtuais[esp] = { x: fx, y: fy, z: fz };

      const distCam = posCamera ? posTmp.set(fx, fy, fz).distanceTo(posCamera) : 0;
      const usarInteiro = modoQualidade !== 'leve' && distCam <= DISTANCIA_ESTATUA;
      const feliz = (felizFilhoteAte.get(esp) ?? -1) > t;
      const pose = feliz ? 'feliz' : (esp === 'agua' ? (pertoJog ? 'parado' : 'planando') : 'parado');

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

  function garantirCenaOvoCristal() {
    if (cenaOvoCristal) return cenaOvoCristal;
    const grupo = new THREE.Group();
    grupo.name = 'cena-ovo-cristal';
    grupo.visible = false;

    const dentro = fora(TUBO, LADOS.tubo + 180, 3.2);
    const ovo = ovoDaEspecie('cristal', 1.0);
    ovo.position.set(dentro.x, TUBO.y - 0.1, dentro.z);
    grupo.add(ovo);

    const luz = new THREE.PointLight(0xd6b8ff, 0, 9, 1.6);
    luz.position.set(dentro.x, TUBO.y + 0.9, dentro.z);
    grupo.add(luz);

    const adulto = montarDragao({ especie: 'cristal', idade: 1 });
    const ovoPatas = ovoDaEspecie('cristal', 0.82);
    ovoPatas.position.set(0, -adulto.parametros.P.corpoAlt * 0.25, adulto.parametros.P.corpoComp * 0.82);
    adulto.partes.corpoG.add(ovoPatas);
    grupo.add(adulto.raiz);

    const filhote = montarDragao({ especie: 'cristal', idade: 0 });
    filhote.raiz.visible = false;
    grupo.add(filhote.raiz);

    cena.add(grupo);
    cenaOvoCristal = { grupo, ovo, ovoPatas, luz, adulto, filhote, dentro };
    return cenaOvoCristal;
  }

  function atualizarCenaOvoCristal(t, tempo, estado, _posCam, { ativo = false } = {}) {
    if (!ativo) {
      if (cenaOvoCristal) cenaOvoCristal.grupo.visible = false;
      return;
    }
    const c = garantirCenaOvoCristal();
    c.grupo.visible = true;

    const b = estado?.ilhaNova?.bercario ?? PRAIA_DO_BERCARIO;
    const yB = chao(b.x, b.z);
    const destAdulto = fora(TUBO, LADOS.tubo + 38, 6.5);
    const yDest = chao(destAdulto.x, destAdulto.z);
    const E = fora(TUBO, LADOS.tubo, 8);
    const giroPara = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);

    if (tempo < 4.0) {
      c.adulto.raiz.position.set(b.x, yB + 0.5, b.z);
      c.adulto.raiz.rotation.y = giroPara(b.x, b.z, CAPINZAL.x, CAPINZAL.z);
      aplicarPose(c.adulto, 'feliz', t);
      c.ovoPatas.visible = true;
      c.ovo.visible = false;
      c.luz.intensity = 0;
      c.filhote.raiz.visible = false;
    } else if (tempo < 8.5) {
      const u = Math.min(1, Math.max(0, (tempo - 4.0) / 4.5));
      const s = u * u * (3 - 2 * u);
      const ax = b.x + (destAdulto.x - b.x) * s;
      const ay = (yB + 2) + (yDest - (yB + 2)) * s + Math.sin(u * Math.PI) * 16;
      const az = b.z + (destAdulto.z - b.z) * s;
      c.adulto.raiz.position.set(ax, ay, az);
      c.adulto.raiz.rotation.y = giroPara(b.x, b.z, destAdulto.x, destAdulto.z);
      aplicarPose(c.adulto, 'voando', t, { noAr: true });
      c.ovoPatas.visible = true;
      c.ovo.visible = false;
      c.luz.intensity = u * 18;
      c.filhote.raiz.visible = false;
    } else if (tempo < 10.7) {
      c.adulto.raiz.position.set(destAdulto.x, yDest, destAdulto.z);
      c.adulto.raiz.rotation.y = giroPara(destAdulto.x, destAdulto.z, E.x, E.z);
      aplicarPose(c.adulto, 'parado', t);
      c.ovoPatas.visible = false;
      c.ovo.visible = true;
      c.ovo.rotation.z = Math.sin(t * 24) * 0.25 * Math.min(1, (tempo - 8.5) / 1.5);
      c.luz.intensity = 18;
      c.filhote.raiz.visible = false;
    } else {
      c.adulto.raiz.position.set(destAdulto.x, yDest, destAdulto.z);
      c.adulto.raiz.rotation.y = giroPara(destAdulto.x, destAdulto.z, E.x, E.z);
      aplicarPose(c.adulto, 'feliz', t);
      c.ovoPatas.visible = false;
      c.ovo.visible = false;
      c.luz.intensity = 18;
      c.filhote.raiz.visible = true;
      c.filhote.raiz.position.set(c.dentro.x, TUBO.y - 0.1, c.dentro.z);
      c.filhote.raiz.rotation.y = giroPara(c.dentro.x, c.dentro.z, E.x, E.z);
      aplicarPose(c.filhote, 'feliz', t);
    }
  }

  function garantirCapimSeco() {
    if (grupoCapimSeco) return;
    const cru = new THREE.Group();
    for (let i = 0; i < 14; i += 1) {
      const a = i * 2.4;
      const r = CAPIM_SECO.raio * Math.sqrt((i + 0.5) / 14);
      const x = CAPIM_SECO.x + Math.cos(a) * r;
      const z = CAPIM_SECO.z + Math.sin(a) * r;
      const c = capimSeco();
      c.position.set(x, chao(x, z) - 0.05, z);
      c.rotation.y = a;
      c.scale.setScalar(1.6);
      cru.add(c);
    }
    grupoCapimSeco = juntarPorMaterial(cru, { qualidade: modoQualidade, sombraNoBonito: false });
    grupoCapimSeco.name = 'capim-seco-parte2';
    raiz.add(grupoCapimSeco);
  }

  function atualizarGeleiraParte2(p2, posCamera, modeloGelo) {
    const emGelo = p2?.capitulo === 6 && p2.etapa === 'gelo';
    const g0 = BLOCOS_GELEIRA[0];
    const dist = posCamera ? Math.hypot(posCamera.x - g0.x, posCamera.z - g0.z) : 0;
    if (!emGelo || dist > DISTANCIA_VIVEIRO) {
      raizGeleira.visible = false;
    } else {
      if (!geleiraIniciada) {
        geleiraIniciada = true;
        const cru = new THREE.Group();
        for (const b of BLOCOS_GELEIRA) {
          const m = blocoDeGelo();
          m.position.set(b.x, chao(b.x, b.z), b.z);
          cru.add(m);
        }
        raizGeleira.add(juntarPorMaterial(cru, { qualidade: modoQualidade, sombraNoBonito: true }));
      }
      raizGeleira.visible = true;
    }

    const carregandoGelo = emGelo && p2.dados?.carregando === 'gelo';
    if (modeloGelo?.partes?.corpoG) {
      if (carregandoGelo) {
        if (!blocoNoAmigoGelo) {
          blocoNoAmigoGelo = blocoDeGelo();
          blocoNoAmigoGelo.position.set(0, -modeloGelo.parametros.P.corpoAlt * 0.25, modeloGelo.parametros.P.corpoComp * 0.88);
          modeloGelo.partes.corpoG.add(blocoNoAmigoGelo);
        }
        blocoNoAmigoGelo.visible = Boolean(modeloGelo.raiz?.visible);
      } else if (blocoNoAmigoGelo) {
        blocoNoAmigoGelo.visible = false;
      }
    } else if (blocoNoAmigoGelo) {
      blocoNoAmigoGelo.visible = false;
    }
  }

  function atualizarCasinhaParte2(p2, estado, { vistaCasinha = false, vistaCasinhaBlocos = false } = {}) {
    const marcas = p2?.marcas ?? [];
    const temMarca = marcas.includes('casinha');
    const emCap6 = p2?.capitulo === 6;
    const blocos = (vistaCasinha || vistaCasinhaBlocos)
      ? 4
      : (temMarca ? Math.max(4, p2?.dados?.entregues ?? 4) : (emCap6 ? (p2.dados?.entregues ?? 0) : 0));
    const palhaEntregue = emCap6 ? (p2.dados?.palha ?? 0) : 0;
    const temPalhaCasinha = vistaCasinha || (temMarca && !vistaCasinhaBlocos);
    const mostrarCasinha = vistaCasinha || vistaCasinhaBlocos || temMarca || (emCap6 && (palhaEntregue > 0 || blocos > 0));
    if (!mostrarCasinha) {
      if (grupoCasinha) grupoCasinha.visible = false;
      return;
    }

    const emCenaGelo = Boolean(cenaOvoGelo?.grupo?.visible);
    const temOvo = !emCenaGelo && (vistaCasinha || vistaCasinhaBlocos
      || (emCap6 && !estado?.ilhaNova?.filhotes?.gelo && (p2.dados?.ovoNaCasinha || p2.etapa === 'montar' || p2.etapa === 'nome')));
    const mostrarFardos = vistaCasinha ? 2 : (temPalhaCasinha ? 0 : palhaEntregue);
    const mostrarBlocoSolto = vistaCasinhaBlocos ? 1 : 0;
    const ass = `${blocos}|${temPalhaCasinha ? 1 : 0}|${temOvo ? 1 : 0}|${mostrarFardos}|${mostrarBlocoSolto}`;
    if (ass !== assinaturaCasinha || !grupoCasinha) {
      assinaturaCasinha = ass;
      if (grupoCasinha) {
        raiz.remove(grupoCasinha);
        limparGrupo(grupoCasinha);
      }
      const K = CASINHA;
      const y0 = chao(K.x, K.z);
      const giro = Math.atan2(Math.cos(LADOS.sombra * GRAU), Math.sin(LADOS.sombra * GRAU));
      const cru = new THREE.Group();
      const cas = casinhaDeGelo({
        raio: K.raio,
        blocos,
        palha: temPalhaCasinha,
        giro,
        ovo: temOvo,
        relevo: (dx, dz) => chao(K.x + dx, K.z + dz) - y0,
      });
      cas.position.set(K.x, y0, K.z);
      cru.add(cas);

      if (temPalhaCasinha || vistaCasinhaBlocos) {
        [[LADOS.sombra + 150, 4.2], [LADOS.sombra + 200, 3.6], [LADOS.sombra - 140, 4.5], [LADOS.sombra + 175, 6.5]].forEach(([a, d], i) => {
          const ps = fora(K, a, d);
          const sam = samambaia();
          sam.position.set(ps.x, chao(ps.x, ps.z) - 0.05, ps.z);
          sam.rotation.y = i * 1.9;
          sam.scale.setScalar(1.1);
          cru.add(sam);
        });
      }
      [[LADOS.sombra + 100, 3.4, 0.4], [LADOS.sombra + 115, 3.6, 1.6]].slice(0, mostrarFardos).forEach(([a, d, g]) => {
        const pf = fora(K, a, d);
        const fardo = fardoDePalha();
        fardo.position.set(pf.x, chao(pf.x, pf.z), pf.z);
        fardo.rotation.y = g;
        cru.add(fardo);
      });
      if (mostrarBlocoSolto) {
        const pb = fora(K, LADOS.sombra - 60, 3.2);
        const bl = blocoDeGelo();
        bl.position.set(pb.x, chao(pb.x, pb.z), pb.z);
        bl.rotation.y = 0.3;
        cru.add(bl);
      }

      grupoCasinha = juntarPorMaterial(cru, { qualidade: modoQualidade, sombraNoBonito: true });
      grupoCasinha.name = 'casinha-gelo-parte2';
      raiz.add(grupoCasinha);
    }
    grupoCasinha.visible = true;
  }

  function garantirCenaOvoGelo() {
    if (cenaOvoGelo) return cenaOvoGelo;
    const grupo = new THREE.Group();
    grupo.name = 'cena-ovo-gelo';
    grupo.visible = false;

    const ovo = ovoDaEspecie('gelo', 0.95);
    ovo.position.set(CASINHA.x, chao(CASINHA.x, CASINHA.z) + 0.02, CASINHA.z);
    grupo.add(ovo);

    const adulto = montarDragao({ especie: 'gelo', idade: 1 });
    grupo.add(adulto.raiz);

    const filhote = montarDragao({ especie: 'gelo', idade: 0 });
    filhote.raiz.visible = false;
    grupo.add(filhote.raiz);

    cena.add(grupo);
    cenaOvoGelo = { grupo, ovo, adulto, filhote };
    return cenaOvoGelo;
  }

  function atualizarCenaOvoGelo(t, tempo, { ativo = false } = {}) {
    if (!ativo) {
      if (cenaOvoGelo) cenaOvoGelo.grupo.visible = false;
      return;
    }
    const c = garantirCenaOvoGelo();
    c.grupo.visible = true;
    const K = CASINHA;
    const E = fora(K, LADOS.sombra + 40, 6);
    const ag = fora(K, LADOS.sombra - 55, 4.6);
    const giroPara = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);

    c.adulto.raiz.position.set(ag.x, chao(ag.x, ag.z), ag.z);
    c.adulto.raiz.rotation.y = giroPara(ag.x, ag.z, E.x, E.z);
    aplicarPose(c.adulto, tempo >= 4.8 ? 'feliz' : 'parado', t);

    if (tempo < 4.8) {
      c.ovo.visible = true;
      const bal = tempo >= 3 ? Math.sin(t * 24) * 0.25 * Math.min(1, (tempo - 3) / 1.5) : 0;
      c.ovo.rotation.z = bal;
      c.filhote.raiz.visible = false;
    } else {
      c.ovo.visible = false;
      c.filhote.raiz.visible = true;
      const pf = fora(K, LADOS.sombra, 3.0);
      c.filhote.raiz.position.set(pf.x, chao(pf.x, pf.z), pf.z);
      c.filhote.raiz.rotation.y = giroPara(pf.x, pf.z, E.x, E.z);
      aplicarPose(c.filhote, 'feliz', t);
    }
  }

  function garantirNinhoTartaruga() {
    if (grupoNinhoAberto && grupoNinhoFechado) return;
    const N = NINHO_TARTARUGA;
    const y0 = chao(N.x, N.z);
    const relevo = (dx, dz) => chao(N.x + dx, N.z + dz) - y0;

    const cruAb = new THREE.Group();
    const na = ninhoDeTartaruga({ aberto: true, relevo });
    na.position.set(N.x, y0, N.z);
    cruAb.add(na);
    grupoNinhoAberto = juntarPorMaterial(cruAb, { qualidade: modoQualidade, sombraNoBonito: true });
    grupoNinhoAberto.name = 'ninho-tartaruga-aberto';
    grupoNinhoAberto.visible = false;
    raiz.add(grupoNinhoAberto);

    const cruFe = new THREE.Group();
    const nf = ninhoDeTartaruga({ aberto: false, relevo });
    nf.position.set(N.x, y0, N.z);
    cruFe.add(nf);
    grupoNinhoFechado = juntarPorMaterial(cruFe, { qualidade: modoQualidade, sombraNoBonito: true });
    grupoNinhoFechado.name = 'ninho-tartaruga-fechado';
    grupoNinhoFechado.visible = false;
    raiz.add(grupoNinhoFechado);

    const doMar = fora(N, N.rumoDoMar, 13);
    const giro = Math.atan2(N.x - doMar.x, N.z - doMar.z);
    const cruRas = new THREE.Group();
    const ras = rastroDeTartaruga(Math.hypot(doMar.x - N.x, doMar.z - N.z), relevo, giro);
    ras.position.set(N.x, y0, N.z);
    cruRas.add(ras);
    grupoRastro = juntarPorMaterial(cruRas, { qualidade: modoQualidade, sombraNoBonito: false });
    grupoRastro.name = 'rastro-tartaruga-parte2';
    grupoRastro.visible = false;
    raiz.add(grupoRastro);
  }

  function atualizarTartarugaAdulta(t, p2, { movimentoReduzido = false, vistaTartaruga = false } = {}) {
    const emCenaBotar = Boolean(cenaTartarugaBotar?.grupo?.visible);
    const emTart = !emCenaBotar && p2?.capitulo === 7 && p2.etapa === 'tartaruga';
    const emBotar = !emCenaBotar && p2?.capitulo === 7 && p2.etapa === 'botar' && !p2.dados?.botando;
    if (!vistaTartaruga && !emTart && !emBotar) {
      raizTartaruga.visible = false;
      return;
    }
    if (!bichoTartaruga) {
      bichoTartaruga = criarBicho('tartaruga-marinha');
      bichoTartaruga.raiz.scale.setScalar(1.5);
      raizTartaruga.add(bichoTartaruga.raiz);
    }
    raizTartaruga.visible = true;
    const N = NINHO_TARTARUGA;
    if (vistaTartaruga) {
      const doMar = fora(N, N.rumoDoMar, 13);
      const tras = fora(N, N.rumoDoMar + 180, 0.5);
      const alvo = { x: 2 * N.x - doMar.x, z: 2 * N.z - doMar.z };
      bichoTartaruga.raiz.position.set(tras.x, chao(tras.x, tras.z) + 0.05, tras.z);
      bichoTartaruga.raiz.rotation.y = Math.atan2(alvo.x - N.x, alvo.z - N.z);
    } else if (emTart) {
      const y = movimentoReduzido ? 0 : Math.sin(t * 1.8) * 0.06;
      bichoTartaruga.raiz.position.set(TARTARUGA_DA_LAGOA.x, y, TARTARUGA_DA_LAGOA.z);
      bichoTartaruga.raiz.rotation.y = Math.atan2(N.x - TARTARUGA_DA_LAGOA.x, N.z - TARTARUGA_DA_LAGOA.z);
      if (!movimentoReduzido) animarBicho('tartaruga-marinha', bichoTartaruga, t);
    } else {
      const tp = p2.dados?.tartaruga ?? TARTARUGA_DA_LAGOA;
      bichoTartaruga.raiz.position.set(tp.x, 0, tp.z);
      bichoTartaruga.raiz.rotation.y = tp.rumo ?? 0;
      if (!movimentoReduzido && !tp.esperando) animarBicho('tartaruga-marinha', bichoTartaruga, t * 1.3);
    }
  }

  function atualizarTartaruguinhasELuz(t, p2, estado, posCamera, { movimentoReduzido = false, vistaTartaruguinhas = false } = {}) {
    const N = NINHO_TARTARUGA;
    const emNoite = !vistaTartaruguinhas && p2?.capitulo === 7 && p2.etapa === 'noite' && !p2.dados?.todasNoMar;
    if (!vistaTartaruguinhas && !emNoite) {
      if (grupoTartaruguinhas) grupoTartaruguinhas.visible = false;
      if (luzLuaPonto) luzLuaPonto.visible = false;
      if (grupoCaminhoLuz) grupoCaminhoLuz.visible = false;
      return;
    }

    if (!grupoTartaruguinhas) {
      grupoTartaruguinhas = new THREE.Group();
      grupoTartaruguinhas.name = 'tartaruguinhas-parte2';
      for (let i = 0; i < 10; i += 1) {
        const b = criarBicho('tartaruga-marinha');
        b.raiz.scale.setScalar(0.34);
        const est = juntarPorMaterial(b.raiz.clone(), { qualidade: 'normal', sombraNoBonito: false });
        est.visible = false;
        grupoTartaruguinhas.add(b.raiz, est);
        itensTartaruguinhas.push({ bicho: b, est });
      }
      raiz.add(grupoTartaruguinhas);
    }
    grupoTartaruguinhas.visible = true;

    const distCam = posCamera ? Math.hypot(posCamera.x - N.x, posCamera.z - N.z) : 0;
    const animar = vistaTartaruguinhas || (distCam <= DISTANCIA_ESTATUA && modoQualidade !== 'leve');
    const ang = N.rumoDoMar * GRAU;
    const lista = vistaTartaruguinhas
      ? Array.from({ length: 10 }, (_, i) => {
        const u = 0.1 + (i / 10) * 0.85;
        const lado = (((i * 5) % 7) - 3) * 0.45;
        return {
          x: N.x + Math.cos(ang) * u * 9 - Math.sin(ang) * lado,
          z: N.z + Math.sin(ang) * u * 9 + Math.cos(ang) * lado,
          rumo: Math.atan2(Math.cos(ang), Math.sin(ang)) + Math.sin(i * 1.7) * 0.35,
          ativa: true,
          noMar: false,
        };
      })
      : (p2?.dados?.tartaruguinhas ?? []);

    for (let i = 0; i < 10; i += 1) {
      const dado = lista[i];
      const item = itensTartaruguinhas[i];
      const vis = Boolean(dado && dado.ativa !== false && !dado.noMar);
      item.bicho.raiz.visible = vis && animar;
      item.est.visible = vis && !animar;
      if (!vis) continue;
      const yt = chao(dado.x, dado.z) + 0.02;
      const rotY = dado.rumo ?? 0;
      item.bicho.raiz.position.set(dado.x, yt, dado.z);
      item.bicho.raiz.rotation.y = rotY;
      item.est.position.set(dado.x, yt, dado.z);
      item.est.rotation.y = rotY;
      if (animar && !movimentoReduzido) {
        animarBicho('tartaruga-marinha', item.bicho, t * 1.4 + i * 0.5);
      }
    }

    const luzAtiva = vistaTartaruguinhas || Boolean(emNoite && p2?.dados?.luzAcesa);
    if (!luzAtiva) {
      if (luzLuaPonto) luzLuaPonto.visible = false;
      if (grupoCaminhoLuz) grupoCaminhoLuz.visible = false;
      return;
    }

    if (!luzLuaPonto) {
      luzLuaPonto = new THREE.PointLight(0xcfe0ff, 60, 30, 1.4);
      raiz.add(luzLuaPonto);
    }
    if (!grupoCaminhoLuz) {
      const cruLuz = new THREE.Group();
      cruLuz.add(caminhoDeLuz(27, 7));
      grupoCaminhoLuz = juntarPorMaterial(cruLuz, { qualidade: 'normal', sombraNoBonito: false });
      grupoCaminhoLuz.name = 'caminho-luz-lua';
      raiz.add(grupoCaminhoLuz);
    }

    const de = fora(N, N.rumoDoMar, 7);
    const para = vistaTartaruguinhas
      ? fora(N, N.rumoDoMar, 34)
      : { x: estado?.posicao?.x ?? N.x, z: estado?.posicao?.z ?? N.z };
    const py = vistaTartaruguinhas ? 2.6 : (estado?.posicao?.y ?? 2);
    const lx = vistaTartaruguinhas ? fora(N, N.rumoDoMar, 15).x : para.x;
    const lz = vistaTartaruguinhas ? fora(N, N.rumoDoMar, 15).z : para.z;
    luzLuaPonto.position.set(lx, py + 1, lz);
    luzLuaPonto.visible = true;

    const comp = Math.max(8, Math.hypot(para.x - de.x, para.z - de.z));
    grupoCaminhoLuz.position.set(de.x, 0, de.z);
    grupoCaminhoLuz.rotation.y = Math.atan2(de.x - para.x, de.z - para.z);
    grupoCaminhoLuz.scale.set(1, 1, vistaTartaruguinhas ? 1 : Math.min(1.5, comp / 27));
    grupoCaminhoLuz.visible = true;
  }

  function garantirCenaTartarugaBotar() {
    if (cenaTartarugaBotar) return cenaTartarugaBotar;
    const grupo = new THREE.Group();
    grupo.name = 'cena-tartaruga-botar';
    grupo.visible = false;

    const N = NINHO_TARTARUGA;
    const y0 = chao(N.x, N.z);
    const relevo = (dx, dz) => chao(N.x + dx, N.z + dz) - y0;
    const ninho = juntarPorMaterial(ninhoDeTartaruga({ aberto: true, relevo }), { qualidade: modoQualidade, sombraNoBonito: true });
    ninho.position.set(N.x, y0, N.z);
    grupo.add(ninho);

    const doMar = fora(N, N.rumoDoMar, 13);
    const giroRas = Math.atan2(N.x - doMar.x, N.z - doMar.z);
    const rastro = juntarPorMaterial(
      rastroDeTartaruga(Math.hypot(doMar.x - N.x, doMar.z - N.z), relevo, giroRas),
      { qualidade: modoQualidade, sombraNoBonito: false },
    );
    rastro.position.set(N.x, y0, N.z);
    grupo.add(rastro);

    const tart = criarBicho('tartaruga-marinha');
    tart.raiz.scale.setScalar(1.5);
    grupo.add(tart.raiz);

    const lua = montarDragao({ especie: 'lua', idade: 1 });
    grupo.add(lua.raiz);

    cena.add(grupo);
    cenaTartarugaBotar = { grupo, tart, lua, rastro, ninho };
    return cenaTartarugaBotar;
  }

  function atualizarCenaTartarugaBotar(t, tempo, { ativo = false } = {}) {
    if (!ativo) {
      if (cenaTartarugaBotar) cenaTartarugaBotar.grupo.visible = false;
      return;
    }
    const c = garantirCenaTartarugaBotar();
    c.grupo.visible = true;
    const N = NINHO_TARTARUGA;
    const doMar = fora(N, N.rumoDoMar, 13);
    const tras = fora(N, N.rumoDoMar + 180, 0.5);
    const posLua = fora(N, N.rumoDoMar + 180 + 50, 6);
    const giroPara = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);

    c.lua.raiz.position.set(posLua.x, chao(posLua.x, posLua.z), posLua.z);
    c.lua.raiz.rotation.y = giroPara(posLua.x, posLua.z, N.x, N.z);
    aplicarPose(c.lua, 'parado', t);

    if (tempo < 4) {
      const u = Math.max(0, Math.min(1, tempo / 4));
      const tx = doMar.x + (tras.x - doMar.x) * u;
      const tz = doMar.z + (tras.z - doMar.z) * u;
      c.tart.raiz.position.set(tx, chao(tx, tz) + 0.05, tz);
      c.tart.raiz.rotation.y = giroPara(doMar.x, doMar.z, N.x, N.z);
      animarBicho('tartaruga-marinha', c.tart, t);
      c.ninho.visible = false;
    } else if (tempo < 8.5) {
      c.tart.raiz.position.set(tras.x, chao(tras.x, tras.z) + 0.05, tras.z);
      c.tart.raiz.rotation.y = giroPara(doMar.x, doMar.z, N.x, N.z);
      c.ninho.visible = tempo >= 6;
    } else {
      const u = Math.max(0, Math.min(1, (tempo - 8.5) / 3.5));
      const tx = tras.x + (doMar.x - tras.x) * u;
      const tz = tras.z + (doMar.z - tras.z) * u;
      c.tart.raiz.position.set(tx, Math.max(-0.5, chao(tx, tz) + 0.05 - u * 0.4), tz);
      c.tart.raiz.rotation.y = giroPara(tras.x, tras.z, doMar.x, doMar.z);
      animarBicho('tartaruga-marinha', c.tart, t);
      c.ninho.visible = true;
    }
  }

  function garantirCenaOvoLua() {
    if (cenaOvoLua) return cenaOvoLua;
    const grupo = new THREE.Group();
    grupo.name = 'cena-ovo-lua';
    grupo.visible = false;

    const N = NINHO_TARTARUGA;
    const posOvo = fora(N, N.rumoDoMar - 45, 2.6);
    const ovo = ovoDaEspecie('lua', 0.95);
    ovo.position.set(posOvo.x, chao(posOvo.x, posOvo.z) + 0.02, posOvo.z);
    grupo.add(ovo);

    const adulto = montarDragao({ especie: 'lua', idade: 1 });
    const ovoPatas = ovoDaEspecie('lua', 0.82);
    ovoPatas.position.set(0, -adulto.parametros.P.corpoAlt * 0.25, adulto.parametros.P.corpoComp * 0.82);
    adulto.partes.corpoG.add(ovoPatas);
    grupo.add(adulto.raiz);

    const filhote = montarDragao({ especie: 'lua', idade: 0 });
    filhote.raiz.visible = false;
    grupo.add(filhote.raiz);

    cena.add(grupo);
    cenaOvoLua = { grupo, ovo, ovoPatas, adulto, filhote, posOvo };
    return cenaOvoLua;
  }

  function atualizarCenaOvoLua(t, tempo, estado, _posCam, { ativo = false } = {}) {
    if (!ativo) {
      if (cenaOvoLua) cenaOvoLua.grupo.visible = false;
      return;
    }
    const c = garantirCenaOvoLua();
    c.grupo.visible = true;

    const N = NINHO_TARTARUGA;
    const b = estado?.ilhaNova?.bercario ?? PRAIA_DO_BERCARIO;
    const yB = chao(b.x, b.z);
    const destAdulto = fora(N, N.rumoDoMar - 70, 4);
    const yDest = chao(destAdulto.x, destAdulto.z);
    const E = fora(N, N.rumoDoMar + 180 - 35, 6.5);
    const giroPara = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);

    if (tempo < 4.5) {
      const u = Math.min(1, Math.max(0, tempo / 4.5));
      const s = u * u * (3 - 2 * u);
      const ax = b.x + (destAdulto.x - b.x) * s;
      const ay = (yB + 2) + (yDest - (yB + 2)) * s + Math.sin(u * Math.PI) * 14;
      const az = b.z + (destAdulto.z - b.z) * s;
      c.adulto.raiz.position.set(ax, ay, az);
      c.adulto.raiz.rotation.y = giroPara(b.x, b.z, destAdulto.x, destAdulto.z);
      aplicarPose(c.adulto, 'voando', t, { noAr: true });
      c.ovoPatas.visible = true;
      c.ovo.visible = false;
      c.filhote.raiz.visible = false;
    } else if (tempo < 8.2) {
      c.adulto.raiz.position.set(destAdulto.x, yDest, destAdulto.z);
      c.adulto.raiz.rotation.y = giroPara(destAdulto.x, destAdulto.z, E.x, E.z);
      aplicarPose(c.adulto, 'parado', t);
      c.ovoPatas.visible = false;
      c.ovo.visible = true;
      const bal = tempo >= 6.2 ? Math.sin(t * 24) * 0.25 * Math.min(1, (tempo - 6.2) / 1.5) : 0;
      c.ovo.rotation.z = bal;
      c.filhote.raiz.visible = false;
    } else {
      c.adulto.raiz.position.set(destAdulto.x, yDest, destAdulto.z);
      c.adulto.raiz.rotation.y = giroPara(destAdulto.x, destAdulto.z, E.x, E.z);
      aplicarPose(c.adulto, 'feliz', t);
      c.ovoPatas.visible = false;
      c.ovo.visible = false;
      c.filhote.raiz.visible = true;
      c.filhote.raiz.position.set(c.posOvo.x, chao(c.posOvo.x, c.posOvo.z), c.posOvo.z);
      c.filhote.raiz.rotation.y = giroPara(c.posOvo.x, c.posOvo.z, E.x, E.z);
      aplicarPose(c.filhote, 'feliz', t);
    }
  }

  // ---- As cenas da Parte 2: a câmera e as peças ficam aqui, no pedaço; o tela.js só chama. ----
  const CENAS = {
    'ovo-agua': { duracao: 10, casca: 8.2 },
    'ovo-cristal': { duracao: 12, casca: 10.7 },
    'ovo-gelo': { duracao: 6.5, casca: 4.8 },
    'tartaruga-botar': { duracao: 12, casca: null },
    'ovo-lua': { duracao: 10, casca: 8.2 },
  };

  /** Duração (s) de uma cena da Parte 2, ou null se o tipo não é dela. */
  function duracaoDaCena(tipo) {
    return CENAS[tipo]?.duracao ?? null;
  }

  function olharDe(camera, de, para) {
    camera.position.set(de[0], de[1], de[2]);
    camera.fov = 55;
    camera.updateProjectionMatrix();
    camera.lookAt(para[0], para[1], para[2]);
  }

  /**
   * Um quadro de uma cena da Parte 2: põe a câmera e as peças. Devolve null se o tipo não é dela;
   * senão `{ casca }`, com o lugar onde o ovo choca a partir do instante em que a casca solta.
   */
  function quadroDaCena(tipo, t, tempo, estado, camera) {
    const cfg = CENAS[tipo];
    if (!cfg) return null;
    let casca;
    if (tipo === 'ovo-agua') {
      const E = fora(PISCINA, LADOS.piscina + 180, PISCINA.raio + 8);
      const yE = chao(E.x, E.z);
      const n = Math.hypot(PISCINA.x - E.x, PISCINA.z - E.z) || 1;
      const fx = (PISCINA.x - E.x) / n;
      const fz = (PISCINA.z - E.z) / n;
      const camX = E.x - fx * 5.5 - fz * 3.5;
      const camZ = E.z - fz * 5.5 + fx * 3.5;
      olharDe(camera, [camX, Math.max(chao(camX, camZ), yE) + 3, camZ], [PISCINA.x, -0.4, PISCINA.z]);
      atualizarCenaOvoAgua(t, tempo, estado, null, { ativo: true });
      const o = fora(PISCINA, LADOS.piscina + 150, 2.2);
      casca = { x: o.x, y: 0.25, z: o.z };
    } else if (tipo === 'ovo-cristal') {
      const E = fora(TUBO, LADOS.tubo, 8);
      const yE = chao(E.x, E.z);
      const n = Math.hypot(TUBO.x - E.x, TUBO.z - E.z) || 1;
      const fx = (TUBO.x - E.x) / n;
      const fz = (TUBO.z - E.z) / n;
      if (tempo < 4) {
        const yK = chao(CAPINZAL.x, CAPINZAL.z);
        olharDe(camera, [CAPINZAL.x - 10, yK + 6.5, CAPINZAL.z + 10], [CAPINZAL.x, yK + 2, CAPINZAL.z]);
      } else {
        olharDe(camera, [E.x - fx * 9 - fz * 4, yE + 4.5, E.z - fz * 9 + fx * 4], [TUBO.x, TUBO.y + 2, TUBO.z]);
      }
      atualizarCenaOvoCristal(t, tempo, estado, null, { ativo: true });
      casca = { x: TUBO.x, y: TUBO.y + 0.5, z: TUBO.z };
    } else if (tipo === 'ovo-gelo') {
      const K = CASINHA;
      const E = fora(K, LADOS.sombra, 6);
      const n = Math.hypot(K.x - E.x, K.z - E.z) || 1;
      const fx = (K.x - E.x) / n;
      const fz = (K.z - E.z) / n;
      const camX = E.x - fx * 6 - fz * -3.5;
      const camZ = E.z - fz * 6 + fx * -3.5;
      const yE = chao(E.x, E.z);
      olharDe(camera, [camX, Math.max(chao(camX, camZ), yE) + 3, camZ], [K.x, chao(K.x, K.z) + 1.3, K.z]);
      atualizarCenaOvoGelo(t, tempo, { ativo: true });
      casca = { x: K.x, y: chao(K.x, K.z) + 0.5, z: K.z };
    } else if (tipo === 'tartaruga-botar') {
      const N = NINHO_TARTARUGA;
      const deRef = fora(N, N.rumoDoMar + 180, 7);
      const n = Math.hypot(N.x - deRef.x, N.z - deRef.z) || 1;
      const fx = (N.x - deRef.x) / n;
      const fz = (N.z - deRef.z) / n;
      const camX = deRef.x - fx * 5 - fz * 2;
      const camZ = deRef.z - fz * 5 + fx * 2;
      const yRef = chao(deRef.x, deRef.z);
      olharDe(camera, [camX, Math.max(chao(camX, camZ), yRef) + 3.6, camZ], [N.x, chao(N.x, N.z) + 1.0, N.z]);
      atualizarCenaTartarugaBotar(t, tempo, { ativo: true });
      return { casca: null };
    } else if (tipo === 'ovo-lua') {
      const N = NINHO_TARTARUGA;
      const camP = fora(N, N.rumoDoMar, 12);
      const yN = chao(N.x, N.z);
      olharDe(camera, [camP.x, Math.max(0, chao(camP.x, camP.z)) + 3.6, camP.z], [N.x, yN + 1.0, N.z]);
      atualizarCenaOvoLua(t, tempo, estado, null, { ativo: true });
      const o = fora(N, N.rumoDoMar - 45, 2.6);
      casca = { x: o.x, y: chao(o.x, o.z) + 0.3, z: o.z };
    }
    return { casca: cfg.casca !== null && tempo >= cfg.casca ? casca : null };
  }

  /** Esconde as peças de todas as cenas da Parte 2 (fim ou pulo da cena). */
  function encerrarCenas() {
    atualizarCenaOvoAgua(0, 0, null, null, { ativo: false });
    atualizarCenaOvoCristal(0, 0, null, null, { ativo: false });
    atualizarCenaOvoGelo(0, 0, { ativo: false });
    atualizarCenaTartarugaBotar(0, 0, { ativo: false });
    atualizarCenaOvoLua(0, 0, null, null, { ativo: false });
  }

  function atualizar(t, estado, posCamera, {
    movimentoReduzido = false,
    vistaRecife = false,
    vistaPiscina = false,
    vistaCadeia = false,
    vistaTubo = false,
    vistaCasinha = false,
    vistaCasinhaBlocos = false,
    vistaTartaruga = false,
    vistaTartaruguinhas = false,
    modeloCristal = null,
    modeloGelo = null,
    ocultarFilhoteEspecie = null,
  } = {}) {
    ultimoT = t;
    const ativa = parte2AtivaNoMundo() || vistaRecife || vistaPiscina || vistaCadeia
      || vistaTubo || vistaCasinha || vistaCasinhaBlocos || vistaTartaruga || vistaTartaruguinhas;
    if (!ativa) {
      raiz.visible = false;
      raizViveiro.visible = false;
      raizGafCasa.visible = false;
      raizSeguindo.visible = false;
      raizGeleira.visible = false;
      raizTartaruga.visible = false;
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

    atualizarGafCasa(t, p2, posCamera, { movimentoReduzido });
    atualizarSeguindoParte2(t, p2, modeloCristal, { movimentoReduzido });
    atualizarGeleiraParte2(p2, posCamera, modeloGelo);
    atualizarTartarugaAdulta(t, p2, { movimentoReduzido, vistaTartaruga });

    const dist = posCamera
      ? Math.hypot(posCamera.x - ILHA_MISTERIOSA.x, posCamera.z - ILHA_MISTERIOSA.z)
      : 0;
    if (dist > DISTANCIA_VISIVEL) {
      raiz.visible = false;
      atualizarFilhotesParte2(t, estado, posCamera, { movimentoReduzido, ocultarEspecie: ocultarFilhoteEspecie });
      return;
    }

    garantirTubo();
    garantirCapimSeco();
    if (grupoOvoTubo) {
      const emOvoTubo = vistaTubo || (p2?.capitulo === 5 && p2?.etapa === 'nome' && !cenaOvoCristal?.grupo?.visible);
      grupoOvoTubo.visible = Boolean(emOvoTubo);
    }
    reconstruirRecife(marcas, recifeLista, vistaRecife);
    garantirPiscina(marcas, vistaPiscina);
    atualizarPeixesPiscina(t, posCamera, { movimentoReduzido, vistaPiscina });
    atualizarCadeiaCapinzal(t, p2, posCamera, estado?.nivel ?? 'aventura', { movimentoReduzido, vistaCadeia });
    atualizarCasinhaParte2(p2, estado, { vistaCasinha, vistaCasinhaBlocos });
    garantirNinhoTartaruga();
    const emCenaTart = Boolean(cenaTartarugaBotar?.grupo?.visible);
    const temMarcaTart = marcas.includes('tartarugas');
    const mostraNinhoAb = !emCenaTart && vistaTartaruga;
    const mostraNinhoFe = !emCenaTart && !mostraNinhoAb
      && (vistaTartaruguinhas || temMarcaTart || Boolean(p2?.ninho) || (p2?.capitulo === 7 && ['pergunta', 'dormir', 'noite', 'nome'].includes(p2.etapa)));
    if (grupoNinhoAberto) grupoNinhoAberto.visible = mostraNinhoAb;
    if (grupoNinhoFechado) grupoNinhoFechado.visible = mostraNinhoFe;
    if (grupoRastro) grupoRastro.visible = !emCenaTart && vistaTartaruga;
    atualizarTartaruguinhasELuz(t, p2, estado, posCamera, { movimentoReduzido, vistaTartaruguinhas });
    atualizarFilhotesParte2(t, estado, posCamera, { movimentoReduzido, ocultarEspecie: ocultarFilhoteEspecie });
    raiz.visible = true;
  }

  function aplicarQualidade(q) {
    modoQualidade = q;
    const bon = q === 'bonito';
    for (const r of [raiz, raizViveiro, raizGafCasa, raizSeguindo, raizGeleira, raizTartaruga]) {
      r.traverse((o) => {
        if (o.isMesh && o.userData.podeSombraNoBonito) {
          o.castShadow = bon;
        }
      });
    }
  }

  function descartar() {
    for (const r of [raiz, raizViveiro, raizGafCasa, raizSeguindo, raizGeleira, raizTartaruga]) {
      limparGrupo(r);
      cena.remove(r);
    }
    for (const c of [cenaOvoAgua, cenaOvoCristal, cenaOvoGelo, cenaTartarugaBotar, cenaOvoLua]) {
      if (c) {
        limparGrupo(c.grupo);
        cena.remove(c.grupo);
      }
    }
    for (const d of modelosFilhotes.values()) cena.remove(d.raiz);
    for (const e of estatuasFilhotes.values()) cena.remove(e);
  }

  return {
    raiz,
    atualizar,
    duracaoDaCena,
    quadroDaCena,
    encerrarCenas,
    comemorarFilhote,
    posicoesFilhotes: () => posFilhotesAtuais,
    aplicarQualidade,
    descartar,
  };
}
