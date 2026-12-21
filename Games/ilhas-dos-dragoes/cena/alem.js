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
import { estatuaDoDragao, montarDragao } from './dragao-pele.js';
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
  ETAPAS_JARDIM, botoesDoNivel, ehHoraAbelhaDormindo, ehHoraFlorDaNoite,
} from '../alem-fase3.js';
import {
  BURACO_AZUL, LUGARES_AZUL, POCO_AZUL,
} from '../buraco-azul.js';
import {
  conchaPresenteMalha, criarCaminhoDeLuzes, criarCavernaAzul,
  criarCoraisDoBuraco, criarOndasDeCanto, criarRespingos, criarParedeDoPoco, farolDoBuracoAzul, modeloBaleia, moitaDoFujaoAzul,
  placaDeCorais,
} from './pecas-azul.js';
import {
  ETAPAS_AZUL, LUGAR_DO_CANTO_GRAVE, atualizarBaleiaAzul, criarFilhoteBaleia, lanternaAcesaAzul,
} from '../alem-fase4.js';
import {
  ILHA_DA_NEVOA, LUGARES_NEVOA,
} from '../ilha-da-nevoa.js';
import {
  modeloDragaoNevoa, nevoaPuxada, nuvensDaPassagem, presenteNoChao,
} from './pecas-nevoa.js';
import {
  DURACAO_CENA_FINAL, estadoVisualDragaoNevoa, presentesEntregues, todosPresentesComEla,
} from '../alem-fase5.js';

/**
 * As caixas que cobrem a parede de névoa, em 12 fatias de norte a sul, com folga para as bolas que balançam.
 * Uma caixa só, de 720 m, dava “está na vista” mesmo com a parede inteira atrás da câmera.
 */
