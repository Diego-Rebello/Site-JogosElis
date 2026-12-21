// cena/alem.js — a cena da expansão “Além da névoa” (parede, vultos e acampamento).

import * as THREE from 'three';
import { folhaDe, FOLHAS } from '../folhas.js';
import {
  ACAMPAMENTO as A, ILHAS_DO_ALEM, LUGARES_PEGADAS, RIO_PEGADAS, TRILHAS_PEGADAS,
} from '../ilha-das-pegadas.js';
import { ilhaPronta, ilhaVisivelNaNevoa, rumoDoFarol } from '../alem-ilhas.js';
import { alturaDoTerreno } from '../mundo.js';
import { PASSAGEM, PECAS_DO_ACAMPAMENTO as LUGAR } from '../travessia.js';
import { aplicarPose } from './dragao.js';
import { montarDragao } from './dragao-pele.js';
import { juntarComCores } from './pecas.js';
import {
  COR_NEVOA, bandeiraDoAcampamento, barraca, fogueira, mesaDoMapa, paredeDeNevoa, vultosDaNevoa,
} from './pecas-alem.js';
import {
  criarTrilhaNoChao, farolDasPegadas, marcadoresDoRaso,
  modeloCacador, modeloPescocudo, modeloPterossauro, modeloTresDedos,
  moitaDoFujao, pegadaGigante4m, ramoPresente,
} from './pecas-pegadas.js';
import {
  atualizarBichosPegadas, atualizarFilhotePegadas, criarBichosPegadas, criarFilhotePegadas,
} from '../alem-fase2.js';

/**
 * As cores e as distâncias da folha 2, para `ceu.vestirFolha` e `criarAgua`. A cor do horizonte é UMA só:
 * névoa, horizonte e parte de baixo do céu. Se uma delas mudar sozinha, aparece uma faixa dura no mar.
 * As distâncias valem em todas as qualidades: a névoa daqui é história, não é economia.
 */
export const CENARIO_DO_ALEM = Object.freeze({
  x: FOLHAS[2].x,
  z: FOLHAS[2].z,
  nevoa: Object.freeze({ dia: Object.freeze([70, 430]), noite: Object.freeze([60, 380]) }),
  ceu: Object.freeze({
    dia: Object.freeze({ topo: COR_NEVOA.alto, horizonte: COR_NEVOA.horizonte }),
    noite: Object.freeze({ topo: 0x101b33, horizonte: 0x22324a }),
  }),
  mar: Object.freeze({
    raso: COR_NEVOA.raso, fundo: COR_NEVOA.fundo, rasoNoite: 0x2a6aa0, fundoNoite: 0x0c2440,
  }),
  fundoDoMar: 0x2a5f7c,
});

/** A câmera da tela inicial com o jogo salvo na folha 2 (V12): o acampamento, visto do mar. */
export const TELA_INICIAL_DO_ALEM = Object.freeze({
  cam: Object.freeze([A.x - 21, 10.5, A.z + 6]),
  mira: Object.freeze([A.x + 6, 5.4, A.z - 1.5]),
});

const corDiaParede = new THREE.Color(COR_NEVOA.parede);
const corDiaSombra = new THREE.Color(COR_NEVOA.paredeSombra);
const corNoiteParede = new THREE.Color(COR_NEVOA.paredeNoite);
const corNoiteSombra = new THREE.Color(COR_NEVOA.paredeSombraNoite);
const corTmpClara = new THREE.Color();
const corTmpSombra = new THREE.Color();

const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));

/**
 * Monta os elementos 3D da Fase 1 do “Além da névoa”:
 * - Na folha 1: a parede de névoa em x = 700 (escondida enquanto a névoa está fechada — V4).
 * - Na folha 2: a parede de volta em x = 900, o acampamento (barraca, fogueira, Mesa do Mapa, bandeira),
 *   a luz da fogueira e o dragão-folha esperando.
 * - Nas duas: os vultos de nuvem usados apenas durante o `fechar` da travessia.
 */
