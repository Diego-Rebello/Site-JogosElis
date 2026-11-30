/**
 * parque/lanche.js — brincadeira do lanche do dino (frutas na árvore, cesta e boca).
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { PARQUE_DO_DINO } from '../mapa.js';
import { CONTAGEM_FEMININA } from '../missoes/estrelas.js';
import { registrarBrincadeira } from './registro.js';

export const DURACAO_LANCHE_CESTA = 0.5;
export const DURACAO_LANCHE_BOCA = 0.5;
export const DURACAO_LANCHE_MASTIGAR = 0.55;
export const DURACAO_ERRO_FRUTA = 0.5;

export const FRUTAS_LANCHE = Object.freeze({
  maca: Object.freeze({
    tipo: 'maca',
    singular: 'maçã',
    plural: 'maçãs',
    figura: 'maca.svg',
    icone: '🍎',
    rotulo: 'Maçã',
  }),
  banana: Object.freeze({
    tipo: 'banana',
    singular: 'banana',
    plural: 'bananas',
    figura: 'banana.svg',
    icone: '🍌',
    rotulo: 'Banana',
  }),
  uva: Object.freeze({
    tipo: 'uva',
    singular: 'uva',
    plural: 'uvas',
    figura: 'uva.svg',
    icone: '🍇',
    rotulo: 'Uva',
  }),
});

export const TIPOS_FRUTA = Object.freeze(['maca', 'banana', 'uva']);

const QUANTIDADE_FEMININA = Object.freeze({
  1: 'uma',
  2: 'duas',
  3: 'três',
});

function embaralhar(lista, sortear = Math.random) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.max(0, Math.floor(sortear() * (i + 1))));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function posicoesDaArvoreOrdenadas() {
  const brutas = PARQUE_DO_DINO.estacoes.lanche.frutas;
  // +x = esquerda da tela, −x = direita: teclas 1 a 6 seguem da esquerda para a direita.
  return [...brutas].sort((a, b) => b.x - a.x);
}

/** Descrição falada do pedido (“duas maçãs”; “duas maçãs e uma banana”). */
export function descreverPedidoLanche(pedido = []) {
  return pedido
    .filter(item => item.quantidade > 0)
    .map(item => {
      const info = FRUTAS_LANCHE[item.tipo];
      const qtdTexto = QUANTIDADE_FEMININA[item.quantidade] || String(item.quantidade);
      const nome = item.quantidade === 1 ? info.singular : info.plural;
      return `${qtdTexto} ${nome}`;
    })
    .join(' e ');
}

export function falaFrutaCerta(numero) {
  const palavra = CONTAGEM_FEMININA[(Number(numero) || 1) - 1];
  return palavra ? `${palavra}!` : 'Uma!';
}

export function falaFrutaErrada(frutaTocada, frutaPedida) {
  const infoTocada = FRUTAS_LANCHE[frutaTocada] || FRUTAS_LANCHE.maca;
  const infoPedida = FRUTAS_LANCHE[frutaPedida] || FRUTAS_LANCHE.maca;
  return `Essa é uma ${infoTocada.singular}. O dino quer ${infoPedida.singular}!`;
}

function criarPedido(nivel, sortear) {
  const ordem = embaralhar(TIPOS_FRUTA, sortear);
  if (nivel === 'longo') {
    return [
      { tipo: ordem[0], quantidade: 2 },
      { tipo: ordem[1], quantidade: 1 },
    ];
  }
  if (nivel === 'medio') {
    return [{ tipo: ordem[0], quantidade: 3 }];
  }
  return [{ tipo: ordem[0], quantidade: 2 }];
}

function distribuirFrutasNaArvore(pedido, sortear) {
  const posicoes = posicoesDaArvoreOrdenadas();
  const tiposLista = [];
  for (const item of pedido) {
    for (let i = 0; i < item.quantidade; i += 1) {
      tiposLista.push(item.tipo);
    }
  }
  const tiposPedidos = new Set(pedido.map(p => p.tipo));
  const distratores = TIPOS_FRUTA.filter(t => !tiposPedidos.has(t));
  // Garante pelo menos 1 fruta de outro tipo além das pedidas.
  const extras = distratores.length ? distratores : TIPOS_FRUTA;
  let idxExtra = 0;
  while (tiposLista.length < posicoes.length) {
    const tipoExtra = extras[idxExtra % extras.length];
    tiposLista.push(tipoExtra);
    idxExtra += 1;
  }
  const embaralhados = embaralhar(tiposLista, sortear);
  return posicoes.map((pos, idx) => ({
    id: pos.id,
    tecla: String(idx + 1),
    tipo: embaralhados[idx],
    x: pos.x,
    y: pos.y,
    z: pos.z,
    pega: false,
  }));
}

function proximaFrutaPedida(b) {
  const item = (b?.pedido || []).find(p => (b?.restante?.[p.tipo] || 0) > 0);
  return item ? item.tipo : (b?.pedido?.[0]?.tipo || 'maca');
}

function resolverFrutaAlvo(b, tocou) {
  const texto = String(tocou || '');
  if (!texto) return null;
  const disponiveis = (b?.frutas || []).filter(f => !f.pega);
  if (/^[1-6]$/.test(texto)) {
    return disponiveis.find(f => f.tecla === texto) || null;
  }
  if (texto.startsWith('fruta-tipo-')) {
    const tipo = texto.slice('fruta-tipo-'.length);
    return disponiveis.find(f => f.tipo === tipo) || null;
  }
  return disponiveis.find(f => f.id === texto) || null;
}

