/**
 * parque/ninho.js — brincadeira de guardar os ovos coloridos nos ninhos.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { PARQUE_DO_DINO } from '../mapa.js';
import { registrarBrincadeira } from './registro.js';

export const CORES_NINHO = Object.freeze(['vermelho', 'azul', 'amarelo']);
export const DURACAO_LEVAR_OVO = 0.9;
// Revisão da Fase D (2026-11-30): a voz emenda “Os ovos vão chocar… Nasceram os filhotes!” no
// “No ninho …! Muito bem!” do último ovo. Os ovos tremem até a casca abrir (2,4 s, mais ou menos
// no “Nasceram”), os filhotes pulam e ficam à mostra até o fim (4,5 s).
export const DURACAO_CHOCAR_OVOS = 4.5;
export const INSTANTE_CASCA_ABRE = 2.4;
export const DURACAO_ERRO_NINHO = 0.6;
// 0,2 (chão do parque) + 0,3 (alturaDentro de criarNinho).
export const ALTURA_OVO_NO_NINHO = 0.5;

const ROTULO_COR = Object.freeze({
  vermelho: 'Ninho vermelho',
  azul: 'Ninho azul',
  amarelo: 'Ninho amarelo',
});

function ninhosOrdenados() {
  const brutos = PARQUE_DO_DINO.estacoes.ninho.ninhos;
  // +x = esquerda da tela, −x = direita: teclas 1 a 3 seguem da esquerda para a direita.
  return [...brutos]
    .sort((a, b) => b.x - a.x)
    .map((n, i) => ({
      id: n.id,
      cor: n.cor,
      x: n.x,
      z: n.z,
      tecla: String(i + 1),
      rotulo: ROTULO_COR[n.cor] || n.id,
    }));
}

function embaralharCores(sortear = Math.random, fixarPrimeiro = null) {
  const copia = [...CORES_NINHO];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.max(0, Math.floor(sortear() * (i + 1))));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  if (fixarPrimeiro && copia[0] !== fixarPrimeiro) {
    const idx = copia.indexOf(fixarPrimeiro);
    if (idx > 0) [copia[0], copia[idx]] = [copia[idx], copia[0]];
  }
  return copia;
}

function resolverNinho(ninhos, tocou) {
  const texto = String(tocou || '');
  if (!texto) return null;
  if (/^[1-3]$/.test(texto)) {
    return ninhos.find(n => n.tecla === texto) || null;
  }
  return ninhos.find(n => n.id === texto || n.cor === texto) || null;
}

export function falaNinhoPedido(cor) {
  return `Guarde o ovo ${cor} no ninho ${cor}!`;
}

export function falaNinhoCerto(cor) {
  return `No ninho ${cor}! Muito bem!`;
}

export function falaNinhoErrado(outraCor, cor) {
  return `Esse ninho é ${outraCor}. O ovo é ${cor}!`;
}

export const brincadeiraNinho = registrarBrincadeira({
  nome: 'ninho',
  estacao: 'ninho',
  criar: (_nivel = 'curto', sortear = Math.random, opcoes = {}) => {
    const ninhos = ninhosOrdenados();
    const ordemOvos = embaralharCores(sortear, opcoes.parado ? 'azul' : null);
    return {
      nome: 'ninho',
      ativo: opcoes.ativo ?? true,
      ninhos,
      ordemOvos,
      indice: 0,
      ovoAtual: ordemOvos[0],
      guardados: [],
      fase: 'escolhendo',
      tempoFase: 0,
      levandoCor: null,
      levandoNinhoId: null,
      erroNinho: null,
      concluida: false,
    };
  },
  avancar: (estadoAtual, dt = 0, entrada = {}) => {
    const b = {
      ...estadoAtual,
      guardados: (estadoAtual?.guardados || []).map(g => ({ ...g })),
      erroNinho: estadoAtual?.erroNinho ? { ...estadoAtual.erroNinho } : null,
    };
    const eventos = [];

    if (b.erroNinho && dt > 0) {
      b.erroNinho.tempo += dt;
      if (b.erroNinho.tempo + 1e-9 >= b.erroNinho.duracao) {
        b.erroNinho = null;
      }
    }

    if (b.fase === 'levando' && dt > 0) {
      b.tempoFase += dt;
      if (b.tempoFase + 1e-9 >= DURACAO_LEVAR_OVO) {
        if (b.levandoCor && !b.guardados.some(g => g.cor === b.levandoCor)) {
          b.guardados.push({
            cor: b.levandoCor,
            ninhoId: b.levandoNinhoId,
            y: ALTURA_OVO_NO_NINHO,
          });
        }
        b.indice += 1;
        b.tempoFase = 0;
        b.levandoCor = null;
        b.levandoNinhoId = null;
        if (b.indice >= b.ordemOvos.length) {
          b.ovoAtual = null;
          b.fase = 'chocando';
          eventos.push({ tipo: 'ovosChocando' });
        } else {
          b.ovoAtual = b.ordemOvos[b.indice];
          b.fase = 'escolhendo';
        }
      }
    } else if (b.fase === 'chocando' && dt > 0) {
      b.tempoFase += dt;
      if (b.tempoFase + 1e-9 >= DURACAO_CHOCAR_OVOS) {
        b.fase = 'fim';
        b.tempoFase = 0;
        b.ativo = false;
        b.concluida = true;
        eventos.push({ tipo: 'brincadeiraConcluida', nome: 'ninho' });
      }
    } else if (b.fase === 'escolhendo' && b.ativo && entrada?.tocou) {
      const ninho = resolverNinho(b.ninhos, entrada.tocou);
      if (ninho) {
        if (ninho.cor === b.ovoAtual) {
          b.fase = 'levando';
          b.tempoFase = 0;
          b.levandoCor = ninho.cor;
          b.levandoNinhoId = ninho.id;
          b.erroNinho = null;
          const proximoOvo = b.ordemOvos[b.indice + 1] || null;
          eventos.push({
            tipo: 'brincadeiraPasso',
            nome: 'ninho',
            certo: true,
            cor: ninho.cor,
            ninhoId: ninho.id,
            proximoOvo,
          });
        } else {
          b.erroNinho = {
            corTocada: ninho.cor,
            ninhoId: ninho.id,
            tempo: 0,
            duracao: DURACAO_ERRO_NINHO,
          };
          eventos.push({
            tipo: 'brincadeiraPasso',
            nome: 'ninho',
            certo: false,
            cor: b.ovoAtual,
            outraCor: ninho.cor,
            ninhoId: ninho.id,
          });
        }
      }
    }

    return { b, eventos };
  },
  concluida: b => Boolean(b?.concluida),
  ocupada: b => b?.fase !== 'escolhendo',
  falaPedido: b => falaNinhoPedido(b?.ovoAtual || 'azul'),
  falaFim: () => 'Os ovos vão chocar… Nasceram os filhotes!',
  // A fala do fim sai emendada no acerto do último ovo (antes de os filhotes nascerem), não na conclusão.
  falaFimNoUltimoOvo: true,
  teclaParaAlvo: (b, tecla) => {
    const ninho = (b?.ninhos || []).find(n => n.tecla === String(tecla));
    return ninho ? ninho.id : null;
  },
  botoes: b => (b?.ninhos || []).map(n => ({
    id: n.id,
    tipo: n.cor,
    figura: 'ovo.svg',
    classe: `botao--ninho-${n.cor}`,
    rotulo: n.rotulo,
    tecla: n.tecla,
    desabilitado: b?.fase !== 'escolhendo' || (b?.guardados || []).some(g => g.cor === n.cor),
    ajuda: n.cor === b?.ovoAtual,
  })),
  tocaveis: b => (b?.fase === 'escolhendo' ? (b?.ninhos || []).map(n => n.id) : []),
  alvoAtual: b => {
    const ninho = (b?.ninhos || []).find(n => n.cor === b?.ovoAtual);
    if (!ninho) return null;
    return {
      id: ninho.id,
      tipo: 'ninho',
      x: ninho.x,
      y: 0.9,
      z: ninho.z,
      parada: { x: ninho.x, z: ninho.z },
    };
  },
});
