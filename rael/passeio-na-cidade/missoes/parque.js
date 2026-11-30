import { MAPA, NO_GARAGEM, NO_PARQUE } from '../mapa.js';
import '../parque/pulos.js';
import '../parque/lanche.js';
import '../parque/esconde.js';
import '../parque/ninho.js';
import '../parque/musica.js';
import { listarBrincadeiras, obterBrincadeira, sortearDaBrincadeira } from '../parque/registro.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

export const BRINCADEIRAS_POR_NIVEL_PARQUE = Object.freeze({
  curto: 2,
  medio: 3,
  longo: 5,
});

const DESCRICAO_BRINCADEIRA = Object.freeze({
  pulos: m => `Pulos do dino: ${Array.from({ length: m.quantidade || 3 }, (_, i) => i + 1).join('-')}`,
  lanche: () => 'Lanche do dino',
  esconde: () => 'Esconde-esconde do dino',
  ninho: () => 'Ninho do dino',
  musica: () => 'Dino músico',
});

const ICONE_BRINCADEIRA = Object.freeze({
  pulos: 'dinossauro.svg',
  lanche: 'maca.svg',
  esconde: 'dinossauro.svg',
  ninho: 'ovo.svg',
  musica: 'cidade/nota-musical.svg',
});

function embaralharLista(lista, sortear = Math.random) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.max(0, Math.floor(sortear() * (i + 1))));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Sorteia uma brincadeira registrada do parque (seção 1.5), sem repetir a anterior
 * quando houver mais de uma brincadeira disponível.
 */
export function sortearBrincadeiraDoParque({ sortear = Math.random, historico = {} } = {}) {
  const todas = listarBrincadeiras().map(b => b.nome);
  if (!todas.length) return 'pulos';
  const ultima = Array.isArray(historico?.parque) ? historico.parque.at(-1) : null;
  const candidatas = todas.length > 1 && ultima ? todas.filter(nome => nome !== ultima) : todas;
  const idx = Math.min(candidatas.length - 1, Math.max(0, Math.floor(sortear() * candidatas.length)));
  return candidatas[idx];
}

/**
 * Monta uma sessão do modo Parque do Dino (decisão D8 / seção 1.5):
 * o carro fica estacionado na frente da garagem e as brincadeiras registradas são
 * sorteadas em sequência (curto 2, médio 3, longo 5 — limitado ao que já existir).
 */
export function montarModoParque(nivel = 'medio', sortear = Math.random) {
  const nivelValido = ['curto', 'medio', 'longo'].includes(nivel) ? nivel : 'medio';
  const todas = listarBrincadeiras().map(b => b.nome);
  const nomesBase = todas.length ? embaralharLista(todas, sortear) : ['pulos'];
  const meta = BRINCADEIRAS_POR_NIVEL_PARQUE[nivelValido] ?? 3;
  const quantidade = nivelValido === 'curto' ? 3 : 5;
  const escolhidas = nomesBase.slice(0, Math.min(meta, nomesBase.length));

  return {
    nivel: nivelValido,
    modo: 'parque',
    missoes: escolhidas.map(brincadeira => ({
      tipo: 'pulos',
      brincadeira,
      quantidade,
      preparada: true,
    })),
    baloesVisiveis: [],
    ponteBaixa: true,
    portaoAberto: true,
    noInicial: NO_GARAGEM,
  };
}

