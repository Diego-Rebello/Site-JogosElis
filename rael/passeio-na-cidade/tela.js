/**
 * tela.js — entrada do Passeio na Cidade: telas de convite, palco 3D, sobrevoo,
 * missões faladas, ajuda, chegada à garagem, fim e opções de inspeção em DEV.
 */
import { montarCabecalho } from '../../shared/cabecalho.js';
import { caminhoDaFigura, figura } from '../../shared/catalogo-figuras.js';
import { lancarConfete } from '../../shared/confete.js';
import {
  conquistasDaAtividade, nivelDaEtapa, obterConfiguracoes, registrarRodada,
} from '../../shared/descobertas.js';
import {
  anunciarConquistas, cartaoDaConquista, ligarFalaDasConquistas,
} from '../../shared/conquistas-tela.js';
import {
  definirPreferencia, diagnostico as diagnosticoDaFala, falarSequencia,
  modoAcompanhado, parar as pararFala, preparar,
} from '../../shared/fala.js';
import { tocar } from '../../shared/sons.js';
import { carregarFonte } from './cena/materiais.js';
import { poseDoCarro } from './animacoes.js';
import { VISTAS_VALIDAS } from './cena/camera.js';
import { avancarTransito, criarTransito, obstaculosDoTransito } from './transito.js';
import { atualizarTransito3D, criarTransito3D } from './cena/transito-3d.js';
import { obstaculosVivosDaMissao } from './chegada.js';
import { desenharMinimapa, minimapaVisivel } from './minimapa.js';
import { MARCOS } from './bairros-conteudo.js';
import { RAIO_CARRO } from './colisao.js';
import {
  aplicarEstadoVisual,
  atualizarDetalheDaCidade,
  definirQualidadeDaCidade,
  montarCidade,
} from './cena/cidade.js';
import { criarAvaliadorDeQualidade, criarMedidorDeQuadros } from './cena/desempenho.js';
import { aguardarFiguras } from './cena/pecas-cidade.js';
import { criarRenderizador } from './cena/renderizador.js';
import { criarSincronizador } from './cena/sincronizar.js';
import {
  DURACAO_PULO_DINO, alavancaAtiva, alvoAtualDe, avancarPasseio, blocosTocaveis, carroNaCabeceiraDaPonte,
  criarEstadoInicial, criarPasseio, missaoAtualDe, pularParaMissao, rotaAteAlvo, saidasDisponiveis, vezDoDino,
} from './jogo.js';
import { DEFINICAO_GRANDE, MAPA, criarMapa, saidasDoNo } from './mapa.js';
import { AREAS, obterMapaGrande } from './bairros.js';
import {
  FALAS_FIXAS, FALAS_SEMAFORO, FALA_AJUDA_LIVRE, falaDaMissao, falaDeAcerto, falaDeErro, falaDePuloErrado,
  falaDoPulo, textoDaMissao, tipoDaMissao,
} from './missoes.js';
import { CONTAGEM_FEMININA } from './missoes/estrelas.js';
import { INFO_LOJAS } from './missoes/loja.js';
import { BICHOS } from './missoes/passageiro.js';
import { FALAS_PASSO_GASOLINA } from './missoes/posto.js';
import { sacolasPorExtenso } from './missoes/mercado.js';
import { FALAS_RESGATE } from './missoes/resgate.js';
import { FALAS_BALDE } from './missoes/balde.js';
import { FALAS_ENTREGA } from './missoes/entrega.js';
import { FALAS_HOLOFOTE } from './missoes/holofote.js';
import { FALAS_ARGOLAS } from './missoes/argolas.js';
import { FALAS_FOTO } from './missoes/foto.js';
import {
  falaDicaDoSorvete, falaErroDoSorvete, falaPedidoDoSorvete, obterSabor,
} from './missoes/sorveteria.js';
import {
  DODOIS,
  alvoDoHospital,
  falaAcertoConsultorio,
  falaDicaConsultorio,
  falaErroConsultorio,
  falaPerguntaConsultorio,
  socorroTravaOCarro,
} from './missoes/socorro.js';
import {
  BOTOES_ACAO, FALAS_LEMBRETE_ACAO, criarAcao,
} from './acao.js';
import { obterBrincadeira } from './parque/registro.js';
import { falaEscondeCerto, falaEscondeErrado } from './parque/esconde.js';
import { falaFrutaCerta, falaFrutaErrada } from './parque/lanche.js';
import { falaMusicaCerta, falaMusicaErrada } from './parque/musica.js';
import { falaNinhoCerto, falaNinhoErrado, falaNinhoPedido } from './parque/ninho.js';
import { geradorComSemente } from './sorteio.js';
import {
  FALAS_VEICULOS, ehCorDaFamiliaValida, ehVeiculoDeTrabalho, ehVeiculoQueVoa, ehVeiculoValido,
  lerCorDaFamilia, lerVeiculoSalvo, miniaturaDoVeiculo, obterCorDaFamilia, obterVeiculo,
  salvarCorDaFamilia, salvarVeiculo, veiculoDaBusca, veiculoDisponivel,
} from './veiculos.js';

montarCabecalho('Passeio na Cidade');

const $ = id => document.getElementById(id);
const opcoesDev = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
const qualidadeDev = opcoesDev?.get('qualidade') === 'economica' ? 'economica' : 'alta';
// `?qualidade=` força a qualidade: aí a troca automática fica desligada.
const qualidadeForcada = opcoesDev?.has('qualidade') ?? false;
const simularSemWebGL = opcoesDev?.has('semwebgl') ?? false;
const parado = opcoesDev?.has('parado') ?? false;
const medir = opcoesDev?.has('medir') ?? false;
const nivelParam = opcoesDev?.get('nivel');
const nivelDev = ['curto', 'medio', 'longo', 'livre'].includes(nivelParam) ? nivelParam : null;
const veiculoParam = opcoesDev?.get('veiculo');
const veiculoDev = ehVeiculoValido(veiculoParam) ? veiculoParam : null;
// `?cor=azul`: cor do carro da família (só DEV; no jogo vem do seletor do convite).
const corParam = opcoesDev?.get('cor');
const corDev = ehCorDaFamiliaValida(corParam) ? corParam : null;
const missaoParam = opcoesDev?.get('missao');
const missaoDev = missaoParam && tipoDaMissao(missaoParam) ? missaoParam : null;
const brincadeiraDev = opcoesDev?.get('brincadeira') || null;
const modoDev = opcoesDev?.get('modo') === 'parque' ? 'parque' : null;
const passageiroDev = opcoesDev?.get('passageiro') || null;
const bichoParam = opcoesDev?.get('bicho');
const bichoDev = bichoParam && BICHOS[bichoParam] ? bichoParam : null;
const dodoiParam = opcoesDev?.get('dodoi');
const dodoiDev = dodoiParam && DODOIS[dodoiParam] ? dodoiParam : null;
const socorroParam = opcoesDev?.get('socorro') || '';
const socorroDev = (() => {
  if (!socorroParam) return null;
  if (socorroParam === 'a-caminho' || socorroParam === 'curado' || socorroParam === 'consulta') {
    return { modo: socorroParam, t: 0 };
  }
  if (socorroParam.startsWith('entregando')) {
    const [, tempoStr] = socorroParam.split(':');
    const t = Number(tempoStr);
    return { modo: 'entregando', t: Number.isFinite(t) ? t : 0 };
  }
  return null;
})();
const acaoBruta = opcoesDev?.get('acao');
const acaoDev = acaoBruta !== null && acaoBruta !== undefined && acaoBruta !== '' && Number.isFinite(Number(acaoBruta))
  ? Math.max(0, Math.min(3, Math.floor(Number(acaoBruta))))
  : null;
const vistaParam = opcoesDev?.get('vista');
const vistaDev = VISTAS_VALIDAS.includes(vistaParam) ? vistaParam : 'jogo';
const mapaParam = opcoesDev?.get('mapa');
const numeroDev = (nome, padrao) => (
  opcoesDev?.has(nome) ? Math.min(1, Math.max(0, Number(opcoesDev.get(nome)) || 0)) : padrao
);
const ponteDev = numeroDev('ponte', 1);
const temPortaoDev = opcoesDev?.has('portao') ?? false;
const portaoDev = temPortaoDev ? numeroDev('portao', 0) : (parado ? 0 : 1);
const sinalParam = opcoesDev?.get('sinal');
const sinalDev = ['vermelho', 'amarelo', 'verde'].includes(sinalParam) ? sinalParam : 'vermelho';
// `?dino=3.5`: o dino no meio do pulo do bloco 3 para o 4 (a captura `parque` da referência).
const dinoBruto = opcoesDev?.get('dino');
const dinoDev = dinoBruto !== null && dinoBruto !== undefined && Number.isFinite(Number(dinoBruto))
  ? Math.min(5, Math.max(0, Number(dinoBruto)))
  : null;
const tempoBruto = opcoesDev?.get('tempo');
const tempoDev = tempoBruto !== null && tempoBruto !== undefined && Number.isFinite(Number(tempoBruto))
  ? Number(tempoBruto)
  : null;
const sementeBruta = opcoesDev?.get('semente');
const sementeDev = sementeBruta !== null && sementeBruta !== undefined
  && sementeBruta !== '' && Number.isFinite(Number(sementeBruta))
  ? Number(sementeBruta)
  : null;
const lugarDev = opcoesDev?.get('lugar') || null;
const direcaoParam = opcoesDev?.get('direcao');
const direcaoDev = ['livre', 'trilho'].includes(direcaoParam) ? direcaoParam : null;
const aceleradorParam = opcoesDev?.get('acelerador');
const aceleradorDev = ['padrao', 'auto', 'manual'].includes(aceleradorParam) ? aceleradorParam : null;
const ajudasParam = opcoesDev?.get('ajudas');
const ajudasDev = ['curto', 'medio', 'longo'].includes(ajudasParam) ? ajudasParam : null;
const cameraParam = opcoesDev?.get('camera');
const cameraDev = ['atras', 'alto'].includes(cameraParam) ? cameraParam : null;
// `?alturaCamera=4`: altura da câmera de trás em metros (padrão 3,2), para comparar na R-1.
const alturaCameraBruta = Number(opcoesDev?.get('alturaCamera'));
const alturaCameraDev = alturaCameraBruta >= 1 && alturaCameraBruta <= 12 ? alturaCameraBruta : undefined;
// `?detalhe=cheio`: cidade grande sem a versão simples das quadras longe (capturas de cima).
const detalheCheioDev = opcoesDev?.get('detalhe') === 'cheio';
// `?transito=0`: cidade grande sem os carros do trânsito (capturas e pilotos de teste).
const semTransitoDev = opcoesDev?.get('transito') === '0';
// `?trecho=x22z0,x0z0,12`: põe o carro nesse trecho, a essa distância do primeiro nó (capturas).
const trechoDev = (opcoesDev?.get('trecho') || '').split(',');
const CHAVE_HISTORICO_LUGARES = 'passeio-na-cidade:lugares';
const reduzirMovimento = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;

const DESTAQUE_POR_ETAPA = Object.freeze({
  facil: 'curto',
  normal: 'medio',
  esperto: 'longo',
});
const BOTOES_DE_NIVEL = Object.freeze(['passeio-curto', 'passeio-medio', 'passeio-longo']);
const MENSAGEM_SEM_WEBGL = 'Este aparelho não consegue mostrar a cidade em 3D.';
const FALA_FIM_PADRAO = 'Chegou em casa! Que passeio legal!';
// Ponte levantada ou portão trancado: o lembrete falado não se repete a cada toque.
const INTERVALO_LEMBRETE_MS = 5000;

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

const veiculoBusca = veiculoDaBusca(location.search);
let faseDaTela = 'convite';
let nivelAtual = DESTAQUE_POR_ETAPA[nivelDaEtapa()] || 'medio';
let modoAtual = modoDev || 'passeio';
let veiculoAtual = veiculoDev || veiculoBusca || lerVeiculoSalvo(window.localStorage);
if (!veiculoDev && veiculoBusca) {
  // O atalho do cartão (`?veiculo=ambulancia`) escolhe o veículo uma vez só: some da barra de
  // endereço para que recarregar a aba não desfaça a escolha feita depois no convite.
  salvarVeiculo(veiculoBusca, window.localStorage);
  try {
    const url = new URL(location.href);
    url.searchParams.delete('veiculo');
    history.replaceState(history.state, '', url);
  } catch {
    // Sem History API: o veículo da busca vale, como antes.
  }
}
let configuracoes = obterConfiguracoes();
let corDaFamiliaAtual = corDev || lerCorDaFamilia(window.localStorage);
/** Direção do jogo agora (configuração do adulto ou `?direcao=` em DEV). */
function direcaoAtual() {
  return direcaoDev || configuracoes.direcaoCidade || 'livre';
}
// O carro da família só anda na direção livre: no modo trilho, quem estava nele volta ao carrinho.
if (!veiculoDisponivel(veiculoAtual, direcaoAtual())) veiculoAtual = 'carro';
// P20, Fase C: a direção livre anda na Cidade Grande; o modo trilho (configuração do adulto)
// continua na cidade de hoje, igual a antes. Em DEV: `?mapa=grande`, `?mapa=hoje` e
// `?mapa=8x6` (o mapa de teste antigo, sem bairros).
function tipoDeMapa() {
  if (mapaParam === '8x6' || mapaParam === 'grande' || mapaParam === 'hoje') return mapaParam;
  return direcaoAtual() === 'livre' ? 'grande' : 'hoje';
}
const tipoDoMapaAtual = tipoDeMapa();
const mapaAtual = tipoDoMapaAtual === '8x6'
  ? criarMapa(DEFINICAO_GRANDE)
  : tipoDoMapaAtual === 'grande' ? obterMapaGrande() : MAPA;
definirPreferencia(configuracoes.voz);

/**
 * Relê a configuração do adulto, que pode mudar com o Passeio aberto (voltar da página de
 * configurações pelo bfcache, ou outra aba). A cidade, o trânsito e o minimapa foram montados
 * para o mapa de agora: se a direção nova pede o outro mapa, recarrega a página. Devolve `true`
 * quando vai recarregar (quem chamou não segue).
 */
function releConfiguracoes() {
  configuracoes = obterConfiguracoes();
  definirPreferencia(configuracoes.voz);
  if (tipoDeMapa() !== tipoDoMapaAtual) {
    location.reload();
    return true;
  }
  if (!veiculoDisponivel(veiculoAtual, direcaoAtual())) veiculoAtual = 'carro';
  return false;
}

/** No convite ou no fim, ao voltar para a página: confere a configuração e os cartões. */
function conferirConfiguracoesForaDoPasseio() {
  if (faseDaTela !== 'convite' && faseDaTela !== 'fim') return;
  if (releConfiguracoes()) return;
  atualizarVeiculosNoConvite();
}

let renderizador = null;
let cidade = null;
/** Trânsito leve da cidade grande (P20, C6): estado de `transito.js` e o desenho dele. */
let transito = null;
let transito3D = null;
let sincronizador = null;
let estadoJogo = criarEstadoInicial({ nivel: nivelAtual });
let larguraPalco = 1366;
let alturaPalco = 768;
let geracaoDoPasseio = 0;
let geracaoDaPagina = 0;
let ultimoTextoNarrado = '';
let fechamentoDoConsultorioPedido = false;
let temporizadorRetorno = null;
let temporizadorPerdaContexto = null;
let contextoPerdido = false;
let avisouSemRua = false;
let rodadaRegistrada = false;
let premioDoPasseio = null;
// Passeio cujo palco ainda está sendo montado (fonte, renderizador): pausar
// agora pularia a montagem, então a pausa espera a montagem terminar.
let geracaoEmPreparo = -1;
let pausaPendente = false;
// A largada ("Bi-bi!…" + primeira missão) ainda não foi dita: sai no Continuar.
let largadaPendente = false;
let conquistasDaFaixa = [];
// Qualidade da página: começa alta e pode cair para econômica uma vez só (seção 3.3).
let qualidadeAtual = qualidadeDev;
const avaliadorDeQualidade = criarAvaliadorDeQualidade();
let medidorDeQuadros = criarMedidorDeQuadros();
let instanteDoUltimoQuadro = null;
// Do clique no passeio até a primeira imagem da cidade (aceite: ≤ 3 s no computador do Rael).
let instanteDoClique = 0;
let primeiraImagemMs = null;

const teclasSeguradas = [];
let setaPonteiro = null;
let ponteiroAtivoId = null;
let toquePendente = null;
let toqueAlvoPendente = null;
let toqueFrentePendente = false;
let toqueTrasPendente = false;
let desatolarPendente = false;
let ultimoSomBoing = -Infinity;
let sirenePendente = false;
let acaoToquePendente = false;
let acaoPonteiroAtivo = false;
let acaoTeclaSegurada = false;
let cuidadoPendente = null;
/** Sorvete escolhido no drive-thru (P20, D4), entregue ao jogo no próximo quadro. */
let sorvetePendente = null;
// Helicóptero (P20, Fase E): Espaço/botão “Pousar” e, no longo, Q (sobe) e E (desce).
let pousarPendente = false;
let subirPendente = false;
let descerPendente = false;
const ultimasFalasDoVoo = new Map();
let fechamentoDaSorveteriaPedido = false;
const CUIDADOS_TECLA = Object.freeze(['curativo', 'gelo', 'termometro']);
let ultimoLembreteBloqueio = -Infinity;

