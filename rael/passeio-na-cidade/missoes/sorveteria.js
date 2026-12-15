/**
 * missoes/sorveteria.js — drive-thru da sorveteria (P20, D4): o carro para no guichê e o Rael
 * escolhe o sorvete pela cor que a voz pede, entre três (teclas 1, 2 e 3 ou clique). Errou: a voz
 * diz a cor que ele pegou e pede de novo; no 2.º erro (ou 20 s parado) o certo pisca.
 *
 * O progresso fica na própria missão (`fase`, `erros`…). Enquanto escolhe, o carro fica parado
 * (`travaOCarro`). Módulo puro: sem three, sem DOM.
 */
import { MAPA } from '../mapa.js';
import { criarSorteio } from '../sorteio.js';
import { lugaresDaFamilia } from './familia-lugares.js';
import { registrarMissao } from './registro.js';

/** Sabores pela cor (o nome é o que a voz diz: “o sorvete verde”). */
export const SABORES = Object.freeze([
  Object.freeze({ id: 'rosa', nome: 'rosa', css: '#ff8fc8', hex: 0xff8fc8 }),
  Object.freeze({ id: 'marrom', nome: 'marrom', css: '#8a5a3c', hex: 0x8a5a3c }),
  Object.freeze({ id: 'verde', nome: 'verde', css: '#6fd08c', hex: 0x6fd08c }),
  Object.freeze({ id: 'amarelo', nome: 'amarelo', css: '#ffd84d', hex: 0xffd84d }),
  Object.freeze({ id: 'roxo', nome: 'roxo', css: '#a98bf0', hex: 0xa98bf0 }),
]);

const SABOR_POR_ID = new Map(SABORES.map(s => [s.id, s]));
export function obterSabor(id) {
  return SABOR_POR_ID.get(id) || null;
}

/** Segundos parado na escolha até a voz repetir o pedido e até o certo piscar. */
export const TEMPO_REPETIR_SORVETE = 10;
export const TEMPO_DICA_SORVETE = 20;

export function falaPedidoDoSorvete(pedido) {
  return `Escolhe o sorvete ${obterSabor(pedido)?.nome || pedido}!`;
}
export function falaErroDoSorvete(tocado, pedido) {
  return `Esse é o sorvete ${obterSabor(tocado)?.nome || tocado}. Escolhe o sorvete ${obterSabor(pedido)?.nome || pedido}!`;
}
export function falaDicaDoSorvete(pedido) {
  return `O sorvete ${obterSabor(pedido)?.nome || pedido} está piscando!`;
}

function escolhendo(missao) {
  return missao?.fase === 'escolhendo';
}

function trocarMissao(estado, nova) {
  return estado.missoes.map((m, i) => (i === estado.indiceMissao ? nova : m));
}

export const missaoSorveteria = registrarMissao({
  tipo: 'sorveteria',
  veiculos: ['familia'],
  familia: 'familia',
  duracaoEstimada: 45,
  sorteiaLugar: true,
  travaOCarro: missao => escolhendo(missao),
  // Na escolha, a câmera olha de lado para o carro e a janelinha do guichê.
  enquadramentoDaAcao: missao => {
    const janela = missao?.lugar?.janela;
    return {
      modo: 'lote',
      pontoAlvo: janela ? { x: janela.x, z: janela.z } : null,
      distanciaLateral: 5.5,
      distanciaFrontal: 1.2,
      altura: 3.2,
      alturaFoco: 1.2,
    };
  },
  prepararMissao: ({ mapa = MAPA, sortear = Math.random } = {}) => {
    const lugar = lugaresDaFamilia(mapa).sorveteria;
    if (!lugar) return null;
    const { embaralhar, escolher } = criarSorteio(sortear);
    const opcoes = embaralhar(SABORES.map(s => s.id)).slice(0, 3);
    return {
      tipo: 'sorveteria',
      lugar,
      opcoes,
      pedido: escolher(opcoes),
      fase: 'indo',
      erros: 0,
      parado: 0,
      perguntaRepetida: false,
      dicaEmitida: false,
      preparada: true,
    };
  },
  texto: missao => (escolhendo(missao) ? `Sorvete ${obterSabor(missao.pedido)?.nome || ''}` : 'Sorveteria'),
  icone: () => 'cidade/sorvete.svg',
  falaPedido: missao => (escolhendo(missao)
    ? falaPedidoDoSorvete(missao.pedido)
    : 'Que calor! Vamos tomar sorvete no drive-thru da sorveteria!'),
  falaAcerto: missao => `Sorvete ${obterSabor(missao?.pedido)?.nome || ''}! Hum, que delícia!`,
  falaErro: () => null,
  alvoAtual: missao => missao?.lugar || null,
  candidatos: missao => (missao?.lugar ? [missao.lugar] : []),
  paraEm: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  ehCerto: (missao, alvo) => Boolean(missao?.lugar && alvo?.id === missao.lugar.id),
  aoParar: (estado, missao, alvo) => {
    const nova = { ...missao, fase: 'escolhendo', erros: 0, parado: 0, perguntaRepetida: false, dicaEmitida: false };
    return {
      estado: { ...estado, missoes: trocarMissao(estado, nova) },
      eventos: [{ tipo: 'sorvetePedido', opcoes: missao.opcoes, pedido: missao.pedido, alvo }],
      cumprida: false,
      zerarAjuda: true,
    };
  },
  avancar: (estado, missao, dt, entrada) => {
    if (!escolhendo(missao)) return null;
    const tocado = missao.opcoes?.includes(entrada?.sorvete) ? entrada.sorvete : null;
    if (tocado === missao.pedido) {
      return {
        estado: {
          missoes: trocarMissao(estado, { ...missao, fase: 'entregue' }),
          feitos: { ...(estado.feitos || {}), sorvetes: (estado.feitos?.sorvetes || 0) + 1 },
        },
        eventos: [{ tipo: 'sorveteCerto', pedido: missao.pedido }],
        cumprida: true,
        alvo: missao.lugar,
      };
    }
    if (tocado) {
      const erros = (missao.erros || 0) + 1;
      const eventos = [{ tipo: 'sorveteErrado', tocado, pedido: missao.pedido }];
      let dicaEmitida = Boolean(missao.dicaEmitida);
      if (erros >= 2 && !dicaEmitida) {
        dicaEmitida = true;
        eventos.push({ tipo: 'sorveteDica', pedido: missao.pedido });
      }
      return {
        estado: { missoes: trocarMissao(estado, { ...missao, erros, parado: 0, dicaEmitida }) },
        eventos,
        cumprida: false,
      };
    }
    const parado = (missao.parado || 0) + Math.max(0, Number(dt) || 0);
    const eventos = [];
    let { perguntaRepetida, dicaEmitida } = missao;
    if (!perguntaRepetida && parado >= TEMPO_REPETIR_SORVETE - 1e-6) {
      perguntaRepetida = true;
      eventos.push({ tipo: 'sorvetePedido', opcoes: missao.opcoes, pedido: missao.pedido, repetida: true });
    }
    if (!dicaEmitida && parado >= TEMPO_DICA_SORVETE - 1e-6) {
      dicaEmitida = true;
      eventos.push({ tipo: 'sorveteDica', pedido: missao.pedido });
    }
    return {
      estado: { missoes: trocarMissao(estado, { ...missao, parado, perguntaRepetida, dicaEmitida }) },
      eventos,
      cumprida: false,
    };
  },
});
