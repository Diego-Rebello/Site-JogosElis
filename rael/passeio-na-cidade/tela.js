/**
 * tela.js — entrada do Passeio na Cidade: telas de convite, palco 3D e fim,
 * tela cheia, pausa/visibilidade, fala e opções de inspeção em DEV.
 */
import { montarCabecalho } from '../../shared/cabecalho.js';
import {
  conquistasDaAtividade, nivelDaEtapa, obterConfiguracoes,
} from '../../shared/descobertas.js';
import { cartaoDaConquista, ligarFalaDasConquistas } from '../../shared/conquistas-tela.js';
import {
  definirPreferencia, diagnostico as diagnosticoDaFala, falar, falarSequencia,
  modoAcompanhado, parar as pararFala, preparar, repetir as repetirFala,
} from '../../shared/fala.js';
import { tocar } from '../../shared/sons.js';
import { carregarFonte } from './cena/materiais.js';
import { VISTAS_VALIDAS } from './cena/camera.js';
import { aplicarEstadoVisual, montarCidade } from './cena/cidade.js';
import { criarRenderizador } from './cena/renderizador.js';
import { criarSincronizador } from './cena/sincronizar.js';
import { avancarPasseio, criarEstadoInicial, saidasDisponiveis } from './jogo.js';
import { DEFINICAO_GRANDE, MAPA, criarMapa } from './mapa.js';

montarCabecalho('Passeio na Cidade');

const $ = id => document.getElementById(id);
const opcoesDev = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
const qualidadeDev = opcoesDev?.get('qualidade') === 'economica' ? 'economica' : 'alta';
const simularSemWebGL = opcoesDev?.has('semwebgl') ?? false;
const parado = opcoesDev?.has('parado') ?? false;
const medir = opcoesDev?.has('medir') ?? false;
const nivelParam = opcoesDev?.get('nivel');
const nivelDev = ['curto', 'medio', 'longo', 'livre'].includes(nivelParam) ? nivelParam : null;
const vistaParam = opcoesDev?.get('vista');
const vistaDev = VISTAS_VALIDAS.includes(vistaParam) ? vistaParam : 'jogo';
const mapaParam = opcoesDev?.get('mapa');
const mapaAtual = mapaParam === 'grande' ? criarMapa(DEFINICAO_GRANDE) : MAPA;
const numeroDev = (nome, padrao) => (
  opcoesDev?.has(nome) ? Math.min(1, Math.max(0, Number(opcoesDev.get(nome)) || 0)) : padrao
);
const ponteDev = numeroDev('ponte', 1);
const temPortaoDev = opcoesDev?.has('portao') ?? false;
const portaoDev = temPortaoDev ? numeroDev('portao', 0) : (parado ? 0 : 1);
const sinalParam = opcoesDev?.get('sinal');
const sinalDev = ['vermelho', 'amarelo', 'verde'].includes(sinalParam) ? sinalParam : 'vermelho';
const tempoBruto = opcoesDev?.get('tempo');
const tempoDev = tempoBruto !== null && tempoBruto !== undefined && Number.isFinite(Number(tempoBruto))
  ? Number(tempoBruto)
  : null;
const reduzirMovimento = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;

const DESTAQUE_POR_ETAPA = Object.freeze({
  facil: 'curto',
  normal: 'medio',
  esperto: 'longo',
});
const BOTOES_DE_NIVEL = Object.freeze(['passeio-curto', 'passeio-medio', 'passeio-longo']);
const FALA_LARGADA = 'Bi-bi! Vamos passear! Use as setas para dirigir.';
const MENSAGEM_SEM_WEBGL = 'Este aparelho não consegue mostrar a cidade em 3D.';

const DIRECOES = Object.freeze(['cima', 'baixo', 'esquerda', 'direita']);
const TECLA_PARA_DIRECAO = Object.freeze({
  arrowup: 'cima',
  w: 'cima',
  arrowdown: 'baixo',
  s: 'baixo',
  arrowleft: 'esquerda',
  a: 'esquerda',
  arrowright: 'direita',
  d: 'direita',
});

let faseDaTela = 'convite';
let nivelAtual = DESTAQUE_POR_ETAPA[nivelDaEtapa()] || 'medio';
let configuracoes = obterConfiguracoes();
definirPreferencia(configuracoes.voz);

