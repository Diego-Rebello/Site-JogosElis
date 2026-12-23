import * as THREE from 'three';
import {
  ILHAS, ILHAS_DO_CEU, LUGARES, alturaDoTerreno, definirIlhasExtras, ilhaMaisProxima, ilhasExtras, noChao,
} from './mundo.js';
import { alem, carregarAlem } from './alem-ponte.js';
import { carregarCasas, casas } from './casas-ponte.js';
import { carregarExpansao, expansao } from './expansao-ponte.js';
import { folhaDe } from './folhas.js';
import {
  ENTRADAS_ORIGINAIS, MIRANTES_IDS, PISTA_ILHA_ABRIU, PODERES_IDS,
} from './ilha-nova-base.js';
import { definirCasasObstaculos, definirMudasObstaculos } from './obstaculos.js';
import { definirPisosExtras } from './pisos.js';
import {
  DURACAO_FESTIVAL,
  PALETA_CORES,
  acaoPerto,
  atualizarNomeDragao,
  concluirFestival,
  confirmarNomeECores,
  conversarComCoruja,
  criarEstado,
  criarEstadoDemo,
  dormirNoNinho,
  escolherCores,
  escolherEnfeite,
  escolherNivel,
  escolherPoder,
  executarAcaoE,
  iniciarAtividadeRelogio,
  iniciarFestival,
  irParaNivel,
  irParaOvo,
  momentoDoFestival,
  normalizarNome,
  passo,
  tocarOvo,
} from './jogo.js';
import {
  AMIGOS_IDS, ENTRADA_DO_AMIGO, NOME_AMIGO, PODER_DO_AMIGO, POLEIROS_SANTUARIO, acaoAmigo, ehNoite, estaCarregandoBloco, posicaoDoAmigo,
  recomecarMusicaDosCristais,
} from './amigos.js';
import {
  criarFila, pedirFala, passoDaFila, fecharFalaAtual, limparCompanhia, limparFila, descartarChave,
} from './falas-fila.js';
import { PODERES_INFO } from './poderes.js';
import { SEGREDOS_DADOS, segredoBloqueadoPerto } from './segredos.js';
import {
  AVISOS, AVISO_NAO_SALVOU, FALAS_COMECAR, FALAS_FESTIVAL, FALAS_MIRANTE, PISTAS_TUTORIAL, formatarFala,
} from './falas.js';
import { ABAS_CADERNO, ENTRADAS, ENTRADA_POR_ID } from './dados.js';
import { contagens } from './caderno.js';
import { pedirFoto, podeFotografar, tirarFotoSePedida } from './foto.js';
import { ENFEITES, ESTRELAS_DO_MUNDO, enfeitesDesbloqueados } from './estrelas.js';
import { alternarAlfinete } from './mapa.js';
import {
  marcoPorPosicao, pistaAtual, rumoEntre, textoDaPista,
} from './pistas.js';
import {
  direcaoDaLua, direcaoDoSol, estadoClima, estrelaCadenteNoInstante,
} from './tempo.js';
import {
  acordarNoNinho,
  carregar,
  estrelasDoPassaporte,
  criarGravador,
  gravarSalvo,
  lerSalvo,
  nomeArquivoCopia,
  serializar,
  apagarMundo,
  TAMANHO_MAXIMO_SALVO,
} from './salvar.js';
import { DADOS_IDADE, FATOR_CORRIDA, poseDoVoo } from './voo.js';
import { criarMedidorQualidadeAuto, atualizarMedidorQualidadeAuto } from './qualidade.js';
import { criarRenderizador } from './cena/renderizador.js';
import { criarCeu } from './cena/ceu.js';
import { criarTerreno } from './cena/terreno.js';
import { criarAgua } from './cena/agua.js';
import { criarEspalhamento } from './cena/espalhar.js';
import { criarRelva } from './cena/relva.js';
import { criarBichos } from './cena/bichos.js';
import { criarAmigosCena } from './cena/amigos.js';
import { criarLugares } from './cena/lugares.js';
import { criarModeloSegredoEstudio, criarSegredosCena } from './cena/segredos.js';
import { criarEfeitos } from './cena/efeitos.js';
import {
  amigosVazios, bichosVazios, lugaresVazios, segredosVazios,
} from './cena/vazia.js';
import { criarRetratos } from './cena/retratos.js';
import {
  aplicarEnfeiteDragao,
  aplicarPose,
  atualizarCoresDragao,
  definirBrilhoLua,
  suavizarTrocaDePose,
} from './cena/dragao.js';
import { definirLuzDoDia, descartarDragao, montarDragao } from './cena/dragao-pele.js';
import { criarCamera } from './cena/camera.js';
import * as P from './cena/pecas.js';
import { criarHud } from './hud.js';
import { criarCadernoTela, criarSvgDoOvo } from './caderno-tela.js';
import { criarMapaTela, desenharMapa } from './mapa-tela.js';
import { definirMudo, estaMudo, tocar } from '../../shared/sons.js';
const somLigado = () => !estaMudo();
const definirSom = ligado => definirMudo(!ligado);
import { nomeDaCrianca, obterConfiguracoes, registrarPartida } from '../../shared/progresso.js';

const avisoSem3d = document.getElementById('aviso-sem-3d');
const avisoCelular = document.getElementById('aviso-celular');

function atualizarAvisoCelular() {
  if (!avisoCelular) return;
  const pequeno = Math.min(window.innerWidth, window.innerHeight) < 500;
  avisoCelular.hidden = !pequeno;
}
atualizarAvisoCelular();
window.addEventListener('resize', atualizarAvisoCelular);

let opcoesDev = {
  vista: '',
  hora: 'dia',
  parado: false,
  tempo: 0.97,
  qualidade: 'normal',
  medir: false,
  livre: false,
  em: null,
  direcao: null,
  idade: '',
  poderes: [],
  amigos: [],
  nivel: '',
  estadoDemo: false,
  hudForcado: null,
  relogioNum: null,
  relogioPronto: false,
  pistaForcada: '',
  semSalvar: false,
  diaNum: null,
  olharLua: false,
  enfeite: '',
  arcoIris: false,
  ilha: null,
  passo: '',
  companhia: '',
  tela: '',
  temperaturaForcada: null,
  profundidadeForcada: null,
  noAr: false,
  especie: '',
  tempoFesta: null,
  cam: null,
  mira: null,
  fov: null,
};

if (import.meta.env.DEV) {
  const url = new URLSearchParams(window.location.search);
  const vista = url.get('vista') || '';
  const emBruto = url.get('em');
  let em = null;
  if (emBruto) {
    const partes = emBruto.split(',').map(Number);
    if (partes.length >= 2 && partes.every(Number.isFinite)) {
      em = { x: partes[0], z: partes[1], y: partes[2] };
    }
  }
  const hudVal = url.get('hud');
  const horaStr = url.get('hora');
  const relogioNum = horaStr !== null && Number.isFinite(Number(horaStr)) ? Number(horaStr) : null;
  const diaStr = url.get('dia');
  const diaNum = diaStr !== null && Number.isFinite(Number(diaStr)) ? Number(diaStr) : null;
  const horaFaixa = relogioNum !== null
    ? (relogioNum >= 19 || relogioNum < 5 ? 'noite' : (relogioNum >= 16.5 ? 'tarde' : 'dia'))
    : (horaStr || (vista === 'noite' || vista === 'festival' || vista === 'cartao-festival' || vista === 'tartaruguinhas' || url.get('passo') === 'p3.festa'
      ? 'noite'
      : (vista === 'canion' || vista === 'vulcao' || vista === 'tartaruga' ? 'tarde' : 'dia')));
  const lerVec3 = (chave) => {
    const raw = url.get(chave);
    if (!raw) return null;
    const nums = raw.split(',').map(Number);
    return nums.length === 3 && nums.every(Number.isFinite) ? { x: nums[0], y: nums[1], z: nums[2] } : null;
  };
  opcoesDev = {
    vista,
    hora: horaFaixa,
    parado: url.has('parado'),
    tempo: Number(url.get('tempo') ?? 0.97),
    qualidade: url.get('qualidade') || 'normal',
    medir: url.has('medir'),
    livre: url.has('livre'),
    em,
    direcao: url.has('direcao') ? Number(url.get('direcao')) : null,
    idade: url.get('idade') || '',
    poderes: url.get('poderes') ? url.get('poderes').split(',').filter(Boolean) : [],
    amigos: url.get('amigos') ? url.get('amigos').split(',').filter(Boolean) : [],
    nivel: url.get('nivel') || '',
    estadoDemo: url.get('estado') === 'demo',
    hudForcado: url.has('hud') ? hudVal !== '0' : null,
    relogioNum,
    relogioPronto: url.has('relogio') || (em?.x === 34 && em?.z === 250 && relogioNum === 12),
    pistaForcada: url.get('pista') || '',
    semSalvar: url.has('semSalvar'),
    diaNum,
    olharLua: url.get('olhar') === 'lua',
    enfeite: url.get('enfeite') || '',
    arcoIris: url.has('arcoiris'),
    ilha: url.has('ilha') ? Math.max(0, Math.min(3, Math.floor(Number(url.get('ilha')) || 0))) : null,
    passo: url.get('passo') || '',
    companhia: url.get('companhia') || '',
    tela: url.get('tela') || '',
    temperaturaForcada: url.has('temperatura') ? Number(url.get('temperatura')) : null,
    profundidadeForcada: url.has('profundidade') ? Number(url.get('profundidade')) : null,
    noAr: url.has('noAr'),
    especie: url.get('especie') || '',
    tempoFesta: url.has('t') ? Number(url.get('t')) : null,
    cam: lerVec3('cam'),
    mira: lerVec3('mira'),
    fov: url.has('fov') && Number.isFinite(Number(url.get('fov'))) ? Number(url.get('fov')) : null,
  };
}

const canvas = document.getElementById('mundo');
const rend = criarRenderizador(canvas, {
  qualidade: opcoesDev.qualidade,
  parado: opcoesDev.parado,
  tempoFixo: opcoesDev.tempo,
  medir: opcoesDev.medir,
});

if (!rend) {
  if (avisoSem3d) avisoSem3d.hidden = false;
} else {
  iniciarJogo();
}