export function criarCenaDoAlem(cena, { folha = 1 } = {}) {
  const grupo = new THREE.Group();
  grupo.name = `alem-folha-${folha}`;
  cena.add(grupo);

  const parede = paredeDeNevoa({ lado: folha === 1 ? -1 : 1 });
  parede.position.set(folha === 1 ? PASSAGEM.ida.x : PASSAGEM.volta.x, 0, 0);
  parede.visible = folha === 2;
  grupo.add(parede);

  const vultos = vultosDaNevoa();
  vultos.visible = false;
  grupo.add(vultos);

  let luzFogueira = null;
  let mesaVazia = null;
  let mesaFeita = null;
  let amigo = null;
  let grupoPegadas = null;
  let farolPegadas = null;
  let moitaFujao = null;
  let fujaoBrasa = null;
  let pegadonaMalha = null;
  let ramoMalha = null;
  let filhoteEstado = null;
  let filhoteMod = null;
  const trilhasCena = [];
  const bichosEstado = [];
  const bichosMalhas = [];
  let ultimoCorte = -10;

  if (folha === 2) {
    const por = (obj, { x, z, giro = 0 }, destino = grupo) => {
      obj.position.set(x, chao(x, z), z);
      obj.rotation.y = giro;
      destino.add(obj);
      return obj;
    };
    por(juntarComCores(fogueira()), LUGAR.fogueira);
    por(juntarComCores(barraca()), LUGAR.barraca);
    mesaVazia = por(juntarComCores(mesaDoMapa({ feito: 0 })), LUGAR.mesa);
    mesaFeita = por(juntarComCores(mesaDoMapa({ feito: 1 })), LUGAR.mesa);
    mesaFeita.visible = false;
    por(juntarComCores(bandeiraDoAcampamento()), LUGAR.bandeira);

    luzFogueira = new THREE.PointLight(0xffa548, 14, 46, 1.35);
    luzFogueira.position.set(A.x, A.altura + 2.4, A.z);
    grupo.add(luzFogueira);

    amigo = montarDragao({ especie: 'folha', idade: 1 });
    amigo.raiz.name = 'alem-dragao-folha';
    amigo.raiz.position.set(LUGAR.amigo.x, chao(LUGAR.amigo.x, LUGAR.amigo.z), LUGAR.amigo.z);
    amigo.raiz.rotation.y = LUGAR.amigo.giro;
    amigo.raiz.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    grupo.add(amigo.raiz);

    if (ilhaPronta('pegadas')) {
      grupoPegadas = new THREE.Group();
      grupoPegadas.name = 'alem-ilha-pegadas';
      grupo.add(grupoPegadas);

      const rumoRad = (rumoDoFarol('pegadas') * Math.PI) / 180;
      farolPegadas = farolDasPegadas({ rumoRad });
      por(farolPegadas, LUGARES_PEGADAS.farol, grupoPegadas);
      grupoPegadas.add(marcadoresDoRaso(RIO_PEGADAS.raso, alturaDoTerreno));
      for (const tr of TRILHAS_PEGADAS) {
        const m = criarTrilhaNoChao(tr, alturaDoTerreno);
        grupoPegadas.add(m);
        trilhasCena.push({ id: tr.id, malha: m });
      }
      for (const b of criarBichosPegadas()) {
        bichosEstado.push(b);
        const mod = b.tipo === 'pescocudo'
          ? modeloPescocudo()
          : (b.tipo === 'tres-dedos' ? modeloTresDedos() : (b.tipo === 'cacador' ? modeloCacador() : modeloPterossauro()));
        mod.raiz.position.set(b.x, b.y, b.z);
        mod.raiz.rotation.y = b.giro;
        grupoPegadas.add(mod.raiz);
        bichosMalhas.push({ estado: b, mod });
      }
      filhoteEstado = criarFilhotePegadas(null);
      filhoteMod = modeloPescocudo({ escala: 0.35, corCorpo: 0x76b8c4 });
      filhoteMod.raiz.name = 'alem-filhote-pescocudinho';
      filhoteMod.raiz.position.set(filhoteEstado.x, filhoteEstado.y, filhoteEstado.z);
      grupoPegadas.add(filhoteMod.raiz);

      moitaFujao = por(moitaDoFujao(), LUGARES_PEGADAS.moita, grupoPegadas);
      fujaoBrasa = montarDragao({ especie: 'brasa', idade: 0 });
      fujaoBrasa.raiz.name = 'alem-fujao-brasa';
      fujaoBrasa.raiz.position.set(LUGARES_PEGADAS.fujao.x, chao(LUGARES_PEGADAS.fujao.x, LUGARES_PEGADAS.fujao.z), LUGARES_PEGADAS.fujao.z);
      fujaoBrasa.raiz.rotation.y = -1.2;
      fujaoBrasa.raiz.visible = false;
      grupoPegadas.add(fujaoBrasa.raiz);

      pegadonaMalha = por(pegadaGigante4m(), LUGARES_PEGADAS.pegadona, grupoPegadas);
      pegadonaMalha.visible = false;

      ramoMalha = por(ramoPresente(), LUGARES_PEGADAS.ramo, grupoPegadas);
      ramoMalha.visible = false;
    }
  }

  function atualizar(t, estado, {
    fatorNoite = 0,
    movimentoReduzido = false,
    travessia = null,
    posCam = null,
    fimNevoa = 430,
    dt = 0.016,
    aoAtualizarEstado = null,
  } = {}) {
    const aberta = Boolean(estado?.alem?.aberta);
    parede.visible = folha === 2 || aberta;
    if (parede.visible) {
      corTmpClara.copy(corDiaParede).lerp(corNoiteParede, fatorNoite);
      corTmpSombra.copy(corDiaSombra).lerp(corNoiteSombra, fatorNoite);
      parede.userData.pintar(corTmpClara, corTmpSombra);
      parede.userData.atualizar(movimentoReduzido ? 0 : t);
    }

    if (folha === 2) {
      if (luzFogueira) {
        luzFogueira.intensity = THREE.MathUtils.lerp(14, 120, fatorNoite);
      }
      const temMapa = Boolean(estado?.alem?.mesa?.includes?.('pegadas'));
      if (mesaVazia) mesaVazia.visible = !temMapa;
      if (mesaFeita) mesaFeita.visible = temMapa;
      if (amigo) {
        const etapaPeg = estado?.alem?.ilhas?.pegadas?.etapa;
        const naIlha = Boolean(etapaPeg && etapaPeg !== 'amigo');
        const posA = naIlha ? LUGARES_PEGADAS.posto : LUGAR.amigo;
        amigo.raiz.position.set(posA.x, chao(posA.x, posA.z), posA.z);
        amigo.raiz.rotation.y = naIlha ? -1.4 : LUGAR.amigo.giro;
        aplicarPose(amigo, 'sentado', movimentoReduzido ? 0.97 : t, { noAr: false });
      }
      if (farolPegadas) {
        const aceso = Boolean(estado?.alem?.farois?.includes?.('pegadas'));
        farolPegadas.userData.atualizar(movimentoReduzido ? 0 : t, aceso);
        const etapaPeg = estado?.alem?.ilhas?.pegadas?.etapa;
        if (moitaFujao && !movimentoReduzido && etapaPeg === 'fujao') {
          moitaFujao.rotation.z = Math.sin(t * 7.5) * 0.09;
        } else if (moitaFujao) {
          moitaFujao.rotation.z = 0;
        }
        if (fujaoBrasa) {
          fujaoBrasa.raiz.visible = etapaPeg === 'farol' || etapaPeg === 'pegadona';
          if (fujaoBrasa.raiz.visible) {
            aplicarPose(fujaoBrasa, 'sentado', movimentoReduzido ? 0.97 : t, { noAr: false });
          }
        }
        if (pegadonaMalha) {
          pegadonaMalha.visible = aceso;
          if (aceso) pegadonaMalha.userData.atualizar(movimentoReduzido ? 0 : t);
        }
        if (ramoMalha) {
          const temRamo = Boolean(estado?.alem?.presentes?.ramo);
          ramoMalha.visible = aceso && !temRamo;
          if (ramoMalha.visible) ramoMalha.userData.atualizar(movimentoReduzido ? 0 : t);
        }
      }
      if (trilhasCena.length > 0) {
        const feitos = estado?.alem?.ilhas?.pegadas?.feitos ?? [];
        const temFaro = Boolean(estado?.poderes?.includes?.('faro'));
        for (const tr of trilhasCena) {
          tr.malha.userData.atualizar(movimentoReduzido ? 0 : t, {
            acesa: feitos.includes(tr.id),
            faro: temFaro,
          });
        }
      }
      let estadoLoop = estado;
      let chamadoManada = false;
      const eventosAlem = [];
      if (filhoteEstado && filhoteMod) {
        const salvoF = estadoLoop?.alem?.ilhas?.pegadas?.dados?.filhote;
        if (salvoF && !filhoteEstado._sincronizado) {
          filhoteEstado._sincronizado = true;
          filhoteEstado = criarFilhotePegadas(estadoLoop);
        }
        const rf = atualizarFilhotePegadas(filhoteEstado, estadoLoop, dt);
        estadoLoop = rf.estado;
        chamadoManada = rf.chamadoManada;
        if (rf.eventos.length > 0) eventosAlem.push(...rf.eventos);
        filhoteMod.raiz.position.set(filhoteEstado.x, filhoteEstado.y, filhoteEstado.z);
        filhoteMod.raiz.rotation.y = filhoteEstado.giro;
        const longeF = posCam ? Math.hypot(filhoteEstado.x - posCam.x, filhoteEstado.z - posCam.z) > 40 : false;
        filhoteMod.definirLonge(longeF);
      }
      if (bichosEstado.length > 0) {
        const rb = atualizarBichosPegadas(bichosEstado, estadoLoop, dt, { chamadoManada });
        estadoLoop = rb.estado;
        if (rb.eventos.length > 0) eventosAlem.push(...rb.eventos);
        for (const item of bichosMalhas) {
          const b = item.estado;
          const m = item.mod;
          m.raiz.position.set(b.x, b.y, b.z);
          m.raiz.rotation.y = b.giro;
          const longe = posCam ? Math.hypot(b.x - posCam.x, b.z - posCam.z) > 40 : false;
          m.definirLonge(longe);
          if (!longe && !movimentoReduzido) {
            if (b.tipo === 'pescocudo' && m.partes.pescoco) {
              m.partes.pescoco.rotation.x = 0.25 - (b.levantando ?? 0) * 0.45 + Math.sin(t * 1.1 + b.fase) * 0.06;
            }
            if (b.tipo === 'cacador' && m.partes.reguaNaBoca) {
              m.partes.reguaNaBoca.visible = Boolean(b.temRegua);
            }
            if (b.tipo === 'pterossauro' && m.partes.asaE && m.partes.asaD) {
              const bat = Math.sin(t * 2.2) * 0.14;
              m.partes.asaE.rotation.z = bat;
              m.partes.asaD.rotation.z = -bat;
            }
          }
        }
      }
      if (aoAtualizarEstado && (estadoLoop !== estado || eventosAlem.length > 0)) {
        aoAtualizarEstado(estadoLoop, eventosAlem);
      }
      if (grupoPegadas && posCam && t - ultimoCorte >= 0.5) {
        ultimoCorte = t;
        grupoPegadas.visible = ilhaVisivelNaNevoa(ILHAS_DO_ALEM.pegadas, posCam, fimNevoa);
      }
    }

    if (travessia) {
      vultos.visible = true;
      const sinal = travessia.lado === 'ida' ? 1 : -1;
      vultos.position.set(travessia.x - sinal * 13, travessia.y, travessia.z);
      vultos.rotation.y = sinal > 0 ? Math.PI / 2 : -Math.PI / 2;
      vultos.userData.atualizar(movimentoReduzido ? 0 : travessia.t);
    } else {
      vultos.visible = false;
    }
  }

  function posicoesBichosAlem() {
    const mapa = {};
    for (const b of bichosEstado) {
      if (!mapa[b.entradaId]) mapa[b.entradaId] = { x: b.x, y: b.y, z: b.z };
    }
    return mapa;
  }

  return {
    grupo,
    parede,
    vultos,
    amigo,
    luzFogueira,
    folha: folhaDe(folha === 2 ? FOLHAS[2].x : FOLHAS[1].x),
    posicoesBichosAlem,
    atualizar,
  };
}