/** Nível mínimo que tem a missão pedida em `?missao=` (só DEV). */
function nivelComAMissao(nivel) {
  if ((missaoDev === 'ponte' || missaoDev === 'estrelas') && nivel === 'curto') return 'medio';
  if (['levar', 'balaoParaCasa', 'passageiro', 'lama', 'lavaRapido', 'chave', 'portao'].includes(missaoDev)) {
    return 'longo';
  }
  return nivel;
}

/** DEV: `?sinal`, `?ponte` e `?portao` valem sempre com `?parado` e, sem ele, só se vierem na URL. */
function aplicarBrinquedosDev(estado) {
  if (!opcoesDev) return estado;
  let resultado = estado;
  if (parado || sinalParam) {
    resultado = { ...resultado, semaforo: { ...resultado.semaforo, cor: sinalDev, tempo: 0 } };
  }
  if (parado || opcoesDev.has('ponte')) {
    resultado = { ...resultado, ponte: { baixa: ponteDev >= 1, progresso: ponteDev, descendo: false } };
  }
  if (parado || temPortaoDev) {
    resultado = {
      ...resultado,
      portao: { ...resultado.portao, aberto: portaoDev >= 1, progresso: portaoDev, abrindo: false },
    };
  }
  if (trechoDev.length === 3) {
    const [de, para, distanciaTexto] = trechoDev;
    const noDe = mapaAtual.nos[de];
    const noPara = mapaAtual.nos[para];
    if (noDe && noPara) {
      const dx = noPara.x - noDe.x;
      const dz = noPara.z - noDe.z;
      const comprimento = Math.hypot(dx, dz);
      const direcao = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'leste' : 'oeste') : (dz > 0 ? 'sul' : 'norte');
      const distancia = Math.min(comprimento, Math.max(0, Number(distanciaTexto) || 0));
      resultado = {
        ...resultado,
        carro: {
          ...resultado.carro,
          no: null,
          direcao,
          trecho: { de, para, comprimento, distancia, direcaoAnterior: direcao },
        },
      };
    }
  }
  if (dinoDev !== null) {
    const de = Math.floor(dinoDev);
    const fracao = dinoDev - de;
    const pulo = fracao > 0 && de < 5
      ? { de, para: de + 1, tempo: fracao * DURACAO_PULO_DINO, duracao: DURACAO_PULO_DINO, festa: false }
      : null;
    resultado = {
      ...resultado,
      blocos: {
        ...resultado.blocos,
        emCima: de,
        proximo: de + 1,
        pulo,
      },
      brincadeira: resultado.brincadeira
        ? { ...resultado.brincadeira, emCima: de, proximo: de + 1, pulo }
        : null,
    };
  }
  if (resultado.direcao === 'livre' && resultado.carro?.trecho) {
    const p = poseDoCarro({ ...resultado, direcao: 'trilho' }, mapaAtual);
    resultado = {
      ...resultado,
      carro: {
        ...resultado.carro,
        no: null,
        trecho: null,
        x: p.x,
        z: p.z,
        rumo: p.rotacaoY,
      },
    };
  }
  return resultado;
}

function lerHistoricoDeLugares() {
  try {
    const bruto = localStorage.getItem(CHAVE_HISTORICO_LUGARES);
    const lido = bruto ? JSON.parse(bruto) : {};
    return lido && typeof lido === 'object' ? lido : {};
  } catch {
    return {};
  }
}

function salvarHistoricoDeLugares(historico) {
  if (!historico || typeof historico !== 'object') return;
  try {
    localStorage.setItem(CHAVE_HISTORICO_LUGARES, JSON.stringify(historico));
  } catch {
    /* erro de gravação não quebra o jogo */
  }
}

function registrarLugarNoHistorico(tipo, id) {
  if (!tipo || !id) return;
  try {
    const historico = lerHistoricoDeLugares();
    const lista = Array.isArray(historico[tipo]) ? historico[tipo].filter(item => item !== id) : [];
    lista.push(id);
    historico[tipo] = lista.slice(-3);
    localStorage.setItem(CHAVE_HISTORICO_LUGARES, JSON.stringify(historico));
  } catch {
    /* erro de leitura ou gravação não quebra o jogo */
  }
}

function criarEstadoParaInicio(nivel, modo = 'passeio') {
  const usarDirecaoLivre = modo !== 'parque' && direcaoAtual() === 'livre';
  const escolhido = modo === 'parque' ? 'carro' : (veiculoDev || veiculoAtual || 'carro');
  const veiculo = veiculoDisponivel(escolhido, usarDirecaoLivre ? 'livre' : 'trilho') ? escolhido : 'carro';
  const corDaFamilia = veiculo === 'familia' ? corDaFamiliaAtual : null;
  if (parado && !missaoDev && !nivelDev && !brincadeiraDev && modo !== 'parque') {
    return aplicarBrinquedosDev(criarEstadoInicial({
      nivel,
      veiculo,
      corDaFamilia,
      direcao: usarDirecaoLivre ? 'livre' : 'trilho',
      aceleradorAuto: aceleradorDev || configuracoes.aceleradorCidade || 'padrao',
      nivelAjudas: ajudasDev || 'curto',
      mapa: mapaAtual,
    }));
  }
  const sortear = sementeDev !== null
    ? geradorComSemente(sementeDev)
    : (parado ? () => 0 : Math.random);
  let estado = criarPasseio({
    nivel,
    modo,
    veiculo,
    corDaFamilia,
    direcao: usarDirecaoLivre ? 'livre' : 'trilho',
    aceleradorAuto: aceleradorDev || configuracoes.aceleradorCidade || 'padrao',
    nivelAjudas: ajudasDev || (nivel === 'livre' ? 'curto' : nivel),
    mapa: mapaAtual,
    sortear,
    historico: lerHistoricoDeLugares(),
    lugarForcado: lugarDev,
  });
  if (brincadeiraDev && obterBrincadeira(brincadeiraDev)) {
    estado = pularParaMissao(estado, 'pulos', mapaAtual, { lugarForcado: brincadeiraDev });
    if (parado && (brincadeiraDev === 'esconde' || brincadeiraDev === 'ninho' || brincadeiraDev === 'musica')) {
      estado = {
        ...estado,
        brincadeira: obterBrincadeira(brincadeiraDev).criar(estado.nivel, sortear, { ativo: true, parado: true }),
      };
    }
  } else if (missaoDev) {
    estado = pularParaMissao(estado, missaoDev, mapaAtual, { lugarForcado: lugarDev });
  }
  if (bichoDev || dodoiDev || socorroDev) {
    const idx = estado.indiceMissao || 0;
    const mAtual = estado.missoes?.[idx];
    if (mAtual?.tipo === 'socorro') {
      estado = {
        ...estado,
        missoes: estado.missoes.map((m, i) => (i === idx ? {
          ...m,
          ...(bichoDev ? { bicho: bichoDev } : {}),
          ...(dodoiDev ? { dodoi: dodoiDev } : {}),
          ...(socorroDev ? { aBordo: true } : {}),
        } : m)),
        ...(socorroDev?.modo === 'a-caminho'
          ? { socorro: { fase: 'a-caminho', t: 0, cuidado: null, erros: 0, parado: 0 } }
          : {}),
      };
    }
  }
  // O lugar da 1ª missão é sorteado dentro de `criarPasseio`, que não devolve o evento
  // `lugarSorteado`: grava aqui o histórico do estado (o lido do localStorage mais esse sorteio).
  salvarHistoricoDeLugares(estado.historico);
  const missao = missaoAtualDe(estado);
  // P20, Fase D: missão do Carro da família com lugar fora da rua (posto, vaga, drive-thru): com
  // `?acao=N` o carro já começa encaixado na pose do lugar, com a ação no passo N.
  const defDaFamilia = missao && tipoDaMissao(missao.tipo)?.familia === 'familia' ? tipoDaMissao(missao.tipo) : null;
  if (defDaFamilia && acaoDev !== null && estado.direcao === 'livre') {
    const alvo = defDaFamilia.alvoAtual?.(missao, estado, mapaAtual);
    const pose = alvo?.poses?.[0];
    if (pose) {
      estado = {
        ...estado,
        carro: { ...estado.carro, x: pose.x, z: pose.z, rumo: pose.rumo, velocidade: 0, paradoNoAlvo: alvo.id },
      };
      const parou = defDaFamilia.aoParar?.(estado, missao, alvo);
      if (parou?.estado) estado = parou.estado;
      if (estado.acao) {
        estado = {
          ...estado,
          acao: criarAcao(estado.acao.acao, {
            passoInicial: acaoDev,
            animando: acaoDev > 0 ? 0.5 : 0,
            total: estado.acao.total,
          }),
        };
      }
    }
  }
  const posicionarNoAlvo = !defDaFamilia && (acaoDev !== null
    || Boolean(missao?.tipo === 'socorro' && (socorroDev?.modo === 'entregando' || socorroDev?.modo === 'curado' || socorroDev?.modo === 'consulta'))
    || (parado && (missao?.tipo === 'buraco' || missao?.tipo === 'combustivel' || missao?.tipo === 'loja')));
  if (posicionarNoAlvo) {
    const alvo = (missao?.tipo === 'socorro' && missao.aBordo) ? alvoDoHospital(mapaAtual) : missao?.lugar;
    if (alvo?.aresta && alvo?.parada) {
      // Lote (incêndio, obra, loja): chega como na referência, na faixa do lado do lote (indo para
      // o leste a faixa fica em +z), ou entrando no beco quando a aresta termina num. Sem isso, a
      // ordem da aresta punha o veículo na outra faixa, atrás dos telhados. Alvo de rua (buraco,
      // carro parado): segue a ordem da aresta, que já bate com as capturas da referência.
      let [deId, paraId] = alvo.aresta;
      const n0 = mapaAtual.nos[deId];
      const n1 = mapaAtual.nos[paraId];
      const ehLote = typeof alvo.rotacaoY === 'number' && Number.isFinite(alvo.z);
      if (ehLote && n0 && n1 && Math.abs(n1.z - n0.z) < 1e-6) {
        const ehBeco = id => Object.values(saidasDoNo(id, mapaAtual)).filter(Boolean).length === 1;
        const querLeste = alvo.z > alvo.parada.z;
        const vaiParaLeste = n1.x > n0.x;
        if (ehBeco(deId) || (!ehBeco(paraId) && vaiParaLeste !== querLeste)) [deId, paraId] = [paraId, deId];
      }
      const a = mapaAtual.nos[deId];
      const b = mapaAtual.nos[paraId];
      if (a && b) {
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const comp = Math.hypot(dx, dz);
        const dir = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'leste' : 'oeste') : (dz > 0 ? 'sul' : 'norte');
        const distEixo = ((alvo.parada.x - a.x) * dx + (alvo.parada.z - a.z) * dz) / comp;
        const def = tipoDaMissao(missao.tipo);
        let distancia;
        if (typeof def?.distanciaDeParada === 'function') {
          distancia = def.distanciaDeParada(missao, alvo, estado, { distEixo, comprimento: comp, direcao: dir });
        } else {
          const alinhamento = def?.alinhamentoParada;
          const offset = alinhamento === 'traseira'
            ? (obterVeiculo(estado.veiculo).traseira)
            : -(obterVeiculo(estado.veiculo).frente + (def?.folgaFrente || 0));
          distancia = Math.max(0.1, Math.min(comp - 0.1, distEixo + offset));
        }
        const acaoNome = missao?.tipo === 'incendio'
          ? 'agua'
          : (missao?.tipo === 'combustivel' ? 'combustivel' : (missao?.tipo === 'socorro' ? 'maca' : 'cimento'));
        const itensCaptura = (missao?.tipo === 'loja' && missao.item)
          ? [missao.item]
          : estado.itens;
        estado = {
          ...estado,
          carro: {
            ...estado.carro,
            no: null,
            direcao: dir,
            paradoNoAlvo: alvo.id,
            trecho: { de: deId, para: paraId, comprimento: comp, distancia, direcaoAnterior: dir },
          },
          itens: itensCaptura,
          acao: acaoDev !== null
            ? criarAcao(acaoNome, {
                passoInicial: acaoDev,
                animando: acaoNome === 'maca' ? 0 : (acaoDev > 0 ? 0.5 : 0),
              })
            : estado.acao,
          socorro: (missao?.tipo === 'socorro' && socorroDev?.modo === 'entregando')
            ? {
                fase: 'entregando',
                t: socorroDev.t,
                cuidado: null,
                erros: 0,
                parado: 0,
                entrouEmitido: socorroDev.t >= 2.2,
              }
            : ((missao?.tipo === 'socorro' && socorroDev?.modo === 'consulta')
              ? {
                  fase: 'consulta',
                  t: 2.2,
                  cuidado: null,
                  erros: 0,
                  parado: 0,
                  entrouEmitido: true,
                  perguntaRepetida: false,
                  dicaEmitida: false,
                }
              : ((missao?.tipo === 'socorro' && socorroDev?.modo === 'curado')
                ? null
                : ((acaoDev !== null && missao?.tipo === 'socorro')
                  ? { fase: 'maca', t: 0, cuidado: null, erros: 0, parado: 0 }
                  : estado.socorro))),
          obra: (acaoDev !== null && missao?.tipo === 'obra') ? { lote: alvo.id, etapa: acaoDev } : estado.obra,
          sirene: ((acaoDev !== null || socorroDev?.modo === 'entregando' || socorroDev?.modo === 'consulta') && obterVeiculo(estado.veiculo).sirene) ? 3 : estado.sirene,
        };
      }
    }
  }
  if (parado && missao?.tipo === 'passageiro' && missao.ponto) {
    const [deId, paraId] = missao.ponto.aresta || ['x0z-22', 'x-22z-22'];
    const a = mapaAtual.nos[deId];
    const b = mapaAtual.nos[paraId];
    if (a && b) {
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const comp = Math.hypot(dx, dz) || 1;
      const dir = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'leste' : 'oeste') : (dz > 0 ? 'sul' : 'norte');
      const passageiroCaptura = passageiroDev
        ? {
            bicho: passageiroDev,
            destino: missao.destino?.loja || 'pizzaria',
            lojaId: missao.destino?.id || 'loja-pizzaria',
            pontoId: missao.ponto.id,
          }
        : null;
      const missoesAtualizadas = passageiroDev
        ? estado.missoes.map((m, idx) => (idx === estado.indiceMissao ? { ...m, bicho: passageiroDev } : m))
        : estado.missoes;
      estado = {
        ...estado,
        missoes: missoesAtualizadas,
        carro: {
          ...estado.carro,
          no: null,
          direcao: dir,
          paradoNoAlvo: null,
          trecho: {
            de: deId,
            para: paraId,
            comprimento: comp,
            distancia: Math.min(comp - 2, passageiroDev ? 10 : 7),
            direcaoAnterior: dir,
          },
        },
        passageiro: passageiroCaptura,
        itens: passageiroDev ? ['frutas'] : estado.itens,
      };
    }
  }
  if (parado && missao?.tipo === 'estrelas' && missao.lugar?.aresta && missao.lugar?.pontos?.[0]) {
    const [n0, n1] = missao.lugar.aresta;
    const p0 = missao.lugar.pontos[0];
    const no0 = mapaAtual.nos[n0];
    const no1 = mapaAtual.nos[n1];
    if (no0 && no1) {
      const d0 = Math.hypot(no0.x - p0.x, no0.z - p0.z);
      const d1 = Math.hypot(no1.x - p0.x, no1.z - p0.z);
      const [deId, paraId, a, b] = d0 <= d1 ? [n0, n1, no0, no1] : [n1, n0, no1, no0];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const comp = Math.hypot(dx, dz) || 1;
      const dir = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'leste' : 'oeste') : (dz > 0 ? 'sul' : 'norte');
      estado = {
        ...estado,
        carro: {
          ...estado.carro,
          no: null,
          direcao: dir,
          paradoNoAlvo: null,
          trecho: {
            de: deId,
            para: paraId,
            comprimento: comp,
            distancia: 1,
            direcaoAnterior: dir,
          },
        },
      };
    }
  }
  if (parado && missao?.tipo === 'lama' && missao.lugar?.aresta) {
    const [deId, paraId] = missao.lugar.aresta;
    const a = mapaAtual.nos[deId];
    const b = mapaAtual.nos[paraId];
    if (a && b) {
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const comp = Math.hypot(dx, dz) || 1;
      const dir = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'leste' : 'oeste') : (dz > 0 ? 'sul' : 'norte');
      const distEixo = ((missao.lugar.x - a.x) * dx + (missao.lugar.z - a.z) * dz) / comp;
      estado = {
        ...estado,
        carro: {
          ...estado.carro,
          no: null,
          direcao: dir,
          paradoNoAlvo: null,
          trecho: {
            de: deId,
            para: paraId,
            comprimento: comp,
            distancia: Math.min(comp - 1.5, distEixo + 2.4),
            direcaoAnterior: dir,
          },
        },
        sujo: true,
      };
    }
  }
  if (parado && missao?.tipo === 'lavaRapido' && mapaAtual.lavaRapido) {
    const lava = mapaAtual.lavaRapido;
    const [deId, paraId] = lava.aresta || ['x-22z-22', 'x-22z0'];
    const a = mapaAtual.nos[deId];
    const b = mapaAtual.nos[paraId];
    if (a && b) {
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const comp = Math.hypot(dx, dz) || 1;
      const dir = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'leste' : 'oeste') : (dz > 0 ? 'sul' : 'norte');
      const distEixo = ((lava.x - a.x) * dx + (lava.z - a.z) * dz) / comp;
      estado = {
        ...estado,
        carro: {
          ...estado.carro,
          no: null,
          direcao: dir,
          paradoNoAlvo: null,
          trecho: {
            de: deId,
            para: paraId,
            comprimento: comp,
            distancia: distEixo,
            direcaoAnterior: dir,
          },
        },
        sujo: true,
        lavando: true,
      };
    }
  }
  if (parado && missao?.tipo === 'bandido' && missao.bandidoInicial) {
    // Na captura parada da polícia, posiciona o carro e o guaxinim correndo à frente na rua z = 0 (leste).
    const noDe = 'x0z0';
    const noPara = 'x22z0';
    const a = mapaAtual.nos[noDe];
    const b = mapaAtual.nos[noPara];
    if (a && b) {
      const rotaCaptura = {
        nos: ['x0z0', 'x22z0', 'x38z0'],
        pontos: [
          { x: 0, z: 0, s: 0, no: 'x0z0', ehDecisao: false, aresta: [noDe, noPara] },
          { x: 22, z: 0, s: 22, no: 'x22z0', ehDecisao: true, aresta: [noDe, noPara] },
          { x: 39, z: 0, s: 39, no: 'x38z0', ehDecisao: false, aresta: ['x22z0', 'x38z0'] },
        ],
        comprimentoTotal: 39,
      };
      estado = {
        ...estado,
        carro: {
          ...estado.carro,
          no: null,
          direcao: 'leste',
          trecho: { de: noDe, para: noPara, comprimento: 22, distancia: 2.5, direcaoAnterior: 'leste' },
        },
        bandido: { ...missao.bandidoInicial, rota: rotaCaptura, s: 10, fase: 'fugindo' },
        sirene: 3,
      };
    }
  }
  return aplicarBrinquedosDev(estado);
}

