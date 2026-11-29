/**
 * missoes.js — catálogo de missões, sorteio de passeios e falas do Apêndice A
 * para o Passeio na Cidade.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { MAPA } from './mapa.js';

export const CORES_BALAO = Object.freeze(['vermelho', 'azul', 'amarelo', 'verde']);

export const NUMEROS_POR_EXTENSO = Object.freeze({
  1: 'um',
  2: 'dois',
  3: 'três',
  4: 'quatro',
  5: 'cinco',
});

export const CASAS_CURTO = Object.freeze([1, 2, 3]);
export const CASAS_COMPLETO = Object.freeze([1, 2, 3, 4, 5]);
/** Quantos blocos o dino pula em cada passeio (seção 2.5): 1-2-3 no curto, 1 a 5 nos outros. */
export const BLOCOS_POR_NIVEL = Object.freeze({ curto: 3, medio: 5, longo: 5 });

export const FALAS_FIXAS = Object.freeze({
  convite: 'Vamos passear na cidade! Escolha o passeio.',
  largada: 'Bi-bi! Vamos passear! Use as setas para dirigir.',
  ajuda: 'Siga as setinhas verdes!',
  semRua: 'Por aí não tem rua.',
});

function escolher(lista, sortear = Math.random) {
  const indice = Math.min(lista.length - 1, Math.max(0, Math.floor(sortear() * lista.length)));
  return lista[indice];
}

/** Devolve o número por extenso para a fala (1 a 5). */
export function numeroPorExtenso(numero) {
  return NUMEROS_POR_EXTENSO[numero] || String(numero);
}

function embaralhar(lista, sortear = Math.random) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.max(0, Math.floor(sortear() * (i + 1))));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function tirar(lista, sortear) {
  const escolhido = escolher(lista, sortear);
  lista.splice(lista.indexOf(escolhido), 1);
  return escolhido;
}

/**
 * Monta um passeio para o nível pedido (seção 2.5).
 * - curto: balão → casa → pulos (1-2-3) → garagem, ponte abaixada, portão aberto.
 * - médio: balão → casa → ponte → pulos (1 a 5) → garagem, ponte levantada.
 * - longo: [balão, casa, balão para a casa] sorteados → chave → ponte → portão → pulos
 *   (1 a 5) → garagem, ponte levantada e portão trancado. A chave fica por último na cidade
 *   porque a fala dela é “Achou a chave! Agora vamos até o portão.” e o caminho até o portão
 *   passa pela ponte.
 * Nunca repete cor de balão nem número de casa no mesmo passeio. Distrações (balões de
 * outra cor): curto 0, médio 1, longo 2. O Passeio livre não tem missões.
 */
export function montarPasseio(nivel = 'curto', sortear = Math.random) {
  if (nivel === 'livre') {
    return {
      nivel: 'livre',
      missoes: [],
      baloesVisiveis: [...CORES_BALAO],
      ponteBaixa: true,
      portaoAberto: true,
    };
  }

  const longo = nivel === 'longo';
  const coresLivres = [...CORES_BALAO];
  const numerosLivres = [...(nivel === 'curto' ? CASAS_CURTO : CASAS_COMPLETO)];

  const balao = { tipo: 'balao', cor: tirar(coresLivres, sortear) };
  const casa = { tipo: 'casa', numero: tirar(numerosLivres, sortear) };
  let daCidade = [balao, casa];
  const coresDasMissoes = [balao.cor];
  if (longo) {
    const presente = {
      tipo: 'balaoParaCasa',
      cor: tirar(coresLivres, sortear),
      numero: tirar(numerosLivres, sortear),
    };
    coresDasMissoes.push(presente.cor);
    daCidade = [...embaralhar([balao, casa, presente], sortear), { tipo: 'chave' }];
  }

  const quantidadeDistracoes = longo ? 2 : nivel === 'medio' ? 1 : 0;
  const distracoes = [];
  for (let i = 0; i < quantidadeDistracoes && coresLivres.length > 0; i += 1) {
    distracoes.push(tirar(coresLivres, sortear));
  }

  const ponteBaixa = nivel === 'curto';
  const portaoAberto = !longo;
  const missoes = [
    ...daCidade,
    ...(ponteBaixa ? [] : [{ tipo: 'ponte' }]),
    ...(portaoAberto ? [] : [{ tipo: 'portao' }]),
    { tipo: 'pulos', quantidade: BLOCOS_POR_NIVEL[nivel] ?? BLOCOS_POR_NIVEL.medio },
    { tipo: 'garagem' },
  ];

  return {
    nivel,
    missoes,
    baloesVisiveis: [...coresDasMissoes, ...distracoes],
    ponteBaixa,
    portaoAberto,
  };
}

