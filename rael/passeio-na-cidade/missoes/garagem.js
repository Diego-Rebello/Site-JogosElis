import { MAPA, NO_GARAGEM } from '../mapa.js';
import { FALAS_VEICULOS, ehVeiculoDeTrabalho } from '../veiculos.js';
import { registrarMissao } from './registro.js';

export const missaoGaragem = registrarMissao({
  tipo: 'garagem',
  veiculos: ['carro', 'bombeiros', 'policia', 'betoneira', 'tanque', 'ambulancia', 'familia'],
  familia: 'garagem',
  // Medição com robô (20 sementes): média 1,6 s; com folga da criança: 15 s (Etapa E1).
  duracaoEstimada: 15,
  noDeChegada: NO_GARAGEM,
  noPertoDoAlvo: 'ponteNorte',
  prepararMissao: () => ({ tipo: 'garagem' }),
  texto: () => 'Garagem',
  icone: () => 'casa.svg',
  falaPedido: (_missao, ctx) => {
    if (ehVeiculoDeTrabalho(ctx?.veiculo)) return FALAS_VEICULOS.fimDoUltimoPedido;
    if (ctx?.veiculo === 'familia') return FALAS_VEICULOS.fimDoDiaDaFamilia;
    return 'Agora leve o carrinho para a garagem!';
  },
  falaAcerto: (_missao, _alvo, ctx) => {
    if (ehVeiculoDeTrabalho(ctx?.veiculo)) return FALAS_VEICULOS.garagemPlantao;
    if (ctx?.veiculo === 'familia') return FALAS_VEICULOS.garagemDaFamilia;
    return 'Chegou em casa! Que passeio legal!';
  },
  falaErro: () => null,
  alvoAtual: (_missao, _estado, mapa = MAPA) => (
    mapa?.alvos?.find(a => a.tipo === 'garagem') || null
  ),
  paraEm: () => false,
  ehCerto: (_missao, alvo) => Boolean(alvo && alvo.tipo === 'garagem'),
  aoParar: (estado, missao, alvo) => {
    const alvoGaragem = alvo || { id: 'garagem', tipo: 'garagem' };
    return {
      estado: {
        ...estado,
        indiceMissao: estado.missoes.length,
        concluido: true,
      },
      eventos: [
        { tipo: 'paradaNoAlvo', alvo: alvoGaragem },
        { tipo: 'alvoCerto', missao, alvo: alvoGaragem },
        { tipo: 'missaoCumprida', missao, indice: estado.indiceMissao },
        { tipo: 'passeioConcluido', nivel: estado.nivel },
      ],
      cumprida: true,
      zerarAjuda: true,
    };
  },
});