function definirInerteDaCena(ativo) {
  for (const id of [
    'painel', 'controles', 'buzina', 'botao-acao', 'cidade', 'baixar-ponte', 'voltar-rua', 'pousar', 'blocos-botoes', 'brincadeira-botoes',
  ]) {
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

const ROTULOS_NIVEL = Object.freeze({ curto: 'curto', medio: 'médio', longo: 'longo' });

function atualizarVeiculosNoConvite() {
  const info = obterVeiculo(veiculoAtual);
  const trabalho = ehVeiculoDeTrabalho(veiculoAtual);
  const miniatura = miniaturaDoVeiculo(veiculoAtual, corDaFamiliaAtual);
  const figuraConvite = $('convite-figura');
  const figuraFim = $('fim-figura');
  if (figuraConvite) figuraConvite.src = miniatura;
  if (figuraFim) figuraFim.src = miniatura;

  for (const cartao of document.querySelectorAll('#lista-veiculos [data-veiculo]')) {
    const selecionado = cartao.dataset.veiculo === veiculoAtual;
    cartao.setAttribute('aria-pressed', String(selecionado));
    // P20, D1: o carro da família só aparece com a direção livre (configuração do adulto).
    cartao.hidden = !veiculoDisponivel(cartao.dataset.veiculo, direcaoAtual());
    if (cartao.dataset.veiculo === 'familia') {
      const img = cartao.querySelector('img');
      const src = miniaturaDoVeiculo('familia', corDaFamiliaAtual);
      if (img && !img.src.endsWith(src)) img.src = src;
    }
  }
  const cores = $('cores-familia');
  if (cores) {
    cores.hidden = veiculoAtual !== 'familia';
    for (const botao of cores.querySelectorAll('[data-cor]')) {
      botao.setAttribute('aria-checked', String(botao.dataset.cor === corDaFamiliaAtual));
      botao.tabIndex = botao.dataset.cor === corDaFamiliaAtual ? 0 : -1;
    }
  }

  for (const id of BOTOES_DE_NIVEL) {
    const botao = $(id);
    const nivel = botao.dataset.nivel;
    const estrelas = nivel === 'curto' ? '⭐' : nivel === 'medio' ? '⭐⭐' : '⭐⭐⭐';
    const rotulo = ROTULOS_NIVEL[nivel];
    if (trabalho) {
      botao.innerHTML = `<span class="nivel__estrelas" aria-hidden="true">${info.icone}</span> Plantão ${rotulo}`;
    } else {
      botao.innerHTML = `<span class="nivel__estrelas" aria-hidden="true">${estrelas}</span> Passeio ${rotulo}`;
    }
  }
  const botaoLivre = $('convite-passeio-livre');
  if (botaoLivre) botaoLivre.hidden = trabalho;
}

function atualizarBotaoBuzina() {
  const info = obterVeiculo(estadoJogo.veiculo || veiculoAtual);
  const botao = $('buzina');
  const icone = $('buzina-icone');
  if (!botao || !icone) return;
  icone.textContent = info.sirene ? '🚨' : '📯';
  botao.setAttribute('aria-label', info.sirene ? 'Ligar sirene' : 'Buzinar');
}

function selecionarVeiculo(id, { falar = true } = {}) {
  if (!ehVeiculoValido(id) || !veiculoDisponivel(id, direcaoAtual())) return;
  veiculoAtual = salvarVeiculo(id, window.localStorage);
  atualizarVeiculosNoConvite();
  if (falar && faseDaTela === 'convite') {
    const fala = FALAS_VEICULOS.cartao[veiculoAtual];
    if (fala) {
      $('texto-convite-fala').textContent = fala;
      $('texto-convite-fala').hidden = false;
      preparar().then(() => {
        if (faseDaTela === 'convite') falarSequencia([fala]);
      });
    }
  }
}

/** Escolhe a cor do carro da família (seletor do convite) e diz o nome dela. */
function selecionarCorDaFamilia(id, { falar = true } = {}) {
  if (!ehCorDaFamiliaValida(id)) return;
  corDaFamiliaAtual = salvarCorDaFamilia(id, window.localStorage);
  atualizarVeiculosNoConvite();
  if (falar && faseDaTela === 'convite') {
    const fala = obterCorDaFamilia(corDaFamiliaAtual).fala;
    $('texto-convite-fala').textContent = fala;
    $('texto-convite-fala').hidden = false;
    preparar().then(() => {
      if (faseDaTela === 'convite') falarSequencia([fala]);
    });
  }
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

function mostrarTextoNarrado(texto, { autoLimpar = true } = {}) {
  ultimoTextoNarrado = texto;
  $('retorno').textContent = texto;
  $('roteiro-fala').textContent = texto;
  $('roteiro').hidden = !modoAcompanhado() || !texto;
  clearTimeout(temporizadorRetorno);
  if (autoLimpar && texto) {
    temporizadorRetorno = setTimeout(() => {
      if ($('retorno').textContent === texto) $('retorno').textContent = '';
    }, 4500);
  }
  atualizarBotaoRepetir();
}

function limparTextoNarrado() {
  clearTimeout(temporizadorRetorno);
  temporizadorRetorno = null;
  ultimoTextoNarrado = '';
  $('retorno').textContent = '';
  $('roteiro-fala').textContent = '';
  $('roteiro').hidden = true;
  atualizarBotaoRepetir();
}

function narrarSequencia(falas) {
  const validas = falas.filter(Boolean);
  if (!validas.length) return Promise.resolve([]);
  const geracao = geracaoDoPasseio;
  const pagina = geracaoDaPagina;
  return falarSequencia(validas, {
    aoComecar: (_indice, item) => {
      if (geracao !== geracaoDoPasseio || pagina !== geracaoDaPagina) return;
      mostrarTextoNarrado(item.texto);
    },
  });
}

/**
 * Contagem das estrelas (seção 1.4, Etapa C5). O carro pega uma estrela a cada 0,5–0,6 s,
 * menos do que a voz leva para dizer “Duas!”, e cada `narrarSequencia` corta a anterior: o
 * Rael ouvia números pela metade. Aqui cada lote espera o anterior terminar. As falas que
 * chegam enquanto a contagem fala (o acerto e o pedido seguinte, junto com o último número)
 * entram na mesma fila, depois dela. Pausa ou saída do passeio descartam o que falta.
 */
let filaDaContagem = [];
let contagemFalando = false;

function narrarContagem(falas) {
  filaDaContagem.push(...falas);
  if (contagemFalando) return;
  contagemFalando = true;
  const geracao = geracaoDoPasseio;
  const seguir = () => {
    if (geracao !== geracaoDoPasseio || faseDaTela !== 'passeio' || !filaDaContagem.length) {
      filaDaContagem = [];
      contagemFalando = false;
      return;
    }
    const lote = filaDaContagem.splice(0);
    narrarSequencia(lote).then(seguir, seguir);
  };
  seguir();
}

/** Fala de pedido da missão com o que ela precisa saber do estado (balão no carro, brincadeira). */
function falaDaMissaoAgora(missao) {
  return falaDaMissao(missao, {
    baloesNoCarro: estadoJogo.baloesNoCarro,
    itens: estadoJogo.itens,
    passageiro: estadoJogo.passageiro,
    brincadeira: estadoJogo.brincadeira,
    proximoBloco: estadoJogo.brincadeira?.proximo || estadoJogo.blocos?.proximo || 1,
    socorro: estadoJogo.socorro,
    veiculo: estadoJogo.veiculo,
    indiceMissao: estadoJogo.indiceMissao,
    carro: estadoJogo.carro,
  });
}

function abrirConsultorio(bicho = 'coelho', dodoi = 'galo') {
  const dialogo = $('consultorio');
  const info = DODOIS[dodoi] || DODOIS.galo;
  const tipoBicho = BICHOS[bicho] ? bicho : 'coelho';
  const pac = $('consultorio-paciente');
  const img = $('consultorio-bicho');
  if (img) img.src = `/figuras/${tipoBicho}.svg`;
  if (pac) {
    pac.dataset.bicho = tipoBicho;
    pac.className = `consultorio__paciente consultorio__dodoi--${info.id}`;
  }
  const pergunta = $('consultorio-pergunta');
  if (pergunta) pergunta.textContent = info.perguntaCartao;
  for (const botao of dialogo?.querySelectorAll('.consultorio__opcao') || []) {
    botao.classList.remove('consultorio__opcao--dica');
  }
  if (dialogo && !dialogo.open) {
    if (typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
  }
  // O foco vai para a pergunta, não para uma resposta: o Espaço da buzina (ou o Enter)
  // ainda apertado na chegada ao hospital não pode escolher “Curativo” sozinho.
  pergunta?.focus({ preventScroll: true });
}

/** Reabre o consultório da missão atual (depois da pausa ou de um fechamento inesperado). */
function reabrirConsultorioDaMissao() {
  const mCons = missaoAtualDe(estadoJogo);
  abrirConsultorio(mCons?.bicho || 'coelho', mCons?.dodoi || 'galo');
  // `abrirConsultorio` limpa a dica: se ela já tinha saído, volta a aparecer.
  if (estadoJogo.socorro?.dicaEmitida) {
    destacarDicaConsultorio(DODOIS[mCons?.dodoi]?.cuidado);
  }
}

function fecharConsultorio() {
  const dialogo = $('consultorio');
  cuidadoPendente = null;
  if (!dialogo) return;
  for (const botao of dialogo.querySelectorAll('.consultorio__opcao')) {
    botao.classList.remove('consultorio__opcao--dica');
  }
  if (dialogo.open) {
    fechamentoDoConsultorioPedido = true;
    if (typeof dialogo.close === 'function') dialogo.close();
    else dialogo.removeAttribute('open');
  }
}

function destacarDicaConsultorio(cuidado) {
  const dialogo = $('consultorio');
  if (!dialogo) return;
  for (const botao of dialogo.querySelectorAll('.consultorio__opcao')) {
    botao.classList.toggle('consultorio__opcao--dica', botao.dataset.cuidado === cuidado);
  }
}

/** Abre o drive-thru com as três casquinhas (`opcoes`: ids de `SABORES`). */
function abrirSorveteria(opcoes = [], pedido = null) {
  const dialogo = $('sorveteria');
  if (!dialogo) return;
  const botoes = [...dialogo.querySelectorAll('.sorveteria__opcao')];
  botoes.forEach((botao, i) => {
    const sabor = obterSabor(opcoes[i]);
    botao.hidden = !sabor;
    if (!sabor) return;
    botao.dataset.sorvete = sabor.id;
    botao.style.setProperty('--sabor', sabor.css);
    botao.setAttribute('aria-label', `Sorvete ${sabor.nome}`);
    botao.querySelector('.sorveteria__nome').textContent = sabor.nome;
    botao.classList.remove('consultorio__opcao--dica');
  });
  const pergunta = $('sorveteria-pergunta');
  if (pergunta) pergunta.textContent = pedido ? falaPedidoDoSorvete(pedido) : 'Escolhe o sorvete';
  if (!dialogo.open) {
    if (typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
  }
  // Como no consultório: o foco vai para a pergunta, para o Espaço ainda apertado não escolher.
  pergunta?.focus({ preventScroll: true });
}

function fecharSorveteria() {
  const dialogo = $('sorveteria');
  sorvetePendente = null;
  if (!dialogo?.open) return;
  fechamentoDaSorveteriaPedido = true;
  if (typeof dialogo.close === 'function') dialogo.close();
  else dialogo.removeAttribute('open');
}

function destacarDicaSorvete(pedido) {
  for (const botao of $('sorveteria')?.querySelectorAll('.sorveteria__opcao') || []) {
    botao.classList.toggle('consultorio__opcao--dica', botao.dataset.sorvete === pedido);
  }
}

function escolhendoSorvete(estado = estadoJogo) {
  const m = missaoAtualDe(estado);
  return m?.tipo === 'sorveteria' && m.fase === 'escolhendo' ? m : null;
}

/** Reabre o drive-thru da missão atual (depois da pausa ou de um fechamento inesperado). */
function reabrirSorveteriaDaMissao() {
  const m = escolhendoSorvete();
  if (!m) return;
  abrirSorveteria(m.opcoes, m.pedido);
  if (m.dicaEmitida) destacarDicaSorvete(m.pedido);
}

function repetirMissaoAtual() {
  if ($('repetir').disabled) return;
  if (estadoJogo.acao) {
    const lembrete = FALAS_LEMBRETE_ACAO[estadoJogo.acao.acao];
    if (lembrete) narrarSequencia([lembrete]);
    return;
  }
  if (estadoJogo.socorro?.fase === 'consulta') {
    const missaoAtual = missaoAtualDe(estadoJogo);
    const fala = falaPerguntaConsultorio(missaoAtual?.bicho, missaoAtual?.dodoi);
    if (fala) narrarSequencia([fala]);
    return;
  }
  if (estadoJogo.socorro?.fase === 'entregando') {
    narrarSequencia(['Chegamos no hospital!']);
    return;
  }
  const sorvete = escolhendoSorvete();
  if (sorvete) {
    narrarSequencia([falaPedidoDoSorvete(sorvete.pedido)]);
    return;
  }
  const missao = missaoAtualDe(estadoJogo);
  // Na festa do modo Parque do Dino a próxima brincadeira ainda não foi sorteada: repete a última fala.
  const naFesta = estadoJogo.intervaloParque?.fase === 'festa';
  const texto = missao && !naFesta ? falaDaMissaoAgora(missao) : ultimoTextoNarrado;
  if (!texto) return;
  narrarSequencia([texto]);
}

function criarIconeFigura(src) {
  const img = document.createElement('img');
  img.className = 'icone-figura';
  img.src = src;
  img.alt = '';
  img.width = 34;
  img.height = 34;
  return img;
}

function criarIconeCasa(numero) {
  const caixaCasa = document.createElement('span');
  caixaCasa.className = 'icone-casa';
  const img = document.createElement('img');
  img.src = '/figuras/casa.svg';
  img.alt = '';
  img.width = 34;
  img.height = 34;
  const num = document.createElement('strong');
  num.className = 'icone-casa__numero';
  num.textContent = String(numero);
  caixaCasa.append(img, num);
  return caixaCasa;
}

function criarIconeBalao(cor) {
  const bolha = document.createElement('span');
  bolha.className = `icone-balao icone-balao--${cor}`;
  return bolha;
}

function preencherIconeDaMissao(iconeEl, missao) {
  iconeEl.innerHTML = '';
  const def = tipoDaMissao(missao?.tipo);
  if (!def) {
    iconeEl.textContent = '🚗';
    return;
  }
  if (def.iconeTipo === 'balao') {
    iconeEl.appendChild(criarIconeBalao(missao.cor));
  } else if (def.iconeTipo === 'casa') {
    iconeEl.appendChild(criarIconeCasa(missao.numero));
  } else if (def.iconeTipo === 'levar') {
    if (missao?.item && missao.item !== 'balao') {
      const fig = criarIconeFigura(`/figuras/${def.icone(missao)}`);
      if (missao?.numero) iconeEl.append(fig, criarIconeCasa(missao.numero));
      else iconeEl.appendChild(fig);
    } else {
      iconeEl.append(criarIconeBalao(missao.cor), criarIconeCasa(missao.numero));
    }
  } else if (missao?.tipo === 'passageiro' && estadoJogo.passageiro) {
    const figDestino = INFO_LOJAS[estadoJogo.passageiro.destino]?.figura
      || missao.destino?.figura
      || 'pizza.svg';
    iconeEl.appendChild(criarIconeFigura(`/figuras/${figDestino}`));
  } else {
    iconeEl.appendChild(criarIconeFigura(`/figuras/${def.icone(missao)}`));
  }
}

function atualizarPainelDaMissao() {
  // O plantão do helicóptero termina no heliporto (os outros passeios, na garagem).
  const ultima = (estadoJogo.missoes || []).at(-1);
  const fimNoHeliporto = estadoJogo.concluido && ultima?.tipo === 'heliporto';
  const missao = fimNoHeliporto ? ultima : missaoAtualDe(estadoJogo);
  const iconeEl = $('missao-icone');
  const textoEl = $('missao-texto');
  const progressoEl = $('progresso-missoes');
  const canvasEl = $('cidade');

  preencherIconeDaMissao(iconeEl, missao);

  const titulo = estadoJogo.concluido
    ? (fimNoHeliporto ? textoDaMissao(ultima) : 'Garagem')
    : (estadoJogo.nivel === 'livre' ? 'Passeio livre' : textoDaMissao(missao));
  textoEl.textContent = titulo;

  progressoEl.innerHTML = '';
  const missoes = estadoJogo.missoes || [];
  // P19, Etapa C2: a ambulância atende “chamados” (“Cidade em 3D: Socorro, chamado 1 de 3”).
  const unidade = estadoJogo.modo === 'parque'
    ? 'brincadeira'
    : (estadoJogo.veiculo === 'ambulancia'
      ? 'chamado'
      : (ehVeiculoDeTrabalho(estadoJogo.veiculo) ? 'pedido' : 'missão'));
  const contagem = (estadoJogo.nivel !== 'livre' && missoes.length && !estadoJogo.concluido)
    ? `, ${unidade} ${Math.min(estadoJogo.indiceMissao + 1, missoes.length)} de ${missoes.length}`
    : '';
  canvasEl.setAttribute('aria-label', `Cidade em 3D: ${titulo}${contagem}`);
  if (estadoJogo.nivel === 'livre' || !missoes.length) {
    progressoEl.hidden = true;
    return;
  }
  progressoEl.hidden = false;
  missoes.forEach((_, indice) => {
    const item = document.createElement('li');
    item.className = 'passos__item';
    if (estadoJogo.concluido || indice < estadoJogo.indiceMissao) {
      item.classList.add('passos__item--feito');
    } else if (indice === estadoJogo.indiceMissao) {
      item.classList.add('passos__item--agora');
    }
    progressoEl.appendChild(item);
  });
}

function atualizarMedidor() {
  if (!medir || !renderizador) return;
  const est = renderizador.obterEstatisticas();
  const r = medidorDeQuadros.resumo();
  const nomeQualidade = est.qualidade === 'economica' ? 'econômica' : 'alta';
  $('medidor-dev').textContent = [
    `${est.qps} qps agora`,
    `média ${r.qpsMedio.toFixed(1)}`,
    `pior segundo ${r.piorQps.toFixed(1)}`,
    `quadro mais lento ${r.piorQuadroMs.toFixed(0)} ms`,
    `${r.segundos.toFixed(0)} s`,
    `1ª imagem ${primeiraImagemMs === null ? '…' : `${(primeiraImagemMs / 1000).toFixed(1)} s`}`,
    nomeQualidade,
    `${est.chamadas} chamadas`,
    `${est.triangulos} tri`,
  ].join(' · ');
}

/**
 * Tempo real de cada quadro do passeio (o `dt` do laço vem limitado a 50 ms): alimenta o
 * medidor e, nos primeiros 3 s, a decisão de passar para a qualidade econômica.
 */
function medirQuadro() {
  const agora = performance.now();
  const anterior = instanteDoUltimoQuadro;
  instanteDoUltimoQuadro = agora;
  if (anterior === null) return;
  // O segundo quadro só começa depois que o primeiro foi desenhado (shaders compilados).
  if (primeiraImagemMs === null) primeiraImagemMs = agora - instanteDoClique;
  const quadroMs = agora - anterior;
  medidorDeQuadros.registrar(quadroMs);
  if (qualidadeForcada) return;
  if (avaliadorDeQualidade.registrar(quadroMs) === 'economica') {
    qualidadeAtual = 'economica';
    renderizador?.definirQualidade('economica');
    if (cidade) definirQualidadeDaCidade(cidade, 'economica');
  }
}

function limparEntradas() {
  teclasSeguradas.length = 0;
  setaPonteiro = null;
  ponteiroAtivoId = null;
  toquePendente = null;
  toqueAlvoPendente = null;
  toqueFrentePendente = false;
  toqueTrasPendente = false;
  desatolarPendente = false;
  acaoToquePendente = false;
  acaoPonteiroAtivo = false;
  acaoTeclaSegurada = false;
  cuidadoPendente = null;
}

const ROTULOS_SETA_LIVRE = Object.freeze({
  cima: 'Acelerar',
  baixo: 'Frear ou dar ré',
  esquerda: 'Virar para a esquerda',
  direita: 'Virar para a direita',
});

const ROTULOS_SETA_TRILHO = Object.freeze({
  cima: 'Ir para cima',
  baixo: 'Ir para baixo',
  esquerda: 'Ir para a esquerda',
  direita: 'Ir para a direita',
});

function atualizarBotaoCamera() {
  const botao = $('trocar-camera');
  if (!botao) return;
  const mostrar = faseDaTela === 'passeio'
    && estadoJogo.direcao === 'livre'
    && vistaDev === 'jogo'
    && !estadoJogo.concluido;
  botao.hidden = !mostrar;
  if (!mostrar) return;
  const modo = sincronizador?.obterModoCamera?.() || 'atras';
  const alto = modo === 'alto';
  botao.setAttribute('aria-pressed', String(alto));
  botao.setAttribute('aria-label', alto ? 'Trocar para câmera de trás' : 'Trocar para vista do alto');
}

function alternarModoCamera() {
  if (faseDaTela !== 'passeio' || estadoJogo.direcao !== 'livre' || vistaDev !== 'jogo') return;
  const atual = sincronizador?.obterModoCamera?.() || 'atras';
  sincronizador?.definirModoCamera(atual === 'atras' ? 'alto' : 'atras');
  tocar('clique');
  atualizarBotaoCamera();
  sincronizador?.atualizar(estadoJogo, 0, {
    larguraTela: larguraPalco,
    alturaTela: alturaPalco,
    imediato: true,
  });
}

function atualizarBotoesSeta() {
  const emChegada = faseDaTela === 'chegada' || estadoJogo.concluido;
  const disponiveis = saidasDisponiveis(estadoJogo, mapaAtual);
  const setaAjuda = (!emChegada && estadoJogo.ajudaVisivel && estadoJogo.direcao !== 'livre')
    ? rotaAteAlvo(estadoJogo, mapaAtual)?.proximaSeta || null
    : null;
  const rotulos = estadoJogo.direcao === 'livre' ? ROTULOS_SETA_LIVRE : ROTULOS_SETA_TRILHO;

  for (const direcao of DIRECOES) {
    const botao = $(`seta-${direcao}`);
    const desabilitado = emChegada || !disponiveis[direcao];
    if (botao.disabled !== desabilitado) botao.disabled = desabilitado;
    if (botao.getAttribute('aria-label') !== rotulos[direcao]) {
      botao.setAttribute('aria-label', rotulos[direcao]);
    }
    botao.classList.toggle('botao--seta-ajuda', !desabilitado && direcao === setaAjuda);
    if (desabilitado && setaPonteiro === direcao) {
      setaPonteiro = null;
      ponteiroAtivoId = null;
    }
  }
  $('buzina').disabled = emChegada;
  $('pausar').disabled = emChegada;

  const botaoVoltarRua = $('voltar-rua');
  if (botaoVoltarRua) {
    const mostrarVoltar = faseDaTela === 'passeio'
      && !emChegada
      && estadoJogo.direcao === 'livre'
      && Boolean(estadoJogo.carro?.preso)
      && !estadoJogo.acao
      && !estadoJogo.carro?.encaixe
      && !estadoJogo.brincadeira?.ativo
      && !socorroTravaOCarro(estadoJogo);
    if (botaoVoltarRua.hidden === mostrarVoltar) botaoVoltarRua.hidden = !mostrarVoltar;
  }
  atualizarBotaoCamera();

  // “Pousar” (helicóptero): voando, perto de um H, sem ação da missão.
  const botaoPousar = $('pousar');
  if (botaoPousar) {
    const mostrarPousar = faseDaTela === 'passeio'
      && !emChegada
      && estadoJogo.carro?.fase === 'voando'
      && Boolean(estadoJogo.carro?.pousoPossivel)
      && !estadoJogo.acao;
    if (botaoPousar.hidden === mostrarPousar) botaoPousar.hidden = !mostrarPousar;
  }

  // “Baixar a ponte” só aparece com o carro parado na cabeceira, na missão da ponte.
  const mostrarBaixar = faseDaTela === 'passeio'
    && alavancaAtiva(estadoJogo, mapaAtual)
    && carroNaCabeceiraDaPonte(estadoJogo, mapaAtual);
  const botaoBaixar = $('baixar-ponte');
  if (botaoBaixar.hidden === mostrarBaixar) botaoBaixar.hidden = !mostrarBaixar;

  const botaoAcao = $('botao-acao');
  if (botaoAcao) {
    const acao = faseDaTela === 'passeio' && !emChegada ? estadoJogo.acao : null;
    if (botaoAcao.hidden === Boolean(acao)) botaoAcao.hidden = !acao;
    if (acao) {
      const cfg = BOTOES_ACAO[acao.acao] || BOTOES_ACAO.agua;
      $('acao-icone').textContent = cfg.icone;
      $('acao-rotulo').textContent = cfg.label;
      botaoAcao.setAttribute('aria-label', cfg.ariaLabel);
      botaoAcao.setAttribute('aria-keyshortcuts', 'Space Enter');
      botaoAcao.classList.toggle('botao--acao-lembrete', Boolean(acao.lembrado));
    }
  }

  atualizarBotoesDeBlocos(emChegada);
}

/**
 * Números grandes dos blocos: na vez do dino (missão dos pulos, carro estacionado), só os
 * blocos do passeio (1-2-3 ou 1 a 5); no Passeio livre, os cinco, com o carro parado no parque.
 */
function atualizarBotoesDeBlocos(emChegada) {
  const tocaveis = !emChegada && faseDaTela === 'passeio' && blocosTocaveis(estadoJogo, mapaAtual);
  const missao = missaoAtualDe(estadoJogo);
  const brincadeira = estadoJogo.brincadeira || {
    nome: missao?.brincadeira || 'pulos',
    ativo: Boolean(estadoJogo.blocos?.ativo),
    quantidade: tipoDaMissao(missao?.tipo)?.estacionaNoParque ? (missao.quantidade || 3) : 5,
    proximo: estadoJogo.blocos?.proximo || 1,
    pulo: estadoJogo.blocos?.pulo || null,
  };
  const defBrincadeira = obterBrincadeira(brincadeira.nome || 'pulos');
  const botoes = defBrincadeira ? defBrincadeira.botoes(brincadeira) : [];
  const idsVisiveis = new Set(botoes.map(b => b.id));
  const ativo = Boolean(brincadeira.ativo);

  const grupo = $('blocos-botoes');
  const usarBlocos = tocaveis && (brincadeira.nome === 'pulos' || brincadeira.nome === 'musica');
  if (grupo.hidden === usarBlocos) grupo.hidden = !usarBlocos;
  const grupoBrincadeira = $('brincadeira-botoes');
  const botoesExtra = tocaveis && !usarBlocos && ativo ? botoes : [];
  if (grupoBrincadeira) {
    if (botoesExtra.length === 0) {
      grupoBrincadeira.hidden = true;
    } else {
      const assinatura = `${brincadeira.nome}:${botoesExtra.map(b => b.id).join(',')}`;
      if (grupoBrincadeira.dataset.assinatura !== assinatura) {
        grupoBrincadeira.dataset.assinatura = assinatura;
        grupoBrincadeira.innerHTML = '';
        for (const item of botoesExtra) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `botao botao--brincadeira${item.classe ? ` ${item.classe}` : ''}`;
          btn.dataset.alvo = item.id;
          btn.setAttribute('aria-label', item.rotulo || item.id);
          if (item.figura) {
            const img = document.createElement('img');
            img.src = `/figuras/${item.figura}`;
            img.alt = '';
            img.width = 56;
            img.height = 56;
            btn.appendChild(img);
          } else if (item.icone) {
            const ic = document.createElement('span');
            ic.setAttribute('aria-hidden', 'true');
            ic.style.fontSize = '2.2rem';
            ic.textContent = item.icone;
            btn.appendChild(ic);
          }
          if (item.tecla) {
            const tec = document.createElement('span');
            tec.className = 'botao__tecla';
            tec.setAttribute('aria-hidden', 'true');
            tec.textContent = item.tecla;
            btn.appendChild(tec);
          }
          btn.addEventListener('click', () => {
            if (faseDaTela !== 'passeio') return;
            sincronizador?.pularSobrevoo();
            toqueAlvoPendente = item.id;
            focarPalco();
          });
          grupoBrincadeira.appendChild(btn);
        }
      }
      const ocupada = Boolean(defBrincadeira?.ocupada?.(brincadeira));
      for (const btn of grupoBrincadeira.querySelectorAll('[data-alvo]')) {
        const spec = botoesExtra.find(b => b.id === btn.dataset.alvo);
        btn.disabled = Boolean(spec?.desabilitado || ocupada);
        const ajuda = Boolean(estadoJogo.ajudaVisivel) && !ocupada && Boolean(spec?.ajuda);
        btn.classList.toggle('botao--brincadeira-ajuda', ajuda);
      }
      grupoBrincadeira.hidden = false;
    }
  }
  // As setas somem só na vez do dino; no Passeio livre elas continuam (dá para ir embora).
  // No modo Parque do Dino as setas nunca aparecem (nem na festa e na caminhada entre brincadeiras).
  $('palco').classList.toggle('palco--pulos', (tocaveis && ativo) || estadoJogo.modo === 'parque');
  const ocupada = Boolean(defBrincadeira?.ocupada?.(brincadeira));
  for (const botao of grupo.querySelectorAll('[data-bloco]')) {
    const numero = Number(botao.dataset.bloco);
    const visivel = usarBlocos && idsVisiveis.has(`bloco-${numero}`);
    if (botao.hidden === visivel) botao.hidden = !visivel;
    botao.disabled = usarBlocos && ocupada;
    const ajuda = usarBlocos && ativo && !ocupada && Boolean(estadoJogo.ajudaVisivel)
      && !brincadeira.pulo && numero === brincadeira.proximo;
    botao.classList.toggle('botao--bloco-ajuda', ajuda);
  }
}

/** Toque num bloco (clique 3D, número da tela ou tecla 1 a 5). */
function tocarNoBloco(numero) {
  if (faseDaTela !== 'passeio') return;
  sincronizador?.pularSobrevoo();
  toqueAlvoPendente = `bloco-${numero}`;
}

/** Fala um lembrete de ponte/portão no máximo a cada 5 s (a criança pode insistir na seta). */
function lembrarBloqueio(texto) {
  const agora = performance.now();
  if (!texto || agora - ultimoLembreteBloqueio < INTERVALO_LEMBRETE_MS) return null;
  ultimoLembreteBloqueio = agora;
  return texto;
}

function buzinar() {
  if (faseDaTela !== 'passeio') return;
  sincronizador?.pularSobrevoo();
  const info = obterVeiculo(estadoJogo.veiculo || 'carro');
  tocar(info.som);
  if (info.sirene) {
    sirenePendente = true;
  } else {
    sincronizador?.dispararPulo();
  }
}

function mostrarFim() {
  if (faseDaTela !== 'chegada') return;
  faseDaTela = 'fim';
  renderizador?.parar();
  limparTextoNarrado();
  $('tela-pausa').hidden = true;
  definirInerteDaCena(false);
  $('texto-fim').textContent = estadoJogo.modo === 'parque'
    ? 'Tchau, dino! Até a próxima!'
    : (ehVeiculoQueVoa(estadoJogo.veiculo)
      ? FALAS_VEICULOS.heliportoNoFim
      : (ehVeiculoDeTrabalho(estadoJogo.veiculo)
        ? FALAS_VEICULOS.garagemPlantao
        : (estadoJogo.veiculo === 'familia' ? FALAS_VEICULOS.garagemDaFamilia : FALA_FIM_PADRAO)));

  const figurinha = $('figurinha');
  const id = premioDoPasseio?.figurinha;
  figurinha.hidden = !id;
  if (id) {
    figurinha.src = caminhoDaFigura(id);
    figurinha.alt = `Figurinha nova: ${figura(id)?.nome || id}`;
  }

  // Conquistas novas: cartão logo abaixo do texto e a voz conta (tocar no cartão repete).
  const geracao = geracaoDoPasseio;
  const pagina = geracaoDaPagina;
  const dizer = itens => {
    if (geracao !== geracaoDoPasseio || pagina !== geracaoDaPagina || faseDaTela !== 'fim') return;
    falarSequencia(itens);
  };
  const falasDasConquistas = anunciarConquistas(premioDoPasseio?.conquistasNovas || [], {
    depoisDe: $('texto-fim'),
    dizer,
  });

  mostrarTela('fim');
  $('de-novo').focus({ preventScroll: true });
  if (falasDasConquistas.length) dizer(falasDasConquistas);
}

/** O que o passeio deixa para as conquistas (seção 2.8): somas e conjuntos, nada de tempo. */
function feitosDoPasseio(estado) {
  const feitos = estado.feitos || {};
  const veiculos = Array.isArray(feitos.veiculos) && feitos.veiculos.length
    ? [...feitos.veiculos]
    : (ehVeiculoDeTrabalho(estado.veiculo) ? [estado.veiculo] : []);
  return {
    baloes: Number(feitos.baloes) || 0,
    casas: Array.isArray(feitos.casas) ? [...feitos.casas] : [],
    ponte: Boolean(feitos.ponte),
    portao: Boolean(feitos.portao),
    pulos: Boolean(feitos.pulos),
    incendios: Number(feitos.incendios) || 0,
    bandidos: Number(feitos.bandidos) || 0,
    obras: Number(feitos.obras) || 0,
    buracos: Number(feitos.buracos) || 0,
    abastecidos: Number(feitos.abastecidos) || 0,
    veiculos,
    lojas: Array.isArray(feitos.lojas) ? [...feitos.lojas] : [],
    entregas: Number(feitos.entregas) || 0,
    passageiros: Number(feitos.passageiros) || 0,
    estrelas: Number(feitos.estrelas) || 0,
    lavagens: Number(feitos.lavagens) || 0,
    dinoBrincadeiras: Number(feitos.dinoBrincadeiras) || 0,
    lanches: Number(feitos.lanches) || 0,
    esconde: Number(feitos.esconde) || 0,
    ninhos: Number(feitos.ninhos) || 0,
    musicas: Number(feitos.musicas) || 0,
    pacientes: Number(feitos.pacientes) || 0,
    consultas: Number(feitos.consultas) || 0,
    tanquesCheios: Number(feitos.tanquesCheios) || 0,
    sacolas: Number(feitos.sacolas) || 0,
    vagas: Array.isArray(feitos.vagas) ? [...feitos.vagas] : [],
    amiguinhos: Number(feitos.amiguinhos) || 0,
    vovo: Number(feitos.vovo) || 0,
    sorvetes: Number(feitos.sorvetes) || 0,
    resgates: Number(feitos.resgates) || 0,
    incendiosDoAlto: Number(feitos.incendiosDoAlto) || 0,
    entregasNoAr: Number(feitos.entregasNoAr) || 0,
    holofotes: Number(feitos.holofotes) || 0,
    argolas: Number(feitos.argolas) || 0,
    fotos: Array.isArray(feitos.fotos) ? [...feitos.fotos] : [],
  };
}

function iniciarFimModoParque(falas = ['Tchau, dino! Até a próxima!']) {
  if (rodadaRegistrada || faseDaTela !== 'passeio') return;
  rodadaRegistrada = true;
  faseDaTela = 'chegada';
  limparEntradas();
  atualizarBotoesSeta();
  atualizarPainelDaMissao();
  tocar('vitoria');
  lancarConfete();

  premioDoPasseio = estadoJogo.nivel !== 'livre'
    ? registrarRodada('passeio-na-cidade', { feitos: feitosDoPasseio(estadoJogo) })
    : null;

  const geracao = geracaoDoPasseio;
  const espera = new Promise(resolve => setTimeout(resolve, 1600));
  const falaFinal = narrarSequencia(falas.filter(Boolean)).catch(() => {});

  Promise.all([espera, falaFinal]).then(() => {
    if (geracao !== geracaoDoPasseio || faseDaTela !== 'chegada') return;
    mostrarFim();
  });
}

function iniciarChegadaNaGaragem(missao) {
  if (rodadaRegistrada || faseDaTela !== 'passeio') return;
  rodadaRegistrada = true;
  faseDaTela = 'chegada';
  limparEntradas();
  atualizarBotoesSeta();
  atualizarPainelDaMissao();
  sincronizador?.pularSobrevoo();
  if (missao?.tipo !== 'heliporto') sincronizador?.dispararEntradaGaragem();
  tocar('vitoria');
  lancarConfete();

  // Só ao chegar na garagem, e nunca no Passeio livre.
  premioDoPasseio = estadoJogo.nivel !== 'livre'
    ? registrarRodada('passeio-na-cidade', { feitos: feitosDoPasseio(estadoJogo) })
    : null;

  // A rodada já está guardada: sair da página e voltar (bfcache) não pode
  // cancelar o fim, então aqui só a geração do passeio conta.
  const geracao = geracaoDoPasseio;
  const espera = new Promise(resolve => setTimeout(resolve, 2000));
  const falaFinal = narrarSequencia([
    falaDeAcerto(missao, null, { veiculo: estadoJogo.veiculo }),
  ]).catch(() => {});

  Promise.all([espera, falaFinal]).then(() => {
    if (geracao !== geracaoDoPasseio || faseDaTela !== 'chegada') return;
    mostrarFim();
  });
}

const REACOES = Object.freeze({
  semRua: (_evento, ctx) => {
    tocar('clique');
    sincronizador?.dispararSemRua();
    if (!avisouSemRua) {
      avisouSemRua = true;
      ctx.falas.push(FALAS_FIXAS.semRua);
    }
  },
  alvoErrado: (evento, ctx) => {
    tocar('erro');
    sincronizador?.dispararAlvoErrado(evento.alvo);
    ctx.falas.push(falaDeErro(evento.missao, evento.alvo));
  },
  chegouNoParque: (evento, ctx) => {
    ctx.atualizouPainel = true;
    tocar('mola');
    ctx.falas.push(falaDaMissaoAgora(evento.missao));
  },
  puloComecou: () => {
    tocar('mola');
  },
  puloCerto: (evento, ctx) => {
    tocar('pop');
    sincronizador?.dispararPousoNoBloco(evento.numero);
    ctx.falas.push(falaDoPulo(evento.numero));
  },
  puloErrado: (evento, ctx) => {
    tocar('erro');
    sincronizador?.dispararDinoNao();
    ctx.falas.push(falaDePuloErrado(evento.numero, evento.esperado));
  },
  pulosCompletos: () => {
    tocar('acerto');
  },
  alvoCerto: (evento, ctx) => {
    ctx.atualizouPainel = true;
    if (evento.alvo?.tipo === 'balao') {
      tocar('pop');
      sincronizador?.dispararPegarBalao(evento.alvo.cor);
    } else if (evento.alvo?.tipo === 'casa') {
      tocar('mola');
      sincronizador?.dispararChegouCasa(evento.alvo.numero);
    } else if (evento.alvo?.tipo === 'chave') {
      tocar('acerto');
    } else if (evento.missao?.tipo === 'socorro') {
      tocar('acerto');
    } else if (evento.missao?.tipo === 'incendio') {
      tocar('acerto');
    } else if (evento.missao?.tipo === 'levar' && evento.missao?.item === 'bolo') {
      tocar('acerto');
    }
    if (!tipoDaMissao(evento.missao?.tipo)?.noDeChegada) {
      if (evento.missao?.tipo !== 'bandido') {
        ctx.falas.push(falaDeAcerto(evento.missao, evento.alvo, { veiculo: estadoJogo.veiculo }));
      }
      if (evento.missao?.tipo === 'incendio') {
        ctx.falas.push('Obrigado, bombeiros!');
      }
      const proxima = missaoAtualDe(estadoJogo);
      // Na primeira parte do “levar” a própria fala já diz para onde ir; no bandido, bandidoPego já falou.
      // No modo Parque do Dino a próxima brincadeira ainda não existe: o pedido sai em brincadeiraAnunciada.
      if (proxima && !evento.parcial && evento.missao?.tipo !== 'bandido' && !estadoJogo.intervaloParque) {
        ctx.falas.push(falaDaMissaoAgora(proxima));
      }
    }
  },
  esperandoSinal: (_evento, ctx) => {
    if (estadoJogo.direcao === 'livre') ctx.contagem = true;
    ctx.falas.push(FALAS_SEMAFORO.espera);
  },
  contagemSinal: (evento, ctx) => {
    if (estadoJogo.direcao === 'livre') ctx.contagem = true;
    ctx.falas.push(FALAS_SEMAFORO.contagem[evento.numero - 1]);
  },
  sinalVerde: (_evento, ctx) => {
    if (estadoJogo.direcao === 'livre') ctx.contagem = true;
    ctx.falas.push(FALAS_SEMAFORO.verde);
  },
  elogioSemaforo: (_evento, ctx) => {
    ctx.contagem = true;
    ctx.falas.push('Muito bem! Você parou no sinal vermelho!');
  },
  colisaoMacia: () => {
    const agora = performance.now();
    if (agora - ultimoSomBoing >= 350) {
      ultimoSomBoing = agora;
      tocar('boing');
    }
    sincronizador?.dispararBoing();
  },
  avisoBatidas: (_evento, ctx) => {
    ctx.contagem = true;
    ctx.falas.push('Opa! Vamos pela rua.');
  },
  meioFio: () => {
    tocar('meioFio');
  },
  ficouPreso: (_evento, ctx) => {
    ctx.contagem = true;
    ctx.falas.push('Ficou preso? Aperta o botão azul para voltar para a rua!');
  },
  voltouParaRua: () => {
    tocar('mola');
  },
  // --- Helicóptero (P20, Fase E) ---
  decolou: (_evento, ctx) => {
    tocar('mola');
    if (falaDoVooLiberada('decolou', 20)) ctx.falas.push('Decolando! Segura a seta para cima para voar.');
  },
  pousoDisponivel: (evento, ctx) => {
    if (estadoJogo.acao) return;
    // A voz só chama para pousar no H que a missão pede (o hospital do gatinho, o heliporto no
    // fim); passando por outro H, o botão aparece e o H brilha, sem fala.
    const missaoVoo = missaoAtualDe(estadoJogo);
    const hDaMissao = tipoDaMissao(missaoVoo?.tipo)?.helipontoAlvo?.(missaoVoo, estadoJogo) ?? null;
    if (missaoVoo && hDaMissao !== evento.heliponto) return;
    if (falaDoVooLiberada(`pouso-${evento.heliponto}`, 15)) {
      tocar('pop');
      ctx.falas.push(`Chegamos ${nomeDoHelipontoComDe(evento.heliponto)}! Aperta Espaço para pousar no H!`);
    }
  },
  pousando: () => {
    tocar('clique');
  },
  pousou: (evento, ctx) => {
    tocar('clanc');
    if (estadoJogo.concluido) return;
    // Pousou onde a missão pedia: a fala de acerto da missão já conta o que aconteceu.
    if (ctx.eventos?.some(e => e.tipo === 'missaoCumprida')) return;
    ctx.falas.push(`Pousou ${nomeDoHelipontoComEm(evento.heliponto)}!`);
  },
  semHelipontoPerto: (_evento, ctx) => {
    tocar('clique');
    if (falaDoVooLiberada('semH', 8)) ctx.falas.push('Para pousar, voa até um H!');
  },
  bordaDaCidade: (_evento, ctx) => {
    if (falaDoVooLiberada('borda', 10)) ctx.falas.push('Aqui é o fim da cidade! Vira para voltar.');
  },
  alturaDoVoo: (evento, ctx) => {
    tocar('pop');
    ctx.falas.push({ baixo: 'Voando baixinho!', medio: 'Altura do meio!', alto: 'Lá no alto!' }[evento.banda] || '');
  },
  ponteLevantada: (evento, ctx) => {
    if (evento.motivo === 'seta') {
      tocar('clique');
      sincronizador?.dispararSemRua();
    }
    const missao = missaoAtualDe(estadoJogo);
    // No Passeio livre a ponte também pode estar levantada (a alavanca sobe e desce).
    if (missao?.tipo === 'ponte' || estadoJogo.nivel === 'livre') {
      ctx.falas.push(lembrarBloqueio(falaDaMissao({ tipo: 'ponte' })));
    }
  },
  portaoTrancado: (evento, ctx) => {
    tocar('clique');
    if (evento.motivo === 'seta') sincronizador?.dispararSemRua();
    ctx.falas.push(lembrarBloqueio(falaDaMissao({ tipo: 'chave' })));
  },
  toqueSemEfeito: evento => {
    tocar('clique');
    if (evento.alvo === 'bloco') sincronizador?.dispararDinoNao();
    else sincronizador?.dispararAlavancaSemEfeito();
  },
  ponteBaixando: (_evento, ctx) => {
    tocar('mola');
    ctx.atualizouPainel = true;
  },
  ponteSubindo: (_evento, ctx) => {
    tocar('mola');
    ctx.atualizouPainel = true;
  },
  portaoAbrindo: (_evento, ctx) => {
    tocar('mola');
    ctx.atualizouPainel = true;
  },
  ponteBaixou: () => {
    tocar('clanc');
  },
  ponteSubiu: () => {
    tocar('clanc');
  },
  portaoAbriu: () => {
    tocar('clanc');
  },
  inatividade: (evento, ctx) => {
    ctx.falas.push(falaDaMissaoAgora(evento.missao));
    if (estadoJogo.direcao === 'livre' && !vezDoDino(estadoJogo)) {
      ctx.falas.push(FALA_AJUDA_LIVRE);
    }
  },
  lugarSorteado: evento => {
    registrarLugarNoHistorico(evento.missaoTipo, evento.lugarId);
  },
  acaoPedida: (evento, ctx) => {
    ctx.atualizouPainel = true;
    const falas = {
      agua: 'Chegamos! Aperta o botão da água!',
      cimento: evento.missao?.tipo === 'obra'
        ? 'Chegamos na obra! Aperta o botão do cimento!'
        : 'Achamos o buraco! Aperta o botão do cimento!',
      combustivel: 'Achamos o carro! Aperta o botão para abastecer!',
      maca: 'Chegamos! Aperta o botão da maca!',
      cesta: 'Achamos o gatinho! Aperta o botão da cesta!',
      balde: 'Em cima do fogo! Aperta o botão da água!',
      gancho: 'Em cima da caixa! Aperta o botão do gancho!',
      soltar: FALAS_ENTREGA.chegou,
      foto: FALAS_FOTO.pronto,
      gasolina: 'Chegamos no posto! Aperta o botão para encher o tanque!',
      sacolas: `O porta-malas abriu! Aperta o botão para pôr ${sacolasPorExtenso(evento.missao?.numero || 1).toLowerCase()}!`,
    };
    ctx.falas.push(falas[evento.acao] || FALAS_LEMBRETE_ACAO[evento.acao]);
  },
  acaoPasso: (evento, ctx) => {
    if (evento.acao === 'agua') {
      tocar('jato');
      if (evento.passo === 1) ctx.falas.push('Mais água!');
      else if (evento.passo === 2) ctx.falas.push('Está quase apagando!');
    } else if (evento.acao === 'cimento') {
      tocar('despejo');
      if (missaoAtualDe(estadoJogo)?.tipo !== 'obra') {
        if (evento.passo === 1) ctx.falas.push('Mais cimento!');
        else if (evento.passo === 2) ctx.falas.push('Quase tapado!');
      }
    } else if (evento.acao === 'combustivel') {
      tocar('mola');
      if (evento.passo === 1) ctx.falas.push('Enchendo!');
      else if (evento.passo === 2) ctx.falas.push('Quase cheio!');
    } else if (evento.acao === 'gasolina') {
      tocar(evento.passo === 3 ? 'despejo' : 'mola');
      const fala = FALAS_PASSO_GASOLINA[evento.passo - 1];
      if (fala) ctx.falas.push(fala);
    } else if (evento.acao === 'sacolas') {
      tocar('pop');
      const palavra = CONTAGEM_FEMININA[evento.passo - 1];
      if (palavra) ctx.falas.push(`${palavra}!`);
    } else if (evento.acao === 'maca') {
      const nomeBicho = BICHOS[missaoAtualDe(estadoJogo)?.bicho]?.nome || 'bichinho';
      if (evento.passo === 1) {
        tocar('mola');
        ctx.falas.push('A maca está descendo!');
      } else if (evento.passo === 2) {
        tocar('pop');
        ctx.falas.push(`Sobe, ${nomeBicho}!`);
      } else if (evento.passo === 3) {
        tocar('mola');
      }
    } else if (evento.acao === 'cesta') {
      if (evento.passo === 1) {
        tocar('mola');
        ctx.falas.push('A cesta está descendo!');
      } else if (evento.passo === 2) {
        tocar('pop');
        ctx.falas.push('Pula, gatinho!');
      } else if (evento.passo === 3) {
        tocar('mola');
        ctx.falas.push('Sobe, cesta!');
      }
    } else if (evento.acao === 'balde') {
      tocar('jato');
      if (evento.passo === 1) ctx.falas.push('Água!');
      else if (evento.passo === 2) ctx.falas.push('Está quase apagando!');
    } else if (evento.acao === 'gancho') {
      if (evento.passo === 1) {
        tocar('mola');
        ctx.falas.push('O gancho está descendo!');
      } else if (evento.passo === 2) {
        tocar('clanc');
        ctx.falas.push('Prendeu a caixa!');
      } else if (evento.passo === 3) {
        tocar('mola');
        ctx.falas.push('Sobe!');
      }
    } else if (evento.acao === 'soltar') {
      tocar('mola');
    } else if (evento.acao === 'foto') {
      tocar('clique');
      dispararFlashDaFoto();
    }
  },
  obraSubiu: (evento, ctx) => {
    if (evento.etapa === 1) ctx.falas.push('Subiu o primeiro andar!');
    else if (evento.etapa === 2) ctx.falas.push('Subiu mais um andar!');
    else if (evento.etapa >= 3) {
      tocar('vitoria');
      lancarConfete();
    }
  },
  acaoLembrete: (evento, ctx) => {
    ctx.falas.push(FALAS_LEMBRETE_ACAO[evento.acao]);
  },
  acaoConcluida: () => {},
  pacienteNaMaca: () => {},
  gatinhoNaCesta: (_evento, ctx) => {
    ctx.atualizouPainel = true;
    tocar('vitoria');
    ctx.falas.push(FALAS_RESGATE.pegou);
  },
  baldeCheio: (_evento, ctx) => {
    ctx.atualizouPainel = true;
    tocar('pop');
    ctx.falas.push(FALAS_BALDE.cheio);
  },
  caixaNoGancho: (evento, ctx) => {
    ctx.atualizouPainel = true;
    ctx.falas.push(FALAS_ENTREGA.pegou(evento.destino || {}));
  },
  moitaVazia: (_evento, ctx) => {
    tocar('clique');
    ctx.falas.push(FALAS_HOLOFOTE.vazia);
  },
  guaxinimAchado: (_evento, ctx) => {
    ctx.atualizouPainel = true;
    tocar('pop');
    ctx.falas.push(FALAS_HOLOFOTE.achou);
  },
  policiaVindo: () => {
    tocar('sirenePolicia');
  },
  voltaComALuz: (_evento, ctx) => {
    ctx.falas.push(FALAS_HOLOFOTE.volta);
  },
  argolaPassou: (evento, ctx) => {
    ctx.atualizouPainel = true;
    tocar('pop');
    ctx.contagem = true;
    ctx.falas.push(FALAS_ARGOLAS.conta(evento.numero));
  },
  viraParaOMarco: (evento, ctx) => {
    ctx.falas.push(FALAS_FOTO.vira(evento.marco));
  },
  pareAquiNoAr: (_evento, ctx) => {
    ctx.falas.push(FALAS_RESGATE.pareAqui);
  },
  pacienteNaAmbulancia: (evento, ctx) => {
    ctx.atualizouPainel = true;
    const nomeBicho = BICHOS[evento.bicho]?.nome || 'bichinho';
    ctx.falas.push(`O ${nomeBicho} está na ambulância. Agora, para o hospital!`);
  },
  chegouNoHospital: (_evento, ctx) => {
    ctx.falas.push('Chegamos no hospital!');
  },
  pacienteEntrou: () => {},
  sorvetePedido: (evento, ctx) => {
    if (!evento.repetida) {
      tocar('mola');
      abrirSorveteria(evento.opcoes, evento.pedido);
    }
    ctx.falas.push(falaPedidoDoSorvete(evento.pedido));
  },
  sorveteErrado: (evento, ctx) => {
    ctx.falas.push(falaErroDoSorvete(evento.tocado, evento.pedido));
  },
  sorveteDica: (evento, ctx) => {
    destacarDicaSorvete(evento.pedido);
    ctx.falas.push(falaDicaDoSorvete(evento.pedido));
  },
  sorveteCerto: () => {
    tocar('acerto');
    fecharSorveteria();
    focarPalco();
  },
  amiguinhoEntrou: () => {
    tocar('pop');
  },
  amiguinhosNaEscola: () => {
    tocar('vitoria');
  },
  vovoEntrou: () => {
    tocar('pop');
  },
  vovoEmCasa: () => {
    tocar('vitoria');
  },
  consultaPedida: (evento, ctx) => {
    if (!evento.repetida) abrirConsultorio(evento.bicho, evento.dodoi);
    ctx.falas.push(falaPerguntaConsultorio(evento.bicho, evento.dodoi));
  },
  consultaErrada: (evento, ctx) => {
    ctx.falas.push(falaErroConsultorio(evento.tocado));
  },
  consultaDica: (evento, ctx) => {
    destacarDicaConsultorio(evento.cuidado);
    ctx.falas.push(falaDicaConsultorio(evento.dodoi));
  },
  consultaCerta: (evento, ctx) => {
    tocar('acerto');
    fecharConsultorio();
    focarPalco();
    ctx.falas.push(falaAcertoConsultorio(evento.dodoi));
    // A entrega termina 2,3 s depois do acerto, e a fala “ficou bom” + o próximo chamado
    // cortava esta no meio (“Isso! O termômetro mede a febre. Agora ele…”). Pela fila da
    // contagem, as falas que chegam enquanto esta fala entram depois dela.
    ctx.contagem = true;
  },
  pacienteCurado: evento => {
    sincronizador?.dispararPacienteCurado(evento.bicho, evento.cuidado || 'curativo');
  },
  carroAbastecido: () => {
    tocar('buzina');
    setTimeout(() => tocar('buzina'), 260);
  },
  bandidoCorreu: (_evento, ctx) => {
    ctx.falas.push('Não me pega!');
  },
  bandidoEsperou: (_evento, ctx) => {
    ctx.falas.push('Ei, polícia! Estou aqui!');
  },
  bandidoCansou: (_evento, ctx) => {
    ctx.falas.push('Ufa! Cansei de correr!');
  },
  bandidoEncurralado: (_evento, ctx) => {
    ctx.falas.push('Ih, rua sem saída!');
  },
  bandidoPego: (_evento, ctx) => {
    ctx.atualizouPainel = true;
    tocar('pop');
    ctx.falas.push('Pegou o guaxinim!');
    ctx.falas.push('Tá bom, tá bom! Eu devolvo o bolo!');
    const proxima = missaoAtualDe(estadoJogo);
    if (proxima) ctx.falas.push(falaDaMissaoAgora(proxima));
  },
  itemNoCarro: evento => {
    tocar('pop');
    sincronizador?.dispararPegarItem(evento.item, evento.lojaId);
  },
  itemEntregue: evento => {
    if (evento.item && evento.casa) {
      sincronizador?.dispararEntregarItem(evento.item, evento.casa);
    }
  },
  passageiroEntrou: evento => {
    tocar('mola');
    sincronizador?.dispararPassageiroEntrou(evento.bicho, evento.pontoId);
  },
  passageiroDesceu: evento => {
    tocar('acerto');
    sincronizador?.dispararPassageiroDesceu(evento.bicho, evento.lojaId);
  },
  estrelaPega: (evento, ctx) => {
    tocar('pop', { fator: 1 + ((evento.numero || 1) - 1) * 0.14 });
    sincronizador?.dispararEstrelaPega(evento.x, evento.z);
    const palavra = CONTAGEM_FEMININA[(evento.numero || 1) - 1];
    if (palavra) ctx.falas.push(`${palavra}!`);
    ctx.contagem = true;
  },
  estrelasSaiuAntes: (_evento, ctx) => {
    ctx.falas.push('Ainda tem estrelas!');
  },
  carroSujou: (evento, ctx) => {
    tocar('splash');
    sincronizador?.dispararRespingoLama(evento.x, evento.z);
    if (estadoJogo.nivel === 'livre') {
      ctx.falas.push('Ih! O carro ficou sujo de lama!');
    }
  },
  lavandoComecou: () => {
    tocar('escovas');
  },
  carroLavado: (_evento, ctx) => {
    tocar('acerto');
    sincronizador?.dispararBrilhoCarro();
    if (estadoJogo.nivel === 'livre') {
      ctx.falas.push('Que carro limpinho e brilhante!');
    }
  },
  mostrarAjuda: (evento, ctx) => {
    // Nos blocos não há trilha: a ajuda é o bloco certo brilhando, e a voz repete o pedido.
    const nosBlocos = Boolean(tipoDaMissao(evento.missao?.tipo)?.estacionaNoParque)
      && Boolean(estadoJogo.brincadeira?.ativo ?? estadoJogo.blocos?.ativo);
    if (!nosBlocos) {
      ctx.falas.push(estadoJogo.direcao === 'livre' ? FALA_AJUDA_LIVRE : FALAS_FIXAS.ajuda);
    }
    if (evento.motivo === 'inatividade' || nosBlocos) {
      ctx.falas.push(falaDaMissaoAgora(evento.missao));
    }
  },
  brincadeiraAnunciada: (evento, ctx) => {
    ctx.atualizouPainel = true;
    ctx.falas.push(falaDaMissaoAgora(evento.missao));
  },
  brincadeiraComecou: (_evento, ctx) => {
    ctx.atualizouPainel = true;
  },
  brincadeiraPasso: (evento, ctx) => {
    if (evento.nome === 'lanche') {
      if (evento.certo) {
        tocar('pop');
        ctx.falas.push(falaFrutaCerta(evento.numero));
      } else {
        tocar('erro');
        ctx.falas.push(falaFrutaErrada(evento.fruta, evento.frutaPedida));
      }
    } else if (evento.nome === 'esconde') {
      if (evento.certo) {
        tocar('acerto');
        ctx.falas.push(falaEscondeCerto(evento.lugar));
        // Emendado no “Achou!” (uma fala nova cortaria a anterior): a próxima rodada começa já.
        if (evento.ultima === false) ctx.falas.push(obterBrincadeira('esconde').falaPedido());
      } else {
        tocar('pop');
        ctx.falas.push(falaEscondeErrado(evento.surpresa));
      }
    } else if (evento.nome === 'ninho') {
      if (evento.certo) {
        tocar('pop');
        ctx.falas.push(falaNinhoCerto(evento.cor));
        if (evento.proximoOvo) ctx.falas.push(falaNinhoPedido(evento.proximoOvo));
        // Último ovo: “Os ovos vão chocar… Nasceram os filhotes!” enquanto eles tremem e abrem.
        else ctx.falas.push(obterBrincadeira('ninho').falaFim());
      } else {
        tocar('erro');
        ctx.falas.push(falaNinhoErrado(evento.outraCor, evento.cor));
      }
    } else if (evento.nome === 'musica') {
      if (evento.certo) {
        tocar('acerto');
        ctx.falas.push(falaMusicaCerta());
      } else {
        tocar('erro');
        ctx.falas.push(falaMusicaErrada());
      }
    }
  },
  musicaNota: evento => {
    const n = Number(evento.bloco);
    if (n >= 1 && n <= 5) {
      tocar(`nota${n}`);
      sincronizador?.dispararOndaDeSom(n);
    }
  },
  lancheMastigando: () => {
    tocar('mola');
  },
  ovosChocando: () => {
    tocar('mola');
  },
  brincadeiraConcluida: evento => {
    if (evento.nome === 'lanche' || evento.nome === 'ninho' || evento.nome === 'musica') {
      tocar('acerto');
    }
  },
  passeioConcluido: (evento, ctx) => {
    ctx.atualizouPainel = true;
    ctx.parar = true;
    if (evento.modo === 'parque') {
      iniciarFimModoParque([...ctx.falas, 'Tchau, dino! Até a próxima!']);
    } else {
      // O helicóptero termina pousado no heliporto (sem entrar na garagem).
      iniciarChegadaNaGaragem({ tipo: ehVeiculoQueVoa(estadoJogo.veiculo) ? 'heliporto' : 'garagem' });
    }
  },
});

function processarEventos(eventos) {
  if (!eventos.length) return;
  const ctx = { falas: [], atualizouPainel: false, parar: false, contagem: false, eventos };

  for (const evento of eventos) {
    REACOES[evento.tipo]?.(evento, ctx);
    if (ctx.parar) return;
  }

  if (ctx.atualizouPainel) atualizarPainelDaMissao();
  const falas = ctx.falas.filter(Boolean);
  if (!falas.length) return;
  if (ctx.contagem || contagemFalando || estadoJogo.direcao === 'livre') narrarContagem(falas);
  else narrarSequencia(falas);
}

/** O veículo do Rael para o trânsito: onde está e um raio que cobre a lataria. */
/** Clarão branco rápido quando o helicóptero tira a foto da cidade (E5). */
function dispararFlashDaFoto() {
  const el = $('flash-foto');
  if (!el) return;
  el.classList.remove('flash-foto--ativo');
  void el.offsetWidth;
  el.classList.add('flash-foto--ativo');
}

/** Espaço ou botão “Pousar”: perto de um H pousa; pousado, lembra de decolar. */
function pedirPouso() {
  const fase = estadoJogo.carro?.fase;
  if (fase === 'pousado') {
    if (falaDoVooLiberada('decolar', 8)) narrarSequencia(['Aperta a seta para cima para voar!']).catch(() => {});
    return;
  }
  if (fase === 'voando') pousarPendente = true;
}

/** Fala do voo que não repete antes de `segundos` (decolar, pousar, borda da cidade…). */
function falaDoVooLiberada(tipo, segundos) {
  const agora = performance.now();
  if (agora - (ultimasFalasDoVoo.get(tipo) ?? -1e9) < segundos * 1000) return false;
  ultimasFalasDoVoo.set(tipo, agora);
  return true;
}

const NOMES_DOS_HELIPONTOS = Object.freeze({
  heliporto: ['no heliporto', 'ao heliporto'],
  hospital: ['no hospital', 'ao hospital'],
  predioAlto: ['no prédio mais alto', 'ao prédio mais alto'],
  quartel: ['no quartel dos bombeiros', 'ao quartel dos bombeiros'],
  parque: ['no Parque do Dino', 'ao Parque do Dino'],
});
function nomeDoHelipontoComEm(id) {
  return NOMES_DOS_HELIPONTOS[id]?.[0] || 'no H';
}
function nomeDoHelipontoComDe(id) {
  return NOMES_DOS_HELIPONTOS[id]?.[1] || 'ao H';
}

function raelParaOTransito() {
  const carro = estadoJogo.carro;
  if (!Number.isFinite(carro?.x) || !Number.isFinite(carro?.z)) return null;
  // O helicóptero no ar não atrapalha o trânsito (pousado no heliporto, também não: fica fora da rua).
  if (carro.fase) return null;
  const info = obterVeiculo(estadoJogo.veiculo || 'carro');
  const escala = Math.max(1, ((info?.frente || 1.56) + (info?.traseira || 1.56)) / 3.12);
  return { x: carro.x, z: carro.z, raio: RAIO_CARRO * escala };
}

const MARCOS_NO_MINIMAPA = Object.freeze(Object.entries(MARCOS).map(([area, m]) => Object.freeze({
  x: m.x,
  z: m.z,
  cor: AREAS.find(a => a.id === area)?.cor || '#ffffff',
})));
let tempoDoMinimapa = 0;

/** Minimapa da cidade grande (C7): redesenha a cada quadro, só na direção livre. */
function atualizarMinimapa(dt) {
  const tela = $('minimapa');
  if (!tela) return;
  const visivel = minimapaVisivel({ mapa: mapaAtual, direcao: estadoJogo.direcao, fase: faseDaTela })
    && !sincronizador?.estaEmSobrevoo?.();
  if (tela.hidden === visivel) tela.hidden = !visivel;
  if (!visivel) return;
  tempoDoMinimapa += dt;
  const ctx = tela.getContext('2d');
  if (!ctx) return;
  const carro = estadoJogo.carro;
  const bloqueado = estadoJogo.concluido || estadoJogo.brincadeira?.ativo;
  const alvo = bloqueado ? null : alvoAtualDe(estadoJogo, mapaAtual);
  const rota = bloqueado ? null : rotaAteAlvo(estadoJogo, mapaAtual);
  desenharMinimapa(ctx, {
    lado: tela.width,
    mapa: mapaAtual,
    carro: { x: carro.x, z: carro.z, rumo: carro.rumo },
    alvo: alvo ? (alvo.parada || alvo) : null,
    rota: rota?.pontos || null,
    marcos: MARCOS_NO_MINIMAPA,
    tempo: tempoDoMinimapa,
  });
}

function aoQuadro(dt = 0) {
  if (parado) {
    sincronizador?.atualizar(estadoJogo, 0, {
      larguraTela: larguraPalco,
      alturaTela: alturaPalco,
      tempoFixo: tempoDev,
      imediato: true,
    });
    atualizarPistaDoFogo();
    atualizarMedidor();
    return;
  }

  if (faseDaTela === 'passeio') {
    medirQuadro();
    const setaSegurada = setaPonteiro || teclasSeguradas.at(-1) || null;
    const tocou = toqueAlvoPendente;
    const sirene = sirenePendente;
    const acaoToque = acaoToquePendente;
    const acaoSegurando = acaoPonteiroAtivo || acaoTeclaSegurada;
    const cuidado = cuidadoPendente;
    const sorvete = sorvetePendente;
    const direcaoLivre = estadoJogo.direcao === 'livre'
      ? {
          frente: teclasSeguradas.includes('cima') || setaPonteiro === 'cima',
          tras: teclasSeguradas.includes('baixo') || setaPonteiro === 'baixo',
          esquerda: teclasSeguradas.includes('esquerda') || setaPonteiro === 'esquerda',
          direita: teclasSeguradas.includes('direita') || setaPonteiro === 'direita',
          toqueFrente: toqueFrentePendente,
          toqueTras: toqueTrasPendente,
          desatolar: desatolarPendente,
        }
      : null;
    const voo = { pousar: pousarPendente, subir: subirPendente, descer: descerPendente };
    const entrada = toquePendente
      ? { seta: toquePendente, segurando: false, tocou, sirene, acaoToque, acaoSegurando, cuidado, sorvete, direcaoLivre, ...voo }
      : { seta: setaSegurada, segurando: Boolean(setaSegurada), tocou, sirene, acaoToque, acaoSegurando, cuidado, sorvete, direcaoLivre, ...voo };
    pousarPendente = false;
    subirPendente = false;
    descerPendente = false;
    toquePendente = null;
    toqueAlvoPendente = null;
    toqueFrentePendente = false;
    toqueTrasPendente = false;
    desatolarPendente = false;
    sirenePendente = false;
    acaoToquePendente = false;
    cuidadoPendente = null;
    sorvetePendente = null;

    if (entrada.seta || entrada.tocou || direcaoLivre?.frente || direcaoLivre?.tras || direcaoLivre?.esquerda || direcaoLivre?.direita) {
      sincronizador?.pularSobrevoo();
    }

    if (transito) {
      avancarTransito(transito, dt, {
        rael: raelParaOTransito(),
        obstaculos: obstaculosVivosDaMissao(estadoJogo.missoes?.[estadoJogo.indiceMissao]),
      });
      entrada.transito = obstaculosDoTransito(transito);
    }
    const { estado: proximoEstado, eventos } = avancarPasseio(estadoJogo, dt, entrada, mapaAtual);
    estadoJogo = proximoEstado;
    processarEventos(eventos);
    atualizarBotoesSeta();
  }

  sincronizador?.atualizar(estadoJogo, dt, {
    larguraTela: larguraPalco,
    alturaTela: alturaPalco,
  });
  atualizarTransito3D(transito3D, faseDaTela === 'passeio' ? transito : null);
  atualizarMinimapa(dt);
  atualizarPistaDoFogo();
  const cortina = $('cortina-esconde');
  if (cortina) cortina.style.opacity = String(estadoJogo.brincadeira?.escuro || 0);
  atualizarMedidor();
}

// Folgas da pista do fogo nas bordas da tela (px): em cima fica o cartão da missão e as falas;
// embaixo, a buzina e as setas.
const PISTA_FOGO_MARGEM = Object.freeze({ lados: 68, cima: 150, baixo: 120 });
let ultimaAssinaturaPista = '';

/**
 * Pista na borda da tela: no incêndio, mostra o fogo com fumaça; na direção livre, vale
 * para todas as missões (casa, balão, loja, hospital, guaxinim, etc.) quando o alvo está
 * fora da tela, e some quando o alvo entra em vista.
 */
function atualizarPistaDoFogo() {
  const pista = $('pista-fogo');
  if (!pista) return;
  const missao = faseDaTela === 'passeio' ? missaoAtualDe(estadoJogo) : null;
  const ehIncendio = missao?.tipo === 'incendio';
  const bloqueada = !missao
    || estadoJogo.concluido
    || Boolean(estadoJogo.acao)
    || Boolean(estadoJogo.brincadeira?.ativo)
    || socorroTravaOCarro(estadoJogo)
    || Boolean(tipoDaMissao(missao?.tipo)?.travaOCarro?.(missao, estadoJogo))
    || !sincronizador
    || sincronizador.estaEmSobrevoo();

  let alvo = null;
  if (!bloqueada) {
    if (ehIncendio) alvo = missao.lugar;
    else if (estadoJogo.direcao === 'livre') alvo = alvoAtualDe(estadoJogo, mapaAtual);
  }

  const posAlvo = alvo ? (alvo.parada || alvo) : null;
  const pxAlvo = posAlvo?.x;
  const pzAlvo = posAlvo?.z;
  const ponto = (Number.isFinite(pxAlvo) && Number.isFinite(pzAlvo))
    ? sincronizador.projetarNaTela(pxAlvo, ehIncendio ? 2.5 : 1.8, pzAlvo)
    : null;
  const largura = larguraPalco || 0;
  const altura = alturaPalco || 0;
  if (!ponto || !Number.isFinite(ponto.x) || !Number.isFinite(ponto.y) || !largura || !altura) {
    pista.hidden = true;
    return;
  }
  // Na tela, em pixels, com o meio da tela na origem e y para baixo.
  const meioX = largura / 2;
  const meioY = altura / 2;
  const px = ponto.x * meioX;
  const py = -ponto.y * meioY;
  const { lados, cima, baixo } = PISTA_FOGO_MARGEM;
  const limX = Math.max(1, meioX - lados);
  const limCima = Math.max(1, meioY - cima);
  const limBaixo = Math.max(1, meioY - baixo);
  const naTela = !ponto.atras && Math.abs(px) <= meioX - 20 && py >= -meioY + 20 && py <= meioY - 20;
  if (naTela) {
    pista.hidden = true;
    return;
  }

  pista.classList.toggle('pista-fogo--missao', !ehIncendio);
  const iconePista = $('pista-fogo-icone');
  if (iconePista) {
    const assinatura = ehIncendio
      ? 'incendio'
      : `${missao.tipo}:${missao.cor || ''}:${missao.numero || ''}:${missao.item || ''}:${missao.loja || ''}:${missao.bicho || ''}:${estadoJogo.passageiro?.destino || ''}:${Boolean(missao.aBordo)}:${(estadoJogo.baloesNoCarro || []).length}`;
    if (assinatura !== ultimaAssinaturaPista) {
      ultimaAssinaturaPista = assinatura;
      if (ehIncendio) {
        iconePista.innerHTML = '';
        const img = document.createElement('img');
        img.src = '/figuras/cidade/fogo.svg';
        img.alt = '';
        img.width = 40;
        img.height = 40;
        iconePista.appendChild(img);
      } else {
        preencherIconeDaMissao(iconePista, missao);
      }
    }
  }

  // Leva o ponto, pela reta que sai do meio da tela, até a borda da área livre.
  const escalaX = px === 0 ? Infinity : limX / Math.abs(px);
  const escalaY = py === 0 ? Infinity : (py < 0 ? limCima : limBaixo) / Math.abs(py);
  const k = Math.min(escalaX, escalaY, 1e6);
  const x = meioX + px * k;
  const y = meioY + py * k;
  pista.hidden = false;
  pista.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  $('pista-fogo-seta').style.transform = `rotate(${Math.atan2(py, px).toFixed(3)}rad)`;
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
    // Na chegada o passeio já acabou e a tela de fim não precisa de WebGL.
    if (faseDaTela === 'chegada') mostrarFim();
    else if (faseDaTela !== 'convite' && faseDaTela !== 'fim') mostrarErroWebGL();
  }, 3000);
}

function aoRestaurarContexto() {
  contextoPerdido = false;
  clearTimeout(temporizadorPerdaContexto);
  temporizadorPerdaContexto = null;
  if (faseDaTela === 'sem-webgl' && (rodadaRegistrada || estadoJogo.concluido)) {
    // O passeio terminou: em vez de devolver uma pausa sem saída, vai ao fim.
    $('tela-sem-webgl').hidden = true;
    faseDaTela = 'chegada';
    mostrarFim();
  } else if (faseDaTela === 'sem-webgl') {
    // A mensagem apareceu porque o contexto demorou a voltar. Ele voltou:
    // devolve o passeio pausado, para a criança tocar em Continuar.
    $('tela-sem-webgl').hidden = true;
    faseDaTela = 'passeio';
    pausar();
  } else if ((faseDaTela === 'passeio' || faseDaTela === 'chegada') && !parado) {
    renderizador?.iniciar(aoQuadro);
  }
}

async function garantirRenderizador() {
  await carregarFonte();
  if (!renderizador) {
    renderizador = criarRenderizador($('cidade'), {
      qualidade: qualidadeAtual,
      semWebGL: simularSemWebGL,
      aoPerderContexto,
      aoRestaurarContexto,
    });
    if (!renderizador) return null;
  }
  if (!cidade) {
    cidade = montarCidade(mapaAtual, {
      veiculo: estadoJogo.veiculo || veiculoAtual,
      corDaFamilia: estadoJogo.corDaFamilia || corDaFamiliaAtual,
      economica: qualidadeAtual === 'economica',
    });
    await aguardarFiguras();
    aplicarEstadoVisual(cidade, {
      sinal: sinalDev,
      ponte: ponteDev,
      portao: portaoDev,
      qualidade: qualidadeAtual,
    });
    renderizador.cena.add(cidade.raiz);
    if (mapaAtual.areas?.length) {
      transito3D = criarTransito3D();
      renderizador.cena.add(transito3D.raiz);
    }
    // Cidade grande (C5): troca as quadras longe pela versão simples antes de cada quadro.
    if (cidade.niveisDeDetalhe?.length && !detalheCheioDev) {
      renderizador.cena.onBeforeRender = (_r, _c, cam) => atualizarDetalheDaCidade(cidade, cam);
    }
    sincronizador = criarSincronizador({
      cidade,
      camera: renderizador.camera,
      posicionarSol: renderizador.posicionarSol,
      mapa: mapaAtual,
      cena: renderizador.cena,
      vista: vistaDev,
      reduzirMovimento,
      economica: qualidadeAtual === 'economica',
      alturaCameraSeguir: alturaCameraDev,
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
      sincronizador,
      obterEstado: () => estadoJogo,
      obterTransito: () => transito,
    };
  }
  return renderizador;
}

function focarPalco() {
  $('palco').focus({ preventScroll: true });
}

async function iniciarPasseio(nivel, { automatico = false, modo = 'passeio' } = {}) {
  if (faseDaTela !== 'convite' && faseDaTela !== 'fim') return;
  // Antes de montar o estado: a direção e o acelerador valem já nesta rodada.
  if (releConfiguracoes()) return;
  const geracao = ++geracaoDoPasseio;

  nivelAtual = nivel;
  modoAtual = modo;
  faseDaTela = 'passeio';
  estadoJogo = criarEstadoParaInicio(nivel, modo);
  transito = estadoJogo.direcao === 'livre' && !semTransitoDev
    ? criarTransito(mapaAtual, {
      semente: sementeDev ?? Math.floor(Math.random() * 1e9),
      longeDe: estadoJogo.carro,
    })
    : null;
  avisouSemRua = false;
  rodadaRegistrada = false;
  premioDoPasseio = null;
  medidorDeQuadros = criarMedidorDeQuadros();
  instanteDoUltimoQuadro = null;
  instanteDoClique = performance.now();
  primeiraImagemMs = null;
  geracaoEmPreparo = geracao;
  pausaPendente = false;
  largadaPendente = false;
  filaDaContagem = [];
  contagemFalando = false;
  limparEntradas();
  limparTextoNarrado();

  if (!automatico) tocar('clique');
  // O iOS só libera speechSynthesis dentro do gesto do usuário, antes de qualquer await.
  const preparacao = (!automatico && configuracoes.voz !== 'sem-fala')
    ? preparar()
    : Promise.resolve(diagnosticoDaFala());

  $('tela-pausa').hidden = true;
  $('tela-sem-webgl').hidden = true;
  definirInerteDaCena(false);
  atualizarPainelDaMissao();
  mostrarTela('passeio');
  $('medidor-dev').hidden = !medir;

  const instancia = await garantirRenderizador();
  if (geracaoEmPreparo === geracao) geracaoEmPreparo = -1;
  // Sem olhar a geração da página: se ela foi escondida e voltou do bfcache
  // durante a espera, a montagem ainda precisa acontecer (e a pausa também).
  if (geracao !== geracaoDoPasseio || faseDaTela !== 'passeio') return;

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
  if (estadoJogo.direcao === 'livre') {
    sincronizador?.definirModoCamera(cameraDev || 'atras');
  } else {
    sincronizador?.definirModoCamera('alto');
  }
  sincronizador?.reiniciar(estadoJogo, larguraPalco, alturaPalco);
  atualizarBotaoBuzina();
  atualizarBotoesSeta();
  atualizarPainelDaMissao();

  if (parado) {
    if (socorroDev?.modo === 'consulta') {
      const mCons = missaoAtualDe(estadoJogo);
      abrirConsultorio(mCons?.bicho || bichoDev || 'cachorro', mCons?.dodoi || dodoiDev || 'galo');
    } else {
      fecharConsultorio();
    }
    if (escolhendoSorvete()) reabrirSorveteriaDaMissao();
    else fecharSorveteria();
    if (socorroDev?.modo === 'curado') {
      const mCurado = missaoAtualDe(estadoJogo);
      const dodoiCurado = dodoiDev || mCurado?.dodoi;
      const cuidadoCurado = (dodoiCurado && DODOIS[dodoiCurado]?.cuidado) || 'curativo';
      sincronizador?.dispararPacienteCurado(mCurado?.bicho || bichoDev || 'coelho', cuidadoCurado, { imediato: true });
    }
    sincronizador?.atualizar(estadoJogo, 0, {
      larguraTela: larguraPalco,
      alturaTela: alturaPalco,
      tempoFixo: tempoDev,
      imediato: true,
    });
    await aguardarFiguras();
    instancia.desenharUmQuadro(aoQuadro);
    atualizarMedidor();
    document.documentElement.dataset.pronto = '1';
    return;
  }

  if (vistaDev === 'jogo' && estadoJogo.modo !== 'parque' && !brincadeiraDev && estadoJogo.direcao !== 'livre') {
    sincronizador?.iniciarSobrevoo();
  }

  if (document.hidden || pausaPendente) {
    pausar();
  } else {
    instancia.iniciar(aoQuadro);
    focarPalco();
  }

  const diagnostico = await preparacao;
  if (geracao !== geracaoDoPasseio) return;
  if (!diagnostico.sinteseDisponivel && !diagnostico.mudo && configuracoes.voz !== 'sem-fala') {
    $('aviso-voz').textContent = 'Um adulto pode ler as frases da tela.';
    $('aviso-voz').hidden = false;
  }
  if (!automatico) {
    // Pausado agora (aba escondida, tecla P)? A largada fica para o Continuar.
    largadaPendente = true;
    narrarLargadaSePuder();
  }
}

function narrarLargadaSePuder() {
  if (!largadaPendente || faseDaTela !== 'passeio' || document.hidden) return;
  largadaPendente = false;
  const missaoInicial = missaoAtualDe(estadoJogo);
  const largada = estadoJogo.modo === 'parque'
    ? 'Vamos brincar no parque do dino!'
    : ((ehVeiculoDeTrabalho(estadoJogo.veiculo) || estadoJogo.veiculo === 'familia')
      ? (FALAS_VEICULOS.largada[estadoJogo.veiculo] || FALAS_FIXAS.largada)
      : FALAS_FIXAS.largada);
  const falas = missaoInicial
    ? [largada, falaDaMissaoAgora(missaoInicial)]
    : [largada];
  if (estadoJogo.direcao === 'livre') narrarContagem(falas);
  else narrarSequencia(falas);
}

function pausar() {
  if (faseDaTela !== 'passeio') return;
  if (geracaoEmPreparo === geracaoDoPasseio) {
    // O palco ainda está sendo montado: a pausa entra assim que ele ficar pronto.
    pausaPendente = true;
    limparEntradas();
    filaDaContagem = [];
    contagemFalando = false;
    pararFala();
    return;
  }
  pausaPendente = false;
  faseDaTela = 'pausa';
  limparEntradas();
  filaDaContagem = [];
  contagemFalando = false;
  renderizador?.parar();
  pararFala();
  fecharConsultorio();
  fecharSorveteria();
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
  if (estadoJogo.socorro?.fase === 'consulta') reabrirConsultorioDaMissao();
  reabrirSorveteriaDaMissao();
  if (!parado) renderizador?.iniciar(aoQuadro);
  narrarLargadaSePuder();
}

function voltarAoConvite() {
  geracaoDoPasseio += 1;
  pausaPendente = false;
  largadaPendente = false;
  filaDaContagem = [];
  contagemFalando = false;
  clearTimeout(temporizadorPerdaContexto);
  temporizadorPerdaContexto = null;
  limparEntradas();
  renderizador?.parar();
  pararFala();
  fecharConsultorio();
  fecharSorveteria();
  limparTextoNarrado();
  faseDaTela = 'convite';
  $('tela-pausa').hidden = true;
  $('tela-sem-webgl').hidden = true;
  definirInerteDaCena(false);
  atualizarVeiculosNoConvite();
  destacarNivelRecomendado();
  montarFaixaDeConquistas();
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

/** Só repinta: o toque nos cartões é ligado uma vez, logo abaixo, e lê `conquistasDaFaixa`. */
function montarFaixaDeConquistas() {
  conquistasDaFaixa = conquistasDaAtividade('passeio-na-cidade');
  const lista = $('faixa-conquistas');
  if (!conquistasDaFaixa.length) {
    lista.hidden = true;
    return;
  }
  lista.innerHTML = conquistasDaFaixa.map(c => cartaoDaConquista(c, { compacta: true })).join('');
  lista.hidden = false;
}

ligarFalaDasConquistas($('faixa-conquistas'), () => conquistasDaFaixa, async itens => {
  const frase = itens.map(item => item.texto).join(' ');
  $('texto-convite-fala').textContent = frase;
  $('texto-convite-fala').hidden = false;
  await preparar();
  falarSequencia(itens);
});

const cartoesVeiculos = [...document.querySelectorAll('#lista-veiculos [data-veiculo]')];
cartoesVeiculos.forEach((cartao, indice) => {
  cartao.addEventListener('click', () => {
    selecionarVeiculo(cartao.dataset.veiculo, { falar: true });
  });
  cartao.addEventListener('keydown', evento => {
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowLeft') {
      evento.preventDefault();
      const delta = evento.key === 'ArrowRight' ? 1 : -1;
      const visiveis = cartoesVeiculos.filter(c => !c.hidden);
      const atual = Math.max(0, visiveis.indexOf(cartoesVeiculos[indice]));
      const proximo = visiveis[(atual + delta + visiveis.length) % visiveis.length];
      proximo?.focus();
    }
  });
});

// Seletor de cor do carro da família: clique, ou setas ← → (grupo de rádio).
const botoesDeCor = [...document.querySelectorAll('#cores-familia [data-cor]')];
botoesDeCor.forEach((botao, indice) => {
  botao.addEventListener('click', () => selecionarCorDaFamilia(botao.dataset.cor));
  botao.addEventListener('keydown', evento => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(evento.key)) return;
    evento.preventDefault();
    const delta = (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') ? 1 : -1;
    const proximo = botoesDeCor[(indice + delta + botoesDeCor.length) % botoesDeCor.length];
    selecionarCorDaFamilia(proximo.dataset.cor);
    proximo.focus();
  });
});

for (const id of BOTOES_DE_NIVEL) {
  $(id).addEventListener('click', evento => {
    iniciarPasseio(evento.currentTarget.dataset.nivel, { modo: 'passeio' });
  });
}
$('modo-parque')?.addEventListener('click', () => {
  iniciarPasseio(nivelAtual, { modo: 'parque' });
});
$('convite-passeio-livre')?.addEventListener('click', () => {
  iniciarPasseio('livre', { modo: 'passeio' });
});

/** Alvo 3D tocável sob o ponteiro (hoje só a alavanca), ou null. */
function alvoSobOPonteiro(evento) {
  if (!sincronizador || faseDaTela !== 'passeio') return null;
  const caixa = $('cidade').getBoundingClientRect();
  if (!caixa.width || !caixa.height) return null;
  const x = ((evento.clientX - caixa.left) / caixa.width) * 2 - 1;
  const y = -((evento.clientY - caixa.top) / caixa.height) * 2 + 1;
  return sincronizador.alvoNoPonto(x, y);
}

function limparDestaque() {
  $('cidade').style.cursor = '';
  sincronizador?.definirDestaque(null);
}

$('cidade').addEventListener('pointerdown', evento => {
  sincronizador?.pularSobrevoo();
  if (evento.pointerType === 'mouse' && evento.button !== 0) return;
  const alvo = alvoSobOPonteiro(evento);
  if (alvo) toqueAlvoPendente = alvo;
});

// Mão e brilho leve sobre o que dá para clicar (seção 2.9). Só enquanto funciona.
$('cidade').addEventListener('pointermove', evento => {
  if (evento.pointerType !== 'mouse') return;
  const alvo = alvoSobOPonteiro(evento);
  const br = estadoJogo.brincadeira;
  const defBr = br?.nome ? obterBrincadeira(br.nome) : null;
  const tocBr = br?.ativo && defBr ? new Set(defBr.tocaveis(br)) : null;
  const ativo = (alvo === 'alavanca' && alavancaAtiva(estadoJogo, mapaAtual))
    || (Boolean(alvo?.startsWith('bloco-')) && blocosTocaveis(estadoJogo, mapaAtual))
    || Boolean(alvo && tocBr?.has(alvo));
  $('cidade').style.cursor = ativo ? 'pointer' : '';
  sincronizador?.definirDestaque(ativo ? alvo : null);
});
$('cidade').addEventListener('pointerleave', limparDestaque);

$('baixar-ponte').addEventListener('click', () => {
  if (faseDaTela !== 'passeio') return;
  sincronizador?.pularSobrevoo();
  toqueAlvoPendente = 'alavanca';
  focarPalco();
});

for (const botao of $('blocos-botoes').querySelectorAll('[data-bloco]')) {
  botao.addEventListener('click', () => {
    tocarNoBloco(Number(botao.dataset.bloco));
    focarPalco();
  });
}

$('pausar').addEventListener('click', pausar);
$('continuar').addEventListener('click', continuar);
$('voltar-convite-pausa').addEventListener('click', voltarAoConvite);
$('tela-cheia').addEventListener('click', alternarTelaCheia);
$('trocar-camera')?.addEventListener('click', () => {
  alternarModoCamera();
  focarPalco();
});
$('pousar')?.addEventListener('click', () => {
  if (faseDaTela !== 'passeio') return;
  pedirPouso();
  focarPalco();
});
$('voltar-rua')?.addEventListener('click', () => {
  if (faseDaTela !== 'passeio') return;
  desatolarPendente = true;
  focarPalco();
});
$('repetir').addEventListener('click', repetirMissaoAtual);

$('consultorio')?.addEventListener('cancel', evento => evento.preventDefault());
// `closedby="none"` não vale em todo navegador (Safari, Chrome antigo, gesto de voltar do
// Android): se o diálogo fechar por fora no meio da consulta, o carro ficaria travado sem
// botões para responder. Então ele volta a abrir.
$('consultorio')?.addEventListener('close', () => {
  if (fechamentoDoConsultorioPedido) {
    fechamentoDoConsultorioPedido = false;
    return;
  }
  if (faseDaTela === 'passeio' && estadoJogo.socorro?.fase === 'consulta') reabrirConsultorioDaMissao();
});
$('sorveteria')?.addEventListener('cancel', evento => evento.preventDefault());
$('sorveteria')?.addEventListener('close', () => {
  if (fechamentoDaSorveteriaPedido) {
    fechamentoDaSorveteriaPedido = false;
    return;
  }
  if (faseDaTela === 'passeio') reabrirSorveteriaDaMissao();
});
for (const botao of $('sorveteria')?.querySelectorAll('.sorveteria__opcao') || []) {
  botao.addEventListener('click', () => {
    if (faseDaTela !== 'passeio') return;
    sorvetePendente = botao.dataset.sorvete || null;
  });
}
for (const botao of $('consultorio')?.querySelectorAll('.consultorio__opcao') || []) {
  botao.addEventListener('click', () => {
    if (faseDaTela !== 'passeio') return;
    cuidadoPendente = botao.dataset.cuidado || null;
  });
}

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
    sincronizador?.pularSobrevoo();
    try {
      botao.setPointerCapture(evento.pointerId);
    } catch {
      /* navegadores sem captura para este ponteiro seguem normalmente */
    }
    ponteiroAtivoId = evento.pointerId;
    setaPonteiro = direcao;
    toquePendente = direcao;
    if (direcao === 'cima') toqueFrentePendente = true;
    else if (direcao === 'baixo') toqueTrasPendente = true;
  });
  botao.addEventListener('pointerup', encerrarPonteiro);
  botao.addEventListener('pointercancel', encerrarPonteiro);
  botao.addEventListener('lostpointercapture', encerrarPonteiro);
  botao.addEventListener('click', evento => {
    if (evento.detail === 0 && faseDaTela === 'passeio' && !botao.disabled) {
      sincronizador?.pularSobrevoo();
      toquePendente = direcao;
    }
  });
}

