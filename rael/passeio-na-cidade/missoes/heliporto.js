/**
 * missoes/heliporto.js — fim do plantão do helicóptero (P20, Fase E): voltar e pousar no
 * heliporto do Aeroportinho. Faz o papel da garagem dos outros veículos.
 *
 * Como o helicóptero começa pousado no heliporto, a missão só vale depois de ele decolar
 * (`decolou`, guardado na própria missão). Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { obterHeliponto, pousadoEm } from '../helicoptero.js';
import { FALAS_VEICULOS } from '../veiculos.js';
import { registrarMissao } from './registro.js';

/** O H como alvo (para a seta, o minimapa e a pista na borda). */
export function alvoDoHeliponto(id, mapa = MAPA) {
  const h = obterHeliponto(id, mapa);
  if (!h) return null;
  return { id: `heliponto-${h.id}`, tipo: 'heliponto', heliponto: h.id, nome: h.nome, x: h.x, z: h.z, y: h.y, parada: { x: h.x, z: h.z } };
}

export const missaoHeliporto = registrarMissao({
  tipo: 'heliporto',
  veiculos: ['helicoptero'],
  familia: 'garagem',
  duracaoEstimada: 30,
  voa: true,
  prepararMissao: () => ({ tipo: 'heliporto' }),
  texto: () => 'Heliporto',
  icone: () => 'cidade/helicoptero.svg',
  falaPedido: (_missao, ctx) => (ctx?.indiceMissao > 0 ? FALAS_VEICULOS.fimDoPlantaoNoAr : 'Vamos dar uma volta e pousar de novo no heliporto!'),
  falaAcerto: () => FALAS_VEICULOS.heliportoNoFim,
  falaErro: () => null,
  alvoAtual: (_missao, _estado, mapa = MAPA) => alvoDoHeliponto('heliporto', mapa),
  helipontoAlvo: () => 'heliporto',
  paraEm: () => false,
  ehCerto: () => false,
  aoParar: () => null,
  avancar: (estado, missao, _dt, _entrada, mapa = MAPA) => {
    const carro = estado.carro || {};
    if (!missao.decolou) {
      if (carro.fase && carro.fase !== 'pousado') {
        return {
          estado: { missoes: estado.missoes.map((m, i) => (i === estado.indiceMissao ? { ...m, decolou: true } : m)) },
          eventos: [],
          cumprida: false,
        };
      }
      return null;
    }
    if (!pousadoEm(carro, 'heliporto')) return null;
    return { estado: {}, eventos: [], cumprida: false, concluir: true, alvo: alvoDoHeliponto('heliporto', mapa) };
  },
});
