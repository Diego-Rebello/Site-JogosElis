// cena/ilha-parte3.js — os 7 filhotes na Parte 3 (“Os filhotes voam”), com estátua a mais de 16 m e cortes da 3.13.

import * as THREE from 'three';
import {
  ORDEM_DOS_FILHOTES, SANTUARIO, escolherCirculoDePouso, lugarNoSantuario, momentoDaFesta,
} from '../ilha-parte3.js';
import { alturaDoTerreno } from '../mundo.js';
import { obterParte3, ordemDaFila, parte3Aberta, posicoesNaPraiaParte3 } from '../parte3.js';
import { aplicarPose } from './dragao.js';
import { estatuaDoDragao, montarDragao } from './dragao-pele.js';

export const DISTANCIA_ESTATUA_FILHOTE = 16;
const DISTANCIA_VISIVEL = 350;
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));

export function criarIlhaParte3Cena(cena, { qualidade = 'normal' } = {}) {
  let modoQualidade = qualidade;
  const modelos = new Map();
  const estatuasSentado = new Map();
  const estatuasVoando = new Map();
  const estatuasFeliz = new Map();
  const posFilhotesAtuais = {};
  const posTmp = new THREE.Vector3();

  function garantirFilhote(especie) {
    if (modelos.has(especie)) return;
    const d = montarDragao({ especie, idade: 0 });
    d.raiz.visible = false;
    cena.add(d.raiz);
    modelos.set(especie, d);

    aplicarPose(d, 'sentado', 2);
    const estS = estatuaDoDragao(d);
    estS.visible = false;
    for (const m of estS.children) m.receiveShadow = false;
    cena.add(estS);
    estatuasSentado.set(especie, estS);

    aplicarPose(d, 'voando', 0.4);
    const estV = estatuaDoDragao(d);
    estV.visible = false;
    for (const m of estV.children) m.receiveShadow = false;
    cena.add(estV);
    estatuasVoando.set(especie, estV);

    aplicarPose(d, 'feliz', 0.4);
    const estF = estatuaDoDragao(d);
    estF.visible = false;
    for (const m of estF.children) m.receiveShadow = false;
    cena.add(estF);
    estatuasFeliz.set(especie, estF);
  }

  function esconderTodos() {
    for (const d of modelos.values()) d.raiz.visible = false;
    for (const e of estatuasSentado.values()) e.visible = false;
    for (const e of estatuasVoando.values()) e.visible = false;
    for (const e of estatuasFeliz.values()) e.visible = false;
    for (const esp of ORDEM_DOS_FILHOTES) delete posFilhotesAtuais[esp];
  }

  function atualizar(t, estado, posCam, {
    movimentoReduzido = false,
    bando = null,
    tempoFesta = null,
    forcarEstatuaVoo = false,
  } = {}) {
    const il = estado?.ilhaNova;
    if (!parte3Aberta(il)) {
      esconderTodos();
      return;
    }

    const p3 = obterParte3(il);
    const etapa = p3.etapa;
    const pJog = estado?.posicao ?? { x: 0, y: 0, z: 0 };
    const hora = estado?.relogio?.hora ?? 9;
    const ehNoite = hora >= 19 || hora < 5;
    const tempoAnim = movimentoReduzido ? 1.2 : t;
    const circulo = p3.circulo ?? escolherCirculoDePouso(il.mudas ?? [], estado?.nivel ?? 'aventura');
    const posPraia = (etapa === 'abertura' || etapa === 'escola')
      ? posicoesNaPraiaParte3(circulo, ordemDaFila(il))
      : null;
    const momFesta = etapa === 'festa' ? momentoDaFesta(tempoFesta ?? 0) : null;

    const visiveis = [];
    let maisPertoVooIdx = -1;
    let menorDistVoo = Infinity;

    for (let idx = 0; idx < ORDEM_DOS_FILHOTES.length; idx += 1) {
      const esp = ORDEM_DOS_FILHOTES[idx];
      if (!il.filhotes?.[esp]) continue;
      garantirFilhote(esp);

      let px;
      let py;
      let pz;
      let rotY;
      let pose = 'sentado';
      let dorme = false;

      const doBando = bando?.filhotes?.[esp];
      if (doBando) {
        px = doBando.x;
        py = doBando.y;
        pz = doBando.z;
        rotY = doBando.giro ?? 0;
        pose = doBando.pose ?? 'voando';
      } else if (posPraia?.[esp]) {
        const pp = posPraia[esp];
        px = pp.x;
        py = pp.y;
        pz = pp.z;
        rotY = pp.giro;
        pose = etapa === 'abertura' ? 'feliz' : 'sentado';
      } else {
        const L = lugarNoSantuario(esp);
        px = L.x;
        pz = L.z;
        py = chao(px, pz);
        const pertoJog = etapa === 'fim' && Math.hypot(pJog.x - px, pJog.z - pz) <= 12;
        rotY = pertoJog
          ? Math.atan2(pJog.x - px, pJog.z - pz)
          : Math.atan2(SANTUARIO.x - px, SANTUARIO.z - pz);
        if (etapa === 'festa') {
          pose = momFesta?.ato === 'filhote' && momFesta.especie === esp ? 'soprando' : 'feliz';
        } else if (etapa === 'chegada') {
          pose = 'feliz';
        } else {
          pose = 'sentado';
          if (etapa === 'fim') {
            dorme = ehNoite ? esp !== 'lua' : esp === 'lua';
          }
        }
      }

      posFilhotesAtuais[esp] = { x: px, y: py, z: pz };
      const distCam = posCam ? posTmp.set(px, py, pz).distanceTo(posCam) : 0;
      const noAr = pose === 'voando' || pose === 'planando';
      if (noAr && distCam <= DISTANCIA_ESTATUA_FILHOTE && distCam < menorDistVoo) {
        menorDistVoo = distCam;
        maisPertoVooIdx = idx;
      }
      visiveis.push({ esp, idx, px, py, pz, rotY, pose, dorme, noAr, distCam });
    }

    for (const item of visiveis) {
      const { esp, idx, px, py, pz, rotY, pose, dorme, noAr, distCam } = item;
      const md = modelos.get(esp);
      const estS = estatuasSentado.get(esp);
      const estV = estatuasVoando.get(esp);
      const estF = estatuasFeliz.get(esp);

      if (distCam > DISTANCIA_VISIVEL) {
        md.raiz.visible = false;
        estS.visible = false;
        estV.visible = false;
        estF.visible = false;
        continue;
      }

      let usarInteiro = false;
      let sombra = false;
      if (etapa === 'festa') {
        usarInteiro = modoQualidade !== 'leve' && momFesta?.ato === 'filhote' && momFesta.especie === esp;
        sombra = false;
      } else if (noAr) {
        usarInteiro = !forcarEstatuaVoo && etapa !== 'grande-voo' && modoQualidade !== 'leve' && idx === maisPertoVooIdx;
        sombra = false;
      } else {
        usarInteiro = modoQualidade !== 'leve' && distCam <= DISTANCIA_ESTATUA_FILHOTE;
        sombra = etapa !== 'abertura' && etapa !== 'escola'
          && modoQualidade === 'bonito' && distCam <= DISTANCIA_ESTATUA_FILHOTE;
      }

      if (usarInteiro) {
        estS.visible = false;
        estV.visible = false;
        estF.visible = false;
        md.raiz.visible = true;
        if (md.raiz.userData.castShadow !== sombra) {
          md.raiz.userData.castShadow = sombra;
          md.raiz.traverse((o) => { if (o.isMesh) o.castShadow = sombra; });
        }
        md.raiz.position.set(px, py, pz);
        md.raiz.rotation.y = rotY;
        aplicarPose(md, pose, tempoAnim + idx * 0.37, {
          noAr,
          planando: pose === 'planando',
        });
        if (dorme) {
          for (const o of md.partes.olhos) o.scale.y = 0.12;
        }
      } else {
        md.raiz.visible = false;
        const estAtiva = etapa === 'festa' ? estF : (noAr ? estV : estS);
        if (estS !== estAtiva) estS.visible = false;
        if (estV !== estAtiva) estV.visible = false;
        if (estF !== estAtiva) estF.visible = false;
        estAtiva.visible = true;
        for (const m of estAtiva.children) m.castShadow = false;
        estAtiva.position.set(px, py, pz);
        if (etapa === 'festa') {
          estAtiva.rotation.set(0, rotY, 0);
          estAtiva.scale.y = 1 + Math.sin(tempoAnim * 6 + idx) * 0.04;
        } else if (noAr) {
          estAtiva.rotation.set(0, rotY, Math.sin(tempoAnim * 3 + idx) * 0.06);
          estAtiva.scale.y = 1;
        } else {
          estAtiva.rotation.set(0, rotY, 0);
          estAtiva.scale.y = 1;
        }
      }
    }
  }

  function aplicarQualidade(q) {
    modoQualidade = q;
  }

  function descartar() {
    for (const d of modelos.values()) cena.remove(d.raiz);
    for (const e of estatuasSentado.values()) cena.remove(e);
    for (const e of estatuasVoando.values()) cena.remove(e);
    for (const e of estatuasFeliz.values()) cena.remove(e);
  }

  return {
    atualizar,
    posicoesFilhotes: () => posFilhotesAtuais,
    aplicarQualidade,
    descartar,
  };
}
