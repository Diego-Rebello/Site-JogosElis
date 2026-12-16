/**
 * sincronizar.js — lê o estado puro do jogo e atualiza as peças 3D, animações
 * (sobrevoo, balão na antena, porta da casa, marcador, trilha verde, garagem,
 * semáforo, ponte, alavanca, portão, chave, dino e blocos do parque) e câmera
 * suavemente a cada quadro.
 * Não fixa posições de mundo (tudo vem de mapa.js).
 */
import * as THREE from 'three';
import {
  INCLINACAO_MAXIMA,
  ROTACAO_DINO_ESTACAO,
  calcularPoseDino,
  comprimentoDaRota,
  duracaoCaminhadaDino,
  moleDeChegada,
  poseDoCarro,
  puloFofinho,
  rotaDoDinoNoParque,
  suavizar,
} from '../animacoes.js';
import {
  alavancaAtiva, alvoAtualDe, blocosTocaveis, rotaAteAlvo, vezDoDino,
} from '../jogo.js';
import { tipoDaMissao } from '../missoes.js';
import { aneisDaMissao } from '../chegada.js';
import { direcaoDaSetaGuia, pontosDaTrilhaDeLuzinhas } from '../navegacao.js';
import { limitesDoMapa } from '../mapa.js';
import { DURACAO_CHOCAR_OVOS, INSTANTE_CASCA_ABRE } from '../parque/ninho.js';
import { obterBrincadeira } from '../parque/registro.js';
import { DESPEDIDA, DODOIS, LINHA_DO_TEMPO_DA_ENTREGA, luzesDeEmergencia, socorroTravaOCarro } from '../missoes/socorro.js';
import {
  FOV_PADRAO,
  FOV_SEGUIR,
  avancarEstadoCameraSeguir,
  calcularPoseAcao,
  calcularPoseCamera,
  calcularPoseEstacao,
  calcularPoseGeral,
  posicionarCamera,
} from './camera.js';
import {
  definirPredioDaObraVisivel, restaurarPrediosDaObra, trocarVeiculo,
} from './cidade.js';
import {
  acenderSemaforo, criarAnelNoChao, criarSetaGuia3D, criarTrilhaDeSetas, juntarPorMaterial,
} from './pecas.js';
import {
  COR_NOVA, ESCALA_ITEM_NO_CARRO, abrirPortasDoHospital, balaoDePensamento, criarBichinho,
  criarEstrela, criarEstrelasInstanciadas, criarItem, desenharCruz,
} from './pecas-cidade.js';
import { abrirBocaDoDino, criarDinoNovo, criarFruta, criarOndaDeSom, criarOvo, criarSurpresa } from './pecas-parque.js';
import {
  animarFumacaDoFogo, atualizarMedidorDeCombustivel, balaoDesenhado, criarBuracoNaRua,
  criarCarroSemCombustivel, criarCoracao, criarFogo, criarGuaxinim, criarJatoDeAgua,
  criarMaca, criarMangueira, criarMedidorDeCombustivel, criarObra, criarPaciente,
  definirEtapaDaObra, definirFogo, desenharBombaDeCombustivel, posicionarJato,
  posicionarMangueira,
} from './pecas-missoes.js';
import { abrirPortaLateral, abrirPortas, descartarObjeto3D, piscarLuzes } from './veiculos.js';
import { criarVisualDaFamilia } from './familia-visual.js';
import { criarVisualDoHelicoptero } from './helicoptero-visual.js';
import './helicoptero-desenhos.js';

const RAIO_RODA_BASE = 0.3 * 1.2;
const DURACAO_PULO = 1.0;
const ALTURA_PULO_BUZINA = 0.7;
const DURACAO_BALANCO = 0.35;
const DURACAO_BOING = 0.26;
const DURACAO_SOBREVOO = 2.5;
const DURACAO_CASA = 1.4;
const DURACAO_ERRO = 0.5;
const DURACAO_GARAGEM = 1.8;
const SUAVIZACAO_CAMERA = 4;
const SUAVIZACAO_INCLINACAO = 10;
// Giro da ponte levantada e das folhas do portão abertas (medidas da referência).
const GIRO_PONTE = -1.25;
const GIRO_PORTAO = 1.75;
// O quique da ponte passa do nível da rua; só 25% dele, para a ponta não afundar no rio.
const QUIQUE_PONTE = 0.25;
const DURACAO_VOO_CHAVE = 0.6;
const DURACAO_NAO_ALAVANCA = 0.45;
// Esfera invisível de toque da alavanca (seção 3.3: raio ≥ 1,2 m) e altura do centro dela.
const RAIO_TOQUE_ALAVANCA = 1.3;
const ALTURA_TOQUE_ALAVANCA = 0.9;
// Blocos do parque: esfera de toque (≥ 1,2 m), afundada de 0,1 m ao pousar e pulo do dino.
const RAIO_TOQUE_BLOCO = 1.25;
const AFUNDAR_BLOCO = 0.1;
const DURACAO_AFUNDAR = 0.6;
const ALTURA_PULO_DINO = 1.3;
const ALTURA_FESTA_DINO = 0.8;
const DURACAO_NAO_DINO = 0.6;
const DURACAO_TORCIDA = 0.7;
// A câmera vai para a estação do parque (e entre estações) em 0,8 s (Etapa D2).
const DURACAO_CAMERA_PARQUE = 0.8;

function aplicarEscalaCorpo(corpo, escalaY) {
  const sXZ = 1 / Math.sqrt(Math.max(0.2, escalaY));
  corpo.scale.set(sXZ, escalaY, sXZ);
}

function suavizarCubico(t) {
  const k = Math.max(0, Math.min(1, t));
  return k < 0.5 ? 4 * k * k * k : 1 - ((-2 * k + 2) ** 3) / 2;
}

const limitar01 = t => Math.max(0, Math.min(1, Number(t) || 0));

/** Menor diferença entre dois ângulos, em (−π, π]. */
function diferencaAngular(de, para) {
  let d = (para - de) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d <= -Math.PI) d += 2 * Math.PI;
  return d;
}

