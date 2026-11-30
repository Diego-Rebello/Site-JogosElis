import { MAPA, NO_PARQUE } from '../mapa.js';
import '../parque/pulos.js';
import { obterBrincadeira, sortearDaBrincadeira } from '../parque/registro.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

export const missaoParque = registrarMissao({
  tipo: 'pulos',
  veiculos: ['carro'],
  familia: 'parque',
  duracaoEstimada: 40,
  estacionaNoParque: true,
  noPertoDoAlvo: NO_PARQUE,
  prepararMissao: ({ quantidade = 3, brincadeira = 'pulos' } = {}) => ({
    tipo: 'pulos',
    quantidade,
    ...(brincadeira !== 'pulos' ? { brincadeira } : {}),
  }),
  texto: missao => `Pulos do dino: ${Array.from({ length: missao.quantidade || 3 }, (_, i) => i + 1).join('-')}`,
  icone: () => 'dinossauro.svg',
  falaPedido: (missao, contexto = {}) => {
    const def = obterBrincadeira(missao?.brincadeira || 'pulos');
    if (contexto.brincadeira) return def.falaPedido(contexto.brincadeira);
    return def.falaPedido({ proximo: contexto.proximoBloco || 1 });
  },
  falaAcerto: missao => {
    const quantidade = Math.max(3, missao?.quantidade || 3);
    const contagem = Array.from({ length: quantidade }, (_, i) => numeroPorExtenso(i + 1)).join(', ');
    return `${contagem.charAt(0).toUpperCase()}${contagem.slice(1)}! O dino adorou!`;
  },
  falaErro: () => null,
  alvoAtual: (_missao, estado, mapa = MAPA) => {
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
