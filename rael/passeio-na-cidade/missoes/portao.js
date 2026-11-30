import { MAPA } from '../mapa.js';
import { registrarMissao } from './registro.js';

export const missaoPortao = registrarMissao({
  tipo: 'portao',
  veiculos: ['carro'],
  familia: 'travessia',
  // Medição com robô (20 sementes): média 3,2 s; com folga da criança: 15 s (Etapa E1).
  duracaoEstimada: 15,
  prepararMissao: () => ({ tipo: 'portao' }),
  texto: () => 'Portão do parque',
  icone: () => 'labirinto/portao.svg',
  // O Apêndice A não tem pedido próprio para o portão: é a segunda frase da fala da chave.
  falaPedido: () => 'Agora vamos até o portão.',
  falaAcerto: () => 'Abriu o portão!',
  falaErro: () => null,
  alvoAtual: (_missao, _estado, mapa = MAPA) => (
    mapa?.alvos?.find(a => a.tipo === 'portao') || null
  ),
  paraEm: () => false,
  ehCerto: (_missao, alvo) => Boolean(alvo && alvo.tipo === 'portao'),
  aoParar: (estado, _missao, alvo) => ({ estado, eventos: [], cumprida: false, alvo }),
  noPertoDoAlvo: 'ponteNorte',
  aplicarPuloAnterior: estado => ({
    ...estado,
    portao: { ...estado.portao, aberto: true, progresso: 1, abrindo: false },
  }),
});
