import { MAPA } from '../mapa.js';
import { numeroPorExtenso, registrarMissao } from './registro.js';

export const missaoCasa = registrarMissao({
  tipo: 'casa',
  veiculos: ['carro', 'familia'],
  familia: 'casa',
  // Medição com robô (20 sementes): média 4,4 s; com folga da criança: 25 s (Etapa E1).
  duracaoEstimada: 25,
  prepararMissao: ({ numero }) => ({ tipo: 'casa', numero }),
  texto: missao => `Casa ${missao.numero}`,
  icone: () => 'casa.svg',
  iconeTipo: 'casa',
  falaPedido: missao => `Vai até a casa número ${numeroPorExtenso(missao.numero)}!`,
  falaAcerto: missao => `Chegou na casa número ${numeroPorExtenso(missao.numero)}! Toc, toc!`,
  falaErro: (missao, alvoErrado) => {
    const tipoDoAlvo = alvoErrado?.tipo || 'casa';
    if (tipoDoAlvo !== 'casa') return null;
    return `Essa é a casa número ${numeroPorExtenso(alvoErrado.numero)}. Procura a casa número ${numeroPorExtenso(missao.numero)}!`;
  },
  alvoAtual: (missao, _estado, mapa = MAPA) => (
    mapa?.alvos?.find(a => a.tipo === 'casa' && a.numero === missao.numero) || null
  ),
  paraEm: (_missao, alvo) => alvo.tipo === 'casa',
  ehCerto: (missao, alvo) => Boolean(alvo && alvo.tipo === 'casa' && alvo.numero === missao.numero),
  aoParar: (estado, missao, alvo) => {
    const casas = [...(estado.feitos?.casas || [])];
    if (!casas.includes(missao.numero)) casas.push(missao.numero);
    const feitos = { ...estado.feitos, casas };
    return {
      estado: { ...estado, feitos },
      eventos: [],
      cumprida: true,
      alvo,
    };
  },
});