/** Falas do semáforo (Apêndice A): espera, contagem um a um e a volta do verde. */
export const FALAS_SEMAFORO = Object.freeze({
  espera: 'Sinal vermelho! Vamos esperar.',
  contagem: Object.freeze(['Um…', 'dois…', 'três…']),
  verde: 'Verde! Pode ir!',
});

/** Na missão “balão para a casa”, diz se o balão já está no carro (falta só entregar). */
export function balaoJaNoCarro(missao, baloesNoCarro = []) {
  return missao?.tipo === 'balaoParaCasa' && baloesNoCarro.includes(missao.cor);
}

/** Número por extenso com a primeira letra maiúscula, para começar uma frase (“Três!”). */
function numeroNoComeco(numero) {
  const extenso = numeroPorExtenso(numero);
  return extenso.charAt(0).toUpperCase() + extenso.slice(1);
}

/**
 * Fala de pedido da missão (Apêndice A). Nos pulos, o bloco pedido é o próximo da
 * sequência: no começo é o “um” do Apêndice A; repetida no meio (🔊 ou lembrete), pede o
 * bloco que falta.
 */
export function falaDaMissao(missao, { baloesNoCarro = [], proximoBloco = 1 } = {}) {
  if (!missao) return '';
  if (missao.tipo === 'balao') return `Pega o balão ${missao.cor}!`;
  if (missao.tipo === 'casa') return `Vai até a casa número ${numeroPorExtenso(missao.numero)}!`;
  if (missao.tipo === 'balaoParaCasa') {
    return balaoJaNoCarro(missao, baloesNoCarro)
      ? `Pegou o balão ${missao.cor}! Agora a casa número ${numeroPorExtenso(missao.numero)}.`
      : `Leve o balão ${missao.cor} para a casa número ${numeroPorExtenso(missao.numero)}!`;
  }
  if (missao.tipo === 'ponte') return 'A ponte está levantada! Toque na alavanca vermelha para baixar.';
  if (missao.tipo === 'chave') return 'O portão do parque está trancado. Vamos achar a chave!';
  // O Apêndice A não tem pedido próprio para o portão: é a segunda frase da fala da chave.
  if (missao.tipo === 'portao') return 'Agora vamos até o portão.';
  if (missao.tipo === 'pulos') {
    return `Ajude o dino a pular! Toque no bloco número ${numeroPorExtenso(proximoBloco)}.`;
  }
  if (missao.tipo === 'garagem') return 'Agora leve o carrinho para a garagem!';
  return '';
}

/** Pulos — certo: só o número, a cada pouso (“Dois!”). */
export function falaDoPulo(numero) {
  return `${numeroNoComeco(numero)}!`;
}

/** Pulos — errado: “Esse é o quatro. Agora é o três!”. */
export function falaDePuloErrado(tocado, esperado) {
  return `Esse é o ${numeroPorExtenso(tocado)}. Agora é o ${numeroPorExtenso(esperado)}!`;
}

/**
 * Fala ao cumprir a missão (Apêndice A). Na missão “balão para a casa”, o alvo diz qual
 * das duas partes acabou: o balão (pegou) ou a casa (entregou).
 */