export const missaoParque = registrarMissao({
  tipo: 'pulos',
  veiculos: ['carro'],
  familia: 'parque',
  // Medição com robô (20 sementes): média 9,5 s; com folga da criança: 40 s (Etapa E1).
  duracaoEstimada: 40,
  estacionaNoParque: true,
  sorteiaLugar: true,
  noPertoDoAlvo: NO_PARQUE,
  prepararMissao: ({
    estado,
    quantidade = 3,
    brincadeira = null,
    sortear = Math.random,
    historico = {},
    lugarForcado = null,
  } = {}) => {
    const atual = estado?.missoes?.[estado?.indiceMissao || 0];
    const forcada = lugarForcado && obterBrincadeira(lugarForcado) ? lugarForcado : null;
    const escolhida = forcada || brincadeira || atual?.brincadeira || sortearBrincadeiraDoParque({ sortear, historico });
    const qtd = atual?.quantidade ?? quantidade;
    return {
      tipo: 'pulos',
      quantidade: qtd,
      ...(escolhida !== 'pulos' ? { brincadeira: escolhida } : {}),
      outrosLugares: { parque: escolhida },
    };
  },
  texto: missao => {
    const nome = missao?.brincadeira || 'pulos';
    const fn = DESCRICAO_BRINCADEIRA[nome] || DESCRICAO_BRINCADEIRA.pulos;
    return fn(missao || {});
  },
  icone: missao => ICONE_BRINCADEIRA[missao?.brincadeira || 'pulos'] || 'dinossauro.svg',
  falaPedido: (missao, contexto = {}) => {
    const def = obterBrincadeira(missao?.brincadeira || 'pulos');
    if (contexto.brincadeira) return def.falaPedido(contexto.brincadeira);
    return def.falaPedido({ proximo: contexto.proximoBloco || 1 });
  },
  falaAcerto: (missao, _alvo, contexto = {}) => {
    const nome = missao?.brincadeira || 'pulos';
    if (nome !== 'pulos') {
      const def = obterBrincadeira(nome);
      // O ninho já disse a fala do fim no acerto do último ovo, antes de os filhotes nascerem.
      if (def?.falaFimNoUltimoOvo) return null;
      if (def?.falaFim) return def.falaFim(contexto.brincadeira);
    }
    const quantidade = Math.max(3, missao?.quantidade || 3);
    const contagem = Array.from({ length: quantidade }, (_, i) => numeroPorExtenso(i + 1)).join(', ');
    return `${contagem.charAt(0).toUpperCase()}${contagem.slice(1)}! O dino adorou!`;
  },
  falaErro: () => null,
  alvoAtual: (missao, estado, mapa = MAPA) => {
    const nome = missao?.brincadeira || estado?.brincadeira?.nome || 'pulos';
    const def = obterBrincadeira(nome);
    if (nome !== 'pulos' && estado?.brincadeira?.ativo && typeof def?.alvoAtual === 'function') {
      const alvo = def.alvoAtual(estado.brincadeira, mapa);
      if (alvo) return alvo;
    }
    const proximoBloco = estado?.brincadeira?.proximo || estado?.blocos?.proximo || 1;
    return mapa?.alvos?.find(a => a.tipo === 'bloco' && a.numero === proximoBloco)
      || mapa?.alvos?.find(a => a.tipo === 'bloco')
      || null;
  },
  paraEm: () => false,
  ehCerto: (_missao, alvo) => Boolean(alvo && alvo.tipo === 'bloco'),
  aoParar: (estado, _missao, alvo) => ({ estado, eventos: [], cumprida: false, alvo }),
  aplicarPuloAnterior: estado => ({
    ...estado,
    feitos: { ...estado.feitos, pulos: true },
  }),
  aoPularPara: (estado, missao) => {
    const def = obterBrincadeira(missao?.brincadeira || 'pulos');
    const indice = Math.max(0, (estado.missoes || []).indexOf(missao));
    const brincadeira = def.criar(estado.nivel, sortearDaBrincadeira(estado, indice), {
      ativo: true,
      quantidade: missao?.quantidade,
    });
    return {
      ...estado,
      brincadeira,
      blocos: {
        ativo: Boolean(brincadeira.ativo),
        proximo: brincadeira.proximo ?? 1,
        emCima: brincadeira.emCima ?? 0,
        pulo: brincadeira.pulo ? { ...brincadeira.pulo } : null,
      },
    };
  },
}, { apelidos: ['parque'] });
