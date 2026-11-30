import { MAPA } from '../mapa.js';
import { registrarMissao } from './registro.js';

export const missaoChave = registrarMissao({
  tipo: 'chave',
  veiculos: ['carro'],
  familia: 'travessia',
  // Medição com robô (20 sementes): média 4,4 s; com folga da criança: 25 s (Etapa E1).
  duracaoEstimada: 25,
  prepararMissao: () => ({ tipo: 'chave' }),
  texto: () => 'Achar a chave',
  icone: () => 'chave.svg',
  falaPedido: () => 'O portão do parque está trancado. Vamos achar a chave!',
  falaAcerto: () => 'Achou a chave! Agora vamos até o portão.',
  falaErro: () => null,
  alvoAtual: (_missao, _estado, mapa = MAPA) => (
    mapa?.alvos?.find(a => a.tipo === 'chave') || null
  ),
  paraEm: (_missao, alvo, estado) => (
    alvo.tipo === 'chave' && !estado?.portao?.comChave && !estado?.portao?.aberto
  ),
  ehCerto: (_missao, alvo) => Boolean(alvo && alvo.tipo === 'chave'),
  aoParar: (estado, _missao, alvo) => {
    const portao = { ...estado.portao, comChave: true };
    return {
      estado: { ...estado, portao },
      eventos: [{ tipo: 'pegouChave' }],
      cumprida: true,
      alvo,
    };
  },
  aplicarPuloAnterior: estado => ({
    ...estado,
    portao: { ...estado.portao, comChave: true },
  }),
});