async function iniciarJogo() {
  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.5, 4000);

  const ceu = criarCeu(cena, { hora: opcoesDev.hora, qualidade: opcoesDev.qualidade });
  // vistas fixas da noite (o jogo acerta a cada quadro em sincronizarAmbienteDoTempo)
  definirLuzDoDia(opcoesDev.hora === 'noite' ? 0 : 1);
  if (import.meta.env.DEV && opcoesDev.relogioNum !== null && opcoesDev.relogioNum >= 6 && opcoesDev.relogioNum <= 18) {
    const theta = ((opcoesDev.relogioNum - 6) / 12) * Math.PI;
    const rad62 = (62 * Math.PI) / 180;
    ceu.dirSol.set(
      Math.cos(theta),
      Math.sin(theta) * Math.sin(rad62),
      -Math.sin(theta) * Math.cos(rad62),
    ).normalize();
    ceu.astro.position.copy(ceu.dirSol).multiplyScalar(2300);
    ceu.astro.lookAt(0, 0, 0);
  }
  const aoLadoDe = id => noChao(LUGARES.find(l => l.id === id));
  const olhar = (posCam, alvo, fov = 55) => {
    camera.position.set(...posCam);
    camera.fov = fov;
    camera.lookAt(...alvo);
    camera.updateProjectionMatrix();
    ceu.focarSombra(...alvo);
  };

  const VISTAS_EXPANSAO = new Set([
    'prologo', 'nasce', 'chegada', 'chuva', 'terra', 'coco', 'verde',
    'voo-junto', 'amigos', 'bercario', 'choca', 'filhotes', 'ovos',
    'tubo', 'recife-cima', 'viveiro', 'recife', 'piscina', 'cadeia',
    'casinha', 'casinha-blocos', 'tartaruga', 'tartaruguinhas', 'geral-parte2',
  ]);
  const VISTAS_FIXAS = new Set([
    'geral', 'dragoes', 'especies', 'perto', 'costas', 'ninho', 'chao',
    'floresta', 'vulcao', 'gelo', 'lagoa', 'mergulho', 'canion', 'ceu', 'aneis', 'noite',
    'segredos', 'santuario',
    'prologo', 'nasce', 'chegada', 'chuva', 'terra', 'coco', 'verde', 'voo-junto', 'amigos', 'bercario', 'choca', 'filhotes',
    'tubo', 'recife-cima', 'viveiro', 'recife', 'piscina', 'cadeia',
    'casinha', 'casinha-blocos', 'tartaruga', 'tartaruguinhas', 'geral-parte2',
  ]);
  const vistaFixa = import.meta.env.DEV && VISTAS_FIXAS.has(opcoesDev.vista);

  const nivelPadraoSite = obterConfiguracoes().niveis['ilhas-dos-dragoes'] || 'aventura';
  const podeSalvar = !(import.meta.env.DEV && opcoesDev.semSalvar);
  const modoDevEstado = import.meta.env.DEV && (
    opcoesDev.vista || opcoesDev.estadoDemo || opcoesDev.em
    || opcoesDev.idade || opcoesDev.poderes.length || opcoesDev.amigos.length || opcoesDev.nivel
    || opcoesDev.relogioNum !== null || opcoesDev.diaNum !== null
    || opcoesDev.ilha !== null || opcoesDev.passo || opcoesDev.companhia
  );
  let salvoInicial = (!modoDevEstado && podeSalvar)
    ? lerSalvo(window.localStorage)
    : { existe: false, quebrado: false, estado: null };

  const precisaExpansaoInicial = Boolean(
    salvoInicial.existe && (salvoInicial.estado?.ilhaNova?.aberta || salvoInicial.estado?.companhia),
  ) || (
    import.meta.env.DEV && (
      opcoesDev.ilha !== null
      || Boolean(opcoesDev.passo)
      || Boolean(opcoesDev.companhia)
      || VISTAS_EXPANSAO.has(opcoesDev.vista)
    )
  );
  // Com a névoa aberta, o pedaço novo vem junto: é ele que tem a ilha do outro lado.
  const passoN1 = import.meta.env.DEV && /^n[1-5]\./.test(opcoesDev.passo)
    ? (opcoesDev.passo.startsWith('n1.') ? opcoesDev.passo.split('.')[1] : opcoesDev.passo)
    : '';
  const precisaAlemInicial = Boolean(salvoInicial.existe && salvoInicial.estado?.alem?.aberta) || Boolean(passoN1);
  // Com os 7 desenhos na porta da Coruja, o pedaço da Parte 4 vem junto.
  const passoC4 = import.meta.env.DEV && opcoesDev.passo.startsWith('c4.') ? opcoesDev.passo.slice(3) : '';
  const precisaCasasInicial = Boolean(salvoInicial.existe && salvoInicial.estado?.casas?.aberta) || Boolean(passoC4);
  if (precisaExpansaoInicial || precisaAlemInicial || precisaCasasInicial) {
    const btnContinuarTmp = document.getElementById('btn-continuar-inicio');
    let avisoDemora = null;
    if (btnContinuarTmp && salvoInicial.existe) {
      btnContinuarTmp.hidden = false;
      btnContinuarTmp.disabled = true;
      avisoDemora = setTimeout(() => {
        btnContinuarTmp.textContent = 'Abrindo…';
      }, 300);
    }
    // offline ou indisponível: segue sem o pedaço que faltar até o próximo sono ou carregamento
    await Promise.allSettled([
      precisaExpansaoInicial ? carregarExpansao() : null,
      precisaAlemInicial ? carregarAlem() : null,
      precisaCasasInicial ? carregarCasas() : null,
    ]);
    if (avisoDemora) clearTimeout(avisoDemora);
    if (btnContinuarTmp) {
      btnContinuarTmp.textContent = 'Continuar';
      btnContinuarTmp.disabled = false;
    }
    if ((expansao() || alem()) && salvoInicial.existe) {
      salvoInicial = lerSalvo(window.localStorage);
    }
    if (salvoInicial.existe && folhaDe(salvoInicial.estado.posicao.x) === 2 && !alem()?.ilhaDasPegadas) {
      salvoInicial = { ...salvoInicial, estado: acordarNoNinho(salvoInicial.estado) };
    }
  }
  const gravador = criarGravador(window.localStorage);
  const expInicial = expansao();
  let bandoParte3 = null;
  let passoP3EmMedida = false;

  let estado;
  if (import.meta.env.DEV && opcoesDev.estadoDemo) {
    estado = criarEstadoDemo();
    if (opcoesDev.relogioNum !== null) {
      estado = { ...estado, relogio: { ...estado.relogio, hora: opcoesDev.relogioNum } };
    }
  } else if (import.meta.env.DEV && opcoesDev.vista === 'armario') {
    const baseN = LUGARES.find(l => l.id === 'ninho');
    estado = criarEstado({
      etapa: 'jogando',
      idade: opcoesDev.idade || 'jovem',
      x: (baseN?.x ?? 0) - 9,
      z: (baseN?.z ?? 250) + 12,
      direcao: 180,
      modo: 'chao',
    });
    estado = {
      ...estado,
      estrelas: Array.from({ length: 30 }, (_, i) => i),
      dragao: {
        ...estado.dragao,
        enfeites: ['lenco', 'chapeu', 'oculos'],
        enfeiteUsado: opcoesDev.enfeite || 'chapeu',
      },
    };
  } else if (import.meta.env.DEV && opcoesDev.vista === 'jogo') {
    const x = -6;
    const z = 175;
    estado = criarEstado({
      etapa: 'jogando',
      idade: opcoesDev.idade || 'jovem',
      poderes: opcoesDev.poderes,
      nivel: opcoesDev.nivel || 'aventura',
      x,
      z,
      y: alturaDoTerreno(x, z) + 24,
      direcao: opcoesDev.direcao ?? 0,
      modo: 'voo',
    });
  } else if (import.meta.env.DEV && opcoesDev.vista === 'nome') {
    estado = irParaOvo(criarEstado());
    estado = { ...estado, etapa: 'nome', toquesOvo: 3, descobertas: ['faisca'] };
  } else if (import.meta.env.DEV && (opcoesDev.vista === 'festival' || opcoesDev.vista === 'cartao-festival')) {
    const baseN = LUGARES.find(l => l.id === 'ninho');
    const amigosTodos = Object.fromEntries(
      ['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua'].map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }]),
    );
    const ehCartao = opcoesDev.vista === 'cartao-festival';
    estado = criarEstado({
      etapa: 'jogando',
      idade: ehCartao || opcoesDev.tempo >= 36 ? 'adulto' : 'jovem',
      poderes: ['faro', 'brasa', 'gelo', 'mergulho', 'canto', 'rajada', 'lua'],
      x: baseN.x,
      z: baseN.z,
      direcao: 180,
      modo: 'chao',
    });
    estado = {
      ...estado,
      relogio: { dia: 7, hora: 21.5 },
      amigos: amigosTodos,
      segredos: ['ovo-dourado'],
      estrelas: Array.from({ length: ehCartao ? 72 : 45 }, (_, i) => i),
      caderno: Object.fromEntries(Object.keys(ENTRADA_POR_ID).slice(0, ehCartao ? 64 : 45).map(id => [id, { dia: 2, quadrado: 'D6' }])),
      tempoDeJogo: ehCartao ? 5400 : 3200,
      festival: ehCartao,
      festivalEmCurso: !ehCartao,
      tempoFestival: ehCartao ? DURACAO_FESTIVAL : opcoesDev.tempo,
    };
  } else if (import.meta.env.DEV && (opcoesDev.em || opcoesDev.idade || opcoesDev.poderes.length || opcoesDev.amigos.length || opcoesDev.nivel || opcoesDev.relogioNum !== null || opcoesDev.diaNum !== null)) {
    const poderesDev = [...new Set([
      ...opcoesDev.poderes,
      ...opcoesDev.amigos.map(a => PODER_DO_AMIGO[a]).filter(Boolean),
    ])];
    estado = criarEstado({
      etapa: 'jogando',
      idade: opcoesDev.idade || (opcoesDev.amigos.length ? 'jovem' : 'filhote'),
      poderes: poderesDev,
      nivel: opcoesDev.nivel || 'aventura',
      x: opcoesDev.em?.x,
      z: opcoesDev.em?.z,
      y: opcoesDev.em?.y,
      direcao: opcoesDev.direcao ?? 0,
      modo: opcoesDev.em?.y !== undefined ? 'voo' : 'chao',
    });
    if (opcoesDev.amigos.length) {
      const amigosDev = { ...estado.amigos };
      for (const a of opcoesDev.amigos) {
        amigosDev[a] = { etapa: 'amigo', passo: 0, dados: {} };
      }
      estado = { ...estado, amigos: amigosDev };
    }
    if (opcoesDev.relogioNum !== null || opcoesDev.diaNum !== null) {
      estado = {
        ...estado,
        relogio: {
          dia: opcoesDev.diaNum ?? estado.relogio.dia,
          hora: opcoesDev.relogioNum ?? estado.relogio.hora,
        },
      };
    }
    if (opcoesDev.relogioPronto) {
      estado = { ...estado, relogioFeito: true };
    }
    if (opcoesDev.pistaForcada) {
      estado = {
        ...estado,
        progressoTutorial: {
          andou: true, decolou: true, voou: true, pousouNoCampo: true, falouCoruja: true,
        },
        relogioFeito: opcoesDev.pistaForcada === 'mirante-ninho',
        dragao: {
          ...estado.dragao,
          idade: opcoesDev.pistaForcada === 'mirante-ninho' ? 'jovem' : estado.dragao.idade,
        },
      };
    }
    const pAtual = opcoesDev.pistaForcada || pistaAtual(estado);
    estado = {
      ...estado,
      pistaAtual: pAtual,
      pistaTexto: textoDaPista(pAtual, estado, estado.nivel).texto,
    };
  } else {
    estado = criarEstado({
      etapa: 'inicio',
      nivel: nivelPadraoSite,
    });
  }

  if (import.meta.env.DEV) {
    if (opcoesDev.companhia && AMIGOS_IDS.includes(opcoesDev.companhia)) {
      if (estado.etapa === 'inicio') {
        const ninhoBase = LUGARES.find(l => l.id === 'ninho');
        estado = criarEstado({
          etapa: 'jogando',
          idade: opcoesDev.idade || 'adulto',
          poderes: opcoesDev.poderes.length ? opcoesDev.poderes : [...PODERES_IDS],
          nivel: opcoesDev.nivel || 'aventura',
          x: opcoesDev.em?.x ?? ninhoBase.x,
          z: opcoesDev.em?.z ?? ninhoBase.z,
          y: opcoesDev.em?.y,
          direcao: opcoesDev.direcao ?? 0,
          modo: opcoesDev.em?.y !== undefined ? 'voo' : 'chao',
        });
      }
      estado = {
        ...estado,
        amigos: {
          ...estado.amigos,
          [opcoesDev.companhia]: { etapa: 'amigo', passo: 3, dados: {} },
        },
        companhia: opcoesDev.companhia,
      };
    }
    const FASE_POR_VISTA = {
      prologo: 0, nasce: 1, chegada: 1, chuva: 2, verde: 3, 'voo-junto': 1, amigos: 1, ovos: 1,
      bercario: 1, choca: 1, filhotes: 3, tubo: 3, 'recife-cima': 3, viveiro: 3, recife: 3, piscina: 3, cadeia: 3,
      casinha: 3, 'casinha-blocos': 3, tartaruga: 3, tartaruguinhas: 3, 'geral-parte2': 3,
    };
    let faseDev = opcoesDev.ilha ?? (FASE_POR_VISTA[opcoesDev.vista] ?? null);
    if (opcoesDev.passo && expInicial) {
      const partesPasso = opcoesDev.passo.split('.');
      // os `n1.*` partem do mundo do fim da Parte 3
      const ehParte3Passo = partesPasso[0] === 'p3' || Boolean(passoN1);
      if (ehParte3Passo) {
        const subP3 = passoN1 ? 'fim' : (partesPasso[1] || 'abertura');
        const nivelPasso = opcoesDev.nivel || 'desafio';
        faseDev = opcoesDev.ilha ?? 3;
        const circsCap3 = expInicial.calcularCirculosDeTerra(expInicial.PRAIA_DO_BERCARIO, nivelPasso === 'passeio' ? 2 : 3);
        const circuloP3 = expInicial.escolherCirculoDePouso([], nivelPasso);
        const sant = expInicial.SANTUARIO;
        const etapaP3Map = {
          abertura: 'abertura',
          'escola-1': 'escola',
          'escola-2': 'escola',
          'escola-3': 'escola',
          cochilo: 'escola',
          'grande-voo': 'grande-voo',
          chegada: 'chegada',
          'esperar-noite': 'esperar-noite',
          festa: 'festa',
          fim: 'fim',
        };
        const etapaP3 = etapaP3Map[subP3] ?? 'abertura';
        const licaoP3Passo = subP3 === 'escola-2' ? 2 : (subP3 === 'escola-3' || subP3 === 'cochilo' ? 3 : 1);
        const horaPasso = opcoesDev.relogioNum ?? (subP3 === 'festa' ? 21 : (subP3 === 'esperar-noite' ? 14 : 10));
        const rumoGraus = (ax, az, bx, bz) => (((Math.atan2(bx - ax, -(bz - az)) * 180) / Math.PI) + 360) % 360;

        let posX = opcoesDev.em?.x ?? sant.x;
        let posZ = opcoesDev.em?.z ?? (sant.z + 10);
        let posY = opcoesDev.em?.y;
        let dirPasso = opcoesDev.direcao ?? 0;
        let modoPasso = posY !== undefined ? 'voo' : 'chao';
        let dadosP3Passo = {};
        let anelP3Passo = 0;

        if (!opcoesDev.em) {
          if (subP3 === 'abertura') {
            const cIlha = expInicial.ILHA_MISTERIOSA;
            const dxM = circuloP3.x - cIlha.x;
            const dzM = circuloP3.z - cIlha.z;
            const nM = Math.hypot(dxM, dzM) || 1;
            const ux = dxM / nM;
            const uz = dzM / nM;
            posX = circuloP3.x + ux * 1.0;
            posZ = circuloP3.z + uz * 1.0;
            dirPasso = rumoGraus(posX, posZ, circuloP3.x - ux * 5, circuloP3.z - uz * 5);
            modoPasso = 'chao';
          } else if (subP3 === 'chegada') {
            // Na beira do raio da chegada, vindo da Ilha Misteriosa.
            const dCh = Math.hypot(circuloP3.x - sant.x, circuloP3.z - sant.z) || 1;
            posX = sant.x + ((circuloP3.x - sant.x) / dCh) * 28;
            posZ = sant.z + ((circuloP3.z - sant.z) / dCh) * 28;
            posY = 52;
            dirPasso = rumoGraus(posX, posZ, sant.x, sant.z);
            modoPasso = 'voo';
          } else if (subP3 === 'grande-voo') {
            const u = 0.42;
            posX = circuloP3.x + (sant.x - circuloP3.x) * u;
            posZ = circuloP3.z + (sant.z - circuloP3.z) * u;
            posY = 34;
            dirPasso = rumoGraus(posX, posZ, sant.x, sant.z);
            modoPasso = 'voo';
          } else if (subP3 === 'escola-1' && opcoesDev.parado && !opcoesDev.medir) {
            const aneisTmp = expInicial.aneisDaLicao(1, nivelPasso, alturaDoTerreno, circuloP3);
            const cIlha = expInicial.ILHA_MISTERIOSA;
            const nM = Math.hypot(circuloP3.x - cIlha.x, circuloP3.z - cIlha.z) || 1;
            const ux = (circuloP3.x - cIlha.x) / nM;
            const uz = (circuloP3.z - cIlha.z) / nM;
            posX = circuloP3.x + ux * 0.4;
            posZ = circuloP3.z + uz * 0.4;
            posY = Math.max(0, alturaDoTerreno(posX, posZ));
            dirPasso = rumoGraus(posX, posZ, aneisTmp[0].x, aneisTmp[0].z);
            modoPasso = 'chao';
            anelP3Passo = 1;
            dadosP3Passo = { pousandoNoCirculo: true, pousados: ['brasa', 'nuvem', 'folha'], tempoPouso: 3 };
          } else if (subP3 === 'escola-2') {
            const aneisTmp = expInicial.aneisDaLicao(2, nivelPasso, alturaDoTerreno, circuloP3);
            const dePt = aneisTmp[1];
            const paraPt = aneisTmp[2];
            posX = dePt.x + (paraPt.x - dePt.x) * 0.35;
            posZ = dePt.z + (paraPt.z - dePt.z) * 0.35;
            posY = dePt.y + (paraPt.y - dePt.y) * 0.35;
            dirPasso = rumoGraus(dePt.x, dePt.z, paraPt.x, paraPt.z);
            modoPasso = 'voo';
            anelP3Passo = 2;
          } else if (subP3 === 'cochilo') {
            const P = expInicial.PALMEIRA_DO_COCHILO;
            const cIlha = expInicial.ILHA_MISTERIOSA;
            const praForaX = P.x - cIlha.x;
            const praForaZ = P.z - cIlha.z;
            const nP = Math.hypot(praForaX, praForaZ) || 1;
            const ux = praForaX / nP;
            const uz = praForaZ / nP;
            const ladoX = -uz;
            const ladoZ = ux;
            const yP = Math.max(0, alturaDoTerreno(P.x, P.z));
            posX = P.x + ux * 9 - ladoX * 7;
            posY = yP + 6.5;
            posZ = P.z + uz * 9 - ladoZ * 7;
            dirPasso = rumoGraus(posX, posZ, P.x, P.z);
            modoPasso = 'voo';
            anelP3Passo = 3;
            dadosP3Passo = { luaDormindo: true, luaAcordou: false };
          } else if (subP3 === 'escola-1' || subP3 === 'escola-3') {
            const aneisTmp = expInicial.aneisDaLicao(licaoP3Passo, nivelPasso, alturaDoTerreno, circuloP3);
            const dePt = licaoP3Passo === 3 ? aneisTmp[2] : aneisTmp[0];
            const paraPt = licaoP3Passo === 3 ? aneisTmp[3] : circuloP3;
            posX = (dePt.x + paraPt.x) * 0.5;
            posZ = (dePt.z + paraPt.z) * 0.5;
            posY = (dePt.y ?? 7) + 2;
            dirPasso = rumoGraus(dePt.x, dePt.z, paraPt.x, paraPt.z);
            modoPasso = 'voo';
            if (licaoP3Passo === 3 && opcoesDev.parado && !opcoesDev.medir) {
              anelP3Passo = 3;
              dadosP3Passo = { luaDormindo: true, luaAcordou: false };
            }
          } else if (subP3 === 'festa') {
            posX = sant.x;
            posZ = sant.z + 3;
            dirPasso = rumoGraus(posX, posZ, sant.x + 15, sant.z + 15);
            modoPasso = 'chao';
          } else {
            posX = sant.x;
            posZ = sant.z + 10;
            dirPasso = rumoGraus(posX, posZ, sant.x, sant.z);
            modoPasso = 'chao';
          }
        }

        const misteriosaIniciais = ENTRADAS.filter(e => e.aba === 'misteriosa');
        const todasIniciaisP3 = [...ENTRADAS_ORIGINAIS, ...misteriosaIniciais];
        estado = criarEstado({
          etapa: 'jogando',
          idade: opcoesDev.idade || 'adulto',
          poderes: [...PODERES_IDS],
          nivel: nivelPasso,
          x: posX,
          z: posZ,
          y: posY,
          direcao: dirPasso,
          modo: modoPasso,
        });
        estado = {
          ...estado,
          relogio: { dia: opcoesDev.diaNum ?? 26, hora: horaPasso },
          estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
          caderno: {
            ...Object.fromEntries(todasIniciaisP3.map(e => [e.id, { dia: e.aba === 'misteriosa' ? 20 : 12, quadrado: e.aba === 'misteriosa' ? 'C7' : 'D6' }])),
            'festa-dos-filhotes': { dia: opcoesDev.diaNum ?? 26, quadrado: 'D6' },
          },
          descobertas: todasIniciaisP3.map(e => e.id),
          mirantes: [...MIRANTES_IDS],
          amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }])),
          companhia: null,
          segredos: SEGREDOS_DADOS.map(s => s.id),
          relogioFeito: true,
          festival: true,
          progressoTutorial: { andou: true, decolou: true, voou: true, pousouNoCampo: true, falouCoruja: true },
          opcoes: { ...estado.opcoes, qualidade: opcoesDev.qualidade || estado.opcoes.qualidade },
          ilhaNova: {
            ...estado.ilhaNova,
            aberta: true,
            dia: 20,
            fase: 3,
            capitulo: 4,
            etapa: 'esperar',
            bercario: { x: expInicial.PRAIA_DO_BERCARIO.x, z: expInicial.PRAIA_DO_BERCARIO.z },
            filhotes: {
              brasa: { nome: 'Fagulha', dia: 20 },
              nuvem: { nome: 'Garoa', dia: 20 },
              folha: { nome: 'Broto', dia: 21 },
              agua: { nome: 'Marola', dia: 21 },
              cristal: { nome: 'Quartzo', dia: 22 },
              gelo: { nome: 'Geada', dia: 23 },
              lua: { nome: 'Luar', dia: 25 },
            },
            terra: circsCap3,
            ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
            dados: {},
            parte2: {
              ...expInicial.criarEstadoParte2(),
              capitulo: null,
              etapa: null,
              feitos: [4, 5, 6, 7],
              marcas: ['recife', 'cadeia', 'casinha', 'tartarugas'],
              recife: [0, 2, 4, 5, 7],
              ninho: { dia: 16 },
            },
            parte3: {
              ...expInicial.criarEstadoParte3(),
              etapa: etapaP3,
              diaAbre: 26,
              licao: licaoP3Passo,
              anel: anelP3Passo,
              emAula: ['escola-1', 'escola-2', 'escola-3', 'cochilo'].includes(subP3),
              circulo: { x: circuloP3.x, z: circuloP3.z },
              dados: dadosP3Passo,
            },
          },
        };
        const pistaP3 = pistaAtual(estado);
        estado = {
          ...estado,
          pistaAtual: pistaP3,
          pistaTexto: textoDaPista(pistaP3, estado, estado.nivel).texto,
        };
        passoP3EmMedida = ['escola-1', 'escola-2', 'escola-3', 'cochilo', 'grande-voo'].includes(subP3);
      } else {
      const ehParte2Passo = partesPasso[0] === 'p2';
      const capStr = ehParte2Passo ? partesPasso[1] : partesPasso[0];
      const etStr = ehParte2Passo ? partesPasso[2] : partesPasso[1];
      const ehFimParte2 = ehParte2Passo && capStr === 'fim';
      const cap = ehParte2Passo
        ? (ehFimParte2 ? null : (Number.isInteger(Number(capStr)) ? Math.max(4, Math.min(7, Number(capStr))) : 4))
        : (Number.isInteger(Number(capStr)) ? Math.max(0, Math.min(4, Number(capStr))) : 0);
      const etapasValidas = ehParte2Passo
        ? (ehFimParte2 ? ['fim'] : (expInicial.ETAPAS_PARTE_2?.[cap] ?? ['voar']))
        : (expInicial.ETAPAS_POR_CAPITULO[cap] ?? expInicial.ETAPAS_POR_CAPITULO[0]);
      const etapaPasso = etapasValidas.includes(etStr) ? etStr : etapasValidas[0];
      faseDev = opcoesDev.ilha ?? (ehParte2Passo ? 3 : expInicial.faseDoPasso(cap, etapaPasso));
      const ninhoBase = LUGARES.find(l => l.id === 'ninho');
      const posX = opcoesDev.em?.x ?? ninhoBase.x;
      const posZ = opcoesDev.em?.z ?? ninhoBase.z;
      const horaPasso = opcoesDev.relogioNum ?? (etapaPasso.startsWith('dormir') ? 20 : 10);
      estado = criarEstado({
        etapa: 'jogando',
        idade: opcoesDev.idade || 'adulto',
        poderes: [...PODERES_IDS],
        nivel: opcoesDev.nivel || 'desafio',
        x: posX,
        z: posZ,
        y: opcoesDev.em?.y,
        direcao: opcoesDev.direcao ?? 0,
        modo: opcoesDev.em?.y !== undefined ? 'voo' : 'chao',
      });
      const nivelPasso = opcoesDev.nivel || 'desafio';
      const circsCap3 = expInicial.calcularCirculosDeTerra(expInicial.PRAIA_DO_BERCARIO, nivelPasso === 'passeio' ? 2 : 3);
      let dadosPasso = {};
      if (!ehParte2Passo && cap === 2 && etapaPasso === 'nuvens') {
        dadosPasso = { nuvens: expInicial.criarNuvensCap2(nivelPasso) };
      } else if (!ehParte2Passo && cap === 2 && etapaPasso === 'chuva') {
        dadosPasso = { nuvens: expInicial.criarNuvensCap2(nivelPasso).map(n => ({ ...n, parada: true })), tempoChuva: 4 };
      } else if (!ehParte2Passo && cap === 3 && (etapaPasso === 'folhas' || etapaPasso === 'dormir-terra')) {
        dadosPasso = { circulos: circsCap3.map(c => ({ ...c, comFolhas: etapaPasso === 'dormir-terra' })) };
      } else if (!ehParte2Passo && cap === 3 && etapaPasso === 'sementes') {
        dadosPasso = { sementes: { vento: false, agua: false, bicho: false } };
      } else if (!ehParte2Passo && cap === 3 && (etapaPasso === 'plantar' || etapaPasso === 'dormir-verde')) {
        dadosPasso = {
          sementes: { vento: true, agua: true, bicho: true },
          mudasFaltam: etapaPasso === 'dormir-verde'
            ? { samambaia: 0, coqueiro: 0, arvore: 0 }
            : { ...(expInicial.MUDAS_POR_NIVEL[nivelPasso] ?? expInicial.MUDAS_POR_NIVEL.desafio) },
          ovosProntos: etapaPasso === 'dormir-verde' ? ['folha'] : [],
        };
      }
      const terraPasso = (ehParte2Passo || (cap >= 3 && ['sementes', 'plantar', 'dormir-verde', 'ver', 'nome', 'esperar'].includes(etapaPasso)) || cap >= 4)
        ? circsCap3
        : [];
      const filhotesPasso = {};
      if (ehParte2Passo || cap >= 2) filhotesPasso.brasa = { nome: 'Fagulha', dia: 20 };
      if (ehParte2Passo || cap >= 3) filhotesPasso.nuvem = { nome: 'Garoa', dia: 20 };
      if (ehParte2Passo || cap >= 4) filhotesPasso.folha = { nome: 'Broto', dia: 21 };
      if (ehFimParte2) {
        filhotesPasso.agua = { nome: 'Marola', dia: 21 };
        filhotesPasso.cristal = { nome: 'Quartzo', dia: 22 };
        filhotesPasso.gelo = { nome: 'Geada', dia: 23 };
        filhotesPasso.lua = { nome: 'Luar', dia: 25 };
      }

      const parte2Passo = ehParte2Passo
        ? (ehFimParte2
          ? {
            ...expInicial.criarEstadoParte2(),
            capitulo: null,
            etapa: null,
            feitos: [4, 5, 6, 7],
            marcas: ['recife', 'cadeia', 'casinha', 'tartarugas'],
            recife: [0, 2, 4, 5, 7],
            ninho: { dia: 16 },
          }
          : {
            ...expInicial.criarEstadoParte2(),
            capitulo: cap,
            etapa: etapaPasso,
            marcas: cap === 4 && ['ver', 'ovo', 'nome'].includes(etapaPasso)
              ? ['recife']
              : (cap === 5 && ['ovo', 'nome'].includes(etapaPasso)
                ? ['recife', 'cadeia']
                : (cap === 6 && etapaPasso === 'nome'
                  ? ['recife', 'cadeia', 'casinha']
                  : (cap === 7 && etapaPasso === 'nome' ? ['recife', 'cadeia', 'casinha', 'tartarugas'] : []))),
            ninho: cap === 7 && ['pergunta', 'dormir', 'noite', 'nome'].includes(etapaPasso) ? { dia: 16 } : null,
          })
        : expInicial.criarEstadoParte2();

      estado = {
        ...estado,
        relogio: { dia: opcoesDev.diaNum ?? 20, hora: horaPasso },
        estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
        caderno: Object.fromEntries(ENTRADAS_ORIGINAIS.map(e => [e.id, { dia: 12, quadrado: 'D6' }])),
        descobertas: ENTRADAS_ORIGINAIS.map(e => e.id),
        mirantes: [...MIRANTES_IDS],
        amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }])),
        companhia: AMIGOS_IDS.includes(opcoesDev.companhia) ? opcoesDev.companhia : null,
        segredos: SEGREDOS_DADOS.map(s => s.id),
        relogioFeito: true,
        festival: true,
        ilhaNova: {
          ...estado.ilhaNova,
          aberta: true,
          dia: 20,
          fase: faseDev,
          capitulo: ehParte2Passo ? 4 : cap,
          etapa: ehParte2Passo ? 'esperar' : etapaPasso,
          bercario: (ehParte2Passo || cap >= 2) ? { x: expInicial.PRAIA_DO_BERCARIO.x, z: expInicial.PRAIA_DO_BERCARIO.z } : null,
          filhotes: filhotesPasso,
          terra: terraPasso,
          ciclo: (ehParte2Passo || cap >= 3)
            ? ['evaporacao', 'nuvem', 'chuva', 'rio']
            : (cap >= 2 ? (etapaPasso === 'nuvens' ? ['evaporacao'] : (['chuva', 'nome', 'dormir'].includes(etapaPasso) ? ['evaporacao', 'nuvem', 'chuva'] : [])) : []),
          dados: dadosPasso,
          parte2: parte2Passo,
        },
      };
      }
    } else if (faseDev !== null && expInicial) {
      if (estado.etapa === 'inicio') {
        const ninhoBase = LUGARES.find(l => l.id === 'ninho');
        estado = criarEstado({
          etapa: 'jogando',
          idade: opcoesDev.idade || 'adulto',
          poderes: opcoesDev.poderes.length ? opcoesDev.poderes : [...PODERES_IDS],
          nivel: opcoesDev.nivel || 'aventura',
          x: ninhoBase.x,
          z: ninhoBase.z,
          direcao: opcoesDev.direcao ?? 0,
          modo: 'chao',
        });
      }
      estado = {
        ...estado,
        ilhaNova: {
          ...estado.ilhaNova,
          aberta: true,
          dia: estado.ilhaNova?.dia ?? 20,
          fase: faseDev,
          capitulo: opcoesDev.vista === 'ovos' && !opcoesDev.estadoDemo ? 0 : (faseDev === 0 ? 0 : Math.min(3, faseDev)),
          etapa: faseDev === 0 ? 'mar' : estado.ilhaNova?.etapa ?? 'ver',
        },
      };
      if (opcoesDev.vista === 'ovos' && opcoesDev.estadoDemo) {
        const extrasCad = ['erupcao-no-mar', 'areia-preta', 'ilha-misteriosa', 'fumarola'];
        estado = {
          ...estado,
          estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
          caderno: Object.fromEntries([...ENTRADAS_ORIGINAIS.map(e => e.id), ...extrasCad].map(id => [id, { dia: 20, quadrado: 'C7' }])),
          descobertas: [...ENTRADAS_ORIGINAIS.map(e => e.id), ...extrasCad],
          ilhaNova: {
            ...estado.ilhaNova,
            capitulo: 2,
            etapa: 'chamar',
            bercario: { x: expInicial.PRAIA_DO_BERCARIO.x, z: expInicial.PRAIA_DO_BERCARIO.z },
            filhotes: { brasa: { nome: 'Fagulha', dia: 21 } },
            dados: { ...estado.ilhaNova.dados, ovosProntos: ['nuvem', 'folha'] },
          },
        };
      }
      if (['bercario', 'choca', 'filhotes'].includes(opcoesDev.vista)) {
        estado = {
          ...estado,
          ilhaNova: {
            ...estado.ilhaNova,
            aberta: true,
            fase: opcoesDev.vista === 'filhotes' ? 3 : 1,
            capitulo: opcoesDev.vista === 'filhotes' ? 3 : 1,
            etapa: opcoesDev.vista === 'choca' ? 'nome' : 'medir',
            bercario: { x: expInicial.PRAIA_DO_BERCARIO.x, z: expInicial.PRAIA_DO_BERCARIO.z },
            filhotes: opcoesDev.vista === 'filhotes'
              ? { brasa: { nome: 'Fagulha', dia: 21 }, nuvem: { nome: 'Garoa', dia: 22 }, folha: { nome: 'Broto', dia: 23 } }
              : {},
            dados: {},
          },
        };
      }
      if (['tubo', 'recife-cima', 'viveiro', 'recife', 'piscina', 'cadeia', 'casinha', 'casinha-blocos', 'tartaruga', 'tartaruguinhas', 'geral-parte2'].includes(opcoesDev.vista)) {
        const ehPiscina = opcoesDev.vista === 'piscina';
        const ehCadeia = opcoesDev.vista === 'cadeia';
        const ehCasinha = opcoesDev.vista === 'casinha';
        const ehTartaruguinhas = opcoesDev.vista === 'tartaruguinhas';
        const ehGeralParte2 = opcoesDev.vista === 'geral-parte2';
        estado = {
          ...estado,
          relogio: ehTartaruguinhas ? { dia: 17, hora: 19.6 } : estado.relogio,
          ilhaNova: {
            ...estado.ilhaNova,
            aberta: true,
            fase: 3,
            capitulo: 4,
            etapa: 'esperar',
            bercario: { x: expInicial.PRAIA_DO_BERCARIO.x, z: expInicial.PRAIA_DO_BERCARIO.z },
            filhotes: ehGeralParte2
              ? {
                brasa: { nome: 'Fagulha', dia: 21 },
                nuvem: { nome: 'Garoa', dia: 22 },
                folha: { nome: 'Broto', dia: 23 },
                agua: { nome: 'Marola', dia: 24 },
                cristal: { nome: 'Quartzo', dia: 25 },
                gelo: { nome: 'Geada', dia: 26 },
                lua: { nome: 'Luar', dia: 27 },
              }
              : { brasa: { nome: 'Fagulha', dia: 21 }, nuvem: { nome: 'Garoa', dia: 22 }, folha: { nome: 'Broto', dia: 23 } },
            dados: {},
            parte2: {
              ...expInicial.criarEstadoParte2(),
              feitos: ehGeralParte2 ? [4, 5, 6, 7] : [],
              marcas: ehGeralParte2
                ? ['recife', 'cadeia', 'casinha', 'tartarugas']
                : (ehPiscina ? ['recife'] : (ehCadeia ? ['cadeia'] : (ehCasinha ? ['casinha'] : []))),
              recife: (ehPiscina || ehGeralParte2) ? [0, 2, 4, 5, 7] : [],
              ninho: (ehTartaruguinhas || ehGeralParte2) ? { dia: 16 } : null,
            },
          },
        };
      }
    }
    if (faseDev !== null && faseDev >= 1 && expInicial) {
      const extraDev = expInicial.criarIlhaExtra?.(estado.ilhaNova) ?? expInicial.enriquecerIlhaExtra?.(expInicial.ilhaMisteriosa(faseDev));
      definirIlhasExtras(extraDev ? [extraDev] : []);
      definirMudasObstaculos(estado.ilhaNova?.mudas ?? []);
      if (opcoesDev.em && opcoesDev.em.y === undefined) {
        estado = {
          ...estado,
          posicao: {
            ...estado.posicao,
            y: Math.max(0, alturaDoTerreno(estado.posicao.x, estado.posicao.z)),
          },
        };
      }
      if (import.meta.env.DEV && opcoesDev.passo.startsWith('p3.')) {
        const subP3 = opcoesDev.passo.split('.')[1] || '';
        const p3Atual = estado.ilhaNova?.parte3;
        if (['escola-1', 'escola-2', 'escola-3', 'cochilo', 'grande-voo'].includes(subP3)) {
          const ordem = expInicial.ordemDaFila(estado.ilhaNova);
          const posAlvo = estado.posicao;
          const rad = (posAlvo.direcao * Math.PI) / 180;
          const fx = Math.sin(rad);
          const fz = -Math.cos(rad);
          if (subP3 === 'grande-voo') {
            let b = expInicial.criarBando(ordem, {
              x: posAlvo.x, y: posAlvo.y, z: posAlvo.z, giro: expInicial.giroDaDirecao(posAlvo.direcao), pose: 'voando',
            });
            for (let k = 0; k < 80; k += 1) {
              b = expInicial.passoDoBando(b, posAlvo, 1 / 30, { modo: 'v', chao: alturaDoTerreno });
            }
            bandoParte3 = b;
          } else if (subP3 === 'escola-1' && opcoesDev.parado && !opcoesDev.medir) {
            const circ = p3Atual.circulo;
            const nivelP = estado.nivel || 'desafio';
            const rC = expInicial.raioEfetivoCirculo(nivelP, false);
            const destinos = expInicial.posicoesNoCirculo(circ, ordem, rC);
            const aneis1 = expInicial.aneisDaLicao(1, nivelP, alturaDoTerreno, circ);
            const A = aneis1[0];
            const yC = Math.max(0, alturaDoTerreno(circ.x, circ.z));
            const b = expInicial.criarBando(ordem, posAlvo);
            ordem.forEach((esp, idx) => {
              if (idx < 3) {
                b.filhotes[esp] = { ...b.filhotes[esp], ...destinos[esp], pose: 'feliz' };
              } else {
                const u = 0.15 + (idx - 3) * 0.2;
                const nx = A.x + (circ.x - A.x) * u;
                const nz = A.z + (circ.z - A.z) * u;
                const ny = A.y + (yC + 1.5 - A.y) * u;
                b.filhotes[esp] = {
                  ...b.filhotes[esp],
                  x: nx,
                  y: ny,
                  z: nz,
                  giro: Math.atan2(circ.x - nx, circ.z - nz),
                  pose: idx < 5 ? 'planando' : 'voando',
                };
              }
            });
            bandoParte3 = b;
          } else {
            const inicioLider = {
              ...posAlvo,
              x: posAlvo.x - fx * 35,
              z: posAlvo.z - fz * 35,
            };
            let b = expInicial.criarBando(ordem, {
              x: inicioLider.x, y: inicioLider.y, z: inicioLider.z, giro: expInicial.giroDaDirecao(posAlvo.direcao), pose: 'voando',
            });
            const topoLua = p3Atual?.dados?.luaDormindo ? expInicial.topoPalmeiraCochilo() : null;
            const retidosDev = topoLua ? { lua: { ...topoLua, pose: 'sentado' } } : null;
            const passos = 45;
            for (let k = 1; k <= passos; k += 1) {
              const u = k / passos;
              const cur = {
                ...posAlvo,
                x: inicioLider.x + (posAlvo.x - inicioLider.x) * u,
                y: inicioLider.y + (posAlvo.y - inicioLider.y) * u,
                z: inicioLider.z + (posAlvo.z - inicioLider.z) * u,
                velocidade: 20,
              };
              b = expInicial.passoDoBando(b, cur, 1 / 30, { modo: 'fila', chao: alturaDoTerreno, retidos: retidosDev });
            }
            if (subP3 === 'cochilo') {
              const aneis3 = expInicial.aneisDaLicao(3, estado.nivel || 'desafio', alturaDoTerreno, p3Atual.circulo);
              const ult = aneis3[3];
              const P = expInicial.PALMEIRA_DO_COCHILO;
              ordem.filter(e => e !== 'lua').forEach((esp, idx) => {
                const bx = ult.x + Math.cos(idx * 1.05) * 6;
                const bz = ult.z + Math.sin(idx * 1.05) * 6;
                b.filhotes[esp] = {
                  ...b.filhotes[esp],
                  x: bx,
                  y: ult.y - 1 + (idx % 2),
                  z: bz,
                  giro: Math.atan2(P.x - bx, P.z - bz),
                  pose: 'planando',
                };
              });
            }
            bandoParte3 = b;
          }
        } else if (p3Atual?.etapa === 'abertura') {
          const yChao = Math.max(0, alturaDoTerreno(estado.posicao.x, estado.posicao.z));
          estado = { ...estado, posicao: { ...estado.posicao, y: yChao } };
        }
      }
    }
  }

  if (import.meta.env.DEV && passoN1 && expInicial) {
    const { aplicarPassoDoAlem } = await import('./alem-passos.js');
    estado = aplicarPassoDoAlem(estado, passoN1, { em: opcoesDev.em, direcao: opcoesDev.direcao });
  }

  // A página monta uma folha do mapa por vez, decidida aqui: onde ela está ou, na tela inicial, onde o salvo
  // está (V12). Trocar de folha é recarregar.
  const posicaoDeInicio = (estado.etapa === 'jogando' ? estado : salvoInicial.estado)?.posicao;
  const folhaDaCena = !vistaFixa && folhaDe(posicaoDeInicio?.x ?? 0) === 2 ? 2 : 1;
  const cenario = folhaDaCena === 2 ? alem().CENARIO_DO_ALEM : null;
  if (cenario) ceu.vestirFolha(cenario);
  /** Para onde a tela inicial olha e onde o mundo é montado primeiro. */
  const focoDoInicio = () => (folhaDaCena === 2 ? noChao(alem().ACAMPAMENTO) : aoLadoDe('ninho'));

  let focoInicial = { x: estado.posicao.x, z: estado.posicao.z };
  let detalheFixo = 0;

  if (vistaFixa) {
    const C_ILHA = expInicial?.ILHA_MISTERIOSA;
    const LADOS = expInicial?.LADOS;
    const CHEGADA = expInicial?.CHEGADA;
    const PRAIA_DO_BERCARIO = expInicial?.PRAIA_DO_BERCARIO;
    const GRAU_ILHA = Math.PI / 180;
    const noLadoIlha = (graus, d) => ({
      x: C_ILHA.x + Math.cos(graus * GRAU_ILHA) * d * C_ILHA.raio,
      z: C_ILHA.z + Math.sin(graus * GRAU_ILHA) * d * C_ILHA.raio,
    });
    switch (opcoesDev.vista) {
      case 'geral':
        focoInicial = opcoesDev.ilha !== null && C_ILHA ? { x: C_ILHA.x, z: C_ILHA.z } : { x: 0, z: 0 };
        detalheFixo = 4;
        break;
      case 'geral-parte2':
        if (C_ILHA) focoInicial = { x: C_ILHA.x, z: C_ILHA.z };
        detalheFixo = 4;
        break;
      case 'prologo':
        if (C_ILHA) focoInicial = { x: C_ILHA.x + 55, z: C_ILHA.z - 50 };
        break;
      case 'nasce':
        if (C_ILHA) focoInicial = noLadoIlha(LADOS.bercario, 1.75);
        break;
      case 'chegada':
        if (CHEGADA) focoInicial = { x: CHEGADA.x, z: CHEGADA.z };
        break;
      case 'amigos':
      case 'bercario':
      case 'choca':
      case 'filhotes':
        if (PRAIA_DO_BERCARIO) focoInicial = { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z };
        break;
      case 'chuva':
        if (C_ILHA) focoInicial = noLadoIlha(LADOS.riacho, 0.5);
        break;
      case 'terra': {
        const t0 = expInicial?.calcularCirculosDeTerra?.(PRAIA_DO_BERCARIO, 2)?.[0] ?? { x: -290.7, z: 399.2 };
        focoInicial = { x: t0.x, z: t0.z };
        break;
      }
      case 'coco':
        if (C_ILHA) focoInicial = noLadoIlha(LADOS.bercario, 1.3);
        break;
      case 'verde':
        if (C_ILHA) focoInicial = noLadoIlha(LADOS.bercario + 8, 0.82);
        break;
      case 'voo-junto':
        if (C_ILHA) focoInicial = noLadoIlha(LADOS.bercario + 32, 1.75);
        break;
      case 'tubo':
        if (expInicial?.TUBO) focoInicial = { x: expInicial.TUBO.x, z: expInicial.TUBO.z };
        break;
      case 'cadeia':
        if (expInicial?.CAPINZAL) focoInicial = { x: expInicial.CAPINZAL.x, z: expInicial.CAPINZAL.z };
        break;
      case 'recife-cima':
      case 'recife':
      case 'piscina':
        if (expInicial?.PISCINA) focoInicial = { x: expInicial.PISCINA.x, z: expInicial.PISCINA.z };
        break;
      case 'viveiro':
        if (expInicial?.VIVEIRO) focoInicial = { x: expInicial.VIVEIRO.x, z: expInicial.VIVEIRO.z };
        break;
      case 'casinha':
      case 'casinha-blocos':
        if (expInicial?.CASINHA) focoInicial = { x: expInicial.CASINHA.x, z: expInicial.CASINHA.z };
        break;
      case 'tartaruga':
      case 'tartaruguinhas':
        if (expInicial?.NINHO_TARTARUGA) focoInicial = { x: expInicial.NINHO_TARTARUGA.x, z: expInicial.NINHO_TARTARUGA.z };
        break;
      case 'dragoes':
      case 'especies':
      case 'segredos': {
        const b = aoLadoDe('campo-de-pouso');
        focoInicial = { x: b.x, z: b.z };
        break;
      }
      case 'ninho':
      case 'noite':
      case 'santuario': {
        const n = aoLadoDe('ninho');
        focoInicial = { x: n.x, z: n.z };
        break;
      }
      case 'chao': {
        const r = aoLadoDe('relogio-de-sol');
        focoInicial = { x: r.x, z: r.z };
        break;
      }
      case 'floresta': {
        const f = ILHAS.find(i => i.id === 'floresta');
        focoInicial = { x: f.x + 40, z: f.z + 60 };
        break;
      }
      case 'vulcao': {
        const b = aoLadoDe('braseiros');
        focoInicial = { x: b.x, z: b.z };
        break;
      }
      case 'gelo': {
        const m = aoLadoDe('mirante-gelo');
        focoInicial = { x: m.x, z: m.z };
        break;
      }
      case 'lagoa': {
        const l = ILHAS.find(i => i.id === 'lagoa');
        focoInicial = { x: l.x - 60, z: l.z + 40 };
        break;
      }
      case 'mergulho':
        focoInicial = { x: 445, z: 215 };
        break;
      case 'canion': {
        const c = aoLadoDe('cristais-cantantes');
        focoInicial = { x: c.x, z: c.z };
        break;
      }
      case 'ceu': {
        const ic = ILHAS_DO_CEU[0];
        focoInicial = { x: ic.x, z: ic.z };
        break;
      }
      case 'aneis':
        focoInicial = { x: -65, z: -75 };
        break;
      default:
        break;
    }
  } else if (estado.etapa !== 'jogando') {
    const n = focoDoInicio();
    focoInicial = { x: n.x, z: n.z };
  }

  const mudasIniciais = (estado.ilhaNova?.mudas?.length ? estado.ilhaNova.mudas : salvoInicial.estado?.ilhaNova?.mudas) ?? [];
  if (folhaDaCena === 2 && alem()?.orientarNoFundoDoPoco) {
    estado = alem().orientarNoFundoDoPoco(estado);
  }
  definirMudasObstaculos(mudasIniciais);
  const naFolha1 = folhaDaCena === 1;
  const furoDoFundo = !naFolha1 && alem()?.POCO_AZUL && alem()?.BURACO_AZUL
    ? { x: alem().BURACO_AZUL.x, z: alem().BURACO_AZUL.z, raio: alem().POCO_AZUL.raioFuroFundo }
    : null;
  const terreno = criarTerreno(cena, focoInicial, {
    detalheFixo, qualidade: opcoesDev.qualidade, folha: folhaDaCena, corDoFundo: cenario?.fundoDoMar, furoDoFundo,
  });
  const agua = criarAgua(cena, {
    hora: opcoesDev.hora, qualidade: opcoesDev.qualidade, foco: focoInicial, imediato: opcoesDev.parado,
    folha: folhaDaCena, tons: cenario?.mar,
  });
  const espalhar = criarEspalhamento(cena, { qualidade: opcoesDev.qualidade, mudas: mudasIniciais, folha: folhaDaCena });
  const relva = criarRelva(cena, { qualidade: opcoesDev.qualidade, folha: folhaDaCena });
  const bichos = naFolha1 ? criarBichos(cena) : bichosVazios();
  const amigosCena = naFolha1 ? criarAmigosCena(cena) : amigosVazios();
  const lugares = naFolha1
    ? criarLugares(cena, { braseirosAcesos: vistaFixa && opcoesDev.vista === 'vulcao' ? 2 : 0 })
    : lugaresVazios();
  let ilhaNovaCena = null;
  let ilhaParte2Cena = null;
  let ilhaParte3Cena = null;
  function garantirIlhaNovaCena() {
    if (!naFolha1) return null;
    const exp = expansao();
    if (!ilhaNovaCena && exp?.criarIlhaNovaCena) {
      ilhaNovaCena = exp.criarIlhaNovaCena(cena, { qualidade: rend.qualidade });
    }
    if (!ilhaParte2Cena && exp?.criarIlhaParte2Cena) {
      ilhaParte2Cena = exp.criarIlhaParte2Cena(cena, { qualidade: rend.qualidade });
    }
    if (!ilhaParte3Cena && exp?.criarIlhaParte3Cena) {
      ilhaParte3Cena = exp.criarIlhaParte3Cena(cena, { qualidade: rend.qualidade });
    }
    return ilhaNovaCena;
  }
  garantirIlhaNovaCena();
  const segredosCena = naFolha1 ? criarSegredosCena(cena) : segredosVazios();
  const efeitos = criarEfeitos(cena, { folha: folhaDaCena });
  const objetoNinho = lugares.objetos.ninho;
  const objetoOvo = objetoNinho?.userData?.ovo ?? null;

  // Rachaduras visuais no ovo (aparecem no 2.º toque)
  let rachaduraOvo = null;
  if (objetoOvo) {
    rachaduraOvo = new THREE.Group();
    const matRachadura = new THREE.MeshBasicMaterial({ color: 0x5b3a24 });
    const segs = [
      [[0.12, 0.72, 0.44], [0.1, 0.16, 0.04], [0.1, 0.2, 0.45]],
      [[-0.06, 0.68, 0.46], [0.14, 0.16, 0.04], [-0.1, -0.1, -0.5]],
      [[0.02, 0.56, 0.47], [0.12, 0.14, 0.04], [0, 0.05, 0.35]],
    ];
    for (const [pos, esc, rot] of segs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matRachadura);
      m.position.set(...pos);
      m.scale.set(...esc);
      m.rotation.set(...rot);
      rachaduraOvo.add(m);
    }
    rachaduraOvo.visible = false;
    objetoOvo.add(rachaduraOvo);
  }

  // 6 pedaços de casca que voam e somem em 1,5 s ao chocar
  const pedacosCasca = [];
  let tempoCasca = -1;
  let tempoBalancoOvo = 0;

  function soltarCasca() {
    if (!objetoNinho) return;
    const matCasca = new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.45, side: THREE.DoubleSide });
    const geoCasca = new THREE.ConeGeometry(0.28, 0.32, 5);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const m = new THREE.Mesh(geoCasca, matCasca);
      m.position.set(0, 0.9, 0);
      m.rotation.set(a, i, a * 0.5);
      objetoNinho.add(m);
      pedacosCasca.push({
        mesh: m,
        vx: Math.cos(a) * 2.4,
        vy: 3.0 + (i % 2) * 1.1,
        vz: Math.sin(a) * 2.4,
      });
    }
    tempoCasca = 0;
  }

  const animados = [];
  function porDragao({ especie = 'elis', idade = 0.5, cores, x, z, y, giro = 0, pose = 'parado', opcoes = {} }) {
    const d = montarDragao({ especie, idade, cores });
    const yChao = y ?? Math.max(0, alturaDoTerreno(x, z));
    d.raiz.position.set(x, yChao, z);
    d.raiz.rotation.y = giro;
    cena.add(d.raiz);
    animados.push({ dragao: d, pose, opcoes });
    return d;
  }

  let dragaoJogador = null;
  let blocoCarregado = null;
  let itensIlhaCarregados = null;
  let controleCamera = null;
  let alvoControle = [0, 0, 0];
  let focoAgua = focoInicial;

  function garantirItensIlhaNoDragao(d = dragaoJogador) {
    const exp = expansao();
    if (!d?.partes?.corpoG || !exp?.monteDeFolhas) return;
    if (!itensIlhaCarregados) {
      const folhasM = P.juntarComCores(exp.monteDeFolhas(0.45), { sombra: false });
      const cocoM = P.juntarComCores(exp.coco(), { sombra: false });
      cocoM.scale.setScalar(0.55);
      const frutaM = P.juntarComCores(exp.fruta(), { sombra: false });
      frutaM.scale.setScalar(0.95);
      const coralM = exp.mudaDeCoral ? P.juntarComCores(exp.mudaDeCoral(1), { sombra: false }) : new THREE.Group();
      coralM.scale.setScalar(1.8);
      const palhaM = exp.fardoDePalha ? P.juntarComCores(exp.fardoDePalha(), { sombra: false }) : new THREE.Group();
      palhaM.scale.setScalar(0.65);
      folhasM.visible = false;
      cocoM.visible = false;
      frutaM.visible = false;
      coralM.visible = false;
      palhaM.visible = false;
      itensIlhaCarregados = { folhas: folhasM, coco: cocoM, fruta: frutaM, coral: coralM, palha: palhaM };
    }
    const px = 0;
    const py = -d.parametros.P.corpoAlt * 0.28;
    const pz = d.parametros.P.corpoComp * 0.88;
    for (const mesh of Object.values(itensIlhaCarregados)) {
      mesh.position.set(px, py - 0.12, pz);
      d.partes.corpoG.add(mesh);
    }
  }

  function anexarBlocoNoDragao(d) {
    if (!d?.partes?.corpoG) return;
    if (!blocoCarregado) {
      blocoCarregado = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.46, 0.56),
        new THREE.MeshStandardMaterial({
          color: 0xb7ecff,
          transparent: true,
          opacity: 0.86,
          roughness: 0.18,
          metalness: 0.05,
        }),
      );
      blocoCarregado.castShadow = true;
      blocoCarregado.visible = false;
    }
    const px = 0;
    const py = -d.parametros.P.corpoAlt * 0.28;
    const pz = d.parametros.P.corpoComp * 0.88;
    blocoCarregado.position.set(px, py, pz);
    d.partes.corpoG.add(blocoCarregado);
    garantirItensIlhaNoDragao(d);
  }

  function garantirExpansaoEmSegundoPlano() {
    if (expansao()) {
      garantirIlhaNovaCena();
      garantirItensIlhaNoDragao();
      return Promise.resolve(expansao());
    }
    return carregarExpansao()
      .then((exp) => {
        garantirIlhaNovaCena();
        garantirItensIlhaNoDragao();
        return exp;
      })
      .catch(() => null);
  }

  let folhaRasgadaTela = null;
  let alemCena = null;
  let travessiaAtiva = null;
  function garantirCenaDoAlem() {
    if (alemCena || vistaFixa) return alemCena;
    const criar = alem()?.criarCenaDoAlem;
    if (!criar) return null;
    alemCena = criar(cena, { folha: folhaDaCena });
    controleCamera?.definirColunas(alemCena.colunasDaCamera);
    return alemCena;
  }

  /** Até onde a névoa da folha 2 deixa ver agora. Não sai de `cena.fog`, que vale 60 m debaixo d'água. */
  let nevoaDoAlem = null;
  // Segundos de névoa rápida: no susto do Dragão-Névoa, ela fecha em menos de 1 s e abre de novo logo depois (N5B).
  let nevoaRapida = 0;
  /** A cena da expansão “Além da névoa”, a névoa da folha 2 e o que ela esconde: um lugar só para todas as cenas. */
  /** Falas que esperam o som de antes (a mãe responde, depois o dragão-d’água comenta). Andam com o jogo, e não com a pausa. */
  const falasQueVem = [];

  function atualizarAlem(t, dt) {
    atualizarCasasNaCena(t, dt);
    if (!alemCena) return;
    alemCena.atualizar(t, estado, {
      fatorNoite: ultimoFatorNoite,
      movimentoReduzido: movReduzido(),
      posCam: camera.position,
      camera,
      fimNevoa: nevoaDoAlem?.[1],
      dt,
      aoAtualizarEstado: (novoEstado, evs) => {
        estado = novoEstado;
        if (evs?.length) processarEventosJogo(evs);
      },
      aoTocar: tocar,
    });
    for (const f of falasQueVem) f.falta -= dt;
    while (falasQueVem.length && falasQueVem[0].falta <= 0) processarEventosJogo([falasQueVem.shift().ev]);
    if (folhaDaCena !== 2) return;
    const alvo = alem().nevoaAlvoFolha2(estado, estado.posicao, ultimoFatorNoite);
    // 430 -> 650 m em 4 s, sem saltos; ao abrir o jogo, já começa no lugar certo
    const andar = (atual, ate, velocidade) => atual + Math.max(-velocidade * dt, Math.min(velocidade * dt, ate - atual));
    if (estado.alem?.etapa === 'morro' && (estado.alem.dados?.sustoT ?? 0) > 0) nevoaRapida = 1.5;
    else nevoaRapida = Math.max(0, nevoaRapida - dt);
    const [velIni, velFim] = nevoaRapida > 0 ? [80, 700] : [5, 55];
    nevoaDoAlem = nevoaDoAlem ? [andar(nevoaDoAlem[0], alvo[0], velIni), andar(nevoaDoAlem[1], alvo[1], velFim)] : alvo;
    ceu.definirNevoaDaFolha(nevoaDoAlem[0], nevoaDoAlem[1]);
    terreno.atualizarCorteNevoa(camera.position, nevoaDoAlem[1]);
    espalhar.atualizar(camera.position, { fimNevoa: nevoaDoAlem[1] });
  }

  function garantirFolhaRasgadaTela() {
    if (folhaRasgadaTela) return folhaRasgadaTela;
    const criar = alem()?.criarFolhaRasgadaTela;
    if (!criar) return null;
    folhaRasgadaTela = criar({
      // É o mapa da avó da Coruja, desenhado inteiro (como na R4), e não o que ela já explorou.
      desenharMapa: (canvasEl) => desenharMapa(canvasEl, { folha: 1 }),
      aoConcluir: () => {
        const fn = alem()?.concluirFolhaRasgada;
        if (!fn) return;
        const res = fn(estado);
        estado = res.estado;
        if (res.eventos?.length) processarEventosJogo(res.eventos);
        salvarAgora();
        teclas.clear();
      },
      aoFechar: () => {
        teclas.clear();
      },
    });
    return folhaRasgadaTela;
  }

  // ---------------- As sete casas (Parte 4) ----------------
  let casasCena = null;
  let olhaParaONorte = false;
  let casasTelas = null;

  /** O chão e as paredes novas entram no voo, na câmera e no capim (`pisos.js`, `obstaculos.js`). */
  function sincronizarCasasNoMundo() {
    definirPisosExtras(casas()?.pisosDasCasas?.(estado) ?? []);
    definirCasasObstaculos(casas()?.obstaculosDasCasas?.(estado) ?? []);
  }
  /** Só a folha 1 tem casas. */
  function garantirCenaDasCasas() {
    const mod = casas();
    if (!mod?.criarCenaDasCasas || vistaFixa) return;
    // As casas ficam na folha 1. Na outra, só as telas: o cartão “As sete casas” abre pelo caderno.
    if (naFolha1) casasCena ??= mod.criarCenaDasCasas(cena);
    casasTelas ??= mod.criarTelasDasCasas({
      obterEstado: () => estado,
      aoVerDesenhos: () => aplicarCasas(casas().concluirDesenhos(estado)),
      aoGuardarBrinquedo: (especie, dados) => {
        estado = casas().guardarDados(estado, especie, dados);
        salvarAgora();
      },
      aoConcluirBrinquedo: especie => aplicarCasas(casas().concluirBrinquedo(estado, especie)),
      aoGuardarObra: (blocos) => { estado = casas().guardarObraDeGelo(estado, blocos); },
      aoAcaoNuvem: (qual) => {
        const c = casas();
        if (qual === 'pena') aplicarCasas(c.soltarPenaDaNuvem(estado));
        else if (qual === 'descer') aplicarCasas(c.descerNaCasaDaNuvem(estado));
      },
      aoConfirmarConstelacao: (dados) => {
        const c = casas();
        aplicarCasas(c.concluirConstelacao(estado, dados));
        // Na primeira vez, quem acende as estrelas é a cena em que as luzes sobem.
        if (!cenaIlhaAtiva) sincronizarConstelacaoNoCeu();
        salvarAgora();
      },
      aoTirarFoto: () => pedirFoto(),
      semMovimento: movReduzido,
      aoFechar: () => {
        teclas.clear();
        hud.definirBussolaOculta?.(false);
        salvarAgora();
        devolverMarcas?.();
        devolverMarcas = null;
        if (dragaoJogador) dragaoJogador.raiz.visible = true;
        controleCamera.posicionarImediato(estado);
      },
      tocar,
    });
    if (!naFolha1) return;
    sincronizarCasasNoMundo();
    sincronizarConstelacaoNoCeu();
  }
  function sincronizarConstelacaoNoCeu() {
    const c = casas();
    const cons = estado?.casas?.constelacao;
    if (!c?.posicoesConstelacaoNoCeu || !cons?.linhas?.length || !naFolha1) {
      ceu.atualizarConstelacao?.(null);
      return;
    }
    ceu.atualizarConstelacao?.({ pontos: c.posicoesConstelacaoNoCeu(), linhas: cons.linhas });
  }
  function garantirCasasEmSegundoPlano() {
    return carregarCasas().then(() => garantirCenaDasCasas()).catch(() => null);
  }
  function aplicarCasas(res) {
    estado = res.estado;
    if (res.eventos?.length) processarEventosJogo(res.eventos);
    const pid = pistaAtual(estado);
    estado = { ...estado, pistaAtual: pid, pistaTexto: textoDaPista(pid, estado, estado.nivel).texto };
  }
  const lugarDoFilhoteNaCena = especie => ilhaParte3Cena?.posicoesFilhotes?.()?.[especie] ?? null;

  /** O balão do dono da casa: o que ele diz agora e os botões (`casas-passos.js`). */
  function abrirConversaDaCasa(especie) {
    const conversa = casas().conversaDaCasa(estado, especie);
    if (!conversa) return;
    abrirBalaoDeOpcoes({
      quem: casas().nomeDoDono(estado, especie),
      texto: conversa.texto,
      chip: expansao().criarChipFilhote(especie, 64),
      botoes: conversa.botoes.map(b => ({
        texto: b.texto,
        fazer: () => aplicarCasas(casas().responderConversaDaCasa(estado, especie, b.id, { origem: lugarDoFilhoteNaCena(especie) })),
      })),
    });
  }
  /** A fala nova da casa toma o lugar da anterior: elas contam a mesma história, em ordem. */
  function calarCasas() {
    descartarChave(filaFalas, 'casas');
    if (filaFalas.atual?.chave === 'casas') fecharConversaAtual();
  }
  function acionarCasas({ tipo, especie }) {
    const c = casas();
    calarCasas();
    if (tipo === 'casas-conversa' || tipo === 'casas-luz') abrirConversaDaCasa(especie);
    if (tipo === 'casas-pedir') aplicarCasas(c.comecarPedido(estado, lugarDoFilhoteNaCena(especie)));
    if (tipo === 'casas-construir') casasTelas?.abrirBrinquedo(especie, 'construir');
    if (tipo === 'casas-brinquedo') aplicarCasas(c.responderConversaDaCasa(estado, especie, 'comecar'));
    if (tipo === 'casas-subir-nuvem') aplicarCasas(c.subirNaNuvem(estado));
    if (tipo === 'casas-chover') aplicarCasas(c.choverDaNuvem(estado));
    if (tipo === 'casas-pena') aplicarCasas(c.soltarPenaDaNuvem(estado));
    if (tipo === 'casas-descer-nuvem') aplicarCasas(c.descerNaCasaDaNuvem(estado));
    if (tipo === 'casas-periscopio') casasTelas?.abrirBrinquedo('cristal', 'periscopio');
    if (tipo === 'casas-cristal-livre') casasTelas?.abrirBrinquedo('cristal', 'cristal-livre');
    if (tipo === 'casas-constelacao') casasTelas?.abrirConstelacao({ refazer: false });
    if (tipo === 'casas-refazer-constelacao') casasTelas?.abrirConstelacao({ refazer: true });
  }

  /** Um sopro do filhote até o alvo, com o som do poder da família dele. */
  function soprarDoFilhote(especie, de, alvo) {
    const dx = alvo.x - de.x;
    const dz = alvo.z - de.z;
    const d = Math.hypot(dx, dz) || 1;
    const boca = { x: de.x + (dx / d) * 0.7, y: de.y + 1.1, z: de.z + (dz / d) * 0.7 };
    const poder = PODER_DO_AMIGO[especie];
    efeitos.dispararSopro(poder, boca, { x: alvo.x - boca.x, y: alvo.y - boca.y, z: alvo.z - boca.z });
    tocar({ brasa: 'soproFogo', gelo: 'soproGelo' }[poder] ?? 'rajada');
  }

  /** `true` se o evento era da Parte 4. */
  function tratarEventoDasCasas(ev) {
    if (ev.tipo === 'casasNoMundo') sincronizarCasasNoMundo();
    else if (ev.tipo === 'casasPainel') casasTelas?.abrirBrinquedo(ev.especie, ev.painel);
    else if (ev.tipo === 'casaSopro') soprarDoFilhote(ev.especie, ev.de, ev.alvo);
    else if (ev.tipo === 'casaCorte') controleCamera.posicionarImediato(estado);
    else if (ev.tipo === 'casaDormirNoite') dormirAgora({ noNinho: false });
    else if (ev.tipo === 'casaCresceu') {
      const c = casas();
      tocar('vitoria');
      tempoFeliz = 3;
      casasTelas?.mostrarCresceu(ev.especie, ev.luzes);
      if (estado.casas?.etapa === 'luzes') convitePendente = c.FALAS_DAS_CASAS[c.ehNoiteCasas(estado) ? 'chamadoLuzesDeNoite' : 'chamadoLuzes'];
      abrirBalaoDeOpcoes({
        quem: c.nomeDoDono(estado, ev.especie),
        texto: c.HISTORIA_DAS_CASAS[ev.especie].falas.cresceu,
        chip: expansao().criarChipFilhote(ev.especie, 64),
        botoes: [{ texto: 'Que lindo!', fazer: () => casasTelas?.esconderCresceu() }],
      });
    }
  }

  /** O que a tela mostra num quadro da cena de crescer. Devolve onde ela está, para a página pôr o dragão. */
  function desenharCenaDaCasa(quadro, t) {
    const c = cenaIlhaAtiva;
    estado = { ...estado, casaCena: quadro.casaCena };
    if (c.tipo === 'sete-luzes') {
      if (quadro.fala && c.falaIdx !== quadro.idx + 1) {
        c.falaIdx = quadro.idx + 1;
        // A fala troca junto com a luz: na fila, só três dos sete falavam, e sempre atrasados.
        calarCasas();
        tocar('ponto');
        mostrarConversaCoruja(quadro.fala, 9, expansao()?.falanteFilhote?.(estado.ilhaNova, quadro.pisca) ?? null, 'casas');
      }
      return quadro.ela;
    }
    if (c.tipo === 'luzes-sobem') {
      ceu.atualizarConstelacao?.(quadro.ceu);
      return quadro.ela;
    }
    amigosCena.atualizar(t, estado, camera.position, { qualidade: rend.qualidade, companhiaEstado: quadro.pai });
    efeitos.atualizarCrescimento(quadro.crescendo, quadro.corpo);
    // As duas bocas sopram a lanterna: primeiro ele, depois ela.
    const { sopro } = quadro;
    if (sopro && c.sopros !== sopro.vez) {
      c.sopros = sopro.vez;
      if (sopro.quem === 'dono') soprarDoFilhote(c.especie, quadro.corpo, sopro.alvo);
      else {
        const boca = new THREE.Vector3(quadro.ela.x, quadro.ela.y + 1.6, quadro.ela.z);
        dragaoJogador?.partes?.boca?.getWorldPosition(boca);
        const { x, y, z } = sopro.alvo;
        efeitos.dispararSopro('brasa', boca, { x: x - boca.x, y: y - boca.y, z: z - boca.z });
        tocar('soproFogo');
      }
    }
    if (quadro.jovem && !c.cresceuSom) {
      c.cresceuSom = true;
      tocar('crescer');
    }
    if (quadro.fala && c.falaIdx === 0) {
      c.falaIdx = 1;
      mostrarConversaCoruja(quadro.fala, 4.5, ENTRADA_POR_ID[ENTRADA_DO_AMIGO[c.especie]]);
    }
    return quadro.ela;
  }

  /** Numa cena das sete luzes ou num brinquedo do céu, a bússola mostra para onde a câmera olha. */
  const direcaoDaCamera = new THREE.Vector3();
  function bussolaDaCamera() {
    camera.getWorldDirection(direcaoDaCamera);
    hud.atualizarBussola((Math.atan2(direcaoDaCamera.x, -direcaoDaCamera.z) * 180) / Math.PI, true, true);
  }
  /** Com um brinquedo aberto, o mundo para e a câmera fica em frente dele; ela sai de cena para não tapar. */
  /** Põe de volta a seta do Passeio, escondida enquanto o brinquedo está aberto. */
  let devolverMarcas = null;
  function quadroDoBrinquedo(t, dt) {
    casasTelas.atualizarBrinquedo(dt);
    hud.definirBussolaOculta?.(Boolean(casasTelas?.escondeBussola?.()));
    const painel = casasTelas.quadro();
    if (!painel) return;
    casasCena.enquadrarPainel(camera, painel);
    if (['lua', 'cristal', 'periscopio'].includes(painel.especie)) bussolaDaCamera();
    dragaoJogador.raiz.visible = false;
    devolverMarcas ??= efeitos.esconderMarcas();
    atualizarCasasNaCena(t, 0);
    ilhaParte3Cena?.atualizar?.(t, estado, camera.position, { movimentoReduzido: movReduzido(), bando: estado.bandoParte3 ?? bandoParte3, dt });
    ceu.focarSombra(camera.position.x, estado.posicao.y, camera.position.z);
    terreno.atualizar(camera.position);
    espalhar.atualizar(camera.position);
    agua.atualizar(t, camera.position.x, camera.position.z);
    relva.atualizar(t, camera.position, { congelarVento: movReduzido() });
  }

  function atualizarCasasNaCena(t, dt) {
    if (!casasCena) return;
    casasCena.atualizar(t, estado, { camera: camera.position, noite: ultimoFatorNoite > 0.5, painel: casasTelas.quadro(), qualidade: rend.qualidade });
    casasTelas.atualizar(dt, estado);
  }

  function garantirAlemEmSegundoPlano() {
    if (alem()) {
      garantirCenaDoAlem();
      return Promise.resolve(alem());
    }
    return carregarAlem()
      .then((mod) => {
        garantirCenaDoAlem();
        return mod;
      })
      .catch(() => null);
  }

  if (vistaFixa) {
    const C_ILHA = expInicial?.ILHA_MISTERIOSA;
    const LADOS = expInicial?.LADOS;
    const CHEGADA = expInicial?.CHEGADA;
    const FUMAROLAS = expInicial?.FUMAROLAS;
    const PRAIA_DO_BERCARIO = expInicial?.PRAIA_DO_BERCARIO;
    const GRAU_ILHA = Math.PI / 180;
    const noLadoIlha = (graus, d) => ({
      x: C_ILHA.x + Math.cos(graus * GRAU_ILHA) * d * C_ILHA.raio,
      z: C_ILHA.z + Math.sin(graus * GRAU_ILHA) * d * C_ILHA.raio,
    });
    const giroPara = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
    switch (opcoesDev.vista) {
      case 'geral':
        ceu.aplicarNevoa(1400, 3200);
        if (opcoesDev.ilha !== null && C_ILHA) {
          olhar([-120, 560, 900], [-170, 0, 300], 45);
          alvoControle = [-170, 0, 300];
          focoAgua = { x: C_ILHA.x, z: C_ILHA.z };
        } else {
          olhar([0, 1050, 980], [0, 0, -40], 45);
          alvoControle = [0, 0, -40];
          focoAgua = { x: 0, z: 0 };
        }
        ceu.configurarSombraGeral();
        break;
      case 'geral-parte2':
        if (!C_ILHA) break;
        ceu.aplicarNevoa(1400, 3200);
        olhar([C_ILHA.x + 150, 190, C_ILHA.z - 210], [C_ILHA.x - 5, 0, C_ILHA.z + 10], 45);
        alvoControle = [C_ILHA.x - 5, 0, C_ILHA.z + 10];
        focoAgua = { x: C_ILHA.x, z: C_ILHA.z };
        ceu.configurarSombraGeral();
        break;
      case 'prologo': {
        if (!C_ILHA) break;
        const p = { x: C_ILHA.x + 62, y: 22, z: C_ILHA.z - 38 };
        porDragao({ especie: 'elis', idade: 1, ...p, giro: giroPara(p.x, p.z, C_ILHA.x, C_ILHA.z), pose: 'planando', opcoes: { inclinacao: 0.12 } });
        olhar([C_ILHA.x + 100, 30, C_ILHA.z - 80], [C_ILHA.x, 16, C_ILHA.z], 55);
        alvoControle = [C_ILHA.x, 16, C_ILHA.z];
        break;
      }
      case 'nasce': {
        if (!C_ILHA) break;
        const camP = noLadoIlha(LADOS.bercario, 2.0);
        const dP = noLadoIlha(LADOS.bercario - 5, 1.7);
        porDragao({ especie: 'elis', idade: 1, ...dP, y: 44, giro: giroPara(dP.x, dP.z, C_ILHA.x, C_ILHA.z), pose: 'planando', opcoes: { inclinacao: 0.12 } });
        olhar([camP.x, 50, camP.z], [C_ILHA.x, 22, C_ILHA.z], 55);
        alvoControle = [C_ILHA.x, 22, C_ILHA.z];
        break;
      }
      case 'chegada': {
        if (!CHEGADA) break;
        const fum = FUMAROLAS[1];
        const y0 = Math.max(0, alturaDoTerreno(CHEGADA.x, CHEGADA.z));
        const n = Math.hypot(fum.x - CHEGADA.x, fum.z - CHEGADA.z);
        const fx = (fum.x - CHEGADA.x) / n;
        const fz = (fum.z - CHEGADA.z) / n;
        porDragao({ especie: 'elis', idade: 1, ...CHEGADA, y: y0, giro: giroPara(CHEGADA.x, CHEGADA.z, fum.x, fum.z), pose: 'parado' });
        olhar([CHEGADA.x - fx * 10 + fz * 2.5, y0 + 4.6, CHEGADA.z - fz * 10 - fx * 2.5], [CHEGADA.x + fx * 9, y0 + 3, CHEGADA.z + fz * 9], 52);
        alvoControle = [CHEGADA.x + fx * 9, y0 + 3, CHEGADA.z + fz * 9];
        break;
      }
      case 'amigos': {
        if (!PRAIA_DO_BERCARIO) break;
        const pr = PRAIA_DO_BERCARIO;
        porDragao({ especie: 'elis', idade: 1, x: pr.x + 12, z: pr.z - 10, giro: giroPara(pr.x + 12, pr.z - 10, pr.x, pr.z), pose: 'parado' });
        olhar([pr.x + 19, 10, pr.z - 16], [pr.x - 1, 3.2, pr.z + 1], 54);
        alvoControle = [pr.x - 1, 3.2, pr.z + 1];
        break;
      }
      case 'bercario': {
        if (!PRAIA_DO_BERCARIO) break;
        const pr = PRAIA_DO_BERCARIO;
        const dirMar = Math.atan2(CHEGADA.x - pr.x, CHEGADA.z - pr.z);
        porDragao({ especie: 'elis', idade: 1, x: pr.x + 4.5, z: pr.z + 3.5, giro: giroPara(pr.x + 4.5, pr.z + 3.5, pr.x, pr.z), pose: 'parado' });
        const cx = pr.x + Math.sin(dirMar) * 11;
        const cz = pr.z + Math.cos(dirMar) * 11;
        const y0 = Math.max(0, alturaDoTerreno(pr.x, pr.z));
        olhar([cx, y0 + 7, cz], [pr.x, y0 + 2.5, pr.z], 50);
        alvoControle = [pr.x, y0 + 2.5, pr.z];
        break;
      }
      case 'choca': {
        if (!PRAIA_DO_BERCARIO) break;
        const pr = PRAIA_DO_BERCARIO;
        const dirMar = Math.atan2(CHEGADA.x - pr.x, CHEGADA.z - pr.z);
        const ux = Math.sin(dirMar);
        const uz = Math.cos(dirMar);
        const px = Math.cos(dirMar);
        const pz = -Math.sin(dirMar);
        const fx = pr.x + ux * 3.35;
        const fz = pr.z + uz * 3.35;
        const camX = pr.x + ux * 9.5 + px * 1.2;
        const camZ = pr.z + uz * 9.5 + pz * 1.2;
        const y0 = Math.max(0, alturaDoTerreno(pr.x, pr.z));
        const yf = Math.max(0, alturaDoTerreno(fx, fz));
        olhar([camX, y0 + 2.4, camZ], [fx - px * 2.4, yf + 0.5, fz - pz * 2.4], 46);
        alvoControle = [fx - px * 2.4, yf + 0.5, fz - pz * 2.4];
        break;
      }
      case 'filhotes': {
        if (!PRAIA_DO_BERCARIO) break;
        const pr = PRAIA_DO_BERCARIO;
        const dirMar = Math.atan2(CHEGADA.x - pr.x, CHEGADA.z - pr.z);
        const y0 = Math.max(0, alturaDoTerreno(pr.x, pr.z));
        olhar([pr.x + Math.sin(dirMar) * 11, y0 + 3.4, pr.z + Math.cos(dirMar) * 11], [pr.x + Math.sin(dirMar) * 3.5, y0 + 0.9, pr.z + Math.cos(dirMar) * 3.5], 46);
        alvoControle = [pr.x + Math.sin(dirMar) * 3.5, y0 + 0.9, pr.z + Math.cos(dirMar) * 3.5];
        break;
      }
      case 'chuva': {
        if (!C_ILHA) break;
        const camP = noLadoIlha(LADOS.riacho - 10, 1.55);
        const dP = noLadoIlha(LADOS.riacho - 34, 0.95);
        porDragao({ especie: 'nuvem', idade: 1, ...dP, y: 78, giro: giroPara(dP.x, dP.z, C_ILHA.x, C_ILHA.z), pose: 'planando', opcoes: { inclinacao: 0.12 } });
        olhar([camP.x, 66, camP.z], [C_ILHA.x, 50, C_ILHA.z], 55);
        alvoControle = [C_ILHA.x, 50, C_ILHA.z];
        break;
      }
      case 'terra': {
        if (!PRAIA_DO_BERCARIO) break;
        const circs = expInicial.calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 2);
        const T = circs[0] ?? { x: -290.7, z: 399.2 };
        const U = circs[1] ?? { x: -296.1, z: 377.0 };
        const n = Math.hypot(U.x - T.x, U.z - T.z) || 1;
        const fx = (U.x - T.x) / n;
        const fz = (U.z - T.z) / n;
        const lx = fz;
        const lz = -fx;
        const yt = Math.max(0, alturaDoTerreno(T.x, T.z));
        porDragao({ especie: 'elis', idade: 1, x: T.x - fx * 3 - lx * 5, z: T.z - fz * 3 - lz * 5, giro: giroPara(T.x - fx * 3 - lx * 5, T.z - fz * 3 - lz * 5, T.x, T.z), pose: 'parado' });
        porDragao({ especie: 'folha', idade: 1, x: T.x + fx * 2 + lx * 5.5, z: T.z + fz * 2 + lz * 5.5, giro: giroPara(T.x + fx * 2 + lx * 5.5, T.z + fz * 2 + lz * 5.5, T.x, T.z), pose: 'parado' });
        olhar([T.x - fx * 8 + lx * 3, yt + 4.4, T.z - fz * 8 + lz * 3], [T.x + fx * 4, yt + 0.4, T.z + fz * 4], 50);
        alvoControle = [T.x + fx * 4, yt + 0.4, T.z + fz * 4];
        break;
      }
      case 'coco': {
        if (!C_ILHA) break;
        const P = noLadoIlha(LADOS.bercario, 0.97);
        const L = noLadoIlha(LADOS.bercario, 1.3);
        const n = Math.hypot(P.x - L.x, P.z - L.z) || 1;
        const fx = (P.x - L.x) / n;
        const fz = (P.z - L.z) / n;
        const lx = fz;
        const lz = -fx;
        porDragao({ especie: 'elis', idade: 1, x: L.x + fx * 6 + lx * 13, y: 6, z: L.z + fz * 6 + lz * 13, giro: giroPara(L.x + fx * 6 + lx * 13, L.z + fz * 6 + lz * 13, P.x, P.z), pose: 'planando', opcoes: { inclinacao: 0.12 } });
        olhar([L.x - fx * 6 + lx * 6, 5.5, L.z - fz * 6 + lz * 6], [L.x + fx * 16, 0, L.z + fz * 16], 52);
        alvoControle = [L.x + fx * 16, 0, L.z + fz * 16];
        break;
      }
      case 'verde': {
        if (!C_ILHA) break;
        const camP = noLadoIlha(LADOS.bercario + 14, 1.35);
        const dP = noLadoIlha(LADOS.bercario + 8, 0.95);
        porDragao({ especie: 'elis', idade: 1, ...dP, y: 18, giro: giroPara(dP.x, dP.z, C_ILHA.x, C_ILHA.z), pose: 'planando', opcoes: { inclinacao: 0.12 } });
        olhar([camP.x, 46, camP.z], [C_ILHA.x, 14, C_ILHA.z], 55);
        alvoControle = [C_ILHA.x, 14, C_ILHA.z];
        break;
      }
      case 'voo-junto': {
        if (!C_ILHA) break;
        const E = { ...noLadoIlha(LADOS.bercario + 32, 1.75), y: 26 };
        const n = Math.hypot(C_ILHA.x - E.x, C_ILHA.z - E.z);
        const fx = (C_ILHA.x - E.x) / n;
        const fz = (C_ILHA.z - E.z) / n;
        const lx = fz;
        const lz = -fx;
        const A = { x: E.x - fx * 4 + lx * 6, y: E.y + 1.5, z: E.z - fz * 4 + lz * 6 };
        const gM = giroPara(E.x, E.z, C_ILHA.x, C_ILHA.z);
        porDragao({ especie: 'elis', idade: 1, ...E, giro: gM, pose: 'voando' });
        porDragao({ especie: 'brasa', idade: 1, ...A, giro: giroPara(A.x, A.z, C_ILHA.x, C_ILHA.z), pose: 'planando', opcoes: { inclinacao: 0.12 } });
        olhar([E.x - fx * 13 + lx * 2, E.y + 5, E.z - fz * 13 + lz * 2], [E.x + fx * 30, E.y - 4, E.z + fz * 30], 55);
        alvoControle = [E.x + fx * 30, E.y - 4, E.z + fz * 30];
        break;
      }
      case 'casinha':
      case 'casinha-blocos': {
        const K = expInicial?.CASINHA;
        if (!K || !LADOS) break;
        const ehBlocos = opcoesDev.vista === 'casinha-blocos';
        const angE = (LADOS.sombra + 40) * GRAU_ILHA;
        const E = { x: K.x + Math.cos(angE) * 6, z: K.z + Math.sin(angE) * 6 };
        const angG = (LADOS.sombra - 55) * GRAU_ILHA;
        const G = { x: K.x + Math.cos(angG) * 4.6, z: K.z + Math.sin(angG) * 4.6 };
        const angF = LADOS.sombra * GRAU_ILHA;
        const F = { x: K.x + Math.cos(angF) * 6, z: K.z + Math.sin(angF) * 6 };
        const yK = Math.max(0, alturaDoTerreno(K.x, K.z));
        const yF = Math.max(0, alturaDoTerreno(F.x, F.z));
        porDragao({ especie: 'elis', idade: 1, x: E.x, y: Math.max(0, alturaDoTerreno(E.x, E.z)), z: E.z, giro: giroPara(E.x, E.z, K.x, K.z), pose: 'parado' });
        const dG = porDragao({ especie: 'gelo', idade: 1, x: G.x, y: Math.max(0, alturaDoTerreno(G.x, G.z)), z: G.z, giro: giroPara(G.x, G.z, E.x, E.z), pose: ehBlocos ? 'carregando' : 'parado' });
        if (ehBlocos && expInicial.blocoDeGelo) {
          const bl = P.juntarComCores(expInicial.blocoDeGelo(), { sombra: false });
          bl.position.set(0, 0.75, 1.15);
          dG.raiz.add(bl);
        }
        const n = Math.hypot(K.x - F.x, K.z - F.z) || 1;
        const fx = (K.x - F.x) / n;
        const fz = (K.z - F.z) / n;
        const camX = F.x - fx * 6 - fz * -3.5;
        const camZ = F.z - fz * 6 + fx * -3.5;
        olhar([camX, Math.max(Math.max(0, alturaDoTerreno(camX, camZ)), yF) + 3, camZ], [K.x, yK + 1.3, K.z], 52);
        alvoControle = [K.x, yK + 1.3, K.z];
        if (opcoesDev.tela === 'termometro-frio') {
          estado = {
            ...estado,
            posicao: { ...estado.posicao, x: E.x, y: Math.max(0, alturaDoTerreno(E.x, E.z)), z: E.z },
            pistaTexto: expInicial.PISTAS_PARTE_2?.['6.medir'] ?? estado.pistaTexto,
          };
        }
        break;
      }
      case 'tartaruga': {
        const N = expInicial?.NINHO_TARTARUGA;
        if (!N) break;
        const foraN = (ang, dist) => ({
          x: N.x + Math.cos(ang * GRAU_ILHA) * dist,
          z: N.z + Math.sin(ang * GRAU_ILHA) * dist,
        });
        const E = foraN(N.rumoDoMar + 180 - 35, 6.5);
        const L = foraN(N.rumoDoMar + 180 + 50, 6);
        const deRef = foraN(N.rumoDoMar + 180, 7);
        const n = Math.hypot(N.x - deRef.x, N.z - deRef.z) || 1;
        const fx = (N.x - deRef.x) / n;
        const fz = (N.z - deRef.z) / n;
        const camX = deRef.x - fx * 5 - fz * 2;
        const camZ = deRef.z - fz * 5 + fx * 2;
        const yN = Math.max(0, alturaDoTerreno(N.x, N.z));
        porDragao({ especie: 'elis', idade: 1, x: E.x, y: Math.max(0, alturaDoTerreno(E.x, E.z)), z: E.z, giro: giroPara(E.x, E.z, N.x, N.z), pose: 'parado' });
        porDragao({ especie: 'lua', idade: 1, x: L.x, y: Math.max(0, alturaDoTerreno(L.x, L.z)), z: L.z, giro: giroPara(L.x, L.z, N.x, N.z), pose: 'parado' });
        olhar([camX, Math.max(Math.max(0, alturaDoTerreno(camX, camZ)), Math.max(0, alturaDoTerreno(deRef.x, deRef.z))) + 3.6, camZ], [N.x, yN + 1.0, N.z], 55);
        alvoControle = [N.x, yN + 1.0, N.z];
        break;
      }
      case 'tartaruguinhas': {
        const N = expInicial?.NINHO_TARTARUGA;
        if (!N) break;
        const foraN = (ang, dist) => ({
          x: N.x + Math.cos(ang * GRAU_ILHA) * dist,
          z: N.z + Math.sin(ang * GRAU_ILHA) * dist,
        });
        const mar = foraN(N.rumoDoMar, 34);
        const camP = foraN(N.rumoDoMar + 160, 4);
        const E = foraN(N.rumoDoMar, 15);
        const alvoE = foraN(N.rumoDoMar, 60);
        const L = foraN(N.rumoDoMar - 70, 4);
        const fL = foraN(N.rumoDoMar - 45, 2.6);
        const elisD = porDragao({ especie: 'elis', idade: 1, x: E.x, y: 2.6, z: E.z, giro: giroPara(E.x, E.z, alvoE.x, alvoE.z), pose: 'planando' });
        definirBrilhoLua(elisD, 1);
        const luaD = porDragao({ especie: 'lua', idade: 1, x: L.x, y: Math.max(0, alturaDoTerreno(L.x, L.z)), z: L.z, giro: giroPara(L.x, L.z, mar.x, mar.z), pose: 'parado' });
        definirBrilhoLua(luaD, 0.6);
        const fLuaD = porDragao({ especie: 'lua', idade: 0, x: fL.x, y: Math.max(0, alturaDoTerreno(fL.x, fL.z)), z: fL.z, giro: giroPara(fL.x, fL.z, mar.x, mar.z), pose: 'parado' });
        definirBrilhoLua(fLuaD, 0.6);
        ceu.atualizarTempo(19.6, 17, { ehVistaFixa: true });
        olhar([camP.x, Math.max(0, alturaDoTerreno(camP.x, camP.z)) + 1.9, camP.z], [mar.x, 2.2, mar.z], 58);
        alvoControle = [mar.x, 2.2, mar.z];
        break;
      }
      case 'cadeia': {
        const K = expInicial?.CAPINZAL;
        if (!K || !LADOS) break;
        const angE = (LADOS.bercario + 34) * GRAU_ILHA;
        const E = { x: K.x + Math.cos(angE) * 6.5, z: K.z + Math.sin(angE) * 6.5 };
        const n = Math.hypot(K.x - E.x, K.z - E.z) || 1;
        const fx = (K.x - E.x) / n;
        const fz = (K.z - E.z) / n;
        const camX = E.x - fx * 8 - fz * -2.5;
        const camZ = E.z - fz * 8 + fx * -2.5;
        const angC = (LADOS.bercario - 20) * GRAU_ILHA;
        const C = { x: K.x + Math.cos(angC) * 5.5, z: K.z + Math.sin(angC) * 5.5 };
        const yK = Math.max(0, alturaDoTerreno(K.x, K.z));
        const yE = Math.max(0, alturaDoTerreno(E.x, E.z));
        const yC = Math.max(0, alturaDoTerreno(C.x, C.z));
        porDragao({ especie: 'elis', idade: 1, x: E.x, y: yE, z: E.z, giro: giroPara(E.x, E.z, K.x, K.z), pose: 'parado' });
        porDragao({ especie: 'cristal', idade: 1, x: C.x, y: yC, z: C.z, giro: giroPara(C.x, C.z, E.x, E.z), pose: 'parado' });
        olhar([camX, yE + 3.6, camZ], [K.x, yK + 2.2, K.z], 55);
        alvoControle = [K.x, yK + 2.2, K.z];
        break;
      }
      case 'tubo': {
        const T = expInicial?.TUBO;
        if (!T || !LADOS) break;
        const angE = LADOS.tubo * GRAU_ILHA;
        const E = { x: T.x + Math.cos(angE) * 8, z: T.z + Math.sin(angE) * 8 };
        const yE = Math.max(0, alturaDoTerreno(E.x, E.z));
        const angC = (LADOS.tubo + 38) * GRAU_ILHA;
        const C = { x: T.x + Math.cos(angC) * 6.5, z: T.z + Math.sin(angC) * 6.5 };
        const yC = Math.max(0, alturaDoTerreno(C.x, C.z));
        porDragao({ especie: 'elis', idade: 1, x: E.x, y: yE, z: E.z, giro: giroPara(E.x, E.z, T.x, T.z), pose: 'parado' });
        porDragao({ especie: 'cristal', idade: 1, x: C.x, y: yC, z: C.z, giro: giroPara(C.x, C.z, E.x, E.z), pose: 'parado' });
        const n = Math.hypot(T.x - E.x, T.z - E.z) || 1;
        const fx = (T.x - E.x) / n;
        const fz = (T.z - E.z) / n;
        olhar([E.x - fx * 9 - fz * 4, yE + 4.5, E.z - fz * 9 + fx * 4], [T.x, T.y + 2, T.z], 55);
        alvoControle = [T.x, T.y + 2, T.z];
        break;
      }
      case 'recife-cima': {
        const PISCINA = expInicial?.PISCINA;
        if (!PISCINA || !LADOS) break;
        const angP = (LADOS.piscina + 6) * GRAU_ILHA;
        const P = { x: PISCINA.x + Math.cos(angP) * 36, z: PISCINA.z + Math.sin(angP) * 36 };
        const angE = (LADOS.piscina - 14) * GRAU_ILHA;
        const E = { x: PISCINA.x + Math.cos(angE) * 26, z: PISCINA.z + Math.sin(angE) * 26 };
        porDragao({ especie: 'elis', idade: 1, x: E.x, y: 11, z: E.z, giro: giroPara(E.x, E.z, PISCINA.x, PISCINA.z), pose: 'planando', opcoes: { inclinacao: 0.12 } });
        olhar([P.x, 21, P.z], [PISCINA.x, -3, PISCINA.z], 55);
        alvoControle = [PISCINA.x, -3, PISCINA.z];
        break;
      }
      case 'viveiro': {
        const V = expInicial?.VIVEIRO;
        if (!V) break;
        const y0 = alturaDoTerreno(V.x, V.z);
        porDragao({ especie: 'agua', idade: 1, x: V.x + 3.5, y: -0.9, z: V.z - 2.5, giro: giroPara(V.x + 3.5, V.z - 2.5, V.x, V.z), pose: 'parado' });
        porDragao({ especie: 'elis', idade: 1, x: V.x - 4.5, y: -0.9, z: V.z - 2, giro: giroPara(V.x - 4.5, V.z - 2, V.x, V.z), pose: 'parado' });
        olhar([V.x - 7.5, 5.2, V.z + 7.5], [V.x + 0.5, y0 + 0.6, V.z - 0.5], 52);
        alvoControle = [V.x + 0.5, y0 + 0.6, V.z - 0.5];
        focoAgua = { x: V.x, z: V.z };
        break;
      }
      case 'recife': {
        const pedras = expInicial?.pedrasDoRecife?.() ?? [];
        const boas = pedras.filter(p => expInicial.pedraBoa(p.prof, 'aventura'));
        const [p1, p3] = [boas[0] ?? pedras[0], boas[1] ?? pedras[2]];
        if (!p1 || !p3 || !C_ILHA) break;
        const dx = C_ILHA.x - p1.x;
        const dz = C_ILHA.z - p1.z;
        const n = Math.hypot(dx, dz) || 1;
        const ux = dx / n;
        const uz = dz / n;
        const lx = -uz;
        const lz = ux;
        const sinal = Math.sign((p3.x - p1.x) * lx + (p3.z - p1.z) * lz) || 1;
        const cam = { x: p1.x + ux * 3.5 - lx * sinal * 5.5, z: p1.z + uz * 3.5 - lz * sinal * 5.5 };
        const mira = { x: p1.x + lx * sinal * 3, z: p1.z + lz * sinal * 3 };
        const E = { x: p1.x + ux * 0.5 + lx * sinal * 4.5, z: p1.z + uz * 0.5 + lz * sinal * 4.5 };
        const dE = porDragao({ especie: 'elis', idade: 1, x: E.x, y: alturaDoTerreno(E.x, E.z) + 1.8, z: E.z, giro: giroPara(E.x, E.z, p3.x, p3.z), pose: 'carregando' });
        if (expInicial.mudaDeCoral) {
          const coral = P.juntarComCores(expInicial.mudaDeCoral(1), { sombra: false });
          coral.scale.setScalar(2);
          coral.position.set(0, 0.9, 1.15);
          dE.raiz.add(coral);
        }
        ceu.definirSubmerso(true);
        olhar([cam.x, -1.6, cam.z], [mira.x, alturaDoTerreno(mira.x, mira.z) + 0.6, mira.z], 62);
        alvoControle = [mira.x, alturaDoTerreno(mira.x, mira.z) + 0.6, mira.z];
        focoAgua = { x: p1.x, z: p1.z };
        estado = {
          ...estado,
          posicao: { ...estado.posicao, x: E.x, y: alturaDoTerreno(E.x, E.z) + 1.8, z: E.z, modo: 'mergulho' },
          pistaTexto: expInicial.textoDaPistaParte2?.({
            ...estado,
            companhia: 'agua',
            ilhaNova: { ...estado.ilhaNova, parte2: { ...estado.ilhaNova.parte2, capitulo: 4, etapa: 'recife', dados: { faltam: 4 } } },
          }, estado.nivel, { pos: { x: E.x, z: E.z } })?.texto ?? estado.pistaTexto,
        };
        if (opcoesDev.profundidadeForcada === null) {
          opcoesDev.profundidadeForcada = Math.round(expInicial.profundidade(E.x, E.z) * 10) / 10;
        }
        break;
      }
      case 'piscina': {
        const PISCINA = expInicial?.PISCINA;
        if (!PISCINA || !LADOS) break;
        const E = {
          x: PISCINA.x + Math.cos((LADOS.piscina + 180) * GRAU_ILHA) * (PISCINA.raio + 8),
          z: PISCINA.z + Math.sin((LADOS.piscina + 180) * GRAU_ILHA) * (PISCINA.raio + 8),
        };
        const ovoEm = {
          x: PISCINA.x + Math.cos((LADOS.piscina + 150) * GRAU_ILHA) * 2.2,
          z: PISCINA.z + Math.sin((LADOS.piscina + 150) * GRAU_ILHA) * 2.2,
        };
        const ag = {
          x: PISCINA.x + Math.cos((LADOS.piscina - 40) * GRAU_ILHA) * 2.5,
          z: PISCINA.z + Math.sin((LADOS.piscina - 40) * GRAU_ILHA) * 2.5,
        };
        const yE = Math.max(0, alturaDoTerreno(E.x, E.z));
        porDragao({ especie: 'elis', idade: 1, x: E.x, y: yE, z: E.z, giro: giroPara(E.x, E.z, PISCINA.x, PISCINA.z), pose: 'parado' });
        porDragao({ especie: 'agua', idade: 1, x: ag.x, y: -0.85, z: ag.z, giro: giroPara(ag.x, ag.z, E.x, E.z), pose: 'parado' });
        porDragao({ especie: 'agua', idade: 0, x: ovoEm.x, y: 0.25, z: ovoEm.z, giro: giroPara(ovoEm.x, ovoEm.z, E.x, E.z), pose: 'parado' });
        if (expInicial.ovoDaEspecie) {
          const r = P.rocha(0x5a504c);
          r.scale.set(0.9, 0.45, 0.8);
          r.position.set(ovoEm.x, alturaDoTerreno(ovoEm.x, ovoEm.z), ovoEm.z);
          cena.add(r);
          const o = expInicial.ovoDaEspecie('agua', 0.95);
          o.rotation.z = 0.5;
          o.position.set(ovoEm.x - 0.1, 0.1, ovoEm.z);
          cena.add(o);
        }
        const n = Math.hypot(PISCINA.x - E.x, PISCINA.z - E.z) || 1;
        const fx = (PISCINA.x - E.x) / n;
        const fz = (PISCINA.z - E.z) / n;
        const camX = E.x - fx * 5.5 - fz * 3.5;
        const camZ = E.z - fz * 5.5 + fx * 3.5;
        const camY = Math.max(Math.max(0, alturaDoTerreno(camX, camZ)), yE) + 3;
        olhar([camX, camY, camZ], [PISCINA.x, -0.4, PISCINA.z], 55);
        alvoControle = [PISCINA.x, -0.4, PISCINA.z];
        focoAgua = { x: PISCINA.x, z: PISCINA.z };
        break;
      }
      case 'perto': {
        const y0 = Math.max(0, alturaDoTerreno(-48, 238));
        const d = porDragao({ idade: 1, x: -48, z: 238, y: y0, giro: 0.75, pose: 'parado' });
        if (opcoesDev.enfeite) aplicarEnfeiteDragao(d, opcoesDev.enfeite);
        olhar([-48 + 0.6, y0 + 2.5, 238 + 7.6], [-48, y0 + 1.75, 238], 42);
        alvoControle = [-48, y0 + 1.75, 238];
        break;
      }
      case 'costas': {
        const y0 = Math.max(0, alturaDoTerreno(-48, 238));
        const d = porDragao({ idade: 1, x: -48, z: 238, y: y0, giro: Math.PI - 0.5, pose: 'voando' });
        if (opcoesDev.enfeite) aplicarEnfeiteDragao(d, opcoesDev.enfeite);
        olhar([-48 + 0.4, y0 + 4, 238 + 8], [-48, y0 + 1.6, 238], 46);
        alvoControle = [-48, y0 + 1.6, 238];
        break;
      }
      case 'dragoes': {
        const b = aoLadoDe('campo-de-pouso');
        const y0 = b.y;
        porDragao({ idade: 0, x: b.x - 4.6, z: b.z + 1, y: y0, giro: 0.35, pose: 'parado' });
        porDragao({ idade: 0.5, x: b.x + 0.3, z: b.z, y: y0, giro: 0.15, pose: 'parado' });
        porDragao({ idade: 1, x: b.x + 6.8, z: b.z - 1.5, y: y0, giro: -0.25, pose: 'parado' });
        olhar([b.x + 1.2, y0 + 3.6, b.z + 15], [b.x + 1.2, y0 + 1.9, b.z], 42);
        alvoControle = [b.x + 1.2, y0 + 1.9, b.z];
        break;
      }
      case 'especies': {
        const b = aoLadoDe('campo-de-pouso');
        const y0 = b.y;
        const lista = ['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua'];
        lista.forEach((esp, i) => {
          porDragao({ especie: esp, idade: 0.75, x: b.x - 13.5 + i * 4.5, z: b.z + (i % 2) * 2.2 - 1, y: y0, giro: 0.35 - i * 0.1, pose: 'parado' });
        });
        olhar([b.x, y0 + 4.5, b.z + 19], [b.x, y0 + 1.8, b.z], 48);
        alvoControle = [b.x, y0 + 1.8, b.z];
        break;
      }
      case 'ninho': {
        const n = aoLadoDe('ninho');
        porDragao({ idade: 0, x: n.x + 4.2, z: n.z + 2.5, giro: -0.6, pose: 'feliz' });
        olhar([n.x + 6, n.y + 5, n.z + 15], [n.x + 2, n.y + 1.5, n.z + 1], 45);
        alvoControle = [n.x + 2, n.y + 1.5, n.z + 1];
        break;
      }
      case 'chao': {
        const r = aoLadoDe('relogio-de-sol');
        porDragao({ idade: 0.5, x: r.x - 7, z: r.z + 7, giro: 2.3, pose: 'andando' });
        olhar([r.x - 15, r.y + 7, r.z + 17], [r.x - 2, r.y + 1.5, r.z + 2], 48);
        alvoControle = [r.x - 2, r.y + 1.5, r.z + 2];
        break;
      }
      case 'floresta': {
        const f = ILHAS.find(i => i.id === 'floresta');
        const x = f.x + 40;
        const z = f.z + 60;
        porDragao({ especie: 'folha', idade: 0.8, x, z, giro: 0.4, pose: 'parado' });
        const c1 = P.juntar(P.cogumeloGigante(P.COR.cogumeloChapeu2, 7));
        c1.position.set(x - 6, alturaDoTerreno(x - 6, z - 4) - 0.2, z - 4);
        cena.add(c1);
        const c2 = P.juntar(P.cogumeloGigante(P.COR.cogumeloChapeu1, 5));
        c2.position.set(x + 7, alturaDoTerreno(x + 7, z - 6) - 0.2, z - 6);
        cena.add(c2);
        const y0 = alturaDoTerreno(x, z);
        olhar([x + 3, y0 + 6, z + 17], [x, y0 + 2.5, z], 50);
        alvoControle = [x, y0 + 2.5, z];
        break;
      }
      case 'vulcao': {
        const b = aoLadoDe('braseiros');
        porDragao({ especie: 'brasa', idade: 0.85, x: b.x + 1, z: b.z + 2, giro: 0.45, pose: 'parado' });
        olhar([b.x + 11, b.y + 8.5, b.z + 21], [b.x, b.y + 2.4, b.z], 52);
        alvoControle = [b.x, b.y + 2.4, b.z];
        break;
      }
      case 'gelo': {
        const m = aoLadoDe('mirante-gelo');
        porDragao({ especie: 'gelo', idade: 0.85, x: m.x + 7, z: m.z + 8, giro: 0.5, pose: 'parado' });
        const e = P.juntar(P.espinhosDeGelo());
        e.position.set(m.x + 13, m.y - 0.2, m.z + 4);
        cena.add(e);
        olhar([m.x + 13, m.y + 6, m.z + 24], [m.x + 4, m.y + 4, m.z - 4], 52);
        alvoControle = [m.x + 4, m.y + 4, m.z - 4];
        break;
      }
      case 'lagoa': {
        const l = ILHAS.find(i => i.id === 'lagoa');
        const x = l.x - 60;
        const z = l.z + 40;
        porDragao({ especie: 'agua', idade: 0.85, x, z, y: 0.2, giro: -0.8, pose: 'planando', opcoes: { inclinacao: 0.15 } });
        olhar([x + 12, 9, z + 16], [x - 2, 0.5, z - 2], 52);
        alvoControle = [x - 2, 0.5, z - 2];
        break;
      }
      case 'mergulho': {
        const cx = 445;
        const cz = 215;
        const chaoPerola = alturaDoTerreno(cx - 1.5, cz + 2.2);
        ceu.definirSubmerso(true);
        porDragao({ especie: 'agua', idade: 0.85, x: cx + 1.8, z: cz - 1.2, y: -2.2, giro: -0.65, pose: 'planando', opcoes: { inclinacao: 0.12 } });
        const perola = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 16, 12),
          new THREE.MeshStandardMaterial({ color: 0xfff7e6, emissive: 0xffe4a8, emissiveIntensity: 1.1, roughness: 0.12 }),
        );
        perola.position.set(cx - 1.5, chaoPerola + 0.5, cz + 2.2);
        cena.add(perola);
        olhar([cx - 1.6, -2.0, cz + 7.8], [cx + 0.6, -2.0, cz - 1.0], 56);
        alvoControle = [cx + 0.6, -2.0, cz - 1.0];
        focoAgua = { x: cx, z: cz };
        break;
      }
      case 'canion': {
        const c = aoLadoDe('cristais-cantantes');
        porDragao({ especie: 'cristal', idade: 0.85, x: c.x + 5, z: c.z + 7, giro: 0.2, pose: 'parado' });
        olhar([c.x + 9, c.y + 5, c.z + 19], [c.x + 2, c.y + 2.4, c.z + 2], 50);
        alvoControle = [c.x + 2, c.y + 2.4, c.z + 2];
        break;
      }
      case 'ceu': {
        const ic = ILHAS_DO_CEU[0];
        porDragao({ especie: 'nuvem', idade: 0.85, x: ic.x + 10, z: ic.z + 14, y: ic.y + 3.6, giro: 0.5, pose: 'parado' });
        porDragao({ idade: 0.5, x: ic.x + 20, z: ic.z + 20, y: ic.y + 9, giro: -2.6, pose: 'voando' });
        olhar([ic.x + 26, ic.y + 12, ic.z + 40], [ic.x + 10, ic.y + 4, ic.z + 10], 50);
        alvoControle = [ic.x + 10, ic.y + 4, ic.z + 10];
        break;
      }
      case 'aneis': {
        const ic = ILHAS_DO_CEU[0];
        const p1 = [-65, 134, -75];
        const p2 = [-32, 145, -56];
        const a1 = P.juntarComCores(P.anelDeVento(5.5, true), { sombra: false });
        a1.position.set(p1[0], p1[1], p1[2]);
        a1.lookAt(p2[0], p2[1], p2[2]);
        cena.add(a1);
        const a2 = P.juntarComCores(P.anelDeVento(5.5, false), { sombra: false });
        a2.position.set(p2[0], p2[1], p2[2]);
        a2.lookAt(-22, 155, -108);
        cena.add(a2);
        porDragao({ especie: 'elis', idade: 0.75, x: p1[0] - 8, y: p1[1] - 1.5, z: p1[2] - 5, giro: 2.1, pose: 'voando' });
        porDragao({ especie: 'nuvem', idade: 0.85, x: ic.x + 10, z: ic.z + 14, y: ic.y + 3.6, giro: 0.5, pose: 'parado' });
        olhar([p1[0] - 18, p1[1] + 5, p1[2] + 15], [p1[0] + 5, p1[1] + 1, p1[2] - 5], 54);
        alvoControle = [p1[0] + 5, p1[1] + 1, p1[2] - 5];
        break;
      }
      case 'noite': {
        const n = aoLadoDe('ninho');
        porDragao({ especie: 'lua', idade: 0.85, x: n.x + 9, z: n.z + 26, y: n.y + 15, giro: -1.35, pose: 'planando', opcoes: { inclinacao: 0.3 } });
        porDragao({ idade: 0.5, x: n.x + 2, z: n.z + 9, giro: 0.35, pose: 'sentado' });
        olhar([n.x - 2, n.y + 5, n.z - 9], [n.x + 4, n.y + 11, n.z + 30], 60);
        alvoControle = [n.x + 4, n.y + 11, n.z + 30];
        break;
      }
      case 'segredos': {
        const b = aoLadoDe('campo-de-pouso');
        const y0 = b.y;
        const modelos = SEGREDOS_DADOS.filter(s => s.id !== 'eco-que-responde');
        modelos.forEach((s, i) => {
          const col = i % 6;
          const lin = Math.floor(i / 6);
          const px = b.x - 15 + col * 6.0;
          const pz = b.z - 9.5 + lin * 6.2;
          const m = criarModeloSegredoEstudio(s.id);
          m.scale.setScalar(0.55);
          m.position.set(px, y0, pz);
          cena.add(m);
        });
        olhar([b.x, y0 + 16, b.z + 25], [b.x, y0 + 1.2, b.z - 0.5], 50);
        alvoControle = [b.x, y0 + 1.2, b.z - 0.5];
        break;
      }
      case 'santuario': {
        const n = aoLadoDe('ninho');
        estado = {
          ...estado,
          etapa: 'jogando',
          dragao: { ...estado.dragao, idade: 'jovem' },
          amigos: {
            folha: { etapa: 'amigo' },
            brasa: { etapa: 'amigo' },
            gelo: { etapa: 'amigo' },
            agua: { etapa: 'amigo' },
            cristal: { etapa: 'amigo' },
            nuvem: { etapa: 'amigo' },
            lua: { etapa: 'amigo' },
          },
          poderes: ['faro', 'brasa', 'gelo', 'mergulho', 'canto', 'rajada', 'lua'],
          segredos: ['ovo-dourado'],
        };
        porDragao({ idade: 0.5, x: n.x + 3, z: n.z + 4, giro: -0.4, pose: 'feliz' });
        olhar([n.x + 4, n.y + 22, n.z + 42], [n.x, n.y + 2, n.z], 55);
        alvoControle = [n.x, n.y + 2, n.z];
        break;
      }
      default:
        break;
    }
  } else {
    if (import.meta.env.DEV && opcoesDev.enfeite) {
      const lista = new Set(estado.dragao.enfeites ?? []);
      lista.add(opcoesDev.enfeite);
      estado = {
        ...estado,
        dragao: { ...estado.dragao, enfeites: [...lista], enfeiteUsado: opcoesDev.enfeite },
      };
    }
    const dadosIdade = DADOS_IDADE[estado.dragao.idade] ?? DADOS_IDADE.filhote;
    dragaoJogador = montarDragao({
      especie: 'elis',
      cores: estado.dragao.cores,
      idade: dadosIdade.idadeNum,
    });
    aplicarEnfeiteDragao(dragaoJogador, estado.dragao.enfeiteUsado);
    anexarBlocoNoDragao(dragaoJogador);
    dragaoJogador.raiz.name = 'dragao-jogador';
    cena.add(dragaoJogador.raiz);
    controleCamera = criarCamera(camera, canvas);
    if (!naFolha1 && alem()?.POCO_AZUL && alem()?.CAVERNA_AZUL) {
      controleCamera.definirBuracoAzul({
        poco: {
          x: alem().POCO_AZUL.x,
          z: alem().POCO_AZUL.z,
          raio: alem().POCO_AZUL.raio,
          fundoY: alem().POCO_AZUL.fundoY,
          raioLivre: alem().raioLivreNoPoco,
        },
        caverna: alem().CAVERNA_AZUL,
      });
    }
    if (alemCena) controleCamera.definirColunas(alemCena.colunasDaCamera);

    dragaoJogador.raiz.position.set(estado.posicao.x, estado.posicao.y, estado.posicao.z);
    dragaoJogador.raiz.rotation.y = Math.PI - (estado.posicao.direcao * Math.PI) / 180;
    if (estado.etapa === 'jogando') {
      controleCamera.posicionarImediato(estado);
      ceu.focarSombra(estado.posicao.x, estado.posicao.y, estado.posicao.z);
    }
  }

  // ---------------- Telas de interface (A4) ----------------
  const telaInicio = document.getElementById('tela-inicio');
  const telaNivel = document.getElementById('tela-nivel');
  const telaOvo = document.getElementById('tela-ovo');
  const elOvoFala = document.getElementById('ovo-fala');
  const telaNome = document.getElementById('tela-nome');
  const campoNome = document.getElementById('campo-nome-dragao');
  const telaPausa = document.getElementById('tela-pausa');
  const telaConfirmar = document.getElementById('tela-confirmar');
  const textoConfirmar = document.getElementById('texto-confirmar');
  const btnConfirmarSim = document.getElementById('btn-confirmar-sim');
  const btnConfirmarNao = document.getElementById('btn-confirmar-nao');
  const telaDormir = document.getElementById('tela-dormir');
  const btnDormirConfirmar = document.getElementById('btn-dormir-confirmar');
  const btnDormirCancelar = document.getElementById('btn-dormir-cancelar');
  const cortinaDormir = document.getElementById('cortina-dormir');
  const cortinaNevoa = document.getElementById('cortina-nevoa');
  const cortinaNevoaFala = document.getElementById('cortina-nevoa-fala');
  const pausaLinhaAlem = document.getElementById('pausa-linha-alem');
  const btnPausaVoltarNinho = document.getElementById('btn-pausa-voltar-ninho');
  const telaLembrete = document.getElementById('tela-lembrete');
  const avisoMundoQuebrado = document.getElementById('aviso-mundo-quebrado');
  const btnContinuarInicio = document.getElementById('btn-continuar-inicio');
  const avisoCopia = document.getElementById('pausa-aviso-copia');
  const inputAbrirCopia = document.getElementById('input-abrir-copia');
  const telaEmBreve = document.getElementById('tela-em-breve');
  const textoEmBreve = document.getElementById('texto-em-breve');
  const telaArmario = document.getElementById('tela-armario');
  const armarioCampoNome = document.getElementById('armario-campo-nome');
  const armarioInfo = document.getElementById('armario-estrelas-info');
  const armarioEnfeitesEl = document.getElementById('armario-enfeites');
  const btnFecharArmario = document.getElementById('btn-fechar-armario');
  const hudFestivalPular = document.getElementById('hud-festival-pular');
  const telaFestival = document.getElementById('tela-festival');
  const festivalSubtitulo = document.getElementById('festival-subtitulo');
  const festivalDias = document.getElementById('festival-dias');
  const festivalDescobertas = document.getElementById('festival-descobertas');
  const festivalEstrelas = document.getElementById('festival-estrelas');
  const festivalTempo = document.getElementById('festival-tempo');
  const btnContinuarFestival = document.getElementById('btn-continuar-festival');
  const telaAmigo = document.getElementById('tela-amigo');
  const amigoBalaoImg = document.getElementById('amigo-balao-img');
  const amigoBalaoTexto = document.getElementById('amigo-balao-texto');
  const btnAmigoBrincar = document.getElementById('btn-amigo-brincar');
  const btnAmigoVoar = document.getElementById('btn-amigo-voar');
  const pausaLinhaCompanhia = document.getElementById('pausa-linha-companhia');
  const btnPausaAteLogo = document.getElementById('btn-pausa-ate-logo');
  const telaNomeFilhote = document.getElementById('tela-nome-filhote');
  const filhoteOvoSvg = document.getElementById('filhote-ovo-svg');
  const filhoteTopoTexto = document.getElementById('filhote-topo-texto');
  const campoNomeFilhote = document.getElementById('campo-nome-filhote');
  const sugestoesFilhoteEl = document.getElementById('sugestoes-filhote');
  const btnProntoFilhote = document.getElementById('btn-pronto-filhote');

  const FIGURA_AMIGO_BALAO = {
    brasa: 'fogo',
    nuvem: 'nuvem',
    folha: 'pinheiro',
    gelo: 'floco',
    agua: 'gota',
    cristal: 'cristal',
    lua: 'lua',
  };
  let amigoBalao = null;
  let companhiaEstado = null;
  let companhiaVolta = null;
  let cenaIlhaAtiva = null;
  let nomeFilhoteEspecie = null;
  let cavandoAte = 0;

  let pausado = false;
  let avisoBreveAberto = false;
  let confirmarAberto = false;
  let dormirAberto = false;
  /** Da confirmação até a cortina abrir: o mundo para e nenhuma tecla vale. */
  let dormindo = false;
  let lembreteAberto = false;
  /** Outra aba gravou o mundo depois desta: esta para e não grava mais. */
  let outraAbaAberta = false;
  /** Outro mundo já está guardado e a página vai recarregar: o `pagehide` não pode gravar o de agora por cima. */
  let trocandoDeMundo = false;
  let armarioAberto = false;
  let cartaoFestivalAberto = false;
  let cartaoFinalAberto = false;
  let balaoFestaPendente = false;
  let ultimoMarcoFogos = -1;
  let cresceuNoFestival = false;
  let convitePendente = '';
  let lembreteMostrado = false;
  let tempoSessaoAtivo = 0;
  let tempoSemSalvar = 0;
  let registrouPassaporteSessao = false;
  let estrelasSessaoRegistradas = 0;
  let acaoConfirmarPendente = null;
  let salvoDisponivel = salvoInicial.existe ? salvoInicial.estado : null;

  let falaOvoAtual = formatarFala(FALAS_COMECAR.ovo, { exploradora: nomeDaCrianca() });
  let mostrandoNascimento = false;
  let tempoFeliz = 0;
  let tempoSoprando = 0;
  let tempoCrescimento = -1;
  let idadeAnteriorCrescimento = estado.dragao.idade;
  let idadeAlvoCrescimento = estado.dragao.idade;
  let trocouMalhaCrescimento = false;
  const temposMira = new Map();
  const dirCamVec = new THREE.Vector3();
  const teclas = new Set();

  function reconstruirDragaoJogador(novaIdade) {
    if (!dragaoJogador) return;
    const pos = dragaoJogador.raiz.position.clone();
    const rotY = dragaoJogador.raiz.rotation.y;
    if (blocoCarregado?.parent) blocoCarregado.parent.remove(blocoCarregado);
    if (itensIlhaCarregados) {
      for (const mesh of Object.values(itensIlhaCarregados)) {
        if (mesh?.parent) mesh.parent.remove(mesh);
      }
    }
    cena.remove(dragaoJogador.raiz);
    descartarDragao(dragaoJogador);
    const dadosIdade = DADOS_IDADE[novaIdade] ?? DADOS_IDADE.filhote;
    dragaoJogador = montarDragao({
      especie: 'elis',
      cores: estado.dragao.cores,
      idade: dadosIdade.idadeNum,
    });
    aplicarEnfeiteDragao(dragaoJogador, estado.dragao.enfeiteUsado);
    anexarBlocoNoDragao?.(dragaoJogador);
    dragaoJogador.raiz.position.copy(pos);
    dragaoJogador.raiz.rotation.y = rotY;
    dragaoJogador.raiz.name = 'dragao-jogador';
    cena.add(dragaoJogador.raiz);
  }

  /** Com qualquer uma destas abertas, o mundo e as falas ficam parados. */
  function temJanelaAberta() {
    return pausado || avisoBreveAberto || confirmarAberto || dormirAberto || dormindo || lembreteAberto || outraAbaAberta
      || armarioAberto || cartaoFestivalAberto || cartaoFinalAberto || Boolean(nomeFilhoteEspecie)
      || cadernoTela.estaAberto() || mapaTela.estaAberto() || Boolean(folhaRasgadaTela?.estaAberta?.())
      || Boolean(mesaDoMapaTela?.estaAberta?.()) || Boolean(reguaTela?.estaAberta?.())
      || Boolean(dancaTela?.estaAberta?.()) || Boolean(fracaoTela?.estaAberta?.())
      || Boolean(coresAzulTela?.estaAberta?.()) || Boolean(estalactiteTela?.estaAberta?.())
      || Boolean(nomeNevoaTela?.estaAberta?.()) || Boolean(mapaInteiroTela?.estaAberta?.())
      || Boolean(casasTelas?.estaAberta());
  }
  // A travessia NÃO é janela: o laço só anda o `fechar` quando não há janela aberta. As teclas param
  // durante ela e enquanto a cortina de névoa abre do outro lado (3.6), como no sono.
  let teclasParadasPelaNevoa = false;

  function abrirEmBreve(mensagem) {
    avisoBreveAberto = true;
    if (textoEmBreve) textoEmBreve.textContent = mensagem;
    if (telaEmBreve) telaEmBreve.hidden = false;
    tocar('clique');
  }

  const retratos = criarRetratos({
    renderer: rend.renderer,
    cena,
    obterDragaoJogador: () => dragaoJogador,
    ceu,
    obterRelogio: () => (vistaFixa ? null : estado.relogio),
  });
  const cadernoTela = criarCadernoTela({
    retratos,
    aoAbrirMapaInteiro: () => garantirMapaInteiroTela()?.abrir(estado),
    aoAbrirSeteCasas: () => {
      if (casasTelas) casasTelas.abrirCartaoSeteCasas();
      else garantirCasasEmSegundoPlano().then(() => casasTelas?.abrirCartaoSeteCasas());
    },
    aoFechar: () => {
      teclas.clear();
      const p2 = estado.ilhaNova?.parte2;
      if (p2?.capitulo === 5 && p2?.etapa === 'cadeia') {
        const resCadeia = expansao()?.marcarQuemComeQuemVisto?.(estado);
        if (resCadeia?.estado) {
          estado = resCadeia.estado;
          const pid = pistaAtual(estado);
          estado = { ...estado, pistaAtual: pid, pistaTexto: textoDaPista(pid, estado, estado.nivel).texto };
          if (resCadeia.eventos?.length) processarEventosJogo(resCadeia.eventos);
          salvarAgora();
        }
      }
    },
  });
  const mapaTela = criarMapaTela({
    aoFechar: () => {
      teclas.clear();
    },
    aoAlternarAlfinete: (ponto) => {
      estado = alternarAlfinete(estado, ponto);
      return estado;
    },
  });

  const filaFalas = criarFila();
  const registroFalas = [];
  let falaAtualReg = null;
  let ultimoMarcoRelogio = -1;

  function sincronizarRegistroFala(entrou, saiu) {
    const agora = estado.tempoDeJogo ?? 0;
    const real = performance.now() / 1000;
    if (saiu && falaAtualReg) {
      falaAtualReg.fim = agora;
      falaAtualReg.fimReal = real;
      falaAtualReg.decorrido = saiu.decorrido;
      falaAtualReg = null;
    }
    const alvo = entrou ?? (filaFalas.atual && !falaAtualReg ? filaFalas.atual : null);
    if (alvo && !falaAtualReg) {
      falaAtualReg = {
        texto: alvo.texto,
        prioridade: alvo.prioridade,
        inicio: agora,
        inicioReal: real,
        fim: null,
        fimReal: null,
        minimo: alvo.minimo,
        duracao: alvo.duracao,
      };
      registroFalas.push(falaAtualReg);
    }
  }

  /** `falante` é a entrada do caderno do amigo dragão que fala; sem ele, quem fala é a Coruja. */
  function mostrarConversaCoruja(texto, duracao = 9, falante = null, chave = null) {
    const tinhaAtual = Boolean(filaFalas.atual);
    const entrou = pedirFala(filaFalas, { texto, prioridade: 'historia', falante, duracao, chave });
    if (entrou && !tinhaAtual && filaFalas.atual) {
      sincronizarRegistroFala(filaFalas.atual, null);
    }
  }

  function mostrarFalaCompanhia(amigoId, texto) {
    const tinhaAtual = Boolean(filaFalas.atual);
    const falante = ENTRADA_POR_ID[ENTRADA_DO_AMIGO[amigoId]] ?? null;
    const entrou = pedirFala(filaFalas, { texto, prioridade: 'companhia', falante, duracao: 8 });
    if (entrou && !tinhaAtual && filaFalas.atual) {
      sincronizarRegistroFala(filaFalas.atual, null);
    }
  }

  function fecharConversaAtual() {
    if (!filaFalas.atual) return;
    const saiu = filaFalas.atual;
    const prox = fecharFalaAtual(filaFalas);
    sincronizarRegistroFala(prox, saiu);
  }

  // Avisos do voo (Apêndice A.3, “Avisos”): teto, limite, lava e o primeiro respingo.
  // Cada um aparece no máximo a cada `intervalo` segundos e nunca por cima do Relógio de Sol.
  const ultimoAviso = new Map();
  let jaRespingou = false;
  function mostrarAviso(chave, texto, intervalo = 10) {
    const etapaRelogio = estado.estadoRelogio?.etapa;
    if (etapaRelogio === 'animando' || etapaRelogio === 'esperando_pouso') return;
    const agora = estado.tempoDeJogo ?? 0;
    const ultimo = ultimoAviso.get(chave);
    if (ultimo !== undefined && agora - ultimo < intervalo) return;
    ultimoAviso.set(chave, agora);
    const tinhaAtual = Boolean(filaFalas.atual);
    const entrou = pedirFala(filaFalas, { texto, prioridade: 'aviso', duracao: 5, chave });
    if (entrou && !tinhaAtual && filaFalas.atual) {
      sincronizarRegistroFala(filaFalas.atual, null);
    }
  }

  /** Outro mundo: nada do anterior (falas, convite, tempos) pode valer nele. */
  function esquecerMundoAnterior() {
    if (falaAtualReg && falaAtualReg.fim === null) {
      falaAtualReg.fim = estado.tempoDeJogo ?? 0;
      falaAtualReg = null;
    }
    limparFila(filaFalas);
    companhiaEstado = null;
    companhiaVolta = null;
    cenaIlhaAtiva = null;
    if (hudFestivalPular && !estado.festivalEmCurso) hudFestivalPular.hidden = true;
    fecharBalaoAmigo();
    fecharNomeFilhote();
    cavandoAte = 0;
    convitePendente = '';
    balaoFestaPendente = false;
    fecharCartaoFinal();
    ultimoAviso.clear();
    temposMira.clear();
    ultimoMarcoRelogio = -1;
  }

  function tratarAvisoDoVoo(ev) {
    if (ev.tipo === 'teto') {
      mostrarAviso('teto', AVISOS.teto);
    } else if (ev.tipo === 'lava') {
      mostrarAviso('lava', AVISOS.lava, 60);
    } else if (ev.tipo === 'limite' && ev.motivo === 'filhote') {
      const faltam = Math.max(1, 8 - contagens(estado).total);
      mostrarAviso('filhote', formatarFala(AVISOS.longeNinho, { n: faltam }), 12);
    } else if (ev.tipo === 'limite') {
      mostrarAviso('mundo', AVISOS.limite, 12);
    } else if (ev.tipo === 'respingo' && !jaRespingou && !estado.poderes?.includes('mergulho')) {
      jaRespingou = true;
      mostrarAviso('respingo', formatarFala(AVISOS.respingo, { nome: estado.dragao.nome }), 0);
    }
  }

  function contextoInteracao() {
    camera.getWorldDirection(dirCamVec);
    return {
      posCamera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      dirCamera: { x: dirCamVec.x, y: dirCamVec.y, z: dirCamVec.z },
      posCompanhia: companhiaEstado ? { x: companhiaEstado.x, y: companhiaEstado.y, z: companhiaEstado.z } : null,
      posFilhotes: {
        ...(ilhaNovaCena?.posicoesFilhotes?.() ?? {}),
        ...(ilhaParte2Cena?.posicoesFilhotes?.() ?? {}),
        ...(ilhaParte3Cena?.posicoesFilhotes?.() ?? {}),
      },
    };
  }

  function avisoDeSegredo() {
    const b = segredoBloqueadoPerto(estado);
    return b ? `${b.icone} ${b.texto}` : '';
  }

  function calcularAcaoE() {
    return acaoPerto(estado, contextoInteracao());
  }

  function salvarAgora() {
    if (!podeSalvar || trocandoDeMundo || estado.etapa !== 'jogando') return false;
    tempoSemSalvar = 0; // se falhar, tenta de novo daqui a 15 s, e não a cada quadro
    const resultado = gravador.gravar(estado);
    if (resultado === 'outra-aba') avisarOutraAba();
    if (resultado === 'falhou') mostrarAviso('nao-salvou', AVISO_NAO_SALVOU, 60);
    return resultado === 'ok';
  }

  function avisarOutraAba() {
    if (outraAbaAberta) return;
    outraAbaAberta = true;
    teclas.clear();
    const tela = document.getElementById('tela-outra-aba');
    if (tela) tela.hidden = false;
    document.getElementById('btn-outra-aba-continuar')?.focus();
  }

  /** Ao voltar para esta aba, avisa logo, antes de ela jogar no mundo velho. */
  function conferirOutraAba() {
    if (podeSalvar && !modoDevEstado && !trocandoDeMundo && estado.etapa === 'jogando' && gravador.mudouFora()) avisarOutraAba();
  }

  function registrarPassaporteSePreciso(houveEvento = false) {
    if (!podeSalvar || modoDevEstado) return;
    const estrelas = estrelasDoPassaporte(estado);
    if (estrelas <= 0) return;
    if ((!registrouPassaporteSessao && houveEvento) || estrelas > estrelasSessaoRegistradas) {
      registrouPassaporteSessao = true;
      estrelasSessaoRegistradas = estrelas;
      estado = {
        ...estado,
        estrelasDoPassaporte: Math.max(estado.estrelasDoPassaporte || 0, estrelas),
      };
      registrarPartida('ilhas-dos-dragoes', { estrelas });
    }
  }

  let ultimoClimaCena = { posChuva: null, dirArcoIris: null, dirEstrelaCadente: null };
  let ultimoFatorNoite = 0;
  function sincronizarAmbienteDoTempo(t = 0) {
    if (vistaFixa) return;
    // No salto das baleias a câmera está fora da água, mesmo que ela tenha cantado mergulhando.
    const submersa = estado.posicao?.modo === 'mergulho' && cenaIlhaAtiva?.tipo !== 'azul-salto';
    const profSub = submersa && !naFolha1 ? Math.max(0, -(estado.posicao?.y ?? 0)) : 0;
    ceu.definirSubmerso(submersa, profSub);
    const h = estado.relogio?.hora ?? 9;
    const luzLuaCap7 = estado.ilhaNova?.parte2?.capitulo === 7
      && estado.ilhaNova?.parte2?.etapa === 'noite'
      && Boolean(estado.ilhaNova?.parte2?.dados?.luzAcesa);
    const brilho = luzLuaCap7 ? 1 : (estado.poderes?.includes('lua') && ehNoite(h) ? 0.35 : 0);
    definirBrilhoLua(dragaoJogador, brilho);
    const dia = estado.relogio?.dia ?? 1;
    const fatorNoite = ceu.atualizarTempo(h, dia, { ehVistaFixa: false });
    ultimoFatorNoite = fatorNoite;
    definirLuzDoDia(1 - fatorNoite);
    agua.atualizarNoite(fatorNoite);
    const climaAtual = estadoClima({ dia, hora: h });
    const il = estado.ilhaNova;
    if (il?.aberta && il.capitulo === 2 && (il.etapa === 'chuva' || (il.etapa === 'dormir' && (il.dados?.tempoChuva ?? 40) < 40)) && (il.dados?.tempoChuva ?? 0) >= 3) {
      climaAtual.chovendo = true;
      climaAtual.ilhaChuva = 'misteriosa';
    }
    if (import.meta.env.DEV && opcoesDev.arcoIris) {
      climaAtual.arcoIris = true;
    }
    const cadenteAtual = estrelaCadenteNoInstante({ dia, hora: h });
    // A chuva do dia é sempre numa ilha da folha 1: do outro lado não chove nem tem arco-íris.
    ultimoClimaCena = ceu.atualizarClima(naFolha1 ? climaAtual : null, cadenteAtual, t);
  }

  // Modo Automático (2.4 / C1): começa no Normal; mede de novo ao mudar de ilha e só rebaixa
  // para o Leve depois de 2 medidas ruins seguidas (> 22 ms).
  let medidorQualidade = criarMedidorQualidadeAuto();

  function qualidadeEfetiva(q) {
    if (q === 'auto') return medidorQualidade.rebaixado ? 'leve' : 'normal';
    return q;
  }

  /** O som não entra aqui: quem manda é o mudo do site, e só o botão da pausa (ou o site) o muda. */
  function aplicarOpcoesNoMotor() {
    const op = estado.opcoes ?? {};
    const qReal = qualidadeEfetiva(op.qualidade || 'auto');
    rend.aplicarQualidade(qReal);
    ceu.aplicarQualidade(qReal);
    agua.aplicarQualidade(qReal);
    espalhar.aplicarQualidade(qReal);
    relva.aplicarQualidade(qReal);
    terreno.aplicarQualidade(qReal);
    ilhaNovaCena?.aplicarQualidade?.(qReal);
    ilhaParte2Cena?.aplicarQualidade?.(qReal);
    ilhaParte3Cena?.aplicarQualidade?.(qReal);
  }

  function medirQualidadeAutomatica(dt) {
    if ((estado.opcoes?.qualidade ?? 'auto') !== 'auto' || medidorQualidade.rebaixado) return;
    const prox = ilhaMaisProxima(estado.posicao.x, estado.posicao.z);
    const ilhaId = prox.d <= 1.15 ? prox.ilha.id : null;
    const res = atualizarMedidorQualidadeAuto(medidorQualidade, {
      dt,
      voando: estado.posicao.modo === 'voo',
      ilhaId,
    });
    medidorQualidade = res.medidor;
    if (res.rebaixar) {
      aplicarOpcoesNoMotor();
      mostrarConversaCoruja(AVISOS.modoLeve, 5);
    }
  }

  function atualizarBotoesNivelInicio() {
    document.querySelectorAll('.cartao-nivel').forEach((outro) => {
      const ativo = outro.dataset.nivel === estado.nivel;
      outro.classList.toggle('cartao-nivel--ativo', ativo);
      outro.setAttribute('aria-checked', ativo ? 'true' : 'false');
    });
  }

  function atualizarPausaUI() {
    document.querySelectorAll('[data-pausa-nivel]').forEach((btn) => {
      btn.classList.toggle('pill-opcao--ativo', btn.dataset.pausaNivel === estado.nivel);
    });
    const qAtual = estado.opcoes?.qualidade || 'auto';
    document.querySelectorAll('[data-pausa-qualidade]').forEach((btn) => {
      btn.classList.toggle('pill-opcao--ativo', btn.dataset.pausaQualidade === qAtual);
    });
    const btnSom = document.getElementById('btn-pausa-som');
    if (btnSom) {
      const ligado = somLigado();
      btnSom.textContent = ligado ? '🔊 Som: ligado' : '🔇 Som: desligado';
      btnSom.classList.toggle('pill-opcao--ativo', ligado);
    }
    const btnMov = document.getElementById('btn-pausa-mov');
    if (btnMov) {
      const mov = Boolean(estado.opcoes?.movimentoReduzido);
      btnMov.textContent = `Movimento reduzido: ${mov ? 'sim' : 'não'}`;
      btnMov.classList.toggle('pill-opcao--ativo', mov);
    }
    const btnTeclas = document.getElementById('btn-pausa-teclas');
    if (btnTeclas) {
      const mostra = estado.opcoes?.mostrarTeclas !== false;
      btnTeclas.textContent = `Mostrar teclas: ${mostra ? 'sim' : 'não'}`;
      btnTeclas.classList.toggle('pill-opcao--ativo', mostra);
    }
    if (pausaLinhaCompanhia) {
      const idComp = estado.companhia;
      const filhote = estado.ilhaNova?.parte3?.passeio?.especie;
      const ativo = Boolean(filhote || (idComp && companhiaEstado));
      pausaLinhaCompanhia.hidden = !ativo;
      if (ativo && btnPausaAteLogo) {
        btnPausaAteLogo.textContent = filhote
          ? `Mandar ${estado.ilhaNova.filhotes?.[filhote]?.nome ?? 'o filhote'} para casa`
          : `Mandar o ${NOME_AMIGO[idComp] ?? 'amigo'} para casa`;
      }
    }
    if (pausaLinhaAlem) {
      pausaLinhaAlem.hidden = folhaDaCena !== 2;
    }
  }

  function sincronizarFocoBalao() {
    if (!amigoBalao) return;
    if (amigoBalao.fazer?.length === 1) {
      amigoBalao.foco = 0;
      btnAmigoBrincar?.classList.add('aviso-botao--foco');
      btnAmigoVoar?.classList.remove('aviso-botao--foco');
      btnAmigoBrincar?.focus();
      return;
    }
    const emBrincar = amigoBalao.foco === 0;
    btnAmigoBrincar?.classList.toggle('aviso-botao--foco', emBrincar);
    btnAmigoVoar?.classList.toggle('aviso-botao--foco', !emBrincar);
    (emBrincar ? btnAmigoBrincar : btnAmigoVoar)?.focus();
  }

  function fecharBalaoAmigo() {
    if (!amigoBalao && telaAmigo?.hidden !== false) {
      amigoBalao = null;
      return;
    }
    amigoBalao = null;
    if (telaAmigo) telaAmigo.hidden = true;
    document.activeElement?.blur?.();
    teclas.clear();
  }

  /**
   * O mesmo balão com outras duas respostas (a festa e os passeios da Parte 3). `figura` é o nome do SVG;
   * `chip`, a bolinha de um filhote no lugar dela. `botoes`: 2 × `{ texto, fazer }`; o primeiro vem com foco.
   */
  function abrirBalaoDeOpcoes({ quem, texto, figura = null, chip = null, botoes }) {
    fecharBalaoAmigo();
    teclas.clear();
    amigoBalao = { amigo: null, foco: 0, fazer: botoes.map(b => b.fazer) };
    trocarFiguraDoBalao(figura, chip);
    amigoBalaoTexto?.replaceChildren(
      Object.assign(document.createElement('strong'), { textContent: `${quem}: ` }),
      document.createTextNode(texto),
    );
    if (btnAmigoBrincar) btnAmigoBrincar.textContent = botoes[0].texto;
    if (btnAmigoVoar) {
      btnAmigoVoar.hidden = botoes.length < 2;
      if (botoes[1]) btnAmigoVoar.textContent = botoes[1].texto;
    }
    telaAmigo?.setAttribute('aria-label', quem);
    if (telaAmigo) telaAmigo.hidden = false;
    sincronizarFocoBalao();
  }

  function trocarFiguraDoBalao(figura, chip = null) {
    telaAmigo?.querySelector(':scope > .chip-filhote')?.remove();
    if (amigoBalaoImg) {
      amigoBalaoImg.hidden = Boolean(chip);
      if (figura) amigoBalaoImg.src = `/figuras/dragoes/${figura}.svg`;
    }
    if (chip) telaAmigo?.prepend(chip);
  }

  /** Responde o balão de opções: 0 é o primeiro botão. Devolve `false` se o balão é o do amigo. */
  function responderBalaoDeOpcoes(indice) {
    const fazer = amigoBalao?.fazer;
    if (!fazer) return false;
    fecharBalaoAmigo();
    fazer[indice]?.();
    return true;
  }

  function abrirBalaoAmigo(amigoId) {
    if (!amigoId || !NOME_AMIGO[amigoId]) return;
    teclas.clear();
    amigoBalao = { amigo: amigoId, foco: 1 };
    telaAmigo?.setAttribute('aria-label', 'Conversar com amigo dragão');
    if (btnAmigoBrincar) btnAmigoBrincar.textContent = 'Brincar';
    const nome = NOME_AMIGO[amigoId];
    const nomeCap = nome.charAt(0).toUpperCase() + nome.slice(1);
    trocarFiguraDoBalao(FIGURA_AMIGO_BALAO[amigoId] ?? 'dragao');
    if (amigoBalaoTexto) {
      const strong = document.createElement('strong');
      strong.textContent = `${nomeCap}: `;
      const frase = `Oi, ${estado.dragao?.nome || 'Faísca'}! Vamos brincar aqui ou voar juntos?`;
      amigoBalaoTexto.replaceChildren(strong, document.createTextNode(frase));
    }
    if (btnAmigoVoar) {
      btnAmigoVoar.hidden = false;
      btnAmigoVoar.textContent = estado.companhia === amigoId ? 'Até logo' : 'Voar comigo';
    }
    if (telaAmigo) telaAmigo.hidden = false;
    sincronizarFocoBalao();
  }

  function brincarComAmigo(id) {
    fecharBalaoAmigo();
    fecharNomeFilhote();
    cavandoAte = 0;
    const res = acaoAmigo(estado, { ...contextoInteracao(), acao: { tipo: 'santuario', amigo: id } });
    estado = res.estado;
    // O amigo que voa junto não está no poleiro: a brincadeira sai de onde ele está.
    const comp = companhiaEstado?.amigoId === id ? companhiaEstado : null;
    const eventos = comp
      ? res.eventos.map(ev => (ev.tipo === 'brincadeiraSantuario' ? { ...ev, pos: { x: comp.x, y: comp.y, z: comp.z } } : ev))
      : res.eventos;
    if (eventos.length > 0) processosBrincadeira(eventos);
  }

  function processosBrincadeira(eventos) {
    processarEventosJogo(eventos);
  }

  function mandarAmigoParaCasa({ salvar = true } = {}) {
    const exp = expansao();
    const idAtual = estado.companhia ?? companhiaEstado?.amigoId;
    if (companhiaEstado && idAtual && exp?.mandarCompanhiaParaCasa) {
      companhiaVolta = exp.mandarCompanhiaParaCasa(companhiaEstado, posicaoDoAmigo(estado, idAtual));
    }
    companhiaEstado = null;
    estado = { ...estado, companhia: null };
    atualizarPausaUI();
    if (salvar) salvarAgora();
  }

  function efetivarVoarComAmigo(id) {
    const exp = expansao();
    if (!exp?.criarCompanhia) return;
    if (companhiaEstado && companhiaEstado.amigoId !== id) {
      companhiaVolta = exp.mandarCompanhiaParaCasa(companhiaEstado, posicaoDoAmigo(estado, companhiaEstado.amigoId));
    }
    const origem = posicaoDoAmigo(estado, id);
    companhiaEstado = exp.criarCompanhia(id, estado.posicao, { origem });
    estado = exp.desfazerPasseioParte3?.(estado) ?? estado;
    estado = { ...estado, companhia: id };
    if (exp.escolherAmigoParte2) {
      estado = exp.escolherAmigoParte2(estado, id);
      const pid = pistaAtual(estado);
      estado = {
        ...estado,
        pistaAtual: pid,
        pistaTexto: textoDaPista(pid, estado, estado.nivel).texto,
      };
    }
    atualizarPausaUI();
    salvarAgora();
  }

  function voarOuVoltarComAmigo(id) {
    fecharBalaoAmigo();
    fecharNomeFilhote();
    cavandoAte = 0;
    if (estado.companhia === id) {
      mandarAmigoParaCasa();
      return;
    }
    const exp = expansao();
    if (!exp?.criarCompanhia) {
      carregarExpansao()
        .then((mod) => {
          if (!mod?.criarCompanhia) return;
          garantirIlhaNovaCena();
          garantirItensIlhaNoDragao();
          voarOuVoltarComAmigo(id);
        })
        .catch(() => {});
      return;
    }
    const troca = exp.precisaConfirmarTrocaParte2?.(estado, id);
    if (troca) {
      abrirConfirmacao(troca.pergunta, () => efetivarVoarComAmigo(id));
      return;
    }
    efetivarVoarComAmigo(id);
  }

  function acionarFocoBalaoAmigo() {
    if (!amigoBalao) return;
    const id = amigoBalao.amigo;
    tocar('clique');
    if (responderBalaoDeOpcoes(amigoBalao.foco)) return;
    if (amigoBalao.foco === 0) brincarComAmigo(id);
    else voarOuVoltarComAmigo(id);
  }

  btnAmigoBrincar?.addEventListener('click', () => {
    if (!amigoBalao) return;
    tocar('clique');
    if (responderBalaoDeOpcoes(0)) return;
    brincarComAmigo(amigoBalao.amigo);
  });

  btnAmigoVoar?.addEventListener('click', () => {
    if (!amigoBalao) return;
    tocar('clique');
    if (responderBalaoDeOpcoes(1)) return;
    voarOuVoltarComAmigo(amigoBalao.amigo);
  });

  btnPausaAteLogo?.addEventListener('click', () => {
    tocar('clique');
    const ateLogo = estado.ilhaNova?.parte3?.passeio ? expansao()?.darAteLogoParte3?.(estado) : null;
    if (ateLogo) {
      estado = ateLogo.estado;
      processarEventosJogo(ateLogo.eventos);
      atualizarPausaUI();
    } else mandarAmigoParaCasa();
  });

  function sincronizarCompanhiaAoCarregar() {
    const id = estado.companhia;
    const exp = expansao();
    if (estado.etapa === 'jogando' && id && AMIGOS_IDS.includes(id) && estado.amigos?.[id]?.etapa === 'amigo' && exp?.criarCompanhia) {
      companhiaEstado = exp.criarCompanhia(id, estado.posicao);
    } else {
      companhiaEstado = null;
      if (id && !exp?.criarCompanhia && estado.ilhaNova?.aberta) {
        garantirExpansaoEmSegundoPlano();
      } else if (id) {
        estado = { ...estado, companhia: null };
      }
    }
    companhiaVolta = null;
  }

  function executarDormirLuaCheia() {
    const expSono = expansao();
    if (!expSono?.dormirAteLuaCheia) return;
    dormirAberto = false;
    dormindo = true;
    teclas.clear();
    if (telaDormir) telaDormir.hidden = true;
    cortinaDormir?.classList.add('cortina-dormir--ativa');
    setTimeout(() => {
      estado = expSono.dormirAteLuaCheia(estado, dormirNoNinho);
      const pid = pistaAtual(estado);
      estado = { ...estado, pistaAtual: pid, pistaTexto: textoDaPista(pid, estado, estado.nivel).texto };
      const fala = expSono?.PISTAS_PARTE_2?.['7.noite'] ?? formatarFala(AVISOS.dormirNoite, { nome: estado.dragao.nome });
      salvarAgora();
      recarregarJogo({ continuar: true, cortina: true, falaVolta: fala });
    }, 900);
  }

  function aoAcaoParte2(tipo, valor) {
    if (tipo === 'dormir-lua') {
      executarDormirLuaCheia();
      return;
    }
    const exp = expansao();
    if (!exp?.tratarAcaoHudParte2) return;
    const res = exp.tratarAcaoHudParte2(estado, tipo, valor);
    estado = res.estado;
    if (res.eventos?.length) processarEventosJogo(res.eventos);
    const pid = pistaAtual(estado);
    estado = {
      ...estado,
      pistaAtual: pid,
      pistaTexto: textoDaPista(pid, estado, estado.nivel).texto,
    };
  }

  function iniciarCenaIlha(tipo, extra = {}) {
    if (estado.festivalEmCurso) return;
    limparCompanhia(filaFalas);
    teclas.clear();
    cenaIlhaAtiva = {
      tipo,
      t: 0,
      duracao: casasCena?.duracaoDaCena(tipo) ?? alemCena?.duracaoDaCena?.(tipo) ?? ilhaParte3Cena?.duracaoDaCena?.(tipo) ?? ilhaParte2Cena?.duracaoDaCena?.(tipo) ?? (tipo === 'chegada' ? 8 : (tipo === 'choca' ? 3.5 : 24)),
      falaIdx: 0,
      amigoFalando: null,
      ovosPostos: [],
      especie: extra.especie || 'brasa',
      depois: extra.depois ?? [],
      cascaSolta: false,
    };
    if (casasCena?.duracaoDaCena(tipo) || alemCena?.duracaoDaCena?.(tipo)) {
      // O passo do jogo para durante a cena: sem isto, a pista antiga ficava na tela até o fim do salto.
      const pid = pistaAtual(estado);
      estado = { ...estado, pistaAtual: pid, pistaTexto: textoDaPista(pid, estado, estado.nivel).texto };
    }
    if (hudFestivalPular && tipo !== 'choca') {
      if (hudFestivalPular.firstChild) hudFestivalPular.firstChild.textContent = 'Pular cena ';
      hudFestivalPular.hidden = false;
    }
  }

  function abrirNomeFilhote(especie) {
    const exp = expansao();
    const sugestoes = exp?.NOMES_DE_FILHOTE?.[especie];
    if (!especie || !sugestoes) return;
    nomeFilhoteEspecie = especie;
    teclas.clear();
    const [primeiro] = sugestoes;
    if (filhoteOvoSvg) {
      filhoteOvoSvg.replaceChildren(criarSvgDoOvo(especie, 44));
    }
    if (filhoteTopoTexto) {
      filhoteTopoTexto.replaceChildren(
        document.createTextNode('Nasceu o filhote do '),
        Object.assign(document.createElement('b'), { textContent: exp.OVOS_INFO?.[especie]?.amigo ?? especie }),
        document.createTextNode('!'),
      );
    }
    if (campoNomeFilhote) {
      campoNomeFilhote.value = '';
      campoNomeFilhote.placeholder = primeiro;
    }
    if (sugestoesFilhoteEl) {
      sugestoesFilhoteEl.replaceChildren(...sugestoes.map((nomeSug, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `botao-sugestao${idx === 0 ? ' botao-sugestao--ativo' : ''}`;
        btn.textContent = nomeSug;
        btn.addEventListener('click', () => {
          tocar('clique');
          if (campoNomeFilhote) campoNomeFilhote.value = nomeSug;
          sugestoesFilhoteEl.querySelectorAll('.botao-sugestao').forEach(b => b.classList.toggle('botao-sugestao--ativo', b === btn));
        });
        return btn;
      }));
    }
    if (telaNomeFilhote) telaNomeFilhote.hidden = false;
    campoNomeFilhote?.focus();
  }

  function fecharNomeFilhote() {
    nomeFilhoteEspecie = null;
    if (telaNomeFilhote) telaNomeFilhote.hidden = true;
    document.activeElement?.blur?.();
    teclas.clear();
  }

  function submeterNomeFilhote() {
    if (!nomeFilhoteEspecie) return;
    const esp = nomeFilhoteEspecie;
    const texto = campoNomeFilhote?.value ?? '';
    fecharNomeFilhote();
    const exp = expansao();
    if (!exp?.confirmarNomeFilhote) return;
    const res = exp.confirmarNomeFilhote(estado, esp, texto);
    estado = res.estado;
    tocar('vitoria');
    processarEventosJogo(res.eventos);
    const pid = pistaAtual(estado);
    estado = {
      ...estado,
      pistaAtual: pid,
      pistaTexto: textoDaPista(pid, estado, estado.nivel).texto,
    };
    salvarAgora();
    if (controleCamera) controleCamera.posicionarImediato(estado);
  }

  btnProntoFilhote?.addEventListener('click', submeterNomeFilhote);
  campoNomeFilhote?.addEventListener('keydown', (e) => {
    if (e.code === 'Enter' && !e.isComposing) {
      e.preventDefault();
      submeterNomeFilhote();
    }
  });

  /** O que as cenas das casas precisam saber do jogo: o desenho dela e quem chocou primeiro. */
  const opcoesDaCenaDasCasas = () => ({
    movimentoReduzido: movReduzido(),
    linhas: estado.casas?.constelacao?.linhas ?? [],
    ordem: expansao()?.ordemDaFila?.(estado.ilhaNova),
  });

  function finalizarCenaIlha() {
    if (!cenaIlhaAtiva) return;
    const tipo = cenaIlhaAtiva.tipo;
    const { especie: especieChoca, depois } = cenaIlhaAtiva;
    cenaIlhaAtiva = null;
    ilhaNovaCena?.atualizarCenaAmigos?.(0, 0, 24, camera.position, { ativo: false });
    ilhaNovaCena?.atualizarCenaOvos?.(0, 0, 24, camera.position, estado.ilhaNova?.bercario, { ativo: false });
    ilhaNovaCena?.atualizarCenaChoca?.(0, 0, especieChoca, estado.ilhaNova?.bercario, { ativo: false });
    ilhaParte2Cena?.encerrarCenas?.();
    ilhaParte3Cena?.encerrarCenas?.();
    if (hudFestivalPular && !estado.festivalEmCurso) {
      hudFestivalPular.hidden = true;
      if (hudFestivalPular.firstChild) hudFestivalPular.firstChild.textContent = 'Pular a festa ';
    }
    if (tipo === 'amigos') {
      const exp = expansao();
      if (exp?.concluirCenaAmigos) estado = exp.concluirCenaAmigos(estado);
      const pid = pistaAtual(estado);
      estado = {
        ...estado,
        pistaAtual: pid,
        pistaTexto: textoDaPista(pid, estado, estado.nivel).texto,
      };
      salvarAgora();
    } else if (tipo === 'ovos') {
      estado = {
        ...estado,
        ilhaNova: { ...estado.ilhaNova, etapa: 'nome' },
      };
      salvarAgora();
      iniciarCenaIlha('choca', { especie: 'brasa' });
      return;
    } else if (tipo === 'choca') {
      if (especieChoca === 'brasa') estado = { ...estado, ilhaNova: { ...estado.ilhaNova, etapa: 'nome' } };
      else if (especieChoca === 'nuvem') estado = { ...estado, ilhaNova: { ...estado.ilhaNova, etapa: 'nome' } };
      else if (especieChoca === 'folha') estado = { ...estado, ilhaNova: { ...estado.ilhaNova, etapa: 'nome' } };
      abrirNomeFilhote(especieChoca);
      return;
    } else if (casasCena?.duracaoDaCena(tipo)) {
      efeitos.atualizarCrescimento(0, estado.posicao);
      if (filaFalas.atual) fecharConversaAtual();
      if (tipo === 'sete-luzes') {
        estado = { ...estado, casaCena: null };
        casasTelas?.abrirConstelacao({ refazer: false });
        return;
      }
      if (tipo === 'luzes-sobem') {
        // Ela pode ter pulado: o fundo do cartão (e da foto) é sempre o último quadro, com a constelação inteira.
        const t = estado.tempoDeJogo ?? 0;
        const fim = casasCena.quadroDaCena(tipo, casasCena.duracaoDaCena(tipo), null, camera, opcoesDaCenaDasCasas());
        ilhaParte3Cena?.atualizar?.(t, { ...estado, casaCena: fim.casaCena }, camera.position, { movimentoReduzido: movReduzido(), dt: 0 });
        dragaoJogador.raiz.position.set(fim.ela.x, fim.ela.y, fim.ela.z);
        dragaoJogador.raiz.rotation.y = Math.PI - (fim.ela.direcao * Math.PI) / 180;
        estado = { ...estado, casaCena: null };
        sincronizarConstelacaoNoCeu();
        mostrarConversaCoruja(casas().FALAS_DAS_CASAS.viraramEstrelas, 9);
        if (depois.length) processarEventosJogo(depois);
        casasTelas?.abrirCartaoSeteCasas();
        salvarAgora();
        return;
      }
      // Ela fica onde a cena a deixou: no lugar de antes, podia estar em cima do dono da casa.
      estado = { ...estado, posicao: { ...estado.posicao, ...casasCena.lugarDelaNoFim(especieChoca), velocidade: 0, vy: 0 } };
      aplicarCasas(casas().concluirCrescer(estado, especieChoca));
      salvarAgora();
    } else if (alemCena?.duracaoDaCena?.(tipo)) {
      alemCena.encerrarCenas();
      sincronizarAmbienteDoTempo();
      if (tipo === 'nevoa-final' && alem()?.concluirCenaNevoaFinal) {
        const resFim = alem().concluirCenaNevoaFinal(estado);
        estado = resFim.estado;
        processarEventosJogo(resFim.eventos);
      }
      salvarAgora();
    } else if (ilhaParte2Cena?.duracaoDaCena?.(tipo)) {
      const fimP2 = expansao()?.fecharCenaParte2?.(estado, tipo);
      if (fimP2) estado = fimP2.estado;
      salvarAgora();
      if (fimP2?.nome) {
        abrirNomeFilhote(fimP2.nome);
        return;
      }
    } else if (ilhaParte3Cena?.duracaoDaCena?.(tipo)) {
      const fimP3 = expansao()?.fecharCenaParte3?.(estado, tipo);
      if (fimP3) {
        estado = fimP3.estado;
        if (fimP3.eventos?.length) processarEventosJogo(fimP3.eventos);
      }
      const pid = pistaAtual(estado);
      estado = {
        ...estado,
        pistaAtual: pid,
        pistaTexto: textoDaPista(pid, estado, estado.nivel).texto,
      };
      salvarAgora();
    }
    if (controleCamera) controleCamera.posicionarImediato(estado);
  }

  function abrirConfirmacao(mensagem, aoConfirmar) {
    confirmarAberto = true;
    acaoConfirmarPendente = aoConfirmar;
    if (textoConfirmar) textoConfirmar.textContent = mensagem;
    if (telaConfirmar) telaConfirmar.hidden = false;
  }

  function fecharConfirmacao() {
    confirmarAberto = false;
    acaoConfirmarPendente = null;
    if (telaConfirmar) telaConfirmar.hidden = true;
  }

  function processarEventosJogo(eventos) {
    let salvarPorEvento = false;
    let teveDescoberta = false;
    for (const ev of eventos) {
      if (ev.tipo.startsWith('casa')) tratarEventoDasCasas(ev);
      if (ev.tipo === 'respingo') tocar('respingo');
      if (ev.tipo === 'estrela') {
        salvarPorEvento = true;
        efeitos.puxarEstrela(ev.indice);
        tocar('estrela');
        if (ev.novoEnfeite) {
          mostrarAviso('enfeite', `Novo enfeite no Armário: ${ev.novoEnfeite.nome}!`, 6);
        }
      }
      tratarAvisoDoVoo(ev);
      if (ev.tipo === 'mirante') {
        salvarPorEvento = true;
        tocar('descoberta');
        tempoFeliz = 2.0;
        const vs = ev.vistas ?? [];
        const txtPan = formatarFala(FALAS_MIRANTE.panorama, {
          a: vs[0]?.nome || 'o mar',
          rumoA: vs[0]?.rumo || 'norte',
          b: vs[1]?.nome || 'o Ninho',
          rumoB: vs[1]?.rumo || 'sul',
          c: vs[2]?.nome || 'outras ilhas',
          rumoC: vs[2]?.rumo || 'leste',
        });
        mostrarConversaCoruja(`${txtPan} ${FALAS_MIRANTE.mapa}`, 8);
        const movRed = estado.opcoes?.movimentoReduzido
          || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        controleCamera.iniciarPanorama({
          x: ev.mirante.x,
          y: Math.max(0, alturaDoTerreno(ev.mirante.x, ev.mirante.z)) + 13,
          z: ev.mirante.z,
        }, { duracao: 6, movimentoReduzido: movRed, direcao: estado.posicao.direcao });
      }
      if (ev.tipo === 'relogioFala') {
        mostrarConversaCoruja(ev.fala, 12);
      }
      if (ev.tipo === 'relogioErro') {
        ultimoMarcoRelogio = ev.marcoIndex;
        mostrarConversaCoruja(ev.fala, 8);
      }
      if (ev.tipo === 'relogioConcluido') {
        salvarPorEvento = true;
        ultimoMarcoRelogio = ev.marcoIndex;
        tocar('acerto');
        tempoFeliz = 2.5;
        mostrarConversaCoruja(ev.fala, 8);
      }
      if (ev.tipo === 'amigoFala') {
        mostrarConversaCoruja(ev.texto, 6, ENTRADA_POR_ID[ENTRADA_DO_AMIGO[ev.amigo]]);
      }
      if (ev.tipo === 'amigoVoar') {
        amigosCena.iniciarVoo(ev.amigo, ev.de, ev.para, camera.position, dirCamVec);
      }
      if (ev.tipo === 'amigoPasso' || ev.tipo === 'anelPassado') {
        tocar('acerto');
        salvarPorEvento = true;
      }
      if (ev.tipo === 'amigo') {
        tocar('amizade');
        tempoFeliz = 2.5;
        teveDescoberta = true;
        salvarPorEvento = true;
      }
      if (ev.tipo === 'poder' || ev.tipo === 'salvar') {
        salvarPorEvento = true;
      }
      if (ev.tipo === 'segredo') {
        salvarPorEvento = true;
        teveDescoberta = true;
        tempoFeliz = 2.0;
        if (ev.id === 'garrafa-com-mensagem') {
          mostrarConversaCoruja(FALAS_FESTIVAL.cartaGarrafa, 10);
        }
        // o cânion canta de volta, cada vez mais baixinho e mais grave
        if (ev.id === 'eco-que-responde') [2, 1, 0].forEach((nota, i) => setTimeout(() => tocar('canto', { nota }), 600 * (i + 1)));
      }
      if (ev.tipo === 'brincadeiraSantuario') {
        amigosCena.dispararBrincadeira(ev.amigo);
        // Uma baforada do poder dele para o alto, na direção do Ninho
        const { x, y, z } = ev.pos;
        efeitos.dispararSopro(ev.poder, { x, y: y + 3, z }, { x: (-18 - x) / 25, y: 0.9, z: (262 - z) / 25 });
        if (ev.poder === 'canto') efeitos.dispararOndaCanto(ev.pos);
        tocar({ brasa: 'soproFogo', gelo: 'soproGelo', canto: 'cantoLivre', mergulho: 'respingo', rajada: 'rajada' }[ev.poder] ?? 'amizade');
      }
      if (ev.tipo === 'cantoNota') {
        tocar('canto', { nota: ev.nota ?? 0 });
        efeitos.dispararOndaCanto(ev.pos ?? estado.posicao);
      }
      // A manada inteira levanta o pescoço e chama o filhote (N2D)
      if (ev.tipo === 'chamadoManada') {
        [0, 2, 4].forEach((nota, i) => setTimeout(() => {
          tocar('canto', { nota });
          efeitos.dispararOndaCanto(ev.pos ?? estado.posicao);
        }, 450 * i));
        tempoFeliz = 2.5;
      }
      if (ev.tipo === 'farolAceso') {
        tocar('crescer');
        tempoFeliz = 2.5;
      }
      if (ev.tipo === 'florAbriu') {
        tocar('acerto');
        tempoFeliz = 1.2;
      }
      if (ev.tipo === 'abrirFracaoJardim' && ev.pergunta) {
        garantirFracaoTela()?.abrir(estado, ev.pergunta);
      }
      if (ev.tipo === 'ondaCantoMae') {
        alemCena?.dispararOndaMae?.();
      }
      if (ev.tipo === 'ondaCantoGrave') {
        alemCena?.dispararOndaGrave?.();
      }
      if (ev.tipo === 'correntezaFundo') {
        const a = alem();
        if (a?.FALAS_FASE4?.correntezaMorna) {
          mostrarAviso('correnteza-morna', a.FALAS_FASE4.correntezaMorna, 25);
        }
      }
      if (ev.tipo === 'sopro') {
        tempoSoprando = 0.65;
        if (!naFolha1 && alem()?.registrarSoproFase5) {
          const rSopro = alem().registrarSoproFase5(estado);
          if (rSopro.eventos?.length) {
            estado = rSopro.estado;
            processarEventosJogo(rSopro.eventos);
          }
        }
        if (ev.poder === 'brasa') tocar('soproFogo');
        if (ev.poder === 'gelo') tocar('soproGelo');
        if (ev.poder === 'canto') {
          tocar('cantoLivre');
          efeitos.dispararOndaCanto(estado.posicao);
          // Na folha 2, o Canto livre perto do Buraco Azul vale o mesmo que o do E.
          const resAzul = naFolha1 ? null : alem()?.cantarNoBuracoAzul?.(estado);
          if (resAzul) {
            estado = resAzul.estado;
            processarEventosJogo(resAzul.eventos);
          }
        }
        const rad = (estado.posicao.direcao * Math.PI) / 180;
        const { modo, velocidade, vy } = estado.posicao;
        // No voo livre o jato sobe e desce junto com ele
        const ladeira = modo === 'voo' ? Math.max(-0.4, Math.min(0.4, vy / Math.max(8, velocidade))) : 0;
        const dirSopro = { x: Math.sin(rad), y: (modo === 'voo' ? 0.02 : -0.08) + ladeira, z: -Math.cos(rad) };
        if (ev.alvo) {
          const dist = Math.hypot(ev.alvo.x - estado.posicao.x, ev.alvo.z - estado.posicao.z);
          dirSopro.y = Math.max(-1, Math.min(1, (ev.alvo.y ?? estado.posicao.y) - estado.posicao.y) / Math.max(4, dist));
        }
        const posBoca = new THREE.Vector3(
          estado.posicao.x + dirSopro.x * 1.4,
          estado.posicao.y + 1.4,
          estado.posicao.z + dirSopro.z * 1.4,
        );
        if (dragaoJogador?.partes?.boca) {
          dragaoJogador.partes.boca.getWorldPosition(posBoca);
        }
        if (ev.poder === 'brasa' || ev.poder === 'gelo') {
          efeitos.dispararSopro(ev.poder, posBoca, dirSopro, { doJogador: true });
        }
      }
      if (ev.tipo === 'descoberta' && ev.entrada) {
        salvarPorEvento = true;
        teveDescoberta = true;
        tocar('descoberta');
        tempoFeliz = 2.0;
        const ent = ev.entrada;
        const abaMeta = ABAS_CADERNO.find(a => a.id === ent.aba);
        const cnt = contagens(estado);
        const nAba = cnt.porAba[ent.aba]?.tem ?? 1;
        hud.enfileirarDescoberta({
          titulo: 'Nova descoberta!',
          nome: ent.id === 'faisca' ? estado.dragao.nome : ent.nome,
          conta: `${abaMeta?.rotuloConta ?? ent.aba} · ${nAba} de ${abaMeta?.total ?? 0}`,
          figura: ent.figura || 'brilho',
        });
      }
      if (ev.tipo === 'crescer') {
        salvarPorEvento = true;
        tocar('crescer');
        tempoFeliz = 3.0;
        idadeAnteriorCrescimento = idadeAlvoCrescimento;
        idadeAlvoCrescimento = ev.idade;
        tempoCrescimento = 0;
        trocouMalhaCrescimento = false;
        const modeloGrow = ev.idade === 'adulto' ? PISTAS_TUTORIAL.cresceuAdulto : PISTAS_TUTORIAL.cresceu;
        const textoGrow = formatarFala(modeloGrow, { nome: estado.dragao.nome });
        hud.anunciarCrescimento(textoGrow);
      }
      // O convite espera o 7.º amigo acabar de falar
      if (ev.tipo === 'conviteFestival') convitePendente = ev.texto;
      if (ev.tipo === 'alemAbriu') {
        salvarPorEvento = true;
        garantirAlemEmSegundoPlano();
      }
      if (ev.tipo === 'casasAbriu') {
        salvarPorEvento = true;
        garantirCasasEmSegundoPlano();
      }
      if (ev.tipo === 'balaoAcampamento') {
        abrirBalaoAcampamento();
      }
      if (ev.tipo === 'ilhaAbriu' || ev.tipo === 'falaIlha') {
        salvarPorEvento = true;
        if (ev.tipo === 'ilhaAbriu') garantirExpansaoEmSegundoPlano();
        if (ev.chave?.startsWith?.('pergunta-')) continue;
        if (ev.atraso > 0) {
          const { atraso, ...fala } = ev;
          falasQueVem.push({ ev: fala, falta: atraso });
          continue;
        }
        if (ev.chave === 'casas') calarCasas();
        mostrarConversaCoruja(ev.texto, ev.duracao ?? 9, ev.falante ?? null, ev.chave ?? null);
      }
      if (ev.tipo === 'descartarFala') {
        descartarChave(filaFalas, ev.chave);
      }
      if (ev.tipo === 'dispensarCompanhia') {
        mandarAmigoParaCasa({ salvar: false });
      }
      if (ev.tipo === 'abrirCadeia') {
        teclas.clear();
        cadernoTela.abrir(estado, { aba: 'misteriosa', id: 'quem-come-quem', modoCadeia: true });
      }
      if (ev.tipo === 'ilhaCanta') {
        tocar('ilhaCanta');
      }
      if (ev.tipo === 'cavarBercario') {
        salvarPorEvento = true;
        // Depois de cavar, nenhuma leitura velha do termômetro (“Aperte E para cavar”) pode sobrar.
        descartarChave(filaFalas, 'termometro');
        cavandoAte = 1.5;
        tempoFeliz = 1.5;
        efeitos.dispararAreia(ev.pos);
        tocar('respingo');
      }
      if (ev.tipo === 'brincarFilhote') {
        tocar('amizade');
        efeitos.dispararBrincadeiraFilhote(ev.especie, ev.pos);
        ilhaNovaCena?.comemorarFilhote?.(ev.especie, 2.5);
        ilhaParte2Cena?.comemorarFilhote?.(ev.especie, 2.5);
        ilhaParte3Cena?.comemorarFilhote?.(ev.especie, 2.5);
      }
      if (ev.tipo === 'plantouMuda') {
        tocar('acerto');
        tempoFeliz = 1.2;
        definirMudasObstaculos(estado.ilhaNova?.mudas ?? []);
      }
      if (ev.tipo === 'pegarFolhas' || ev.tipo === 'tucanoComeu' || ev.tipo === 'pegarCoral') {
        tocar('acerto');
      }
      if (ev.tipo === 'prendeuCoral') {
        tocar('acerto');
        descartarChave(filaFalas, 'profundimetro');
        tempoFeliz = 1.2;
        if (ev.pos) efeitos.dispararBrincadeiraFilhote('agua', ev.pos);
      }
      if (ev.tipo === 'som') {
        tocar(ev.som);
      }
      if (ev.tipo === 'balaoFestaNoite') balaoFestaPendente = true;
      if (ev.tipo === 'iniciarConversaNevoa') {
        garantirNomeNevoaTela()?.abrir({ pularConversa: false });
      }
      if (ev.tipo === 'cenaIlha' && ev.cena === 'casa-cresce') {
        // Nada pode ficar por cima da cena, e o modelo do jovem tem de estar pronto antes do brilho.
        fecharBalaoAmigo();
        calarCasas();
        ilhaParte3Cena?.prepararJovem?.(ev.especie);
      }
      if (ev.tipo === 'cenaIlha' && ['sete-luzes', 'luzes-sobem'].includes(ev.cena)) {
        fecharBalaoAmigo();
        casasTelas?.esconderCresceu();
        convitePendente = '';
        while (filaFalas.atual) fecharConversaAtual();
      }
      if (ev.tipo === 'iniciarCenaNevoaFinal') {
        iniciarCenaIlha('nevoa-final');
      }
      if (ev.tipo === 'abrirCartaoMapaInteiro') {
        garantirMapaInteiroTela()?.abrir(estado);
      }
      if (ev.tipo === 'balaoPedido') abrirBalaoDoPedido(ev);
      if (ev.tipo === 'carimboParte3') {
        tocar('acerto');
        const nomeF = estado.ilhaNova?.filhotes?.[ev.especie]?.nome ?? 'O filhote';
        hud.enfileirarDescoberta({
          titulo: 'Carimbo novo!',
          nome: `${nomeF} viu ${expansao()?.comArtigo?.(ev.entrada) ?? ''}`,
          conta: 'Está no caderno, em “Passeios”',
          figura: ENTRADA_POR_ID[ev.entrada]?.figura || 'estrela',
        });
      }
      if (ev.tipo === 'festaParte3') {
        // Nada pode ficar por cima da festa: nem balão, nem fala esperando.
        fecharBalaoAmigo();
        balaoFestaPendente = false;
        if (falaAtualReg && falaAtualReg.fim === null) {
          falaAtualReg.fim = estado.tempoDeJogo ?? 0;
          falaAtualReg = null;
        }
        limparFila(filaFalas);
        if (hudFestivalPular?.firstChild) hudFestivalPular.firstChild.textContent = 'Pular a festa ';
      }
      if (ev.tipo === 'cartaoFinalParte3') abrirCartaoFinal();
      if (ev.tipo === 'cenaIlha') {
        salvarPorEvento = true;
        iniciarCenaIlha(ev.cena, ev);
      }
    }
    if (teveDescoberta) {
      registrarPassaporteSePreciso(true);
    }
    if (salvarPorEvento) {
      salvarAgora();
    }
    return salvarPorEvento;
  }

  function formatarTempoDeJogo(segundos) {
    const mins = Math.max(1, Math.round((segundos || 0) / 60));
    if (mins < 60) return `${mins} min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }

  function abrirCartaoFestival() {
    cartaoFestivalAberto = true;
    teclas.clear();
    if (festivalSubtitulo) {
      festivalSubtitulo.textContent = formatarFala(FALAS_FESTIVAL.cartaoSubtitulo, {
        nome: estado.dragao?.nome || 'Faísca',
        exploradora: nomeDaCrianca(),
      });
    }
    if (festivalDias) festivalDias.textContent = String(estado.relogio?.dia ?? 1);
    if (festivalDescobertas) festivalDescobertas.textContent = `${contagens(estado).total} de 96`;
    if (festivalEstrelas) festivalEstrelas.textContent = `${estado.estrelas?.length ?? 0} de 100`;
    if (festivalTempo) festivalTempo.textContent = formatarTempoDeJogo(estado.tempoDeJogo);
    if (telaFestival) telaFestival.hidden = false;
    btnContinuarFestival?.focus();
  }

  function finalizarFestival() {
    if (hudFestivalPular) hudFestivalPular.hidden = true;
    efeitos.atualizarFestivalFogos(-1);
    ceu.iluminarFesta();
    const res = concluirFestival(estado);
    estado = res.estado;
    if (res.eventos.some(ev => ev.tipo === 'crescer')) {
      reconstruirDragaoJogador('adulto');
      idadeAlvoCrescimento = 'adulto';
      idadeAnteriorCrescimento = 'adulto';
      tempoCrescimento = -1;
    }
    processarEventosJogo(res.eventos);
    registrarPassaporteSePreciso(true);
    salvarAgora();
    if (controleCamera) controleCamera.posicionarImediato(estado);
    abrirCartaoFestival();
  }

  function acionarE() {
    const ctx = { ...contextoInteracao(), abrirBalaoSantuario: true };
    const res = executarAcaoE(estado, ctx);
    estado = res.estado;
    if (res.eventos.length > 0) {
      processarEventosJogo(res.eventos);
    }
    const acao = res.acao;
    if (!acao) return;
    tocar('clique');
    if (acao.tipo === 'festival') {
      const resFest = iniciarFestival(estado);
      estado = resFest.estado;
      if (falaAtualReg && falaAtualReg.fim === null) {
        falaAtualReg.fim = estado.tempoDeJogo ?? 0;
        falaAtualReg = null;
      }
      limparFila(filaFalas);
      convitePendente = '';
      ultimoMarcoFogos = -1;
      cresceuNoFestival = estado.dragao?.idade === 'adulto';
      if (hudFestivalPular) hudFestivalPular.hidden = false;
      tocar('vitoria');
      return;
    }
    if (acao.tipo === 'santuario') {
      abrirBalaoAmigo(acao.amigo);
      return;
    }
    if (acao.tipo.startsWith('casas-')) {
      acionarCasas(acao);
      return;
    }
    if (acao.tipo === 'coruja') {
      const a = alem();
      if (estado.casas?.aberta && estado.casas.etapa === 'chamado' && casasTelas) {
        abrirBalaoDeOpcoes({
          quem: 'Coruja',
          figura: 'coruja',
          texto: `${nomeDaCrianca()}, ${casas().FALAS_DAS_CASAS.chamado}`,
          botoes: [{ texto: 'Ver os desenhos', fazer: () => casasTelas.abrirDesenhos() }],
        });
        return;
      }
      if (estado.casas?.etapa === 'luzes' && casas() && !casas().ehNoiteCasas(estado)) {
        abrirBalaoDeOpcoes({
          quem: 'Coruja',
          figura: 'coruja',
          texto: casas().FALAS_DAS_CASAS.chamadoLuzes,
          botoes: [{ texto: 'Dormir até a noite', fazer: () => dormirAgora({ noNinho: false }) }, { texto: 'Agora não', fazer: () => {} }],
        });
        return;
      }
      if (estado.alem?.aberta && estado.alem.etapa === 'chamado' && a?.falaAberturaAlem) {
        abrirBalaoDeOpcoes({
          quem: 'Coruja',
          figura: 'coruja',
          texto: a.falaAberturaAlem(nomeDaCrianca()),
          botoes: [
            {
              texto: 'Ver o mapa',
              fazer: () => {
                garantirFolhaRasgadaTela()?.abrir();
              },
            },
          ],
        });
        return;
      }
      const resCoruja = conversarComCoruja(estado);
      estado = resCoruja.estado;
      if (estado.ilhaNova?.capitulo === 4 && estado.ilhaNova?.etapa === 'esperar' && !estado.ilhaNova.dados?.esperarVisto) {
        estado = {
          ...estado,
          ilhaNova: { ...estado.ilhaNova, dados: { ...estado.ilhaNova.dados, esperarVisto: true } },
        };
      }
      mostrarConversaCoruja(resCoruja.fala, 10);
      salvarAgora();
      return;
    }
    if (acao.tipo === 'relogio') {
      const resRel = iniciarAtividadeRelogio(estado);
      estado = resRel.estado;
      mostrarConversaCoruja(resRel.fala, 8);
      return;
    }
    if (acao.tipo === 'armario') {
      abrirArmario();
      return;
    }
    if (acao.tipo === 'alem-amigo') {
      const a = alem();
      if (estado.alem?.etapa === 'pegadas' && a?.estadoPegadas?.(estado)?.etapa === 'amigo' && a?.conversarComFolhaNoVale) {
        const res = a.conversarComFolhaNoVale(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      } else {
        abrirBalaoAcampamento();
      }
      return;
    }
    if (acao.tipo === 'alem-filhote') {
      const a = alem();
      if (a?.iniciarSeguimentoFilhote) {
        const res = a.iniciarSeguimentoFilhote(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-fujao') {
      const a = alem();
      if (a?.soltarFujaoPegadas) {
        const res = a.soltarFujaoPegadas(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-ramo') {
      const a = alem();
      if (a?.pegarRamoPegadas) {
        const res = a.pegarRamoPegadas(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-dormir') {
      dormirAberto = true;
      const h = estado.relogio?.hora ?? 9;
      const tit = document.getElementById('titulo-dormir');
      const txt = telaDormir?.querySelector('p');
      if (tit) tit.textContent = 'Descansar no acampamento';
      if (txt) txt.textContent = 'Quer tirar um cochilo perto da fogueira quentinha?';
      if (btnDormirConfirmar) {
        btnDormirConfirmar.textContent = h >= 5 && h < 19 ? 'Dormir até a noite' : 'Dormir até de manhã';
      }
      if (telaDormir) telaDormir.hidden = false;
      return;
    }
    if (acao.tipo === 'alem-mesa') {
      garantirMesaDoMapaTela()?.abrir(estado);
      return;
    }
    if (acao.tipo === 'alem-posto-folha') {
      const a = alem();
      if (a?.conversarComFolhaNoVale) {
        const res = a.conversarComFolhaNoVale(estado, { rumoEntre });
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-farol-frio') {
      const a = alem();
      if (a?.falaDoFarolFrio) {
        mostrarConversaCoruja(a.falaDoFarolFrio(estado, 'pegadas', { rumoEntre }), 12);
      }
      return;
    }
    if (acao.tipo === 'alem-trilha' || acao.tipo === 'alem-pegadona') {
      garantirReguaTela()?.abrir(estado, acao.tipo === 'alem-pegadona' ? 'pegadona' : acao.trilhaId);
      return;
    }
    if (acao.tipo === 'alem-farol') {
      const a = alem();
      if (a?.acenderFarolPegadas) {
        const res = a.acenderFarolPegadas(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-amigo-nuvem' || acao.tipo === 'alem-posto-nuvem') {
      const a = alem();
      if (a?.conversarComNuvem) {
        const res = a.conversarComNuvem(estado, { rumoEntre });
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-farol-frio-jardim') {
      const a = alem();
      if (a?.falaDoFarolFrio) {
        mostrarConversaCoruja(a.falaDoFarolFrio(estado, 'jardim', { rumoEntre }), 12);
      }
      return;
    }
    if (acao.tipo === 'alem-flor-noite-dia') {
      const a = alem();
      if (a?.FALAS_FASE3?.florNoiteFechada) {
        mostrarConversaCoruja(a.FALAS_FASE3.florNoiteFechada, 7);
      }
      return;
    }
    if (acao.tipo === 'alem-fujao-jardim') {
      const a = alem();
      if (a?.soltarFujaoJardim) {
        const res = a.soltarFujaoJardim(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-farol-jardim') {
      const a = alem();
      if (a?.acenderFarolJardim) {
        const res = a.acenderFarolJardim(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-colmeia') {
      const a = alem();
      if (a?.abrirDancaAbelha) {
        const res = a.abrirDancaAbelha(estado);
        estado = res.estado;
        if (res.eventos?.length) processarEventosJogo(res.eventos);
        if (res.podeAbrir) {
          garantirDancaTela()?.abrir(estado, res.hora);
        }
      }
      return;
    }
    if (acao.tipo === 'alem-flor-danca') {
      const a = alem();
      if (a?.tentarFlorDanca) {
        const res = a.tentarFlorDanca(estado, acao.florId);
        estado = res.estado;
        if (res.eventos?.length) processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-flor-presente') {
      const a = alem();
      if (a?.pegarFlorJardim) {
        const res = a.pegarFlorJardim(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-amigo-agua' || acao.tipo === 'alem-posto-agua') {
      const a = alem();
      if (a?.conversarComAgua) {
        const res = a.conversarComAgua(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-anotar-cor') {
      if (estado.nivel === 'desafio') {
        garantirCoresAzulTela()?.abrir(estado);
        return;
      }
      // Aventura: o próprio E anota, sem janela. Se ainda se vê o vermelho, o dragão-d’água dá a dica.
      const a = alem();
      const res = a?.anotarCorAzul?.(estado, 'vermelho', { tentativa: dicasDoVermelho });
      if (filaFalas.atual?.chave === 'azul-dica-cor') fecharConversaAtual(); // a dica de antes já não vale
      if (res?.acertou) {
        tocar('acerto');
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      } else if (res) {
        dicasDoVermelho += 1;
        mostrarConversaCoruja(res.dica, 6, a.FALANTE_AGUA, 'azul-dica-cor');
      }
      return;
    }
    if (acao.tipo === 'alem-presente') {
      const a = alem();
      if (a?.entregarPresenteNevoa) {
        const res = a.entregarPresenteNevoa(estado, acao.presente);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-conversa-nevoa') {
      garantirNomeNevoaTela()?.abrir({ pularConversa: false });
      return;
    }
    if (acao.tipo === 'alem-estalactite') {
      garantirEstalactiteTela()?.abrir(estado);
      return;
    }
    if (acao.tipo === 'alem-lanterna') {
      const a = alem();
      if (a?.alternarLanternaAzul) {
        const res = a.alternarLanternaAzul(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-canto-baleia' || acao.tipo === 'alem-canto-grave') {
      const res = alem()?.cantarNoBuracoAzul?.(estado);
      if (res) {
        tocar('cantoLivre');
        tempoSoprando = 0.65;
        efeitos.dispararOndaCanto(estado.posicao);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-fujao-azul') {
      const a = alem();
      if (a?.soltarFujaoAzul) {
        const res = a.soltarFujaoAzul(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-farol-frio-azul') {
      const a = alem();
      if (a?.falaDoFarolFrio) {
        mostrarConversaCoruja(a.falaDoFarolFrio(estado, 'azul', { rumoEntre }), 12);
      }
      return;
    }
    if (acao.tipo === 'alem-farol-azul') {
      const a = alem();
      if (a?.acenderFarolAzul) {
        const res = a.acenderFarolAzul(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'alem-concha-presente') {
      const a = alem();
      if (a?.pegarConchaAzul) {
        const res = a.pegarConchaAzul(estado);
        estado = res.estado;
        processarEventosJogo(res.eventos);
        salvarAgora();
      }
      return;
    }
    if (acao.tipo === 'dormir') {
      const tit = document.getElementById('titulo-dormir');
      const txt = telaDormir?.querySelector('p');
      if (tit) tit.textContent = 'Descansar no Ninho';
      if (txt) txt.textContent = 'Quer tirar um cochilo aqui no Ninho quentinho?';
      dormirAberto = true;
      const h = estado.relogio?.hora ?? 9;
      // Quando o sono muda a fase da ilha, ela sempre acorda na manhã seguinte (a Coruja diz
      // “venha ver amanhã”): de dia, o botão não pode prometer “até a noite”.
      const faseAgora = estado.ilhaNova?.aberta ? (estado.ilhaNova.fase ?? 0) : 0;
      const expDormir = expansao();
      const mudaFase = expDormir?.faseDepoisDeDormir
        ? (expDormir.faseDepoisDeDormir(estado.ilhaNova) !== faseAgora
          || (Boolean(estado.ilhaNova?.aberta) && expDormir.etapaDepoisDeDormir(estado.ilhaNova) !== estado.ilhaNova.etapa)
          || Boolean(expDormir.sonoMudaHistoriaParte2?.(estado.ilhaNova)))
        : false;
      const rotuloP2 = expDormir?.rotuloDormirParte2?.(estado.ilhaNova);
      if (btnDormirConfirmar) {
        btnDormirConfirmar.textContent = rotuloP2
          || (mudaFase
            ? 'Dormir até amanhã'
            : (h >= 5 && h < 19 ? 'Dormir até a noite' : 'Dormir até de manhã'));
      }
      if (telaDormir) telaDormir.hidden = false;
    }
  }

  function alternarPausa() {
    pausado = !pausado;
    if (pausado) {
      teclas.clear();
      atualizarPausaUI();
      salvarAgora();
    }
    if (telaPausa) telaPausa.hidden = !pausado;
    if (avisoCopia && !pausado) avisoCopia.hidden = true;
  }

  function fecharModais() {
    avisoBreveAberto = false;
    pausado = false;
    dormirAberto = false;
    lembreteAberto = false;
    armarioAberto = false;
    cartaoFestivalAberto = false;
    fecharCartaoFinal();
    fecharBalaoAmigo();
    fecharNomeFilhote();
    cavandoAte = 0;
    fecharConfirmacao();
    cadernoTela.fechar();
    mapaTela.fechar();
    folhaRasgadaTela?.fechar?.();
    mesaDoMapaTela?.fechar?.();
    casasTelas?.fechar();
    if (telaArmario) telaArmario.hidden = true;
    if (telaFestival) telaFestival.hidden = true;
    if (telaEmBreve) telaEmBreve.hidden = true;
    if (telaPausa) telaPausa.hidden = true;
    if (telaDormir) telaDormir.hidden = true;
    if (telaLembrete) telaLembrete.hidden = true;
    if (avisoCopia) avisoCopia.hidden = true;
  }

  const hud = criarHud({
    aoAbrirMapa: () => {
      if (cadernoTela.estaAberto()) cadernoTela.fechar();
      teclas.clear();
      tocar('clique');
      mapaTela.abrir(estado);
    },
    aoAbrirCaderno: () => {
      if (mapaTela.estaAberto()) mapaTela.fechar();
      if (estado.ilhaNova?.capitulo === 4 && estado.ilhaNova?.etapa === 'esperar' && !estado.ilhaNova.dados?.esperarVisto) {
        estado = {
          ...estado,
          ilhaNova: { ...estado.ilhaNova, dados: { ...estado.ilhaNova.dados, esperarVisto: true } },
        };
        salvarAgora();
      }
      teclas.clear();
      tocar('clique');
      const p2Cad = estado.ilhaNova?.parte2;
      if (p2Cad?.capitulo === 5 && (p2Cad.etapa === 'cadeia' || p2Cad.etapa === 'cantar')) {
        cadernoTela.abrir(estado, { aba: 'misteriosa', id: 'quem-come-quem', modoCadeia: true });
      } else {
        cadernoTela.abrir(estado);
      }
    },
    aoAbrirPausa: () => {
      if (cadernoTela.estaAberto() || mapaTela.estaAberto()) return;
      alternarPausa();
      tocar('clique');
    },
    aoFecharCoruja: () => {
      fecharConversaAtual();
      tocar('clique');
    },
    aoEscolherPoder: (poderId) => {
      estado = escolherPoder(estado, poderId);
      tocar('clique');
      salvarAgora();
    },
  });

  // Montar 3 fileiras de 12 swatches no painel de nome e cores
  const corCss = num => `#${num.toString(16).padStart(6, '0')}`;
  function atualizarSwatchesAtivos() {
    document.querySelectorAll('.linha-cor').forEach((linha) => {
      const parte = linha.dataset.parte;
      const atual = estado.dragao.cores[parte];
      linha.querySelectorAll('.swatch').forEach((btn) => {
        const ativo = Number(btn.dataset.cor) === atual;
        btn.classList.toggle('swatch--ativa', ativo);
        btn.setAttribute('aria-pressed', ativo ? 'true' : 'false');
      });
    });
  }

  document.querySelectorAll('.linha-cor').forEach((linha) => {
    const parte = linha.dataset.parte;
    const container = linha.querySelector('.swatches');
    if (!container) return;
    PALETA_CORES.forEach((corHex, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch';
      btn.dataset.cor = String(corHex);
      btn.style.background = corCss(corHex);
      btn.setAttribute('aria-label', `${parte} cor ${idx + 1}`);
      btn.addEventListener('click', () => {
        estado = escolherCores(estado, { [parte]: corHex });
        if (dragaoJogador) atualizarCoresDragao(dragaoJogador, estado.dragao.cores);
        atualizarSwatchesAtivos();
        if (estado.etapa === 'jogando') salvarAgora();
        tocar('clique');
      });
      container.append(btn);
    });
  });

  function renderizarEnfeitesArmario() {
    if (!armarioEnfeitesEl) return;
    const qtd = estado.estrelas?.length ?? 0;
    const desbloqueados = new Set([
      ...(estado.dragao?.enfeites ?? []),
      ...enfeitesDesbloqueados(qtd),
    ]);
    if (armarioInfo) {
      armarioInfo.textContent = `Você já pegou ${qtd} de 100 estrelas! A cada 10 estrelas ganha um enfeite novo.`;
    }
    const usado = estado.dragao?.enfeiteUsado ?? null;
    armarioEnfeitesEl.replaceChildren();

    const criarBotao = ({ id, titulo, sub, ativo, bloqueado }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'armario-enfeite';
      btn.setAttribute('aria-pressed', ativo ? 'true' : 'false');
      if (ativo) btn.classList.add('armario-enfeite--ativo');
      if (bloqueado) {
        btn.classList.add('armario-enfeite--bloqueado');
        btn.disabled = true;
      }
      const st = document.createElement('strong');
      st.textContent = titulo;
      const sp = document.createElement('span');
      sp.textContent = sub;
      btn.append(st, sp);
      if (!bloqueado) {
        btn.addEventListener('click', () => {
          tocar('clique');
          estado = escolherEnfeite(estado, id);
          if (dragaoJogador) aplicarEnfeiteDragao(dragaoJogador, estado.dragao.enfeiteUsado);
          renderizarEnfeitesArmario();
          // A lista foi refeita: devolve o foco ao botão escolhido, para quem usa só o teclado.
          armarioEnfeitesEl.querySelector('.armario-enfeite--ativo')?.focus();
          salvarAgora();
        });
      }
      return btn;
    };

    armarioEnfeitesEl.append(criarBotao({
      id: null,
      titulo: 'Sem enfeite',
      sub: 'Visual natural',
      ativo: !usado,
      bloqueado: false,
    }));

    for (const enf of ENFEITES) {
      const liberado = desbloqueados.has(enf.id);
      const faltam = Math.max(1, enf.estrelas - qtd);
      armarioEnfeitesEl.append(criarBotao({
        id: enf.id,
        titulo: enf.nome,
        sub: liberado
          ? (usado === enf.id ? 'Usando agora' : 'Liberado!')
          : (faltam === 1 ? 'Falta 1 estrela' : `Faltam ${faltam} estrelas`),
        ativo: usado === enf.id,
        bloqueado: !liberado,
      }));
    }
  }

  function abrirArmario() {
    teclas.clear();
    armarioAberto = true;
    if (armarioCampoNome) armarioCampoNome.value = estado.dragao?.nome || 'Faísca';
    atualizarSwatchesAtivos();
    renderizarEnfeitesArmario();
    if (telaArmario) telaArmario.hidden = false;
    btnFecharArmario?.focus();
  }

  function fecharArmario() {
    armarioAberto = false;
    if (telaArmario) telaArmario.hidden = true;
    document.activeElement?.blur?.();
    teclas.clear();
    salvarAgora();
  }

  btnFecharArmario?.addEventListener('click', () => {
    tocar('clique');
    fecharArmario();
  });

  armarioCampoNome?.addEventListener('input', () => {
    estado = atualizarNomeDragao(estado, armarioCampoNome.value);
    salvarAgora();
  });

  document.querySelectorAll('.botao-sugestao').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nomeSug = btn.dataset.nome || 'Faísca';
      if (btn.classList.contains('armario-sugestao')) {
        if (armarioCampoNome) armarioCampoNome.value = nomeSug;
        estado = atualizarNomeDragao(estado, nomeSug);
        salvarAgora();
      } else if (campoNome) {
        campoNome.value = nomeSug;
      }
      tocar('clique');
    });
  });

  document.querySelectorAll('.cartao-nivel').forEach((btn) => {
    btn.addEventListener('click', () => {
      estado = escolherNivel(estado, btn.dataset.nivel);
      document.querySelectorAll('.cartao-nivel').forEach((outro) => {
        const ativo = outro === btn;
        outro.classList.toggle('cartao-nivel--ativo', ativo);
        outro.setAttribute('aria-checked', ativo ? 'true' : 'false');
      });
      tocar('clique');
    });
  });

  function atualizarTelasComeco() {
    const emJogo = !vistaFixa && estado.etapa === 'jogando';
    const telaAmigoFixa = vistaFixa && opcoesDev.vista === 'santuario' && opcoesDev.tela === 'amigo';
    const telaProfFixa = vistaFixa && ['profundimetro', 'pergunta-sol', 'termometro-frio', 'lua-cheia'].includes(opcoesDev.tela);
    const mostrarHud = vistaFixa
      ? ((Boolean(opcoesDev.hudForcado) || telaAmigoFixa || telaProfFixa) && opcoesDev.hudForcado !== false)
      : (emJogo && opcoesDev.hudForcado !== false);

    if (telaInicio) telaInicio.hidden = vistaFixa || estado.etapa !== 'inicio';
    if (telaNivel) telaNivel.hidden = vistaFixa || estado.etapa !== 'nivel';
    if (telaOvo) telaOvo.hidden = vistaFixa || !(estado.etapa === 'ovo' || mostrandoNascimento);
    if (telaNome) telaNome.hidden = vistaFixa || estado.etapa !== 'nome' || mostrandoNascimento;
    const btnAjudarOvo = document.getElementById('btn-ajudar-ovo');
    if (btnAjudarOvo) btnAjudarOvo.hidden = mostrandoNascimento;

    if (elOvoFala && (estado.etapa === 'ovo' || mostrandoNascimento)) {
      const strong = document.createElement('strong');
      strong.textContent = 'Coruja: ';
      elOvoFala.replaceChildren(strong, document.createTextNode(falaOvoAtual));
    }

    if (dragaoJogador && !vistaFixa) {
      dragaoJogador.raiz.visible = estado.etapa === 'nome' || estado.etapa === 'jogando';
    }
    if (objetoOvo && !vistaFixa) {
      objetoOvo.visible = estado.etapa === 'inicio' || estado.etapa === 'nivel' || estado.etapa === 'ovo';
    }
    if (rachaduraOvo) {
      rachaduraOvo.visible = estado.toquesOvo >= 2;
    }

    hud.atualizar(estado, {
      visivel: mostrarHud,
      conversaCoruja: filaFalas.atual?.texto || '',
      quemFala: filaFalas.atual?.falante || null,
      amigoBalaoAberto: Boolean(amigoBalao),
      termometroForcado: import.meta.env.DEV && opcoesDev.tela === 'termometro',
      temperaturaForcada: import.meta.env.DEV ? opcoesDev.temperaturaForcada : null,
      termometroNoAr: import.meta.env.DEV && opcoesDev.noAr,
      telaDev: import.meta.env.DEV ? opcoesDev.tela : '',
      valorDev: import.meta.env.DEV
        ? (opcoesDev.tela === 'lua-cheia' ? opcoesDev.diaNum : (opcoesDev.temperaturaForcada ?? opcoesDev.profundidadeForcada))
        : null,
      aoAcaoParte2,
    });
  }

  function posicionarCameraNinho() {
    if (!naFolha1) {
      const { cam, mira } = alem().TELA_INICIAL_DO_ALEM;
      olhar(cam, mira);
      return;
    }
    const n = aoLadoDe('ninho');
    if (estado.etapa === 'nome') {
      // Coloca o filhote visível no lado direito da tela, bem livre do painel
      olhar([n.x + 1.2, n.y + 3.4, n.z + 11.2], [n.x + 0.6, n.y + 1.2, n.z + 2.5], 44);
    } else {
      olhar([n.x + 6, n.y + 5, n.z + 15], [n.x + 2, n.y + 1.5, n.z + 1], 45);
    }
  }

  function acionarOvo() {
    if (estado.etapa !== 'ovo') return;
    const res = tocarOvo(estado);
    estado = res.estado;
    falaOvoAtual = res.fala || falaOvoAtual;
    tempoBalancoOvo = 0.65;
    tocar(res.chocou ? 'acerto' : 'clique');
    if (res.chocou) {
      soltarCasca();
      if (dragaoJogador) {
        dragaoJogador.raiz.position.set(estado.posicao.x, estado.posicao.y, estado.posicao.z);
        dragaoJogador.raiz.rotation.y = -0.6;
      }
      atualizarSwatchesAtivos();
      // A fala do 3.º E (“Um dragãozinho!…”, A.1) fica 2,5 s na tela, com a casca voando,
      // antes do painel de nome e cores. Antes o painel cobria a fala na mesma hora.
      mostrandoNascimento = true;
      setTimeout(() => {
        mostrandoNascimento = false;
        posicionarCameraNinho();
        atualizarTelasComeco();
        campoNome?.focus();
      }, 2500);
    }
    atualizarTelasComeco();
  }

  if (btnContinuarInicio) {
    btnContinuarInicio.hidden = !salvoDisponivel;
  }
  if (avisoMundoQuebrado && salvoInicial.quebrado) {
    avisoMundoQuebrado.textContent = salvoInicial.aviso;
    avisoMundoQuebrado.hidden = false;
  }
  atualizarBotoesNivelInicio();

  function lerSessao(chave) {
    try {
      return window.sessionStorage.getItem(chave);
    } catch {
      return null;
    }
  }

  function limparSessao() {
    try {
      for (const k of ['ilhas-continuar', 'ilhas-cortina', 'ilhas-fala-volta', 'ilhas-fala-cortina', 'ilhas-novo-jogo']) {
        window.sessionStorage.removeItem(k);
      }
    } catch {
      /* ignora falha se sessionStorage estiver bloqueado */
    }
  }

  function recarregarJogo({ continuar = true, cortina = false, falaVolta = '', falaCortina = '', novoJogo = false } = {}) {
    try {
      if (continuar) window.sessionStorage.setItem('ilhas-continuar', '1');
      else window.sessionStorage.removeItem('ilhas-continuar');
      if (cortina === 'nevoa') window.sessionStorage.setItem('ilhas-cortina', 'nevoa');
      else if (cortina) window.sessionStorage.setItem('ilhas-cortina', '1');
      else window.sessionStorage.removeItem('ilhas-cortina');
      if (falaVolta) window.sessionStorage.setItem('ilhas-fala-volta', falaVolta);
      else window.sessionStorage.removeItem('ilhas-fala-volta');
      if (falaCortina) window.sessionStorage.setItem('ilhas-fala-cortina', falaCortina);
      else window.sessionStorage.removeItem('ilhas-fala-cortina');
      if (novoJogo) window.sessionStorage.setItem('ilhas-novo-jogo', '1');
      else window.sessionStorage.removeItem('ilhas-novo-jogo');
    } catch {
      /* ignora falha se sessionStorage estiver bloqueado */
    }
    const u = new URL(window.location.href);
    for (const param of [
      'ilha', 'passo', 'vista', 'em', 'direcao', 'idade', 'poderes', 'amigos',
      'hora', 'dia', 'estado', 'nivel', 'pista', 'relogio', 'olhar', 'enfeite', 'arcoiris',
      'companhia', 'tela', 't',
    ]) {
      u.searchParams.delete(param);
    }
    if (u.toString() !== window.location.href) {
      window.location.replace(u.toString());
    } else {
      window.location.reload();
    }
  }

  function carregarEstadoJogavel(novoEstado) {
    esquecerMundoAnterior();
    const exp = expansao();
    estado = recomecarMusicaDosCristais(exp?.retomarAoCarregar ? exp.retomarAoCarregar(novoEstado) : novoEstado);
    if (estado.ilhaNova?.aberta && !exp) {
      garantirExpansaoEmSegundoPlano();
    }
    if (estado.alem?.aberta && !alem()) {
      garantirAlemEmSegundoPlano();
    }
    if (estado.casas?.aberta && !casas()) garantirCasasEmSegundoPlano();
    else garantirCenaDasCasas();
    sincronizarCasasNoMundo();
    casasTelas?.fechar();
    const pAtual = pistaAtual(estado);
    estado = {
      ...estado,
      pistaAtual: pAtual,
      pistaTexto: textoDaPista(pAtual, estado, estado.nivel).texto,
    };
    idadeAlvoCrescimento = estado.dragao.idade;
    idadeAnteriorCrescimento = estado.dragao.idade;
    reconstruirDragaoJogador(estado.dragao.idade);
    atualizarCoresDragao(dragaoJogador, estado.dragao.cores);
    dragaoJogador.raiz.position.set(estado.posicao.x, estado.posicao.y, estado.posicao.z);
    dragaoJogador.raiz.rotation.y = Math.PI - (estado.posicao.direcao * Math.PI) / 180;
    aplicarOpcoesNoMotor();
    sincronizarAmbienteDoTempo();
    definirMudasObstaculos(estado.ilhaNova?.mudas ?? []);
    if (controleCamera) controleCamera.posicionarImediato(estado);
    sincronizarCompanhiaAoCarregar();
    atualizarPausaUI();
    atualizarTelasComeco();
    const ilCarregada = estado.ilhaNova;
    if (ilCarregada?.aberta) {
      // De dia, esperando a festa, o dragão-brasa repete o convite depois de recarregar.
      balaoFestaPendente = ilCarregada.parte3?.etapa === 'esperar-noite';
      // Parte 1: `etapa` 'nome' do capítulo. Parte 2: a Parte 1 fica em 4/esperar e o nome mora em `parte2`.
      const espPendente = ilCarregada.etapa === 'nome'
        ? (ilCarregada.capitulo === 1 ? 'brasa' : (ilCarregada.capitulo === 2 ? 'nuvem' : (ilCarregada.capitulo === 3 ? 'folha' : null)))
        : (exp?.nomePendenteParte2?.(ilCarregada) ?? null);
      if (espPendente && !ilCarregada.filhotes?.[espPendente]) {
        abrirNomeFilhote(espPendente);
      }
    }
  }

  btnContinuarInicio?.addEventListener('click', () => {
    if (!salvoDisponivel) return;
    tocar('clique');
    if (gravador.mudouFora()) { // jogou em outra aba com esta parada no começo: abre o mundo de lá
      recarregarJogo({ continuar: true });
      return;
    }
    carregarEstadoJogavel(salvoDisponivel);
  });

  document.getElementById('btn-novo-jogo')?.addEventListener('click', () => {
    tocar('clique');
    const irNovo = () => {
      if (podeSalvar) {
        apagarMundo(window.localStorage);
        gravador.aceitarAtual();
      }
      salvoDisponivel = null;
      if (btnContinuarInicio) btnContinuarInicio.hidden = true;
      if (ilhasExtras().length > 0) {
        recarregarJogo({ continuar: false, novoJogo: true });
        return;
      }
      estado = irParaNivel(criarEstado({ etapa: 'inicio', nivel: nivelPadraoSite }));
      atualizarBotoesNivelInicio();
      atualizarTelasComeco();
    };
    if (salvoDisponivel || ilhasExtras().length > 0) {
      abrirConfirmacao('Isso apaga o seu mundo. Quer mesmo?', irNovo);
    } else {
      irNovo();
    }
  });

  document.getElementById('btn-voltar-inicio')?.addEventListener('click', () => {
    estado = { ...estado, etapa: 'inicio' };
    tocar('clique');
    atualizarTelasComeco();
  });

  document.getElementById('btn-comecar-nivel')?.addEventListener('click', () => {
    estado = irParaOvo(estado);
    falaOvoAtual = formatarFala(FALAS_COMECAR.ovo, { exploradora: nomeDaCrianca() });
    tocar('clique');
    posicionarCameraNinho();
    atualizarTelasComeco();
  });

  document.getElementById('btn-ajudar-ovo')?.addEventListener('click', acionarOvo);

  document.getElementById('btn-pronto-nome')?.addEventListener('click', () => {
    const res = confirmarNomeECores(estado, { nome: campoNome?.value });
    estado = res.estado;
    tocar('vitoria');
    registrarPassaporteSePreciso(true);
    salvarAgora();
    if (controleCamera) controleCamera.posicionarImediato(estado);
    atualizarTelasComeco();
  });

  // Pausa completa, confirmações, dormir e lembrete (A7)
  document.querySelectorAll('[data-pausa-nivel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tocar('clique');
      estado = escolherNivel(estado, btn.dataset.pausaNivel);
      const pid = pistaAtual(estado);
      estado = {
        ...estado,
        pistaAtual: pid,
        pistaTexto: textoDaPista(pid, estado, estado.nivel).texto,
      };
      atualizarPausaUI();
      salvarAgora();
    });
  });

  document.querySelectorAll('[data-pausa-qualidade]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tocar('clique');
      const q = btn.dataset.pausaQualidade;
      if (q === 'auto') medidorQualidade = criarMedidorQualidadeAuto();
      estado = { ...estado, opcoes: { ...estado.opcoes, qualidade: q } };
      aplicarOpcoesNoMotor();
      atualizarPausaUI();
      salvarAgora();
    });
  });

  btnPausaVoltarNinho?.addEventListener('click', () => {
    const a = alem();
    if (!a?.prepararVoltaAoNinho || folhaDaCena !== 2) return;
    tocar('clique');
    const anterior = estado;
    const res = a.prepararVoltaAoNinho(estado);
    estado = res.estado;
    if (!salvarAgora()) {
      estado = anterior;
      pausado = false;
      if (telaPausa) telaPausa.hidden = true;
      mostrarConversaCoruja(a.FALA_NAO_SALVOU, 9);
      return;
    }
    pausado = false;
    if (telaPausa) telaPausa.hidden = true;
    if (cortinaNevoa) {
      if (cortinaNevoaFala) cortinaNevoaFala.textContent = res.falaCortina;
      cortinaNevoa.style.transition = `opacity ${movReduzido() ? 0.8 : 0.8}s ease`;
      cortinaNevoa.classList.add('cortina-nevoa--ativa');
      cortinaNevoa.setAttribute('aria-hidden', 'false');
    }
    setTimeout(() => {
      recarregarJogo({ continuar: true, cortina: 'nevoa', falaCortina: res.falaCortina });
    }, movReduzido() ? 400 : 800);
  });

  document.getElementById('btn-pausa-som')?.addEventListener('click', () => {
    const novo = !somLigado();
    definirSom(novo);
    estado = { ...estado, opcoes: { ...estado.opcoes, som: novo } };
    if (novo) tocar('clique');
    atualizarPausaUI();
    salvarAgora();
  });

  document.getElementById('btn-pausa-mov')?.addEventListener('click', () => {
    tocar('clique');
    const novo = !estado.opcoes?.movimentoReduzido;
    estado = { ...estado, opcoes: { ...estado.opcoes, movimentoReduzido: novo } };
    atualizarPausaUI();
    salvarAgora();
  });

  document.getElementById('btn-pausa-teclas')?.addEventListener('click', () => {
    tocar('clique');
    const novo = estado.opcoes?.mostrarTeclas === false;
    estado = { ...estado, opcoes: { ...estado.opcoes, mostrarTeclas: novo } };
    atualizarPausaUI();
    salvarAgora();
  });

  document.getElementById('btn-guardar-copia')?.addEventListener('click', () => {
    tocar('clique');
    const conteudo = serializar(estado);
    const blob = new Blob([conteudo], { type: 'application/json' });
    const urlBlob = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = urlBlob;
    link.download = nomeArquivoCopia(estado.dragao.nome);
    link.click();
    setTimeout(() => URL.revokeObjectURL(urlBlob), 1000);
  });

  document.getElementById('btn-abrir-copia')?.addEventListener('click', () => {
    tocar('clique');
    if (avisoCopia) avisoCopia.hidden = true;
    inputAbrirCopia?.click();
  });

  inputAbrirCopia?.addEventListener('change', async () => {
    const arq = inputAbrirCopia.files?.[0];
    inputAbrirCopia.value = '';
    if (!arq) return;
    // Um mundo salvo tem uns 2 KB: arquivo grande foi escolhido por engano e nem é lido.
    if (arq.size > TAMANHO_MAXIMO_SALVO) {
      if (avisoCopia) {
        avisoCopia.textContent = 'Este arquivo não é um mundo salvo.';
        avisoCopia.hidden = false;
      }
      return;
    }
    try {
      const texto = await arq.text();
      const res = carregar(texto, { aplicarIlhas: false });
      if (!res.ok) {
        if (avisoCopia) {
          avisoCopia.textContent = res.aviso;
          avisoCopia.hidden = false;
        }
        return;
      }
      abrirConfirmacao('Trocar o mundo de agora por este?', () => {
        fecharModais();
        if (podeSalvar && !gravarSalvo(res.estado, window.localStorage)) {
          abrirEmBreve('Não consegui guardar este mundo no navegador. O de agora continua aqui.');
          return;
        }
        trocandoDeMundo = true; // sem isto, o `pagehide` gravava o mundo de agora por cima da cópia
        recarregarJogo({ continuar: true });
      });
    } catch {
      if (avisoCopia) {
        avisoCopia.textContent = 'Não consegui ler este arquivo.';
        avisoCopia.hidden = false;
      }
    }
  });

  btnConfirmarSim?.addEventListener('click', () => {
    tocar('clique');
    const fn = acaoConfirmarPendente;
    fecharConfirmacao();
    fn?.();
  });

  btnConfirmarNao?.addEventListener('click', () => {
    tocar('clique');
    fecharConfirmacao();
  });

  btnDormirConfirmar?.addEventListener('click', () => dormirAgora());

  /** O sono do Ninho: a cortina desce, o relógio anda e ela acorda (`noNinho`: levada para lá no escuro). */
  function dormirAgora({ noNinho = false } = {}) {
    tocar('clique');
    if (folhaDaCena === 2 && alem()?.dormirNoAcampamento) {
      dormirAberto = false;
      dormindo = true;
      teclas.clear();
      if (telaDormir) telaDormir.hidden = true;
      cortinaDormir?.classList.add('cortina-dormir--ativa');
      setTimeout(() => {
        const res = alem().dormirNoAcampamento(estado);
        estado = res.estado;
        controleCamera.posicionarImediato(estado);
        sincronizarAmbienteDoTempo();
        const falaDormir = res.ate === 'noite'
          ? formatarFala(AVISOS.dormirNoite, { nome: estado.dragao.nome })
          : formatarFala(AVISOS.dormirManha, { dia: res.dia });
        mostrarConversaCoruja(falaDormir, 6);
        if (res.eventos?.length) processarEventosJogo(res.eventos); // “bom dia” primeiro
        salvarAgora();
        setTimeout(() => {
          cortinaDormir?.classList.remove('cortina-dormir--ativa');
          dormindo = false;
        }, 950);
      }, 900);
      return;
    }
    const expBtn = expansao();
    if (expBtn?.ehDormirLuaCheia?.(estado.ilhaNova)) {
      executarDormirLuaCheia();
      return;
    }
    dormirAberto = false;
    dormindo = true;
    teclas.clear();
    if (telaDormir) telaDormir.hidden = true;
    cortinaDormir?.classList.add('cortina-dormir--ativa');
    setTimeout(() => {
      if (noNinho) {
        const n = aoLadoDe('ninho');
        estado = {
          ...estado,
          posicao: { ...estado.posicao, x: n.x, y: alturaDoTerreno(n.x, n.z + 3), z: n.z + 3, modo: 'chao', velocidade: 0, vy: 0 },
        };
        controleCamera.posicionarImediato(estado);
      }
      const faseAntes = estado.ilhaNova?.aberta ? (estado.ilhaNova.fase ?? 0) : 0;
      const foiDormirTerra = Boolean(estado.ilhaNova?.aberta && estado.ilhaNova.capitulo === 3 && estado.ilhaNova.etapa === 'dormir-terra');
      const res = dormirNoNinho(estado);
      const expSono = expansao();
      const faseDepois = expSono?.faseDepoisDeDormir ? expSono.faseDepoisDeDormir(res.estado.ilhaNova) : faseAntes;
      const etapaDepois = expSono?.etapaDepoisDeDormir ? expSono.etapaDepoisDeDormir(res.estado.ilhaNova) : res.estado.ilhaNova?.etapa;
      const mudaChaoP2 = Boolean(expSono?.sonoMudaChaoParte2?.(res.estado.ilhaNova));
      const mudaHistP2 = Boolean(expSono?.sonoMudaHistoriaParte2?.(res.estado.ilhaNova));
      // A história anda com o sono (seção 3.6): ela sempre acorda na manhã seguinte, como a
      // Coruja prometeu. Só a troca de fase (ou marca da Parte 2 que muda o chão) recarrega (X13).
      const historiaAnda = faseDepois !== faseAntes
        || (Boolean(res.estado.ilhaNova?.aberta) && etapaDepois !== res.estado.ilhaNova.etapa)
        || mudaHistP2;
      if (historiaAnda) {
        const diaAcordar = res.ate === 'noite' ? (estado.relogio?.dia ?? 1) + 1 : res.dia;
        estado = {
          ...res.estado,
          relogio: { dia: diaAcordar, hora: 6 },
          ilhaNova: {
            ...res.estado.ilhaNova,
            fase: faseDepois,
            etapa: etapaDepois,
          },
        };
        if (mudaHistP2 && expSono?.aplicarSonoParte2) {
          estado = expSono.aplicarSonoParte2(estado);
          const pP2 = pistaAtual(estado);
          estado = { ...estado, pistaAtual: pP2, pistaTexto: textoDaPista(pP2, estado, estado.nivel).texto };
        }
        if (foiDormirTerra && expSono?.aplicarSonoTerra) {
          estado = expSono.aplicarSonoTerra({
            ...estado,
            ilhaNova: { ...estado.ilhaNova, etapa: 'dormir-terra' },
          });
          const pTerra = pistaAtual(estado);
          estado = { ...estado, pistaAtual: pTerra, pistaTexto: textoDaPista(pTerra, estado, estado.nivel).texto };
        }
        if (faseDepois !== faseAntes || mudaChaoP2) {
          const falaDormir = faseAntes === 0 && faseDepois === 1
            ? (expSono?.FALAS_PROLOGO?.manhaFase1 ?? formatarFala(AVISOS.dormirManha, { dia: diaAcordar }))
            : (faseAntes < 3 && faseDepois >= 3
              ? (expSono?.FALAS_CAP3?.manhaVerde ?? formatarFala(AVISOS.dormirManha, { dia: diaAcordar }))
              : formatarFala(AVISOS.dormirManha, { dia: diaAcordar }));
          salvarAgora();
          recarregarJogo({ continuar: true, cortina: true, falaVolta: falaDormir });
          return;
        }
        res.estado = estado;
        res.ate = 'manha';
        res.dia = diaAcordar;
      }
      estado = res.estado;
      if (res.abriuIlha || estado.ilhaNova?.aberta) {
        garantirExpansaoEmSegundoPlano();
      }
      if (res.abriuAlem || estado.alem?.aberta) {
        garantirAlemEmSegundoPlano();
      }
      if (estado.casas?.aberta) garantirCasasEmSegundoPlano();
      sincronizarAmbienteDoTempo();
      const falaDormir = res.abriuIlha
        ? (expSono?.PISTAS_ILHA_NOVA?.['0.mar'] ?? PISTA_ILHA_ABRIU)
        : (foiDormirTerra
          ? (expSono?.FALAS_CAP3?.manhaTerra ?? formatarFala(AVISOS.dormirManha, { dia: res.dia }))
          : (res.ate === 'noite'
            ? formatarFala(AVISOS.dormirNoite, { nome: estado.dragao.nome })
            : formatarFala(AVISOS.dormirManha, { dia: res.dia })));
      mostrarConversaCoruja(falaDormir, res.abriuIlha || foiDormirTerra ? 10 : 6);
      if (res.eventosAlem?.length) processarEventosJogo(res.eventosAlem); // o jardim abriu enquanto ela dormia
      salvarAgora();
      setTimeout(() => {
        cortinaDormir?.classList.remove('cortina-dormir--ativa');
        dormindo = false;
      }, 950);
    }, 900);
  }

  function abrirBalaoAcampamento() {
    const a = alem();
    if (!a?.FALA_ACAMPAMENTO_CONVITE) return;
    abrirBalaoDeOpcoes({
      quem: 'Dragão-folha',
      figura: 'pinheiro',
      texto: a.FALA_ACAMPAMENTO_CONVITE,
      botoes: [
        {
          texto: 'Vamos!',
          fazer: () => {
            garantirMesaDoMapaTela()?.abrir(estado);
          },
        },
        {
          texto: 'Agora não',
          fazer: () => {},
        },
      ],
    });
  }

  let mesaDoMapaTela = null;
  function garantirMesaDoMapaTela() {
    if (mesaDoMapaTela) return mesaDoMapaTela;
    const criar = alem()?.criarMesaDoMapaTela;
    if (!criar) return null;
    mesaDoMapaTela = criar({
      aoAtualizarEstado: (novoEstado) => {
        estado = novoEstado;
        salvarAgora();
      },
      aoFechar: () => {
        teclas.clear();
      },
    });
    return mesaDoMapaTela;
  }

  let reguaTela = null;
  function garantirReguaTela() {
    if (reguaTela) return reguaTela;
    const criar = alem()?.criarReguaTela;
    if (!criar) return null;
    reguaTela = criar({
      aoAtualizarEstado: (novoEstado, eventos = []) => {
        estado = novoEstado;
        if (eventos?.length) processarEventosJogo(eventos);
        salvarAgora();
      },
      aoFechar: () => {
        teclas.clear();
      },
    });
    return reguaTela;
  }

  let dancaTela = null;
  function garantirDancaTela() {
    if (dancaTela) return dancaTela;
    const criar = alem()?.criarDancaTela;
    if (!criar) return null;
    dancaTela = criar({
      aoFechar: () => {
        teclas.clear();
      },
    });
    return dancaTela;
  }

  let coresAzulTela = null;
  let dicasDoVermelho = 0;
  function garantirCoresAzulTela() {
    if (coresAzulTela) return coresAzulTela;
    const criar = alem()?.criarTelaCores;
    if (!criar) return null;
    coresAzulTela = criar({
      aoAtualizarEstado: (novoEstado, evs) => {
        estado = novoEstado;
        if (evs?.length) processarEventosJogo(evs);
        salvarAgora();
      },
      aoFechar: () => {},
    });
    return coresAzulTela;
  }

  let estalactiteTela = null;
  function garantirEstalactiteTela() {
    if (estalactiteTela) return estalactiteTela;
    const criar = alem()?.criarTelaEstalactite;
    if (!criar) return null;
    estalactiteTela = criar({
      aoAtualizarEstado: (novoEstado, evs) => {
        estado = novoEstado;
        if (evs?.length) processarEventosJogo(evs);
        salvarAgora();
      },
      aoFechar: () => {},
    });
    return estalactiteTela;
  }

  let nomeNevoaTela = null;
  function garantirNomeNevoaTela() {
    if (nomeNevoaTela) return nomeNevoaTela;
    const criar = alem()?.criarTelaNomeNevoa;
    if (!criar) return null;
    nomeNevoaTela = criar({
      aoConfirmar: (nomeBruto) => {
        const res = alem()?.confirmarNomeDragaoNevoa?.(estado, nomeBruto, normalizarNome);
        if (res) {
          estado = res.estado;
          processarEventosJogo(res.eventos);
          salvarAgora();
        }
      },
      aoFechar: () => {
        teclas.clear();
      },
    });
    return nomeNevoaTela;
  }

  let mapaInteiroTela = null;
  function garantirMapaInteiroTela() {
    if (mapaInteiroTela) return mapaInteiroTela;
    const criar = alem()?.criarCartaoMapaInteiroTela;
    if (!criar) return null;
    mapaInteiroTela = criar({
      desenharFolha1: (cv) => desenharMapa(cv, { explorado: () => 1, folha: 1 }),
      desenharFolha2: alem()?.desenharFolha2,
      aoTirarFoto: () => pedirFoto(),
      aoFechar: () => {
        teclas.clear();
      },
    });
    return mapaInteiroTela;
  }

  let fracaoTela = null;
  function garantirFracaoTela() {
    if (fracaoTela) return fracaoTela;
    const criar = alem()?.criarFracaoTela;
    if (!criar) return null;
    fracaoTela = criar({
      aoAtualizarEstado: (novoEstado, eventos = []) => {
        estado = novoEstado;
        if (eventos?.length) processarEventosJogo(eventos);
        salvarAgora();
      },
      aoFechar: () => {
        teclas.clear();
      },
    });
    return fracaoTela;
  }

  /** O balão do dragão-brasa adulto, de dia: a festa é quando escurecer (3.8 da Parte 3). */
  function abrirBalaoDaFesta() {
    const exp = expansao();
    const b = exp.BALAO_DA_FESTA;
    abrirBalaoDeOpcoes({
      quem: 'Dragão-brasa',
      texto: b.texto,
      figura: FIGURA_AMIGO_BALAO.brasa,
      botoes: [
        {
          texto: b.dormir,
          // O mesmo sono do Ninho: ela acorda lá, às 19 h, e a festa começa sozinha.
          fazer: () => dormirAgora({ noNinho: true }),
        },
        { texto: b.agoraNao, fazer: () => {} },
      ],
    });
  }

  /** O pedido de um filhote: passear agora ou não (3.10 da Parte 3). */
  function abrirBalaoDoPedido({ especie, entrada, doDia }) {
    const exp = expansao();
    abrirBalaoDeOpcoes({
      quem: estado.ilhaNova.filhotes?.[especie]?.nome ?? 'Filhote',
      // Quem ainda não escolheu o lugar da casa conta isso antes de pedir o passeio.
      texto: [doDia ? '' : casas()?.aindaPensando?.(estado, especie), exp.textoDoPedido(estado, { entrada, doDia })].filter(Boolean).join(' '),
      chip: exp.criarChipFilhote(especie, 64),
      botoes: [
        {
          texto: 'Vamos passear!',
          fazer: () => {
            const origem = ilhaParte3Cena?.posicoesFilhotes?.()?.[especie] ?? null;
            const r = exp.iniciarPasseioParte3(estado, { especie, entrada }, { origem });
            estado = r.estado;
            processarEventosJogo(r.eventos);
          },
        },
        { texto: 'Agora não', fazer: () => {} },
      ],
    });
  }

  let ultimoMarcoFesta = -1;
  let vezDaFesta = null;

  /** O que a tela mostra no instante `tf` da Festa dos Filhotes: câmera, luz, fogos e os 14 dragões. */
  function desenharFestaParte3(tf, t, dt, movRed) {
    const exp = expansao();
    const ordem = exp.ordemDaFila(estado.ilhaNova);
    const momento = exp.momentoDaFestaNaFila(tf, ordem);
    const ninho = aoLadoDe('ninho');
    controleCamera.atualizarFestival(tf, ninho, { movimentoReduzido: movRed, roteiro: exp.roteiroDaFesta(ordem) });
    ceu.iluminarFesta(POLEIROS_SANTUARIO[momento.especie]?.angulo);
    ceu.focarSombra(ninho.x, ninho.y, ninho.z);
    efeitos.atualizarFestivalFogos(tf, ninho, {
      momento: (x) => {
        const m = exp.momentoDaFestaNaFila(x, ordem);
        return { ato: m.ato, amigo: m.especie };
      },
      cores: ilhaParte3Cena?.coresDosFogos?.() ?? {},
    });
    amigosCena.atualizar(t, estado, camera.position, { qualidade: rend.qualidade, amigoDaVez: momento.especie });
    ilhaParte3Cena?.atualizar?.(t, estado, camera.position, { movimentoReduzido: movRed, tempoFesta: tf, dt });
    dragaoJogador.raiz.position.set(estado.posicao.x, estado.posicao.y, estado.posicao.z);
    dragaoJogador.raiz.rotation.y = Math.atan2(camera.position.x - estado.posicao.x, camera.position.z - estado.posicao.z);
    aplicarPose(dragaoJogador, 'feliz', t);
    return momento;
  }

  /** Um quadro do jogo durante a Festa dos Filhotes (o mundo fica parado, como no Festival). */
  function quadroDaFestaParte3(t, dt) {
    const exp = expansao();
    const congelada = import.meta.env.DEV && opcoesDev.passo === 'p3.festa' && opcoesDev.tempoFesta !== null;
    let acabou = false;
    if (congelada) estado = { ...estado, tempoFestaParte3: opcoesDev.tempoFesta };
    else {
      const r = exp.passoDaFestaParte3(estado, dt);
      estado = r.estado;
      acabou = r.acabou;
    }
    const tf = estado.tempoFestaParte3 ?? 0;
    sincronizarAmbienteDoTempo(t);
    const movRed = movReduzido();
    const momento = desenharFestaParte3(tf, t, dt, movRed);
    const marco = Math.floor(tf / 0.8);
    if (marco !== ultimoMarcoFesta) {
      ultimoMarcoFesta = marco;
      tocar('pop', { fator: 0.8 + (marco % 5) * 0.12 });
    }
    if (momento.especie !== vezDaFesta) {
      vezDaFesta = momento.especie;
      const f = momento.especie ? ilhaParte3Cena?.posicoesFilhotes?.()[momento.especie] : null;
      if (f) {
        tocar('amizade');
        efeitos.dispararBrincadeiraFilhote(momento.especie, f);
      }
    }
    const ninho = aoLadoDe('ninho');
    terreno.atualizar(camera.position);
    espalhar.atualizar(camera.position);
    agua.atualizar(t, ninho.x, ninho.z);
    relva.atualizar(t, ninho, { congelarVento: movRed });
    segredosCena.atualizar(t, estado, camera.position);
    ilhaNovaCena?.atualizar?.(t, estado, camera.position, { movimentoReduzido: movRed });
    ilhaParte2Cena?.atualizar?.(t, estado, camera.position, { movimentoReduzido: movRed });
    efeitos.atualizar(t, estado, {
      hora: estado.relogio?.hora ?? 21,
      poderes: estado.poderes,
      amigos: estado.amigos,
      relogioFeito: Boolean(estado.relogioFeito),
      ilhaNova: estado.ilhaNova,
      dragao: dragaoJogador,
    });
    const fala = momento.especie && momento.u > 0.06 && momento.u < 0.9;
    hud.atualizar(estado, {
      soFala: true,
      mostrarTeclas: false,
      conversaCoruja: fala ? exp.FALA_DA_FESTA : '',
      quemFala: fala ? exp.falanteFilhote(estado.ilhaNova, momento.especie) : null,
      dt,
    });
    if (hudFestivalPular) hudFestivalPular.hidden = false;
    if (acabou) finalizarFestaParte3();
  }

  function finalizarFestaParte3() {
    const exp = expansao();
    if (!exp?.concluirFestaParte3) return;
    if (hudFestivalPular) hudFestivalPular.hidden = true;
    // Atrás do cartão fica o ato final, com os 14 dragões e os fogos, mesmo se ela pulou a festa.
    desenharFestaParte3(Math.max(38.6, estado.tempoFestaParte3 ?? 0), 38.6, 0, true);
    terreno.atualizar(camera.position);
    espalhar.atualizar(camera.position);
    hud.atualizar(estado, { visivel: false });
    vezDaFesta = null;
    ultimoMarcoFesta = -1;
    const res = exp.concluirFestaParte3(estado);
    estado = res.estado;
    processarEventosJogo(res.eventos);
    const pid = pistaAtual(estado);
    estado = { ...estado, pistaAtual: pid, pistaTexto: textoDaPista(pid, estado, estado.nivel).texto };
    salvarAgora();
    if (!cartaoFinalAberto) sairDaFestaParte3();
  }

  function sairDaFestaParte3() {
    efeitos.atualizarFestivalFogos(-1);
    ceu.iluminarFesta();
    controleCamera.posicionarImediato(estado);
  }

  function abrirCartaoFinal() {
    const exp = expansao();
    if (!exp?.abrirCartaoFinalParte3) return;
    cartaoFinalAberto = true;
    teclas.clear();
    exp.abrirCartaoFinalParte3(estado, {
      jogadora: nomeDaCrianca(),
      tempoDeJogo: formatarTempoDeJogo(estado.tempoDeJogo),
      aoContinuar: () => {
        tocar('clique');
        fecharCartaoFinal();
      },
      aoFoto: () => pedirFoto(),
    });
  }

  function fecharCartaoFinal() {
    if (!cartaoFinalAberto) return;
    cartaoFinalAberto = false;
    expansao()?.fecharCartaoFinalParte3?.();
    teclas.clear();
    sairDaFestaParte3();
  }

  const festaParte3EmCurso = () => estado.etapa === 'jogando'
    && estado.ilhaNova?.parte3?.etapa === 'festa' && Boolean(expansao()?.passoDaFestaParte3);

  btnDormirCancelar?.addEventListener('click', () => {
    tocar('clique');
    dormirAberto = false;
    if (telaDormir) telaDormir.hidden = true;
  });

  document.getElementById('btn-outra-aba-continuar')?.addEventListener('click', () => {
    recarregarJogo({ continuar: true });
  });

  document.getElementById('btn-lembrete-pausar')?.addEventListener('click', () => {
    tocar('clique');
    lembreteAberto = false;
    if (telaLembrete) telaLembrete.hidden = true;
    pausado = true;
    atualizarPausaUI();
    if (telaPausa) telaPausa.hidden = false;
  });

  document.getElementById('btn-lembrete-continuar')?.addEventListener('click', () => {
    tocar('clique');
    lembreteAberto = false;
    if (telaLembrete) telaLembrete.hidden = true;
  });

  document.getElementById('btn-continuar-pausa')?.addEventListener('click', fecharModais);
  document.getElementById('btn-fechar-em-breve')?.addEventListener('click', fecharModais);
  hudFestivalPular?.addEventListener('click', () => {
    if (estado.festivalEmCurso) finalizarFestival();
    else if (festaParte3EmCurso()) finalizarFestaParte3();
    else if (cenaIlhaAtiva) finalizarCenaIlha();
  });
  btnContinuarFestival?.addEventListener('click', () => {
    tocar('clique');
    cartaoFestivalAberto = false;
    if (telaFestival) telaFestival.hidden = true;
    teclas.clear();
  });

  // Estado inicial de câmera e UI
  const querContinuar = !modoDevEstado && !vistaFixa && salvoDisponivel && lerSessao('ilhas-continuar') === '1';
  const tipoCortina = lerSessao('ilhas-cortina');
  const querCortina = tipoCortina === '1';
  const querCortinaNevoa = tipoCortina === 'nevoa';
  const falaVolta = lerSessao('ilhas-fala-volta') || '';
  const falaCortinaInicial = lerSessao('ilhas-fala-cortina') || '';
  const querNovoJogo = !modoDevEstado && !vistaFixa && lerSessao('ilhas-novo-jogo') === '1';
  limparSessao();
  // O public/cortina-nevoa.js liga a cortina antes do primeiro desenho. Se a página não continuar o jogo
  // (sem salvo, ou um `?passo=` do npm run dev), ela não pode ficar branca para sempre.
  if (querCortinaNevoa && !querContinuar && cortinaNevoa) {
    cortinaNevoa.classList.remove('cortina-nevoa--ativa');
    cortinaNevoa.setAttribute('aria-hidden', 'true');
  }

  if (querContinuar) {
    if (querCortinaNevoa && cortinaNevoa) {
      cortinaNevoa.style.transition = 'none';
      cortinaNevoa.classList.add('cortina-nevoa--ativa');
      cortinaNevoa.setAttribute('aria-hidden', 'false');
      if (cortinaNevoaFala && falaCortinaInicial) cortinaNevoaFala.textContent = falaCortinaInicial;
    } else if (querCortina && cortinaDormir) {
      cortinaDormir.classList.add('cortina-dormir--ativa');
    }
    carregarEstadoJogavel(salvoDisponivel);
    if (querCortinaNevoa && cortinaNevoa) {
      cortinaNevoa.classList.toggle('cortina-nevoa--arco-iris', estado?.alem?.etapa === 'fim');
    }
    if (!naFolha1 && estado.etapa === 'jogando' && !querCortinaNevoa) {
      if (estado.alem?.etapa === 'nome') {
        garantirNomeNevoaTela()?.abrir({ pularConversa: false });
      } else if (estado.alem?.etapa === 'festa') {
        iniciarCenaIlha('nevoa-final');
      }
    }
    if (falaVolta) {
      mostrarConversaCoruja(falaVolta, 6);
    }
    if (querCortinaNevoa && cortinaNevoa) {
      const esperaBranco = movReduzido() ? 800 : Math.round((alem()?.TEMPOS?.minimoNoBranco ?? 1.6) * 1000);
      const tempoAbrir = movReduzido() ? 0.8 : (alem()?.TEMPOS?.abrir ?? 2.2);
      teclasParadasPelaNevoa = true;
      setTimeout(() => {
        cortinaNevoa.style.transition = `opacity ${tempoAbrir}s ease`;
        cortinaNevoa.classList.remove('cortina-nevoa--ativa');
        cortinaNevoa.setAttribute('aria-hidden', 'true');
        // As teclas voltam quando a cortina acaba de abrir (3.6).
        setTimeout(() => {
          teclasParadasPelaNevoa = false;
          teclas.clear();
        }, tempoAbrir * 1000);
      }, esperaBranco);
    } else if (querCortina && cortinaDormir) {
      setTimeout(() => cortinaDormir.classList.remove('cortina-dormir--ativa'), 150);
    }
  } else if (querNovoJogo) {
    estado = irParaNivel(criarEstado({ etapa: 'inicio', nivel: nivelPadraoSite }));
    posicionarCameraNinho(); // sem isto a câmera ficava em (0, 0, 0), debaixo do mar, atrás do painel
    atualizarBotoesNivelInicio();
    atualizarTelasComeco();
  } else {
    if (!vistaFixa && estado.etapa !== 'jogando') {
      if (dragaoJogador) {
        const n = aoLadoDe('ninho');
        dragaoJogador.raiz.position.set(n.x + 4.2, n.y, n.z + 2.5);
        dragaoJogador.raiz.rotation.y = -0.6;
      }
      posicionarCameraNinho();
      atualizarSwatchesAtivos();
    } else if (!vistaFixa) {
      sincronizarCompanhiaAoCarregar();
      atualizarPausaUI();
    }
    atualizarTelasComeco();
  }

  // Teclado (seção 1.3)
  const TECLAS_BLOQUEADAS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  window.addEventListener('keydown', (e) => {
    if (dormindo || travessiaAtiva || teclasParadasPelaNevoa) {
      if (TECLAS_BLOQUEADAS.has(e.code) || e.code === 'Enter') e.preventDefault();
      return;
    }
    const emCampoTexto = document.activeElement === campoNome
      || document.activeElement === armarioCampoNome
      || document.activeElement === campoNomeFilhote
      || document.activeElement?.tagName === 'INPUT';
    // Em voo o Espaço/setas nunca acionam o botão com foco (senão, depois de clicar no M,
    // o Espaço para subir reabria o mapa). Já num menu ou janela aberta, Espaço e setas no
    // botão/seletor com foco funcionam como de costume (teclado sem mouse).
    const menuAberto = estado.etapa !== 'jogando' || temJanelaAberta();
    const emControle = Boolean(document.activeElement?.closest?.('button, select, input, a[href]'));
    if (!emCampoTexto && TECLAS_BLOQUEADAS.has(e.code) && !(menuAberto && emControle)) {
      e.preventDefault();
    }
    if (outraAbaAberta) return; // só o botão da janela, pelo Enter ou pelo clique
    teclas.add(e.code);

    if (e.repeat) return;
    if (controleCamera?.emPanorama?.()) {
      controleCamera.pularPanorama();
    }
    if (cadernoTela.tratarTecla(e)) return;
    if (mapaTela.tratarTecla(e)) return;
    if (folhaRasgadaTela?.tratarTecla?.(e)) return;
    if (mesaDoMapaTela?.tratarTecla?.(e)) return;
    if (reguaTela?.tratarTecla?.(e)) return;
    if (dancaTela?.tratarTecla?.(e)) return;
    if (fracaoTela?.tratarTecla?.(e)) return;
    if (coresAzulTela?.tratarTecla?.(e)) return;
    if (estalactiteTela?.tratarTecla?.(e)) return;
    if (nomeNevoaTela?.tratarTecla?.(e)) return;
    if (mapaInteiroTela?.tratarTecla?.(e)) return;
    if (casasTelas?.tratarTecla(e)) return;
    if (expansao()?.tratarTeclaParte2?.(e)) return;

    if (e.code === 'Escape') {
      if (confirmarAberto) {
        fecharConfirmacao();
      } else if (amigoBalao) {
        fecharBalaoAmigo();
      } else if (cartaoFestivalAberto) {
        cartaoFestivalAberto = false;
        if (telaFestival) telaFestival.hidden = true;
      } else if (cartaoFinalAberto) {
        fecharCartaoFinal();
      } else if (estado.festivalEmCurso) {
        finalizarFestival();
      } else if (festaParte3EmCurso() && !pausado) {
        finalizarFestaParte3();
      } else if (nomeFilhoteEspecie) {
        return;
      } else if (cenaIlhaAtiva) {
        finalizarCenaIlha();
      } else if (armarioAberto) {
        fecharArmario();
      } else if (dormirAberto) {
        dormirAberto = false;
        if (telaDormir) telaDormir.hidden = true;
      } else if (lembreteAberto) {
        lembreteAberto = false;
        if (telaLembrete) telaLembrete.hidden = true;
      } else if (avisoBreveAberto) {
        fecharModais();
      } else if (filaFalas.atual && !pausado) {
        fecharConversaAtual();
      } else if (estado.etapa === 'jogando') {
        alternarPausa();
      }
      return;
    }
    if (emCampoTexto) return;

    if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (podeFotografar({
        etapa: estado.etapa, emCampoTexto, janelaAberta: temJanelaAberta(), cartaoFinal: cartaoFinalAberto || Boolean(mapaInteiroTela?.estaAberta?.()),
      })) pedirFoto();
      return;
    }

    if (amigoBalao) {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
        if (amigoBalao.fazer?.length === 1) return;
        amigoBalao.foco = amigoBalao.foco === 0 ? 1 : 0;
        sincronizarFocoBalao();
        return;
      }
      if (e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        acionarFocoBalaoAmigo();
        return;
      }
    }

    if (cenaIlhaAtiva && !temJanelaAberta() && !estado.festivalEmCurso) {
      if (e.code === 'Enter') {
        e.preventDefault();
        finalizarCenaIlha();
        return;
      }
    }

    if (e.code === 'KeyE' && estado.etapa === 'ovo') {
      acionarOvo();
    } else if (estado.etapa === 'jogando') {
      // Com uma janela aberta (pausa, dormir, lembrete, confirmação, mapa, caderno), M, C e E não fazem nada:
      // antes, M abria o mapa por cima da pausa e E abria o “dormir” com o jogo pausado.
      const janelaAberta = temJanelaAberta() || estado.festivalEmCurso || festaParte3EmCurso();
      if (e.code === 'KeyP') {
        if (pausado || !janelaAberta) alternarPausa();
      } else if (/^Digit[1-7]$/.test(e.code) && !janelaAberta) {
        const slot = PODERES_INFO[Number(e.code.slice(5)) - 1];
        if (slot?.escolhivel && estado.poderes?.includes(slot.id)) {
          estado = escolherPoder(estado, slot.id);
          tocar('clique');
          salvarAgora();
        }
      } else if (janelaAberta || amigoBalao) {
        // nada
      } else if (e.code === 'KeyM') {
        teclas.clear();
        tocar('clique');
        mapaTela.abrir(estado);
      } else if (e.code === 'KeyC') {
        if (estado.ilhaNova?.capitulo === 4 && estado.ilhaNova?.etapa === 'esperar' && !estado.ilhaNova.dados?.esperarVisto) {
          estado = {
            ...estado,
            ilhaNova: { ...estado.ilhaNova, dados: { ...estado.ilhaNova.dados, esperarVisto: true } },
          };
          salvarAgora();
        }
        teclas.clear();
        tocar('clique');
        const p2Cad = estado.ilhaNova?.parte2;
        if (p2Cad?.capitulo === 5 && (p2Cad.etapa === 'cadeia' || p2Cad.etapa === 'cantar')) {
          cadernoTela.abrir(estado, { aba: 'misteriosa', id: 'quem-come-quem', modoCadeia: true });
        } else {
          cadernoTela.abrir(estado);
        }
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        acionarE();
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    teclas.delete(e.code);
  });
  window.addEventListener('blur', () => teclas.clear());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      teclas.clear();
      salvarAgora();
    } else {
      conferirOutraAba();
    }
  });
  window.addEventListener('pagehide', salvarAgora);
  window.addEventListener('pageshow', conferirOutraAba);
  window.addEventListener('storage', conferirOutraAba);

  let clarao = null;
  let avisoFoto = null;
  let sumirAvisoFoto = 0;
  /** O clarão de 0,15 s e o aviso de 2 s, por cima de tudo (a foto já foi lida do canvas). */
  function avisarFoto(deuCerto) {
    if (!avisoFoto) {
      clarao = document.createElement('div');
      clarao.className = 'clarao-foto';
      clarao.setAttribute('aria-hidden', 'true');
      avisoFoto = document.createElement('div');
      avisoFoto.className = 'aviso-foto painel';
      avisoFoto.setAttribute('role', 'status');
      const img = document.createElement('img');
      img.src = '/figuras/dragoes/brilho.svg';
      img.alt = '';
      avisoFoto.append(img, document.createElement('span'));
      document.body.append(clarao, avisoFoto);
    }
    avisoFoto.lastChild.textContent = deuCerto
      ? 'Foto salva! Está na pasta Downloads.'
      : 'Não consegui salvar a foto. Tente de novo.';
    avisoFoto.hidden = false;
    clarao.hidden = !deuCerto || movReduzido();
    if (deuCerto) tocar('pop');
    setTimeout(() => { clarao.hidden = true; }, 150);
    clearTimeout(sumirAvisoFoto);
    sumirAvisoFoto = setTimeout(() => { avisoFoto.hidden = true; }, 2000);
  }

  let porMarcasDeVolta = null;
  const fotografar = () => tirarFotoSePedida({
    renderer: rend.renderer,
    cena,
    camera,
    esconder: () => { porMarcasDeVolta = efeitos.esconderMarcas(); },
    mostrar: () => porMarcasDeVolta?.(),
    aoTerminar: avisarFoto,
  });

  function lerEntrada() {
    if (amigoBalao || expansao()?.perguntaParte2Aberta?.()) {
      return {
        // Conversando no ar, ela para e paira (sem o freio, seguiria voando sozinha para a frente).
        frente: false, freio: estado.posicao.modo === 'voo', esquerda: false, direita: false,
        subir: false, descer: false, rajada: false, olharCeu: false,
      };
    }
    return {
      frente: teclas.has('KeyW') || teclas.has('ArrowUp'),
      // Esperando o balão da festa abrir, sem tecla nenhuma, ela paira (planando, sairia do Santuário).
      freio: teclas.has('KeyS') || teclas.has('ArrowDown') || (balaoFestaPendente && teclas.size === 0
        && estado.posicao.modo === 'voo' && Boolean(expansao()?.podeAbrirBalaoDaFesta?.(estado))),
      esquerda: teclas.has('KeyA') || teclas.has('ArrowLeft'),
      direita: teclas.has('KeyD') || teclas.has('ArrowRight'),
      subir: teclas.has('Space'),
      descer: teclas.has('ShiftLeft') || teclas.has('ShiftRight'),
      rajada: teclas.has('KeyR'),
      olharCeu: teclas.has('KeyV'),
    };
  }

  let controlesLivres = null;
  if (import.meta.env.DEV && opcoesDev.livre) {
    import('three/addons/controls/OrbitControls.js').then(({ OrbitControls }) => {
      controlesLivres = new OrbitControls(camera, canvas);
      controlesLivres.target.set(...alvoControle);
      controlesLivres.update();
    });
  }

  if (import.meta.env.DEV) {
    window.__cena = {
      renderer: rend.renderer,
      cena,
      camera,
      relva,
      animados,
      retratos,
      registroFalas,
      obterCompanhia: () => companhiaEstado,
      obterCenaIlha: () => cenaIlhaAtiva,
      iniciarCenaIlha: tipo => iniciarCenaIlha(tipo),
      gerarRetrato: (id) => retratos.gerar(ENTRADA_POR_ID[id], estado),
      obterDragao: () => dragaoJogador,
      obterEstado: () => estado,
      trocarEstado: (fn) => { estado = fn(estado); },
      aplicarEnfeite: (id) => { if (dragaoJogador) aplicarEnfeiteDragao(dragaoJogador, id); },
      atualizarCores: (cores) => { if (dragaoJogador) atualizarCoresDragao(dragaoJogador, cores); },
      aplicarPose: (pose, tempo, opcoes) => { if (dragaoJogador) aplicarPose(dragaoJogador, pose, tempo, opcoes); },
      reconstruirIdade: (idade) => reconstruirDragaoJogador(idade),
      renderizarAgora: () => rend.renderer.render(cena, camera),
    };
  }

  // Declaração de função (e não `const`): a cortina de névoa usa isto ao abrir a página, antes desta linha.
  function movReduzido() {
    return Boolean(
      estado.opcoes?.movimentoReduzido
      || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    );
  }
  const focoRelvaFixa = () => (opcoesDev.vista === 'geral'
    ? camera.position
    : (animados[0]?.dragao.raiz.position ?? { x: alvoControle[0], y: alvoControle[1], z: alvoControle[2] }));

  const mostrarTudo = import.meta.env.DEV && opcoesDev.vista === 'geral';
  terreno.atualizar(camera.position);
  espalhar.atualizar(camera.position, { mostrarTudo });
  lugares.atualizar(opcoesDev.parado ? opcoesDev.tempo : 0, camera.position, { mostrarTudo });
  bichos.atualizar(opcoesDev.parado ? opcoesDev.tempo : 0, estado, camera.position);
  amigosCena.atualizar(opcoesDev.parado ? opcoesDev.tempo : 0, estado, camera.position, {
    qualidade: rend.qualidade,
    companhiaEstado,
    companhiaVolta,
  });
  ilhaNovaCena?.atualizar?.(opcoesDev.parado ? opcoesDev.tempo : 0, estado, camera.position, {
    mostrarTudo,
    movimentoReduzido: movReduzido(),
    vistaChuva: import.meta.env.DEV && opcoesDev.vista === 'chuva',
    vistaTerra: import.meta.env.DEV && opcoesDev.vista === 'terra',
    vistaCoco: import.meta.env.DEV && opcoesDev.vista === 'coco',
  });
  ilhaParte2Cena?.atualizar?.(opcoesDev.parado ? opcoesDev.tempo : 0, estado, camera.position, {
    movimentoReduzido: movReduzido(),
    vistaRecife: import.meta.env.DEV && opcoesDev.vista === 'recife',
    vistaPiscina: import.meta.env.DEV && opcoesDev.vista === 'piscina',
    vistaCadeia: import.meta.env.DEV && opcoesDev.vista === 'cadeia',
    vistaTubo: import.meta.env.DEV && opcoesDev.vista === 'tubo',
    modeloCristal: amigosCena?.obterModelo?.('cristal') ?? null,
  });
  if (import.meta.env.DEV && expInicial && opcoesDev.vista === 'amigos') {
    ilhaNovaCena?.atualizarCenaAmigos?.(opcoesDev.parado ? opcoesDev.tempo : 0, 12, 24, camera.position, {
      ativo: true,
      amigoFalando: 'brasa',
    });
  } else if (import.meta.env.DEV && expInicial && opcoesDev.vista === 'bercario') {
    ilhaNovaCena?.atualizarCenaOvos?.(opcoesDev.parado ? opcoesDev.tempo : 0, 10, 24, camera.position, expInicial.PRAIA_DO_BERCARIO, {
      ativo: true,
      amigoFalando: 'brasa',
      ovosPostos: expInicial.ORDEM_DOS_OVOS,
    });
  } else if (import.meta.env.DEV && expInicial && opcoesDev.vista === 'choca') {
    ilhaNovaCena?.atualizarCenaChoca?.(opcoesDev.parado ? opcoesDev.tempo : 0, 2.2, opcoesDev.especie || 'brasa', expInicial.PRAIA_DO_BERCARIO, {
      ativo: true,
    });
  }
  if (import.meta.env.DEV && opcoesDev.passo.startsWith('p3.')) {
    if (opcoesDev.tela === 'festa-noite') abrirBalaoDaFesta();
    if (opcoesDev.tela === 'cartao-final') abrirCartaoFinal();
    if (opcoesDev.tela === 'pedido') abrirBalaoDoPedido({ ...expansao().pedidoDoDia(estado), doDia: true });
    if (opcoesDev.tela === 'passeios') {
      const c = (...ids) => ids.map((entrada, i) => ({ entrada, dia: 22 + i }));
      const carimbos = {
        brasa: c('coral', 'besouro-bombardeiro', 'pinguim'),
        nuvem: c('arvore-oca'),
        agua: c('circulo-de-cogumelos', 'foca'),
        gelo: c('tatu-bola'),
      };
      estado = { ...estado, ilhaNova: { ...estado.ilhaNova, parte3: { ...estado.ilhaNova.parte3, carimbos } } };
    }
  }
  if (import.meta.env.DEV && opcoesDev.tela === 'nome-filhote') {
    abrirNomeFilhote(opcoesDev.especie || 'brasa');
  }
  agua.atualizar(opcoesDev.parado ? opcoesDev.tempo : 0, focoAgua.x, focoAgua.z);
  relva.atualizar(
    opcoesDev.parado ? opcoesDev.tempo : 0,
    vistaFixa ? focoRelvaFixa() : (estado.etapa === 'jogando' ? estado.posicao : focoDoInicio()),
    { imediato: opcoesDev.parado, congelarVento: movReduzido() },
  );

  if (import.meta.env.DEV && opcoesDev.tela === 'abertura' && alem()?.falaAberturaAlem) {
    abrirBalaoDeOpcoes({
      quem: 'Coruja',
      figura: 'coruja',
      texto: alem().falaAberturaAlem(nomeDaCrianca()),
      botoes: [{ texto: 'Ver o mapa', fazer: () => garantirFolhaRasgadaTela()?.abrir() }],
    });
  } else if (import.meta.env.DEV && opcoesDev.tela === 'folha-rasgada') {
    garantirFolhaRasgadaTela()?.abrir();
  } else if (import.meta.env.DEV && opcoesDev.tela === 'caderno-alem') {
    cadernoTela.abrir(estado, { aba: 'alem', id: 'nevoa-do-mar' });
  } else if (import.meta.env.DEV && opcoesDev.tela === 'mesa') {
    garantirMesaDoMapaTela()?.abrir(estado);
  } else if (import.meta.env.DEV && opcoesDev.tela === 'mesa-conta') {
    garantirMesaDoMapaTela()?.abrir(estado, { modo: 'conta' });
  } else if (import.meta.env.DEV && opcoesDev.tela === 'mesa-pronta') {
    garantirMesaDoMapaTela()?.abrir(estado, { modo: 'pronta' });
  } else if (import.meta.env.DEV && opcoesDev.tela === 'passeios') {
    cadernoTela.abrir(estado, { aba: 'misteriosa', modoPasseios: true });
  } else if (import.meta.env.DEV && opcoesDev.tela === 'quem-come-quem') {
    cadernoTela.abrir(estado, { aba: 'misteriosa', id: 'quem-come-quem', modoCadeia: true, forcadaCadeia: true });
  } else if (import.meta.env.DEV && opcoesDev.vista === 'caderno') {
    cadernoTela.abrir(estado, {
      aba: 'dragoes',
      id: opcoesDev.estadoDemo ? 'dragao-folha' : 'faisca',
    });
  } else if (import.meta.env.DEV && opcoesDev.vista === 'ovos') {
    cadernoTela.abrir(estado, {
      aba: 'misteriosa',
      id: opcoesDev.estadoDemo ? 'ovo:nuvem' : undefined,
    });
  } else if (import.meta.env.DEV && opcoesDev.vista === 'calendario-lua') {
    estado = {
      ...estado,
      lua: { ...(estado.lua ?? {}), fasesAnotadas: [1, 2] },
    };
    cadernoTela.abrir(estado, {
      aba: 'ceu',
      id: 'lua',
    });
  } else if (import.meta.env.DEV && opcoesDev.vista === 'mapa') {
    mapaTela.abrir(estado);
  } else if (import.meta.env.DEV && opcoesDev.vista === 'armario') {
    abrirArmario();
  } else if (import.meta.env.DEV && opcoesDev.vista === 'cartao-festival') {
    abrirCartaoFestival();
  } else if (import.meta.env.DEV && opcoesDev.vista === 'santuario' && opcoesDev.tela === 'amigo') {
    abrirBalaoAmigo(opcoesDev.companhia || 'brasa');
    atualizarTelasComeco();
  }

  function dirSolAtual() {
    const h = estado?.relogio?.hora;
    if (!Number.isFinite(h)) return ceu.dirSol;
    return h >= 6 && h <= 18 ? direcaoDoSol(h) : direcaoDaLua(h);
  }

  sincronizarAmbienteDoTempo();
  if (alem()) garantirCenaDoAlem();
  garantirCenaDasCasas();

  let ultimoSomAsa = -1;
  let ultimoSomRajada = -1;
  let fasePassoJogador = 0;

  rend.iniciar(camera, cena, (dt, t) => {
    if (controlesLivres) controlesLivres.update();
    if (tempoFeliz > 0) tempoFeliz = Math.max(0, tempoFeliz - dt);
    if (tempoSoprando > 0) tempoSoprando = Math.max(0, tempoSoprando - dt);
    // As falas só gastam o tempo de leitura quando ela pode lê-las
    const janelaAberta = temJanelaAberta();
    if (!janelaAberta) {
      const passoFila = passoDaFila(filaFalas, dt, {
        manterAtual: estado.estadoRelogio?.etapa === 'esperando_pouso',
      });
      if (passoFila.entrou || passoFila.saiu) {
        sincronizarRegistroFala(passoFila.entrou, passoFila.saiu);
      }
      if (convitePendente && !filaFalas.atual && !amigoBalao && estado.estadoRelogio?.etapa !== 'animando') {
        mostrarConversaCoruja(convitePendente, 10);
        convitePendente = '';
      }
      if (balaoFestaPendente && !filaFalas.atual && !amigoBalao && !cenaIlhaAtiva
        && expansao()?.podeAbrirBalaoDaFesta?.(estado)) {
        balaoFestaPendente = false;
        abrirBalaoDaFesta();
      }
    }

    // Balanço do ovo e pedaços de casca
    if (objetoOvo && tempoBalancoOvo > 0) {
      tempoBalancoOvo = Math.max(0, tempoBalancoOvo - dt);
      objetoOvo.rotation.z = 0.12 + Math.sin(tempoBalancoOvo * 28) * 0.24 * (tempoBalancoOvo / 0.65);
    } else if (objetoOvo) {
      objetoOvo.rotation.z = 0.12;
    }
    if (tempoCasca >= 0) {
      tempoCasca += dt;
      for (const ped of pedacosCasca) {
        ped.mesh.position.x += ped.vx * dt;
        ped.mesh.position.y += ped.vy * dt;
        ped.mesh.position.z += ped.vz * dt;
        ped.vy -= 9.8 * dt;
        ped.mesh.rotation.x += 5 * dt;
        ped.mesh.rotation.z += 4 * dt;
      }
      if (tempoCasca >= 1.5) {
        for (const ped of pedacosCasca) {
          ped.mesh.parent?.remove(ped.mesh);
        }
        pedacosCasca.length = 0;
        tempoCasca = -1;
      }
    }

    if (vistaFixa) {
      for (const { dragao, pose, opcoes } of animados) {
        aplicarPose(dragao, pose, t, opcoes);
      }
      terreno.atualizar(camera.position);
      espalhar.atualizar(camera.position, { mostrarTudo });
      if (opcoesDev.vista === 'santuario') {
        amigosCena.atualizar(t, estado, camera.position, {
          qualidade: rend.qualidade,
          companhiaEstado,
          companhiaVolta,
        });
        segredosCena.atualizar(t, estado, camera.position);
        atualizarAlem(t, dt);
      }
      ilhaNovaCena?.atualizar?.(t, estado, camera.position, {
        mostrarTudo,
        movimentoReduzido: movReduzido(),
        vistaChuva: import.meta.env.DEV && opcoesDev.vista === 'chuva',
        vistaTerra: import.meta.env.DEV && opcoesDev.vista === 'terra',
        vistaCoco: import.meta.env.DEV && opcoesDev.vista === 'coco',
      });
      ilhaParte2Cena?.atualizar?.(t, estado, camera.position, {
        movimentoReduzido: movReduzido(),
        vistaRecife: import.meta.env.DEV && opcoesDev.vista === 'recife',
        vistaPiscina: import.meta.env.DEV && opcoesDev.vista === 'piscina',
        vistaCadeia: import.meta.env.DEV && opcoesDev.vista === 'cadeia',
        vistaTubo: import.meta.env.DEV && opcoesDev.vista === 'tubo',
        vistaCasinha: import.meta.env.DEV && opcoesDev.vista === 'casinha',
        vistaCasinhaBlocos: import.meta.env.DEV && opcoesDev.vista === 'casinha-blocos',
        vistaTartaruga: import.meta.env.DEV && opcoesDev.vista === 'tartaruga',
        vistaTartaruguinhas: import.meta.env.DEV && opcoesDev.vista === 'tartaruguinhas',
      });
      if (expInicial && opcoesDev.vista === 'amigos') {
        ilhaNovaCena?.atualizarCenaAmigos?.(t, 12, 24, camera.position, {
          ativo: true,
          amigoFalando: 'brasa',
        });
      } else if (expInicial && opcoesDev.vista === 'bercario') {
        ilhaNovaCena?.atualizarCenaOvos?.(t, 10, 24, camera.position, expInicial.PRAIA_DO_BERCARIO, {
          ativo: true,
          amigoFalando: 'brasa',
          ovosPostos: expInicial.ORDEM_DOS_OVOS,
        });
      } else if (expInicial && opcoesDev.vista === 'choca') {
        ilhaNovaCena?.atualizarCenaChoca?.(t, 2.2, opcoesDev.especie || 'brasa', expInicial.PRAIA_DO_BERCARIO, {
          ativo: true,
        });
      }
      efeitos.atualizar(t, estado, {
        hora: estado.relogio?.hora ?? 9,
        poderes: estado.poderes,
        amigos: estado.amigos,
        relogioFeito: Boolean(estado.relogioFeito),
        ilhaNova: estado.ilhaNova,
      });
      agua.atualizar(t, focoAgua.x, focoAgua.z);
      relva.atualizar(t, focoRelvaFixa(), { imediato: opcoesDev.parado, congelarVento: movReduzido() });
    } else if (dragaoJogador) {
      if (estado.etapa !== 'jogando') {
        if (estado.etapa === 'nome') {
          aplicarPose(dragaoJogador, 'feliz', t);
        }
        terreno.atualizar(camera.position);
        espalhar.atualizar(camera.position);
        agua.atualizar(t, camera.position.x, camera.position.z);
        relva.atualizar(t, focoDoInicio(), { imediato: opcoesDev.parado, congelarVento: movReduzido() });
      } else if (opcoesDev.parado && import.meta.env.DEV && (opcoesDev.vista === 'jogo' || opcoesDev.vista === 'caderno' || opcoesDev.vista === 'ovos' || opcoesDev.vista === 'calendario-lua' || opcoesDev.vista === 'mapa' || opcoesDev.vista === 'armario' || opcoesDev.vista === 'festival' || opcoesDev.vista === 'cartao-festival' || opcoesDev.em || opcoesDev.olharLua || opcoesDev.passo.startsWith('p3.') || passoN1)) {
        sincronizarAmbienteDoTempo(t);
        dragaoJogador.raiz.position.set(estado.posicao.x, estado.posicao.y, estado.posicao.z);
        dragaoJogador.raiz.rotation.y = Math.PI - (estado.posicao.direcao * Math.PI) / 180;
        let quadroParadoP3 = null;
        const p3FestaParado = estado.ilhaNova?.parte3?.etapa === 'festa';
        const tempoFestaParado = opcoesDev.tempoFesta ?? 38;
        aplicarPose(dragaoJogador, estado.festivalEmCurso || p3FestaParado ? 'feliz' : (estado.posicao.modo === 'chao' ? 'parado' : 'voando'), t, { inclinacao: -0.12 });
        if (p3FestaParado) {
          desenharFestaParte3(tempoFestaParado, t, 0, true);
        } else if (estado.festivalEmCurso) {
          const tfP = estado.tempoFestival ?? opcoesDev.tempo;
          controleCamera.atualizarFestival(tfP, aoLadoDe('ninho'), { movimentoReduzido: true });
          efeitos.atualizarFestivalFogos(tfP, aoLadoDe('ninho'));
          ceu.iluminarFesta(POLEIROS_SANTUARIO[momentoDoFestival(tfP).amigo]?.angulo);
          dragaoJogador.raiz.rotation.y = Math.atan2(camera.position.x - estado.posicao.x, camera.position.z - estado.posicao.z);
          if (hudFestivalPular) hudFestivalPular.hidden = false;
        } else if (opcoesDev.passo === 'p3.chegada') {
          quadroParadoP3 = ilhaParte3Cena?.quadroDaCena?.('p3-chegada', t, opcoesDev.tempoFesta ?? 9, estado, camera) ?? null;
          if (quadroParadoP3?.ela) dragaoJogador.raiz.position.copy(quadroParadoP3.ela);
        } else if (opcoesDev.olharLua) {
          const p = estado.posicao;
          const vL = direcaoDaLua(estado.relogio?.hora ?? 21);
          camera.position.set(p.x - vL.x * 7, p.y + 1.8, p.z - vL.z * 7);
          camera.fov = 42;
          camera.lookAt(p.x + vL.x * 120, p.y + 1.8 + vL.y * 120, p.z + vL.z * 120);
          camera.updateProjectionMatrix();
        } else if (opcoesDev.cam && opcoesDev.mira) {
          camera.position.set(opcoesDev.cam.x, opcoesDev.cam.y, opcoesDev.cam.z);
          if (opcoesDev.fov) {
            camera.fov = opcoesDev.fov;
            camera.updateProjectionMatrix();
          }
          camera.lookAt(opcoesDev.mira.x, opcoesDev.mira.y, opcoesDev.mira.z);
        } else {
          controleCamera.posicionarImediato(estado);
        }
        ceu.focarSombra(estado.posicao.x, estado.posicao.y, estado.posicao.z);
        terreno.atualizar(camera.position);
        espalhar.atualizar(camera.position);
        const posicoesBichosParado = bichos.atualizar(t, estado, camera.position);
        const momentoParado = p3FestaParado
          ? expansao()?.momentoDaFestaNaFila?.(tempoFestaParado, expansao().ordemDaFila(estado.ilhaNova))
          : null;
        amigosCena.atualizar(t, estado, camera.position, {
          qualidade: rend.qualidade,
          companhiaEstado,
          companhiaVolta,
          amigoDaVez: momentoParado?.especie ?? null,
          felizes: quadroParadoP3?.felizes ?? null,
        });
        segredosCena.atualizar(t, estado, camera.position);
        atualizarAlem(t, dt);
        ilhaNovaCena?.atualizar?.(t, estado, camera.position, { movimentoReduzido: movReduzido() });
        ilhaParte2Cena?.atualizar?.(t, estado, camera.position, {
          movimentoReduzido: movReduzido(),
          vistaRecife: import.meta.env.DEV && opcoesDev.vista === 'recife',
          vistaPiscina: import.meta.env.DEV && opcoesDev.vista === 'piscina',
          vistaCadeia: import.meta.env.DEV && opcoesDev.vista === 'cadeia',
          vistaTubo: import.meta.env.DEV && opcoesDev.vista === 'tubo',
          vistaCasinha: import.meta.env.DEV && opcoesDev.vista === 'casinha',
          vistaCasinhaBlocos: import.meta.env.DEV && opcoesDev.vista === 'casinha-blocos',
          vistaTartaruga: import.meta.env.DEV && opcoesDev.vista === 'tartaruga',
          vistaTartaruguinhas: import.meta.env.DEV && opcoesDev.vista === 'tartaruguinhas',
          modeloCristal: amigosCena?.obterModelo?.('cristal') ?? null,
          modeloGelo: amigosCena?.obterModelo?.('gelo') ?? null,
        });
        ilhaParte3Cena?.atualizar?.(t, estado, camera.position, {
          movimentoReduzido: movReduzido(),
          bando: estado.bandoParte3 ?? bandoParte3,
          tempoFesta: p3FestaParado ? tempoFestaParado : null,
          dt: 0,
        });
        efeitos.atualizar(t, estado, {
          hora: estado.relogio?.hora ?? 9,
          poderes: estado.poderes,
          amigos: estado.amigos,
          relogioFeito: Boolean(estado.relogioFeito),
          ilhaNova: estado.ilhaNova,
          posicoesBichos: posicoesBichosParado,
        });
        agua.atualizar(t, estado.posicao.x, estado.posicao.z);
        relva.atualizar(t, estado.posicao, { imediato: true, congelarVento: movReduzido(), trilha: efeitos.trilhaDoFaro() });
        lugares.atualizarEstado(estado, dirSolAtual(), t);
        hud.atualizar(estado, {
          visivel: opcoesDev.vista !== 'caderno' && opcoesDev.vista !== 'ovos' && opcoesDev.vista !== 'calendario-lua' && opcoesDev.vista !== 'mapa' && opcoesDev.vista !== 'armario' && opcoesDev.vista !== 'festival' && opcoesDev.vista !== 'cartao-festival' && opcoesDev.tela !== 'quem-come-quem' && opcoesDev.hudForcado !== false,
          mostrarTeclas: estado.opcoes?.mostrarTeclas !== false,
          acaoE: calcularAcaoE()?.rotulo || '',
          cadeado: avisoDeSegredo(),
          soFala: p3FestaParado,
          conversaCoruja: filaFalas.atual?.texto || (momentoParado?.especie ? expansao().FALA_DA_FESTA : ''),
          quemFala: filaFalas.atual?.falante
            || (momentoParado?.especie ? expansao().falanteFilhote(estado.ilhaNova, momentoParado.especie) : null),
          amigoBalaoAberto: Boolean(amigoBalao),
          termometroForcado: import.meta.env.DEV && opcoesDev.tela === 'termometro',
          temperaturaForcada: import.meta.env.DEV ? opcoesDev.temperaturaForcada : null,
          termometroNoAr: import.meta.env.DEV && opcoesDev.noAr,
          telaDev: import.meta.env.DEV ? opcoesDev.tela : '',
          valorDev: import.meta.env.DEV
        ? (opcoesDev.tela === 'lua-cheia' ? opcoesDev.diaNum : (opcoesDev.temperaturaForcada ?? opcoesDev.profundidadeForcada))
        : null,
          bandoDev: bandoParte3,
          aoAcaoParte2,
        });
      } else if (!janelaAberta) {
        if (estado.festivalEmCurso) {
          const tf = (estado.tempoFestival ?? 0) + dt;
          estado = { ...estado, tempoFestival: tf };
          const marco = Math.floor(tf / 0.8);
          if (marco !== ultimoMarcoFogos) {
            ultimoMarcoFogos = marco;
            tocar('pop', { fator: 0.8 + (marco % 5) * 0.12 });
            // na vez de cada amigo, ele mostra o poder dele (três baforadas)
            const { amigo, u } = momentoDoFestival(tf);
            if (amigo && u < 0.75 && marco % 2 === 0) {
              processarEventosJogo([{ tipo: 'brincadeiraSantuario', amigo, poder: PODER_DO_AMIGO[amigo], pos: posicaoDoAmigo(estado, amigo) }]);
            }
          }
          if (tf >= 36 && !cresceuNoFestival) {
            cresceuNoFestival = true;
            estado = { ...estado, dragao: { ...estado.dragao, idade: 'adulto' } };
            processarEventosJogo([{ tipo: 'crescer', idade: 'adulto' }]);
          }
          sincronizarAmbienteDoTempo(t);
          const ninhoCentro = aoLadoDe('ninho');
          const movRed = estado.opcoes?.movimentoReduzido
            || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          controleCamera.atualizarFestival(tf, ninhoCentro, { movimentoReduzido: movRed });
          ceu.focarSombra(ninhoCentro.x, ninhoCentro.y, ninhoCentro.z);
          terreno.atualizar(camera.position);
          espalhar.atualizar(camera.position);
          agua.atualizar(t, ninhoCentro.x, ninhoCentro.z);
          relva.atualizar(t, ninhoCentro, { congelarVento: movRed });
          amigosCena.atualizar(t, estado, camera.position, {
            qualidade: rend.qualidade,
            companhiaEstado,
            companhiaVolta,
          });
          segredosCena.atualizar(t, estado, camera.position);
          atualizarAlem(t, dt);
          efeitos.atualizar(t, estado, {
            hora: estado.relogio?.hora ?? 21,
            poderes: estado.poderes,
            amigos: estado.amigos,
            relogioFeito: Boolean(estado.relogioFeito),
            dragao: dragaoJogador,
          });
          efeitos.atualizarFestivalFogos(tf, ninhoCentro);
          ceu.iluminarFesta(POLEIROS_SANTUARIO[momentoDoFestival(tf).amigo]?.angulo);
          // Ela fica no meio do Ninho, olhando para a câmera
          dragaoJogador.raiz.position.set(estado.posicao.x, estado.posicao.y, estado.posicao.z);
          dragaoJogador.raiz.rotation.y = Math.atan2(camera.position.x - estado.posicao.x, camera.position.z - estado.posicao.z);
          aplicarPose(dragaoJogador, 'feliz', t);
          if (tempoCrescimento >= 0) {
            tempoCrescimento += dt;
            const prog = Math.min(1, tempoCrescimento / 3.0);
            efeitos.atualizarCrescimento(prog, estado.posicao);
            if (!trocouMalhaCrescimento && prog >= 0.5) {
              reconstruirDragaoJogador('adulto');
              trocouMalhaCrescimento = true;
            }
            if (prog >= 1) {
              tempoCrescimento = -1;
              efeitos.atualizarCrescimento(0, estado.posicao);
            }
          }
          hud.atualizar(estado, { visivel: false });
          if (hudFestivalPular) hudFestivalPular.hidden = false;
          if (tf >= DURACAO_FESTIVAL) {
            finalizarFestival();
          }
          return;
        }
        if (festaParte3EmCurso()) {
          quadroDaFestaParte3(t, dt);
          return;
        }
        if (cenaIlhaAtiva) {
          const expCena = expansao();
          cenaIlhaAtiva.t += dt;
          // Os cartões de “Nova descoberta” do pouso seguem o tempo deles durante a cena
          // (o passo do voo fica parado e o cartão ficava na tela a cena inteira).
          hud.avancarAvisos(dt);
          sincronizarAmbienteDoTempo(t);
          const movRed = movReduzido();
          let lugarDelaNaCena = null;
          if (cenaIlhaAtiva.tipo === 'chegada') {
            controleCamera.atualizarChegadaIlha(cenaIlhaAtiva.t, cenaIlhaAtiva.duracao, {
              posDragao: estado.posicao,
              movimentoReduzido: movRed,
            });
            amigosCena.atualizar(t, estado, camera.position, {
              qualidade: rend.qualidade,
              companhiaEstado,
              companhiaVolta,
            });
          } else if (cenaIlhaAtiva.tipo === 'amigos' && expCena) {
            const ordemAmigos = expCena.ORDEM_AMIGOS_PROLOGO;
            if (cenaIlhaAtiva.t >= 4.2 && !filaFalas.atual && cenaIlhaAtiva.falaIdx < ordemAmigos.length) {
              const idAmg = ordemAmigos[cenaIlhaAtiva.falaIdx];
              cenaIlhaAtiva.amigoFalando = idAmg;
              cenaIlhaAtiva.falaIdx += 1;
              mostrarConversaCoruja(
                expCena.FALAS_PROLOGO.amigos[idAmg],
                3.5,
                ENTRADA_POR_ID[ENTRADA_DO_AMIGO[idAmg]],
              );
            }
            if (cenaIlhaAtiva.falaIdx < ordemAmigos.length || filaFalas.atual) {
              cenaIlhaAtiva.duracao = Math.max(cenaIlhaAtiva.duracao, cenaIlhaAtiva.t + 4.5);
            }
            controleCamera.atualizarCenaAmigos(cenaIlhaAtiva.t, cenaIlhaAtiva.duracao, {
              movimentoReduzido: movRed,
            });
            amigosCena.atualizar(t, estado, camera.position, { ocultarTodos: true });
            ilhaNovaCena?.atualizarCenaAmigos?.(t, cenaIlhaAtiva.t, cenaIlhaAtiva.duracao, camera.position, {
              ativo: true,
              amigoFalando: cenaIlhaAtiva.amigoFalando,
            });
          } else if (cenaIlhaAtiva.tipo === 'ovos' && expCena) {
            if (cavandoAte > 0) {
              cavandoAte = Math.max(0, cavandoAte - dt);
              cenaIlhaAtiva.t = 0;
            }
            const tempoOvos = Math.max(0, cenaIlhaAtiva.t);
            const passoFala = Math.floor((tempoOvos - 2.6) / 2.6);
            const ordemOvos = expCena.ORDEM_DOS_OVOS;
            if (tempoOvos >= 2.6 && !filaFalas.atual && cenaIlhaAtiva.falaIdx < ordemOvos.length && passoFala >= cenaIlhaAtiva.falaIdx) {
              const idAmg = ordemOvos[cenaIlhaAtiva.falaIdx];
              cenaIlhaAtiva.amigoFalando = idAmg;
              cenaIlhaAtiva.ovosPostos.push(idAmg);
              cenaIlhaAtiva.falaIdx += 1;
              mostrarConversaCoruja(
                expCena.FALAS_OVOS[idAmg],
                2.8,
                ENTRADA_POR_ID[ENTRADA_DO_AMIGO[idAmg]],
              );
            }
            if (cenaIlhaAtiva.falaIdx < ordemOvos.length || filaFalas.atual) {
              cenaIlhaAtiva.duracao = Math.max(cenaIlhaAtiva.duracao, cenaIlhaAtiva.t + 3.5);
            }
            controleCamera.atualizarCenaOvos(tempoOvos, cenaIlhaAtiva.duracao, estado.ilhaNova?.bercario, {
              movimentoReduzido: movRed,
            });
            amigosCena.atualizar(t, estado, camera.position, { ocultarTodos: true });
            ilhaNovaCena?.atualizarCenaOvos?.(t, tempoOvos, cenaIlhaAtiva.duracao, camera.position, estado.ilhaNova?.bercario, {
              ativo: true,
              amigoFalando: cenaIlhaAtiva.amigoFalando,
              ovosPostos: cenaIlhaAtiva.ovosPostos,
            });
          } else if (cenaIlhaAtiva.tipo === 'choca' && expCena) {
            if (cenaIlhaAtiva.t >= 1.5 && !cenaIlhaAtiva.cascaSolta) {
              cenaIlhaAtiva.cascaSolta = true;
              tocar('acerto');
              efeitos.dispararBrincadeiraFilhote(cenaIlhaAtiva.especie, estado.ilhaNova?.bercario ?? expCena.PRAIA_DO_BERCARIO);
            }
            controleCamera.atualizarCenaChoca(estado.ilhaNova?.bercario);
            amigosCena.atualizar(t, estado, camera.position, {
              qualidade: rend.qualidade,
              companhiaEstado,
              companhiaVolta,
            });
            ilhaNovaCena?.atualizarCenaChoca?.(t, cenaIlhaAtiva.t, cenaIlhaAtiva.especie, estado.ilhaNova?.bercario, {
              ativo: true,
            });
          } else {
            const quadroAlem = alemCena?.quadroDaCena?.(cenaIlhaAtiva.tipo, cenaIlhaAtiva.t, estado, camera);
            const quadroP2 = quadroAlem ? null : ilhaParte2Cena?.quadroDaCena?.(cenaIlhaAtiva.tipo, t, cenaIlhaAtiva.t, estado, camera);
            const quadroCasa = casasCena?.quadroDaCena(cenaIlhaAtiva.tipo, cenaIlhaAtiva.t, cenaIlhaAtiva.especie, camera, opcoesDaCenaDasCasas());
            if (quadroCasa) {
              lugarDelaNaCena = desenharCenaDaCasa(quadroCasa, t);
            } else if (quadroAlem) {
              lugarDelaNaCena = quadroAlem.ela;
              const a5 = alem();
              if (cenaIlhaAtiva.tipo === 'nevoa-final' && !cenaIlhaAtiva.falouChegada && a5?.FALA_DA_CHEGADA
                && cenaIlhaAtiva.t >= a5.MOMENTO_DA_CHEGADA) {
                cenaIlhaAtiva.falouChegada = true;
                processarEventosJogo([a5.FALA_DA_CHEGADA]);
              }
            } else if (quadroP2) {
              if (quadroP2.casca && !cenaIlhaAtiva.cascaSolta) {
                cenaIlhaAtiva.cascaSolta = true;
                tocar('acerto');
                efeitos.dispararBrincadeiraFilhote(cenaIlhaAtiva.especie, quadroP2.casca);
              }
              amigosCena.atualizar(t, estado, camera.position, { ocultarTodos: true });
            } else {
              const quadroP3 = ilhaParte3Cena?.quadroDaCena?.(cenaIlhaAtiva.tipo, t, cenaIlhaAtiva.t, estado, camera);
              if (quadroP3) {
                if (quadroP3.fala && cenaIlhaAtiva.falaIdx === 0) {
                  cenaIlhaAtiva.falaIdx += 1;
                  mostrarConversaCoruja(
                    quadroP3.fala.texto,
                    quadroP3.fala.duracao ?? 4.5,
                    quadroP3.fala.falante ?? null,
                    quadroP3.fala.chave ?? null,
                  );
                }
                lugarDelaNaCena = quadroP3.ela ?? null;
                // Na chegada ao Santuário, os pais estão nos poleiros; nas outras cenas, só os filhotes.
                amigosCena.atualizar(t, estado, camera.position, quadroP3.adultos
                  ? { qualidade: rend.qualidade, companhiaEstado, companhiaVolta, felizes: quadroP3.felizes }
                  : { ocultarTodos: true });
              }
            }
          }
          const pCena = lugarDelaNaCena ? { ...estado.posicao, ...lugarDelaNaCena } : estado.posicao;
          dragaoJogador.raiz.position.set(pCena.x, pCena.y, pCena.z);
          dragaoJogador.raiz.rotation.y = Math.PI - (pCena.direcao * Math.PI) / 180;
          const poseNoAr = cenaIlhaAtiva.tipo === 'p3-chegada' ? 'voando' : 'planando';
          aplicarPose(dragaoJogador, pCena.pose ?? (pCena.modo === 'chao' ? 'parado' : poseNoAr), t, { noAr: pCena.modo === 'voo' });
          ceu.focarSombra(pCena.x, pCena.y, pCena.z);
          terreno.atualizar(camera.position);
          espalhar.atualizar(camera.position);
          agua.atualizar(t, pCena.x, pCena.z);
          relva.atualizar(t, pCena, { congelarVento: movRed });
          ilhaNovaCena?.atualizar?.(t, estado, camera.position, { movimentoReduzido: movRed });
          ilhaParte2Cena?.atualizar?.(t, estado, camera.position, {
            movimentoReduzido: movRed,
            ocultarFilhoteEspecie: ilhaParte2Cena?.duracaoDaCena?.(cenaIlhaAtiva.tipo) ? cenaIlhaAtiva.especie : null,
          });
          ilhaParte3Cena?.atualizar?.(t, estado, camera.position, {
            movimentoReduzido: movRed,
            bando: estado.bandoParte3 ?? bandoParte3,
            dt,
          });
          segredosCena.atualizar(t, estado, camera.position);
          atualizarAlem(t, dt);
          efeitos.atualizar(t, estado, {
            hora: estado.relogio?.hora ?? 9,
            poderes: estado.poderes,
            amigos: estado.amigos,
            relogioFeito: Boolean(estado.relogioFeito),
            ilhaNova: estado.ilhaNova,
          });
          hud.atualizar(estado, {
            visivel: opcoesDev.hudForcado !== false,
            mostrarTeclas: false,
            conversaCoruja: filaFalas.atual?.texto || '',
            quemFala: filaFalas.atual?.falante || null,
            dt,
          });
          if (['sete-luzes', 'luzes-sobem'].includes(cenaIlhaAtiva.tipo)) bussolaDaCamera();
          if (hudFestivalPular && cenaIlhaAtiva.tipo !== 'choca') hudFestivalPular.hidden = false;
          const esperaFala = cenaIlhaAtiva.tipo === 'amigos' || cenaIlhaAtiva.tipo === 'ovos';
          if (cenaIlhaAtiva.t >= cenaIlhaAtiva.duracao && (!esperaFala || !filaFalas.atual)) {
            finalizarCenaIlha();
          }
          return;
        }
        if (travessiaAtiva) {
          const a = alem();
          const movRed = movReduzido();
          const durFechar = movRed ? 0.8 : (a?.TEMPOS?.fechar ?? 2.2);
          travessiaAtiva.t += dt;
          const u = Math.min(1, travessiaAtiva.t / durFechar);
          const sinal = travessiaAtiva.lado === 'ida' ? 1 : -1;
          const vx = travessiaAtiva.origem.x + sinal * 12 * travessiaAtiva.t;
          const vy = travessiaAtiva.origem.y;
          const vz = travessiaAtiva.origem.z;
          dragaoJogador.raiz.position.set(vx, vy, vz);
          dragaoJogador.raiz.rotation.y = Math.PI - ((sinal > 0 ? 90 : 270) * Math.PI) / 180;
          aplicarPose(dragaoJogador, 'planando', t, { noAr: true, planando: true, inclinacao: 0 });
          const camX = vx - sinal * 13;
          camera.position.set(camX, vy + 3, vz);
          camera.lookAt(vx + sinal * 24, vy - 0.5, vz);
          const corBranco = a?.COR_NEVOA?.branco ?? 0xeef4f6;
          const perto = 16 - 7 * u;
          const longe = 78 - 20 * u;
          ceu.pintarNevoaTemporaria(corBranco, [perto, longe], { alto: corBranco });
          alemCena?.atualizar?.(t, estado, {
            fatorNoite: ultimoFatorNoite,
            movimentoReduzido: movRed,
            travessia: { lado: travessiaAtiva.lado, x: vx, y: vy, z: vz, t: travessiaAtiva.t },
          });
          if (cortinaNevoa && u >= 0.45 && !travessiaAtiva.cortinaLigada) {
            travessiaAtiva.cortinaLigada = true;
            if (cortinaNevoaFala) cortinaNevoaFala.textContent = travessiaAtiva.falaCortina;
            cortinaNevoa.style.transition = `opacity ${movRed ? 0.4 : 0.8}s ease`;
            cortinaNevoa.classList.toggle('cortina-nevoa--arco-iris', estado?.alem?.etapa === 'fim');
            cortinaNevoa.classList.add('cortina-nevoa--ativa');
            cortinaNevoa.setAttribute('aria-hidden', 'false');
          }
          if (travessiaAtiva.t >= durFechar && !travessiaAtiva.finalizada) {
            travessiaAtiva.finalizada = true;
            const lado = travessiaAtiva.lado;
            const anterior = estado;
            const res = a.prepararSaidaDaTravessia(estado, lado);
            // Muda `estado` ANTES de salvar para o `pagehide` não desfazer a travessia (seção 3.6).
            estado = res.estado;
            if (!salvarAgora()) {
              const rev = a.reverterTravessiaSemSalvar(anterior, lado);
              estado = rev.estado;
              travessiaAtiva = null;
              ceu.restaurarNevoaTemporaria();
              if (cortinaNevoa) {
                cortinaNevoa.classList.remove('cortina-nevoa--ativa');
                cortinaNevoa.setAttribute('aria-hidden', 'true');
              }
              alemCena?.atualizar?.(t, estado, { fatorNoite: ultimoFatorNoite, movimentoReduzido: movRed });
              mostrarConversaCoruja(rev.falaCoruja, 9);
              return;
            }
            recarregarJogo({ continuar: true, cortina: 'nevoa', falaCortina: res.falaCortina });
          }
          return;
        }
        const ladoTravessia = alem()?.vaiAtravessar?.(estado.posicao, Boolean(estado.alem?.aberta));
        if (ladoTravessia && !(import.meta.env.DEV && opcoesDev.parado)) {
          const a = alem();
          const primeira = ladoTravessia === 'ida'
            && (estado.alem?.etapa === 'passagem' || estado.alem?.etapa === 'chamado');
          teclas.clear();
          tocar('rajada');
          travessiaAtiva = {
            lado: ladoTravessia,
            t: 0,
            origem: { x: estado.posicao.x, y: estado.posicao.y, z: estado.posicao.z },
            falaCortina: primeira ? a.FALA_CORTINA_PRIMEIRA : a.FALA_CORTINA_VOLTA,
            cortinaLigada: false,
            finalizada: false,
          };
          return;
        }
        tempoSessaoAtivo += dt;
        tempoSemSalvar += dt;
        if (!lembreteMostrado && tempoSessaoAtivo >= 1800) {
          lembreteMostrado = true;
          lembreteAberto = true;
          if (telaLembrete) telaLembrete.hidden = false;
          salvarAgora();
          return;
        }

        const entrada = import.meta.env.DEV && passoP3EmMedida && opcoesDev.medir ? {} : lerEntrada();
        camera.getWorldDirection(dirCamVec);
        const dirSol = dirSolAtual();
        if (estado.posicao.modo !== 'chao' || marcoPorPosicao(estado.posicao.x, estado.posicao.z) < 0) {
          ultimoMarcoRelogio = -1;
        }
        medirQualidadeAutomatica(dt);
        const posicoesBichos = {
          ...bichos.atualizar(t, estado, camera.position),
          ...(alemCena?.posicoesBichosAlem?.() ?? {}),
        };
        const posAntesMedida = import.meta.env.DEV && passoP3EmMedida && opcoesDev.medir ? estado.posicao : null;
        const res = passo(estado, entrada, dt, {
          posCamera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
          dirCamera: { x: dirCamVec.x, y: dirCamVec.y, z: dirCamVec.z },
          temposMira,
          posicoesBichos,
          posCompanhia: companhiaEstado ? { x: companhiaEstado.x, y: companhiaEstado.y, z: companhiaEstado.z } : null,
          posFilhotes: {
            ...(ilhaNovaCena?.posicoesFilhotes?.() ?? {}),
            ...(ilhaParte2Cena?.posicoesFilhotes?.() ?? {}),
            ...(ilhaParte3Cena?.posicoesFilhotes?.() ?? {}),
          },
          direcoesCeu: {
            sol: dirSol,
            lua: ceu.dirLua,
            'cruzeiro-do-sul': ceu.dirCruzeiro,
            'tres-marias': ceu.dirTresMarias,
            venus: ceu.dirVenus,
            'arco-iris': ultimoClimaCena.dirArcoIris,
            'estrela-cadente': ultimoClimaCena.dirEstrelaCadente,
            posChuva: ultimoClimaCena.posChuva,
          },
          ultimoMarcoRelogio,
          leve: rend.qualidade === 'leve',
        });
        estado = posAntesMedida ? { ...res.estado, posicao: posAntesMedida } : res.estado;
        sincronizarAmbienteDoTempo(t);
        // Os cartões de descoberta esperam a faixa “cresceu!” sair.
        if (!casasTelas?.temFaixa()) hud.avancarAvisos(dt);

        const salvouNoPasso = processarEventosJogo(res.eventos);
        if (!salvouNoPasso && tempoSemSalvar >= 15) {
          salvarAgora();
        }
        const expLoop = expansao();
        if (companhiaEstado && expLoop?.passoDaCompanhia) {
          const pc = expLoop.passoDaCompanhia(companhiaEstado, estado.posicao, dt);
          companhiaEstado = pc.companhia;
          const com = expLoop.verificarComentarioCompanhia(companhiaEstado, estado, dt, {
            emCena: Boolean(estado.festivalEmCurso),
          });
          companhiaEstado = com.companhia;
          if (com.fala) {
            mostrarFalaCompanhia(companhiaEstado.amigoId, com.fala);
          }
        }
        if (companhiaVolta && expLoop?.passoDaCompanhia) {
          const pv = expLoop.passoDaCompanhia(companhiaVolta, estado.posicao, dt);
          companhiaVolta = pv.chegouEmCasa ? null : pv.companhia;
        }
        amigosCena.atualizar(t, estado, camera.position, {
          qualidade: rend.qualidade,
          companhiaEstado,
          companhiaVolta,
        });
        segredosCena.atualizar(t, estado, camera.position);
        atualizarAlem(t, dt);
        ilhaNovaCena?.atualizar?.(t, estado, camera.position, { movimentoReduzido: movReduzido() });
        ilhaParte2Cena?.atualizar?.(t, estado, camera.position, {
          movimentoReduzido: movReduzido(),
          modeloCristal: amigosCena?.obterModelo?.('cristal') ?? null,
          modeloGelo: amigosCena?.obterModelo?.('gelo') ?? null,
        });
        ilhaParte3Cena?.atualizar?.(t, estado, camera.position, {
          movimentoReduzido: movReduzido(),
          bando: estado.bandoParte3 ?? bandoParte3,
          dt,
        });

        const p = estado.posicao;
        dragaoJogador.raiz.position.set(p.x, p.y, p.z);
        dragaoJogador.raiz.rotation.y = Math.PI - (p.direcao * Math.PI) / 180;

        if (tempoCrescimento >= 0) {
          tempoCrescimento += dt;
          const prog = Math.min(1, tempoCrescimento / 3.0);
          efeitos.atualizarCrescimento(prog, p);
          const escDe = (DADOS_IDADE[idadeAnteriorCrescimento] ?? DADOS_IDADE.filhote).escala;
          const escPara = (DADOS_IDADE[idadeAlvoCrescimento] ?? DADOS_IDADE.jovem).escala;
          const escAtual = escDe + (escPara - escDe) * prog;
          if (!trocouMalhaCrescimento && prog >= 0.5) {
            reconstruirDragaoJogador(idadeAlvoCrescimento);
            trocouMalhaCrescimento = true;
          }
          const escBase = (DADOS_IDADE[trocouMalhaCrescimento ? idadeAlvoCrescimento : idadeAnteriorCrescimento] ?? DADOS_IDADE.filhote).escala;
          dragaoJogador.raiz.scale.setScalar(escAtual / escBase);
          if (prog >= 1) {
            dragaoJogador.raiz.scale.setScalar(1);
            tempoCrescimento = -1;
            efeitos.atualizarCrescimento(0, p);
          }
        }

        const itemIlha = estado.ilhaNova?.dados?.carregando || estado.ilhaNova?.parte2?.dados?.carregando || null;
        const carregandoBloco = estaCarregandoBloco(estado) || itemIlha === 'gelo';
        if (blocoCarregado) blocoCarregado.visible = carregandoBloco;
        if (itensIlhaCarregados) {
          for (const [tipoItem, mesh] of Object.entries(itensIlhaCarregados)) {
            mesh.visible = itemIlha === tipoItem;
          }
        }
        const carregandoAlgo = carregandoBloco || Boolean(itemIlha);
        const poseBase = poseDoVoo(p, estado.dragao.idade);
        const pose = tempoSoprando > 0
          ? 'soprando'
          : (tempoFeliz > 0 && p.modo === 'chao'
            ? 'feliz'
            : (carregandoAlgo ? 'carregando' : poseBase));
        // Passadas no ritmo da velocidade: correndo com a Rajada, as pernas aceleram junto.
        const andarBase = DADOS_IDADE[estado.dragao.idade]?.andar ?? 4.5;
        const ritmoPasso = Math.min(FATOR_CORRIDA, Math.max(1, Math.abs(p.velocidade ?? 0) / andarBase));
        fasePassoJogador = (fasePassoJogador + dt * 7 * ritmoPasso) % (Math.PI * 200);
        aplicarPose(dragaoJogador, pose, t, {
          inclinacao: p.inclinacao,
          subida: p.subida,
          noAr: p.modo === 'voo',
          andando: p.modo === 'chao' && Math.abs(p.velocidade ?? 0) > 0.3,
          planando: poseBase === 'planando',
          fasePasso: fasePassoJogador,
        });
        suavizarTrocaDePose(dragaoJogador, `${pose} ${p.modo} ${poseBase === 'planando'}`, dt);

        if (pose === 'voando' && dt > 0 && t - ultimoSomAsa >= 0.55) {
          tocar('asa');
          ultimoSomAsa = t;
        }
        const rajadaPresa = Number.isFinite(expLoop?.velocidadeMaximaParte3?.(estado) ?? NaN);
        if (entrada.rajada && !rajadaPresa && estado.poderes?.includes('rajada') && p.modo === 'voo' && dt > 0 && t - ultimoSomRajada >= 0.6) {
          tocar('rajada');
          ultimoSomRajada = t;
        }
        // No chão: andando, a Rajada faz correr (voo.js); parado, ela sopra (o dente-de-leão do
        // Cap. 3 é soprado assim). Sem som nem vento ela achava que o R não funcionava fora do voo.
        const paradoNoChao = p.modo === 'chao' && Math.abs(p.velocidade ?? 0) < 0.3;
        if (entrada.rajada && estado.poderes?.includes('rajada') && paradoNoChao && dt > 0 && t - ultimoSomRajada >= 0.6) {
          tocar('rajada');
          ultimoSomRajada = t;
          tempoSoprando = 0.65;
          const radR = (p.direcao * Math.PI) / 180;
          const dirR = { x: Math.sin(radR), y: 0.05, z: -Math.cos(radR) };
          const bocaR = new THREE.Vector3(p.x + dirR.x * 1.4, p.y + 1.4, p.z + dirR.z * 1.4);
          if (dragaoJogador?.partes?.boca) dragaoJogador.partes.boca.getWorldPosition(bocaR);
          efeitos.dispararSopro('rajada', bocaR, dirR, { doJogador: true });
        }

        if (!controlesLivres) {
          const movRed = estado.opcoes?.movimentoReduzido
            || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          // Só quando ela já olha mais ou menos para o norte: senão, o V nunca mostrava a Lua nem o Cruzeiro do Sul.
          if (!entrada.olharCeu) olhaParaONorte = Math.cos((p.direcao * Math.PI) / 180) > 0.7;
          const dirConstelacaoV = naFolha1 && olhaParaONorte && ultimoFatorNoite > 0.3 && estado?.casas?.constelacao?.linhas?.length
            ? casas()?.DIR_CONSTELACAO ?? null
            : null;
          controleCamera.atualizar(estado, dt, { olharCeu: entrada.olharCeu, movimentoReduzido: movRed, dirAlvoCeu: dirConstelacaoV });
        }
        ceu.focarSombra(p.x, p.y, p.z);
        terreno.atualizar(camera.position);
        // na folha 2 quem mostra e esconde as plantas é o corte da névoa, em `atualizarAlem`
        if (folhaDaCena !== 2) espalhar.atualizar(camera.position);
        agua.atualizar(t, p.x, p.z);
        // a trilha do Faro é a do quadro anterior: efeitos.atualizar vem logo abaixo
        relva.atualizar(t, p, { congelarVento: movReduzido(), trilha: efeitos.trilhaDoFaro() });
        const infoPista = textoDaPista(estado.pistaAtual ?? pistaAtual(estado), estado, estado.nivel);
        efeitos.atualizar(t, estado, {
          hora: estado.relogio?.hora ?? 9,
          poderes: estado.poderes,
          amigos: estado.amigos,
          relogioFeito: Boolean(estado.relogioFeito),
          ilhaNova: estado.ilhaNova,
          guia: infoPista.guia,
          posicoesBichos,
          dragao: dragaoJogador,
        });
        lugares.atualizarEstado(estado, dirSol, t);
        const mostrarTeclas = estado.opcoes?.mostrarTeclas !== false && estado.tempoDeJogo < 600;
        hud.atualizar(estado, {
          visivel: opcoesDev.hudForcado !== false,
          mostrarTeclas,
          acaoE: calcularAcaoE()?.rotulo || '',
          ocultarBussola: Boolean(casasTelas?.escondeBussola?.()),
          cadeado: avisoDeSegredo(),
          conversaCoruja: filaFalas.atual?.texto || '',
          quemFala: filaFalas.atual?.falante || null,
          amigoBalaoAberto: Boolean(amigoBalao),
          dt,
          termometroForcado: import.meta.env.DEV && opcoesDev.tela === 'termometro',
          temperaturaForcada: import.meta.env.DEV ? opcoesDev.temperaturaForcada : null,
          termometroNoAr: import.meta.env.DEV && opcoesDev.noAr,
          telaDev: import.meta.env.DEV ? opcoesDev.tela : '',
          valorDev: import.meta.env.DEV
        ? (opcoesDev.tela === 'lua-cheia' ? opcoesDev.diaNum : (opcoesDev.temperaturaForcada ?? opcoesDev.profundidadeForcada))
        : null,
          bandoDev: bandoParte3,
          aoAcaoParte2,
        });
      }
    }

    if (casasTelas?.quadro() && !pausado) quadroDoBrinquedo(t, dt);
    if (!vistaFixa) ceu.seguirCamera(camera.position);
    if (!estado.opcoes?.movimentoReduzido && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      espalhar.balancar(t);
    }
    lugares.atualizar(t, camera.position, { mostrarTudo });
  }, fotografar);
}