let renderizador = null;
let cidade = null;
let sincronizador = null;
let estadoJogo = criarEstadoInicial({ nivel: nivelAtual });
let larguraPalco = 1366;
let alturaPalco = 768;
let geracaoDoPasseio = 0;
let geracaoDaPagina = 0;
let ultimoTextoNarrado = '';
let temporizadorPerdaContexto = null;
let contextoPerdido = false;

const teclasSeguradas = [];
let setaPonteiro = null;
let ponteiroAtivoId = null;
let toquePendente = null;

function definirInerteDaCena(ativo) {
  for (const id of ['painel', 'controles', 'buzina', 'cidade']) {
    const el = $(id);
    if (el) el.inert = ativo;
  }
}

function mostrarTela(nome) {
  for (const tela of ['convite', 'passeio', 'fim']) {
    $(`tela-${tela}`).hidden = tela !== nome;
  }
  const cabecalho = document.querySelector('.cabecalho');
  if (cabecalho) cabecalho.inert = nome === 'passeio';
}

function destacarNivelRecomendado() {
  const recomendado = DESTAQUE_POR_ETAPA[nivelDaEtapa()] || 'medio';
  for (const id of BOTOES_DE_NIVEL) {
    const botao = $(id);
    botao.classList.toggle('nivel--destaque', botao.dataset.nivel === recomendado);
  }
}

function atualizarBotaoRepetir() {
  const pode = Boolean(ultimoTextoNarrado) && ['passeio', 'pausa'].includes(faseDaTela);
  $('repetir').disabled = !pode;
}

function mostrarTextoNarrado(texto) {
  ultimoTextoNarrado = texto;
  $('retorno').textContent = texto;
  $('roteiro-fala').textContent = texto;
  $('roteiro').hidden = !modoAcompanhado();
  atualizarBotaoRepetir();
}

function limparTextoNarrado() {
  ultimoTextoNarrado = '';
  $('retorno').textContent = '';
  $('roteiro-fala').textContent = '';
  $('roteiro').hidden = true;
  atualizarBotaoRepetir();
}

function atualizarMedidor() {
  if (!medir || !renderizador) return;
  const est = renderizador.obterEstatisticas();
  $('medidor-dev').textContent = `${est.qps} qps · ${est.quadros} quadros · ${est.chamadas} chamadas · ${est.triangulos} tri`;
}

function limparEntradas() {
  teclasSeguradas.length = 0;
  setaPonteiro = null;
  ponteiroAtivoId = null;
  toquePendente = null;
}

function atualizarBotoesSeta() {
  const disponiveis = saidasDisponiveis(estadoJogo, mapaAtual);
  for (const direcao of DIRECOES) {
    const botao = $(`seta-${direcao}`);
    const desabilitado = !disponiveis[direcao];
    if (botao.disabled !== desabilitado) botao.disabled = desabilitado;
    if (desabilitado && setaPonteiro === direcao) {
      setaPonteiro = null;
      ponteiroAtivoId = null;
    }
  }
}

function buzinar() {
  if (faseDaTela !== 'passeio') return;
  tocar('buzina');
  sincronizador?.dispararPulo();
}

function aoQuadro(dt = 0) {
  if (parado) {
    sincronizador?.atualizar(estadoJogo, 0, {
      larguraTela: larguraPalco,
      alturaTela: alturaPalco,
      tempoFixo: tempoDev,
      imediato: true,
    });
    atualizarMedidor();
    return;
  }

  const setaSegurada = setaPonteiro || teclasSeguradas.at(-1) || null;
  const entrada = toquePendente
    ? { seta: toquePendente, segurando: false, tocou: null }
    : { seta: setaSegurada, segurando: Boolean(setaSegurada), tocou: null };
  toquePendente = null;

  const { estado: proximoEstado, eventos } = avancarPasseio(estadoJogo, dt, entrada, mapaAtual);
  estadoJogo = proximoEstado;

  for (const evento of eventos) {
    if (evento.tipo === 'semRua') {
      tocar('clique');
      sincronizador?.dispararSemRua();
    }
  }

  atualizarBotoesSeta();
  sincronizador?.atualizar(estadoJogo, dt, {
    larguraTela: larguraPalco,
    alturaTela: alturaPalco,
  });
  atualizarMedidor();
}