/** Cria o sincronizador visual do passeio para a cena e câmera informadas. */
export function criarSincronizador({
  cidade,
  camera,
  posicionarSol,
  mapa,
  cena,
  vista = 'jogo',
  reduzirMovimento = false,
  economica = false,
  // Só DEV (`?alturaCamera=4`): altura da câmera de trás, para comparar na R-1.
  alturaCameraSeguir,
}) {
  const trilha = criarTrilhaDeSetas(64);
  cidade.raiz.add(trilha);

  const setaGuia = criarSetaGuia3D();
  cidade.raiz.add(setaGuia);
  let anguloSetaGuia = Math.PI;
  let setaGuiaEstavaVisivel = false;

  const anelCerto = criarAnelNoChao({ cor: 0x22d36b, opacidade: 0.85 });
  cidade.raiz.add(anelCerto);
  // Anéis claros dos lugares errados: começam com 6 e crescem quando a missão tem mais (na
  // cidade grande, as casas 1–10 dão 9 e o estacionamento do mercado, 7). Todo anel que conta
  // como lugar errado precisa aparecer.
  const aneisErrados = [];
  function garantirAneisErrados(quantos) {
    while (aneisErrados.length < quantos) {
      const a = criarAnelNoChao({ cor: 0xbae6fd, opacidade: 0.55 });
      cidade.raiz.add(a);
      aneisErrados.push(a);
    }
  }
  garantirAneisErrados(6);

  const dadosBaloes = new Map(mapa.baloes.map(b => [b.cor, b]));
  const basesCasas = new Map();
  for (const [numero, info] of cidade.dinamicos.casas.entries()) {
    basesCasas.set(numero, {
      portaRotY: info.porta ? info.porta.rotation.y : 0,
      placaX: info.placa ? info.placa.position.x : 0,
      placaY: info.placa ? info.placa.position.y : 0,
    });
  }
  const basesLojas = new Map();
  for (const [id, info] of (cidade.dinamicos.lojas || new Map()).entries()) {
    basesLojas.set(id, {
      placaX: info.placa ? info.placa.position.x : 0,
      placaY: info.placa ? info.placa.position.y : 0,
    });
  }
  const hospitalDinamico = cidade.dinamicos.hospital || null;
  const baseHospital = hospitalDinamico
    ? {
        placaX: hospitalDinamico.placa ? hospitalDinamico.placa.position.x : 0,
        placaY: hospitalDinamico.placa ? hospitalDinamico.placa.position.y : 0,
      }
    : null;
  const portaGaragem = cidade.dinamicos.garagem?.portaGaragem || null;
  const baseGaragemY = portaGaragem ? portaGaragem.position.y : 1.15;
  const baseGaragemScaleX = portaGaragem ? portaGaragem.scale.x : 1;

  const {
    semaforo: pecaSemaforo, ponte: pecaPonte, alavanca, portao: pecaPortao, chave: pecaChave,
  } = cidade.dinamicos;
  // A alavanca ganha materiais próprios: o brilho dela não pode acender outras peças.
  const materiaisBraco = [];
  alavanca.traverse(obj => {
    if (!obj.isMesh) return;
    obj.material = obj.material.clone();
  });
  alavanca.userData.braco.traverse(obj => {
    if (obj.isMesh && obj.material.emissive) materiaisBraco.push(obj.material);
  });
  // Blocos e dino do parque. Cada bloco ganha material próprio para brilhar sozinho.
  const { blocos: pecasBlocos, dino } = cidade.dinamicos;
  const dadosBlocos = new Map(mapa.blocos.map(b => [b.numero, b]));
  const pecaPorBloco = new Map();
  const baseYBloco = new Map();
  const materialDoBloco = new Map();
  for (const peca of pecasBlocos) {
    const numero = peca.userData.numero;
    pecaPorBloco.set(numero, peca);
    baseYBloco.set(numero, peca.position.y);
    peca.traverse(obj => {
      if (!obj.isMesh || !obj.material?.emissive) return;
      obj.material = obj.material.clone();
      materialDoBloco.set(numero, obj.material);
    });
  }
  const olhosDino = dino.userData.olhos;
  const raboDino = dino.userData.rabo;
  const bracosDino = dino.userData.bracos || [];
  const pesDino = dino.userData.pes || [];
  const contatoDino = dino.userData.contato;
  const centroBloco = new THREE.Vector3();
  const afundamentos = new Map();
  let rotacaoDino = ROTACAO_DINO_ESTACAO.pulos;
  let naoDinoTempo = -1;
  let torcidaTempo = -1;
  let fatorParque = 0;
  let estacaoAtivaCam = 'pulos';
  let estacaoAnteriorCam = null;
  let tempoTransicaoEstacao = DURACAO_CAMERA_PARQUE;
  let dinoEstacaoAtual = 'pulos';
  let caminhadaDino = null;
  let lancheVisual = null; // { frutas: Map<id, { tipo, malha, base }> }
  let escondeSurpresaVisual = null; // { chave, sprite }
  let escondeAtivo = false;
  let ninhoVisual = null; // { monte: Map, mao: Map, guardados: Map, filhotes: Map }
  let ninhoAtivo = false;
  const ondasDeSom = []; // { malha, baseY, tempo, duracao }
  let ondaParadaMusica = null; // { bloco, malha }

  const cadeado = pecaPortao.userData.cadeado;
  const baseCadeadoY = cadeado.position.y;
  const casasPorNumero = new Map(
    mapa.construcoes.filter(c => c.numero).map(c => [c.numero, c]),
  );
  const raycaster = new THREE.Raycaster();
  const esferaToque = new THREE.Sphere();
  const centroAlavanca = new THREE.Vector3();
  const pontoTela = new THREE.Vector2();
  const posCadeado = new THREE.Vector3();
  let corAcesa = null;
  let relogioBrinquedos = 0;
  let destaque = null;
  let naoAlavancaTempo = -1;
  let vooChave = null;
  let chaveComCarro = false;
  const entregas = new Map();

  const antenaLocal = new THREE.Vector3(0.45, 1.89, 0.6);
  const antenaMundo = new THREE.Vector3();
  const matrizSeta = new THREE.Matrix4();
  const posSeta = new THREE.Vector3();
  const quatSeta = new THREE.Quaternion();
  const eulerSeta = new THREE.Euler();
  const escalaSeta = new THREE.Vector3(1, 1, 1);

  let focoAtual = null;
  let modoCamera = 'atras';
  let estadoCamSeguir = null;
  let inclinacaoAtual = 0;
  let puloTempo = -1;
  let balancoTempo = -1;
  let boingTempo = -1;
  let sobrevooTempo = -1;
  let tempoAnimacao = 0;
  let larguraTela = 1366;
  let alturaTela = 768;

  const voosBalao = new Map();
  // Na chegada à garagem o balão sai da antena e fica amarrado na frente dela (senão
  // atravessaria o telhado quando o carro entra).
  const baloesNaGaragem = new Map();
  const animacoesCasa = new Map();
  const animacoesLoja = new Map();
  const animacoesErro = new Map();
  let garagemTempo = -1;
  const itensNoBagageiro = []; // { tipo, malha }
  const voosItens = []; // { tipo, malha, vagaIndice, tempo, duracao, deX, deY, deZ }
  const voosEntrega = []; // { malha, tempo, duracao, deX, deY, deZ, paraX, paraY, paraZ }
  const vagaMundoTmp = new THREE.Vector3();
  const assentoMundoTmp = new THREE.Vector3();
  let passageiroPontoVisual = null; // { chave, bicho, balao, baseBalaoY }
  let passageiroCarroVisual = null; // { bicho, malha, tempoTeto }
  let vooPassageiro = null; // { malha, tempo, duracao, deX, deY, deZ }
  const passageirosSaindo = []; // { malha, tempo, duracaoVoo, duracaoAceno, deX, deY, deZ, paraX, paraY, paraZ }
  let estrelasInstVisual = null;
  const estrelaTmp = new THREE.Object3D();
  const estrelasSaindo = []; // { grupo, tempo, duracao, x, z }
  let respingosLama = null; // { malha, tempo, duracao, origemX, origemZ, particulas }
  let brilhoCarroTempo = -1;
  let socorroVisual = null; // { chave, bicho, dodoi, lugar, paciente, pacienteCurado, balao, maca }
  let despedidaHospital = null; // { paciente, coracao, tempo, xBase, zBase, imediato }
  const lamaTmp = new THREE.Object3D();
  const bolhaTmp = new THREE.Object3D();

  // --- Peças dinâmicas das missões da Fase B -----------------------------------------
  const grupoMissoes = new THREE.Group();
  cidade.raiz.add(grupoMissoes);
  const posAlvoTmp = new THREE.Vector3();
  const vecDeTmp = new THREE.Vector3();
  const vecParaTmp = new THREE.Vector3();
  const vecDirTmp = new THREE.Vector3();
  const eixoY = new THREE.Vector3(0, 1, 0);
  let incendioVisual = null; // { chave, fogo, jato, morador, vaporTempo, casa, rotEscada, subEscada }
  let jatoTempo = 0;
  let bandidoVisual = null; // { chave, guaxinim, bolo }
  let caronaVisual = null; // { guaxinim, bolo } attached to carro when bandidoNoBanco
  let obraVisual = null; // { loteId, lote, grupo, etapa, etapaAnimada, tempoSubida }
  const obrasProntas = new Map(); // loteId -> Group
  let buracoVisual = null; // { chave, lugar, grupo, tempoSumico }
  let combustivelVisual = null; // { chave, indice, lugar, direcaoCarro, grupo, balao, medidor, mangueira, mangaChave }
  const carrosSaindo = [];
  let fioCimento = null;
  // Carro da família (P20, Fase D): pisca, porta-malas, sacolas, passageiros e sorvete.
  const visualDaFamilia = criarVisualDaFamilia({ cidade, grupoMissoes, mapa, reduzirMovimento });
  // Helicóptero de resgate (P20, Fase E): altura, hélice, sombra, helipontos e peças das missões.
  const visualDoHelicoptero = criarVisualDoHelicoptero({ cidade, grupoMissoes, mapa, reduzirMovimento });

  function limparFioCimento() {
    if (!fioCimento) return;
    grupoMissoes.remove(fioCimento);
    descartarObjeto3D(fioCimento);
    fioCimento = null;
  }

  function atualizarFioCimento(visivel, de = null, para = null) {
    if (!visivel || !de || !para) {
      if (fioCimento) fioCimento.visible = false;
      return;
    }
    if (!fioCimento) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xd2d6dc, roughness: 0.6 });
      mat.userData.proprio = true;
      fioCimento = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1, 12), mat);
      grupoMissoes.add(fioCimento);
    }
    vecDirTmp.subVectors(para, de);
    const comp = Math.max(0.1, vecDirTmp.length());
    vecDirTmp.normalize();
    fioCimento.position.copy(de).add(para).multiplyScalar(0.5);
    fioCimento.scale.set(1, comp, 1);
    fioCimento.quaternion.setFromUnitVectors(eixoY, vecDirTmp);
    fioCimento.visible = true;
  }

  function limparObrasVisuais() {
    if (obraVisual) {
      grupoMissoes.remove(obraVisual.grupo);
      descartarObjeto3D(obraVisual.grupo);
      obraVisual = null;
    }
    for (const grupo of obrasProntas.values()) {
      grupoMissoes.remove(grupo);
      descartarObjeto3D(grupo);
    }
    obrasProntas.clear();
    restaurarPrediosDaObra(cidade);
  }

  function limparBuracoVisual() {
    if (!buracoVisual) return;
    grupoMissoes.remove(buracoVisual.grupo);
    descartarObjeto3D(buracoVisual.grupo);
    buracoVisual = null;
  }

  function descartarCombustivelAtivo() {
    if (!combustivelVisual) return;
    for (const obj of [
      combustivelVisual.grupo,
      combustivelVisual.balao,
      combustivelVisual.medidor,
      combustivelVisual.mangueira,
    ]) {
      if (obj) {
        grupoMissoes.remove(obj);
        descartarObjeto3D(obj);
      }
    }
    combustivelVisual = null;
  }

  function limparCombustivelVisual() {
    descartarCombustivelAtivo();
    while (carrosSaindo.length) {
      const item = carrosSaindo.pop();
      grupoMissoes.remove(item.grupo);
      descartarObjeto3D(item.grupo);
    }
  }

  function limparSocorroVisual() {
    if (!socorroVisual) return;
    for (const obj of [socorroVisual.paciente, socorroVisual.pacienteCurado, socorroVisual.balao, socorroVisual.maca]) {
      if (obj) {
        grupoMissoes.remove(obj);
        descartarObjeto3D(obj);
      }
    }
    socorroVisual = null;
  }

  function limparDespedidaHospital() {
    if (!despedidaHospital) return;
    for (const obj of [despedidaHospital.paciente, despedidaHospital.coracao]) {
      if (obj) {
        grupoMissoes.remove(obj);
        descartarObjeto3D(obj);
      }
    }
    despedidaHospital = null;
  }

  function limparBagageiroVisual() {
    while (itensNoBagageiro.length) {
      const entry = itensNoBagageiro.pop();
      entry.malha.parent?.remove(entry.malha);
      descartarObjeto3D(entry.malha);
    }
    while (voosItens.length) {
      const voo = voosItens.pop();
      grupoMissoes.remove(voo.malha);
      descartarObjeto3D(voo.malha);
    }
    while (voosEntrega.length) {
      const voo = voosEntrega.pop();
      grupoMissoes.remove(voo.malha);
      descartarObjeto3D(voo.malha);
    }
  }

  function limparPassageiroPontoVisual() {
    if (!passageiroPontoVisual) return;
    for (const obj of [passageiroPontoVisual.bicho, passageiroPontoVisual.balao]) {
      if (obj) {
        grupoMissoes.remove(obj);
        descartarObjeto3D(obj);
      }
    }
    passageiroPontoVisual = null;
  }

  function limparPassageiroCarroVisual() {
    const tetoSolar = cidade.dinamicos.carro?.userData?.acessorios?.userData?.tetoSolar;
    if (tetoSolar) {
      tetoSolar.visible = false;
      tetoSolar.scale.setScalar(1);
    }
    if (passageiroCarroVisual) {
      passageiroCarroVisual.malha.parent?.remove(passageiroCarroVisual.malha);
      descartarObjeto3D(passageiroCarroVisual.malha);
      passageiroCarroVisual = null;
    }
    if (vooPassageiro) {
      grupoMissoes.remove(vooPassageiro.malha);
      descartarObjeto3D(vooPassageiro.malha);
      vooPassageiro = null;
    }
  }

  function limparPassageirosSaindoVisual() {
    while (passageirosSaindo.length) {
      const item = passageirosSaindo.pop();
      grupoMissoes.remove(item.malha);
      descartarObjeto3D(item.malha);
    }
  }

  function limparEstrelasVisual() {
    if (estrelasInstVisual) {
      grupoMissoes.remove(estrelasInstVisual);
      descartarObjeto3D(estrelasInstVisual);
      estrelasInstVisual = null;
    }
    while (estrelasSaindo.length) {
      const s = estrelasSaindo.pop();
      grupoMissoes.remove(s.grupo);
      descartarObjeto3D(s.grupo);
    }
  }

  function limparLamaELavaVisual() {
    if (respingosLama) {
      grupoMissoes.remove(respingosLama.malha);
      descartarObjeto3D(respingosLama.malha);
      respingosLama = null;
    }
    brilhoCarroTempo = -1;
    for (const mat of cidade.dinamicos.carro?.userData?.materiaisBrilho || []) {
      mat.emissive?.setHex(0x000000);
      mat.emissiveIntensity = 0;
    }
  }

  function limparLancheVisual() {
    if (!lancheVisual) return;
    for (const entry of lancheVisual.frutas.values()) {
      grupoMissoes.remove(entry.malha);
      descartarObjeto3D(entry.malha);
    }
    lancheVisual.frutas.clear();
    lancheVisual = null;
  }

  function atualizarLanche(estado, t, imediato) {
    const b = estado?.brincadeira;
    if (estado?.concluido || b?.nome !== 'lanche' || !Array.isArray(b.frutas)) {
      limparLancheVisual();
      return;
    }

    const assinatura = b.frutas.map(f => `${f.id}:${f.tipo}`).join('|');
    if (!lancheVisual || lancheVisual.assinatura !== assinatura) {
      limparLancheVisual();
      const frutas = new Map();
      for (const f of b.frutas) {
        const malha = criarFruta(f.tipo);
        malha.position.set(f.x, f.y + 0.2, f.z);
        grupoMissoes.add(malha);
        frutas.set(f.id, { tipo: f.tipo, malha, base: f });
      }
      lancheVisual = { assinatura, frutas };
    }

    const anim = b.animacao;
    const erro = b.erroFruta;
    const estLanche = mapa.parqueDoDino?.estacoes?.lanche;
    const cestaPos = estLanche?.cesta || { x: -9.7, z: 24.2 };
    const dinoPos = estLanche?.dino || { x: -4.5, z: 24.0, rotacaoY: -0.5 };
    const rot = dinoPos.rotacaoY ?? -0.5;
    const bocaX = dinoPos.x - Math.sin(rot) * 0.85;
    const bocaY = 1.45;
    const bocaZ = dinoPos.z - Math.cos(rot) * 0.85;
    const pedidasRestantes = new Set(
      (b.pedido || []).filter(p => (b.restante?.[p.tipo] || 0) > 0).map(p => p.tipo),
    );

    for (const [id, entry] of lancheVisual.frutas.entries()) {
      const fState = b.frutas.find(item => item.id === id);
      const { malha, base } = entry;
      if (anim?.frutaId === id) {
        if (anim.fase === 'cesta') {
          malha.visible = true;
          const k = limitar01(anim.tempo / anim.duracao);
          const ks = suavizarCubico(k);
          const quique = k > 0.65 ? Math.abs(Math.sin(((k - 0.65) / 0.35) * Math.PI)) * 0.28 : 0;
          malha.position.set(
            THREE.MathUtils.lerp(base.x, cestaPos.x, ks),
            THREE.MathUtils.lerp(base.y + 0.2, 0.45, ks) + quique,
            THREE.MathUtils.lerp(base.z, cestaPos.z, ks),
          );
          malha.scale.setScalar(1);
        } else if (anim.fase === 'boca') {
          malha.visible = true;
          const k = limitar01(anim.tempo / anim.duracao);
          const ks = suavizarCubico(k);
          const arco = Math.sin(Math.PI * ks) * 1.4;
          malha.position.set(
            THREE.MathUtils.lerp(cestaPos.x, bocaX, ks),
            THREE.MathUtils.lerp(0.45, bocaY, ks) + arco,
            THREE.MathUtils.lerp(cestaPos.z, bocaZ, ks),
          );
          malha.scale.setScalar(THREE.MathUtils.lerp(1, 0.72, ks));
        } else {
          malha.visible = false;
        }
        continue;
      }

      if (fState?.pega) {
        malha.visible = false;
        continue;
      }

      malha.visible = true;
      let dx = 0;
      if (erro?.frutaId === id && !reduzirMovimento) {
        const ke = limitar01(erro.tempo / erro.duracao);
        dx = Math.sin(ke * Math.PI * 6) * (1 - ke) * 0.24;
      }
      const emDestaque = destaque === id;
      const emAjuda = Boolean(estado.ajudaVisivel) && pedidasRestantes.has(base.tipo) && !anim;
      const escala = emDestaque
        ? 1.18
        : (emAjuda && !reduzirMovimento ? 1.12 + 0.1 * Math.sin(t * 6) : (emAjuda ? 1.15 : 1));
      malha.position.set(base.x + dx, base.y + 0.2, base.z);
      malha.scale.setScalar(escala);
      if (!reduzirMovimento && !imediato) {
        malha.rotation.y = Math.sin(t * 1.8 + base.x) * 0.15;
      } else {
        malha.rotation.y = 0;
      }
    }
  }

  function limparEscondeVisual() {
    escondeAtivo = false;
    if (!escondeSurpresaVisual) return;
    grupoMissoes.remove(escondeSurpresaVisual.sprite);
    descartarObjeto3D(escondeSurpresaVisual.sprite);
    escondeSurpresaVisual = null;
  }

  function atualizarEsconde(estado) {
    const b = estado?.brincadeira;
    if (estado?.concluido || b?.nome !== 'esconde' || !b?.ativo) {
      limparEscondeVisual();
      return;
    }
    escondeAtivo = b.fase === 'procurando';
    const surpresa = b.surpresa;
    if (!surpresa) {
      if (escondeSurpresaVisual) {
        grupoMissoes.remove(escondeSurpresaVisual.sprite);
        descartarObjeto3D(escondeSurpresaVisual.sprite);
        escondeSurpresaVisual = null;
      }
      return;
    }
    const chave = `${surpresa.esconderijoId}:${surpresa.arquivo}:${b.indiceSurpresa || 0}`;
    if (!escondeSurpresaVisual || escondeSurpresaVisual.chave !== chave) {
      if (escondeSurpresaVisual) {
        grupoMissoes.remove(escondeSurpresaVisual.sprite);
        descartarObjeto3D(escondeSurpresaVisual.sprite);
      }
      const sprite = criarSurpresa(surpresa.arquivo);
      grupoMissoes.add(sprite);
      escondeSurpresaVisual = { chave, sprite };
    }
    const esc = mapa.parqueDoDino?.estacoes?.esconde?.esconderijos?.find(
      item => item.id === surpresa.esconderijoId,
    );
    if (!esc) return;
    const k = limitar01(surpresa.tempo / surpresa.duracao);
    const puloY = 2.0 + Math.sin(Math.PI * k) * 1.5;
    escondeSurpresaVisual.sprite.position.set(esc.x, puloY, esc.z - 0.6);
    const escala = 1.1 + 0.15 * Math.sin(Math.PI * k);
    escondeSurpresaVisual.sprite.scale.set(escala, escala, 1);
  }

  function limparNinhoVisual() {
    ninhoAtivo = false;
    if (!ninhoVisual) return;
    for (const mapaGrupo of [ninhoVisual.monte, ninhoVisual.mao, ninhoVisual.guardados, ninhoVisual.filhotes]) {
      for (const obj of mapaGrupo.values()) {
        grupoMissoes.remove(obj);
        descartarObjeto3D(obj);
      }
      mapaGrupo.clear();
    }
    ninhoVisual = null;
  }

  function limparOndasMusicaVisual() {
    while (ondasDeSom.length) {
      const o = ondasDeSom.pop();
      grupoMissoes.remove(o.malha);
      descartarObjeto3D(o.malha);
    }
    if (ondaParadaMusica) {
      grupoMissoes.remove(ondaParadaMusica.malha);
      descartarObjeto3D(ondaParadaMusica.malha);
      ondaParadaMusica = null;
    }
  }

  function dispararOndaDeSom(numeroBloco) {
    const dados = dadosBlocos.get(numeroBloco);
    const matBloco = materialDoBloco.get(numeroBloco);
    if (!dados) return;
    const cor = matBloco?.color ? matBloco.color.getHex() : 0xffffff;
    const malha = criarOndaDeSom(cor);
    const baseY = 0.2 + dados.altura + 0.35;
    malha.position.set(dados.x, baseY, dados.z);
    grupoMissoes.add(malha);
    ondasDeSom.push({ malha, baseY, tempo: 0, duracao: 0.6 });
  }

  function atualizarMusica(estado, dt, imediato) {
    const emMusica = !estado?.concluido && estado?.brincadeira?.nome === 'musica' && estado?.brincadeira?.ativo;
    const blocoParado = imediato && emMusica ? estado.brincadeira?.blocoAceso?.bloco : null;
    if (blocoParado) {
      if (!ondaParadaMusica || ondaParadaMusica.bloco !== blocoParado) {
        if (ondaParadaMusica) {
          grupoMissoes.remove(ondaParadaMusica.malha);
          descartarObjeto3D(ondaParadaMusica.malha);
        }
        const dados = dadosBlocos.get(blocoParado);
        const cor = materialDoBloco.get(blocoParado)?.color?.getHex() ?? 0xffcc1f;
        if (dados) {
          const malha = criarOndaDeSom(cor);
          malha.position.set(dados.x, 0.2 + dados.altura + 0.35, dados.z);
          malha.scale.setScalar(1.25);
          grupoMissoes.add(malha);
          ondaParadaMusica = { bloco: blocoParado, malha };
        }
      }
    } else if (ondaParadaMusica) {
      grupoMissoes.remove(ondaParadaMusica.malha);
      descartarObjeto3D(ondaParadaMusica.malha);
      ondaParadaMusica = null;
    }

    for (let i = ondasDeSom.length - 1; i >= 0; i -= 1) {
      const o = ondasDeSom[i];
      o.tempo += dt;
      const k = o.tempo / o.duracao;
      if (k >= 1) {
        grupoMissoes.remove(o.malha);
        descartarObjeto3D(o.malha);
        ondasDeSom.splice(i, 1);
      } else {
        o.malha.scale.setScalar(0.6 + k * 1.6);
        o.malha.position.y = o.baseY + k * 0.45;
        if (o.malha.material) o.malha.material.opacity = 0.85 * (1 - k);
      }
    }
  }

  function resetarOvoVisual(ovo) {
    if (!ovo) return;
    ovo.rotation.set(0, 0, 0);
    if (ovo.userData?.baixo) ovo.userData.baixo.visible = true;
    if (ovo.userData?.cima) {
      ovo.userData.cima.visible = true;
      ovo.userData.cima.position.set(0, 0, 0);
      ovo.userData.cima.rotation.set(0, 0, 0);
    }
  }

  function atualizarNinho(estado, t) {
    const b = estado?.brincadeira;
    // Na festa do modo Parque do Dino (brincadeira já concluída) os filhotes continuam nos ninhos.
    const naFesta = estado?.intervaloParque?.fase === 'festa' && b?.concluida;
    if (estado?.concluido || b?.nome !== 'ninho' || !(b?.ativo || naFesta)) {
      limparNinhoVisual();
      return;
    }
    ninhoAtivo = b.fase === 'escolhendo';
    if (!ninhoVisual) {
      const corMap = { vermelho: COR_NOVA.vermelho, azul: COR_NOVA.azul, amarelo: COR_NOVA.amarelo };
      const monte = new Map();
      const mao = new Map();
      const guardados = new Map();
      const filhotes = new Map();
      const estNinho = mapa.parqueDoDino?.estacoes?.ninho;
      const baseMonte = estNinho?.monteDeOvos || { x: 16.8, z: 29.2 };
      const offsetsMonte = {
        azul: [0, 0],
        vermelho: [0.55, 0.2],
        amarelo: [-0.5, 0.25],
      };
      for (const cor of ['vermelho', 'azul', 'amarelo']) {
        const hex = corMap[cor];
        const mOvo = criarOvo(hex);
        const [ox, oz] = offsetsMonte[cor];
        mOvo.position.set(baseMonte.x + ox, 0.2, baseMonte.z + oz);
        grupoMissoes.add(mOvo);
        monte.set(cor, mOvo);

        const maoOvo = criarOvo(hex);
        maoOvo.visible = false;
        grupoMissoes.add(maoOvo);
        mao.set(cor, maoOvo);

        const gOvo = criarOvo(hex);
        gOvo.visible = false;
        grupoMissoes.add(gOvo);
        guardados.set(cor, gOvo);

        // O filhote só pula: boca aberta fixa e juntado por material (cada dino inteiro custava
        // ~20 chamadas; com os 3 filhotes na tela o parque passava das 150 — revisão da Fase D).
        const brutoFilhote = criarDinoNovo({ cor: 0x5aa8ff, corClara: 0xa8d4ff, escala: 0.45 });
        abrirBocaDoDino(brutoFilhote, 0.7);
        const filhote = juntarPorMaterial(brutoFilhote);
        filhote.visible = false;
        grupoMissoes.add(filhote);
        filhotes.set(cor, filhote);
      }
      ninhoVisual = { monte, mao, guardados, filhotes };
    }

    const estNinho = mapa.parqueDoDino?.estacoes?.ninho;
    const guardadosSet = new Set((b.guardados || []).map(g => g.cor));
    const emMaoCor = b.fase === 'levando'
      ? (b.tempoFase < 0.45 ? b.levandoCor : null)
      : (b.fase === 'escolhendo' ? b.ovoAtual : null);
    const jaNoNinhoPorLevar = b.fase === 'levando' && b.tempoFase >= 0.45 ? b.levandoCor : null;

    for (const [cor, mOvo] of ninhoVisual.monte.entries()) {
      mOvo.visible = !guardadosSet.has(cor) && cor !== emMaoCor && cor !== b.levandoCor;
    }

    const rotY = dino.rotation.y;
    const maoX = dino.position.x - Math.sin(rotY) * 0.96;
    const maoY = dino.position.y + 0.52;
    const maoZ = dino.position.z - Math.cos(rotY) * 0.96;
    for (const [cor, maoOvo] of ninhoVisual.mao.entries()) {
      maoOvo.visible = cor === emMaoCor;
      if (maoOvo.visible) maoOvo.position.set(maoX, maoY, maoZ);
    }

    const chocar = b.fase === 'chocando' || b.fase === 'fim';
    const tpChocar = b.fase === 'fim' ? DURACAO_CHOCAR_OVOS : (chocar ? b.tempoFase : 0);
    const cascaAberta = chocar && tpChocar >= INSTANTE_CASCA_ABRE;
    const ninhos = estNinho?.ninhos || [];
    for (const n of ninhos) {
      const gOvo = ninhoVisual.guardados.get(n.cor);
      const filhote = ninhoVisual.filhotes.get(n.cor);
      const guardado = (b.guardados || []).find(item => item.cor === n.cor);
      const visivel = Boolean(guardado) || n.cor === jaNoNinhoPorLevar;
      if (gOvo) {
        gOvo.visible = visivel;
        if (visivel) {
          resetarOvoVisual(gOvo);
          gOvo.position.set(n.x, guardado?.y ?? 0.5, n.z);
          if (chocar && !cascaAberta && !reduzirMovimento) {
            gOvo.rotation.z = Math.sin(t * 28 + n.x) * 0.16;
          } else if (cascaAberta) {
            gOvo.userData.cima.position.set(0.25, 0.45, 0);
            gOvo.userData.cima.rotation.z = -0.9;
          }
        }
      }
      if (filhote) {
        filhote.visible = cascaAberta;
        if (cascaAberta) {
          const kf = Math.min(1, Math.max(0, (tpChocar - INSTANTE_CASCA_ABRE) / 0.8));
          const pulo = reduzirMovimento ? 0 : Math.sin(Math.PI * kf) * 0.75;
          filhote.position.set(n.x, (guardado?.y ?? 0.5) + pulo, n.z);
          filhote.rotation.y = 0;
        }
      }
    }
  }

  function atualizarLamaELava(estado, dt, t, imediato) {
    const carro = cidade.dinamicos.carro;
    const lamaNoCarro = carro?.userData?.acessorios?.userData?.lama;
    if (lamaNoCarro) {
      lamaNoCarro.visible = Boolean(estado.sujo);
    }

    if (respingosLama) {
      respingosLama.tempo += dt;
      const k = Math.min(1, respingosLama.tempo / respingosLama.duracao);
      const { malha, particulas, origemX, origemZ } = respingosLama;
      for (let i = 0; i < particulas.length; i += 1) {
        const p = particulas[i];
        const ts = respingosLama.tempo;
        const y = Math.max(0.06, 0.28 + p.vy * ts - 4.9 * ts * ts);
        lamaTmp.position.set(origemX + p.vx * ts, y, origemZ + p.vz * ts);
        lamaTmp.scale.setScalar(Math.max(0.05, 1 - k * 0.7));
        lamaTmp.updateMatrix();
        malha.setMatrixAt(i, lamaTmp.matrix);
      }
      malha.instanceMatrix.needsUpdate = true;
      if (k >= 1 || imediato) {
        grupoMissoes.remove(malha);
        descartarObjeto3D(malha);
        respingosLama = null;
      }
    }

    const lava = cidade.dinamicos.lavaRapido;
    if (lava) {
      const lavando = Boolean(estado.lavando);
      const velEscova = lavando ? 8 : 1.2;
      if (!reduzirMovimento && (!imediato || tempoFixo !== null)) {
        // Soma o ângulo quadro a quadro (como o tambor da betoneira): com `t × velocidade` as
        // escovas saltavam ao passar de 1,2 para 8 rad/s. Com tempo fixo (capturas), a fórmula.
        lava.escovas.forEach((escova, i) => {
          const sentido = i % 2 === 0 ? 1 : -1;
          escova.rotation.y = tempoFixo !== null
            ? t * velEscova * sentido
            : (escova.rotation.y + dt * velEscova * sentido) % (Math.PI * 2);
        });
      }
      if (lava.bolhas) {
        lava.bolhas.visible = lavando;
        if (lavando) {
          const qtd = lava.quantidadeBolhas || 26;
          for (let i = 0; i < qtd; i += 1) {
            const a = i * 2.39996 + (reduzirMovimento ? 0 : t * 0.6);
            const r = 1.0 + (i % 5) * 0.48;
            const s = 0.6 + ((i * 37) % 10) / 10;
            const y = 0.5 + (((i * 0.53) + (reduzirMovimento ? 0 : t * 1.6)) % 2.8);
            bolhaTmp.position.set(Math.cos(a) * r * 0.9, y, Math.sin(a) * 0.9);
            bolhaTmp.scale.setScalar(s);
            bolhaTmp.updateMatrix();
            lava.bolhas.setMatrixAt(i, bolhaTmp.matrix);
          }
          lava.bolhas.instanceMatrix.needsUpdate = true;
        }
      }
    }

    if (brilhoCarroTempo >= 0) {
      brilhoCarroTempo += dt;
      const mats = carro?.userData?.materiaisBrilho || [];
      if (brilhoCarroTempo >= 2.0 || imediato) {
        brilhoCarroTempo = -1;
        for (const mat of mats) {
          mat.emissive?.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      } else {
        const brilho = Math.sin((brilhoCarroTempo / 2.0) * Math.PI) * 0.55;
        for (const mat of mats) {
          mat.emissive?.setHex(0x8be4ff);
          mat.emissiveIntensity = brilho;
        }
      }
    }
  }

  function atualizarEstrelas(estado, dt, t, imediato) {
    const missao = estado.missoes?.[estado.indiceMissao];
    const pendentes = (!estado.concluido && missao?.tipo === 'estrelas' && Array.isArray(missao.pontos))
      ? missao.pontos.filter(p => !p.pega)
      : [];

    if (pendentes.length > 0) {
      if (!estrelasInstVisual) {
        estrelasInstVisual = criarEstrelasInstanciadas(5, { economica });
        grupoMissoes.add(estrelasInstVisual);
      }
      const { estrelas, brilhos, sombras, maximo } = estrelasInstVisual.userData;
      const qtd = Math.min(maximo, pendentes.length);
      estrelasInstVisual.visible = true;
      estrelas.count = qtd;
      brilhos.count = qtd;
      sombras.count = qtd;
      for (let i = 0; i < qtd; i += 1) {
        const p = pendentes[i];
        const osc = reduzirMovimento ? 0 : Math.sin(t * 2.2 + p.indice) * 0.5;
        estrelaTmp.rotation.order = 'XYZ';
        estrelaTmp.position.set(p.x, 1.3, p.z);
        estrelaTmp.rotation.set(0.86, osc, 0);
        estrelaTmp.scale.setScalar(1);
        estrelaTmp.updateMatrix();
        estrelas.setMatrixAt(i, estrelaTmp.matrix);

        estrelaTmp.position.set(p.x, 1.3, p.z);
        estrelaTmp.rotation.set(-0.78, 0, 0);
        estrelaTmp.scale.setScalar(1 + 0.08 * Math.sin(t * 3 + p.indice));
        estrelaTmp.updateMatrix();
        brilhos.setMatrixAt(i, estrelaTmp.matrix);

        estrelaTmp.position.set(p.x, 0.08, p.z);
        estrelaTmp.rotation.set(-Math.PI / 2, 0, 0);
        estrelaTmp.scale.setScalar(1);
        estrelaTmp.updateMatrix();
        sombras.setMatrixAt(i, estrelaTmp.matrix);
      }
      estrelas.instanceMatrix.needsUpdate = true;
      brilhos.instanceMatrix.needsUpdate = true;
      sombras.instanceMatrix.needsUpdate = true;
    } else if (estrelasInstVisual) {
      estrelasInstVisual.visible = false;
      estrelasInstVisual.userData.estrelas.count = 0;
      estrelasInstVisual.userData.brilhos.count = 0;
      estrelasInstVisual.userData.sombras.count = 0;
    }

    for (let i = estrelasSaindo.length - 1; i >= 0; i -= 1) {
      const s = estrelasSaindo[i];
      s.tempo += dt;
      const k = Math.min(1, s.tempo / s.duracao);
      const ks = suavizarCubico(k);
      s.grupo.position.set(s.x, 1.3 + ks * 1.5, s.z);
      if (!reduzirMovimento && s.grupo.userData?.estrela) {
        s.grupo.userData.estrela.rotation.y = ks * Math.PI * 3;
      }
      if (s.grupo.userData?.brilho?.material) {
        s.grupo.userData.brilho.material.opacity = (1 - k) * 0.9;
        s.grupo.userData.brilho.scale.setScalar(1.9 + k * 1.1);
      }
      if (k >= 1 || imediato) {
        grupoMissoes.remove(s.grupo);
        descartarObjeto3D(s.grupo);
        estrelasSaindo.splice(i, 1);
      }
    }
  }

  function atualizarPassageiro(estado, dt, t, imediato) {
    const missao = estado.missoes?.[estado.indiceMissao];
    const pontoId = missao?.ponto?.id;
    const pontoInfo = pontoId ? cidade.dinamicos.pontos?.get(pontoId) : null;
    const esperaNoPonto = !estado.concluido && missao?.tipo === 'passageiro'
      && pontoInfo && !estado.passageiro && !vooPassageiro;

    if (esperaNoPonto) {
      const destinoFig = missao.destino?.figura || 'pizza.svg';
      const chave = `${estado.indiceMissao}:${pontoId}:${missao.bicho}:${destinoFig}`;
      if (!passageiroPontoVisual || passageiroPontoVisual.chave !== chave) {
        limparPassageiroPontoVisual();
        const bicho = criarBichinho(missao.bicho);
        bicho.scale.setScalar(1.4);
        bicho.position.copy(pontoInfo.assentoMundo);
        bicho.rotation.y = 0;
        grupoMissoes.add(bicho);

        const baseBalaoY = pontoInfo.assentoMundo.y + 2.75;
        const balao = balaoDePensamento(destinoFig);
        balao.position.set(pontoInfo.assentoMundo.x + 0.2, baseBalaoY, pontoInfo.assentoMundo.z);
        grupoMissoes.add(balao);

        passageiroPontoVisual = { chave, bicho, balao, baseBalaoY };
      }
      if (!reduzirMovimento && (!imediato || dt > 0)) {
        if (passageiroPontoVisual.bicho?.userData?.cabeca) {
          passageiroPontoVisual.bicho.userData.cabeca.rotation.z = Math.sin(t * 2.4) * 0.08;
        }
        if (passageiroPontoVisual.balao) {
          passageiroPontoVisual.balao.position.y = passageiroPontoVisual.baseBalaoY + Math.sin(t * 2.0) * 0.06;
        }
      }
    } else {
      limparPassageiroPontoVisual();
    }

    const carro = cidade.dinamicos.carro;
    const acessorios = carro?.userData?.acessorios;
    const tetoSolar = acessorios?.userData?.tetoSolar;
    const assento = acessorios?.userData?.assentoPassageiro;

    if (vooPassageiro) {
      vooPassageiro.tempo += dt;
      const k = Math.min(1, vooPassageiro.tempo / vooPassageiro.duracao);
      const ks = suavizarCubico(k);
      if (assento && carro?.userData?.corpo) {
        carro.updateMatrixWorld(true);
        assentoMundoTmp.copy(assento);
        carro.userData.corpo.localToWorld(assentoMundoTmp);
      }
      const arcoY = Math.sin(Math.PI * ks) * (reduzirMovimento ? 0.5 : 2.0);
      vooPassageiro.malha.position.set(
        THREE.MathUtils.lerp(vooPassageiro.deX, assentoMundoTmp.x, ks),
        THREE.MathUtils.lerp(vooPassageiro.deY, assentoMundoTmp.y, ks) + arcoY,
        THREE.MathUtils.lerp(vooPassageiro.deZ, assentoMundoTmp.z, ks),
      );
      if (tetoSolar) {
        tetoSolar.visible = true;
        tetoSolar.scale.setScalar(1);
      }
      if (k >= 1 || imediato) {
        grupoMissoes.remove(vooPassageiro.malha);
        descartarObjeto3D(vooPassageiro.malha);
        vooPassageiro = null;
      }
    }

    const bichoNoCarro = estado.passageiro?.bicho;
    if (bichoNoCarro && carro?.userData?.corpo && assento && !vooPassageiro) {
      if (!passageiroCarroVisual || passageiroCarroVisual.bicho !== bichoNoCarro) {
        if (passageiroCarroVisual) {
          passageiroCarroVisual.malha.parent?.remove(passageiroCarroVisual.malha);
          descartarObjeto3D(passageiroCarroVisual.malha);
        }
        const malha = criarBichinho(bichoNoCarro);
        malha.scale.setScalar(0.85);
        malha.position.copy(assento);
        malha.rotation.y = 0;
        carro.userData.corpo.add(malha);
        passageiroCarroVisual = { bicho: bichoNoCarro, malha, tempoTeto: imediato ? 0.3 : 0 };
      }
      if (tetoSolar) {
        tetoSolar.visible = true;
        passageiroCarroVisual.tempoTeto = imediato ? 0.3 : Math.min(0.3, passageiroCarroVisual.tempoTeto + dt);
        const kTeto = suavizarCubico(Math.min(1, passageiroCarroVisual.tempoTeto / 0.3));
        tetoSolar.scale.setScalar(kTeto);
      }
      if (!reduzirMovimento && (!imediato || dt > 0) && passageiroCarroVisual.malha?.userData?.cabeca) {
        passageiroCarroVisual.malha.userData.cabeca.rotation.z = Math.sin(t * 3.0) * 0.1;
      }
    } else if (!vooPassageiro) {
      if (tetoSolar) {
        tetoSolar.visible = false;
        tetoSolar.scale.setScalar(1);
      }
      if (passageiroCarroVisual) {
        passageiroCarroVisual.malha.parent?.remove(passageiroCarroVisual.malha);
        descartarObjeto3D(passageiroCarroVisual.malha);
        passageiroCarroVisual = null;
      }
    }

    for (let i = passageirosSaindo.length - 1; i >= 0; i -= 1) {
      const s = passageirosSaindo[i];
      s.tempo += dt;
      if (s.tempo < s.duracaoVoo) {
        const ks = suavizarCubico(s.tempo / s.duracaoVoo);
        const arcoY = Math.sin(Math.PI * ks) * (reduzirMovimento ? 0.4 : 1.5);
        s.malha.position.set(
          THREE.MathUtils.lerp(s.deX, s.paraX, ks),
          THREE.MathUtils.lerp(s.deY, s.paraY, ks) + arcoY,
          THREE.MathUtils.lerp(s.deZ, s.paraZ, ks),
        );
      } else {
        const tAceno = s.tempo - s.duracaoVoo;
        const pulinho = reduzirMovimento ? 0 : Math.abs(Math.sin(tAceno * 6)) * 0.18;
        s.malha.position.set(s.paraX, s.paraY + pulinho, s.paraZ);
        if (!reduzirMovimento && s.malha.userData?.cabeca) {
          s.malha.userData.cabeca.rotation.z = Math.sin(tAceno * 8) * 0.24;
        }
      }
      if (s.tempo >= s.duracaoVoo + s.duracaoAceno || imediato) {
        grupoMissoes.remove(s.malha);
        descartarObjeto3D(s.malha);
        passageirosSaindo.splice(i, 1);
      }
    }
  }

  function atualizarLojas(dt) {
    const lojasMapa = cidade.dinamicos.lojas;
    if (!lojasMapa) return;
    for (const [id, info] of lojasMapa.entries()) {
      const base = basesLojas.get(id);
      if (!base || !info.placa) continue;

      let placaX = base.placaX;
      let placaY = base.placaY;
      let escalaPlaca = 1;

      const anim = animacoesLoja.get(id);
      if (anim) {
        anim.tempo += dt;
        if (anim.tempo >= 0.9) {
          animacoesLoja.delete(id);
        } else {
          const pulo = puloFofinho(anim.tempo / 0.9, reduzirMovimento ? 0.3 : 1.0);
          placaY = base.placaY + pulo.altura;
          escalaPlaca = pulo.escalaY;
        }
      }

      const erroLoja = animacoesErro.get(`loja:${id}`);
      if (erroLoja) {
        erroLoja.tempo += dt;
        if (erroLoja.tempo >= DURACAO_ERRO) {
          animacoesErro.delete(`loja:${id}`);
        } else if (!reduzirMovimento) {
          const k = erroLoja.tempo / DURACAO_ERRO;
          placaX = base.placaX + Math.sin(k * Math.PI * 6) * (1 - k) * 0.32;
        }
      }

      const sXZ = 1 / Math.sqrt(Math.max(0.2, escalaPlaca));
      info.placa.position.x = placaX;
      info.placa.position.y = placaY;
      info.placa.scale.set(1.7 * sXZ, 1.7 * escalaPlaca, 1);
    }
  }

  function atualizarHospital(estado, t, imediato) {
    if (!hospitalDinamico?.placa || !baseHospital) return;
    const estatico = reduzirMovimento || imediato;
    const balanco = estatico ? 0 : Math.sin(t * 2) * 0.08;
    hospitalDinamico.placa.position.x = baseHospital.placaX;
    hospitalDinamico.placa.position.y = baseHospital.placaY + balanco;
    const faseSoc = estado?.socorro?.fase;
    if (faseSoc !== 'entregando' && faseSoc !== 'consulta' && !despedidaHospital) {
      hospitalDinamico.placa.scale.set(1.8, 1.8, 1);
      abrirPortasDoHospital(hospitalDinamico, 0);
    }
  }

  const assentoMacaTmp = new THREE.Vector3();

  function interpolarAngulo(a, b, t) {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  // Maca da porta lateral (P19, correção da parada). A ambulância para com o bico 1 m antes do
  // paciente ou da porta do hospital; a maca sai de lado pela porta, vira de frente e vai pela
  // beirada da rua até lá. Medidas no modelo da ambulância (ela e a maca entram com a mesma
  // escala 1,2, então aqui a maca mede 1,66 × 0,66 e o baú tem 0,87 de meia largura).
  const MACA_DENTRO = 0; // inteira dentro do baú
  const MACA_FORA_DA_PORTA = 1.75; // inteira fora, com folga para virar sem raspar na lataria
  const MACA_NO_CORREDOR = 1.25; // de frente, rente à lateral, a caminho do bico
  const MACA_ATRAS_DO_PACIENTE = 1.45; // m: no fim, a maca para atrás do bichinho, de frente
  const localTmp = new THREE.Vector3();
  const mundoTmp = new THREE.Vector3();

  function localDaAmbulancia(carro, x, z) {
    carro.updateMatrixWorld(true);
    return carro.worldToLocal(localTmp.set(x, 0, z));
  }

  function quadroLocal(carro, xLocal, zLocal, rot) {
    mundoTmp.set(xLocal, 0, zLocal).applyMatrix4(carro.matrixWorld);
    return { x: mundoTmp.x, z: mundoTmp.z, rot };
  }

  /**
   * Quadros comuns da saída da maca, em direção ao ponto (x, z): lado da porta virado para ele,
   * giro de cabeceira para fora (`rotFora`) e de frente (`rotFrente`), dentro, fora e virada.
   */
  function saidaPelaPortaLateral(carro, x, z) {
    const porta = carro.userData.portaLateral;
    const alvoLocal = localDaAmbulancia(carro, x, z).clone();
    const lado = alvoLocal.x < 0 ? -1 : 1;
    const fora = new THREE.Vector3(lado, 0, 0).transformDirection(carro.matrixWorld);
    const frente = new THREE.Vector3(0, 0, -1).transformDirection(carro.matrixWorld);
    const rotFora = Math.atan2(-fora.x, -fora.z);
    const rotFrente = Math.atan2(-frente.x, -frente.z);
    const dentro = quadroLocal(carro, lado * MACA_DENTRO, porta.z, rotFora);
    const naPorta = quadroLocal(carro, lado * MACA_FORA_DA_PORTA, porta.z, rotFora);
    const virada = { ...naPorta, rot: rotFrente };
    return {
      lado, fora, frente, rotFora, rotFrente, alvoLocal, dentro, naPorta, virada,
    };
  }

  /** Ponto do corredor (rente à lateral, de frente) na altura `x, z` ao longo da rua. */
  function noCorredor(carro, saida, x, z) {
    const local = localDaAmbulancia(carro, x, z);
    return quadroLocal(carro, saida.lado * MACA_NO_CORREDOR, local.z, saida.rotFrente);
  }

  /**
   * Põe a maca no ponto `u` (0–1) de um caminho de quadros { x, z, rot }. Cada trecho pesa a
   * distância andada mais o giro (1 rad conta como 0,8 m), para a velocidade parecer constante.
   */
  function macaNoCaminho(maca, quadros, u) {
    const pesos = [];
    let total = 0;
    for (let i = 1; i < quadros.length; i += 1) {
      const a = quadros[i - 1];
      const b = quadros[i];
      const w = Math.hypot(b.x - a.x, b.z - a.z) + Math.abs(diferencaAngular(a.rot, b.rot)) * 0.8;
      pesos.push(w);
      total += w;
    }
    let resto = Math.max(0, Math.min(1, u)) * total;
    let i = 0;
    while (i < pesos.length - 1 && resto > pesos[i]) {
      resto -= pesos[i];
      i += 1;
    }
    const a = quadros[i];
    const b = quadros[Math.min(i + 1, quadros.length - 1)];
    const k = pesos[i] > 1e-6 ? Math.min(1, resto / pesos[i]) : 1;
    maca.position.set(THREE.MathUtils.lerp(a.x, b.x, k), 0.2, THREE.MathUtils.lerp(a.z, b.z, k));
    maca.rotation.set(0, interpolarAngulo(a.rot, b.rot, k), 0);
  }

  /** Caminho da maca até o paciente: porta → vira de frente → corredor → atrás do bichinho. */
  function caminhoAtePaciente(carro, px, pz) {
    const saida = saidaPelaPortaLateral(carro, px, pz);
    const fim = {
      x: px - saida.frente.x * MACA_ATRAS_DO_PACIENTE + saida.fora.x * 0.1,
      z: pz - saida.frente.z * MACA_ATRAS_DO_PACIENTE + saida.fora.z * 0.1,
      rot: saida.rotFrente,
    };
    return { saida, quadros: [saida.dentro, saida.naPorta, saida.virada, fim] };
  }

  /**
   * Caminho da maca até a porta do pronto-socorro (ex, ez): porta da ambulância → vira de
   * frente → corredor até a frente da porta → vira para ela → espera na calçada (se for mais
   * longe) → e, depois, `dentro` do hospital.
   */
  function caminhoAteHospital(carro, ex, ez) {
    const esperaZ = ez - 1.6;
    const saida = saidaPelaPortaLateral(carro, ex, esperaZ);
    const naFrente = noCorredor(carro, saida, ex, esperaZ);
    const virada = { ...naFrente, rot: saida.rotFora };
    const quadros = [saida.dentro, saida.naPorta, saida.virada, naFrente, virada];
    const avanco = (ex - virada.x) * saida.fora.x + (esperaZ - virada.z) * saida.fora.z;
    const espera = avanco > 0.05
      ? { x: virada.x + saida.fora.x * avanco, z: virada.z + saida.fora.z * avanco, rot: saida.rotFora }
      : virada;
    if (espera !== virada) quadros.push(espera);
    const dentro = { x: ex, z: ez + 0.8, rot: saida.rotFora };
    return { saida, quadros, espera, dentro };
  }

  function posicionarPacienteNaMaca(paciente, maca) {
    assentoMacaTmp.copy(maca.userData.assento)
      .multiplyScalar(1.2)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), maca.rotation.y)
      .add(maca.position);
    paciente.position.copy(assentoMacaTmp);
    paciente.scale.setScalar(1.1);
    paciente.rotation.set(0, 0, 0);
  }

  function atualizarSocorro(estado, tBrinquedos, imediato) {
    const missao = estado.missoes?.[estado.indiceMissao || 0];
    const carro = cidade.dinamicos.carro;
    const ehSocorro = !estado.concluido && missao?.tipo === 'socorro' && missao.lugar;

    if (!ehSocorro) {
      limparSocorroVisual();
      if (carro?.userData?.portas) abrirPortas(carro, 0);
      abrirPortaLateral(carro, 1, 0);
      return;
    }

    const bicho = missao.bicho || 'coelho';
    const dodoi = missao.dodoi || null;
    const lugar = missao.lugar;
    const chave = `${estado.indiceMissao}:${lugar.id}:${bicho}:${dodoi || ''}`;
    if (!socorroVisual || socorroVisual.chave !== chave) {
      limparSocorroVisual();
      const paciente = criarPaciente(bicho, dodoi, { economica });
      const balao = balaoDesenhado((ctx, tam) => desenharCruz(ctx, tam));
      balao.renderOrder = 6;
      const maca = criarMaca({ economica });
      maca.scale.setScalar(1.2);
      grupoMissoes.add(paciente, balao, maca);
      socorroVisual = {
        chave, bicho, dodoi, lugar, paciente, pacienteCurado: null, balao, maca,
      };
    }

    const { paciente, balao, maca } = socorroVisual;
    if (socorroVisual.pacienteCurado) socorroVisual.pacienteCurado.visible = false;
    const px = lugar.paciente.x;
    const pz = lugar.paciente.z;
    balao.position.set(px + 0.15, 3.45, pz);

    const soc = estado.socorro;
    if (!soc && !missao.aBordo) {
      if (carro?.userData?.portas) abrirPortas(carro, 0);
      abrirPortaLateral(carro, 1, 0);
      maca.visible = false;
      balao.visible = true;
      paciente.visible = true;
      paciente.scale.setScalar(1.5);
      paciente.position.set(px, 0.2, pz);
      paciente.rotation.set(0, 0, (reduzirMovimento || imediato) ? 0 : Math.sin(tBrinquedos * Math.PI * 2) * 0.08);
      return;
    }

    if (soc?.fase === 'maca' && carro?.userData?.portaLateral) {
      const { saida, quadros } = caminhoAtePaciente(carro, px, pz);
      abrirPortas(carro, 0);

      const passo = estado.acao?.passo || 0;
      const anim = estado.acao?.animando || 0;
      const u = anim > 0 ? Math.min(1, Math.max(0, (0.8 - anim) / 0.8)) : 1;
      // Passo 1: a porta abre e a maca sai de lado. Passo 2: vira de frente e vai até o bichinho,
      // que pula nela. Passo 3: volta pelo mesmo caminho e a porta fecha.
      const saidaPorta = [quadros[0], quadros[1]];
      const ateOPaciente = quadros.slice(1);

      if (passo === 0) {
        abrirPortaLateral(carro, saida.lado, 0);
        maca.visible = false;
        balao.visible = true;
        paciente.visible = true;
        paciente.scale.setScalar(1.5);
        paciente.position.set(px, 0.2, pz);
        paciente.rotation.set(0, 0, (reduzirMovimento || imediato) ? 0 : Math.sin(tBrinquedos * Math.PI * 2) * 0.08);
      } else if (passo === 1) {
        abrirPortaLateral(carro, saida.lado, Math.min(1, u / 0.35));
        maca.visible = u >= 0.3;
        macaNoCaminho(maca, saidaPorta, Math.max(0, (u - 0.3) / 0.7));
        balao.visible = true;
        paciente.visible = true;
        paciente.scale.setScalar(1.5);
        paciente.position.set(px, 0.2, pz);
        paciente.rotation.set(0, 0, 0);
      } else if (passo === 2) {
        abrirPortaLateral(carro, saida.lado, 1);
        maca.visible = true;
        macaNoCaminho(maca, ateOPaciente, Math.min(1, u / 0.75));
        const s = Math.min(1, Math.max(0, (u - 0.75) / 0.25));
        balao.visible = s < 0.5;
        paciente.visible = true;
        if (s <= 0) {
          paciente.scale.setScalar(1.5);
          paciente.position.set(px, 0.2, pz);
          paciente.rotation.set(0, 0, 0);
        } else {
          posicionarPacienteNaMaca(paciente, maca);
          if (s < 1) {
            paciente.position.set(
              THREE.MathUtils.lerp(px, assentoMacaTmp.x, s),
              THREE.MathUtils.lerp(0.2, assentoMacaTmp.y, s) + Math.sin(Math.PI * s) * 0.5,
              THREE.MathUtils.lerp(pz, assentoMacaTmp.z, s),
            );
            paciente.scale.setScalar(THREE.MathUtils.lerp(1.5, 1.1, s));
          }
        }
      } else {
        balao.visible = false;
        maca.visible = u < 0.8;
        macaNoCaminho(maca, [...quadros].reverse(), Math.min(1, u / 0.8));
        paciente.visible = u < 0.72;
        if (paciente.visible) posicionarPacienteNaMaca(paciente, maca);
        abrirPortaLateral(carro, saida.lado, u < 0.75 ? 1 : Math.max(0, 1 - (u - 0.75) / 0.25));
      }
      return;
    }

    if (soc?.fase === 'entregando' && carro?.userData?.portaLateral) {
      const entrada = hospitalDinamico?.entradaMundo;
      const ex = entrada ? entrada.x : 14.6;
      const ez = entrada ? entrada.z : -17.9;
      const {
        saida, quadros, espera, dentro,
      } = caminhoAteHospital(carro, ex, ez);
      abrirPortas(carro, 0);

      const {
        portas, ateAPorta, entra, cuidado, sai,
      } = LINHA_DO_TEMPO_DA_ENTREGA;
      const t1 = portas;
      const t2 = t1 + ateAPorta;
      const t3 = t2 + entra;
      const t4 = t3 + cuidado;
      const t5 = t4 + sai;
      const t = Math.max(0, Math.min(t5, soc.t || 0));

      balao.visible = false;
      if (t < t1) {
        abrirPortaLateral(carro, saida.lado, t / t1);
        abrirPortasDoHospital(hospitalDinamico, 0);
        if (hospitalDinamico?.placa) hospitalDinamico.placa.scale.set(1.8, 1.8, 1);
        maca.visible = false;
        paciente.visible = false;
      } else if (t < t2) {
        const u = (t - t1) / ateAPorta;
        abrirPortaLateral(carro, saida.lado, 1);
        abrirPortasDoHospital(hospitalDinamico, 0);
        if (hospitalDinamico?.placa) hospitalDinamico.placa.scale.set(1.8, 1.8, 1);
        maca.visible = true;
        paciente.visible = true;
        macaNoCaminho(maca, quadros, u);
        posicionarPacienteNaMaca(paciente, maca);
      } else if (t < t3) {
        // Primeiro as folhas de vidro correm (0,3 s) com a maca parada na frente da porta, como
        // na captura `hospital` (t = 1,75); só depois a maca entra. Andando junto com as portas,
        // ela já estava embaixo da marquise em 1,75 s e o paciente quase sumia.
        const abrirVidro = 0.3;
        const u = Math.max(0, (t - t2 - abrirVidro) / (entra - abrirVidro));
        abrirPortaLateral(carro, saida.lado, 1);
        abrirPortasDoHospital(hospitalDinamico, Math.min(1, (t - t2) / abrirVidro));
        if (hospitalDinamico?.placa) hospitalDinamico.placa.scale.set(1.8, 1.8, 1);
        const visivel = u < 0.9;
        maca.visible = visivel;
        paciente.visible = visivel;
        if (visivel) {
          macaNoCaminho(maca, [espera, dentro], u / 0.9);
          posicionarPacienteNaMaca(paciente, maca);
        }
      } else if (t < t4) {
        const u = (t - t3) / cuidado;
        abrirPortaLateral(carro, saida.lado, 1);
        abrirPortasDoHospital(hospitalDinamico, 1);
        maca.visible = false;
        paciente.visible = false;
        if (hospitalDinamico?.placa) {
          const pulso = (reduzirMovimento || imediato) ? 0 : Math.abs(Math.sin(u * Math.PI * 2));
          const sc = 1.8 * (1 + 0.15 * pulso);
          hospitalDinamico.placa.scale.set(sc, sc, 1);
        }
      } else {
        const u = (t - t4) / sai;
        abrirPortasDoHospital(hospitalDinamico, 1);
        if (hospitalDinamico?.placa) hospitalDinamico.placa.scale.set(1.8, 1.8, 1);
        paciente.visible = false;
        if (!socorroVisual.pacienteCurado) {
          const cuidadoResolvido = soc.cuidado || DODOIS[dodoi]?.cuidado || 'curativo';
          const cuidadoVisual = cuidadoResolvido === 'termometro' ? null : cuidadoResolvido;
          const curado = criarPaciente(bicho, cuidadoVisual, { economica });
          curado.scale.setScalar(1.5);
          grupoMissoes.add(curado);
          socorroVisual.pacienteCurado = curado;
        }
        const curado = socorroVisual.pacienteCurado;
        curado.visible = true;
        const puloWalk = (reduzirMovimento || imediato) ? 0 : Math.abs(Math.sin(u * Math.PI * 4)) * 0.08;
        curado.position.set(
          THREE.MathUtils.lerp(ex, ex - 2.4, u),
          0.2 + puloWalk,
          THREE.MathUtils.lerp(ez + 0.2, ez - 1.25, u),
        );
        curado.rotation.set(0, 0, 0);

        // A maca volta sozinha pelo mesmo caminho enquanto o bichinho sai andando.
        maca.visible = u < 0.85;
        if (maca.visible) macaNoCaminho(maca, [dentro, ...[...quadros].reverse()], u / 0.85);
        const tFechar = t5 - 0.15;
        abrirPortaLateral(carro, saida.lado, t < tFechar ? 1 : Math.max(0, 1 - (t - tFechar) / 0.15));
      }
      return;
    }

    if (soc?.fase === 'consulta') {
      if (carro?.userData?.portaLateral) {
        const entrada = hospitalDinamico?.entradaMundo;
        const ladoX = localDaAmbulancia(carro, entrada ? entrada.x : 14.6, entrada ? entrada.z : -17.9).x;
        abrirPortaLateral(carro, ladoX < 0 ? -1 : 1, 1);
      }
      abrirPortasDoHospital(hospitalDinamico, 1);
      if (hospitalDinamico?.placa) hospitalDinamico.placa.scale.set(1.8, 1.8, 1);
      maca.visible = false;
      balao.visible = false;
      paciente.visible = false;
      return;
    }

    if (carro?.userData?.portas) abrirPortas(carro, 0);
    abrirPortaLateral(carro, 1, 0);
    maca.visible = false;
    balao.visible = false;
    paciente.visible = false;
  }

  function dispararPacienteCurado(bicho = 'coelho', cuidado = 'curativo', { imediato = false } = {}) {
    limparDespedidaHospital();
    const cuidadoVisual = cuidado === 'termometro' ? null : cuidado;
    const pac = criarPaciente(bicho, cuidadoVisual, { economica });
    pac.scale.setScalar(1.5);
    const coracao = criarCoracao(cuidado === 'termometro' ? 1.8 : 1.4);
    const entrada = hospitalDinamico?.entradaMundo;
    const xBase = (entrada ? entrada.x : 14.6) - 2.4;
    const zBase = (entrada ? entrada.z : -17.9) - 1.25;
    grupoMissoes.add(pac, coracao);
    despedidaHospital = {
      paciente: pac,
      coracao,
      tempo: imediato ? DESPEDIDA.aceno * 0.5 : 0,
      xBase,
      zBase,
      imediato: Boolean(imediato),
    };
    atualizarDespedidaHospital(0, imediato);
  }

  function atualizarDespedidaHospital(dt, imediato) {
    if (!despedidaHospital) return;
    const d = despedidaHospital;
    if (!d.imediato && !imediato) {
      d.tempo += dt;
    }
    const total = DESPEDIDA.aceno + DESPEDIDA.vaiEmbora;
    if (d.tempo >= total) {
      abrirPortasDoHospital(hospitalDinamico, 0);
      limparDespedidaHospital();
      return;
    }
    const {
      paciente: pac, coracao, xBase, zBase, tempo,
    } = d;
    if (tempo < DESPEDIDA.aceno) {
      abrirPortasDoHospital(hospitalDinamico, 1);
      const puloY = d.imediato
        ? 0.35
        : (reduzirMovimento ? 0 : Math.abs(Math.sin(tempo * Math.PI * 3)) * 0.35);
      pac.position.set(xBase, 0.2 + puloY, zBase);
      pac.scale.setScalar(1.5);
      pac.rotation.set(0, 0, (d.imediato || reduzirMovimento) ? 0 : Math.sin(tempo * Math.PI * 4) * 0.14);
      coracao.visible = true;
      coracao.position.set(xBase, pac.position.y + 2.95, zBase);
    } else {
      const decorrido = tempo - DESPEDIDA.aceno;
      const u = Math.min(1, decorrido / DESPEDIDA.vaiEmbora);
      abrirPortasDoHospital(hospitalDinamico, Math.max(0, 1 - decorrido / 0.3));
      coracao.visible = false;
      const bob = reduzirMovimento ? 0 : Math.abs(Math.sin(u * Math.PI * 6)) * 0.08;
      pac.position.set(xBase - 2.0 * u, 0.2 + bob, zBase);
      pac.rotation.set(0, 0, 0);
      const restante = DESPEDIDA.vaiEmbora - decorrido;
      const escala = restante < 0.3 ? 1.5 * Math.max(0, restante / 0.3) : 1.5;
      pac.scale.setScalar(escala);
    }
  }

  function atualizarBagageiro(estado, dt, imediato) {
    const carro = cidade.dinamicos.carro;
    const acessorios = carro?.userData?.acessorios;
    const vagas = acessorios?.userData?.vagas;
    const itens = acessorios && vagas ? (estado.itens || []).slice(0, 2) : [];

    for (let i = voosItens.length - 1; i >= 0; i -= 1) {
      const voo = voosItens[i];
      voo.tempo += dt;
      const k = Math.min(1, voo.tempo / voo.duracao);
      const ks = suavizarCubico(k);
      if (vagas && carro.userData.corpo) {
        carro.updateMatrixWorld(true);
        const vagaLocal = vagas[Math.min(voo.vagaIndice, vagas.length - 1)];
        vagaMundoTmp.copy(vagaLocal);
        carro.userData.corpo.localToWorld(vagaMundoTmp);
      }
      const arcoY = Math.sin(Math.PI * ks) * (reduzirMovimento ? 0.4 : 1.8);
      voo.malha.position.set(
        THREE.MathUtils.lerp(voo.deX, vagaMundoTmp.x, ks),
        THREE.MathUtils.lerp(voo.deY, vagaMundoTmp.y, ks) + arcoY,
        THREE.MathUtils.lerp(voo.deZ, vagaMundoTmp.z, ks),
      );
      if (k >= 1 || imediato) {
        grupoMissoes.remove(voo.malha);
        descartarObjeto3D(voo.malha);
        voosItens.splice(i, 1);
      }
    }

    const igual = itensNoBagageiro.length === itens.length
      && itensNoBagageiro.every((e, idx) => e.tipo === itens[idx]);
    if (!igual) {
      while (itensNoBagageiro.length) {
        const entry = itensNoBagageiro.pop();
        entry.malha.parent?.remove(entry.malha);
        descartarObjeto3D(entry.malha);
      }
      if (vagas && carro.userData.corpo) {
        itens.forEach((tipo, idx) => {
          const malhaItem = criarItem(tipo);
          malhaItem.scale.setScalar(ESCALA_ITEM_NO_CARRO);
          malhaItem.position.copy(vagas[idx]);
          carro.userData.corpo.add(malhaItem);
          itensNoBagageiro.push({ tipo, malha: malhaItem });
        });
      }
    }

    itensNoBagageiro.forEach((entry, idx) => {
      const emVoo = voosItens.some(v => v.vagaIndice === idx);
      entry.malha.visible = !emVoo;
    });

    for (let i = voosEntrega.length - 1; i >= 0; i -= 1) {
      const voo = voosEntrega[i];
      voo.tempo += dt;
      const k = Math.min(1, voo.tempo / voo.duracao);
      const ks = suavizarCubico(k);
      const arcoY = Math.sin(Math.PI * ks) * (reduzirMovimento ? 0.4 : 1.8);
      voo.malha.position.set(
        THREE.MathUtils.lerp(voo.deX, voo.paraX, ks),
        THREE.MathUtils.lerp(voo.deY, voo.paraY, ks) + arcoY,
        THREE.MathUtils.lerp(voo.deZ, voo.paraZ, ks),
      );
      if (k >= 1 || imediato) {
        grupoMissoes.remove(voo.malha);
        descartarObjeto3D(voo.malha);
        voosEntrega.splice(i, 1);
      }
    }
  }

  function limparBandidoVisual() {
    if (bandidoVisual) {
      if (bandidoVisual.guaxinim) {
        grupoMissoes.remove(bandidoVisual.guaxinim);
        descartarObjeto3D(bandidoVisual.guaxinim);
      }
      bandidoVisual = null;
    }
  }

  function limparCaronaVisual() {
    if (caronaVisual) {
      for (const obj of [caronaVisual.guaxinim, caronaVisual.bolo]) {
        if (obj) {
          obj.parent?.remove(obj);
          descartarObjeto3D(obj);
        }
      }
      caronaVisual = null;
    }
  }

  function pontoNaRotaDoBandido(rota, s) {
    if (!rota?.pontos?.length) return { x: 0, z: 0, direcao: 'sul' };
    const clamped = Math.max(0, Math.min(rota.comprimentoTotal, s));
    for (let i = 0; i < rota.pontos.length - 1; i += 1) {
      const a = rota.pontos[i];
      const b = rota.pontos[i + 1];
      if (clamped <= b.s + 1e-6 || i === rota.pontos.length - 2) {
        const span = Math.max(1e-6, b.s - a.s);
        const f = Math.max(0, Math.min(1, (clamped - a.s) / span));
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const direcao = Math.abs(dx) >= Math.abs(dz)
          ? (dx >= 0 ? 'leste' : 'oeste')
          : (dz >= 0 ? 'sul' : 'norte');
        return { x: a.x + dx * f, z: a.z + dz * f, direcao };
      }
    }
    const u = rota.pontos.at(-1);
    return { x: u.x, z: u.z, direcao: 'sul' };
  }

  function atualizarBandido(estado, t, imediato, tempoFixo = null) {
    const missao = estado.missoes?.[estado.indiceMissao];
    const ehBandido = !estado.concluido && missao?.tipo === 'bandido';
    const estadoBandido = estado.bandido || missao?.bandidoInicial;

    if (ehBandido && estadoBandido?.rota && estadoBandido.fase !== 'pego') {
      const chave = `${estado.indiceMissao}:${missao.fugaId || ''}`;
      if (!bandidoVisual || bandidoVisual.chave !== chave) {
        limparBandidoVisual();
        const guaxinim = criarGuaxinim();
        guaxinim.scale.setScalar(1.4);
        const bolo = criarItem('bolo');
        bolo.scale.setScalar(0.5);
        bolo.traverse(o => { if (o.isMesh) o.castShadow = false; });
        guaxinim.userData.maos.add(bolo);
        grupoMissoes.add(guaxinim);
        bandidoVisual = { chave, guaxinim, bolo };
      }

      const p = pontoNaRotaDoBandido(estadoBandido.rota, estadoBandido.s);
      const vet = { sul: [0, 1], norte: [0, -1], leste: [1, 0], oeste: [-1, 0] }[p.direcao] || [0, 1];
      const faixa = mapa.faixaDireita ?? 1.1;
      const ladoX = -vet[1] * faixa;
      const ladoZ = vet[0] * faixa;
      const g = bandidoVisual.guaxinim;
      const puloEspera = (estadoBandido.fase === 'esperando' || estadoBandido.fase === 'encurralado') && !reduzirMovimento && !imediato
        ? Math.abs(Math.sin(t * 7)) * 0.25
        : 0;
      g.position.set(p.x + ladoX, 0.2 + puloEspera, p.z + ladoZ);
      g.rotation.y = Math.atan2(-vet[0], -vet[1]);

      if (estadoBandido.fase === 'fugindo' && !reduzirMovimento && (!imediato || tempoFixo !== null)) {
        g.userData.pernas.forEach((perna, i) => {
          perna.rotation.x = Math.sin(t * 14 + i * Math.PI) * 0.6;
        });
      } else {
        g.userData.pernas.forEach(perna => { perna.rotation.x = 0; });
      }
    } else {
      limparBandidoVisual();
    }

    const carro = cidade.dinamicos.carro;
    if (estado.bandidoNoBanco && carro?.userData?.corpo) {
      if (!caronaVisual) {
        const guaxinim = criarGuaxinim({ bracosParaCima: true });
        guaxinim.scale.setScalar(0.8);
        const assento = carro.userData.bancoDeTras || new THREE.Vector3(0, 0.75, 0.55);
        guaxinim.position.copy(assento);
        carro.userData.corpo.add(guaxinim);

        const bolo = criarItem('bolo');
        bolo.scale.setScalar(1.25);
        bolo.position.set(0, 1.38, -0.1);
        carro.userData.corpo.add(bolo);
        caronaVisual = { guaxinim, bolo };
      }
    } else {
      limparCaronaVisual();
    }
  }

  function limparIncendioVisual() {
    if (!incendioVisual) return;
    for (const obj of [incendioVisual.fogo, incendioVisual.jato, incendioVisual.morador]) {
      if (obj) {
        grupoMissoes.remove(obj);
        descartarObjeto3D(obj);
      }
    }
    incendioVisual = null;
  }

  function atualizarIncendio(estado, dt, t, imediato) {
    const missao = estado.missoes?.[estado.indiceMissao];
    const ehIncendio = !estado.concluido && missao?.tipo === 'incendio' && missao.lugar;
    const escada = cidade.dinamicos.carro?.userData?.escada;

    if (ehIncendio) {
      const lugar = missao.lugar;
      const chave = `${estado.indiceMissao}:${lugar.id}`;
      if (!incendioVisual || incendioVisual.chave !== chave) {
        limparIncendioVisual();
        const fogo = criarFogo();
        const prof = lugar.profundidade || 4.2;
        fogo.position.set(lugar.x, 4.35, lugar.z + (Math.cos(lugar.rotacaoY || 0) < 0 ? prof / 2 : -prof / 2));
        grupoMissoes.add(fogo);
        const jato = criarJatoDeAgua({ economica });
        jato.visible = false;
        grupoMissoes.add(jato);
        incendioVisual = {
          chave,
          fogo,
          jato,
          morador: null,
          vaporTempo: -1,
          casa: lugar,
          rotEscada: 0,
          subEscada: -0.04,
        };
      }

      const acao = estado.acao?.acao === 'agua' ? estado.acao : null;
      const passo = acao ? acao.passo : 0;
      const animando = acao && (acao.animando > 0 || (imediato && passo > 0));
      const passoFogo = (imediato && passo > 0) ? (passo - 1) : passo;
      const progressoFogo = acao ? Math.max(0, 1 - passoFogo / 3) : 1;
      definirFogo(incendioVisual.fogo, progressoFogo);

      // Balanço suave das bolas de fumaça até ~7 m acima do telhado.
      animarFumacaDoFogo(incendioVisual.fogo, t, {
        parado: reduzirMovimento || (imediato && dt <= 0),
      });

      // Escada gira para a casa e sobe 0,42 rad em 0,6 s.
      if (escada) {
        const carro = cidade.dinamicos.carro;
        const dx = lugar.x - carro.position.x;
        const dz = lugar.z - carro.position.z;
        const angMundo = Math.atan2(-dx, -dz);
        const alvoRotY = diferencaAngular(carro.rotation.y, angMundo);
        const alvoSub = 0.42;
        if (acao) {
          if (imediato || dt <= 0) {
            incendioVisual.rotEscada = alvoRotY;
            incendioVisual.subEscada = alvoSub;
          } else {
            const k = Math.min(1, dt / 0.6);
            incendioVisual.rotEscada += diferencaAngular(incendioVisual.rotEscada, alvoRotY) * Math.min(1, k * 2.5);
            incendioVisual.subEscada = THREE.MathUtils.lerp(incendioVisual.subEscada, alvoSub, Math.min(1, k * 2.5));
          }
          escada.rotation.y = incendioVisual.rotEscada;
          escada.rotation.x = incendioVisual.subEscada;
        } else {
          escada.rotation.y = 0;
          escada.rotation.x = -0.04;
        }
      }

      if (incendioVisual.jato) {
        if (animando && cidade.dinamicos.carro?.userData?.bico) {
          cidade.dinamicos.carro.updateMatrixWorld(true);
          cidade.dinamicos.carro.userData.bico.getWorldPosition(vecDeTmp);
          const ladoTelhado = Math.cos(lugar.rotacaoY || 0) < 0 ? 1 : -1;
          vecParaTmp.set(lugar.x, 4.5, lugar.z + ladoTelhado * 1.4);
          jatoTempo += dt;
          incendioVisual.jato.visible = true;
          posicionarJato(incendioVisual.jato, vecDeTmp, vecParaTmp, imediato ? 0.15 : jatoTempo, 1.2);
        } else {
          incendioVisual.jato.visible = false;
        }
      }
      return;
    }

    if (incendioVisual) {
      if (incendioVisual.vaporTempo < 0) {
        // Apagou! Vapor branco por 2 s + morador na porta agradecendo.
        incendioVisual.vaporTempo = 0;
        definirFogo(incendioVisual.fogo, 0);
        if (incendioVisual.jato) incendioVisual.jato.visible = false;
        const ultimaMissao = estado.missoes?.[estado.indiceMissao - 1];
        const moradorTipo = ultimaMissao?.morador || 'cachorro';
        const morador = criarBichinho(moradorTipo);
        const ladoTelhado = Math.cos(incendioVisual.casa.rotacaoY || 0) < 0 ? 1 : -1;
        morador.position.set(
          incendioVisual.casa.x,
          0.2,
          incendioVisual.casa.z - ladoTelhado * 0.55,
        );
        morador.rotation.y = 0;
        grupoMissoes.add(morador);
        incendioVisual.morador = morador;
      }
      incendioVisual.vaporTempo += dt;
      if (escada) {
        escada.rotation.y = THREE.MathUtils.lerp(escada.rotation.y, 0, Math.min(1, dt * 6));
        escada.rotation.x = THREE.MathUtils.lerp(escada.rotation.x, -0.04, Math.min(1, dt * 6));
      }
      if (incendioVisual.morador?.userData?.cabeca && !reduzirMovimento) {
        incendioVisual.morador.userData.cabeca.rotation.z = Math.sin(t * 7) * 0.2;
      }
      if (incendioVisual.vaporTempo >= 2) {
        if (escada) {
          escada.rotation.y = 0;
          escada.rotation.x = -0.04;
        }
        limparIncendioVisual();
      }
    } else if (escada && Math.abs(escada.rotation.y) + Math.abs(escada.rotation.x + 0.04) > 0.01) {
      escada.rotation.y = 0;
      escada.rotation.x = -0.04;
    }
  }

  function atualizarObra(estado, dt, imediato) {
    const missao = estado.missoes?.[estado.indiceMissao];
    const ehObra = !estado.concluido && missao?.tipo === 'obra' && missao.lugar;
    let usouFio = false;

    if (ehObra) {
      const lote = missao.lugar;
      if (!obraVisual || obraVisual.loteId !== lote.id) {
        if (obraVisual) {
          if (estado.obrasFeitas?.includes(obraVisual.loteId) && !obrasProntas.has(obraVisual.loteId)) {
            definirEtapaDaObra(obraVisual.grupo, 3);
            obrasProntas.set(obraVisual.loteId, obraVisual.grupo);
          } else {
            grupoMissoes.remove(obraVisual.grupo);
            descartarObjeto3D(obraVisual.grupo);
            definirPredioDaObraVisivel(cidade, obraVisual.loteId, true);
          }
          obraVisual = null;
        }
        const prontaExistente = obrasProntas.get(lote.id);
        if (prontaExistente) {
          grupoMissoes.remove(prontaExistente);
          descartarObjeto3D(prontaExistente);
          obrasProntas.delete(lote.id);
        }
        definirPredioDaObraVisivel(cidade, lote.id, false);
        const grupo = criarObra({
          largura: lote.largura || 6,
          profundidade: lote.profundidade || 5,
          cor: lote.cor || 0xf7d774,
        });
        grupo.position.set(lote.x, 0.2, lote.z);
        grupo.rotation.y = lote.rotacaoY ?? Math.PI;
        grupoMissoes.add(grupo);
        obraVisual = {
          loteId: lote.id,
          lote,
          grupo,
          etapa: 0,
          etapaAnimada: 0,
          tempoSubida: 0.6,
        };
      }

      const etapa = estado.obra?.lote === lote.id
        ? estado.obra.etapa
        : (estado.acao?.acao === 'cimento' ? estado.acao.passo : 0);
      const u = obraVisual.grupo.userData;

      if (etapa > obraVisual.etapa) {
        definirEtapaDaObra(obraVisual.grupo, etapa);
        obraVisual.etapa = etapa;
        obraVisual.etapaAnimada = etapa;
        obraVisual.tempoSubida = (imediato || reduzirMovimento || etapa >= 3) ? 0.6 : 0;
      }

      if (obraVisual.tempoSubida < 0.6) {
        obraVisual.tempoSubida = Math.min(0.6, obraVisual.tempoSubida + dt);
        const k = Math.max(0.05, Math.min(1.15, moleDeChegada(obraVisual.tempoSubida / 0.6)));
        if (obraVisual.etapaAnimada === 1) {
          u.andares[0].scale.y = k;
        } else if (obraVisual.etapaAnimada === 2) {
          u.andares[1].scale.y = k;
          u.telhado.position.y = 2.2 + 0.25 + 2.2 * k;
        }
      } else {
        u.andares[0].scale.y = 1;
        u.andares[1].scale.y = 1;
        u.telhado.position.y = u.telhado.userData.baseY;
      }

      const despejando = estado.acao?.acao === 'cimento'
        && (estado.acao.animando > 0 || (imediato && estado.acao.passo > 0));
      u.montinho.visible = Boolean(despejando);
      if (despejando && cidade.dinamicos.carro?.userData?.bocaCalha) {
        cidade.dinamicos.carro.updateMatrixWorld(true);
        obraVisual.grupo.updateMatrixWorld(true);
        cidade.dinamicos.carro.userData.bocaCalha.getWorldPosition(vecDeTmp);
        u.montinho.getWorldPosition(vecParaTmp);
        vecParaTmp.y = Math.max(0.35, vecParaTmp.y);
        atualizarFioCimento(true, vecDeTmp, vecParaTmp);
        usouFio = true;
      }
      return usouFio;
    }

    if (obraVisual) {
      obraVisual.grupo.userData.montinho.visible = false;
      if (estado.obrasFeitas?.includes(obraVisual.loteId) && !obrasProntas.has(obraVisual.loteId)) {
        definirEtapaDaObra(obraVisual.grupo, 3);
        obraVisual.grupo.userData.andares[0].scale.y = 1;
        obraVisual.grupo.userData.andares[1].scale.y = 1;
        obraVisual.grupo.userData.telhado.position.y = obraVisual.grupo.userData.telhado.userData.baseY;
        obrasProntas.set(obraVisual.loteId, obraVisual.grupo);
      } else {
        grupoMissoes.remove(obraVisual.grupo);
        descartarObjeto3D(obraVisual.grupo);
        definirPredioDaObraVisivel(cidade, obraVisual.loteId, true);
      }
      obraVisual = null;
    }
    return false;
  }

  function atualizarBuraco(estado, dt, imediato, fioJaEmUso) {
    const missao = estado.missoes?.[estado.indiceMissao];
    const ehBuraco = !estado.concluido && missao?.tipo === 'buraco' && missao.lugar;
    let usouFio = false;

    if (ehBuraco) {
      const lugar = missao.lugar;
      const chave = `${estado.indiceMissao}:${lugar.id}`;
      if (!buracoVisual || buracoVisual.chave !== chave) {
        limparBuracoVisual();
        const grupo = criarBuracoNaRua();
        grupo.position.set(lugar.x, 0, lugar.z);
        grupoMissoes.add(grupo);
        buracoVisual = { chave, lugar, grupo, tempoSumico: -1 };
      }

      const acao = estado.acao?.acao === 'cimento' ? estado.acao : null;
      const passo = acao ? acao.passo : 0;
      const escalas = [1, 0.6, 0.3];
      const escala = escalas[Math.min(2, passo)];
      const u = buracoVisual.grupo.userData;
      u.buraco.visible = true;
      u.borda.visible = true;
      u.remendo.visible = false;
      u.buraco.scale.set(escala, escala, 1);
      u.borda.scale.set(1.25 * escala, 1.25 * escala, 1);

      const despejando = acao && (acao.animando > 0 || (imediato && passo > 0));
      if (despejando && cidade.dinamicos.carro?.userData?.bocaCalha) {
        cidade.dinamicos.carro.updateMatrixWorld(true);
        cidade.dinamicos.carro.userData.bocaCalha.getWorldPosition(vecDeTmp);
        vecParaTmp.set(lugar.x, 0.22, lugar.z);
        atualizarFioCimento(true, vecDeTmp, vecParaTmp);
        usouFio = true;
      }
    } else if (buracoVisual) {
      const u = buracoVisual.grupo.userData;
      if (buracoVisual.tempoSumico < 0) {
        buracoVisual.tempoSumico = 0;
        u.buraco.visible = false;
        u.borda.visible = false;
        u.remendo.visible = true;
      }
      buracoVisual.tempoSumico += dt;
      const k = Math.min(1, buracoVisual.tempoSumico / 0.6);
      for (const cone of u.cones) {
        cone.position.x = cone.userData.baseX * (1 + k * 0.9);
        cone.position.z = cone.userData.baseZ * (1 + k * 0.9);
        cone.position.y = Math.sin(k * Math.PI) * 1.1;
        cone.scale.setScalar(Math.max(0.001, 1 - k));
        cone.visible = k < 1;
      }
      if (buracoVisual.tempoSumico >= 1.8) {
        limparBuracoVisual();
      }
    }

    if (!fioJaEmUso && !usouFio) {
      atualizarFioCimento(false);
    }
  }

  function atualizarCombustivel(estado, dt, t, imediato) {
    // Avança carros recém-abastecidos (20 m na faixa + encolhe 0,3 s no fim + dispose).
    const vetPorDir = { sul: [0, 1], norte: [0, -1], leste: [1, 0], oeste: [-1, 0] };
    for (let i = carrosSaindo.length - 1; i >= 0; i -= 1) {
      const item = carrosSaindo[i];
      item.tempo += dt;
      const duracao = 1.8;
      const f = Math.min(1, item.tempo / duracao);
      const vet = vetPorDir[item.direcaoCarro] || [0, 1];
      item.grupo.position.set(
        item.xBase + vet[0] * 20 * f,
        mapa.carroInicial.y,
        item.zBase + vet[1] * 20 * f,
      );
      for (const roda of item.grupo.userData.rodas || []) {
        roda.rotation.x -= (dt * (20 / duracao)) / RAIO_RODA_BASE;
      }
      if (item.tempo >= duracao - 0.3) {
        const s = Math.max(0.001, 1.2 * (1 - (item.tempo - (duracao - 0.3)) / 0.3));
        item.grupo.scale.setScalar(s);
      }
      if (item.tempo >= duracao) {
        grupoMissoes.remove(item.grupo);
        descartarObjeto3D(item.grupo);
        carrosSaindo.splice(i, 1);
      }
    }

    const missao = estado.missoes?.[estado.indiceMissao];
    const ehCombustivel = !estado.concluido && missao?.tipo === 'combustivel' && missao.lugar;

    if (ehCombustivel) {
      const lugar = missao.lugar;
      const chave = `${estado.indiceMissao}:${lugar.id}`;
      const direcaoCarro = missao.direcaoCarro || lugar.direcao || (lugar.orientacao === 'leste-oeste' ? 'leste' : 'sul');
      const vet = vetPorDir[direcaoCarro] || [0, 1];

      if (!combustivelVisual || combustivelVisual.chave !== chave) {
        if (combustivelVisual) {
          if (estado.indiceMissao > combustivelVisual.indice) {
            for (const obj of [combustivelVisual.balao, combustivelVisual.medidor, combustivelVisual.mangueira]) {
              if (obj) {
                grupoMissoes.remove(obj);
                descartarObjeto3D(obj);
              }
            }
            for (const pisca of combustivelVisual.grupo.userData.piscas || []) pisca.visible = false;
            carrosSaindo.push({
              grupo: combustivelVisual.grupo,
              direcaoCarro: combustivelVisual.direcaoCarro,
              xBase: combustivelVisual.xBase,
              zBase: combustivelVisual.zBase,
              tempo: 0,
            });
            combustivelVisual = null;
          } else {
            descartarCombustivelAtivo();
          }
        }
        const grupo = criarCarroSemCombustivel(missao.cor || 0xff8fc8);
        grupo.scale.setScalar(1.2);
        grupo.position.set(lugar.x, mapa.carroInicial.y, lugar.z);
        grupo.rotation.y = Math.atan2(-vet[0], -vet[1]);
        grupoMissoes.add(grupo);

        const balao = balaoDesenhado(desenharBombaDeCombustivel);
        balao.position.set(lugar.x, 3.2, lugar.z);
        grupoMissoes.add(balao);

        const medidor = criarMedidorDeCombustivel();
        medidor.position.set(lugar.x, 3.4, lugar.z);
        medidor.visible = false;
        grupoMissoes.add(medidor);

        const mangueira = criarMangueira();
        mangueira.visible = false;
        grupoMissoes.add(mangueira);

        combustivelVisual = {
          chave,
          indice: estado.indiceMissao,
          lugar,
          direcaoCarro,
          xBase: lugar.x,
          zBase: lugar.z,
          grupo,
          balao,
          medidor,
          mangueira,
          mangaChave: '',
        };
      }

      const aceso = imediato || reduzirMovimento || (Math.floor(t * 3) % 2 === 0);
      for (const pisca of combustivelVisual.grupo.userData.piscas || []) {
        pisca.visible = aceso;
      }

      const acao = estado.acao?.acao === 'combustivel' ? estado.acao : null;
      if (acao) {
        combustivelVisual.balao.visible = false;
        combustivelVisual.medidor.visible = true;
        atualizarMedidorDeCombustivel(combustivelVisual.medidor, acao.passo);
        const enchendo = acao.animando > 0 || (imediato && acao.passo > 0);
        if (enchendo && cidade.dinamicos.carro?.userData?.mangueira) {
          cidade.dinamicos.carro.updateMatrixWorld(true);
          combustivelVisual.grupo.updateMatrixWorld(true);
          cidade.dinamicos.carro.userData.mangueira.getWorldPosition(vecDeTmp);
          vecParaTmp.set(0.75, 0.55, 0.6);
          combustivelVisual.grupo.localToWorld(vecParaTmp);
          const mChave = `${vecDeTmp.x.toFixed(2)},${vecDeTmp.z.toFixed(2)}:${vecParaTmp.x.toFixed(2)},${vecParaTmp.z.toFixed(2)}`;
          if (mChave !== combustivelVisual.mangaChave) {
            posicionarMangueira(combustivelVisual.mangueira, vecDeTmp, vecParaTmp);
            combustivelVisual.mangaChave = mChave;
          }
          combustivelVisual.mangueira.visible = true;
        } else {
          combustivelVisual.mangueira.visible = false;
        }
      } else {
        const flutuar = (reduzirMovimento || imediato) ? 0 : Math.sin(t * 3) * 0.14;
        combustivelVisual.balao.visible = true;
        combustivelVisual.balao.position.set(lugar.x, 3.2 + flutuar, lugar.z);
        combustivelVisual.medidor.visible = false;
        combustivelVisual.mangueira.visible = false;
      }
      return;
    }

    if (combustivelVisual) {
      if (estado.indiceMissao > combustivelVisual.indice) {
        for (const obj of [combustivelVisual.balao, combustivelVisual.medidor, combustivelVisual.mangueira]) {
          if (obj) {
            grupoMissoes.remove(obj);
            descartarObjeto3D(obj);
          }
        }
        for (const pisca of combustivelVisual.grupo.userData.piscas || []) pisca.visible = false;
        carrosSaindo.push({
          grupo: combustivelVisual.grupo,
          direcaoCarro: combustivelVisual.direcaoCarro,
          xBase: combustivelVisual.xBase,
          zBase: combustivelVisual.zBase,
          tempo: 0,
        });
        combustivelVisual = null;
      } else {
        descartarCombustivelAtivo();
      }
    }
  }

  function atualizarAlcanceENeblina(distancia) {
    const limites = limitesDoMapa(mapa);
    const alcance = Math.max(200, distancia + (limites?.profundidade || 0) + 80);
    if (camera.far !== alcance) {
      camera.far = alcance;
      camera.updateProjectionMatrix();
    }
    if (cena?.fog) {
      const escala = Math.max(1, distancia / 80);
      cena.fog.near = 55 * escala;
      cena.fog.far = 110 * escala;
    }
  }

  function estacaoDaBrincadeira(estado) {
    const missao = estado?.missoes?.[estado?.indiceMissao || 0];
    const nome = estado?.brincadeira?.nome || missao?.brincadeira || 'pulos';
    return obterBrincadeira(nome)?.estacao || 'pulos';
  }

  /** Pose da câmera do jogo, indo para a câmera da estação quando é a vez do dino no parque. */
  function poseDoJogo(poseCarro, dt, emParque, imediato, estacao = 'pulos') {
    const limites = limitesDoMapa(mapa);
    const poseCam = calcularPoseCamera({
      vista: 'jogo',
      mapa,
      limites,
      carro: { x: poseCarro.x, y: mapa.carroInicial.y, z: poseCarro.z },
      larguraTela,
      alturaTela,
      fov: camera.fov,
    });
    const alvo = emParque ? 1 : 0;
    if (imediato) {
      fatorParque = alvo;
      estacaoAtivaCam = estacao;
      estacaoAnteriorCam = null;
      tempoTransicaoEstacao = DURACAO_CAMERA_PARQUE;
    } else {
      if (dt > 0) {
        const passo = dt / DURACAO_CAMERA_PARQUE;
        fatorParque = alvo > fatorParque ? Math.min(alvo, fatorParque + passo) : Math.max(alvo, fatorParque - passo);
      }
      if (emParque && estacao !== estacaoAtivaCam) {
        estacaoAnteriorCam = estacaoAtivaCam;
        estacaoAtivaCam = estacao;
        tempoTransicaoEstacao = 0;
      } else if (estacaoAnteriorCam && dt > 0) {
        tempoTransicaoEstacao = Math.min(DURACAO_CAMERA_PARQUE, tempoTransicaoEstacao + dt);
        if (tempoTransicaoEstacao >= DURACAO_CAMERA_PARQUE) estacaoAnteriorCam = null;
      }
    }
    if (fatorParque <= 0) return poseCam;
    let estPose = calcularPoseEstacao(estacaoAtivaCam, larguraTela, alturaTela, camera.fov, {
      mapa,
      carro: poseCarro,
    });
    if (estacaoAnteriorCam && tempoTransicaoEstacao < DURACAO_CAMERA_PARQUE) {
      const antPose = calcularPoseEstacao(estacaoAnteriorCam, larguraTela, alturaTela, camera.fov, {
        mapa,
        carro: poseCarro,
      });
      const ke = suavizarCubico(tempoTransicaoEstacao / DURACAO_CAMERA_PARQUE);
      estPose = {
        foco: {
          x: THREE.MathUtils.lerp(antPose.foco.x, estPose.foco.x, ke),
          y: THREE.MathUtils.lerp(antPose.foco.y, estPose.foco.y, ke),
          z: THREE.MathUtils.lerp(antPose.foco.z, estPose.foco.z, ke),
        },
        distancia: THREE.MathUtils.lerp(antPose.distancia, estPose.distancia, ke),
      };
    }
    const k = suavizarCubico(fatorParque);
    const lerp = (a, b) => THREE.MathUtils.lerp(a, b, k);
    const foco = {
      x: lerp(poseCam.foco.x, estPose.foco.x),
      y: lerp(poseCam.foco.y, estPose.foco.y),
      z: lerp(poseCam.foco.z, estPose.foco.z),
    };
    const distancia = lerp(poseCam.distancia, estPose.distancia);
    // As duas câmeras olham na mesma direção: só o foco e a distância mudam (ela não gira).
    const dx = (poseCam.posicao.x - poseCam.foco.x) / poseCam.distancia;
    const dy = (poseCam.posicao.y - poseCam.foco.y) / poseCam.distancia;
    const dz = (poseCam.posicao.z - poseCam.foco.z) / poseCam.distancia;
    return {
      foco,
      posicao: { x: foco.x + dx * distancia, y: foco.y + dy * distancia, z: foco.z + dz * distancia },
      distancia,
    };
  }

  function aplicarCamera(
    poseCarro,
    dt,
    {
      imediato = false,
      emParque = false,
      estacao = 'pulos',
      direcaoLivre = false,
      veiculo = 'carro',
      estado = null,
    } = {},
  ) {
    if (vista !== 'jogo') {
      if (camera.fov !== FOV_PADRAO) {
        camera.fov = FOV_PADRAO;
        camera.updateProjectionMatrix();
      }
      posicionarCamera(camera, posicionarSol, {
        vista,
        mapa,
        limites: limitesDoMapa(mapa),
        carro: cidade.dinamicos.carro.position,
        larguraTela,
        alturaTela,
        cena,
      });
      return;
    }

    const voa = Boolean(estado?.carro?.fase);
    if (direcaoLivre && !emParque && modoCamera === 'atras') {
      if (camera.fov !== FOV_SEGUIR) {
        camera.fov = FOV_SEGUIR;
        camera.updateProjectionMatrix();
      }
      let poseAlvo = null;
      const missaoAtiva = estado?.missoes?.[estado?.indiceMissao];
      const defAtiva = tipoDaMissao(missaoAtiva?.tipo);
      if (estado && (estado.acao || socorroTravaOCarro(estado) || defAtiva?.travaOCarro?.(missaoAtiva, estado)) && defAtiva?.enquadramentoDaAcao) {
        const enquadramento = typeof defAtiva.enquadramentoDaAcao === 'function'
          ? defAtiva.enquadramentoDaAcao(missaoAtiva, estado, mapa)
          : defAtiva.enquadramentoDaAcao;
        const pontoAlvo = enquadramento?.pontoAlvo || missaoAtiva?.lugar || null;
        poseAlvo = calcularPoseAcao({
          carro: {
            x: poseCarro.x,
            y: voa ? (estado?.carro?.y ?? mapa.carroInicial.y) : mapa.carroInicial.y,
            z: poseCarro.z,
            rumo: poseCarro.rotacaoY,
          },
          pontoAlvo,
          enquadramento,
          mapa,
        });
      }
      estadoCamSeguir = avancarEstadoCameraSeguir(estadoCamSeguir, {
        carro: {
          x: poseCarro.x,
          y: voa ? (estado?.carro?.y ?? mapa.carroInicial.y) : mapa.carroInicial.y,
          z: poseCarro.z,
          rumo: poseCarro.rotacaoY,
          ...(voa ? {
            fase: estado.carro.fase,
            pousoPossivel: estado.carro.pousoPossivel,
            // Perto do lugar da missão (o gatinho no telhado) ou na ação: a câmera olha para baixo.
            cameraDeCima: Boolean(estado.acao || defAtiva?.cameraDeCima?.(missaoAtiva, estado, mapa)),
          } : {}),
        },
        mapa,
        veiculo,
        dt,
        imediato,
        altura: alturaCameraSeguir,
        poseAlvo,
      });
      // Do alto (helicóptero) se vê mais longe: a névoa vai a uns 180 m.
      const alcance = voa ? 200 : 110;
      if (camera.far !== alcance) {
        camera.far = alcance;
        camera.updateProjectionMatrix();
      }
      if (cena?.fog) {
        cena.fog.near = voa ? 95 : 55;
        cena.fog.far = voa ? 180 : 105;
      }
      camera.up.set(0, 1, 0);
      camera.position.set(estadoCamSeguir.posicao.x, estadoCamSeguir.posicao.y, estadoCamSeguir.posicao.z);
      camera.lookAt(estadoCamSeguir.foco.x, estadoCamSeguir.foco.y, estadoCamSeguir.foco.z);
      posicionarSol?.(estadoCamSeguir.foco, 18);
      return;
    }

    if (camera.fov !== FOV_PADRAO) {
      camera.fov = FOV_PADRAO;
      camera.updateProjectionMatrix();
    }

    const limites = limitesDoMapa(mapa);
    const poseCam = poseDoJogo(poseCarro, dt, emParque, imediato, estacao);

    if (sobrevooTempo >= 0) {
      sobrevooTempo += dt;
      if (sobrevooTempo >= DURACAO_SOBREVOO) {
        sobrevooTempo = -1;
        focoAtual = { ...poseCam.foco };
        atualizarAlcanceENeblina(poseCam.distancia);
      } else {
        const poseGeral = calcularPoseGeral(limites, larguraTela, alturaTela, camera.fov);
        const k = suavizarCubico(sobrevooTempo / DURACAO_SOBREVOO);
        const fx = THREE.MathUtils.lerp(poseGeral.foco.x, poseCam.foco.x, k);
        const fy = THREE.MathUtils.lerp(poseGeral.foco.y, poseCam.foco.y, k);
        const fz = THREE.MathUtils.lerp(poseGeral.foco.z, poseCam.foco.z, k);
        const px = THREE.MathUtils.lerp(poseGeral.posicao.x, poseCam.posicao.x, k);
        const py = THREE.MathUtils.lerp(poseGeral.posicao.y, poseCam.posicao.y, k);
        const pz = THREE.MathUtils.lerp(poseGeral.posicao.z, poseCam.posicao.z, k);
        const dist = THREE.MathUtils.lerp(poseGeral.distancia, poseCam.distancia, k);

        atualizarAlcanceENeblina(dist);
        focoAtual = { x: fx, y: fy, z: fz };
        camera.position.set(px, py, pz);
        camera.lookAt(fx, fy, fz);
        posicionarSol?.(focoAtual);
        return;
      }
    }

    const ox = poseCam.posicao.x - poseCam.foco.x;
    const oy = poseCam.posicao.y - poseCam.foco.y;
    const oz = poseCam.posicao.z - poseCam.foco.z;

    if (!focoAtual || imediato) {
      focoAtual = { ...poseCam.foco };
    } else if (dt > 0) {
      focoAtual = {
        x: suavizar(focoAtual.x, poseCam.foco.x, dt, SUAVIZACAO_CAMERA),
        y: suavizar(focoAtual.y, poseCam.foco.y, dt, SUAVIZACAO_CAMERA),
        z: suavizar(focoAtual.z, poseCam.foco.z, dt, SUAVIZACAO_CAMERA),
      };
    }

    atualizarAlcanceENeblina(poseCam.distancia);
    camera.position.set(focoAtual.x + ox, focoAtual.y + oy, focoAtual.z + oz);
    camera.lookAt(focoAtual.x, focoAtual.y, focoAtual.z);
    posicionarSol?.(focoAtual, 30);
  }

  function atualizarBaloes(estado, dt, tempoFixo, imediato) {
    const { carro, baloes } = cidade.dinamicos;
    carro.updateMatrixWorld(true);
    antenaMundo.copy(antenaLocal);
    carro.userData.corpo.localToWorld(antenaMundo);

    const paradoSemMissao = tempoFixo !== null && (!estado.missoes || estado.missoes.length === 0);
    const visiveis = new Set(estado.baloesVisiveis || []);
    const presos = estado.baloesNoCarro || [];
    const entregues = new Map((estado.baloesEntregues || []).map(e => [e.cor, e]));
    const duracaoVoo = reduzirMovimento ? 0.25 : 0.75;

    for (const [cor, malhaBalao] of baloes.entries()) {
      const base = estado.baloesLugares?.[cor] || dadosBaloes.get(cor);
      const faseBase = base?.fase ?? dadosBaloes.get(cor)?.fase ?? 0;
      const entregue = entregues.get(cor);
      if (entregue) {
        // Presente entregue: o balão sai da antena e fica amarrado na frente da porta da casa.
        const casa = casasPorNumero.get(entregue.numero);
        malhaBalao.visible = true;
        if (!casa) continue;
        let anim = entregas.get(cor);
        if (!anim) {
          anim = { tempo: imediato ? duracaoVoo : 0, deX: antenaMundo.x, deY: antenaMundo.y - 0.2, deZ: antenaMundo.z };
          entregas.set(cor, anim);
        }
        anim.tempo += dt;
        const k = suavizarCubico(anim.tempo / duracaoVoo);
        const paraX = casa.x + casa.largura / 2 - 0.5;
        const paraZ = casa.z + (Math.abs(casa.rotacaoY) > 1 ? -0.45 : 0.45);
        const arcoY = Math.sin(Math.PI * k) * (reduzirMovimento ? 0.3 : 1.2);
        const balanco = (reduzirMovimento || k < 1) ? 0 : Math.sin(tempoAnimacao * 1.6 + faseBase) * 0.12;
        malhaBalao.position.set(
          THREE.MathUtils.lerp(anim.deX, paraX, k),
          THREE.MathUtils.lerp(anim.deY, mapa.carroInicial.y + 0.12, k) + arcoY + balanco,
          THREE.MathUtils.lerp(anim.deZ, paraZ, k),
        );
        malhaBalao.rotation.set(0, 0, 0);
        if (malhaBalao.userData.peso) malhaBalao.userData.peso.visible = k >= 1;
        continue;
      }
      const preso = presos.includes(cor);
      const voo = voosBalao.get(cor);
      const naGaragem = garagemTempo >= 0 && preso;
      const visivel = paradoSemMissao || preso || visiveis.has(cor) || Boolean(voo);
      malhaBalao.visible = visivel;
      if (!visivel) continue;

      const erroBalao = animacoesErro.get(`balao:${cor}`);
      let rotacaoErro = 0;
      if (erroBalao) {
        erroBalao.tempo += dt;
        if (erroBalao.tempo >= DURACAO_ERRO) {
          animacoesErro.delete(`balao:${cor}`);
        } else if (!reduzirMovimento) {
          const k = erroBalao.tempo / DURACAO_ERRO;
          rotacaoErro = Math.sin(k * Math.PI * 6) * (1 - k) * 0.25;
        }
      }

      if (naGaragem) {
        let amarrado = baloesNaGaragem.get(cor);
        if (!amarrado) {
          const indice = Math.max(0, presos.indexOf(cor));
          amarrado = {
            tempo: 0,
            deX: malhaBalao.position.x,
            deY: malhaBalao.position.y,
            deZ: malhaBalao.position.z,
            paraX: mapa.garagem.x + mapa.garagem.largura / 2 - 0.4 + indice * 0.9,
            paraY: mapa.garagem.y,
            paraZ: mapa.garagem.z - 1,
          };
          baloesNaGaragem.set(cor, amarrado);
        }
        amarrado.tempo += dt;
        const k = suavizarCubico(amarrado.tempo / duracaoVoo);
        const arcoY = Math.sin(Math.PI * k) * (reduzirMovimento ? 0.3 : 1.2);
        const balanco = (reduzirMovimento || k < 1) ? 0 : Math.sin(tempoAnimacao * 1.6 + faseBase) * 0.12;
        malhaBalao.position.set(
          THREE.MathUtils.lerp(amarrado.deX, amarrado.paraX, k),
          THREE.MathUtils.lerp(amarrado.deY, amarrado.paraY, k) + arcoY + balanco,
          THREE.MathUtils.lerp(amarrado.deZ, amarrado.paraZ, k),
        );
        malhaBalao.rotation.set(0, 0, 0);
        if (malhaBalao.userData.peso) malhaBalao.userData.peso.visible = k >= 1;
      } else if (voo) {
        voo.tempo += dt;
        const k = Math.min(1, voo.tempo / duracaoVoo);
        const arcoY = Math.sin(Math.PI * k) * (reduzirMovimento ? 0.5 : 2.2);
        const alvoY = antenaMundo.y - 0.2;
        malhaBalao.position.set(
          THREE.MathUtils.lerp(voo.deX, antenaMundo.x, k),
          THREE.MathUtils.lerp(voo.deY, alvoY, k) + arcoY,
          THREE.MathUtils.lerp(voo.deZ, antenaMundo.z, k),
        );
        malhaBalao.rotation.set(0, 0, rotacaoErro);
        if (malhaBalao.userData.peso) malhaBalao.userData.peso.visible = false;
        if (k >= 1) voosBalao.delete(cor);
      } else if (preso) {
        const indicePreso = Math.max(0, presos.indexOf(cor));
        const leque = (indicePreso - (presos.length - 1) / 2) * 0.14;
        malhaBalao.position.set(antenaMundo.x, antenaMundo.y - 0.2, antenaMundo.z);
        if (malhaBalao.userData.peso) malhaBalao.userData.peso.visible = false;
        const balanco = (reduzirMovimento || imediato)
          ? 0
          : Math.sin(tempoAnimacao * 2.6 + faseBase) * 0.1;
        malhaBalao.rotation.set(
          (reduzirMovimento || imediato) ? 0 : Math.cos(tempoAnimacao * 2.1 + faseBase) * 0.06,
          0,
          leque + balanco + rotacaoErro,
        );
      } else if (base) {
        if (malhaBalao.userData.peso) malhaBalao.userData.peso.visible = true;
        const t = tempoFixo !== null ? tempoFixo : tempoAnimacao;
        const estatico = reduzirMovimento || (imediato && tempoFixo === null);
        malhaBalao.position.set(
          base.x,
          (base.y ?? 0.18) + (estatico ? 0 : Math.sin(t * 1.6 + faseBase) * 0.12),
          base.z,
        );
        malhaBalao.rotation.set(
          0,
          0,
          (estatico ? 0 : Math.sin(t * 1.1 + faseBase) * 0.06) + rotacaoErro,
        );
      }
    }
  }

  function atualizarCasas(dt) {
    for (const [numero, info] of cidade.dinamicos.casas.entries()) {
      const base = basesCasas.get(numero);
      if (!base) continue;

      let rotPorta = base.portaRotY;
      let placaY = base.placaY;
      let escalaPlaca = 1;
      let placaX = base.placaX;

      const anim = animacoesCasa.get(numero);
      if (anim) {
        anim.tempo += dt;
        if (anim.tempo >= DURACAO_CASA) {
          animacoesCasa.delete(numero);
        } else {
          const aberturaMax = (80 * Math.PI) / 180;
          let fatorPorta = 0;
          if (anim.tempo < 0.35) {
            const k = anim.tempo / 0.35;
            fatorPorta = reduzirMovimento ? k : moleDeChegada(k);
          } else if (anim.tempo < 1.0) {
            fatorPorta = 1;
          } else {
            fatorPorta = 1 - (anim.tempo - 1.0) / 0.4;
          }
          rotPorta = base.portaRotY - aberturaMax * fatorPorta;

          if (anim.tempo < 0.9) {
            const pulo = puloFofinho(anim.tempo / 0.9, reduzirMovimento ? 0.3 : 1.0);
            placaY = base.placaY + pulo.altura;
            escalaPlaca = pulo.escalaY;
          }
        }
      }

      const erroCasa = animacoesErro.get(`casa:${numero}`);
      if (erroCasa) {
        erroCasa.tempo += dt;
        if (erroCasa.tempo >= DURACAO_ERRO) {
          animacoesErro.delete(`casa:${numero}`);
        } else if (!reduzirMovimento) {
          const k = erroCasa.tempo / DURACAO_ERRO;
          placaX = base.placaX + Math.sin(k * Math.PI * 6) * (1 - k) * 0.32;
        }
      }

      if (info.porta) info.porta.rotation.y = rotPorta;
      if (info.placa) {
        const sXZ = 1 / Math.sqrt(Math.max(0.2, escalaPlaca));
        info.placa.position.x = placaX;
        info.placa.position.y = placaY;
        info.placa.scale.set(1.5 * sXZ, 1.5 * escalaPlaca, 1);
      }
    }
  }

  function atualizarMarcador(estado, tempoFixo, imediato) {
    const { marcador } = cidade.dinamicos;
    const paradoSemMissao = tempoFixo !== null && (!estado.missoes || estado.missoes.length === 0);

    let alvo = null;
    if (paradoSemMissao) {
      alvo = mapa.baloes[0] ? { tipo: 'balao', x: mapa.baloes[0].x, z: mapa.baloes[0].z } : null;
    } else if (!estado.concluido && sobrevooTempo < 0) {
      alvo = alvoAtualDe(estado, mapa);
    }

    // P19, Etapa C2: no socorro, depois de chegar (maca na casa, entrega e consulta no
    // hospital), a seta não serve mais e caía, em perspectiva, em cima do paciente e da maca.
    const socorroChegou = (alvo?.tipo === 'casaDoSocorro' && estado.acao?.acao === 'maca')
      || (alvo?.tipo === 'hospital' && socorroTravaOCarro(estado));
    // Direção livre: na ação de 3 toques a câmera desce para o lado, e a seta verde do alvo (que
    // no trilho fica bem acima, vista do alto) ficava na frente do caminhão e da mangueira.
    const acaoNaCameraBaixa = estado.direcao === 'livre' && Boolean(estado.acao);
    if (!alvo || socorroChegou || acaoNaCameraBaixa) {
      marcador.visible = false;
      return;
    }
    marcador.visible = true;

    const t = tempoFixo !== null ? tempoFixo : tempoAnimacao;
    const estatico = reduzirMovimento || (imediato && tempoFixo === null);
    const ajuda = Boolean(estado.ajudaVisivel);
    const puloSeta = estatico ? 0 : Math.abs(Math.sin(t * (ajuda ? 4.2 : 3))) * (ajuda ? 0.65 : 0.5);
    const escalaAnel = estatico ? 1 : (ajuda ? 1.25 : 1) + (ajuda ? 0.2 : 0.12) * Math.sin(t * 4);

    if (estado.carro?.fase) {
      // Helicóptero (P20, Fase E): seta alta em cima do alvo (no telhado, no H, na água…), que
      // se vê de longe; some quando ele já está em cima.
      const pos = alvo.parada || alvo;
      const perto = Math.hypot((estado.carro.x ?? 0) - pos.x, (estado.carro.z ?? 0) - pos.z) < 7;
      if (perto) {
        marcador.visible = false;
        return;
      }
      marcador.position.set(pos.x, (alvo.y ?? 0.1) + 0.02, pos.z);
      marcador.userData.seta.position.y = 6 + puloSeta;
    } else if (alvo.tipo === 'bloco' && estado.blocos?.ativo) {
      // Estacionado no parque: a seta só aparece como ajuda, em cima do bloco certo.
      const peca = pecaPorBloco.get(alvo.numero);
      const dados = dadosBlocos.get(alvo.numero);
      if (!estado.ajudaVisivel || estado.blocos.pulo || !peca || !dados) {
        marcador.visible = false;
        return;
      }
      marcador.position.set(dados.x, peca.position.y + dados.altura + 0.01, dados.z);
      // Baixa: alta demais, a perspectiva a afasta do bloco na tela.
      marcador.userData.seta.position.y = 1.7 + puloSeta;
    } else if (['lanche', 'esconde', 'ninho', 'musica'].includes(alvo.tipo)) {
      if (!estado.ajudaVisivel) {
        marcador.visible = false;
        return;
      }
      marcador.position.set(alvo.x, alvo.y ?? 0.2, alvo.z);
      marcador.userData.seta.position.y = 1.5 + puloSeta;
    } else if (alvo.tipo === 'balao') {
      marcador.position.set(alvo.x, 0.2, alvo.z);
      marcador.userData.seta.position.y = 3.7 + puloSeta;
    } else if (alvo.tipo === 'alavanca' || alvo.tipo === 'chave') {
      // Sobre a peça, não sobre a rua: é nela que se toca (alavanca) ou que se pega (chave).
      marcador.position.set(alvo.x, 0.2, alvo.z);
      marcador.userData.seta.position.y = (alvo.tipo === 'chave' ? 3.1 : 2.9) + puloSeta;
    } else if (alvo.tipo === 'casa') {
      const missaoAtual = estado.missoes?.[estado.indiceMissao];
      const carroPos = cidade.dinamicos.carro?.position;
      const dist = carroPos
        ? Math.hypot(carroPos.x - alvo.parada.x, carroPos.z - alvo.parada.z)
        : 0;
      const altoFumaca = missaoAtual?.tipo === 'incendio' && dist > 40;
      marcador.position.set(alvo.parada.x, 0.09, alvo.parada.z);
      marcador.userData.seta.position.y = (altoFumaca ? 11.8 : 3.2) + puloSeta;
    } else if (alvo.tipo === 'bandido') {
      // O guaxinim (escala 1,4) chega a ~2,6 m com o pulinho: a seta a 3,2 m tampava a cabeça.
      marcador.position.set(alvo.parada.x, 0.09, alvo.parada.z);
      marcador.userData.seta.position.y = 4.4 + puloSeta;
    } else if (alvo.tipo === 'casaDoSocorro') {
      marcador.position.set(alvo.parada.x, 0.09, alvo.parada.z);
      marcador.userData.seta.position.y = 4.4 + puloSeta;
    } else if (alvo.tipo === 'hospital') {
      marcador.position.set(alvo.parada.x, 0.09, alvo.parada.z);
      marcador.userData.seta.position.y = 5.2 + puloSeta;
    } else if (alvo.tipo === 'combustivel') {
      marcador.position.set(alvo.parada.x, 0.09, alvo.parada.z);
      marcador.userData.seta.position.y = 4.9 + puloSeta;
    } else if (alvo.tipo === 'loja') {
      marcador.position.set(alvo.parada.x, 0.09, alvo.parada.z);
      marcador.userData.seta.position.y = 3.2 + puloSeta;
    } else if (alvo.tipo === 'ponto' || alvo.tipo === 'passageiro') {
      // O ponto sorteado chega com `tipo: 'passageiro'` (CANDIDATOS do sorteio). Seta baixa, na
      // rua: mais alta, a perspectiva a punha em cima do bichinho sentado no banco.
      marcador.position.set(alvo.parada.x, 0.09, alvo.parada.z);
      marcador.userData.seta.position.y = 0.45 + puloSeta * 0.35;
    } else if (alvo.tipo === 'estrelas') {
      // A estrela fica a 1,3 m: a 2,6 m a ponta da seta encostava nela.
      marcador.position.set(alvo.parada.x, 0.09, alvo.parada.z);
      marcador.userData.seta.position.y = 3.1 + puloSeta;
    } else if (alvo.tipo === 'lama' || alvo.tipo === 'lavaRapido') {
      marcador.position.set(alvo.parada.x, 0.09, alvo.parada.z);
      marcador.userData.seta.position.y = (alvo.tipo === 'lavaRapido' ? 4.4 : 2.1) + puloSeta;
    } else {
      marcador.position.set(alvo.parada.x, 0.09, alvo.parada.z);
      marcador.userData.seta.position.y = 3.6 + puloSeta;
    }

    const aneisLivres = estado.direcao === 'livre' ? aneisDaMissao(estado, mapa) : [];
    const temAnelNoAlvo = aneisLivres.some(a => a.certo);
    marcador.userData.anel.visible = !temAnelNoAlvo && !(estado.carro?.fase && alvo.tipo === 'heliponto');
    marcador.userData.anel.position.y = 0.02;
    marcador.userData.anel.scale.setScalar(escalaAnel);
  }

  function atualizarAneisLivres(estado, t, imediato) {
    if (estado.direcao !== 'livre' || sobrevooTempo >= 0) {
      anelCerto.visible = false;
      for (const a of aneisErrados) a.visible = false;
      return;
    }
    const lista = aneisDaMissao(estado, mapa);
    const certo = lista.find(a => a.certo) || null;
    const errados = lista.filter(a => !a.certo);
    garantirAneisErrados(errados.length);
    const estatico = reduzirMovimento || imediato;

    if (certo) {
      anelCerto.visible = true;
      anelCerto.position.set(certo.x, 0.08, certo.z);
      const pulso = estatico ? 1 : 1 + 0.06 * Math.sin(t * 4.2);
      anelCerto.scale.setScalar(certo.raio * pulso);
    } else {
      anelCerto.visible = false;
    }

    for (let i = 0; i < aneisErrados.length; i += 1) {
      const a = aneisErrados[i];
      if (i < errados.length) {
        a.visible = true;
        a.position.set(errados[i].x, 0.075, errados[i].z);
        a.scale.setScalar(errados[i].raio);
      } else {
        a.visible = false;
      }
    }
  }

  const ALTURA_SETA_GUIA_VEICULO = Object.freeze({
    carro: 2.45,
    policia: 2.55,
    bombeiros: 3.55,
    betoneira: 3.6,
    tanque: 3.45,
    ambulancia: 3.45,
    helicoptero: 3.4,
  });

  function atualizarSetaGuia(estado, pose, dt, t, imediato) {
    if (estado.direcao !== 'livre' || sobrevooTempo >= 0) {
      setaGuia.visible = false;
      setaGuiaEstavaVisivel = false;
      return;
    }
    const alvo = alvoAtualDe(estado, mapa);
    const guia = direcaoDaSetaGuia(estado, alvo, mapa);
    if (!guia.visivel) {
      setaGuia.visible = false;
      setaGuiaEstavaVisivel = false;
      return;
    }

    const altBase = ALTURA_SETA_GUIA_VEICULO[estado.veiculo || 'carro'] ?? 2.95;
    const flutuacao = (reduzirMovimento || imediato) ? 0 : Math.sin(t * 4) * 0.12;
    // No helicóptero, a seta fica acima da hélice (a câmera vem de cima).
    const yBase = estado.carro?.fase ? (estado.carro.y ?? 0) : mapa.carroInicial.y;
    setaGuia.position.set(pose.x, yBase + altBase + flutuacao, pose.z);

    if (imediato || !setaGuiaEstavaVisivel || dt <= 0) {
      anguloSetaGuia = guia.anguloMundo;
    } else {
      const diff = diferencaAngular(anguloSetaGuia, guia.anguloMundo);
      anguloSetaGuia += diff * Math.min(1, dt * 10);
    }
    setaGuia.rotation.y = anguloSetaGuia;
    setaGuia.visible = true;
    setaGuiaEstavaVisivel = true;
  }

  function atualizarTrilha(estado) {
    // O helicóptero voa reto: a trilha de luzinhas no chão não ajuda (fica a seta e o anel do H).
    if (!estado.ajudaVisivel || estado.concluido || sobrevooTempo >= 0 || estado.carro?.fase) {
      trilha.visible = false;
      trilha.count = 0;
      return;
    }

    const rota = rotaAteAlvo(estado, mapa);
    if (!rota || rota.pontos.length < 2) {
      trilha.visible = false;
      trilha.count = 0;
      return;
    }

    if (estado.direcao === 'livre') {
      const pontos = pontosDaTrilhaDeLuzinhas(rota, { alcanceMaximo: 30 });
      for (let i = 0; i < pontos.length; i += 1) {
        const pt = pontos[i];
        eulerSeta.set(0, pt.angulo, 0);
        quatSeta.setFromEuler(eulerSeta);
        posSeta.set(pt.x, 0.095, pt.z);
        const pulso = reduzirMovimento
          ? 1
          : 0.92 + 0.14 * Math.sin(tempoAnimacao * 4 - i * 0.55);
        escalaSeta.setScalar(pulso);
        matrizSeta.compose(posSeta, quatSeta, escalaSeta);
        trilha.setMatrixAt(i, matrizSeta);
      }
      trilha.count = pontos.length;
      trilha.visible = pontos.length > 0;
      if (pontos.length > 0) trilha.instanceMatrix.needsUpdate = true;
      return;
    }

    const passo = 2.4;
    let contador = 0;
    let acumulado = 1.6;
    let totalComprimento = 0;
    for (let i = 0; i < rota.pontos.length - 1; i += 1) {
      const a = rota.pontos[i];
      const b = rota.pontos[i + 1];
      totalComprimento += Math.hypot(b.x - a.x, b.z - a.z);
    }
    const limiteFim = Math.max(0, totalComprimento - 1.0);
    let percorrido = 0;

    for (let i = 0; i < rota.pontos.length - 1 && contador < 64; i += 1) {
      const a = rota.pontos[i];
      const b = rota.pontos[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const comp = Math.hypot(dx, dz);
      if (comp < 1e-4) continue;

      const angulo = Math.atan2(dx, dz);
      eulerSeta.set(0, angulo, 0);
      quatSeta.setFromEuler(eulerSeta);

      while (acumulado <= percorrido + comp && acumulado <= limiteFim && contador < 64) {
        const local = (acumulado - percorrido) / comp;
        posSeta.set(a.x + dx * local, 0.095, a.z + dz * local);
        const pulso = reduzirMovimento
          ? 1
          : 0.92 + 0.14 * Math.sin(tempoAnimacao * 4 - contador * 0.55);
        escalaSeta.setScalar(pulso);
        matrizSeta.compose(posSeta, quatSeta, escalaSeta);
        trilha.setMatrixAt(contador, matrizSeta);
        contador += 1;
        acumulado += passo;
      }
      percorrido += comp;
    }

    trilha.count = contador;
    trilha.visible = contador > 0;
    if (contador > 0) trilha.instanceMatrix.needsUpdate = true;
  }

  function atualizarSemaforo(estado) {
    const cor = estado.semaforo?.cor || 'verde';
    if (cor !== corAcesa) {
      acenderSemaforo(pecaSemaforo, cor);
      corAcesa = cor;
    }
  }

  /** Quanto a ponte está baixa (0 = levantada, 1 = na rua), com o quique na descida. */
  function fatorDaPonte(ponte) {
    if (!ponte) return 1;
    // Passeio livre: subindo de novo, sem quique (o progresso vai de 1 a 0).
    if (ponte.subindo) return suavizarCubico(limitar01(ponte.progresso));
    if (ponte.descendo) {
      const t = limitar01(ponte.progresso);
      if (reduzirMovimento) return suavizarCubico(t);
      const k = moleDeChegada(t);
      return k > 1 ? 1 + (k - 1) * QUIQUE_PONTE : k;
    }
    return ponte.baixa ? 1 : limitar01(ponte.progresso);
  }

  function atualizarPonteEAlavanca(estado, dt, t) {
    const ponte = estado.ponte;
    pecaPonte.userData.tabuleiro.rotation.x = GIRO_PONTE * (1 - fatorDaPonte(ponte));

    // O braço vira logo no começo (é ele que “solta” a ponte).
    const tBraco = ponte?.descendo
      ? suavizarCubico(limitar01(ponte.progresso / 0.25))
      : (!ponte || ponte.baixa ? 1 : limitar01(ponte.progresso));
    let tremida = 0;
    if (naoAlavancaTempo >= 0) {
      naoAlavancaTempo += dt;
      if (naoAlavancaTempo >= DURACAO_NAO_ALAVANCA) naoAlavancaTempo = -1;
      else if (!reduzirMovimento) {
        const k = naoAlavancaTempo / DURACAO_NAO_ALAVANCA;
        tremida = Math.sin(k * Math.PI * 6) * (1 - k) * 0.12;
      }
    }
    alavanca.userData.braco.rotation.z = 0.7 - 1.4 * tBraco + tremida;

    // Brilho leve: com o mouse em cima ou piscando quando a ajuda está ligada.
    const ativa = alavancaAtiva(estado, mapa);
    let brilho = 0;
    if (ativa && destaque === 'alavanca') brilho = 0.55;
    else if (ativa && estado.ajudaVisivel) brilho = reduzirMovimento ? 0.35 : 0.2 + 0.2 * (1 + Math.sin(t * 5));
    for (const mat of materiaisBraco) {
      if (mat.emissiveIntensity !== brilho || mat.emissive.getHex() !== 0xff4b3e) {
        mat.emissive.setHex(0xff4b3e);
        mat.emissiveIntensity = brilho;
      }
    }
  }

  function atualizarPortao(estado) {
    const portao = estado.portao;
    let tFolhas;
    let alturaCadeado = 0;
    let cadeadoVisivel;
    if (portao?.abrindo) {
      const p = limitar01(portao.progresso);
      // Primeiro o cadeado pula e some; depois as folhas giram com a mola.
      const tCadeado = p / 0.3;
      cadeadoVisivel = tCadeado < 1;
      if (cadeadoVisivel) alturaCadeado = puloFofinho(tCadeado, reduzirMovimento ? 0.2 : 0.7).altura;
      const tGiro = limitar01((p - 0.25) / 0.75);
      tFolhas = reduzirMovimento ? suavizarCubico(tGiro) : moleDeChegada(tGiro);
    } else {
      tFolhas = !portao || portao.aberto ? 1 : limitar01(portao.progresso);
      cadeadoVisivel = tFolhas < 0.05;
    }
    for (const { dobradica, lado } of pecaPortao.userData.folhas) {
      dobradica.rotation.y = lado * GIRO_PORTAO * tFolhas;
    }
    cadeado.visible = cadeadoVisivel;
    cadeado.position.y = baseCadeadoY + alturaCadeado;
  }

  function atualizarChave(estado, dt, t, carro) {
    const portao = estado.portao || { aberto: true, comChave: false };
    const naRua = !portao.aberto && !portao.comChave && !portao.abrindo;
    const comCarro = Boolean(portao.comChave && !portao.aberto);

    if (comCarro && !chaveComCarro) {
      // Acabou de pegar: voa da rua até o carro.
      vooChave = {
        tempo: 0,
        deX: pecaChave.position.x,
        deY: pecaChave.position.y,
        deZ: pecaChave.position.z,
      };
    }
    chaveComCarro = comCarro;

    if (naRua) {
      pecaChave.visible = true;
      const flutua = reduzirMovimento ? 0 : Math.sin(t * 2) * 0.15;
      pecaChave.position.set(mapa.chave.x, mapa.chave.y + flutua, mapa.chave.z);
      pecaChave.rotation.set(0, reduzirMovimento ? 0 : t * 1.8, 0);
      return;
    }
    if (!comCarro) {
      pecaChave.visible = false;
      vooChave = null;
      return;
    }

    pecaChave.visible = true;
    // Gira em volta do carro, acima do teto.
    const angulo = reduzirMovimento ? Math.PI / 4 : t * 2.4;
    let x = carro.position.x + Math.cos(angulo) * 1.4;
    let y = carro.position.y + 2.1 + (reduzirMovimento ? 0 : Math.sin(t * 3) * 0.1);
    let z = carro.position.z + Math.sin(angulo) * 1.4;

    if (portao.abrindo) {
      // No portão a chave voa até o cadeado e some junto com ele.
      const k = suavizarCubico(limitar01(portao.progresso) / 0.25);
      cadeado.getWorldPosition(posCadeado);
      x = THREE.MathUtils.lerp(x, posCadeado.x, k);
      y = THREE.MathUtils.lerp(y, posCadeado.y, k);
      z = THREE.MathUtils.lerp(z, posCadeado.z, k);
      pecaChave.visible = k < 1;
    } else if (vooChave) {
      vooChave.tempo += dt;
      const k = suavizarCubico(vooChave.tempo / (reduzirMovimento ? 0.25 : DURACAO_VOO_CHAVE));
      const arco = Math.sin(Math.PI * k) * (reduzirMovimento ? 0.3 : 1.4);
      x = THREE.MathUtils.lerp(vooChave.deX, x, k);
      y = THREE.MathUtils.lerp(vooChave.deY, y, k) + arco;
      z = THREE.MathUtils.lerp(vooChave.deZ, z, k);
      if (k >= 1) vooChave = null;
    }
    pecaChave.position.set(x, y, z);
    pecaChave.rotation.set(0, reduzirMovimento ? 0 : t * 4, 0);
  }

  /** Onde o dino fica de pé no bloco (0 = no chão da estação). */
  function topoDoBloco(numero, estacao = 'pulos') {
    const dados = dadosBlocos.get(numero);
    const peca = pecaPorBloco.get(numero);
    if (!numero || !dados || !peca) {
      const est = mapa.parqueDoDino?.estacoes?.[estacao];
      if (est?.dino) return { x: est.dino.x, y: 0.2, z: est.dino.z };
      return { x: mapa.dinoInicial.x, y: mapa.dinoInicial.y, z: mapa.dinoInicial.z };
    }
    return { x: dados.x, y: peca.position.y + dados.altura, z: dados.z };
  }

  function atualizarBlocosEDino(estado, dt, t, imediato) {
    const blocos = estado.blocos || {};
    const tocaveis = blocosTocaveis(estado, mapa);
    const estacao = estacaoDaBrincadeira(estado);

    for (const [numero, peca] of pecaPorBloco) {
      let afundou = 0;
      const anim = afundamentos.get(numero);
      if (anim) {
        anim.tempo += dt;
        const k = anim.tempo / DURACAO_AFUNDAR;
        if (k >= 1) afundamentos.delete(numero);
        else afundou = -AFUNDAR_BLOCO * Math.exp(-5 * k) * Math.cos(k * Math.PI * 3) * (reduzirMovimento ? 0.5 : 1);
      }
      peca.position.y = baseYBloco.get(numero) + afundou;

      // Brilho: mouse em cima (quando tocável), nota musical acesa ou bloco certo na ajuda.
      let brilho = 0;
      if (tocaveis && destaque === `bloco-${numero}`) brilho = 0.45;
      else if (estado.brincadeira?.nome === 'musica' && estado.brincadeira?.blocoAceso?.bloco === numero) {
        brilho = 0.55;
      } else if (
        blocos.ativo
        && estado.ajudaVisivel
        && !blocos.pulo
        && (estado.brincadeira?.nome !== 'musica' || estado.brincadeira?.fase === 'repetindo')
        && numero === blocos.proximo
      ) {
        brilho = reduzirMovimento ? 0.4 : 0.2 + 0.2 * (1 + Math.sin(t * 5));
      }
      const mat = materialDoBloco.get(numero);
      if (mat && mat.emissiveIntensity !== brilho) {
        mat.emissive.copy(mat.color);
        mat.emissiveIntensity = brilho;
      }
    }

    if (imediato) {
      dinoEstacaoAtual = estacao;
      caminhadaDino = null;
    } else if (estacao !== dinoEstacaoAtual && !blocos.pulo) {
      const origemAtual = caminhadaDino
        ? { x: dino.position.x, z: dino.position.z }
        : null;
      const rota = rotaDoDinoNoParque(dinoEstacaoAtual, estacao, mapa);
      if (origemAtual) rota[0] = origemAtual;
      // Mesmo tempo que o jogo espera (duracaoCaminhadaDino): rota longa = o dino corre.
      const duracao = Math.max(0.3, duracaoCaminhadaDino(dinoEstacaoAtual, estacao, mapa));
      const velocidade = Math.max(1.5, comprimentoDaRota(rota) / duracao);
      dinoEstacaoAtual = estacao;
      caminhadaDino = rota.length >= 2
        ? { pontos: rota, segIndice: 0, sNoSeg: 0, distTotal: 0, velocidade }
        : null;
    }

    let poseDino;
    let passoPerna = 0;
    if (caminhadaDino) {
      const c = caminhadaDino;
      if (dt > 0) {
        let avanco = dt * c.velocidade;
        while (avanco > 0 && c.segIndice < c.pontos.length - 1) {
          const p0 = c.pontos[c.segIndice];
          const p1 = c.pontos[c.segIndice + 1];
          const comp = Math.hypot(p1.x - p0.x, p1.z - p0.z);
          if (comp < 1e-4) {
            c.segIndice += 1;
            c.sNoSeg = 0;
            continue;
          }
          const resta = comp - c.sNoSeg;
          if (avanco >= resta) {
            avanco -= resta;
            c.distTotal += resta;
            c.segIndice += 1;
            c.sNoSeg = 0;
          } else {
            c.sNoSeg += avanco;
            c.distTotal += avanco;
            avanco = 0;
          }
        }
      }
      if (c.segIndice >= c.pontos.length - 1) {
        caminhadaDino = null;
        poseDino = calcularPoseDino({
          parado: true,
          para: topoDoBloco(blocos.emCima || 0, estacao),
          estacao,
          tempo: t,
          reduzirMovimento,
          imediato,
        });
      } else {
        const p0 = c.pontos[c.segIndice];
        const p1 = c.pontos[c.segIndice + 1];
        const comp = Math.hypot(p1.x - p0.x, p1.z - p0.z) || 1;
        const f = Math.min(1, c.sNoSeg / comp);
        const x = THREE.MathUtils.lerp(p0.x, p1.x, f);
        const z = THREE.MathUtils.lerp(p0.z, p1.z, f);
        // Andando (1,5 m/s): pulinhos de 0,25 m. Correndo: o mesmo ritmo, pulos mais compridos e altos.
        const fatorCorrida = c.velocidade / 1.5;
        const passada = c.distTotal / fatorCorrida;
        const pulinho = reduzirMovimento ? 0 : Math.abs(Math.sin(passada * 4)) * 0.25 * Math.min(2, Math.sqrt(fatorCorrida));
        passoPerna = reduzirMovimento ? 0 : Math.sin(passada * 6) * 0.48;
        const basePose = calcularPoseDino({ parado: true, para: { x, y: 0.2, z }, estacao, tempo: t, reduzirMovimento, imediato });
        poseDino = {
          ...basePose,
          x,
          y: 0.2 + pulinho,
          z,
          alturaSalto: pulinho,
          rotacaoY: Math.atan2(-(p1.x - p0.x), -(p1.z - p0.z)),
        };
      }
    } else {
      const pulo = blocos.pulo;
      poseDino = pulo
        ? calcularPoseDino({
          parado: false,
          de: topoDoBloco(pulo.de, estacao),
          para: topoDoBloco(pulo.para, estacao),
          tPulo: limitar01(pulo.tempo / pulo.duracao),
          festa: Boolean(pulo.festa),
          estacao,
          tempo: t,
          reduzirMovimento,
          imediato,
          alturaPulo: ALTURA_PULO_DINO,
          alturaFesta: ALTURA_FESTA_DINO,
        })
        : calcularPoseDino({
          parado: true,
          para: topoDoBloco(blocos.emCima || 0, estacao),
          estacao,
          tempo: t,
          reduzirMovimento,
          imediato,
        });
    }

    rotacaoDino = (imediato || dt <= 0)
      ? poseDino.rotacaoY
      : rotacaoDino + diferencaAngular(rotacaoDino, poseDino.rotacaoY) * (1 - Math.exp(-14 * dt));
    let nao = 0;
    if (naoDinoTempo >= 0) {
      naoDinoTempo += dt;
      if (naoDinoTempo >= DURACAO_NAO_DINO) naoDinoTempo = -1;
      else if (!reduzirMovimento) {
        const k = naoDinoTempo / DURACAO_NAO_DINO;
        nao = Math.sin(k * Math.PI * 6) * (1 - k) * 0.45;
      }
    }

    dino.position.set(poseDino.x, poseDino.y, poseDino.z);
    dino.rotation.y = rotacaoDino + nao;
    aplicarEscalaCorpo(dino.userData.corpo, poseDino.escalaY);
    let bocaDino = poseDino.boca;
    let inclinacaoCabeca = 0;
    let giroCabecaY = 0;
    let raboRotY = poseDino.raboY;
    if (estado.brincadeira?.nome === 'lanche' && !caminhadaDino) {
      const anim = estado.brincadeira.animacao;
      if (anim?.fase === 'boca') {
        bocaDino = 1;
        inclinacaoCabeca = 0.28;
      } else if (anim?.fase === 'mastigando') {
        const km = limitar01(anim.tempo / anim.duracao);
        bocaDino = 0.5 * (1 + Math.sin(km * Math.PI * 6 - Math.PI / 2));
        if (!reduzirMovimento) raboRotY = Math.sin(t * 14) * 0.35;
      } else if (imediato && !anim) {
        bocaDino = 1;
        inclinacaoCabeca = 0.25;
      }
    } else if (estado.brincadeira?.nome === 'ninho' && estado.brincadeira?.ativo && !caminhadaDino) {
      const bNinho = estado.brincadeira;
      const baseNinho = mapa.parqueDoDino?.estacoes?.ninho?.dino || { x: 15.4, z: 29.6, rotacaoY: 0.5 };
      if (bNinho.fase === 'levando') {
        const alvoNinho = mapa.parqueDoDino?.estacoes?.ninho?.ninhos?.find(n => n.id === bNinho.levandoNinhoId);
        if (alvoNinho) {
          const kl = limitar01(bNinho.tempoFase / 0.9);
          const ida = kl < 0.45;
          const seg = ida ? kl / 0.45 : (kl - 0.45) / 0.55;
          const destX = alvoNinho.x;
          const destZ = alvoNinho.z - 1.5;
          const x = ida ? THREE.MathUtils.lerp(baseNinho.x, destX, seg) : THREE.MathUtils.lerp(destX, baseNinho.x, seg);
          const z = ida ? THREE.MathUtils.lerp(baseNinho.z, destZ, seg) : THREE.MathUtils.lerp(destZ, baseNinho.z, seg);
          const dx = ida ? destX - baseNinho.x : baseNinho.x - destX;
          const dz = ida ? destZ - baseNinho.z : baseNinho.z - destZ;
          const pulinho = reduzirMovimento ? 0 : Math.abs(Math.sin(kl * Math.PI * 5)) * 0.2;
          passoPerna = reduzirMovimento ? 0 : Math.sin(kl * Math.PI * 7) * 0.48;
          dino.position.set(x, 0.2 + pulinho, z);
          rotacaoDino = Math.atan2(-dx, -dz);
          dino.rotation.y = rotacaoDino;
        }
      } else if (bNinho.erroNinho && !reduzirMovimento) {
        const ke = limitar01(bNinho.erroNinho.tempo / bNinho.erroNinho.duracao);
        giroCabecaY = Math.sin(ke * Math.PI * 6) * (1 - ke) * 0.45;
      } else if (bNinho.fase === 'chocando' && !reduzirMovimento) {
        bocaDino = bNinho.tempoFase >= INSTANTE_CASCA_ABRE ? 1 : 0.2;
        raboRotY = Math.sin(t * 10) * 0.3;
      }
    } else if (
      estado.brincadeira?.nome === 'esconde' && !caminhadaDino
      && (estado.brincadeira?.ativo || (estado.intervaloParque?.fase === 'festa' && estado.brincadeira?.concluida))
    ) {
      const bEsc = estado.brincadeira;
      // Só o que o desenho já trocou no escuro (null = o dino ainda está de pé na estação).
      const escId = bEsc.visualEsconderijoId;
      const esc = mapa.parqueDoDino?.estacoes?.esconde?.esconderijos?.find(item => item.id === escId);
      if (esc) {
        // Na árvore a copa tampa muito: o dino fica mais à direita da tela (−x), com o rabo para fora.
        const naArvore = esc.tipo === 'arvore';
        const escondidoX = esc.x - (naArvore ? 1.5 : 0.6);
        const escondidoZ = esc.z + (naArvore ? 0.6 : 1.15);
        // Achou, fim (festa do modo Parque) ou o começo do escuro da rodada seguinte: de pé na frente.
        const aMostra = bEsc.fase === 'achou' || bEsc.fase === 'fim'
          || (bEsc.fase === 'escondendo' && !bEsc.trocouPosicao);
        if (aMostra) {
          const ka = bEsc.fase === 'achou' ? limitar01(bEsc.tempoFase / 1.2) : 1;
          const salto = Math.sin(Math.PI * ka) * 1.4;
          const frenteZ = esc.z - (naArvore ? 2.4 : 1.5);
          dino.position.set(
            THREE.MathUtils.lerp(escondidoX, esc.x, Math.min(1, ka * 1.3)),
            0.2 + salto,
            THREE.MathUtils.lerp(escondidoZ, frenteZ, Math.min(1, ka * 1.3)),
          );
          rotacaoDino = ROTACAO_DINO_ESTACAO.esconde ?? 0.2;
          dino.rotation.y = rotacaoDino;
          dino.userData.corpo?.scale.set(1, 1, 1);
          bocaDino = bEsc.fase === 'escondendo' ? poseDino.boca : 1;
          if (!reduzirMovimento) raboRotY = Math.sin(t * 12) * 0.32;
        } else {
          // Agachado atrás do esconderijo, virado para o leste: o rabo sai pela direita da tela (−x).
          dino.position.set(escondidoX, 0.2, escondidoZ);
          rotacaoDino = -Math.PI / 2 - 0.3;
          dino.rotation.y = rotacaoDino;
          dino.userData.corpo?.scale.set(1, 0.62, 1);
          const ajudaRabo = Boolean(bEsc.raboForte || estado.ajudaVisivel);
          if (!reduzirMovimento && !imediato) {
            raboRotY = ajudaRabo ? Math.sin(t * 10) * 0.45 : Math.sin(t * 3.2) * 0.16;
          } else {
            raboRotY = ajudaRabo ? 0.35 : 0.12;
          }
        }
      }
    }
    abrirBocaDoDino(dino, bocaDino);
    if (dino.userData.cabeca) {
      dino.userData.cabeca.rotation.x = inclinacaoCabeca;
      dino.userData.cabeca.rotation.y = giroCabecaY;
    }
    const erguerBracos = estado.brincadeira?.nome === 'musica' && estado.brincadeira?.ativo
      && (imediato || Boolean(estado.brincadeira?.blocoAceso));
    for (let i = 0; i < bracosDino.length; i += 1) {
      bracosDino[i].rotation.x = erguerBracos ? (-1.1 + i * 0.3) : 0;
    }
    if (raboDino) raboDino.rotation.y = raboRotY;
    if (pesDino[0]) pesDino[0].rotation.x = passoPerna;
    if (pesDino[1]) pesDino[1].rotation.x = -passoPerna;
    if (contatoDino) contatoDino.position.y = 0.02 - poseDino.alturaSalto;

    // Pisca a cada 3 s por 0,16 s (no Dino 2.0 o pivô dos olhos já fica no centro deles).
    if (olhosDino) {
      olhosDino.scale.y = poseDino.olhoScaleY;
    }
  }

  const projecaoTmp = new THREE.Vector3();
  /**
   * Onde o ponto (x, y, z) da cidade cai na tela, de −1 a 1 (y para cima). `atras` = está atrás
   * da câmera (aí x e y vêm espelhados para continuarem apontando para o lado certo).
   */
  function projetarNaTela(x, y, z) {
    projecaoTmp.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
    const atras = projecaoTmp.z > 0;
    projecaoTmp.set(x, y, z).project(camera);
    return {
      x: atras ? -projecaoTmp.x : projecaoTmp.x,
      y: atras ? -projecaoTmp.y : projecaoTmp.y,
      atras,
    };
  }

  /** Qual alvo tocável está sob o ponto da tela (coordenadas de −1 a 1), ou null. */
  function alvoNoPonto(ndcX, ndcY) {
    pontoTela.set(ndcX, ndcY);
    raycaster.setFromCamera(pontoTela, camera);
    const { ray } = raycaster;
    // Esferas invisíveis maiores que as peças; vale a que o raio passa mais perto do centro.
    let melhor = null;
    let melhorDistancia = Infinity;
    alavanca.getWorldPosition(centroAlavanca);
    centroAlavanca.y += ALTURA_TOQUE_ALAVANCA;
    esferaToque.set(centroAlavanca, RAIO_TOQUE_ALAVANCA);
    if (ray.intersectsSphere(esferaToque)) {
      melhor = 'alavanca';
      melhorDistancia = ray.distanceSqToPoint(centroAlavanca) / (RAIO_TOQUE_ALAVANCA ** 2);
    }
    for (const [numero, peca] of pecaPorBloco) {
      const dados = dadosBlocos.get(numero);
      centroBloco.set(dados.x, peca.position.y + dados.altura / 2, dados.z);
      esferaToque.set(centroBloco, RAIO_TOQUE_BLOCO);
      if (!ray.intersectsSphere(esferaToque)) continue;
      const distancia = ray.distanceSqToPoint(centroBloco) / (RAIO_TOQUE_BLOCO ** 2);
      if (distancia < melhorDistancia) {
        melhor = `bloco-${numero}`;
        melhorDistancia = distancia;
      }
    }
    if (lancheVisual) {
      for (const [id, entry] of lancheVisual.frutas.entries()) {
        if (!entry.malha.visible) continue;
        esferaToque.set(entry.malha.position, 1.2);
        if (!ray.intersectsSphere(esferaToque)) continue;
        const distancia = ray.distanceSqToPoint(entry.malha.position) / (1.2 ** 2);
        if (distancia < melhorDistancia) {
          melhor = id;
          melhorDistancia = distancia;
        }
      }
    }
    if (escondeAtivo) {
      for (const esc of mapa.parqueDoDino?.estacoes?.esconde?.esconderijos || []) {
        posAlvoTmp.set(esc.x, 1.2, esc.z);
        esferaToque.set(posAlvoTmp, 1.6);
        if (!ray.intersectsSphere(esferaToque)) continue;
        const distancia = ray.distanceSqToPoint(posAlvoTmp) / (1.6 ** 2);
        if (distancia < melhorDistancia) {
          melhor = esc.id;
          melhorDistancia = distancia;
        }
      }
    }
    if (ninhoAtivo) {
      for (const n of mapa.parqueDoDino?.estacoes?.ninho?.ninhos || []) {
        posAlvoTmp.set(n.x, 0.65, n.z);
        esferaToque.set(posAlvoTmp, 1.25);
        if (!ray.intersectsSphere(esferaToque)) continue;
        const distancia = ray.distanceSqToPoint(posAlvoTmp) / (1.25 ** 2);
        if (distancia < melhorDistancia) {
          melhor = n.id;
          melhorDistancia = distancia;
        }
      }
    }
    return melhor;
  }

  function definirDestaque(id) {
    destaque = id || null;
  }

  function dispararAlavancaSemEfeito() {
    naoAlavancaTempo = 0;
  }

  function atualizarGaragem(dt, carro, pose) {
    if (garagemTempo < 0) {
      if (portaGaragem) {
        portaGaragem.scale.x = baseGaragemScaleX;
        portaGaragem.position.y = baseGaragemY;
      }
      return false;
    }

    garagemTempo += dt;
    const progressoPorta = Math.min(1, garagemTempo / 0.8);
    const kPorta = suavizarCubico(progressoPorta);
    if (portaGaragem) {
      const escala = THREE.MathUtils.lerp(baseGaragemScaleX, 0.12, kPorta);
      portaGaragem.scale.x = escala;
      portaGaragem.position.y = baseGaragemY + 1.4 * (1 - escala);
    }

    const progressoCarro = Math.max(0, Math.min(1, (garagemTempo - 0.45) / 1.3));
    const kCarro = suavizarCubico(progressoCarro);
    const alvoZ = mapa.garagem.z + 1.5;
    const zAtual = THREE.MathUtils.lerp(pose.z, alvoZ, kCarro);
    // Entra pelo meio da porta da garagem, não pelo meio da casa.
    const xAtual = THREE.MathUtils.lerp(pose.x, mapa.garagem.portaX ?? mapa.garagem.x, kCarro);
    const deltaZ = zAtual - pose.z;

    carro.position.set(xAtual, mapa.carroInicial.y, zAtual);
    carro.rotation.y = Math.PI;
    const anguloRoda = -((pose.distanciaTotal || 0) + Math.abs(deltaZ)) / ((carro.userData.raioRoda || 0.3) * 1.2 || RAIO_RODA_BASE);
    for (const roda of carro.userData.rodas) {
      roda.rotation.x = anguloRoda;
    }
    return true;
  }

  function iniciarSobrevoo() {
    sobrevooTempo = (reduzirMovimento || vista !== 'jogo') ? -1 : 0;
  }

  function pularSobrevoo() {
    sobrevooTempo = -1;
  }

  function estaEmSobrevoo() {
    return sobrevooTempo >= 0;
  }

  function dispararPulo() {
    puloTempo = 0;
  }

  function dispararSemRua() {
    balancoTempo = 0;
  }

  function dispararBoing() {
    boingTempo = 0;
  }

  function definirModoCamera(modo) {
    modoCamera = modo === 'alto' ? 'alto' : 'atras';
    if (modoCamera === 'atras') estadoCamSeguir = null;
    else focoAtual = null;
    return modoCamera;
  }

  function obterModoCamera() {
    return modoCamera;
  }

  function dispararPegarBalao(cor) {
    const malhaBalao = cidade.dinamicos.baloes.get(cor);
    if (!malhaBalao) return;
    voosBalao.set(cor, {
      tempo: 0,
      deX: malhaBalao.position.x,
      deY: malhaBalao.position.y,
      deZ: malhaBalao.position.z,
    });
  }

  function dispararChegouCasa(numero) {
    animacoesCasa.set(numero, { tempo: 0 });
  }

  function dispararPegarItem(item, lojaId, vagaIndice = null) {
    if (lojaId) animacoesLoja.set(lojaId, { tempo: 0 });
    const lojaInfo = cidade.dinamicos.lojas?.get(lojaId);
    const d = lojaInfo?.dados;
    if (!item || !d) return;
    const malhaItem = criarItem(item);
    malhaItem.scale.setScalar(ESCALA_ITEM_NO_CARRO * 1.2);
    const dirZ = Math.cos(d.rotacaoY || 0) >= 0 ? 1 : -1;
    const deX = d.x;
    const deY = 1.2;
    const deZ = d.z + dirZ * 0.4;
    malhaItem.position.set(deX, deY, deZ);
    grupoMissoes.add(malhaItem);
    const indiceVaga = vagaIndice !== null
      ? vagaIndice
      : Math.max(0, Math.min(1, itensNoBagageiro.length));
    voosItens.push({
      tipo: item,
      malha: malhaItem,
      vagaIndice: indiceVaga,
      tempo: 0,
      duracao: reduzirMovimento ? 0.25 : 0.6,
      deX,
      deY,
      deZ,
    });
  }

  function dispararEntregarItem(item, numeroCasa) {
    if (!item || !numeroCasa) return;
    dispararChegouCasa(numeroCasa);
    const casa = casasPorNumero.get(numeroCasa);
    const carro = cidade.dinamicos.carro;
    if (!casa || !carro?.userData?.corpo) return;
    const vagas = carro.userData.acessorios?.userData?.vagas;
    carro.updateMatrixWorld(true);
    vagaMundoTmp.copy(vagas?.[0] || new THREE.Vector3(0, 1.5, 0.48));
    carro.userData.corpo.localToWorld(vagaMundoTmp);

    const malhaItem = criarItem(item);
    malhaItem.scale.setScalar(ESCALA_ITEM_NO_CARRO * 1.2);
    malhaItem.position.copy(vagaMundoTmp);
    grupoMissoes.add(malhaItem);

    const dirZ = Math.abs(casa.rotacaoY) > 1 ? -1 : 1;
    voosEntrega.push({
      malha: malhaItem,
      tempo: 0,
      duracao: reduzirMovimento ? 0.25 : 0.6,
      deX: vagaMundoTmp.x,
      deY: vagaMundoTmp.y,
      deZ: vagaMundoTmp.z,
      paraX: casa.x - casa.largura * 0.18,
      paraY: 1.0,
      paraZ: casa.z + dirZ * 0.35,
    });
  }

  function dispararPassageiroEntrou(bicho, pontoId) {
    const pontoInfo = pontoId ? cidade.dinamicos.pontos?.get(pontoId) : null;
    if (!bicho || !pontoInfo) return;
    if (vooPassageiro) {
      grupoMissoes.remove(vooPassageiro.malha);
      descartarObjeto3D(vooPassageiro.malha);
    }
    const malha = criarBichinho(bicho);
    malha.scale.setScalar(0.85);
    malha.position.copy(pontoInfo.assentoMundo);
    malha.rotation.y = (pontoInfo.dados?.rotacaoY ?? Math.PI) - Math.PI;
    grupoMissoes.add(malha);
    vooPassageiro = {
      malha,
      tempo: 0,
      duracao: reduzirMovimento ? 0.25 : 0.6,
      deX: pontoInfo.assentoMundo.x,
      deY: pontoInfo.assentoMundo.y,
      deZ: pontoInfo.assentoMundo.z,
    };
  }

  function dispararEstrelaPega(x, z) {
    if (x === undefined || z === undefined) return;
    const grupo = criarEstrela();
    if (grupo.userData?.sombra) grupo.userData.sombra.visible = false;
    grupo.position.set(x, 1.3, z);
    grupoMissoes.add(grupo);
    estrelasSaindo.push({
      grupo,
      tempo: 0,
      duracao: reduzirMovimento ? 0.25 : 0.5,
      x,
      z,
    });
  }

  function dispararRespingoLama(x, z) {
    if (x === undefined || z === undefined) return;
    if (respingosLama) {
      grupoMissoes.remove(respingosLama.malha);
      descartarObjeto3D(respingosLama.malha);
      respingosLama = null;
    }
    const qtd = 14;
    const mat = new THREE.MeshStandardMaterial({ color: COR_NOVA.lama, roughness: 0.35 });
    mat.userData.proprio = true;
    const malha = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), mat, qtd);
    malha.frustumCulled = false;
    grupoMissoes.add(malha);
    const particulas = Array.from({ length: qtd }, (_, i) => {
      const ang = (i / qtd) * Math.PI * 2;
      const spd = 2.2 + (i % 3) * 0.8;
      return { vx: Math.cos(ang) * spd, vy: 2.8 + (i % 4) * 0.45, vz: Math.sin(ang) * spd };
    });
    respingosLama = {
      malha,
      tempo: 0,
      duracao: reduzirMovimento ? 0.2 : 0.4,
      origemX: x,
      origemZ: z,
      particulas,
    };
  }

  function dispararBrilhoCarro() {
    brilhoCarroTempo = 0;
  }

  function dispararPassageiroDesceu(bicho, lojaId) {
    if (lojaId) animacoesLoja.set(lojaId, { tempo: 0 });
    const lojaInfo = lojaId ? cidade.dinamicos.lojas?.get(lojaId) : null;
    const d = lojaInfo?.dados;
    const carro = cidade.dinamicos.carro;
    if (!bicho || !d || !carro?.userData?.corpo) return;
    const assento = carro.userData.acessorios?.userData?.assentoPassageiro || new THREE.Vector3(0, 0.66, -0.12);
    carro.updateMatrixWorld(true);
    assentoMundoTmp.copy(assento);
    carro.userData.corpo.localToWorld(assentoMundoTmp);

    const malha = criarBichinho(bicho);
    malha.scale.setScalar(0.85);
    malha.position.copy(assentoMundoTmp);
    malha.rotation.y = (d.rotacaoY ?? Math.PI) - Math.PI;
    grupoMissoes.add(malha);

    const dirX = Math.sin((d.rotacaoY ?? 0) - Math.PI);
    const dirZ = Math.cos((d.rotacaoY ?? 0) - Math.PI);
    passageirosSaindo.push({
      malha,
      tempo: 0,
      duracaoVoo: reduzirMovimento ? 0.25 : 0.5,
      duracaoAceno: reduzirMovimento ? 0.8 : 2.0,
      deX: assentoMundoTmp.x,
      deY: assentoMundoTmp.y,
      deZ: assentoMundoTmp.z,
      paraX: d.x + dirX * 1.1,
      paraY: 0.25,
      paraZ: d.z + dirZ * 1.1,
    });
  }

  function dispararAlvoErrado(alvo) {
    if (!alvo) return;
    if (alvo.tipo === 'balao') animacoesErro.set(`balao:${alvo.cor}`, { tempo: 0 });
    else if (alvo.tipo === 'casa') animacoesErro.set(`casa:${alvo.numero}`, { tempo: 0 });
    else if (alvo.tipo === 'loja') animacoesErro.set(`loja:${alvo.id}`, { tempo: 0 });
  }

  function dispararEntradaGaragem() {
    garagemTempo = 0;
  }

  /** O dino pousou: o bloco afunda e volta, e o carrinho “torce”. */
  function dispararPousoNoBloco(numero) {
    if (pecaPorBloco.has(numero)) afundamentos.set(numero, { tempo: 0 });
    torcidaTempo = 0;
  }

  /** Toque fora de ordem: o dino balança a cabeça. */
  function dispararDinoNao() {
    naoDinoTempo = 0;
  }

  let tempoFixo = null;

  function atualizar(estado, dt, { larguraTela: l, alturaTela: a, tempoFixo: tf = null, imediato = false } = {}) {
    tempoFixo = tf;
    if (l) larguraTela = l;
    if (a) alturaTela = a;

    const tipoVeiculo = estado.veiculo || 'carro';
    const corDoCarro = tipoVeiculo === 'familia' ? (estado.corDaFamilia || null) : null;
    if (
      cidade.dinamicos.carro?.userData?.tipo !== tipoVeiculo
      || (corDoCarro && cidade.dinamicos.carro?.userData?.cor !== corDoCarro)
    ) {
      limparBagageiroVisual();
      limparPassageiroCarroVisual();
      visualDaFamilia.limpar();
      visualDoHelicoptero.limpar();
      brilhoCarroTempo = -1;
      trocarVeiculo(cidade, tipoVeiculo, { corDaFamilia: corDoCarro });
    }

    const pose = poseDoCarro(estado, mapa);
    const { carro } = cidade.dinamicos;

    let balancoY = 0;
    if (balancoTempo >= 0) {
      if (tempoFixo === null) balancoTempo += dt;
      if (balancoTempo >= DURACAO_BALANCO) {
        balancoTempo = -1;
      } else if (!reduzirMovimento) {
        const k = balancoTempo / DURACAO_BALANCO;
        balancoY = Math.sin(k * Math.PI * 4) * Math.exp(-5 * k) * 0.14;
      }
    }

    const entrandoGaragem = atualizarGaragem(dt, carro, {
      ...pose,
      distanciaTotal: estado.carro.distanciaTotal || 0,
    });

    if (!entrandoGaragem) {
      carro.position.x = pose.x;
      carro.position.z = pose.z;
      carro.rotation.y = pose.rotacaoY + balancoY;

      const raioRodaMundo = (carro.userData.raioRoda || 0.3) * 1.2 || RAIO_RODA_BASE;
      const odometro = estado.carro.odometroRoda ?? estado.carro.distanciaTotal ?? 0;
      const anguloRoda = -odometro / raioRodaMundo;
      for (const roda of carro.userData.rodas) {
        roda.rotation.x = anguloRoda;
      }
    }

    const alvoInc = (reduzirMovimento || entrandoGaragem) ? 0 : pose.inclinacao;
    inclinacaoAtual = (imediato || dt <= 0)
      ? alvoInc
      : suavizar(inclinacaoAtual, alvoInc, dt, SUAVIZACAO_INCLINACAO);
    let torcida = 0;
    if (torcidaTempo >= 0) {
      torcidaTempo += dt;
      if (torcidaTempo >= DURACAO_TORCIDA) torcidaTempo = -1;
      else if (!reduzirMovimento) {
        const k = torcidaTempo / DURACAO_TORCIDA;
        torcida = Math.sin(k * Math.PI * 4) * Math.exp(-3 * k) * 0.07;
      }
    }
    carro.userData.corpo.rotation.z = Math.max(
      -INCLINACAO_MAXIMA,
      Math.min(INCLINACAO_MAXIMA, inclinacaoAtual + torcida),
    );

    const alturaMax = reduzirMovimento ? ALTURA_PULO_BUZINA * 0.3 : ALTURA_PULO_BUZINA;
    let pulo;
    if (tempoFixo !== null) {
      const tCarro = ((tempoFixo % 4) + 4) % 4;
      pulo = tCarro < 1
        ? puloFofinho(tCarro, alturaMax)
        : { altura: 0, escalaY: 1 + Math.sin(tempoFixo * 18) * 0.008 };
    } else if (puloTempo >= 0) {
      puloTempo += dt;
      if (puloTempo >= DURACAO_PULO) {
        puloTempo = -1;
        pulo = { altura: 0, escalaY: 1 };
      } else {
        pulo = puloFofinho(puloTempo / DURACAO_PULO, alturaMax);
      }
    } else {
      tempoAnimacao += dt;
      pulo = {
        altura: 0,
        escalaY: (reduzirMovimento || imediato) ? 1 : 1 + Math.sin(tempoAnimacao * 18) * 0.008,
      };
    }

    let fatorBoing = 1;
    if (boingTempo >= 0) {
      if (tempoFixo === null) boingTempo += dt;
      if (boingTempo >= DURACAO_BOING) {
        boingTempo = -1;
      } else if (!reduzirMovimento) {
        const kb = boingTempo / DURACAO_BOING;
        fatorBoing = 1 - Math.sin(kb * Math.PI * 2) * (1 - kb) * 0.12;
      }
    }

    carro.position.y = mapa.carroInicial.y + pulo.altura;
    aplicarEscalaCorpo(carro.userData.corpo, pulo.escalaY * fatorBoing);

    if (tempoFixo === null) relogioBrinquedos += dt;
    const tBrinquedos = tempoFixo !== null ? tempoFixo : relogioBrinquedos;
    piscarLuzes(carro, tempoFixo !== null ? tempoFixo : (relogioBrinquedos || 0.05), (estado.sirene || 0) > 0 || luzesDeEmergencia(estado), {
      estatico: reduzirMovimento,
    });
    if (carro.userData.tambor && !reduzirMovimento && (!imediato || tempoFixo !== null)) {
      const rotPorSeg = (estado.acao?.animando || 0) > 0 ? 3 : 0.8;
      // Soma o ângulo quadro a quadro: com `t × velocidade` o tambor saltava ao trocar de 0,8
      // para 3 voltas/s. Com tempo fixo (capturas) continua a fórmula, para a imagem não mudar.
      if (tempoFixo !== null) {
        carro.userData.tambor.rotation.z = tBrinquedos * rotPorSeg * Math.PI * 2;
      } else {
        carro.userData.tambor.rotation.z = (carro.userData.tambor.rotation.z + dt * rotPorSeg * Math.PI * 2)
          % (Math.PI * 2);
      }
    }
    atualizarSemaforo(estado);
    atualizarPonteEAlavanca(estado, dt, tBrinquedos);
    atualizarPortao(estado);
    atualizarChave(estado, dt, tBrinquedos, carro);
    atualizarBaloes(estado, dt, tempoFixo, imediato);
    atualizarBagageiro(estado, dt, imediato);
    atualizarPassageiro(estado, dt, tBrinquedos, imediato);
    atualizarEstrelas(estado, dt, tBrinquedos, imediato);
    atualizarLamaELava(estado, dt, tBrinquedos, imediato);
    atualizarCasas(dt);
    atualizarLojas(dt);
    atualizarHospital(estado, tBrinquedos, imediato && tempoFixo === null);
    atualizarSocorro(estado, tBrinquedos, imediato && tempoFixo === null);
    atualizarDespedidaHospital(dt, imediato && tempoFixo === null);
    atualizarIncendio(estado, dt, tBrinquedos, imediato);
    atualizarBandido(estado, tBrinquedos, imediato, tempoFixo);
    const fioEmUso = atualizarObra(estado, dt, imediato);
    atualizarBuraco(estado, dt, imediato, fioEmUso);
    atualizarCombustivel(estado, dt, tBrinquedos, imediato);
    visualDaFamilia.atualizar(estado, dt, { tempoFixo, imediato });
    visualDoHelicoptero.atualizar(estado, dt, { tempoFixo, imediato });
    atualizarLanche(estado, tBrinquedos, imediato);
    atualizarEsconde(estado);
    atualizarBlocosEDino(estado, dt, tBrinquedos, imediato);
    atualizarNinho(estado, tBrinquedos);
    atualizarMusica(estado, dt, imediato);
    atualizarMarcador(estado, tempoFixo, imediato);
    atualizarAneisLivres(estado, tBrinquedos, imediato && tempoFixo === null);
    atualizarSetaGuia(estado, pose, dt, tBrinquedos, imediato && tempoFixo === null);
    atualizarTrilha(estado);
    aplicarCamera(entrandoGaragem ? { x: carro.position.x, z: carro.position.z, rotacaoY: carro.rotation.y } : pose, dt, {
      imediato,
      emParque: vezDoDino(estado),
      estacao: estacaoDaBrincadeira(estado),
      direcaoLivre: estado.direcao === 'livre',
      veiculo: tipoVeiculo,
      estado,
    });
  }

  function reiniciar(estado, l, a) {
    puloTempo = -1;
    balancoTempo = -1;
    boingTempo = -1;
    sobrevooTempo = -1;
    garagemTempo = -1;
    inclinacaoAtual = 0;
    focoAtual = null;
    estadoCamSeguir = null;
    voosBalao.clear();
    baloesNaGaragem.clear();
    entregas.clear();
    vooChave = null;
    chaveComCarro = Boolean(estado?.portao?.comChave && !estado?.portao?.aberto);
    naoAlavancaTempo = -1;
    destaque = null;
    corAcesa = null;
    afundamentos.clear();
    naoDinoTempo = -1;
    torcidaTempo = -1;
    fatorParque = 0;
    estacaoAtivaCam = estacaoDaBrincadeira(estado);
    estacaoAnteriorCam = null;
    tempoTransicaoEstacao = DURACAO_CAMERA_PARQUE;
    dinoEstacaoAtual = estacaoAtivaCam;
    caminhadaDino = null;
    rotacaoDino = ROTACAO_DINO_ESTACAO[dinoEstacaoAtual] ?? ROTACAO_DINO_ESTACAO.pulos;
    animacoesCasa.clear();
    animacoesLoja.clear();
    animacoesErro.clear();
    limparBagageiroVisual();
    limparPassageiroPontoVisual();
    limparPassageiroCarroVisual();
    limparPassageirosSaindoVisual();
    limparEstrelasVisual();
    limparLamaELavaVisual();
    limparLancheVisual();
    limparEscondeVisual();
    limparNinhoVisual();
    limparOndasMusicaVisual();
    limparIncendioVisual();
    limparBandidoVisual();
    limparCaronaVisual();
    limparObrasVisuais();
    limparBuracoVisual();
    limparCombustivelVisual();
    visualDaFamilia.limpar();
    visualDoHelicoptero.limpar();
    limparSocorroVisual();
    limparDespedidaHospital();
    limparFioCimento();
    jatoTempo = 0;
    trilha.visible = false;
    trilha.count = 0;
    setaGuia.visible = false;
    setaGuiaEstavaVisivel = false;
    anelCerto.visible = false;
    for (const a of aneisErrados) a.visible = false;
    if (portaGaragem) {
      portaGaragem.scale.x = baseGaragemScaleX;
      portaGaragem.position.y = baseGaragemY;
    }
    for (const [numero, info] of cidade.dinamicos.casas.entries()) {
      const base = basesCasas.get(numero);
      if (!base) continue;
      if (info.porta) info.porta.rotation.y = base.portaRotY;
      if (info.placa) {
        info.placa.position.x = base.placaX;
        info.placa.position.y = base.placaY;
        info.placa.scale.set(1.5, 1.5, 1);
      }
    }
    for (const [id, info] of (cidade.dinamicos.lojas || new Map()).entries()) {
      const base = basesLojas.get(id);
      if (!base || !info.placa) continue;
      info.placa.position.x = base.placaX;
      info.placa.position.y = base.placaY;
      info.placa.scale.set(1.7, 1.7, 1);
    }
    if (hospitalDinamico) {
      if (hospitalDinamico.placa && baseHospital) {
        hospitalDinamico.placa.position.x = baseHospital.placaX;
        hospitalDinamico.placa.position.y = baseHospital.placaY;
        hospitalDinamico.placa.scale.set(1.8, 1.8, 1);
      }
      abrirPortasDoHospital(hospitalDinamico, 0);
    }
    atualizar(estado, 0, { larguraTela: l, alturaTela: a, imediato: true });
  }

  function redimensionar(estado, l, a) {
    if (l) larguraTela = l;
    if (a) alturaTela = a;
    const pose = poseDoCarro(estado, mapa);
    aplicarCamera(pose, 0, {
      imediato: vista !== 'jogo' || estado.direcao === 'livre',
      emParque: vezDoDino(estado),
      estacao: estacaoDaBrincadeira(estado),
      direcaoLivre: estado.direcao === 'livre',
      veiculo: estado.veiculo || 'carro',
    });
  }

  return {
    atualizar,
    reiniciar,
    redimensionar,
    iniciarSobrevoo,
    pularSobrevoo,
    estaEmSobrevoo,
    definirModoCamera,
    obterModoCamera,
    dispararPulo,
    dispararSemRua,
    dispararBoing,
    dispararPegarBalao,
    dispararPegarItem,
    dispararEntregarItem,
    dispararPassageiroEntrou,
    dispararPassageiroDesceu,
    dispararEstrelaPega,
    dispararRespingoLama,
    dispararBrilhoCarro,
    dispararChegouCasa,
    dispararAlvoErrado,
    dispararEntradaGaragem,
    dispararAlavancaSemEfeito,
    dispararPousoNoBloco,
    dispararDinoNao,
    dispararOndaDeSom,
    dispararPacienteCurado,
    alvoNoPonto,
    projetarNaTela,
    definirDestaque,
  };
}
