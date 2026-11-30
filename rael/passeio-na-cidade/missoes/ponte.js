import { MAPA } from '../mapa.js';
import { registrarMissao } from './registro.js';

export const missaoPonte = registrarMissao({
  tipo: 'ponte',
  veiculos: ['carro'],
  familia: 'travessia',
  // Medição com robô (20 sementes): média 1,2 s; com folga da criança: 20 s (Etapa E1).
  duracaoEstimada: 20,
  prepararMissao: () => ({ tipo: 'ponte' }),
  texto: () => 'Baixar a ponte',
  icone: () => 'labirinto/ponte.svg',
  falaPedido: () => 'A ponte está levantada! Toque na alavanca vermelha para baixar.',
  falaAcerto: () => 'A ponte baixou! Pode passar!',
  falaErro: () => null,
  alvoAtual: (_missao, _estado, mapa = MAPA) => (
    mapa?.alvos?.find(a => a.tipo === 'alavanca') || null
  ),
  paraEm: () => false,
  ehCerto: (_missao, alvo) => Boolean(alvo && alvo.tipo === 'alavanca'),
  aoParar: (estado, _missao, alvo) => ({ estado, eventos: [], cumprida: false, alvo }),
  noPertoDoAlvo: 'x0z0',
  aplicarPuloAnterior: estado => ({
    ...estado,
    ponte: { ...estado.ponte, baixa: true, progresso: 1, descendo: false },
  }),
});