export const brincadeiraLanche = registrarBrincadeira({
  nome: 'lanche',
  estacao: 'lanche',
  criar: (nivel = 'curto', sortear = Math.random, opcoes = {}) => {
    const pedido = criarPedido(nivel, sortear);
    const frutas = distribuirFrutasNaArvore(pedido, sortear);
    const restante = {};
    for (const t of TIPOS_FRUTA) restante[t] = 0;
    for (const item of pedido) restante[item.tipo] = item.quantidade;
    const total = pedido.reduce((s, item) => s + item.quantidade, 0);
    return {
      nome: 'lanche',
      ativo: opcoes.ativo ?? true,
      pedido,
      restante,
      total,
      comidas: 0,
      frutas,
      animacao: null,
      erroFruta: null,
      concluida: false,
    };
  },
  avancar: (estadoAtual, dt = 0, entrada = {}) => {
    const b = {
      ...estadoAtual,
      restante: { ...(estadoAtual?.restante || {}) },
      frutas: (estadoAtual?.frutas || []).map(f => ({ ...f })),
      animacao: estadoAtual?.animacao ? { ...estadoAtual.animacao } : null,
      erroFruta: estadoAtual?.erroFruta ? { ...estadoAtual.erroFruta } : null,
    };
    const eventos = [];

    if (b.erroFruta && dt > 0) {
      b.erroFruta.tempo += dt;
      if (b.erroFruta.tempo + 1e-9 >= b.erroFruta.duracao) {
        b.erroFruta = null;
      }
    }

    if (b.animacao && dt > 0) {
      b.animacao.tempo += dt;
      if (b.animacao.tempo + 1e-9 >= b.animacao.duracao) {
        if (b.animacao.fase === 'cesta') {
          b.animacao = {
            ...b.animacao,
            fase: 'boca',
            tempo: 0,
            duracao: DURACAO_LANCHE_BOCA,
          };
        } else if (b.animacao.fase === 'boca') {
          b.animacao = {
            ...b.animacao,
            fase: 'mastigando',
            tempo: 0,
            duracao: DURACAO_LANCHE_MASTIGAR,
          };
          eventos.push({ tipo: 'lancheMastigando', fruta: b.animacao.fruta });
        } else {
          b.animacao = null;
          const falta = Object.values(b.restante).reduce((s, n) => s + n, 0);
          if (falta <= 0) {
            b.ativo = false;
            b.concluida = true;
            eventos.push({ tipo: 'brincadeiraConcluida', nome: 'lanche' });
          }
        }
      }
    }

    if (!b.animacao && b.ativo && entrada?.tocou) {
      const fruta = resolverFrutaAlvo(b, entrada.tocou);
      if (fruta) {
        const precisa = (b.restante[fruta.tipo] || 0) > 0;
        if (precisa) {
          fruta.pega = true;
          b.restante[fruta.tipo] -= 1;
          b.comidas += 1;
          b.erroFruta = null;
          b.animacao = {
            frutaId: fruta.id,
            fruta: fruta.tipo,
            fase: 'cesta',
            tempo: 0,
            duracao: DURACAO_LANCHE_CESTA,
          };
          eventos.push({
            tipo: 'brincadeiraPasso',
            nome: 'lanche',
            certo: true,
            numero: b.comidas,
            fruta: fruta.tipo,
            frutaId: fruta.id,
          });
        } else {
          const frutaPedida = proximaFrutaPedida(b);
          b.erroFruta = { frutaId: fruta.id, tempo: 0, duracao: DURACAO_ERRO_FRUTA };
          eventos.push({
            tipo: 'brincadeiraPasso',
            nome: 'lanche',
            certo: false,
            fruta: fruta.tipo,
            frutaPedida,
            frutaId: fruta.id,
          });
        }
      }
    }

    return { b, eventos };
  },
  concluida: b => Boolean(b?.concluida),
  ocupada: b => Boolean(b?.animacao),
  falaPedido: b => `O dino está com fome! Ele quer ${descreverPedidoLanche(b?.pedido || [])}.`,
  falaFim: () => 'Nham, nham! Barriga cheia!',
  // Teclas 1 a 3 = os botões de fruta, que mostram esses números (🍎 1, 🍌 2, 🍇 3). As frutas
  // da árvore não têm número na tela, então as teclas 1 a 6 nelas não davam para adivinhar
  // (revisão da Fase D, 2026-11-30).
  teclaParaAlvo: (b, tecla) => {
    const tipo = TIPOS_FRUTA[Number(tecla) - 1];
    if (!tipo) return null;
    return (b?.frutas || []).some(f => !f.pega && f.tipo === tipo) ? `fruta-tipo-${tipo}` : null;
  },
  botoes: b => {
    const tipoAjuda = proximaFrutaPedida(b);
    return TIPOS_FRUTA.map((tipo, i) => {
      const info = FRUTAS_LANCHE[tipo];
      const temNaArvore = (b?.frutas || []).some(f => !f.pega && f.tipo === tipo);
      return {
        id: `fruta-tipo-${tipo}`,
        tipo,
        figura: info.figura,
        icone: info.icone,
        rotulo: info.rotulo,
        tecla: String(i + 1),
        desabilitado: !temNaArvore,
        ajuda: tipo === tipoAjuda,
      };
    });
  },
  tocaveis: b => (b?.animacao ? [] : (b?.frutas || []).filter(f => !f.pega).map(f => f.id)),
  alvoAtual: b => {
    const tipoCerto = proximaFrutaPedida(b);
    const f = (b?.frutas || []).find(item => !item.pega && item.tipo === tipoCerto)
      || (b?.frutas || []).find(item => !item.pega);
    if (!f) return null;
    return {
      id: f.id,
      tipo: 'lanche',
      x: f.x,
      y: f.y + 0.2,
      z: f.z,
      parada: { x: f.x, z: f.z },
    };
  },
});