export function caixasDaParedeDeNevoa(folha) {
  const [x, paraDentro] = folha === 1 ? [PASSAGEM.ida.x, 1] : [PASSAGEM.volta.x, -1];
  const [perto, longe] = [x - paraDentro * 40, x + paraDentro * 210];
  return Array.from({ length: 12 }, (_, i) => new THREE.Box3(
    new THREE.Vector3(Math.min(perto, longe), -30, -360 + i * 60),
    new THREE.Vector3(Math.max(perto, longe), 160, -300 + i * 60),
  ));
}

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
const DURACAO_DO_SALTO = 6;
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

  const nuvensLimpas = nuvensDaPassagem({ lado: folha === 1 ? -1 : 1 });
  nuvensLimpas.position.set(folha === 1 ? PASSAGEM.ida.x : PASSAGEM.volta.x, 0, 0);
  nuvensLimpas.visible = false;
  grupo.add(nuvensLimpas);
  // A parede tem 21 mil triângulos e uma esfera em volta que pega a câmera no acampamento: o three desenhava
  // tudo mesmo com ela atrás da jogadora. As caixas, conferidas com o que a câmera vê, tiram a parede do desenho.
  const caixasDaParede = caixasDaParedeDeNevoa(folha);
  const vista = new THREE.Frustum();
  const vistaMatriz = new THREE.Matrix4();
  function paredeNaVista(camera) {
    if (!camera) return true;
    camera.updateMatrixWorld();
    vista.setFromProjectionMatrix(vistaMatriz.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    return caixasDaParede.some(caixa => vista.intersectsBox(caixa));
  }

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
  let raboJardim = null;
  let farolJardim = null;
  let moitaFujaoJardim = null;
  let fujaoFolha = null;
  let florPresMalha = null;
  let polenAsas = null;
  let etapaJardimVista = null;
  let vooDoNuvem = null;
  let puloDoFujaoFolha = null;
  let amigoAgua = null;
  let grupoAzul = null;
  let farolAzul = null;
  let coraisAzul = null;
  let cavernaAzul = null;
  let luzesAzul = null;
  let lanternaAzul = null;
  let baleiaMae = null;
  let baleiaFilhote = null;
  let baleiaEstado = null;
  let ondasCanto = null;
  const ondas = { mae: null, grave: null };
  let saltoAtivo = false;
  let respingos = null;
  let moitaFujaoAzul = null;
  let fujaoAgua = null;
  let conchaMalha = null;
  let etapaAzulVista = null;
  let vooDoAgua = null;
  let puloDoFujaoAgua = null;
  let grupoNevoa = null;
  let dragaoNevoa = null;
  let nevoaPuxadaMalha = null;
  let anelMarcaNevoa = null;
  const presentesNevoa = {};
  let finalAtivo = false;
  let grupoChegada14 = null;
  const estatuas14 = [];
  let passeioFilhote = null;
  let passeioFilhoteEspecie = null;
  let ultimaPosicao = null;
  const colunasDaCamera = [];
  const trilhasCena = [];
  const bichosEstado = [];
  const bichosMalhas = [];
  const estatuas = new Map();
  let ultimoCorte = -10;

  function definirSombra(obj, ativo) {
    if (obj.userData.comSombra === ativo) return;
    obj.userData.comSombra = ativo;
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.sombraOriginal ??= o.castShadow;
      o.castShadow = ativo && o.userData.sombraOriginal;
    });
  }

  function obterEstatua(chave, dragao, destino) {
    if (!estatuas.has(chave)) {
      aplicarPose(dragao, 'sentado', 0.97, { noAr: false });
      const e = estatuaDoDragao(dragao);
      for (const m of e.children) {
        m.castShadow = false;
        m.receiveShadow = false;
      }
      e.visible = false;
      destino.add(e);
      estatuas.set(chave, e);
    }
    return estatuas.get(chave);
  }

  function atualizarLodDragao(chave, dragao, destino, posCam, { maxDist, emMovimento = false } = {}) {
    const est = estatuas.get(chave) ?? null;
    const dist = posCam ? Math.hypot(dragao.raiz.position.x - posCam.x, dragao.raiz.position.z - posCam.z) : 0;
    if (!posCam || emMovimento) { // voando ou pulando na frente dela: sempre o dragão de verdade
      dragao.raiz.visible = true;
      if (est) est.visible = false;
      definirSombra(dragao.raiz, dist <= 40);
      return;
    }
    if (dist <= 45) {
      dragao.raiz.visible = true;
      if (est) est.visible = false;
      definirSombra(dragao.raiz, dist <= 40);
    } else if (dist <= maxDist) {
      dragao.raiz.visible = false;
      const e = obterEstatua(chave, dragao, destino);
      e.visible = true;
      e.position.copy(dragao.raiz.position);
      e.rotation.y = dragao.raiz.rotation.y;
    } else {
      dragao.raiz.visible = false;
      if (est) est.visible = false;
    }
  }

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

      raboJardim = desenhoDoRabo(alturaDoTerreno);
      grupoJardim.add(raboJardim);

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

    if (ilhaPronta('azul')) {
      // Uma luz só para o Buraco Azul (seção 3.4): criada junto com a cena e apagada.
      lanternaAzul = new THREE.PointLight(0xd9f6ff, 0, 28, 1.3);
      lanternaAzul.position.set(POCO_AZUL.x, -20, POCO_AZUL.z);
      grupo.add(lanternaAzul);

      amigoAgua = montarDragao({ especie: 'agua', idade: 1 });
      amigoAgua.raiz.name = 'alem-dragao-agua';
      amigoAgua.raiz.position.set(LUGAR.amigoAgua.x, chao(LUGAR.amigoAgua.x, LUGAR.amigoAgua.z), LUGAR.amigoAgua.z);
      amigoAgua.raiz.rotation.y = LUGAR.amigoAgua.giro;
      amigoAgua.raiz.visible = false;
      grupo.add(amigoAgua.raiz);

      grupoAzul = new THREE.Group();
      grupoAzul.name = 'alem-ilha-azul';
      grupo.add(grupoAzul);

      grupoAzul.add(criarParedeDoPoco(alturaDoTerreno));
      coraisAzul = criarCoraisDoBuraco(alturaDoTerreno);
      grupoAzul.add(coraisAzul);
      cavernaAzul = criarCavernaAzul();
      grupoAzul.add(cavernaAzul);
      luzesAzul = criarCaminhoDeLuzes();
      grupoAzul.add(luzesAzul);

      const placa = placaDeCorais();
      placa.position.set(LUGARES_AZUL.posto.x + 2.5, chao(LUGARES_AZUL.posto.x + 2.5, LUGARES_AZUL.posto.z + 1.5), LUGARES_AZUL.posto.z + 1.5);
      grupoAzul.add(placa);

      const rumoAzulRad = (rumoDoFarol('azul') * Math.PI) / 180;
      farolAzul = farolDoBuracoAzul({ rumoRad: rumoAzulRad });
      por(farolAzul, LUGARES_AZUL.farol, grupoAzul);
      colunasDaCamera.push({
        x: LUGARES_AZUL.farol.x, z: LUGARES_AZUL.farol.z, raio: 5.4, topo: farolAzul.position.y + 20,
      });

      baleiaMae = modeloBaleia({ filhote: false });
      baleiaMae.position.set(LUGARES_AZUL.maeBaleia.x, -2.5, LUGARES_AZUL.maeBaleia.z);
      grupoAzul.add(baleiaMae);

      baleiaFilhote = modeloBaleia({ filhote: true });
      baleiaFilhote.position.set(LUGARES_AZUL.filhoteBaleia.x, -2.0, LUGARES_AZUL.filhoteBaleia.z);
      grupoAzul.add(baleiaFilhote);

      ondasCanto = criarOndasDeCanto();
      grupoAzul.add(ondasCanto);
      respingos = criarRespingos();
      respingos.visible = false;
      grupoAzul.add(respingos);

      moitaFujaoAzul = por(moitaDoFujaoAzul(), LUGARES_AZUL.moita, grupoAzul);
      fujaoAgua = montarDragao({ especie: 'agua', idade: 0 });
      fujaoAgua.raiz.name = 'alem-fujao-agua';
      fujaoAgua.raiz.position.set(LUGARES_AZUL.fujao.x, chao(LUGARES_AZUL.fujao.x, LUGARES_AZUL.fujao.z), LUGARES_AZUL.fujao.z);
      fujaoAgua.raiz.rotation.y = -1.2;
      fujaoAgua.raiz.visible = false;
      grupoAzul.add(fujaoAgua.raiz);

      conchaMalha = conchaPresenteMalha();
      conchaMalha.position.set(LUGARES_AZUL.concha.x, LUGARES_AZUL.concha.y, LUGARES_AZUL.concha.z);
      conchaMalha.visible = false;
      grupoAzul.add(conchaMalha);
    }

    if (ilhaPronta('nevoa')) {
      grupoNevoa = new THREE.Group();
      grupoNevoa.name = 'alem-ilha-nevoa';
      grupo.add(grupoNevoa);

      dragaoNevoa = modeloDragaoNevoa();
      dragaoNevoa.position.set(LUGARES_NEVOA.dragao.x, LUGARES_NEVOA.dragao.altura, LUGARES_NEVOA.dragao.z);
      dragaoNevoa.rotation.y = -Math.PI / 2;
      grupoNevoa.add(dragaoNevoa);

      nevoaPuxadaMalha = nevoaPuxada();
      nevoaPuxadaMalha.position.set(LUGARES_NEVOA.cabeca.x, 2, LUGARES_NEVOA.cabeca.z);
      grupoNevoa.add(nevoaPuxadaMalha);

      for (const m of LUGARES_NEVOA.marcas) {
        const pm = presenteNoChao(m.id);
        pm.position.set(m.x, chao(m.x, m.z), m.z);
        pm.visible = false;
        grupoNevoa.add(pm);
        presentesNevoa[m.id] = pm;
      }

      anelMarcaNevoa = new THREE.Mesh(
        new THREE.RingGeometry(1.8, 2.5, 24),
        new THREE.MeshBasicMaterial({ color: 0xffe066, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
      );
      anelMarcaNevoa.rotation.x = -Math.PI / 2;
      anelMarcaNevoa.visible = false;
      grupoNevoa.add(anelMarcaNevoa);

      grupoChegada14 = new THREE.Group();
      grupoChegada14.name = 'alem-chegada-14';
      grupoChegada14.visible = false;
      const especies14 = ['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua'];
      LUGARES_NEVOA.chegada14.forEach((pos, idx) => {
        const esp = especies14[idx % especies14.length];
        const dr = montarDragao({ especie: esp, idade: idx < 7 ? 1 : 0 });
        aplicarPose(dr, 'sentado', 0.97, { noAr: false });
        const est = estatuaDoDragao(dr);
        for (const mm of est.children) {
          mm.castShadow = false;
          mm.receiveShadow = false;
        }
        est.position.set(pos.x, chao(pos.x, pos.z), pos.z);
        est.rotation.y = pos.giro;
        grupoChegada14.add(est);
        estatuas14.push(est);
      });
      grupoNevoa.add(grupoChegada14);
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
    camera = null,
    fimNevoa = 430,
    dt = 0.016,
    aoAtualizarEstado = null,
    aoTocar = null,
  } = {}) {
    const tVisual = movimentoReduzido ? 0 : t;
    const aberta = Boolean(estado?.alem?.aberta);
    const terminouAlem = estado?.alem?.etapa === 'fim';
    nuvensLimpas.visible = aberta && terminouAlem && (folha === 1 || !posCam || (posCam.x - PASSAGEM.volta.x) <= fimNevoa + 60) && paredeNaVista(camera);
    parede.visible = !terminouAlem && (folha === 2
      ? (!posCam || (posCam.x - PASSAGEM.volta.x) <= fimNevoa + 60)
      : aberta) && paredeNaVista(camera);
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
      atualizarLodDragao('amigo', amigo, grupo, posCam, { maxDist: 220, emMovimento: Boolean(vooDoAmigo) });
      if (grupoPegadas) {
        const distBordaP = posCam ? Math.hypot(ILHAS_DO_ALEM.pegadas.x - posCam.x, ILHAS_DO_ALEM.pegadas.z - posCam.z) - ILHAS_DO_ALEM.pegadas.raio : 0;
        const longeP = distBordaP > 200;
        const aceso = Boolean(estado?.alem?.farois?.includes?.('pegadas'));
        farolPegadas.userData.atualizar(tVisual, aceso, { fatorNoite });
        atualizarFujao(t, dt, etapa, movimentoReduzido);
        if (moitaFujao) moitaFujao.visible = !longeP;
        if (fujaoBrasa.raiz.visible) {
          atualizarLodDragao('fujaoBrasa', fujaoBrasa, grupoPegadas, posCam, { maxDist: 100, emMovimento: Boolean(puloDoFujao) });
        } else {
          const eFB = estatuas.get('fujaoBrasa');
          if (eFB) eFB.visible = false;
        }
        pegadonaMalha.visible = !longeP && aceso;
        if (pegadonaMalha.visible) pegadonaMalha.userData.atualizar(tVisual);
        ramoMalha.visible = !longeP && aceso && !estado?.alem?.presentes?.ramo;
        if (ramoMalha.visible) ramoMalha.userData.atualizar(tVisual);
        const feitos = estado?.alem?.ilhas?.pegadas?.feitos ?? [];
        const faro = Boolean(estado?.poderes?.includes?.('faro'));
        for (const tr of trilhasCena) {
          tr.malha.visible = !longeP;
          if (!longeP) tr.malha.userData.atualizar(tVisual, { acesa: feitos.includes(tr.id), faro });
        }
        atualizarBichos(t, dt, estado, { movimentoReduzido, posCam, aoAtualizarEstado });
        if (longeP) {
          if (filhoteMod) filhoteMod.raiz.visible = false;
          if (reguaNoChao) reguaNoChao.visible = false;
          for (const { mod: m } of bichosMalhas) m.raiz.visible = false;
        } else {
          for (const { mod: m } of bichosMalhas) m.raiz.visible = true;
        }
        if (posCam && t - ultimoCorte >= 0.5) {
          ultimoCorte = t;
          grupoPegadas.visible = ilhaVisivelNaNevoa(ILHAS_DO_ALEM.pegadas, posCam, fimNevoa);
          if (grupoJardim) {
            grupoJardim.visible = ilhaVisivelNaNevoa(ILHAS_DO_ALEM.jardim, posCam, fimNevoa);
          }
          if (grupoAzul) {
            grupoAzul.visible = ilhaVisivelNaNevoa(ILHAS_DO_ALEM.buracoAzul, posCam, fimNevoa);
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
          atualizarLodDragao('amigoNuvem', amigoNuvem, grupo, posCam, { maxDist: 220, emMovimento: Boolean(vooDoNuvem) });
        } else {
          const eN = estatuas.get('amigoNuvem');
          if (eN) eN.visible = false;
        }
        const horaAtual = estado?.relogio?.hora ?? 9;
        const acesoJ = Boolean(estado?.alem?.farois?.includes?.('jardim'));
        const feitosJ = jObj?.feitos ?? [];
        const jardimAberto = Boolean(jObj?.dados?.jardimAberto);
        const abertasSet = new Set(BOTOES_JARDIM.filter(b => feitosJ.includes(b.id)).map(b => b.id));
        const bal = jObj?.dados?.balancarBotao;
        const balancarId = bal && (estado?.tempoDeJogo ?? 0) - (bal.em ?? -99) < 0.7 ? bal.id : null;
        const distBordaJ = posCam ? Math.hypot(JARDIM_GIGANTE.x - posCam.x, JARDIM_GIGANTE.z - posCam.z) - JARDIM_GIGANTE.raio : 0;
        const longeJ = distBordaJ > 200;
        floresJardim.userData.aplicarEstado({
          abertasSet,
          daMissao: new Set(botoesDoNivel(estado?.nivel ?? 'aventura').map(b => b.id)),
          jardimAberto,
          balancarId,
          tempoBalanco: tVisual,
          reduzido: longeJ,
        });
        abelhaJardim.userData.atualizar(tVisual, longeJ || ehHoraAbelhaDormindo(horaAtual));
        const comMariposas = Boolean(estado?.poderes?.includes?.('lua'))
          && Math.hypot((ultimaPosicao?.x ?? 0) - LUGARES_JARDIM.florDaNoite.x, (ultimaPosicao?.z ?? 0) - LUGARES_JARDIM.florDaNoite.z) <= 18;
        florNoiteJardim.userData.atualizar(tVisual, { ehNoite: ehHoraFlorDaNoite(horaAtual), comMariposas: !longeJ && comMariposas });
        frutosJardim.visible = !longeJ && jardimAberto;
        if (raboJardim) raboJardim.visible = !longeJ;
        borboletasJardim.userData.atualizar(tVisual, !longeJ && acesoJ);
        farolJardim.userData.atualizar(tVisual, acesoJ, { fatorNoite });
        moitaFujaoJardim.visible = !longeJ;
        moitaFujaoJardim.rotation.z = !longeJ && etapaJ === 'fujao' && !movimentoReduzido ? Math.sin(t * 7.5) * 0.09 : 0;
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
          atualizarLodDragao('fujaoFolha', fujaoFolha, grupoJardim, posCam, { maxDist: 100, emMovimento: Boolean(puloDoFujaoFolha) });
        } else {
          const eFF = estatuas.get('fujaoFolha');
          if (eFF) eFF.visible = false;
        }
        florPresMalha.visible = !longeJ && acesoJ && !estado?.alem?.presentes?.flor;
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

      if (grupoAzul && amigoAgua) {
        const azulMapeado = Boolean(estado?.alem?.mesa?.includes?.('azul'));
        const aObj = estado?.alem?.ilhas?.azul ?? null;
        const etapaA = aObj?.etapa ?? (azulMapeado ? 'amigo' : null);
        amigoAgua.raiz.visible = azulMapeado;
        if (azulMapeado) {
          const noPostoA = Boolean(etapaA && etapaA !== 'amigo');
          if (noPostoA && etapaAzulVista === 'amigo' && !movimentoReduzido) vooDoAgua = { t: 0 };
          const [deA, ateA] = [LUGAR.amigoAgua, LUGARES_AZUL.posto];
          if (vooDoAgua) {
            vooDoAgua.t += dt;
            const u = Math.min(1, vooDoAgua.t / TEMPO_DO_VOO_DO_AMIGO);
            const ax = deA.x + (ateA.x - deA.x) * suave(u);
            const az = deA.z + (ateA.z - deA.z) * suave(u);
            const baseA = chao(deA.x, deA.z) + (chao(ateA.x, ateA.z) - chao(deA.x, deA.z)) * u;
            amigoAgua.raiz.position.set(ax, Math.max(baseA + Math.sin(u * Math.PI) * 16, chao(ax, az)), az);
            amigoAgua.raiz.rotation.y = Math.atan2(ateA.x - deA.x, ateA.z - deA.z);
            aplicarPose(amigoAgua, 'voando', t, { noAr: true, inclinacao: 0 });
            if (u >= 1) vooDoAgua = null;
          } else {
            const pA = noPostoA ? ateA : deA;
            amigoAgua.raiz.position.set(pA.x, chao(pA.x, pA.z), pA.z);
            amigoAgua.raiz.rotation.y = noPostoA ? -1.4 : deA.giro;
            aplicarPose(amigoAgua, 'sentado', movimentoReduzido ? 0.97 : t, { noAr: false });
          }
          atualizarLodDragao('amigoAgua', amigoAgua, grupo, posCam, { maxDist: 220, emMovimento: Boolean(vooDoAgua) });
        } else {
          const eA = estatuas.get('amigoAgua');
          if (eA) eA.visible = false;
        }
        const distBordaA = posCam ? Math.hypot(BURACO_AZUL.x - posCam.x, BURACO_AZUL.z - posCam.z) - BURACO_AZUL.raio : 0;
        const longeA = distBordaA > 200;
        const acesoA = Boolean(estado?.alem?.farois?.includes?.('azul'));
        if (farolAzul) farolAzul.userData.atualizar(tVisual, acesoA, { fatorNoite });
        const profA = ultimaPosicao?.modo === 'mergulho' ? Math.max(0, -ultimaPosicao.y) : 0;
        const acesaLanterna = lanternaAcesaAzul(estado);
        if (lanternaAzul) {
          lanternaAzul.intensity = acesaLanterna ? 58 : 0;
          if (ultimaPosicao) {
            // Junto dela e um pouco acima: 3,5 m à frente, a luz entrava na rocha e a parede apagava de perto.
            lanternaAzul.position.set(ultimaPosicao.x, ultimaPosicao.y + 2.2, ultimaPosicao.z);
          }
        }
        if (coraisAzul) {
          coraisAzul.visible = !longeA;
          if (!longeA) coraisAzul.userData.atualizarCores(profA, acesaLanterna, lanternaAzul?.position ?? null);
        }
        if (cavernaAzul) cavernaAzul.visible = !longeA;
        if (luzesAzul) {
          luzesAzul.userData.atualizar(tVisual, {
            ativos: Math.min(5, aObj?.dados?.luzAtual ?? 0),
            lanternaAcesa: acesaLanterna,
            piscarForte: Boolean(aObj?.dados?.piscarForte),
            passeio: estado?.nivel === 'passeio',
            visivel: !longeA && etapaA === 'luzes',
          });
        }
        const depoisDoSalto = Boolean(etapaA) && ETAPAS_AZUL.indexOf(etapaA) > ETAPAS_AZUL.indexOf('baleia');
        if (etapaA === 'baleia' && aoAtualizarEstado) {
          if (!baleiaEstado || baleiaEstado.chegou) baleiaEstado = criarFilhoteBaleia(estado);
          const rb = atualizarBaleiaAzul(baleiaEstado, estado, dt);
          if (rb.estado !== estado || rb.eventos.length > 0) aoAtualizarEstado(rb.estado, rb.eventos);
        }
        // As baleias só aparecem quando a história chega nelas; depois do salto, ficam juntas do lado de fora.
        const baleiasAqui = !longeA && (etapaA === 'baleia' || depoisDoSalto);
        baleiaMae.visible = baleiasAqui;
        baleiaFilhote.visible = baleiasAqui && Boolean(baleiaEstado || depoisDoSalto);
        if (baleiasAqui && !saltoAtivo) {
          const M = LUGARES_AZUL.maeBaleia;
          const angM = movimentoReduzido ? 1.4 : tVisual * 0.09;
          nadarEmVolta(baleiaMae, M, 9, angM, -0.95);
          baleiaMae.userData.atualizar(tVisual, { nadando: !movimentoReduzido });
          if (depoisDoSalto || !baleiaEstado) {
            nadarEmVolta(baleiaFilhote, M, 15, angM + 0.12, -0.35);
          } else {
            baleiaFilhote.position.set(baleiaEstado.x, baleiaEstado.y, baleiaEstado.z);
            baleiaFilhote.rotation.set(0, baleiaEstado.giro, 0);
          }
          baleiaFilhote.userData.atualizar(tVisual + 3, { nadando: !movimentoReduzido });
        }
        if (ondasCanto) {
          // `t` negativo é a espera: a mãe responde depois do Canto dela, e o grave vem depois da mãe.
          for (const nome of ['mae', 'grave']) {
            const o = ondas[nome];
            if (o === null) continue;
            const antes = o.t;
            o.t += dt;
            if (antes < 0 && o.t >= 0) aoTocar?.(nome === 'mae' ? 'cantoBaleia' : 'cantoGrave');
            if (o.t > o.dura) ondas[nome] = null;
          }
          const u = o => (o && o.t >= 0 ? o.t / o.dura : -1);
          ondasCanto.visible = u(ondas.mae) >= 0 || u(ondas.grave) >= 0;
          ondasCanto.userData.atualizar({
            mae: { x: baleiaMae.position.x, z: baleiaMae.position.z, u: u(ondas.mae) },
            grave: { ...LUGAR_DO_CANTO_GRAVE, u: u(ondas.grave) },
          });
          // “O mar treme um pouco”: só com o grave, e nunca com o movimento reduzido.
          const uG = u(ondas.grave);
          if (camera && !saltoAtivo && uG >= 0 && uG < 0.7 && !movimentoReduzido) {
            camera.position.y += Math.sin(t * 41) * 0.09 * (1 - uG / 0.7);
          }
        }
        if (moitaFujaoAzul) {
          moitaFujaoAzul.visible = !longeA;
          moitaFujaoAzul.rotation.z = !longeA && etapaA === 'fujao' && !movimentoReduzido ? Math.sin(t * 7.5) * 0.09 : 0;
        }
        if (fujaoAgua) {
          fujaoAgua.raiz.visible = etapaA ? ETAPAS_AZUL.indexOf(etapaA) > ETAPAS_AZUL.indexOf('fujao') : false;
          if (fujaoAgua.raiz.visible) {
            if (etapaAzulVista === 'fujao' && !movimentoReduzido) puloDoFujaoAgua = { t: 0 };
            let uA = 1;
            if (puloDoFujaoAgua) {
              puloDoFujaoAgua.t += dt;
              uA = Math.min(1, puloDoFujaoAgua.t / TEMPO_DO_PULO);
              if (uA >= 1) puloDoFujaoAgua = null;
            }
            const ax = LUGARES_AZUL.moita.x + (LUGARES_AZUL.fujao.x - LUGARES_AZUL.moita.x) * uA;
            const az = LUGARES_AZUL.moita.z + (LUGARES_AZUL.fujao.z - LUGARES_AZUL.moita.z) * uA;
            fujaoAgua.raiz.position.set(ax, chao(ax, az) + Math.sin(uA * Math.PI) * 3.2, az);
            aplicarPose(fujaoAgua, uA < 1 ? 'feliz' : 'sentado', movimentoReduzido ? 0.97 : t, { noAr: false });
            atualizarLodDragao('fujaoAgua', fujaoAgua, grupoAzul, posCam, { maxDist: 100, emMovimento: Boolean(puloDoFujaoAgua) });
          } else {
            const eFA = estatuas.get('fujaoAgua');
            if (eFA) eFA.visible = false;
          }
        }
        if (conchaMalha) {
          conchaMalha.visible = !longeA && acesoA && !estado?.alem?.presentes?.concha;
          if (conchaMalha.visible) conchaMalha.userData.atualizar(tVisual);
        }
        etapaAzulVista = estado?.alem ? (etapaA ?? 'amigo') : null;
      }

      if (grupoNevoa && dragaoNevoa) {
        const etapaGeral = estado?.alem?.etapa;
        const descoberta = Boolean(estado?.alem?.mesa?.includes?.('nevoa')) || ['morro', 'nome', 'festa', 'fim'].includes(etapaGeral);
        const vis = estadoVisualDragaoNevoa(estado);
        const posD = vis.pos;
        const distD = posCam ? Math.hypot(posD.x - posCam.x, posD.z - posCam.z) : 0;
        const pertoD = vis.noMar ? distD <= fimNevoa + 160 : ilhaVisivelNaNevoa(ILHA_DA_NEVOA, posCam, fimNevoa, 80);
        grupoNevoa.visible = descoberta && (pertoD || finalAtivo);
        if (grupoNevoa.visible && !finalAtivo) {
          dragaoNevoa.position.set(posD.x, posD.y, posD.z);
          dragaoNevoa.rotation.y = posD.giro;
          dragaoNevoa.userData.atualizar(tVisual, {
            respirar: vis.respirar && !movimentoReduzido,
            olhoAberto: vis.olhoAberto,
            cabecaErguida: vis.cabecaErguida,
            musgoEscorregando: vis.musgoEscorregando && !movimentoReduzido,
            noMar: vis.noMar,
          });
          nevoaPuxadaMalha?.userData?.atualizar(tVisual, 0);
          for (const m of LUGARES_NEVOA.marcas) {
            if (presentesNevoa[m.id]) {
              presentesNevoa[m.id].visible = !vis.noMar && estado?.alem?.presentes?.[m.id] === 'entregue';
            }
          }
          if (anelMarcaNevoa) {
            const entregues = presentesEntregues(estado);
            const proxMarca = etapaGeral === 'morro' && todosPresentesComEla(estado)
              ? LUGARES_NEVOA.marcas[entregues.length]
              : null;
            anelMarcaNevoa.visible = Boolean(proxMarca);
            if (proxMarca) {
              anelMarcaNevoa.position.set(proxMarca.x, chao(proxMarca.x, proxMarca.z) + 0.14, proxMarca.z);
            }
          }
          if (grupoChegada14) grupoChegada14.visible = false;
        }
      }

      // Filhote da Parte 3 acompanhando em passeio do lado de lá (N5D, seção 3.8).
      const pass = estado?.passeioParte3;
      if (pass?.amigoId) {
        if (!passeioFilhote || passeioFilhoteEspecie !== pass.amigoId) {
          if (passeioFilhote) grupo.remove(passeioFilhote.raiz);
          passeioFilhote = montarDragao({ especie: pass.amigoId, idade: 0 });
          passeioFilhoteEspecie = pass.amigoId;
          grupo.add(passeioFilhote.raiz);
        }
        passeioFilhote.raiz.visible = true;
        passeioFilhote.raiz.position.set(pass.x, pass.y, pass.z);
        passeioFilhote.raiz.rotation.y = Math.PI - ((pass.direcao ?? 0) * Math.PI) / 180;
        aplicarPose(passeioFilhote, pass.noChao ? 'sentado' : 'voando', movimentoReduzido ? 0.97 : t, { noAr: !pass.noChao });
      } else if (passeioFilhote) {
        passeioFilhote.raiz.visible = false;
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

  /** Põe a baleia numa volta de raio `raio`, com o nariz (que no modelo é +x) para onde ela nada. */
  function nadarEmVolta(malha, centro, raio, ang, y) {
    malha.position.set(centro.x + Math.cos(ang) * raio, y, centro.z + Math.sin(ang) * raio);
    malha.rotation.set(0, -(ang + Math.PI / 2), 0);
  }

  /**
   * O salto (N4D): mãe e filhote saem da água juntos, contra o sol baixo. De tarde ele está a oeste e a câmera olha
   * para lá; de manhã, a leste. Ela olha a cena do ar, ao lado da câmera.
   */
  function quadroDaCena(tipo, tempo, estado, camera) {
    if (tipo === 'nevoa-final' && dragaoNevoa) {
      finalAtivo = true;
      if (grupoNevoa) grupoNevoa.visible = true;
      if (anelMarcaNevoa) anelMarcaNevoa.visible = false;
      const u = Math.min(1, tempo / DURACAO_CENA_FINAL);
      const puxar = u < 0.35 ? u / 0.35 : Math.max(0, 1 - (u - 0.35) / 0.35);
      const lev = Math.min(1, u / 0.3);
      dragaoNevoa.position.set(LUGARES_NEVOA.dragao.x, LUGARES_NEVOA.dragao.altura, LUGARES_NEVOA.dragao.z);
      dragaoNevoa.rotation.y = -Math.PI / 2;
      dragaoNevoa.userData.atualizar(tempo, {
        respirar: true,
        olhoAberto: 1,
        cabecaErguida: 1,
        levantando: lev,
      });
      nevoaPuxadaMalha?.userData?.atualizar(tempo, puxar);
      if (grupoChegada14) {
        grupoChegada14.visible = u >= 0.28;
        const k = Math.min(1, Math.max(0, (u - 0.28) / 0.42));
        estatuas14.forEach((est, i) => {
          const destino = LUGARES_NEVOA.chegada14[i];
          const x = destino.x - (1 - k) * 90;
          const y = chao(destino.x, destino.z) + (1 - k) * 32;
          est.position.set(x, y, destino.z);
        });
      }
      camera.position.set(2012 - u * 16, 22 + u * 8, 86 + u * 10);
      camera.fov = 56;
      camera.updateProjectionMatrix();
      camera.lookAt(2095, 14, 20);
      return { ela: { x: 2042, y: chao(2042, 20), z: 20, direcao: 90, modo: 'chao' } };
    }
    if (tipo !== 'azul-salto' || !baleiaMae) return null;
    saltoAtivo = true;
    const deManha = (estado?.relogio?.hora ?? 17.5) < 12;
    const s = deManha ? 1 : -1; // para onde a câmera olha: +1 leste, -1 oeste
    const M = LUGARES_AZUL.maeBaleia;
    const reduzido = estado?.opcoes?.movimentoReduzido === true;
    const u = Math.min(1, tempo / DURACAO_DO_SALTO);
    camera.position.set(M.x - s * (reduzido ? 38 : 40 - 4 * u), 5.2, M.z + 5);
    camera.fov = 50;
    camera.updateProjectionMatrix();
    camera.lookAt(M.x, 7, M.z);
    // Eles nadam lado a lado, saltam de sul para norte e mergulham: a câmera vê os dois de perfil.
    const saltar = (malha, x, atraso, altura, alcance, yAgua, dz = 0) => {
      const v = Math.min(1, Math.max(0, (tempo - atraso) / 2.9));
      const arco = Math.sin(v * Math.PI);
      malha.visible = true;
      malha.position.set(x, yAgua + arco * altura - (v <= 0 || v >= 1 ? 1.2 : 0), M.z + dz + alcance * (0.5 - v));
      malha.rotation.set(0, Math.PI / 2, Math.cos(v * Math.PI) * 0.95 * (v > 0 && v < 1 ? 1 : 0), 'YXZ');
      malha.userData.atualizar(tempo, { nadando: true });
      return v;
    };
    const vM = saltar(baleiaMae, M.x, 1.2, 10.5, 24, -1.4);
    const vF = saltar(baleiaFilhote, M.x - s * 9, 1.6, 7.4, 17, -0.8, 6);
    respingos.userData.atualizar([
      { x: M.x, z: M.z + 12, t: vM > 0 ? tempo - 1.2 : -1, raio: 5 },
      { x: M.x, z: M.z - 12, t: vM >= 0.93 ? tempo - 1.2 - 2.9 * 0.93 : -1, raio: 7 },
      { x: M.x - s * 9, z: M.z + 14.5, t: vF > 0 ? tempo - 1.6 : -1, raio: 3 },
      { x: M.x - s * 9, z: M.z - 2.5, t: vF >= 0.93 ? tempo - 1.6 - 2.9 * 0.93 : -1, raio: 4 },
    ]);
    respingos.visible = true;
    return { ela: { x: M.x - s * 13, y: 4.5, z: M.z + 15, direcao: deManha ? 80 : 280, modo: 'voo' } };
  }

  /** O lugar de cada espécie para o caderno: o bicho mais perto dela, e não sempre o primeiro da lista. */
  function posicoesBichosAlem() {
    const mapa = {};
    const longe = b => (ultimaPosicao ? Math.hypot(b.x - ultimaPosicao.x, b.z - ultimaPosicao.z) : 0);
    for (const b of bichosEstado) {
      const atual = mapa[b.entradaId];
      if (!atual || longe(b) < longe(atual)) mapa[b.entradaId] = { x: b.x, y: b.y, z: b.z };
    }
    if (abelhaJardim?.visible) { // de noite ela dorme lá dentro
      mapa.abelha = { x: LUGARES_JARDIM.colmeia.x, y: LUGARES_JARDIM.colmeia.altura + 4.5, z: LUGARES_JARDIM.colmeia.z };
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
    dispararOndaMae: () => { ondas.mae = { t: -0.9, dura: 3.2 }; },
    dispararOndaGrave: () => { ondas.grave = { t: -3.6, dura: 3.6 }; },
    duracaoDaCena: tipo => (tipo === 'azul-salto' ? DURACAO_DO_SALTO : (tipo === 'nevoa-final' ? DURACAO_CENA_FINAL : null)),
    quadroDaCena,
    encerrarCenas: () => {
      saltoAtivo = false;
      finalAtivo = false;
      if (respingos) respingos.visible = false;
      if (nevoaPuxadaMalha) nevoaPuxadaMalha.userData.atualizar(0, 0);
      if (grupoChegada14) grupoChegada14.visible = false;
      for (const b of [baleiaMae, baleiaFilhote]) b?.rotation.set(0, 0, 0, 'XYZ');
    },
    atualizar,
  };
}
