/**
 * parque/musica.js — brincadeira do dino músico (repetir a melodia nos blocos 1 a 5).
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { registrarBrincadeira } from './registro.js';

export const TAMANHOS_MUSICA = Object.freeze({
  curto: Object.freeze([2, 2, 3]),
  medio: Object.freeze([2, 3, 3]),
  longo: Object.freeze([3, 3, 4]),
});

export const DURACAO_NOTA_DINO = 0.9;
export const DURACAO_PULO_MUSICA = 0.45;
export const DURACAO_ONDA_SOM = 0.6;
// Pausas para as notas não tocarem por cima da voz (revisão da Fase D, 2026-11-30): antes da
// 1ª sequência (o pedido “Escuta o dino e toca igual!” ainda está sendo falado), depois do
// “Igualzinho!” e depois do “Quase! Escuta de novo.”.
export const DURACAO_ANTES_DE_MOSTRAR = 2.5;
export const DURACAO_ENTRE_RODADAS = 1.5;
export const DURACAO_ERRO_MUSICA = 1.8;

const BLOCOS_MUSICA = Object.freeze([1, 2, 3, 4, 5]);

function criarSequencias(nivel, sortear = Math.random) {
  const tamanhos = TAMANHOS_MUSICA[nivel] || TAMANHOS_MUSICA.medio;
  const rodadas = [];
  for (const tam of tamanhos) {
    const seq = [];
    let anterior = null;
    for (let i = 0; i < tam; i += 1) {
      const candidatas = anterior
        ? BLOCOS_MUSICA.filter(n => n !== anterior)
        : BLOCOS_MUSICA;
      const idx = Math.min(candidatas.length - 1, Math.max(0, Math.floor(sortear() * candidatas.length)));
      const nota = candidatas[idx];
      seq.push(nota);
      anterior = nota;
    }
    rodadas.push(seq);
  }
  return rodadas;
}

function numeroDoBloco(tocou) {
  const texto = String(tocou || '');
  const m = /^(?:bloco-)?([1-5])$/.exec(texto);
  return m ? Number(m[1]) : null;
}

export function falaMusicaCerta() {
  return 'Igualzinho!';
}

export function falaMusicaErrada() {
  return 'Quase! Escuta de novo.';
}

export const brincadeiraMusica = registrarBrincadeira({
  nome: 'musica',
  estacao: 'musica',
  criar: (nivel = 'medio', sortear = Math.random, opcoes = {}) => {
    const rodadas = criarSequencias(nivel, sortear);
    const sequencia = rodadas[0];
    const parado = Boolean(opcoes.parado);
    const blocoInicial = Number.isFinite(opcoes.emCima) && opcoes.emCima >= 1 ? opcoes.emCima : 3;
    return {
      nome: 'musica',
      ativo: opcoes.ativo ?? true,
      rodadas,
      rodada: 0,
      totalRodadas: rodadas.length,
      sequencia,
      emCima: blocoInicial,
      proximo: sequencia[0],
      fase: parado ? 'repetindo' : 'pausa',
      // Segundos de silêncio antes de mostrar (opcoes.espera: o modo Parque do Dino usa outro valor).
      pausa: Number.isFinite(opcoes.espera) ? Math.max(0, opcoes.espera) : DURACAO_ANTES_DE_MOSTRAR,
      passoMostra: 0,
      tempoPasso: 0,
      disparadaMostra: false,
      indiceResposta: 0,
      posPulo: null,
      pulo: null,
      blocoAceso: parado ? { bloco: 3, tempo: 0, duracao: DURACAO_ONDA_SOM } : null,
      concluida: false,
    };
  },
  avancar: (estadoAtual, dt = 0, entrada = {}) => {
    const b = {
      ...estadoAtual,
      pulo: estadoAtual?.pulo ? { ...estadoAtual.pulo } : null,
      blocoAceso: estadoAtual?.blocoAceso ? { ...estadoAtual.blocoAceso } : null,
    };
    const eventos = [];

    if (b.blocoAceso && dt > 0) {
      b.blocoAceso.tempo += dt;
      if (b.blocoAceso.tempo + 1e-9 >= b.blocoAceso.duracao) {
        b.blocoAceso = null;
      }
    }

    if (b.pulo && dt > 0) {
      b.pulo.tempo += dt;
      if (b.pulo.tempo + 1e-9 >= b.pulo.duracao) {
        b.pulo = null;
        if (b.posPulo === 'concluir') {
          b.posPulo = null;
          b.fase = 'fim';
          b.ativo = false;
          b.concluida = true;
          eventos.push({ tipo: 'brincadeiraConcluida', nome: 'musica' });
        } else if (b.posPulo === 'proxima') {
          b.posPulo = null;
          b.rodada += 1;
          b.sequencia = b.rodadas[b.rodada];
          b.fase = 'pausa';
          b.pausa = DURACAO_ENTRE_RODADAS;
          b.passoMostra = 0;
          b.tempoPasso = 0;
          b.disparadaMostra = false;
          b.indiceResposta = 0;
          b.proximo = b.sequencia[0];
        } else if (b.posPulo === 'repetirErro') {
          b.posPulo = null;
          b.fase = 'erroEspera';
          b.tempoPasso = 0;
          b.indiceResposta = 0;
          b.proximo = b.sequencia[0];
        }
      }
    }

    if (b.fase === 'pausa' && b.ativo && dt > 0) {
      b.tempoPasso += dt;
      if (b.tempoPasso + 1e-9 >= (b.pausa ?? DURACAO_ANTES_DE_MOSTRAR)) {
        b.fase = 'mostrando';
        b.passoMostra = 0;
        b.tempoPasso = 0;
        b.disparadaMostra = false;
        b.indiceResposta = 0;
        b.proximo = b.sequencia[0];
      }
    } else if (b.fase === 'mostrando' && b.ativo) {
      if (!b.disparadaMostra) {
        b.disparadaMostra = true;
        const bloco = b.sequencia[b.passoMostra];
        b.pulo = {
          de: b.emCima,
          para: bloco,
          tempo: 0,
          duracao: Math.min(DURACAO_PULO_MUSICA, DURACAO_NOTA_DINO * 0.55),
          festa: false,
        };
        b.emCima = bloco;
        b.proximo = bloco;
        b.blocoAceso = { bloco, tempo: 0, duracao: DURACAO_ONDA_SOM };
        eventos.push({ tipo: 'musicaNota', bloco, origem: 'dino' });
      }
      if (dt > 0) {
        b.tempoPasso += dt;
        if (b.tempoPasso + 1e-9 >= DURACAO_NOTA_DINO) {
          b.passoMostra += 1;
          b.tempoPasso = 0;
          b.disparadaMostra = false;
          if (b.passoMostra >= b.sequencia.length) {
            b.fase = 'repetindo';
            b.indiceResposta = 0;
            b.proximo = b.sequencia[0];
          }
        }
      }
    } else if (b.fase === 'erroEspera' && b.ativo && dt > 0) {
      b.tempoPasso += dt;
      if (b.tempoPasso + 1e-9 >= DURACAO_ERRO_MUSICA) {
        b.fase = 'mostrando';
        b.passoMostra = 0;
        b.tempoPasso = 0;
        b.disparadaMostra = false;
        b.indiceResposta = 0;
        b.proximo = b.sequencia[0];
      }
    } else if (b.fase === 'repetindo' && b.ativo && !b.pulo && !b.posPulo && entrada?.tocou) {
      const numero = numeroDoBloco(entrada.tocou);
      if (numero) {
        const esperado = b.sequencia[b.indiceResposta];
        b.pulo = {
          de: b.emCima,
          para: numero,
          tempo: 0,
          duracao: DURACAO_PULO_MUSICA,
          festa: false,
        };
        b.emCima = numero;
        b.blocoAceso = { bloco: numero, tempo: 0, duracao: DURACAO_ONDA_SOM };
        eventos.push({ tipo: 'musicaNota', bloco: numero, origem: 'crianca' });

        if (numero === esperado) {
          b.indiceResposta += 1;
          if (b.indiceResposta < b.sequencia.length) {
            b.proximo = b.sequencia[b.indiceResposta];
          } else {
            eventos.push({
              tipo: 'brincadeiraPasso',
              nome: 'musica',
              certo: true,
              rodada: b.rodada + 1,
            });
            b.posPulo = (b.rodada + 1 >= b.totalRodadas) ? 'concluir' : 'proxima';
          }
        } else {
          b.posPulo = 'repetirErro';
          eventos.push({
            tipo: 'brincadeiraPasso',
            nome: 'musica',
            certo: false,
            bloco: numero,
            esperado,
          });
        }
      }
    }

    return { b, eventos };
  },
  concluida: b => Boolean(b?.concluida),
  ocupada: b => b?.fase !== 'repetindo' || Boolean(b?.pulo) || Boolean(b?.posPulo),
  falaPedido: () => 'Escuta o dino e toca igual!',
  falaFim: () => 'Que música bonita! Você é um maestro!',
  teclaParaAlvo: (_b, tecla) => {
    const n = Number(tecla);
    return n >= 1 && n <= 5 ? `bloco-${n}` : null;
  },
  botoes: b => BLOCOS_MUSICA.map(n => ({
    id: `bloco-${n}`,
    numero: n,
    ajuda: b?.fase === 'repetindo' && n === b?.proximo,
  })),
  tocaveis: b => (b?.fase === 'repetindo' && !b?.pulo
    ? BLOCOS_MUSICA.map(n => `bloco-${n}`)
    : []),
  alvoAtual: (b, mapa) => {
    const numero = b?.sequencia?.[b?.indiceResposta] ?? b?.proximo ?? 3;
    return mapa?.alvos?.find(a => a.tipo === 'bloco' && a.numero === numero)
      || mapa?.alvos?.find(a => a.tipo === 'bloco')
      || null;
  },
});
