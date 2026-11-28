/**
 * tela.js — entrada do Passeio na Cidade: telas de convite, palco 3D e fim,
 * tela cheia, pausa/visibilidade, fala e opções de inspeção em DEV.
 */
import * as THREE from 'three';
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
import { COR, carregarFonte, material } from './cena/materiais.js';
import { criarRenderizador } from './cena/renderizador.js';

montarCabecalho('Passeio na Cidade');

const $ = id => document.getElementById(id);
const opcoesDev = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
const qualidadeDev = opcoesDev?.get('qualidade') === 'economica' ? 'economica' : 'alta';
const simularSemWebGL = opcoesDev?.has('semwebgl') ?? false;
const parado = opcoesDev?.has('parado') ?? false;
const medir = opcoesDev?.has('medir') ?? false;
const nivelParam = opcoesDev?.get('nivel');
const nivelDev = ['curto', 'medio', 'longo', 'livre'].includes(nivelParam) ? nivelParam : null;

const DESTAQUE_POR_ETAPA = Object.freeze({
  facil: 'curto',
  normal: 'medio',
  esperto: 'longo',
});
const BOTOES_DE_NIVEL = Object.freeze(['passeio-curto', 'passeio-medio', 'passeio-longo']);
const FALA_LARGADA = 'Bi-bi! Vamos passear! Use as setas para dirigir.';
const MENSAGEM_SEM_WEBGL = 'Este aparelho não consegue mostrar a cidade em 3D.';

let faseDaTela = 'convite';
let nivelAtual = DESTAQUE_POR_ETAPA[nivelDaEtapa()] || 'medio';
let configuracoes = obterConfiguracoes();
definirPreferencia(configuracoes.voz);

let renderizador = null;
let chaoAdicionado = false;
let geracaoDoPasseio = 0;
let geracaoDaPagina = 0;
let ultimoTextoNarrado = '';
let temporizadorPerdaContexto = null;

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

function aoQuadro() {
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
  if (faseDaTela === 'passeio') pausar();
  clearTimeout(temporizadorPerdaContexto);
  temporizadorPerdaContexto = setTimeout(() => {
    if (faseDaTela !== 'convite' && faseDaTela !== 'fim') mostrarErroWebGL();
  }, 3000);
}

function aoRestaurarContexto() {
  clearTimeout(temporizadorPerdaContexto);
  temporizadorPerdaContexto = null;
  if (!$('tela-sem-webgl').hidden) {
    $('tela-sem-webgl').hidden = true;
    definirInerteDaCena(false);
  }
  if (faseDaTela === 'passeio' && !parado) renderizador?.iniciar(aoQuadro);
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
  if (!chaoAdicionado) {
    const chao = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.4, 14),
      material(COR.grama),
    );
    chao.position.set(0, -0.2, 0);
    chao.receiveShadow = true;
    chao.castShadow = false;
    renderizador.cena.add(chao);
    chaoAdicionado = true;
  }
  if (import.meta.env.DEV) {
    window.__cena = {
      cena: renderizador.cena,
      renderer: renderizador.renderer,
      camera: renderizador.camera,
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

  instancia.redimensionar();
  if (parado) {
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
$('buzina').addEventListener('click', () => {
  if (faseDaTela !== 'passeio') return;
  tocar('clique');
});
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

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pausar();
});

window.addEventListener('pagehide', () => {
  pausar();
  geracaoDaPagina += 1;
  pararFala();
});

window.addEventListener('keydown', evento => {
  if (evento.target instanceof Element && evento.target.closest('input, select, textarea')) return;
  const tecla = evento.key.toLowerCase();

  if (faseDaTela === 'passeio') {
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(tecla) || evento.code === 'Space') {
      evento.preventDefault();
    }
    if ((tecla === 'b' || evento.code === 'Space') && !evento.repeat) {
      tocar('clique');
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

destacarNivelRecomendado();
montarFaixaDeConquistas();
atualizarBotaoTelaCheia();
atualizarBotaoRepetir();
mostrarTela('convite');

if (parado || nivelDev || simularSemWebGL) {
  iniciarPasseio(nivelDev || 'curto', { automatico: true });
}