$('buzina').addEventListener('click', buzinar);
const botaoAcaoEl = $('botao-acao');
if (botaoAcaoEl) {
  const soltarAcao = () => { acaoPonteiroAtivo = false; };
  botaoAcaoEl.addEventListener('pointerdown', evento => {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;
    if (faseDaTela !== 'passeio' || !estadoJogo.acao) return;
    evento.preventDefault();
    sincronizador?.pularSobrevoo();
    acaoPonteiroAtivo = true;
    acaoToquePendente = true;
  });
  botaoAcaoEl.addEventListener('pointerup', soltarAcao);
  botaoAcaoEl.addEventListener('pointercancel', soltarAcao);
  botaoAcaoEl.addEventListener('lostpointercapture', soltarAcao);
  botaoAcaoEl.addEventListener('click', evento => {
    if (evento.detail === 0 && faseDaTela === 'passeio' && estadoJogo.acao) {
      sincronizador?.pularSobrevoo();
      acaoToquePendente = true;
    }
  });
}
$('de-novo').addEventListener('click', () => iniciarPasseio(nivelAtual, { modo: modoAtual }));
$('trocar-passeio').addEventListener('click', voltarAoConvite);
$('passeio-livre').addEventListener('click', () => iniciarPasseio('livre', { modo: 'passeio' }));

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
  } else {
    conferirConfiguracoesForaDoPasseio();
  }
});