function mostrarErroWebGL() {
  faseDaTela = 'sem-webgl';
  renderizador?.parar();
  pararFala();
  $('tela-pausa').hidden = true;
  $('mensagem-sem-webgl').textContent = MENSAGEM_SEM_WEBGL;
  $('tela-sem-webgl').hidden = false;
  definirInerteDaCena(true);
  $('sem-webgl-inicio').focus({ preventScroll: true });
  if (parado) document.documentElement.dataset.pronto = '1';
}

function aoPerderContexto() {
  contextoPerdido = true;
  if (faseDaTela === 'passeio') pausar();
  clearTimeout(temporizadorPerdaContexto);
  temporizadorPerdaContexto = setTimeout(() => {
    if (faseDaTela !== 'convite' && faseDaTela !== 'fim') mostrarErroWebGL();
  }, 3000);
}

function aoRestaurarContexto() {
  contextoPerdido = false;
  clearTimeout(temporizadorPerdaContexto);
  temporizadorPerdaContexto = null;
  if (faseDaTela === 'sem-webgl') {
    // A mensagem apareceu porque o contexto demorou a voltar. Ele voltou:
    // devolve o passeio pausado, para a criança tocar em Continuar.
    $('tela-sem-webgl').hidden = true;
    faseDaTela = 'passeio';
    pausar();
  } else if (faseDaTela === 'passeio' && !parado) {
    renderizador?.iniciar(aoQuadro);
  }
}

async function garantirRenderizador() {
  await carregarFonte();
  if (!renderizador) {
    renderizador = criarRenderizador($('cidade'), {
      qualidade: qualidadeDev,
      semWebGL: simularSemWebGL,
      aoPerderContexto,
      aoRestaurarContexto,
    });
    if (!renderizador) return null;
  }
  if (!cidade) {
    cidade = montarCidade(mapaAtual);
    aplicarEstadoVisual(cidade, {
      sinal: sinalDev,
      ponte: ponteDev,
      portao: portaoDev,
      qualidade: qualidadeDev,
    });
    renderizador.cena.add(cidade.raiz);
    sincronizador = criarSincronizador({
      cidade,
      camera: renderizador.camera,
      posicionarSol: renderizador.posicionarSol,
      mapa: mapaAtual,
      cena: renderizador.cena,
      vista: vistaDev,
      reduzirMovimento,
    });
    renderizador.definirAoRedimensionar((largura, altura) => {
      larguraPalco = largura;
      alturaPalco = altura;
      sincronizador?.redimensionar(estadoJogo, largura, altura);
    });
  }
  if (import.meta.env.DEV) {
    window.__cena = {
      cena: renderizador.cena,
      renderer: renderizador.renderer,
      camera: renderizador.camera,
      cidade,
      mapa: mapaAtual,
      obterEstado: () => estadoJogo,
    };
  }
  return renderizador;
}

function focarPalco() {
  $('palco').focus({ preventScroll: true });
}

async function iniciarPasseio(nivel, { automatico = false } = {}) {
  if (faseDaTela !== 'convite' && faseDaTela !== 'fim') return;
  const geracao = ++geracaoDoPasseio;
  const pagina = geracaoDaPagina;

  nivelAtual = nivel;
  faseDaTela = 'passeio';
  estadoJogo = criarEstadoInicial({ nivel });
  limparEntradas();
  configuracoes = obterConfiguracoes();
  definirPreferencia(configuracoes.voz);
  limparTextoNarrado();

  if (!automatico) tocar('clique');
  // O iOS só libera speechSynthesis dentro do gesto do usuário, antes de qualquer await.
  const preparacao = (!automatico && configuracoes.voz !== 'sem-fala')
    ? preparar()
    : Promise.resolve(diagnosticoDaFala());

  $('tela-pausa').hidden = true;
  $('tela-sem-webgl').hidden = true;
  definirInerteDaCena(false);
  mostrarTela('passeio');
  $('medidor-dev').hidden = !medir;

  const instancia = await garantirRenderizador();
  if (geracao !== geracaoDoPasseio || pagina !== geracaoDaPagina || faseDaTela !== 'passeio') return;

  if (!instancia) {
    mostrarErroWebGL();
    return;
  }
  if (contextoPerdido) {
    // O contexto caiu enquanto o convite ou o fim estavam na tela: espera voltar.
    aoPerderContexto();
    return;
  }

  instancia.redimensionar();
  sincronizador?.reiniciar(estadoJogo, larguraPalco, alturaPalco);
  atualizarBotoesSeta();
  if (parado) {
    sincronizador?.atualizar(estadoJogo, 0, {
      larguraTela: larguraPalco,
      alturaTela: alturaPalco,
      tempoFixo: tempoDev,
      imediato: true,
    });
    instancia.desenharUmQuadro(aoQuadro);
    atualizarMedidor();
    document.documentElement.dataset.pronto = '1';
    return;
  }

  if (document.hidden) {
    pausar();
  } else {
    instancia.iniciar(aoQuadro);
    focarPalco();
  }

  const diagnostico = await preparacao;
  if (geracao !== geracaoDoPasseio || pagina !== geracaoDaPagina || faseDaTela !== 'passeio') return;
  if (!diagnostico.sinteseDisponivel && !diagnostico.mudo && configuracoes.voz !== 'sem-fala') {
    $('aviso-voz').textContent = 'Um adulto pode ler as frases da tela.';
    $('aviso-voz').hidden = false;
  }
  if (!automatico && !document.hidden) {
    mostrarTextoNarrado(FALA_LARGADA);
    falar({ texto: FALA_LARGADA });
  }
}

