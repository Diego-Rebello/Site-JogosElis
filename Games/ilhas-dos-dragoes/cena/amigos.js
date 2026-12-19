// cena/amigos.js — modelos 3D dos 7 amigos dragões, poses, voos de transição e culling (300 m).

import * as THREE from 'three';
import {
  AMIGOS_IDS,
  ANEIS_DE_VENTO,
  estaNoSantuario,
  obterEstadoAmigo,
  posicaoDoAmigo,
} from '../amigos.js';
import { FASE_ATIVA, faseAtiva } from '../caderno.js';
import { aplicarPose } from './dragao.js';
import { estatuaDoDragao, montarDragao } from './dragao-pele.js';
import { anelDeVento, juntarComCores } from './pecas.js';

const DISTANCIA_VISIVEL = 300;
const DURACAO_VOO_FOLHA = 2.6;
/** Sentado no poleiro e a mais de 16 m da câmera, o amigo vira uma malha só (eram 27, e outras 27 na sombra). */
const DISTANCIA_ESTATUA = 16;

/**
 * Gerencia a representação 3D dos 7 amigos dragões (criados sob demanda ao chegar a <= 350 m
 * e ocultados além de 300 m para manter o orçamento de chamadas da seção 2.4).
 */
export function criarAmigosCena(cena) {
  const modelos = new Map();
  const estatuas = new Map();
  const estatuasFeliz = new Map();
  const voos = new Map();
  const brincadeiras = new Map();
  let ultimoTempo = -1;
  const posTmp = new THREE.Vector3();
  const meioTmp = new THREE.Vector3();

  // Aro dourado para destacar um amigo quando a dica do Passeio brilha
  const haloDica = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 2.2, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffe46b,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  haloDica.rotation.x = -Math.PI / 2;
  haloDica.visible = false;
  cena.add(haloDica);

  let grupoAneis = null;
  let anelDourado = null;
  const aneisBase = [];
  function garantirAneis() {
    if (grupoAneis) return;
    grupoAneis = new THREE.Group();
    for (let i = 0; i < ANEIS_DE_VENTO.length; i += 1) {
      const a = ANEIS_DE_VENTO[i];
      const prox = ANEIS_DE_VENTO[(i + 1) % ANEIS_DE_VENTO.length];
      const malha = juntarComCores(anelDeVento(5.5, false), { sombra: false });
      malha.position.set(a.x, a.y, a.z);
      malha.lookAt(prox.x, prox.y, prox.z);
      malha.visible = false;
      grupoAneis.add(malha);
      aneisBase.push(malha);
    }
    anelDourado = juntarComCores(anelDeVento(5.5, true), { sombra: false });
    anelDourado.visible = false;
    grupoAneis.add(anelDourado);
    cena.add(grupoAneis);
  }

  function obterModelo(especie) {
    if (!modelos.has(especie)) {
      const d = montarDragao({ especie, idade: 0.75 });
      d.raiz.name = `amigo-${especie}`;
      d.raiz.visible = false;
      cena.add(d.raiz);
      modelos.set(especie, d);
    }
    return modelos.get(especie);
  }

  function obterEstatua(id, d) {
    if (!estatuas.has(id)) {
      aplicarPose(d, 'sentado', 2); // de olhos abertos
      const e = estatuaDoDragao(d);
      for (const m of e.children) m.receiveShadow = false;
      cena.add(e);
      estatuas.set(id, e);
    }
    return estatuas.get(id);
  }

  function obterEstatuaFeliz(id, d) {
    if (!estatuasFeliz.has(id)) {
      aplicarPose(d, 'feliz', 0.4);
      const e = estatuaDoDragao(d);
      for (const m of e.children) m.receiveShadow = false;
      cena.add(e);
      estatuasFeliz.set(id, e);
    }
    return estatuasFeliz.get(id);
  }

  function iniciarVoo(especie, de, para, posCam, dirCam) {
    if (!de || !para) return;
    if (posCam && dirCam) {
      meioTmp.set(
        posCam.x + dirCam.x * 8,
        Math.max(de.y, para.y) + 5.5,
        posCam.z + dirCam.z * 8,
      );
    } else {
      meioTmp.set(
        (de.x + para.x) * 0.5,
        Math.max(de.y, para.y) + 7,
        (de.z + para.z) * 0.5,
      );
    }
    voos.set(especie, {
      de: { ...de },
      meio: { x: meioTmp.x, y: meioTmp.y, z: meioTmp.z },
      para: { ...para },
    });
  }

  function dispararBrincadeira(amigoId) {
    if (!amigoId) return;
    brincadeiras.set(amigoId, 1.3);
  }

  function renderizarModeloOuEstatua(id, {
    px, py, pz, rotY, pose, tempoPose, opcoesPose, distCam, usarEstatua, usarEstatuaFeliz = false, sombraInteiro, sombraEstatua, girarX = 0,
  }) {
    const d = obterModelo(id);
    if (usarEstatua) {
      d.raiz.visible = false;
      const e = usarEstatuaFeliz ? obterEstatuaFeliz(id, d) : obterEstatua(id, d);
      e.visible = true;
      for (const m of e.children) m.castShadow = sombraEstatua;
      e.position.set(px, py, pz);
      e.rotation.set(girarX, rotY, 0);
      e.scale.y = usarEstatuaFeliz
        ? 1 + Math.sin(tempoPose * 5) * 0.025
        : 1 + Math.sin(tempoPose * 2) * 0.012;
      return;
    }
    d.raiz.visible = true;
    d.raiz.rotation.x = 0;
    if (d.raiz.userData.castShadow !== sombraInteiro) {
      d.raiz.userData.castShadow = sombraInteiro;
      d.raiz.traverse((o) => {
        if (o.isMesh) o.castShadow = sombraInteiro;
      });
    }
    d.raiz.position.set(px, py, pz);
    d.raiz.rotation.y = rotY;
    aplicarPose(d, pose, tempoPose, opcoesPose);
  }

  function atualizar(t, estado, posCam, {
    faseAtual = FASE_ATIVA,
    qualidade = 'normal',
    companhiaEstado = null,
    companhiaVolta = null,
    ocultarTodos = false,
    amigoDaVez = null,
    felizes = null,
  } = {}) {
    if (!faseAtiva('C', faseAtual) || estado?.etapa !== 'jogando' || ocultarTodos) {
      for (const m of modelos.values()) m.raiz.visible = false;
      for (const e of estatuas.values()) e.visible = false;
      for (const e of estatuasFeliz.values()) e.visible = false;
      haloDica.visible = false;
      if (grupoAneis) {
        for (const m of aneisBase) m.visible = false;
        if (anelDourado) anelDourado.visible = false;
      }
      return;
    }

    const dt = ultimoTempo < 0 ? 0 : Math.min(0.1, Math.max(0, t - ultimoTempo));
    ultimoTempo = t;
    for (const [aid, rest] of brincadeiras.entries()) {
      const novo = rest - dt;
      if (novo <= 0) brincadeiras.delete(aid);
      else brincadeiras.set(aid, novo);
    }

    const idadeJogador = estado?.dragao?.idade ?? 'filhote';
    const hora = estado?.relogio?.hora ?? 9;
    const ehNoite = hora >= 19 || hora < 5;
    const emFestaParte3 = estado?.ilhaNova?.parte3?.etapa === 'festa';
    const emFesta = Boolean(estado?.festivalEmCurso || emFestaParte3);
    let mostrouHalo = false;

    for (const e of estatuas.values()) e.visible = false;
    for (const e of estatuasFeliz.values()) e.visible = false;
    for (const id of AMIGOS_IDS) {
      const emCompanhia = !emFesta
        && (companhiaEstado?.amigoId === id || companhiaVolta?.amigoId === id);
      if (emCompanhia || (id === 'lua' && !emFesta && (!ehNoite || idadeJogador === 'filhote'))) {
        const m = modelos.get(id);
        if (m) m.raiz.visible = false;
        continue;
      }

      const info = obterEstadoAmigo(estado, id);
      const noSantuario = estaNoSantuario(estado, id, faseAtual);
      const posBase = posicaoDoAmigo(estado, id);
      let px = posBase.x;
      let py = posBase.y;
      let pz = posBase.z;
      let rotY = 0.4;
      let pose = 'parado';
      let tempoPose = t;
      let opcoesPose = {};

      if (noSantuario) {
        py = posBase.y + 0.48;
        rotY = Math.atan2(-18 - px, 262 - pz);
        // cada um dança no seu tempo
        tempoPose = t + AMIGOS_IDS.indexOf(id) * 0.37;
        if (brincadeiras.has(id)) pose = 'soprando';
        else pose = emFesta || felizes?.includes(id) ? 'feliz' : 'sentado';
      } else if (id === 'folha') {
        const tempoVoo = info.dados?.tempoVoo ?? 0;
        if (tempoVoo > 0 && info.dados?.vooDe && info.dados?.vooPara) {
          const voo = voos.get('folha');
          const de = voo?.de ?? info.dados.vooDe;
          const para = voo?.para ?? info.dados.vooPara;
          const meio = voo?.meio ?? {
            x: (de.x + para.x) * 0.5,
            y: Math.max(de.y, para.y) + 7,
            z: (de.z + para.z) * 0.5,
          };
          const u = Math.max(0, Math.min(1, 1 - tempoVoo / DURACAO_VOO_FOLHA));
          const inv = 1 - u;
          px = inv * inv * de.x + 2 * inv * u * meio.x + u * u * para.x;
          py = inv * inv * de.y + 2 * inv * u * meio.y + u * u * para.y;
          pz = inv * inv * de.z + 2 * inv * u * meio.z + u * u * para.z;
          const tx = 2 * inv * (meio.x - de.x) + 2 * u * (para.x - meio.x);
          const tz = 2 * inv * (meio.z - de.z) + 2 * u * (para.z - meio.z);
          rotY = Math.atan2(tx, tz);
          pose = 'voando';
        } else {
          voos.delete('folha');
          if (info.etapa === 'escondido' || info.etapa === 'atividade') {
            pose = 'parado';
            // Quase sem respirar enquanto camuflado (C1 / 1.10.1)
            tempoPose = t * 0.1;
          }
          if (info.dados?.brilharDica) {
            haloDica.visible = true;
            haloDica.position.set(px, py + 0.35, pz);
            haloDica.scale.setScalar(1 + Math.sin(t * 4) * 0.15);
            mostrouHalo = true;
          }
        }
      } else if (id === 'agua') {
        pose = 'planando';
        py = 0.2;
        opcoesPose = { inclinacao: 0.12 };
      } else if (id === 'lua') {
        pose = 'planando';
        const ang = t * 0.35;
        const cx = -18;
        const cz = 262;
        px = cx + Math.cos(ang) * 40;
        pz = cz + Math.sin(ang) * 40;
        rotY = Math.atan2(-Math.sin(ang), Math.cos(ang));
        opcoesPose = { inclinacao: 0.25 };
      }

      let distCam = 0;
      if (posCam) {
        distCam = posTmp.set(px, py, pz).distanceTo(posCam);
        if (distCam > DISTANCIA_VISIVEL) {
          const existente = modelos.get(id);
          if (existente) existente.raiz.visible = false;
          continue;
        }
      }

      const d = obterModelo(id);
      const rotFinal = (noSantuario || id !== 'folha' || info.dados?.tempoVoo > 0) ? rotY : 0.4;
      // Na chegada do grande voo, só o pai ou a mãe de quem pousou por último se mexe inteiro: os outros
      // contentes são estátua, como na festa (cada dragão inteiro custa umas 50 chamadas com a sombra).
      const contente = Boolean(felizes?.includes(id));
      const usarEstatuaFesta = noSantuario && ((emFestaParte3 && id !== amigoDaVez)
        || (contente && id !== felizes[felizes.length - 1]));
      renderizarModeloOuEstatua(id, {
        px,
        py,
        pz,
        rotY: rotFinal,
        pose,
        tempoPose,
        opcoesPose,
        distCam,
        usarEstatua: usarEstatuaFesta || (pose === 'sentado' && distCam > DISTANCIA_ESTATUA),
        usarEstatuaFeliz: usarEstatuaFesta,
        sombraInteiro: distCam <= 55 && !contente && !emFestaParte3,
        sombraEstatua: usarEstatuaFesta ? false : distCam <= 32,
      });
    }

    const limiteCompanhia = qualidade === 'leve' ? 30 : 60;
    for (const comp of [companhiaEstado, companhiaVolta]) {
      if (!comp || !AMIGOS_IDS.includes(comp.amigoId)) continue;
      const distCam = posCam ? posTmp.set(comp.x, comp.y, comp.z).distanceTo(posCam) : 0;
      if (distCam > DISTANCIA_VISIVEL) {
        const m = modelos.get(comp.amigoId);
        if (m) m.raiz.visible = false;
        continue;
      }
      const noAr = comp.pose === 'voando' || comp.pose === 'planando';
      const comSombra = qualidade === 'bonito' && distCam <= 55;
      renderizarModeloOuEstatua(comp.amigoId, {
        px: comp.x,
        py: comp.y,
        pz: comp.z,
        rotY: comp.giro ?? 0,
        pose: comp.pose ?? 'voando',
        tempoPose: t + AMIGOS_IDS.indexOf(comp.amigoId) * 0.25,
        opcoesPose: {
          noAr,
          andando: comp.pose === 'andando',
          planando: comp.pose === 'planando',
        },
        distCam,
        usarEstatua: distCam > limiteCompanhia,
        sombraInteiro: comSombra,
        sombraEstatua: comSombra,
      });
    }

    if (!mostrouHalo) {
      haloDica.visible = false;
    }

    const infoNuvem = obterEstadoAmigo(estado, 'nuvem');
    if (infoNuvem.etapa === 'atividade') {
      garantirAneis();
      const total = infoNuvem.dados?.total ?? (estado?.nivel === 'passeio' ? 5 : 8);
      const passoAtual = infoNuvem.passo ?? 0;
      const destaque = estado?.nivel !== 'desafio' ? passoAtual : -1;
      for (let i = 0; i < aneisBase.length; i += 1) {
        const ativo = i >= passoAtual && i < total && i !== destaque;
        aneisBase[i].visible = ativo;
        if (ativo) aneisBase[i].rotation.z = t * 0.6 + i;
      }
      if (destaque >= 0 && destaque < total && ANEIS_DE_VENTO[destaque]) {
        const ad = ANEIS_DE_VENTO[destaque];
        const prox = ANEIS_DE_VENTO[(destaque + 1) % ANEIS_DE_VENTO.length];
        anelDourado.visible = true;
        anelDourado.position.set(ad.x, ad.y, ad.z);
        anelDourado.lookAt(prox.x, prox.y, prox.z);
        anelDourado.rotateZ(t * 0.9);
      } else {
        anelDourado.visible = false;
      }
    } else if (grupoAneis) {
      for (const m of aneisBase) m.visible = false;
      if (anelDourado) anelDourado.visible = false;
    }
  }

  return {
    atualizar,
    iniciarVoo,
    dispararBrincadeira,
    obterModelo,
  };
}
