// tela.js — liga o canvas, o renderizador e (nas próximas etapas) o jogo do Vale dos Dinos.
// Regra do silêncio (seção 3 do PLANO-P21): a voz fica exclusiva de ajuda.js.
import * as THREE from 'three';
import { QUALIDADES, criarRenderizador } from '../../Games/ilhas-dos-dragoes/cena/renderizador.js';
import { tocar } from '../../shared/sons.js';
import { lancarConfete } from '../../shared/confete.js';
import { registrarRodada } from '../../shared/descobertas.js';
import { caminhoDaFigura } from '../../shared/catalogo-figuras.js';
import * as V from './vale.js';
import { CAPITULOS_PRONTOS, CAPITULO_POR_COMO, FIGURA_ESTRELA, FIGURA_FILHOTE, FIGURA_FRUTO, FIGURA_GOTA, FIGURA_OSSO, FIGURA_OVO, FIGURA_PEDRA, FIGURA_SOM, MISSAO_POR_ID, ORDEM_DINOS, estrelasDisponiveis } from './dados.js';
import { carregarSalvo, gravarSalvo } from './salvar.js';
import { criarJogo } from './jogo.js';
import { derrubarEstrelasComRugido, pegarEstrelasComPescoco, quebrarEstrelaCabecada, resumoRegiao } from './estrelas.js';
import { RAIO_BANHO, RAIO_ESCORREGADOR, acionarEscorregador, configuracaoM6, criarEstadoRisadinhaEsconde, derrubarItensComRugido, esguicharBanho, passoRisadinhaEsconde, quebrarItemDaMissao } from './missoes.js';
import { criarFila, entrarNaFila, limparFila, passoFila } from './fila.js';
import { VELOCIDADE_RE, criarEstadoAndar, iniciarCabecada, obstaculosDoVale, passoAndar } from './andar.js';
import { criarHud } from './hud.js';
import { criarVale } from './cena/terreno.js';
import { DINOS, criarDino, descartarDino, posar } from './cena/dinos.js';
import { CAMERA_DE_TRAS, criarCamera } from './cena/camera.js';
import { criarEfeitos } from './cena/efeitos.js';
import { criarEstrelas3d } from './cena/estrelas-3d.js';
import { criarMarcas } from './cena/marcas.js';
import { OBSTACULOS_MISSOES, criarMissoes3d } from './cena/missoes-3d.js';
import { criarFase2_3d } from './cena/fase2-3d.js';
import { OBSTACULOS_FASE3, criarFase3_3d } from './cena/fase3-3d.js';
import { gerarRetratos } from './cena/retratos.js';
import { amostrarPegadas, calcularCaminho, criarGradeCaminho, suavizarCaminho } from './caminho.js';
import { criarControladorAjuda, escolherAlvoAjuda } from './ajuda.js';

const FATOR_PASSO = Object.freeze({ rex: 0.9, tri: 0.95, braq: 0.72, ptero: 1.25 });
const giroDoRumo = rumo => Math.PI - (rumo * Math.PI) / 180;

/** Tela inicial: as estrelas da trilha da largada ficariam na frente dos dinos e do botão. */
const atrasDosDinos = e => (CAPITULO_POR_COMO[e.como] ?? 99) <= CAPITULOS_PRONTOS && !(Math.abs(e.x) < 6 && e.z > 18);

/** As 6 pedras das estrelas e as 3 da Missão 4, inteiras. */
const TODAS_AS_RACHADAS = [
  ...estrelasDisponiveis(CAPITULOS_PRONTOS).filter(e => e.como === 'cabecada').map(({ id, x, z }) => ({ id, x, z, origem: 'estrela' })),
  ...MISSAO_POR_ID.m4.itens.map((id, indice) => ({ id, indice, x: V.PONTO_POR_ID[id].x, z: V.PONTO_POR_ID[id].z, origem: 'm4' })),
].map(p => Object.freeze({ ...p, raio: 1.45, tipo: 'pedraRachada', alto: 1.9 }));

const CEU = Object.freeze({ alto: 0x3f8fe0, baixo: 0xcfeeff });

let opcoesDev = {
  vista: '',
  parado: false,
  medir: false,
  dino: '',
  em: null,
  passo: '',
  qualidade: 'normal',
};

if (import.meta.env.DEV) {
  const url = new URLSearchParams(window.location.search);
  const emBruto = url.get('em');
  let em = null;
  if (emBruto) {
    const partes = emBruto.split(',').map(Number);
    if (partes.length >= 2 && partes.length <= 3 && partes.every(Number.isFinite)) {
      em = { x: partes[0], z: partes[1], ...(partes.length === 3 ? { y: partes[2] } : {}) };
    }
  }
  opcoesDev = {
    vista: url.get('vista') || '',
    parado: url.has('parado'),
    medir: url.has('medir'),
    dino: url.get('dino') || '',
    em,
    passo: url.get('passo') || '',
    qualidade: url.get('qualidade') || 'normal',
    tela: url.get('tela') || '',
  };
}

const canvas = document.getElementById('mundo');
const telaSemWebgl = document.getElementById('tela-sem-webgl');

const rend = criarRenderizador(canvas, {
  qualidade: opcoesDev.qualidade,
  parado: opcoesDev.parado,
  medir: opcoesDev.medir,
});