function pausar() {
  if (faseDaTela !== 'passeio') return;
  faseDaTela = 'pausa';
  limparEntradas();
  renderizador?.parar();
  pararFala();
  $('tela-pausa').hidden = false;
  definirInerteDaCena(true);
  atualizarBotaoRepetir();
  atualizarMedidor();
  if (!document.hidden) $('continuar').focus({ preventScroll: true });
}

function continuar() {
  if (faseDaTela !== 'pausa' || document.hidden) return;
  faseDaTela = 'passeio';
  $('tela-pausa').hidden = true;
  definirInerteDaCena(false);
  atualizarBotaoRepetir();
  focarPalco();
  if (!parado) renderizador?.iniciar(aoQuadro);
}

function voltarAoConvite() {
  geracaoDoPasseio += 1;
  clearTimeout(temporizadorPerdaContexto);
  temporizadorPerdaContexto = null;
  limparEntradas();
  renderizador?.parar();
  pararFala();
  limparTextoNarrado();
  faseDaTela = 'convite';
  $('tela-pausa').hidden = true;
  $('tela-sem-webgl').hidden = true;
  definirInerteDaCena(false);
  destacarNivelRecomendado();
  mostrarTela('convite');
  const botaoFoco = BOTOES_DE_NIVEL
    .map(id => $(id))
    .find(botao => botao.dataset.nivel === nivelAtual) || $(BOTOES_DE_NIVEL[0]);
  botaoFoco.focus({ preventScroll: true });
}

function atualizarBotaoTelaCheia() {
  const suporta = Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);
  const botao = $('tela-cheia');
  botao.hidden = !suporta;
  if (!suporta) return;
  const ativa = Boolean(document.fullscreenElement);
  botao.setAttribute('aria-pressed', String(ativa));
  botao.setAttribute('aria-label', ativa ? 'Sair da tela cheia' : 'Entrar em tela cheia');
}

function alternarTelaCheia() {
  if (!document.fullscreenEnabled) return;
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  } else {
    document.documentElement.requestFullscreen().catch(() => {});
  }
}

function montarFaixaDeConquistas() {
  const conquistas = conquistasDaAtividade('passeio-na-cidade');
  const lista = $('faixa-conquistas');
  if (!conquistas.length) {
    lista.hidden = true;
    return;
  }
  lista.innerHTML = conquistas.map(c => cartaoDaConquista(c, { compacta: true })).join('');
  lista.hidden = false;
  ligarFalaDasConquistas(lista, conquistas, async itens => {
    const frase = itens.map(item => item.texto).join(' ');
    $('texto-convite-fala').textContent = frase;
    $('texto-convite-fala').hidden = false;
    await preparar();
    falarSequencia(itens);
  });
}

for (const id of BOTOES_DE_NIVEL) {
  $(id).addEventListener('click', evento => {
    iniciarPasseio(evento.currentTarget.dataset.nivel);
  });
}

