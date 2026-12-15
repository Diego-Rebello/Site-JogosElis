/**
 * missoes/estacionar.js — estacionar na vaga da figura (P20, D3): no pátio do estádio, cada vaga
 * tem uma figura pintada no chão (círculo, triângulo, quadrado, estrela, coração); a voz pede uma.
 *
 * Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { figuraDaVaga, lugaresDaFamilia } from './familia-lugares.js';
import { registrarMissao } from './registro.js';

/** “da estrela”, “do círculo”. */
export function daFigura(id) {
  const f = figuraDaVaga(id);
  return f ? `${f.artigo} ${f.nome}` : '';
}

function vagaDaFigura(figura, mapa) {
  return lugaresDaFamilia(mapa).vagasComFigura.find(v => v.figura === figura) || null;
}

export const missaoEstacionar = registrarMissao({
  tipo: 'estacionar',
  veiculos: ['familia'],
  familia: 'familia',
  duracaoEstimada: 40,
  sorteiaLugar: true,
  prepararMissao: ({ mapa = MAPA, sortear = Math.random, lugarForcado = null } = {}) => {
    const vagas = lugaresDaFamilia(mapa).vagasComFigura;
    if (!vagas.length) return null;
    // `lugarForcado` (DEV `?lugar=estrela`) escolhe a figura.
    const vaga = vagas.find(v => v.figura === lugarForcado || v.id === lugarForcado)
      || vagas[Math.min(vagas.length - 1, Math.floor(sortear() * vagas.length))];
    return { tipo: 'estacionar', figura: vaga.figura, lugar: vaga, preparada: true };
  },
  texto: missao => `Vaga ${daFigura(missao.figura)}`,
  icone: () => 'cidade/vaga.svg',
  falaPedido: missao => `Vamos ver o jogo no estádio! Estaciona na vaga ${daFigura(missao.figura)}!`,
  falaAcerto: missao => `Estacionou na vaga ${daFigura(missao.figura)}! Muito bem!`,
  falaErro: (missao, alvoErrado) => {
    if (alvoErrado?.tipo !== 'vaga' || !alvoErrado.figura) return null;
    return `Essa é a vaga ${daFigura(alvoErrado.figura)}. Procura a vaga ${daFigura(missao.figura)}!`;
  },
  alvoAtual: (missao, _estado, mapa = MAPA) => missao?.lugar || vagaDaFigura(missao?.figura, mapa),
  candidatos: (_missao, _estado, mapa = MAPA) => [...lugaresDaFamilia(mapa).vagasComFigura],
  paraEm: (_missao, alvo) => alvo?.tipo === 'vaga' && Boolean(alvo.figura),
  ehCerto: (missao, alvo) => Boolean(alvo?.tipo === 'vaga' && alvo.figura && alvo.figura === missao?.figura),
  aoParar: (estado, missao, alvo) => {
    const vagas = [...(estado.feitos?.vagas || [])];
    if (!vagas.includes(missao.figura)) vagas.push(missao.figura);
    return {
      estado: { ...estado, feitos: { ...(estado.feitos || {}), vagas } },
      eventos: [],
      cumprida: true,
      alvo,
    };
  },
});
