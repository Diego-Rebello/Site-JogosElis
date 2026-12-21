// cena/alem.js — a cena da expansão “Além da névoa” (parede, vultos e acampamento).

import * as THREE from 'three';
import { folhaDe, FOLHAS } from '../folhas.js';
import {
  ACAMPAMENTO as A, ILHAS_DO_ALEM, LUGARES_PEGADAS, RIO_PEGADAS, TRILHAS_PEGADAS,
} from '../ilha-das-pegadas.js';
import {
  BOTOES_JARDIM, JARDIM_GIGANTE, LUGARES_JARDIM,
} from '../jardim-gigante.js';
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
  moitaDoFujao, pegadaGigante4m, ramoPresente, reguaLargada,
} from './pecas-pegadas.js';
import {
  ETAPAS_PEGADAS, atualizarBichosPegadas, atualizarFilhotePegadas, criarBichosPegadas, criarFilhotePegadas,
} from '../alem-fase2.js';
import {
  colmeiaGigante, criarBorboletasJardim, criarFloresGigantes, criarFrutosGigantes,
  criarPolenNasAsas, desenhoDoRabo, farolDoJardim, florDaNoite, florPresenteMalha,
  modeloAbelha, moitaDoFujaoJardim,
} from './pecas-jardim.js';
import {
  ETAPAS_JARDIM, ehHoraAbelhaDormindo, ehHoraFlorDaNoite,
} from '../alem-fase3.js';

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
/** Quantos segundos o dragão-folha leva voando do acampamento ao posto do vale (W3). */
const TEMPO_DO_VOO_DO_AMIGO = 7;
/** O pulo do fujão, da moita até o lado do farol. */
const TEMPO_DO_PULO = 1.1;
const suave = u => u * u * (3 - 2 * u);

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
  let reguaNoChao = null;
  let etapaVista = null; // a etapa da ilha no quadro anterior: o voo e o pulo só começam quando ela muda na frente dela
  let vooDoAmigo = null;
  let puloDoFujao = null;
  let amigoNuvem = null;
  let grupoJardim = null;
  let floresJardim = null;
  let abelhaJardim = null;
  let florNoiteJardim = null;
  let frutosJardim = null;
  let borboletasJardim = null;
  let farolJardim = null;
  let moitaFujaoJardim = null;
  let fujaoFolha = null;
  let florPresMalha = null;
  let polenAsas = null;
  let etapaJardimVista = null;
  let vooDoNuvem = null;
  let puloDoFujaoFolha = null;
  let ultimaPosicao = null;
  const colunasDaCamera = [];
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
      // A torre tem 4,9 m de raio e 19 m de altura: a câmera dá a volta nela em vez de entrar.
      colunasDaCamera.push({
        x: LUGARES_PEGADAS.farol.x, z: LUGARES_PEGADAS.farol.z, raio: 5.4, topo: farolPegadas.position.y + 20,
      });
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
      filhoteMod = modeloPescocudo({ escala: 0.35, corCorpo: 0x76b8c4 });
      filhoteMod.raiz.name = 'alem-filhote-pescocudinho';
      filhoteMod.raiz.visible = false;
      grupoPegadas.add(filhoteMod.raiz);
      reguaNoChao = reguaLargada();
      reguaNoChao.visible = false;
      grupoPegadas.add(reguaNoChao);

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

    if (ilhaPronta('jardim')) {
      amigoNuvem = montarDragao({ especie: 'nuvem', idade: 1 });
      amigoNuvem.raiz.name = 'alem-dragao-nuvem';
      amigoNuvem.raiz.position.set(LUGAR.amigoNuvem.x, chao(LUGAR.amigoNuvem.x, LUGAR.amigoNuvem.z), LUGAR.amigoNuvem.z);
      amigoNuvem.raiz.rotation.y = LUGAR.amigoNuvem.giro;
      amigoNuvem.raiz.visible = false;
      grupo.add(amigoNuvem.raiz);

      grupoJardim = new THREE.Group();
      grupoJardim.name = 'alem-ilha-jardim';
      grupo.add(grupoJardim);

      floresJardim = criarFloresGigantes(alturaDoTerreno);
      grupoJardim.add(floresJardim);

      const colmeia = por(colmeiaGigante(), LUGARES_JARDIM.colmeia, grupoJardim);
      abelhaJardim = modeloAbelha();
      colmeia.add(abelhaJardim);

      florNoiteJardim = por(florDaNoite(), LUGARES_JARDIM.florDaNoite, grupoJardim);
      frutosJardim = criarFrutosGigantes(alturaDoTerreno);
      grupoJardim.add(frutosJardim);

      borboletasJardim = criarBorboletasJardim(LUGARES_JARDIM.farol);
      grupoJardim.add(borboletasJardim);

      grupoJardim.add(desenhoDoRabo(alturaDoTerreno));

      const rumoJardimRad = (rumoDoFarol('jardim') * Math.PI) / 180;
      farolJardim = farolDoJardim({ rumoRad: rumoJardimRad });
      por(farolJardim, LUGARES_JARDIM.farol, grupoJardim);
      colunasDaCamera.push({
        x: LUGARES_JARDIM.farol.x, z: LUGARES_JARDIM.farol.z, raio: 5.4, topo: farolJardim.position.y + 20,
      });

      moitaFujaoJardim = por(moitaDoFujaoJardim(), LUGARES_JARDIM.moita, grupoJardim);
      fujaoFolha = montarDragao({ especie: 'folha', idade: 0 });
      fujaoFolha.raiz.name = 'alem-fujao-folha';
      fujaoFolha.raiz.position.set(LUGARES_JARDIM.fujao.x, chao(LUGARES_JARDIM.fujao.x, LUGARES_JARDIM.fujao.z), LUGARES_JARDIM.fujao.z);
      fujaoFolha.raiz.rotation.y = -1.2;
      fujaoFolha.raiz.visible = false;
      grupoJardim.add(fujaoFolha.raiz);

      florPresMalha = por(florPresenteMalha(), LUGARES_JARDIM.florPresente, grupoJardim);
      florPresMalha.visible = false;

      polenAsas = criarPolenNasAsas();
      grupo.add(polenAsas);
    }
  }

  /** O dragão-folha: no acampamento até a conversa; depois voa para o posto do vale na frente dela (W3). */
  function atualizarAmigo(t, dt, etapa, movimentoReduzido) {
    const noVale = Boolean(etapa && etapa !== 'amigo');
    if (noVale && etapaVista === 'amigo' && !movimentoReduzido) vooDoAmigo = { t: 0 };
    const [de, ate] = [LUGAR.amigo, LUGARES_PEGADAS.posto];
    if (vooDoAmigo) {
      vooDoAmigo.t += dt;
      const u = Math.min(1, vooDoAmigo.t / TEMPO_DO_VOO_DO_AMIGO);
      const x = de.x + (ate.x - de.x) * suave(u);
      const z = de.z + (ate.z - de.z) * suave(u);
      const base = chao(de.x, de.z) + (chao(ate.x, ate.z) - chao(de.x, de.z)) * u;
      const y = base + Math.sin(u * Math.PI) * 16;
      amigo.raiz.position.set(x, Math.max(y, chao(x, z)), z);
      amigo.raiz.rotation.y = Math.atan2(ate.x - de.x, ate.z - de.z);
      aplicarPose(amigo, 'voando', t, { noAr: true, inclinacao: 0 });
      if (u >= 1) vooDoAmigo = null;
      return;
    }
    const lugar = noVale ? ate : de;
    amigo.raiz.position.set(lugar.x, chao(lugar.x, lugar.z), lugar.z);
    amigo.raiz.rotation.y = noVale ? -1.4 : de.giro;
    aplicarPose(amigo, 'sentado', movimentoReduzido ? 0.97 : t, { noAr: false });
  }

  function atualizarFujao(t, dt, etapa, movimentoReduzido) {
    moitaFujao.rotation.z = etapa === 'fujao' && !movimentoReduzido ? Math.sin(t * 7.5) * 0.09 : 0;
    fujaoBrasa.raiz.visible = ETAPAS_PEGADAS.indexOf(etapa) > ETAPAS_PEGADAS.indexOf('fujao');
    if (!fujaoBrasa.raiz.visible) return;
    if (etapaVista === 'fujao' && !movimentoReduzido) puloDoFujao = { t: 0 };
    const F = LUGARES_PEGADAS.fujao;
    const M = LUGARES_PEGADAS.moita;
    let u = 1;
    if (puloDoFujao) {
      puloDoFujao.t += dt;
      u = Math.min(1, puloDoFujao.t / TEMPO_DO_PULO);
      if (u >= 1) puloDoFujao = null;
    }
    const x = M.x + (F.x - M.x) * u;
    const z = M.z + (F.z - M.z) * u;
    fujaoBrasa.raiz.position.set(x, chao(x, z) + Math.sin(u * Math.PI) * 3.2, z);
    aplicarPose(fujaoBrasa, u < 1 ? 'feliz' : 'sentado', movimentoReduzido ? 0.97 : t, { noAr: false });
  }

  /** Os bichos e o filhote perdido. O estado só anda quando há quem o receba (`aoAtualizarEstado`). */
  function atualizarBichos(t, dt, estado, { movimentoReduzido, posCam, aoAtualizarEstado }) {
    const longeDaCamera = b => (posCam ? Math.hypot(b.x - posCam.x, b.z - posCam.z) > 40 : false);
    const balanco = (fase, quanto) => (movimentoReduzido ? 0 : Math.sin(t * 1.1 + fase) * quanto);
    const pulinho = (b, altura) => (b.andando && !movimentoReduzido ? Math.abs(Math.sin(t * 10 + (b.fase ?? 0))) * altura : 0);
    const etapa = estado?.alem?.ilhas?.pegadas?.etapa;
    let proximo = estado;
    let chamadoManada = false;
    const eventos = [];

    // Um filhote só, criado uma vez a partir do que está salvo. (Refeito a cada quadro, ele nunca saía do lugar.)
    if (!filhoteEstado && estado?.alem) {
      filhoteEstado = criarFilhotePegadas(estado);
      filhoteEstado.manada = bichosEstado.filter(b => b.tipo === 'pescocudo');
    }
    if (filhoteEstado) {
      if (aoAtualizarEstado) {
        const rf = atualizarFilhotePegadas(filhoteEstado, proximo, dt);
        proximo = rf.estado;
        chamadoManada = rf.chamadoManada;
        eventos.push(...rf.eventos);
      }
      const f = filhoteEstado;
      filhoteMod.raiz.visible = ETAPAS_PEGADAS.indexOf(etapa) >= ETAPAS_PEGADAS.indexOf('filhote');
      const pulo = f.sentado || movimentoReduzido ? 0 : Math.abs(Math.sin(t * 9)) * 0.22;
      filhoteMod.raiz.position.set(f.x, f.y + pulo - (f.sentado ? 0.5 : 0), f.z);
      filhoteMod.raiz.rotation.y = f.giro;
      filhoteMod.definirLonge(longeDaCamera(f));
      filhoteMod.partes.pescoco.rotation.x = (f.sentado ? -0.2 : 0.15) + balanco(0, 0.08);
    }

    if (aoAtualizarEstado) {
      const rb = atualizarBichosPegadas(bichosEstado, proximo, dt, { chamadoManada });
      proximo = rb.estado;
      eventos.push(...rb.eventos);
    }
    for (const { estado: b, mod: m } of bichosMalhas) {
      m.raiz.position.set(b.x, b.y + pulinho(b, b.tipo === 'cacador' ? 0.25 : 0.4), b.z);
      m.raiz.rotation.y = b.giro;
      // Enquanto a manada chama o filhote, os pescoços levantam até de longe: a estátua não levanta.
      m.definirLonge(longeDaCamera(b) && !(chamadoManada && b.tipo === 'pescocudo'));
      if (b.tipo === 'pescocudo') {
        m.partes.pescoco.rotation.x = 0.25 - (b.levantando ?? 0) * 0.45 + balanco(b.fase, 0.06);
      } else if (b.tipo === 'cacador') {
        m.partes.reguaNaBoca.visible = b.temRegua;
        reguaNoChao.visible = Boolean(b.reguaNoChao);
        if (b.reguaNoChao) {
          reguaNoChao.position.set(b.reguaNoChao.x, chao(b.reguaNoChao.x, b.reguaNoChao.z), b.reguaNoChao.z);
        }
      } else if (b.tipo === 'pterossauro') {
        const bat = movimentoReduzido ? 0.1 : Math.sin(t * 2.2) * 0.14;
        m.partes.asaE.rotation.z = bat;
        m.partes.asaD.rotation.z = -bat;
      }
    }
    if (aoAtualizarEstado && (proximo !== estado || eventos.length > 0)) aoAtualizarEstado(proximo, eventos);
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
    const tVisual = movimentoReduzido ? 0 : t;
    const aberta = Boolean(estado?.alem?.aberta);
    parede.visible = folha === 2 || aberta;
    if (parede.visible) {
      corTmpClara.copy(corDiaParede).lerp(corNoiteParede, fatorNoite);
      corTmpSombra.copy(corDiaSombra).lerp(corNoiteSombra, fatorNoite);
      parede.userData.pintar(corTmpClara, corTmpSombra);
      parede.userData.atualizar(tVisual);
    }

    if (folha === 2) {
      ultimaPosicao = estado?.posicao ?? ultimaPosicao;
      const etapa = estado?.alem?.ilhas?.pegadas?.etapa ?? null;
      luzFogueira.intensity = THREE.MathUtils.lerp(14, 120, fatorNoite);
      const temMapa = Boolean(estado?.alem?.mesa?.includes?.('pegadas'));
      mesaVazia.visible = !temMapa;
      mesaFeita.visible = temMapa;
      atualizarAmigo(t, dt, etapa, movimentoReduzido);
      if (grupoPegadas) {
        const aceso = Boolean(estado?.alem?.farois?.includes?.('pegadas'));
        farolPegadas.userData.atualizar(tVisual, aceso, { fatorNoite });
        atualizarFujao(t, dt, etapa, movimentoReduzido);
        pegadonaMalha.visible = aceso;
        pegadonaMalha.userData.atualizar(tVisual);
        ramoMalha.visible = aceso && !estado?.alem?.presentes?.ramo;
        ramoMalha.userData.atualizar(tVisual);
        const feitos = estado?.alem?.ilhas?.pegadas?.feitos ?? [];
        const faro = Boolean(estado?.poderes?.includes?.('faro'));
        for (const tr of trilhasCena) {
          tr.malha.userData.atualizar(tVisual, { acesa: feitos.includes(tr.id), faro });
        }
        atualizarBichos(t, dt, estado, { movimentoReduzido, posCam, aoAtualizarEstado });
        if (posCam && t - ultimoCorte >= 0.5) {
          ultimoCorte = t;
          grupoPegadas.visible = ilhaVisivelNaNevoa(ILHAS_DO_ALEM.pegadas, posCam, fimNevoa);
          if (grupoJardim) {
            grupoJardim.visible = ilhaVisivelNaNevoa(ILHAS_DO_ALEM.jardim, posCam, fimNevoa);
          }
        }
      }
      // sem `alem.ilhas.pegadas` ela ainda não falou com ele: vale como `amigo`
      etapaVista = estado?.alem ? (etapa ?? 'amigo') : null;

      if (grupoJardim && amigoNuvem) {
        const jardimMapeado = Boolean(estado?.alem?.mesa?.includes?.('jardim'));
        const jObj = estado?.alem?.ilhas?.jardim ?? null;
        const etapaJ = jObj?.etapa ?? (jardimMapeado ? 'amigo' : null);
        amigoNuvem.raiz.visible = jardimMapeado;
        if (jardimMapeado) {
          const noPosto = Boolean(etapaJ && etapaJ !== 'amigo');
          if (noPosto && etapaJardimVista === 'amigo' && !movimentoReduzido) vooDoNuvem = { t: 0 };
          const [deN, ateN] = [LUGAR.amigoNuvem, LUGARES_JARDIM.posto];
          if (vooDoNuvem) {
            vooDoNuvem.t += dt;
            const u = Math.min(1, vooDoNuvem.t / TEMPO_DO_VOO_DO_AMIGO);
            const nx = deN.x + (ateN.x - deN.x) * suave(u);
            const nz = deN.z + (ateN.z - deN.z) * suave(u);
            const baseN = chao(deN.x, deN.z) + (chao(ateN.x, ateN.z) - chao(deN.x, deN.z)) * u;
            amigoNuvem.raiz.position.set(nx, Math.max(baseN + Math.sin(u * Math.PI) * 16, chao(nx, nz)), nz);
            amigoNuvem.raiz.rotation.y = Math.atan2(ateN.x - deN.x, ateN.z - deN.z);
            aplicarPose(amigoNuvem, 'voando', t, { noAr: true, inclinacao: 0 });
            if (u >= 1) vooDoNuvem = null;
          } else {
            const pN = noPosto ? ateN : deN;
            amigoNuvem.raiz.position.set(pN.x, chao(pN.x, pN.z), pN.z);
            amigoNuvem.raiz.rotation.y = noPosto ? -1.2 : deN.giro;
            aplicarPose(amigoNuvem, 'sentado', movimentoReduzido ? 0.97 : t, { noAr: false });
          }
        }
        const horaAtual = estado?.relogio?.hora ?? 9;
        const acesoJ = Boolean(estado?.alem?.farois?.includes?.('jardim'));
        const feitosJ = jObj?.feitos ?? [];
        const jardimAberto = Boolean(jObj?.dados?.jardimAberto);
        const abertasSet = new Set(BOTOES_JARDIM.filter(b => feitosJ.includes(b.id)).map(b => b.id));
        const bal = jObj?.dados?.balancarBotao;
        const balancarId = bal && (estado?.tempoDeJogo ?? 0) - (bal.em ?? -99) < 0.7 ? bal.id : null;
        const distBordaJ = posCam ? Math.hypot(JARDIM_GIGANTE.x - posCam.x, JARDIM_GIGANTE.z - posCam.z) - JARDIM_GIGANTE.raio : 0;
        const longeJ = distBordaJ > 220;
        floresJardim.userData.aplicarEstado({
          abertasSet,
          jardimAberto,
          balancarId,
          tempoBalanco: tVisual,
          reduzido: longeJ,
        });
        abelhaJardim.userData.atualizar(tVisual, longeJ || ehHoraAbelhaDormindo(horaAtual));
        const comMariposas = Boolean(estado?.poderes?.includes?.('lua'))
          && Math.hypot((ultimaPosicao?.x ?? 0) - LUGARES_JARDIM.florDaNoite.x, (ultimaPosicao?.z ?? 0) - LUGARES_JARDIM.florDaNoite.z) <= 18;
        florNoiteJardim.userData.atualizar(tVisual, { ehNoite: ehHoraFlorDaNoite(horaAtual), comMariposas: !longeJ && comMariposas });
        frutosJardim.visible = jardimAberto;
        borboletasJardim.userData.atualizar(tVisual, !longeJ && acesoJ);
        farolJardim.userData.atualizar(tVisual, acesoJ, { fatorNoite });
        moitaFujaoJardim.rotation.z = etapaJ === 'fujao' && !movimentoReduzido ? Math.sin(t * 7.5) * 0.09 : 0;
        fujaoFolha.raiz.visible = etapaJ ? ETAPAS_JARDIM.indexOf(etapaJ) > ETAPAS_JARDIM.indexOf('fujao') : false;
        if (fujaoFolha.raiz.visible) {
          if (etapaJardimVista === 'fujao' && !movimentoReduzido) puloDoFujaoFolha = { t: 0 };
          let uF = 1;
          if (puloDoFujaoFolha) {
            puloDoFujaoFolha.t += dt;
            uF = Math.min(1, puloDoFujaoFolha.t / TEMPO_DO_PULO);
            if (uF >= 1) puloDoFujaoFolha = null;
          }
          const fx = LUGARES_JARDIM.moita.x + (LUGARES_JARDIM.fujao.x - LUGARES_JARDIM.moita.x) * uF;
          const fz = LUGARES_JARDIM.moita.z + (LUGARES_JARDIM.fujao.z - LUGARES_JARDIM.moita.z) * uF;
          fujaoFolha.raiz.position.set(fx, chao(fx, fz) + Math.sin(uF * Math.PI) * 3.2, fz);
          aplicarPose(fujaoFolha, uF < 1 ? 'feliz' : 'sentado', movimentoReduzido ? 0.97 : t, { noAr: false });
        }
        florPresMalha.visible = acesoJ && !estado?.alem?.presentes?.flor;
        if (florPresMalha.visible) florPresMalha.userData.atualizar(tVisual);
        if (polenAsas) {
          const corPolen = jObj?.dados?.polen ?? null;
          polenAsas.userData.atualizar(tVisual, corPolen);
          if (corPolen && ultimaPosicao) {
            polenAsas.position.set(ultimaPosicao.x, ultimaPosicao.y, ultimaPosicao.z);
            polenAsas.rotation.y = Math.PI - ((ultimaPosicao.direcao ?? 0) * Math.PI) / 180;
          }
        }
        etapaJardimVista = estado?.alem ? (etapaJ ?? 'amigo') : null;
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

  /** O lugar de cada espécie para o caderno: o bicho mais perto dela, e não sempre o primeiro da lista. */
  function posicoesBichosAlem() {
    const mapa = {};
    const longe = b => (ultimaPosicao ? Math.hypot(b.x - ultimaPosicao.x, b.z - ultimaPosicao.z) : 0);
    for (const b of bichosEstado) {
      const atual = mapa[b.entradaId];
      if (!atual || longe(b) < longe(atual)) mapa[b.entradaId] = { x: b.x, y: b.y, z: b.z };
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
    colunasDaCamera,
    filhotePerdido: () => filhoteEstado,
    atualizar,
  };
}