$('pausar').addEventListener('click', pausar);
$('continuar').addEventListener('click', continuar);
$('voltar-convite-pausa').addEventListener('click', voltarAoConvite);
$('tela-cheia').addEventListener('click', alternarTelaCheia);
$('repetir').addEventListener('click', () => {
  if (!ultimoTextoNarrado || $('repetir').disabled) return;
  mostrarTextoNarrado(ultimoTextoNarrado);
  repetirFala();
});
for (const direcao of DIRECOES) {
  const botao = $(`seta-${direcao}`);
  const encerrarPonteiro = evento => {
    if (evento.pointerId === ponteiroAtivoId) {
      setaPonteiro = null;
      ponteiroAtivoId = null;
    }
  };
  botao.addEventListener('pointerdown', evento => {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;
    if (faseDaTela !== 'passeio' || botao.disabled) return;
    evento.preventDefault();
    try {
      botao.setPointerCapture(evento.pointerId);
    } catch {
      /* navegadores sem captura para este ponteiro seguem normalmente */
    }
    ponteiroAtivoId = evento.pointerId;
    setaPonteiro = direcao;
    toquePendente = direcao;
  });
  botao.addEventListener('pointerup', encerrarPonteiro);
  botao.addEventListener('pointercancel', encerrarPonteiro);
  botao.addEventListener('lostpointercapture', encerrarPonteiro);
  botao.addEventListener('click', evento => {
    if (evento.detail === 0 && faseDaTela === 'passeio' && !botao.disabled) {
      toquePendente = direcao;
    }
  });
}

$('buzina').addEventListener('click', buzinar);
$('de-novo').addEventListener('click', () => iniciarPasseio(nivelAtual));
$('trocar-passeio').addEventListener('click', voltarAoConvite);
$('passeio-livre').addEventListener('click', () => iniciarPasseio('livre'));

document.addEventListener('fullscreenchange', () => {
  atualizarBotaoTelaCheia();
  renderizador?.redimensionar();
  requestAnimationFrame(() => renderizador?.redimensionar());
});

window.addEventListener('resize', () => renderizador?.redimensionar());
window.addEventListener('orientationchange', () => renderizador?.redimensionar());
window.addEventListener('blur', limparEntradas);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    limparEntradas();
    pausar();
  }
});

window.addEventListener('pagehide', () => {
  pausar();
  geracaoDaPagina += 1;
  pararFala();
});

window.addEventListener('keydown', evento => {
  if (evento.target instanceof Element && evento.target.closest('input, select, textarea')) return;
  // Atalhos do navegador (⌘R, ⌘P, Ctrl+B…) seguem sendo do navegador.
  if (evento.metaKey || evento.ctrlKey || evento.altKey) return;
  const tecla = evento.key.toLowerCase();

  if (faseDaTela === 'passeio') {
    const direcao = TECLA_PARA_DIRECAO[tecla];
    if (direcao || evento.code === 'Space') {
      evento.preventDefault();
    }
    if (direcao) {
      if (!evento.repeat) {
        const indice = teclasSeguradas.indexOf(direcao);
        if (indice >= 0) teclasSeguradas.splice(indice, 1);
        teclasSeguradas.push(direcao);
        toquePendente = direcao;
      }
    } else if ((tecla === 'b' || evento.code === 'Space') && !evento.repeat) {
      buzinar();
    } else if (tecla === 'r' && !evento.repeat && !$('repetir').disabled) {
      mostrarTextoNarrado(ultimoTextoNarrado);
      repetirFala();
    } else if (tecla === 'p' && !evento.repeat) {
      pausar();
    }
  } else if (faseDaTela === 'pausa' && !evento.repeat) {
    if (tecla === 'p' || (evento.key === 'Escape' && !document.fullscreenElement)) {
      evento.preventDefault();
      continuar();
    }
  }
});

window.addEventListener('keyup', evento => {
  const direcao = TECLA_PARA_DIRECAO[evento.key.toLowerCase()];
  if (!direcao) return;
  const indice = teclasSeguradas.indexOf(direcao);
  if (indice >= 0) teclasSeguradas.splice(indice, 1);
});

destacarNivelRecomendado();
montarFaixaDeConquistas();
atualizarBotaoTelaCheia();
atualizarBotaoRepetir();
mostrarTela('convite');

if (parado || nivelDev || simularSemWebGL || vistaParam || mapaParam) {
  iniciarPasseio(nivelDev || 'curto', { automatico: true });
}