if (!rend) {
  if (canvas) canvas.hidden = true;
  if (telaSemWebgl) telaSemWebgl.hidden = false;
} else {
  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 700);
  cena.background = new THREE.Color(CEU.baixo);
  cena.fog = new THREE.Fog(CEU.baixo, 95, 330);

  const domo = new THREE.Mesh(
    new THREE.SphereGeometry(500, 24, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        a: { value: new THREE.Color(CEU.alto) },
        b: { value: new THREE.Color(CEU.baixo) },
      },
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 a; uniform vec3 b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(0.02, 0.55, h)), 1.0); \n#include <colorspace_fragment>\n }',
    }),
  );
  domo.renderOrder = -1;
  cena.add(domo);

  cena.add(new THREE.HemisphereLight(0xdff2ff, 0x7a9a55, 1.5));

  const sol = new THREE.DirectionalLight(0xfff0cf, 3.0);
  sol.position.set(-34, 62, 26);
  sol.target.position.set(0, 0, 0);
  const q = QUALIDADES[rend.qualidade] ?? QUALIDADES.normal;
  if (q.sombra) {
    sol.castShadow = true;
    sol.shadow.mapSize.set(q.mapaSombra || 1024, q.mapaSombra || 1024);
    sol.shadow.bias = -0.0005;
    sol.shadow.normalBias = 0.05;
  }
  cena.add(sol, sol.target);

  const vale = criarVale({ qualidade: rend.qualidade });
  cena.add(vale.grupo);

  const obstaculosBase = [...obstaculosDoVale(vale.itens), ...OBSTACULOS_MISSOES, ...OBSTACULOS_FASE3];
  let gradeRastrosM6 = null; // com todas as pedras rachadas inteiras: a pegada não passa por dentro de nenhuma
  let rodadaM6 = -1;         // quantas vezes a M6 tinha sido feita quando estas pegadas foram desenhadas
  let rachadas = [];
  let obstaculos = [...obstaculosBase];
  let gradeCaminho = criarGradeCaminho(obstaculos, { podeAgua: false });
  let gradeCaminhoAgua = null;
  const efeitos = criarEfeitos();
  cena.add(efeitos.malha);
  const estrelas3d = criarEstrelas3d();
  cena.add(estrelas3d.malha);
  const marcas = criarMarcas();
  cena.add(marcas.grupo);
  const fase2_3d = criarFase2_3d();
  cena.add(fase2_3d.grupo);
  const fase3_3d = criarFase3_3d();
  cena.add(fase3_3d.grupo);
  const salvo = carregarSalvo();
  const jogo = criarJogo(salvo, { capitulos: CAPITULOS_PRONTOS });
  const estadoEstrelas = jogo.estrelas;
  const estadoMissoes = jogo.missoes;
  const estadoRisoEsconde = criarEstadoRisadinhaEsconde();
  const fila = criarFila();
  const missoes3d = criarMissoes3d();
  cena.add(missoes3d.grupo);
  const vProj = new THREE.Vector3();
  let acaoTimer = 0;
  let acaoModo = 'parado';
  let acaoCooldown = 0;
  const camControle = criarCamera(camera, canvas, { alturaDoChao: V.alturaDoChao, obstaculos });
  const movimentoReduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  function listarPedrasRachadasAtivas() {
    const itensM4 = estadoMissoes.atual?.id === 'm4' ? estadoMissoes.atual.itens : estadoMissoes.parciais.m4;
    return TODAS_AS_RACHADAS.filter(p => (p.origem === 'estrela'
      ? !estadoEstrelas.pegas.has(p.id) && !estadoEstrelas.quebradas.has(p.id)
      : !estadoMissoes.concluidas.m4?.feita && !itensM4?.[p.indice]));
  }

  function sincronizarObstaculos() {
    rachadas = listarPedrasRachadasAtivas();
    obstaculos = [...obstaculosBase, ...rachadas];
    gradeCaminho = criarGradeCaminho(obstaculos, { podeAgua: false });
    gradeCaminhoAgua = null;
    camControle.definirObstaculos(obstaculos);
    fase2_3d.atualizarPedrasRachadas(rachadas);
  }
  sincronizarObstaculos();

  function trocarRodadaM6(vezes) {
    rodadaM6 = vezes;
    gradeRastrosM6 ??= criarGradeCaminho([...obstaculosBase, ...TODAS_AS_RACHADAS], { podeAgua: false });
    fase2_3d.atualizarRastrosM6(gradeRastrosM6, configuracaoM6(vezes));
    missoes3d.trocarRodadaM6(vezes);
  }
  trocarRodadaM6(estadoMissoes.concluidas.m6?.vezes ?? 0);

  /** Depois de achado, o amigo da M6 fica ali até sair da vista. Voltar para repetir troca na hora. */
  function atualizarRodadaM6() {
    const vezes = estadoMissoes.concluidas.m6?.vezes ?? 0;
    if (vezes === rodadaM6 || missoes3d.eclosaoAtiva()) return;
    if (estadoMissoes.atual?.id === 'm6' || !missoes3d.vendoTrocaM6(camera, vezes)) trocarRodadaM6(vezes);
  }

  /** Rota do filhote até a mamãe, sem atravessar pedra nem tronco. */
  const tracarRota = (de, para) => suavizarCaminho(calcularCaminho(gradeCaminho, de, para), obstaculos);

  const retratos = gerarRetratos(rend.renderer);
  const hud = criarHud(document.getElementById('hud'), {
    retratos,
    aoComecar: entrarNoJogo,
    aoTrocarDino: (esp) => trocarDinoAtivo(esp),
    aoAcao: () => executarAcao(),
    aoAjuda: () => pedirAjudaAgora(),
    aoPausa: () => definirPausa(true),
    aoContinuar: () => definirPausa(false),
    aoAlternarSom: (mudo) => { if (mudo) ajudaCtrl.parar(); },
  });
  const ajudaCtrl = criarControladorAjuda({
    aoEstado: (st) => hud?.atualizarAjuda(st),
    aoRoteiro: (txt) => hud?.mostrarRoteiro(txt),
    aoMostrar: (itens, alvo) => {
      if (!estadoAndar || !alvo || alvo.tipo === 'tudo' || !Number.isFinite(alvo.x)) return;
      const usaAgua = estadoAndar.especie === 'braq';
      if (usaAgua && !gradeCaminhoAgua) {
        gradeCaminhoAgua = criarGradeCaminho(obstaculos, { podeAgua: true });
      }
      const gradeUsada = usaAgua ? gradeCaminhoAgua : gradeCaminho;
      const pontos = itens.includes('pegadas')
        ? calcularCaminho(gradeUsada, { x: estadoAndar.x, z: estadoAndar.z }, { x: alvo.x, z: alvo.z })
        : [];
      const pegadas = itens.includes('pegadas') ? amostrarPegadas(pontos) : [];
      const fachoEm = itens.includes('facho') ? { x: alvo.x, z: alvo.z } : null;
      marcas.mostrar({ pegadas, fachoEm, duracao: 12 });
      if (itens.includes('camera')) {
        camControle.iniciarViagem({ x: alvo.x, z: alvo.z }, { de: estadoAndar, movimentoReduzido });
      }
    },
  });

  function pedirAjudaAgora() {
    if (!estadoAndar || telaAtual !== 'jogo' || missoes3d.eclosaoAtiva()) return;
    const alvo = escolherAlvoAjuda({
      salvo,
      dino: estadoAndar.especie,
      x: estadoAndar.x,
      z: estadoAndar.z,
      estadoMissoes,
      estadoEstrelas,
      capitulos: CAPITULOS_PRONTOS,
    });
    ajudaCtrl.acionar({ alvo });
  }
  const dinosNaCena = [];
  const dinosEscolha = [];
  let estadoAndar = null;
  let dinoAtivo = null;
  let tempoPoeira = 0;
  let telaAtual = 'escolha';
  let regiaoHudAtual = null;
  let novaEstrelaTimer = 0;
  let dinoRecemNascido = null; // o botão dele fica aceso até o jogador experimentar
  let missaoCompleta = null;   // { resumo, falta }: as casinhas cheias ficam um instante na tela
  let risadaPendente = false;  // uma risadinha por rugido, mesmo com vários amigos
  let avancouAcao = false;     // estrela pega com Espaço (pescoço do braquiossauro)

  function colocarDino(especie, x, z, rumo, pose = {}, opcoes = {}, y = 0) {
    const d = criarDino(especie, opcoes);
    posar(d, { t: 0.6, ...pose });
    d.raiz.position.set(x, V.alturaDoChao(x, z) + y, z);
    d.raiz.rotation.y = giroDoRumo(rumo);
    cena.add(d.raiz);
    dinosNaCena.push({ dino: d, pose });
    return d;
  }

  function limparEntrada() {
    entrada.frente = false;
    entrada.tras = false;
    entrada.esquerda = false;
    entrada.direita = false;
  }

  function limparDinosEscolha() {
    while (dinosEscolha.length > 0) {
      const d = dinosEscolha.pop();
      cena.remove(d.raiz);
      descartarDino(d);
    }
  }

  function montarDinosEscolha() {
    limparDinosEscolha();
    [['rex', -4.8], ['tri', -1.6], ['braq', 2.0], ['ptero', 5.4]].forEach(([e, x]) => {
      const d = criarDino(e);
      posar(d, { t: 0.6 });
      d.raiz.position.set(x, V.alturaDoChao(x, 27), 27);
      d.raiz.rotation.y = giroDoRumo(172);
      if (e === 'braq') d.raiz.scale.setScalar(0.62);
      cena.add(d.raiz);
      dinosEscolha.push(d);
    });
    camera.fov = 42;
    camera.position.set(0.3, 4.6, 38);
    camera.lookAt(0.3, 3.3, 26);
    camera.updateProjectionMatrix();
    apontarSol(0, 27, 12);
  }

  function atualizarHudEstrelas(regiaoId, nova = false) {
    const resumo = resumoRegiao(estadoEstrelas, regiaoId, { capitulos: CAPITULOS_PRONTOS });
    hud?.atualizarEstrelas({ regiao: regiaoId, pegas: resumo.pegas, total: resumo.total, nova });
  }

  function tratarConclusao(concluiu) {
    missoes3d.celebrarConclusao(concluiu.id);
    tocar('vitoria');
    lancarConfete();
    const res = registrarRodada('vale-dos-dinos');
    missaoCompleta = { resumo: missoes3d.resumoMissaoCheia(concluiu.id, estadoMissoes), falta: 2.6 };
    if (res?.figurinha) hud?.mostrarFigurinha(caminhoDaFigura(res.figurinha));
    if (concluiu.chocar && !salvo.nascidos.includes(concluiu.chocar)) {
      salvo.nascidos.push(concluiu.chocar);
      dinoRecemNascido = concluiu.chocar;
      salvarAgora();
      marcas.limpar();
      missoes3d.iniciarEclosao(concluiu.chocar);
    }
  }

  function entrarNoJogo() {
    if (telaAtual !== 'escolha') return;
    tocar('clique');
    ajudaCtrl.preparar();
    limparDinosEscolha();
    telaAtual = 'jogo';
    const x = opcoesDev.em?.x ?? salvo.posicao.x;
    const z = opcoesDev.em?.z ?? salvo.posicao.z;
    const rumo = opcoesDev.em ? V.LARGADA.rumo : salvo.posicao.rumo;
    const esp = opcoesDev.dino in DINOS ? opcoesDev.dino : (salvo.dino in DINOS ? salvo.dino : 'rex');
    estadoAndar = criarEstadoAndar({ especie: esp, x, z, rumo });
    dinoAtivo = colocarDino(esp, x, z, rumo, { modo: 'parado' });
    camControle.posicionarImediato(estadoAndar);
    apontarSol(x, z, 30);
    regiaoHudAtual = V.regiaoDe(x, z).regiao.id;
    hud?.atualizarDinos({ sou: esp, nascidos: salvo.nascidos });
    atualizarHudEstrelas(regiaoHudAtual);
    hud?.mostrarTela('jogo');
  }

  function definirPausa(pausar) {
    if (ehVistaFixa || telaAtual === 'escolha') return;
    if (pausar) {
      limparEntrada();
      ajudaCtrl.parar();
      telaAtual = 'pausa';
      hud?.mostrarTela('pausa');
    } else {
      telaAtual = 'jogo';
      hud?.mostrarTela('jogo');
    }
  }

  function executarAcao() {
    if (!estadoAndar || telaAtual !== 'jogo' || acaoCooldown > 0 || missoes3d.eclosaoAtiva()) return;
    if (estadoAndar.especie === 'rex') {
      acaoModo = 'rugir';
      acaoTimer = 0.65;
      acaoCooldown = 0.8;
      tocar('rugido');
      const derrubadasEstrelas = derrubarEstrelasComRugido(estadoEstrelas, {
        x: estadoAndar.x,
        z: estadoAndar.z,
        capitulos: CAPITULOS_PRONTOS,
      });
      if (derrubadasEstrelas.length > 0) {
        for (const e of derrubadasEstrelas) efeitos.brilho(e.x, V.alturaDaEstrela(e), e.z);
      }
      const derrubadasFrutas = derrubarItensComRugido(estadoMissoes, {
        x: estadoAndar.x,
        z: estadoAndar.z,
      });
      if (derrubadasFrutas.length > 0) {
        missoes3d.animarQuedaFrutas(derrubadasFrutas);
      }
      const sustoRes = missoes3d.acionarSusto({
        x: estadoAndar.x,
        z: estadoAndar.z,
        obstaculos,
        estadoMissoes,
        fila,
      });
      const sustoRes3 = fase3_3d.acionarSusto({
        x: estadoAndar.x,
        z: estadoAndar.z,
        obstaculos,
      });
      if (sustoRes.riu || sustoRes3.riu) risadaPendente = true;
    } else if (estadoAndar.especie === 'tri') {
      if (iniciarCabecada(estadoAndar)) {
        acaoModo = 'cabecada';
        acaoTimer = 0.42;
        acaoCooldown = 0.55;
      }
    } else if (estadoAndar.especie === 'braq') {
      if (fase3_3d.escorregadorAtivo()) return;
      const resEsc = acionarEscorregador(estadoMissoes, {
        x: estadoAndar.x,
        z: estadoAndar.z,
        especie: 'braq',
        nascidos: salvo.nascidos,
      });
      if (resEsc.ativou) {
        acaoModo = 'escorregador';
        acaoTimer = 1.65;
        acaoCooldown = 1.7;
        tocar('mola');
        avancouAcao = true;
        fase3_3d.iniciarEscorregador(resEsc.indice, dinoAtivo, {
          tracarRota,
          aoTerminar: () => {
            tocar('risadinha');
            tocar('acerto');
            if (resEsc.concluiu) {
              fase3_3d.celebrarConclusao('m8');
              tratarConclusao(resEsc.concluiu);
            }
          },
        });
        salvarAgora();
        return;
      }
      if ((estadoMissoes.aguaNaBoca ?? 0) > 0) {
        const resBanho = esguicharBanho(estadoMissoes, {
          x: estadoAndar.x,
          z: estadoAndar.z,
          especie: 'braq',
          nascidos: salvo.nascidos,
        });
        if (resBanho.gastou) {
          acaoModo = 'esticar';
          acaoTimer = 0.6;
          acaoCooldown = 0.7;
          estadoAndar.rumo = ((Math.atan2(resBanho.alvo.x - estadoAndar.x, -(resBanho.alvo.z - estadoAndar.z)) * 180) / Math.PI + 360) % 360;
          dinoAtivo.raiz.rotation.y = giroDoRumo(estadoAndar.rumo);
          fase3_3d.iniciarJato(dinoAtivo, resBanho.alvo);
          fase3_3d.celebrarEntrega('m7', resBanho.alvo.indice);
          efeitos.respingo(resBanho.alvo.x, V.alturaDoChao(resBanho.alvo.x, resBanho.alvo.z) + 0.8, resBanho.alvo.z, { quantidade: 10 });
          tocar('jato');
          tocar('risadinha');
          tocar('acerto');
          avancouAcao = true;
          if (resBanho.concluiu) {
            fase3_3d.celebrarConclusao('m7');
            tratarConclusao(resBanho.concluiu);
          }
          salvarAgora();
          return;
        }
        const resPescoco = coletarComPescoco();
        if (resPescoco.coletadas.length === 0) {
          acaoModo = 'esticar';
          acaoTimer = 0.55;
          acaoCooldown = 0.65;
          fase3_3d.iniciarJato(dinoAtivo, null);
          tocar('jato');
        }
        return;
      }
      coletarComPescoco();
    } else if (estadoAndar.especie === 'ptero') {
      acaoModo = 'voar';
      acaoTimer = 0.55;
      acaoCooldown = 0.65;
      tocar('asa');
    }
  }

  function coletarComPescoco() {
    acaoModo = 'esticar';
    acaoTimer = 0.75;
    acaoCooldown = 0.85;
    tocar('mola');
    const resPescoco = pegarEstrelasComPescoco(estadoEstrelas, {
      x: estadoAndar.x,
      z: estadoAndar.z,
      rumo: estadoAndar.rumo,
      especie: 'braq',
      capitulos: CAPITULOS_PRONTOS,
    });
    if (resPescoco.coletadas.length > 0) {
      avancouAcao = true;
      for (const e of resPescoco.coletadas) {
        efeitos.brilho(e.x, V.alturaDaEstrela(e), e.z);
      }
      tocar('estrela');
      novaEstrelaTimer = 0.7;
      regiaoHudAtual = V.regiaoDe(estadoAndar.x, estadoAndar.z).regiao.id;
      atualizarHudEstrelas(regiaoHudAtual, true);
      if (resPescoco.completouRegiao) {
        hud?.celebrarEstrelas();
        lancarConfete();
      }
      salvarAgora();
    }
    return resPescoco;
  }

  function iconeAcaoContextual() {
    if (!estadoAndar) return null;
    if (estadoMissoes.carregando?.missaoId === 'm1' && Math.hypot(estadoAndar.x - V.NINHO.x, estadoAndar.z - V.NINHO.z) <= 8) {
      return FIGURA_OVO;
    }
    const m2Dest = V.PONTO_POR_ID['m2-filhote'];
    if (estadoMissoes.carregando?.missaoId === 'm2' && Math.hypot(estadoAndar.x - m2Dest.x, estadoAndar.z - m2Dest.z) <= 8) {
      return FIGURA_FRUTO;
    }
    const m9Dest = V.PONTO_POR_ID['m9-esqueleto'];
    if (estadoMissoes.carregando?.missaoId === 'm9' && Math.hypot(estadoAndar.x - m9Dest.x, estadoAndar.z - m9Dest.z) <= 9) {
      return FIGURA_OSSO;
    }
    if (estadoAndar.especie === 'rex') {
      const pertoArvore = ['m2-arvore-1', 'm2-arvore-2', 'm2-arvore-3'].some((id, i) => {
        if (estadoMissoes.concluidas.m2?.feita) return false;
        if (estadoMissoes.atual?.id === 'm2' && estadoMissoes.atual.itens[i]) return false;
        if (estadoMissoes.derrubados.m2?.[i]) return false;
        const p = V.PONTO_POR_ID[id];
        return Math.hypot(p.x - estadoAndar.x, p.z - estadoAndar.z) <= 9;
      });
      if (pertoArvore) return FIGURA_SOM;
      const pertoEstrelaRugido = V.ESTRELAS.some(e => e.como === 'rugido' && !estadoEstrelas.pegas.has(e.id) && !estadoEstrelas.caidas.has(e.id) && Math.hypot(e.x - estadoAndar.x, e.z - estadoAndar.z) <= 9);
      if (pertoEstrelaRugido) return FIGURA_SOM;
      const pertoAmigo = missoes3d.amigosSusto.some(a => Math.hypot(a.x - estadoAndar.x, a.z - estadoAndar.z) <= 9);
      if (pertoAmigo) return FIGURA_SOM;
    } else if (estadoAndar.especie === 'tri') {
      const pertoRachada = rachadas.some(p => Math.hypot(p.x - estadoAndar.x, p.z - estadoAndar.z) <= 9);
      if (pertoRachada) return FIGURA_PEDRA;
    } else if (estadoAndar.especie === 'braq') {
      if (!estadoMissoes.concluidas.m8?.feita) {
        const itensM8 = estadoMissoes.atual?.id === 'm8'
          ? estadoMissoes.atual.itens
          : (estadoMissoes.parciais.m8 ?? [false, false, false]);
        const pertoPedra = MISSAO_POR_ID.m8.itens.some((id, i) => !itensM8[i]
          && Math.hypot(V.PONTO_POR_ID[id].x - estadoAndar.x, V.PONTO_POR_ID[id].z - estadoAndar.z) <= RAIO_ESCORREGADOR + 0.5);
        if (pertoPedra) return FIGURA_FILHOTE;
      }
      if ((estadoMissoes.aguaNaBoca ?? 0) > 0 && !estadoMissoes.concluidas.m7?.feita) {
        const itensM7 = estadoMissoes.atual?.id === 'm7'
          ? estadoMissoes.atual.itens
          : (estadoMissoes.parciais.m7 ?? [false, false, false]);
        const pertoFilhote = MISSAO_POR_ID.m7.itens.some((id, i) => !itensM7[i]
          && Math.hypot(V.PONTO_POR_ID[id].x - estadoAndar.x, V.PONTO_POR_ID[id].z - estadoAndar.z) <= RAIO_BANHO);
        if (pertoFilhote) return FIGURA_GOTA;
      }
      const pertoPescoco = estrelasDisponiveis(CAPITULOS_PRONTOS).some(e => e.como === 'pescoco'
        && !estadoEstrelas.pegas.has(e.id)
        && Math.hypot(e.x - estadoAndar.x, e.z - estadoAndar.z) <= 7);
      if (pertoPescoco) return FIGURA_ESTRELA;
    }
    return null;
  }

  function trocarDinoAtivo(novaEspecie) {
    if (!estadoAndar || !(novaEspecie in DINOS) || estadoAndar.especie === novaEspecie) return;
    if (!salvo.nascidos.includes(novaEspecie)) return;
    const anterior = dinoAtivo;
    estadoAndar.especie = novaEspecie;
    acaoTimer = 0; // o gesto era do outro dino
    if (dinoRecemNascido === novaEspecie) dinoRecemNascido = null;
    salvo.dino = novaEspecie;
    const novo = criarDino(novaEspecie);
    novo.raiz.position.set(estadoAndar.x, estadoAndar.y, estadoAndar.z);
    novo.raiz.rotation.y = giroDoRumo(estadoAndar.rumo);
    cena.add(novo.raiz);
    if (anterior) {
      cena.remove(anterior.raiz);
      descartarDino(anterior);
      const idx = dinosNaCena.findIndex(item => item.dino === anterior);
      if (idx >= 0) dinosNaCena.splice(idx, 1);
    }
    dinoAtivo = novo;
    dinosNaCena.push({ dino: novo, pose: { modo: 'parado' } });
    // Se trocou de braquiossauro dentro da água funda, este passo já leva para a beira mais perto.
    passoAndar(estadoAndar, {}, 0.01, { obstaculos });
    hud?.atualizarDinos({ sou: novaEspecie, nascidos: salvo.nascidos });
    salvarAgora();
  }

  function projetarBalao(dados) {
    if (!dados) {
      hud?.atualizarBalao(null);
      return;
    }
    camera.updateMatrixWorld(); // sem isto o balão usa a câmera do quadro anterior e treme
    vProj.set(dados.mundo[0], dados.mundo[1], dados.mundo[2]).project(camera);
    if (vProj.z > 1 || vProj.z < -1) {
      hud?.atualizarBalao(null);
      return;
    }
    const sx = (vProj.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-vProj.y * 0.5 + 0.5) * window.innerHeight;
    if (sx < -40 || sx > window.innerWidth + 40 || sy < -40 || sy > window.innerHeight + 40) {
      hud?.atualizarBalao(null);
      return;
    }
    hud?.atualizarBalao({ visivel: true, x: sx, y: sy, figura: dados.figura, quantidade: dados.quantidade });
  }

  function salvarAgora() {
    if (ehVistaFixa) return;
    jogo.sincronizar(estadoAndar);
    gravarSalvo(salvo);
  }

  function apontarSol(x, z, meio = 30) {
    sol.target.position.set(x, V.alturaDoChao(x, z), z);
    sol.position.set(x - 34, 62, z + 26);
    Object.assign(sol.shadow.camera, {
      left: -meio,
      right: meio,
      top: meio,
      bottom: -meio,
      near: 5,
      far: 170,
    });
    sol.shadow.camera.updateProjectionMatrix();
  }

  function posicionarCameraAtras(x, z, rumo, { dist = 8.6, alt = 4.3, mira = 1.9 } = {}) {
    const r = (rumo * Math.PI) / 180;
    const fx = Math.sin(r);
    const fz = -Math.cos(r);
    const y = V.alturaDoChao(x, z);
    const cx = x - fx * dist;
    const cz = z - fz * dist;
    camera.fov = 52;
    camera.position.set(cx, Math.max(y + alt, Math.max(V.NIVEL_DA_AGUA, V.alturaDoChao(cx, cz)) + 1.4), cz);
    camera.lookAt(x + fx * 4.5, y + mira, z + fz * 4.5);
    apontarSol(x, z, 30);
  }

  const entrada = { frente: false, tras: false, esquerda: false, direita: false };
  const TECLAS = {
    ArrowUp: 'frente', KeyW: 'frente',
    ArrowDown: 'tras', KeyS: 'tras',
    ArrowLeft: 'esquerda', KeyA: 'esquerda',
    ArrowRight: 'direita', KeyD: 'direita',
  };
  const especieInicial = opcoesDev.dino in DINOS
    ? opcoesDev.dino
    : (salvo.dino in DINOS ? salvo.dino : 'rex');
  const ehVistaFixa = ['vale', 'dinos', 'filhotes', 'costas', 'jogo', 'escolha', 'ajuda', 'ovos', 'rugido', 'pedras', 'ossos', 'lago'].includes(opcoesDev.vista);

  if (opcoesDev.vista === 'vale') {
    camera.fov = 50;
    camera.position.set(0, 150, 150);
    camera.lookAt(0, -14, 6);
    cena.fog.near = 400;
    cena.fog.far = 700;
    apontarSol(0, 0, 130);
    hud?.mostrarTela('escolha');
    document.querySelector('[data-bloco="escolha"]')?.setAttribute('hidden', '');
  } else if (opcoesDev.vista === 'dinos') {
    [['ptero', -4.4], ['rex', -1.4], ['tri', 1.7], ['braq', 5.6]].forEach(([e, x], i) => {
      colocarDino(e, x, 26 + (e === 'braq' ? -1.2 : 0), 168 + i * 9, {
        modo: e === 'rex' ? 'rugir' : 'parado',
        forca: 0.7,
      });
    });
    camera.fov = 44;
    camera.position.set(0.6, 5.0, 38.5);
    camera.lookAt(0.6, 4.6, 25);
    apontarSol(0, 26, 14);
    document.querySelector('[data-bloco="escolha"]')?.setAttribute('hidden', '');
  } else if (opcoesDev.vista === 'filhotes') {
    const cores = [
      ['tri', null, null],
      ['tri', 0xffb347, 0xd97b1f],
      ['rex', 0x6cc9c0, 0x2f8f8a],
      ['braq', null, null],
      ['rex', null, null],
    ];
    cores.forEach(([e, cor, escuro], i) => {
      colocarDino(e, -2.6 + i * 1.35, 27, 165 + i * 8, { modo: 'andar', passo: i }, { bebe: true, cor, escuro });
    });
    camera.fov = 40;
    camera.position.set(0, 4.3, 32.6);
    camera.lookAt(0, 2.9, 27);
    apontarSol(0, 27, 9);
    document.querySelector('[data-bloco="escolha"]')?.setAttribute('hidden', '');
  } else if (opcoesDev.vista === 'costas') {
    colocarDino(especieInicial, 0, 28, 0, { modo: 'andar', passo: 1.1, giro: 0.6 });
    posicionarCameraAtras(0, 28, 0, CAMERA_DE_TRAS[especieInicial]);
    camera.position.lerp(new THREE.Vector3(0, 4, 28), 0.35);
    document.querySelector('[data-bloco="escolha"]')?.setAttribute('hidden', '');
  } else if (opcoesDev.vista === 'jogo') {
    colocarDino(especieInicial, 1.5, 33, -4, { modo: 'andar', passo: 0.9 });
    posicionarCameraAtras(1.5, 33, -4, CAMERA_DE_TRAS[especieInicial]);
    hud?.atualizarEstrelas({ pegas: 3, total: 10, nova: true });
    hud?.atualizarMissao({ quem: 'tri', figura: FIGURA_OVO, feitas: 1, total: 3 });
    hud?.atualizarDinos({ sou: especieInicial, nascidos: ['rex'] });
    hud?.mostrarTela(opcoesDev.tela === 'pausa' ? 'pausa' : 'jogo');
    projetarBalao({ mundo: [6, V.alturaDoChao(6, 3) + 3.6, 3], figura: FIGURA_OVO, quantidade: 2 });
  } else if (opcoesDev.vista === 'ajuda') {
    colocarDino(especieInicial, 4, 24, 55, { modo: 'parado' });
    posicionarCameraAtras(4, 24, 84, CAMERA_DE_TRAS[especieInicial]);
    const pts = amostrarPegadas([
      { x: 5.5, z: 25 },
      { x: 10, z: 25.4 },
      { x: 16, z: 22.6 },
      { x: 21, z: 18.6 },
    ]);
    marcas.mostrar({ pegadas: pts, fachoEm: { x: 22, z: 18 }, duracao: 999 });
    hud?.atualizarEstrelas({ pegas: 5, total: 10 });
    hud?.atualizarMissao({ quem: 'tri', figura: FIGURA_OVO, feitas: 1, total: 3 });
    hud?.atualizarDinos({ sou: especieInicial, nascidos: ['rex'] });
    hud?.atualizarAjuda('falando');
    hud?.mostrarTela('jogo');
  } else if (opcoesDev.vista === 'ovos') {
    const d = colocarDino(especieInicial, 5.2, 10.8, -18, { modo: 'parado' });
    posicionarCameraAtras(5.2, 10.8, -18, CAMERA_DE_TRAS[especieInicial]);
    missoes3d.prepararVistaOvos(d);
    hud?.atualizarEstrelas({ pegas: 8, total: 10 });
    hud?.atualizarMissao({ quem: 'tri', figura: FIGURA_OVO, feitas: 2, total: 3 });
    hud?.atualizarDinos({ sou: especieInicial, nascidos: ['rex'] });
    hud?.atualizarAcao(FIGURA_OVO);
    hud?.mostrarTela('jogo');
    projetarBalao({ mundo: [7.2, V.alturaDoChao(7.2, 2.6) + 3.5, 2.6], figura: FIGURA_OVO, quantidade: 1 });
  } else if (opcoesDev.vista === 'rugido') {
    colocarDino('rex', -74, -12.6, -30, { modo: 'rugir' });
    posicionarCameraAtras(-74, -12.6, -30, CAMERA_DE_TRAS.rex);
    hud?.atualizarEstrelas({ pegas: 7, total: 10 });
    hud?.atualizarMissao({ quem: 'braq', figura: FIGURA_FRUTO, feitas: 1, total: 3 });
    hud?.atualizarDinos({ sou: 'rex', nascidos: ['rex'] });
    hud?.atualizarAcao(FIGURA_SOM);
    hud?.atualizarAjuda('chamando');
    hud?.mostrarTela('jogo');
  } else if (opcoesDev.vista === 'pedras') {
    colocarDino('tri', -36, 55, 218, { modo: 'cabecada' });
    posicionarCameraAtras(-36, 55, 218, CAMERA_DE_TRAS.tri);
    hud?.atualizarEstrelas({ regiao: 'pedras', pegas: 4, total: 10 });
    hud?.atualizarMissao({ quem: 'tri', figura: FIGURA_PEDRA, feitas: 1, total: 3 });
    hud?.atualizarDinos({ sou: 'tri', nascidos: ['rex', 'tri'] });
    hud?.atualizarAcao(FIGURA_PEDRA);
    hud?.mostrarTela('jogo');
  } else if (opcoesDev.vista === 'ossos') {
    colocarDino('tri', 40.5, 60, 128, { modo: 'andar', passo: 0.8 });
    posicionarCameraAtras(40.5, 60, 128, CAMERA_DE_TRAS.tri);
    fase3_3d.prepararVistaOssos();
    hud?.atualizarEstrelas({ regiao: 'ossos', pegas: 6, total: 10 });
    hud?.atualizarDinos({ sou: 'tri', nascidos: ['rex', 'tri'] });
    hud?.mostrarTela('jogo');
  } else if (opcoesDev.vista === 'lago') {
    colocarDino('braq', 58, 4, 62, { modo: 'andar', passo: 1 });
    posicionarCameraAtras(58, 4, 62, CAMERA_DE_TRAS.braq);
    hud?.atualizarEstrelas({ regiao: 'lago', pegas: 4, total: 10 });
    hud?.atualizarDinos({ sou: 'braq', nascidos: ['rex', 'tri', 'braq'] });
    hud?.mostrarTela('jogo');
  } else if (opcoesDev.vista === 'escolha') {
    montarDinosEscolha();
    telaAtual = 'escolha';
    hud?.mostrarTela('escolha');
  } else if (opcoesDev.em) {
    // Em DEV com ?em=x,z entra direto no jogo para testes rápidos.
    montarDinosEscolha();
    telaAtual = 'escolha';
    entrarNoJogo();
  } else {
    montarDinosEscolha();
    telaAtual = 'escolha';
    hud?.mostrarTela('escolha');
  }
  estrelas3d.atualizar(estadoEstrelas, {
    t: 0,
    parado: opcoesDev.parado,
    dinoPos: estadoAndar,
    camera,
    capitulos: CAPITULOS_PRONTOS,
    filtro: opcoesDev.vista === 'vale' ? () => true : (telaAtual === 'escolha' && opcoesDev.vista === 'escolha' ? atrasDosDinos : null),
  });

  if (!ehVistaFixa) {
    window.addEventListener('pagehide', () => {
      ajudaCtrl.parar();
      salvarAgora();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ajudaCtrl.parar();
    });
    // Ele costuma chegar aqui apertando teclas: 1 s de espera evita pular o nascimento sem querer.
    const pularEclosao = () => {
      if (!((missoes3d.eclosaoAtiva()?.tempo ?? 0) >= 1)) return;
      missoes3d.encerrarEclosao();
      if (estadoAndar) camControle.posicionarImediato(estadoAndar);
    };
    window.addEventListener('pointerdown', pularEclosao);
    window.addEventListener('keydown', (e) => {
      if (missoes3d.eclosaoAtiva() && telaAtual === 'jogo') {
        e.preventDefault();
        if (!e.repeat) pularEclosao();
        return;
      }
      if (telaAtual === 'escolha') {
        if ((e.key === 'Enter' || e.code === 'Space') && !e.repeat) {
          e.preventDefault();
          entrarNoJogo();
        }
        return;
      }
      if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
        e.preventDefault();
        definirPausa(telaAtual !== 'pausa');
        return;
      }
      if (telaAtual === 'pausa') return;

      if (e.key === 'Enter') { // o do teclado numérico também
        e.preventDefault();
        if (!e.repeat) pedirAjudaAgora();
        return;
      }

      const acao = TECLAS[e.code];
      if (acao) {
        e.preventDefault();
        if (!e.repeat) camControle.cancelarViagem();
        entrada[acao] = true;
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) executarAcao();
        return;
      }
      const num = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
      if (num && !e.repeat) {
        trocarDinoAtivo(ORDEM_DINOS[Number(num[1]) - 1]);
      }
    });
    window.addEventListener('keyup', (e) => {
      const acao = TECLAS[e.code];
      if (acao) entrada[acao] = false;
    });
    window.addEventListener('blur', limparEntrada);
  }

  if (import.meta.env.DEV) {
    window.__cena = {
      renderer: rend.renderer,
      cena,
      camera,
      vale,
      retratos,
      salvo,
      estadoEstrelas,
      estadoMissoes,
      fila,
      amigosSusto: missoes3d.amigosSusto,
      get obstaculos() { return obstaculos; },
      rodadaM6: () => missoes3d.rodadaM6(),
      lugarDoAmigoM6: () => missoes3d.lugarDoAmigoM6(),
      lugarDosFilhotesM5: () => missoes3d.lugarDosFilhotesM5(),
      fase3: () => fase3_3d.debugEstado(),
      configuracaoM6: () => configuracaoM6(estadoMissoes.concluidas.m6?.vezes ?? 0),
      get estadoAndar() { return estadoAndar; },
      moverPara(x, z, rumo = 0) {
        if (!estadoAndar) return;
        estadoAndar.x = x;
        estadoAndar.z = z;
        estadoAndar.rumo = rumo;
      },
      executarAcao,
      regiaoAtual: () => (estadoAndar ? V.regiaoDe(estadoAndar.x, estadoAndar.z).regiao.id : null),
      emViagem: () => Boolean(camControle.emViagem()),
      alturaChaoCamera: () => V.alturaDoChao(camera.position.x, camera.position.z),
      dinos: dinosNaCena.map(({ dino }) => ({
        especie: dino.especie,
        bebe: dino.bebe,
        detalhe: dino.detalhe,
        triangulos: dino.triangulos,
      })),
      opcoesDev,
    };
  }

  rend.iniciar(camera, cena, (dt, t) => {
    const evVale = vale.atualizar(t, { parado: opcoesDev.parado, camera });
    if (telaAtual === 'pausa') return;
    if (evVale?.respingoPeixe && estadoAndar && Math.hypot(estadoAndar.x - 70, estadoAndar.z + 2) <= 55) {
      efeitos.respingo(evVale.respingoPeixe.x, V.NIVEL_DA_AGUA + 0.08, evVale.respingoPeixe.z, { quantidade: 5 });
    }
    efeitos.atualizar(dt, { parado: opcoesDev.parado });
    if (opcoesDev.parado) return;

    if (telaAtual === 'escolha') {
      for (const d of dinosEscolha) posar(d, { t });
      estrelas3d.atualizar(estadoEstrelas, { t, parado: false, dinoPos: null, camera, filtro: atrasDosDinos });
      return;
    }

    if (estadoAndar && dinoAtivo) {
      // Com a câmera longe (nascimento ou “olha ali”) ou no escorregador, o dino espera parado.
      const semVer = missoes3d.eclosaoAtiva() || camControle.emViagem() || fase3_3d.escorregadorAtivo();
      const ev = passoAndar(estadoAndar, semVer ? {} : entrada, dt, { obstaculos });
      dinoAtivo.raiz.position.set(estadoAndar.x, estadoAndar.y, estadoAndar.z);
      dinoAtivo.raiz.rotation.y = giroDoRumo(estadoAndar.rumo);
      const rad = (estadoAndar.rumo * Math.PI) / 180;
      const fx = Math.sin(rad);
      const fz = -Math.cos(rad);
      const forca = Math.min(1, Math.abs(estadoAndar.velocidade) / VELOCIDADE_RE);
      acaoCooldown = Math.max(0, acaoCooldown - dt);
      if (acaoTimer > 0) acaoTimer = Math.max(0, acaoTimer - dt);
      const poseModo = fase3_3d.escorregadorAtivo()
        ? 'escorregador'
        : (acaoTimer > 0
          ? acaoModo
          : (Math.abs(estadoAndar.velocidade) > 0.15 ? 'andar' : 'parado'));
      posar(dinoAtivo, {
        modo: poseModo,
        t,
        passo: estadoAndar.passo,
        forca: fase3_3d.escorregadorAtivo()
          ? 1
          : (acaoTimer > 0
            ? (acaoModo === 'esticar' ? Math.sin((acaoTimer / 0.75) * Math.PI) : Math.min(1, acaoTimer / 0.25))
            : forca),
        giro: -estadoAndar.giro,
        pernas: acaoTimer > 0 && acaoModo === 'cabecada' ? forca : 0,
      });

      if (ev.passoDado) {
        tocar('passo', { fator: FATOR_PASSO[estadoAndar.especie] ?? 1 });
      }
      tempoPoeira = Math.max(0, tempoPoeira - dt);
      if (ev.naAgua) {
        if (Math.abs(estadoAndar.velocidade) > 1.5 && tempoPoeira <= 0) {
          efeitos.respingo(estadoAndar.x, V.NIVEL_DA_AGUA + 0.08, estadoAndar.z, { quantidade: 3 });
          tempoPoeira = 0.22;
        }
      } else if (ev.correndo && tempoPoeira <= 0) {
        efeitos.poeira(estadoAndar.x - fx * 0.4, estadoAndar.y + 0.15, estadoAndar.z - fz * 0.4);
        tempoPoeira = 0.12;
      }
      if (ev.respingo || ev.entrouNaAgua) {
        efeitos.respingo(
          estadoAndar.x + (ev.respingo ? fx * 0.7 : 0),
          V.NIVEL_DA_AGUA + 0.1,
          estadoAndar.z + (ev.respingo ? fz * 0.7 : 0),
          { quantidade: ev.entrouNaAgua ? 12 : 8 },
        );
        tocar('respingo');
      }
      let quebrouPedra = false;
      if (ev.impacto) {
        if (ev.impacto.tipo === 'quebrou') {
          const obs = ev.impacto.obstaculo;
          const oy = V.alturaDoChao(obs.x, obs.z);
          tocar('quebrarPedra');
          efeitos.pedrinhas(obs.x, oy + 0.8, obs.z);
          efeitos.brilho(obs.x, oy + 1.1, obs.z);
          if (obs.origem === 'estrela') {
            quebrarEstrelaCabecada(estadoEstrelas, obs.id, { capitulos: CAPITULOS_PRONTOS });
          } else if (obs.origem === 'm4') {
            const evQ = quebrarItemDaMissao(estadoMissoes, {
              missaoId: 'm4',
              indice: obs.indice,
              nascidos: salvo.nascidos,
            });
            quebrouPedra = evQ.entregou.length > 0;
            if (quebrouPedra) tocar('acerto');
            if (evQ.concluiu) tratarConclusao(evQ.concluiu);
          }
          sincronizarObstaculos();
          salvarAgora();
        } else if (ev.impacto.tipo === 'boing') {
          tocar('boing');
          efeitos.poeira(estadoAndar.x + fx * 0.8, estadoAndar.y + 0.25, estadoAndar.z + fz * 0.8, { quantidade: 4 });
        }
      }

      const { evEstrelas, evMissoes, precisaSalvar } = jogo.passo(estadoAndar, dt);
      const avisoDino = evEstrelas.avisoDino ?? evMissoes.avisoDino;
      if (avisoDino) hud?.mostrarAvisoDino(avisoDino.especieNecessaria, avisoDino.nascido);
      if (evMissoes.encheuBoca) {
        tocar('pop');
      }
      if (evMissoes.pegou) {
        tocar('pop');
        if (evMissoes.pegou.missaoId === 'm3') {
          const fid = `m3-filhote-${evMissoes.pegou.indice + 1}`;
          const onde = missoes3d.tirarDoLugar(fid);
          if (onde) entrarNaFila(fila, fid, onde);
        }
      }
      for (const ent of evMissoes.entregou) {
        missoes3d.celebrarEntrega(ent.missaoId, ent.indice, { tracarRota });
        fase3_3d.celebrarEntrega(ent.missaoId, ent.indice);
        if (ent.missaoId === 'm3' && estadoMissoes.seguindo.length === 0) limparFila(fila);
        if (ent.missaoId === 'm5') tocar('risadinha');
      }
      if (evMissoes.tchau) {
        missoes3d.celebrarTchau(evMissoes.tchau.fimId);
        tocar('risadinha');
      }
      if (evMissoes.entregou.length > 0) tocar('acerto');
      if (evMissoes.concluiu) {
        fase3_3d.celebrarConclusao(evMissoes.concluiu.id);
        tratarConclusao(evMissoes.concluiu);
      }
      const novaRegiao = V.regiaoDe(estadoAndar.x, estadoAndar.z).regiao.id;
      if (evEstrelas.coletadas.length > 0) {
        for (const e of evEstrelas.coletadas) {
          efeitos.brilho(e.x, V.alturaDaEstrela(e), e.z);
        }
        tocar('estrela');
        novaEstrelaTimer = 0.7;
        regiaoHudAtual = novaRegiao;
        atualizarHudEstrelas(regiaoHudAtual, true);
        if (evEstrelas.completouRegiao) {
          hud?.celebrarEstrelas();
          lancarConfete();
        }
      } else if (novaRegiao !== regiaoHudAtual) {
        regiaoHudAtual = novaRegiao;
        atualizarHudEstrelas(regiaoHudAtual, false);
      } else if (novaEstrelaTimer > 0) {
        novaEstrelaTimer = Math.max(0, novaEstrelaTimer - dt);
        if (novaEstrelaTimer === 0) atualizarHudEstrelas(regiaoHudAtual, false);
      }
      if (precisaSalvar) {
        salvarAgora();
      }
      passoFila(fila, estadoAndar, dt, { obstaculos });
      if (missaoCompleta && (missaoCompleta.falta -= dt) <= 0) missaoCompleta = null;
      hud?.atualizarMissao(missaoCompleta?.resumo ?? missoes3d.resumoHudMissao(estadoMissoes));
      const defAtual = estadoMissoes.atual ? MISSAO_POR_ID[estadoMissoes.atual.id] : null;
      const chamarDino = defAtual?.dino && estadoAndar.especie !== defAtual.dino && salvo.nascidos.includes(defAtual.dino)
        ? defAtual.dino
        : dinoRecemNascido;
      hud?.atualizarDinos({ sou: estadoAndar.especie, nascidos: salvo.nascidos, chamar: chamarDino });
      hud?.atualizarAcao(missoes3d.eclosaoAtiva() ? null : iconeAcaoContextual());
      const { comecouARir } = missoes3d.atualizar(dt, t, estadoMissoes, dinoAtivo, { fila, parado: opcoesDev.parado });
      const { comecouARir: riu3 } = fase3_3d.atualizar(dt, t, estadoMissoes, dinoAtivo, { camera, parado: opcoesDev.parado });
      if ((comecouARir || riu3) && risadaPendente) {
        risadaPendente = false;
        tocar('risadinha');
      }
      if (passoRisadinhaEsconde(estadoMissoes, estadoRisoEsconde, { x: estadoAndar.x, z: estadoAndar.z, dt }).riu) {
        tocar('risadinha');
      }
      estrelas3d.atualizar(estadoEstrelas, {
        t,
        parado: opcoesDev.parado,
        dinoPos: estadoAndar,
        camera,
        capitulos: CAPITULOS_PRONTOS,
      });

      const avancou = avancouAcao
        || evEstrelas.coletadas.length > 0
        || quebrouPedra
        || Boolean(evMissoes.pegou)
        || evMissoes.entregou.length > 0
        || Boolean(evMissoes.concluiu);
      avancouAcao = false;
      ajudaCtrl.atualizar(dt, { avancou });
      marcas.atualizar(dt, estadoAndar);
      const emEclosao = missoes3d.atualizarEclosao(dt, t, camera, {
        aoAbrir: () => {
          tocar('crescer');
          lancarConfete();
          efeitos.brilho(V.NINHO.x, 3.4, V.NINHO.z, { quantidade: 18 });
        },
      });
      if (!emEclosao) {
        camControle.atualizar(estadoAndar, dt, { t, movimentoReduzido });
      }
      const foco = emEclosao ? V.NINHO : (camControle.emViagem() ?? estadoAndar);
      apontarSol(foco.x, foco.z, 30);
      atualizarRodadaM6();
      const b1 = missoes3d.balaoAtivo(estadoMissoes, foco);
      const b3 = fase3_3d.balaoAtivo(estadoMissoes, foco);
      const balao = b3 && (!b1 || b3.dist < Math.hypot(b1.mundo[0] - foco.x, b1.mundo[2] - foco.z)) ? b3 : b1;
      projetarBalao(emEclosao ? null : balao);
    } else {
      estrelas3d.atualizar(estadoEstrelas, {
        t,
        parado: opcoesDev.parado,
        dinoPos: null,
        camera,
        capitulos: CAPITULOS_PRONTOS,
        filtro: opcoesDev.vista === 'vale' ? () => true : null,
      });
      for (const { dino, pose } of dinosNaCena) {
        posar(dino, { ...pose, t });
      }
    }
  });
}