window.addEventListener('pagehide', () => {
  pausar();
  geracaoDaPagina += 1;
  pararFala();
});

window.addEventListener('pageshow', evento => {
  // Voltou do bfcache no meio da entrada na garagem: a rodada já foi guardada,
  // então leva direto ao fim (figurinha e conquistas novas).
  if (evento.persisted && faseDaTela === 'chegada') mostrarFim();
  // O adulto pode ter mudado a direção ou o acelerador na página de configurações.
  if (evento.persisted) conferirConfiguracoesForaDoPasseio();
});

// Configurações mudadas em outra aba (o evento só chega às outras abas).
window.addEventListener('storage', evento => {
  if (evento.key === null || evento.key === 'jogos-elis:descobertas') {
    conferirConfiguracoesForaDoPasseio();
  }
});

window.addEventListener('keydown', evento => {
  if (evento.target instanceof Element && evento.target.closest('input, select, textarea')) return;
  // Atalhos do navegador (⌘R, ⌘P, Ctrl+B…) seguem sendo do navegador.
  if (evento.metaKey || evento.ctrlKey || evento.altKey) return;
  const tecla = evento.key.toLowerCase();

  if (faseDaTela === 'passeio') {
    if ($('sorveteria')?.open) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
      } else if ((evento.code === 'Space' || evento.key === 'Enter') && evento.repeat) {
        evento.preventDefault();
      } else if (!evento.repeat && /^[123]$/.test(evento.key)) {
        evento.preventDefault();
        const botao = $('sorveteria').querySelectorAll('.sorveteria__opcao')[Number(evento.key) - 1];
        if (botao && !botao.hidden) sorvetePendente = botao.dataset.sorvete || null;
      } else if (tecla === 'r' && !evento.repeat && !$('repetir').disabled) {
        repetirMissaoAtual();
      } else if (tecla === 'p' && !evento.repeat) {
        pausar();
      }
      return;
    }
    if ($('consultorio')?.open) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
      } else if ((evento.code === 'Space' || evento.key === 'Enter') && evento.repeat) {
        // Espaço da buzina (ou Enter) seguro desde antes da consulta: não aperta uma resposta.
        evento.preventDefault();
      } else if (!evento.repeat && /^[123]$/.test(evento.key)) {
        evento.preventDefault();
        cuidadoPendente = CUIDADOS_TECLA[Number(evento.key) - 1] || null;
      } else if (tecla === 'r' && !evento.repeat && !$('repetir').disabled) {
        // O diálogo modal deixa o 🔊 e o ⏸ inertes: R e P continuam valendo pelo teclado.
        repetirMissaoAtual();
      } else if (tecla === 'p' && !evento.repeat) {
        pausar();
      }
      return;
    }
    const direcao = TECLA_PARA_DIRECAO[tecla];
    if (direcao || evento.code === 'Space') {
      evento.preventDefault();
    }
    if (direcao) {
      sincronizador?.pularSobrevoo();
      if (!evento.repeat) {
        const indice = teclasSeguradas.indexOf(direcao);
        if (indice >= 0) teclasSeguradas.splice(indice, 1);
        teclasSeguradas.push(direcao);
        toquePendente = direcao;
        if (direcao === 'cima') toqueFrentePendente = true;
        else if (direcao === 'baixo') toqueTrasPendente = true;
      }
    } else if (tecla === 'v' && !evento.repeat && estadoJogo.direcao === 'livre' && vistaDev === 'jogo') {
      evento.preventDefault();
      alternarModoCamera();
    } else if (estadoJogo.acao && (evento.code === 'Space' || tecla === 'enter')) {
      evento.preventDefault();
      if (!evento.repeat) {
        acaoTeclaSegurada = true;
        acaoToquePendente = true;
      }
    } else if (ehVeiculoQueVoa(estadoJogo.veiculo) && evento.code === 'Space') {
      // Helicóptero: Espaço pousa no H (perto de um); a buzina fica só no B.
      evento.preventDefault();
      if (!evento.repeat) pedirPouso();
    } else if (ehVeiculoQueVoa(estadoJogo.veiculo) && (tecla === 'q' || tecla === 'e') && !evento.repeat) {
      if (tecla === 'q') subirPendente = true;
      else descerPendente = true;
    } else if ((tecla === 'b' || evento.code === 'Space') && !evento.repeat) {
      buzinar();
    } else if (tecla === 'enter' && !evento.repeat && !$('baixar-ponte').hidden
      && document.activeElement !== $('baixar-ponte')) {
      // Quem joga só com o teclado baixa a ponte sem precisar do mouse.
      evento.preventDefault();
      $('baixar-ponte').click();
    } else if (tecla === 'enter' && !evento.repeat && !$('voltar-rua').hidden
      && document.activeElement !== $('voltar-rua')) {
      evento.preventDefault();
      $('voltar-rua').click();
    } else if (/^[1-6]$/.test(evento.key) && !evento.repeat) {
      // Teclas 1 a 6 = tocar no bloco ou alvo da brincadeira ativa no parque.
      if (blocosTocaveis(estadoJogo, mapaAtual)) {
        const br = estadoJogo.brincadeira;
        if (br?.nome && br.nome !== 'pulos' && br.nome !== 'musica') {
          const defBr = obterBrincadeira(br.nome);
          const alvo = defBr?.teclaParaAlvo?.(br, evento.key);
          if (alvo) {
            evento.preventDefault();
            sincronizador?.pularSobrevoo();
            toqueAlvoPendente = alvo;
          }
        } else if (/^[1-5]$/.test(evento.key)) {
          evento.preventDefault();
          tocarNoBloco(Number(evento.key));
        }
      }
    } else if (tecla === 'r' && !evento.repeat && !$('repetir').disabled) {
      repetirMissaoAtual();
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
  if (evento.code === 'Space' || evento.key.toLowerCase() === 'enter') {
    acaoTeclaSegurada = false;
  }
  const direcao = TECLA_PARA_DIRECAO[evento.key.toLowerCase()];
  if (!direcao) return;
  const indice = teclasSeguradas.indexOf(direcao);
  if (indice >= 0) teclasSeguradas.splice(indice, 1);
});

atualizarVeiculosNoConvite();
destacarNivelRecomendado();
montarFaixaDeConquistas();
atualizarBotaoTelaCheia();
atualizarBotaoRepetir();
mostrarTela('convite');

if (parado || nivelDev || veiculoDev || missaoDev || brincadeiraDev || modoDev || simularSemWebGL || vistaParam || mapaParam) {
  iniciarPasseio(nivelComAMissao(nivelDev || 'curto'), { automatico: true, modo: modoDev || 'passeio' });
}