export function falaDeAcerto(missao, alvo = null) {
  if (!missao) return '';
  if (missao.tipo === 'balao') return `Pegou o balão ${missao.cor}! Ele vai passear com você.`;
  if (missao.tipo === 'casa') return `Chegou na casa número ${numeroPorExtenso(missao.numero)}! Toc, toc!`;
  if (missao.tipo === 'balaoParaCasa') {
    return alvo?.tipo === 'balao'
      ? `Pegou o balão ${missao.cor}! Agora a casa número ${numeroPorExtenso(missao.numero)}.`
      : 'Entregou o balão! Que presente bonito!';
  }
  if (missao.tipo === 'ponte') return 'A ponte baixou! Pode passar!';
  if (missao.tipo === 'chave') return 'Achou a chave! Agora vamos até o portão.';
  if (missao.tipo === 'portao') return 'Abriu o portão!';
  if (missao.tipo === 'pulos') {
    const quantidade = Math.max(3, missao.quantidade || 3);
    const contagem = Array.from({ length: quantidade }, (_, i) => numeroPorExtenso(i + 1)).join(', ');
    return `${contagem.charAt(0).toUpperCase()}${contagem.slice(1)}! O dino adorou!`;
  }
  if (missao.tipo === 'garagem') return 'Chegou em casa! Que passeio legal!';
  return '';
}

/** Fala gentil quando a criança para no alvo errado (Apêndice A). */
export function falaDeErro(missao, alvoErrado) {
  if (!missao || !alvoErrado) return '';
  const tipoDoAlvo = alvoErrado.tipo
    || (missao.tipo === 'balao' ? 'balao' : missao.tipo === 'casa' ? 'casa' : null);
  if (tipoDoAlvo === 'balao' && (missao.tipo === 'balao' || missao.tipo === 'balaoParaCasa')) {
    return `Esse balão é ${alvoErrado.cor}. Procura o balão ${missao.cor}!`;
  }
  if (tipoDoAlvo === 'casa' && (missao.tipo === 'casa' || missao.tipo === 'balaoParaCasa')) {
    return `Essa é a casa número ${numeroPorExtenso(alvoErrado.numero)}. Procura a casa número ${numeroPorExtenso(missao.numero)}!`;
  }
  return '';
}

/** Texto curto com algarismo para o cartão da missão na tela. */
export function textoDaMissao(missao) {
  if (!missao) return 'Passeio livre';
  if (missao.tipo === 'balao') return `Balão ${missao.cor}`;
  if (missao.tipo === 'casa') return `Casa ${missao.numero}`;
  if (missao.tipo === 'balaoParaCasa') return `Balão ${missao.cor} para a casa ${missao.numero}`;
  if (missao.tipo === 'ponte') return 'Baixar a ponte';
  if (missao.tipo === 'chave') return 'Achar a chave';
  if (missao.tipo === 'portao') return 'Portão do parque';
  if (missao.tipo === 'pulos') return `Pulos do dino: ${Array.from({ length: missao.quantidade || 3 }, (_, i) => i + 1).join('-')}`;
  if (missao.tipo === 'garagem') return 'Garagem';
  return 'Passeio na Cidade';
}

/**
 * Localiza o alvo do mapa correspondente à missão informada. Na missão “balão para a
 * casa”, o alvo é o balão até ele estar no carro, e depois a casa. Nos pulos, é o próximo
 * bloco (a parada de todos os blocos é a rua na entrada do parque).
 */
export function alvoDaMissao(missao, mapa = MAPA, { baloesNoCarro = [], proximoBloco = 1 } = {}) {
  if (!missao || !mapa?.alvos) return null;
  const achar = teste => mapa.alvos.find(teste) || null;
  if (missao.tipo === 'balao') return achar(a => a.tipo === 'balao' && a.cor === missao.cor);
  if (missao.tipo === 'casa') return achar(a => a.tipo === 'casa' && a.numero === missao.numero);
  if (missao.tipo === 'balaoParaCasa') {
    return balaoJaNoCarro(missao, baloesNoCarro)
      ? achar(a => a.tipo === 'casa' && a.numero === missao.numero)
      : achar(a => a.tipo === 'balao' && a.cor === missao.cor);
  }
  if (missao.tipo === 'ponte') return achar(a => a.tipo === 'alavanca');
  if (missao.tipo === 'chave') return achar(a => a.tipo === 'chave');
  if (missao.tipo === 'portao') return achar(a => a.tipo === 'portao');
  if (missao.tipo === 'pulos') {
    return achar(a => a.tipo === 'bloco' && a.numero === proximoBloco)
      || achar(a => a.tipo === 'bloco');
  }
  if (missao.tipo === 'garagem') return achar(a => a.tipo === 'garagem');
  return null;
}
