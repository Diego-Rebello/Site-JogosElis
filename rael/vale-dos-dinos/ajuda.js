// ajuda.js — ajuda sob demanda do Vale dos Dinos (seção 3 do PLANO-P21).
// ÚNICO arquivo de rael/vale-dos-dinos/ autorizado a importar shared/fala.js.
// A voz só sai dentro de acionar()/pedirAjuda(), chamada exclusivamente por Enter ou clique no botão de ajuda.

import { definirPreferencia, falar, parar as pararFala, preparar as prepararFala } from '../../shared/fala.js';
import { obterConfiguracoes } from '../../shared/descobertas.js';
import { estaMudo } from '../../shared/sons.js';
import { CAPITULOS_PRONTOS, DINO_POR_COMO, MISSOES, estrelasDisponiveis } from './dados.js';
import { podePegarEstrela } from './estrelas.js';
import { fraseDaAjuda } from './falas.js';
import * as V from './vale.js';

export const DEBOUNCE_AJUDA_S = 0.4;
export const RESET_AJUDA_S = 40;
export const INTERVALO_CHAMAR_S = 60;
const ROTEIRO_MS = 8000; // tempo para o adulto ler a frase, no modo sem fala

export function criarEstadoAjuda() {
  return {
    nivel: 0,
    chaveDoAlvo: null,
    desde: 0,
    falando: false,
    semAvancar: 0,
    ultimoAviso: -Infinity,
    ultimoPedido: -Infinity,
  };
}

/**
 * Resolve o alvo atual da ajuda, na ordem da seção 3.1:
 * 1. Missão atual (entrega se está carregando; senão o item mais perto que falta)
 * 2. Amigo com missão pendente mais perto
 * 3. Estrela mais perto que o dino atual consegue pegar agora
 * 4. Estrela mais perto de outro dino que já nasceu
 * 5. Tudo feito
 */
export function escolherAlvoAjuda({
  salvo = {},
  dino = 'rex',
  x = 0,
  z = 0,
  estadoMissoes = null,
  estadoEstrelas = null,
  capitulos = CAPITULOS_PRONTOS,
} = {}) {
  const nascidos = Array.isArray(salvo.nascidos) ? salvo.nascidos : ['rex'];

  // 1. Missão atual.
  const atual = estadoMissoes?.atual ?? salvo.atual;
  if (atual) {
    const def = MISSOES.find(m => m.id === atual.id && m.ativa);
    if (def) {
      const dest = def.destino.ponto ? V.PONTO_POR_ID[def.destino.ponto] : def.destino;
      const carregando = estadoMissoes?.carregando?.missaoId === def.id;
      const temSeguindo = def.tipo === 'juntar' && (estadoMissoes?.seguindo?.length ?? 0) > 0;
      if ((carregando || temSeguindo) && dest) {
        return {
          tipo: 'missao',
          missaoId: def.id,
          chave: `m:${def.id}:entrega`,
          x: dest.x,
          z: dest.z,
        };
      }
      let melhor = null;
      let melhorDist = Infinity;
      for (let i = 0; i < def.itens.length; i += 1) {
        if (atual.itens?.[i]) continue;
        if (def.tipo === 'juntar' && estadoMissoes?.seguindo?.includes(i)) continue;
        const p = V.PONTO_POR_ID[def.itens[i]];
        if (!p) continue;
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < melhorDist) {
          melhorDist = d;
          melhor = { x: p.x, z: p.z, i };
        }
      }
      if (melhor) {
        return {
          tipo: 'missao',
          missaoId: def.id,
          chave: `m:${def.id}:item:${melhor.i}`,
          x: melhor.x,
          z: melhor.z,
        };
      }
    }
  }

  // 2. Amigo com missão pendente (dos capítulos prontos e ativas) mais perto.
  const feitas = estadoMissoes?.concluidas ?? salvo.missoes ?? {};
  let amigoAlvo = null;
  let amigoDist = Infinity;
  for (const m of MISSOES) {
    if (!m.ativa || m.capitulo > capitulos || feitas[m.id]?.feita) continue;
    const p = V.PONTO_POR_ID[m.amigo];
    if (!p) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < amigoDist) {
      amigoDist = d;
      amigoAlvo = { tipo: 'amigo', missaoId: m.id, chave: `amigo:${m.id}`, x: p.x, z: p.z };
    }
  }
  if (amigoAlvo) return amigoAlvo;

  // 3. Estrela mais perto que o dino atual consegue pegar agora.
  const pegas = estadoEstrelas?.pegas ?? new Set(salvo.estrelas ?? []);
  const caidas = estadoEstrelas?.caidas ?? new Set();
  const disp = estrelasDisponiveis(capitulos);

  let estrelaAlvo = null;
  let estrelaDist = Infinity;
  for (const e of disp) {
    if (pegas.has(e.id)) continue;
    const podeAgora = podePegarEstrela(e, { especie: dino, caida: caidas.has(e.id), quebrada: estadoEstrelas?.quebradas?.has(e.id) })
      || (e.como === 'rugido' && dino === 'rex')
      || (e.como === 'cabecada' && dino === 'tri');
    if (!podeAgora) continue;
    const d = Math.hypot(e.x - x, e.z - z);
    if (d < estrelaDist) {
      estrelaDist = d;
      estrelaAlvo = { tipo: 'estrela', estrelaId: e.id, chave: `e:${e.id}`, x: e.x, z: e.z };
    }
  }
  if (estrelaAlvo) return estrelaAlvo;

  // 4. Estrela mais perto de outro dino que já nasceu.
  let outraAlvo = null;
  let outraDist = Infinity;
  for (const e of disp) {
    if (pegas.has(e.id)) continue;
    const esp = DINO_POR_COMO[e.como];
    if (!esp || esp === dino || !nascidos.includes(esp)) continue;
    const d = Math.hypot(e.x - x, e.z - z);
    if (d < outraDist) {
      outraDist = d;
      outraAlvo = {
        tipo: 'estrelaOutroDino',
        estrelaId: e.id,
        especieNecessaria: esp,
        chave: `e:${e.id}:${esp}`,
        x: e.x,
        z: e.z,
      };
    }
  }
  if (outraAlvo) return outraAlvo;

  return { tipo: 'tudo', chave: 'tudo' };
}

/**
 * Máquina pura da ajuda (tabela 3.1).
 */
export function pedirAjuda(estado, { alvo = null, agora = 0 } = {}) {
  if (agora - estado.ultimoPedido < DEBOUNCE_AJUDA_S) {
    return { ignorado: true, calar: false, fala: null, mostrar: [], nivel: estado.nivel };
  }
  estado.ultimoPedido = agora;

  if (estado.falando) {
    estado.falando = false;
    return { ignorado: false, calar: true, fala: null, mostrar: [], nivel: estado.nivel };
  }

  const chave = alvo?.chave ?? null;
  if (chave !== estado.chaveDoAlvo || agora - estado.desde >= RESET_AJUDA_S) {
    estado.nivel = 0;
  }

  estado.nivel = Math.min(3, estado.nivel + 1);
  estado.chaveDoAlvo = chave;
  estado.desde = agora;

  const fala = fraseDaAjuda(alvo, estado.nivel);
  const mostrar = !alvo || alvo.tipo === 'tudo'
    ? []
    : estado.nivel === 1
      ? ['pegadas']
      : estado.nivel === 2
        ? ['pegadas', 'facho']
        : ['pegadas', 'facho', 'camera'];

  return { ignorado: false, calar: false, fala, mostrar, nivel: estado.nivel };
}

/**
 * Avança o relógio de silêncio: após 40 s sem avançar, pisca o botão (1× por minuto), sem som.
 */
export function avancarAjuda(estado, { dt = 0, avancou = false, agora = 0 } = {}) {
  if (avancou) {
    estado.nivel = 0;
    estado.chaveDoAlvo = null;
    estado.semAvancar = 0;
    return { chamar: false };
  }
  estado.semAvancar += Math.max(0, dt);
  if (estado.semAvancar >= RESET_AJUDA_S && agora - estado.ultimoAviso >= INTERVALO_CHAMAR_S) {
    estado.semAvancar = 0;
    estado.ultimoAviso = agora;
    return { chamar: true };
  }
  return { chamar: false };
}

/** Controlador com a única ligação à voz (shared/fala.js). */
export function criarControladorAjuda({ aoEstado = null, aoRoteiro = null, aoMostrar = null } = {}) {
  const estado = criarEstadoAjuda();
  let geracao = 0;
  let timerChamando = 0;
  let timerRoteiro = 0;

  function notificarEstado(valor) {
    aoEstado?.(valor);
  }

  function parar() {
    geracao += 1;
    clearTimeout(timerChamando);
    clearTimeout(timerRoteiro);
    estado.falando = false;
    pararFala();
    aoRoteiro?.('');
    notificarEstado('');
  }

  async function preparar() {
    try {
      const cfg = obterConfiguracoes();
      definirPreferencia(cfg.voz);
    } catch {
      definirPreferencia('auto');
    }
    await prepararFala();
  }

  function acionar({ alvo, agora = performance.now() / 1000 } = {}) {
    const res = pedirAjuda(estado, { alvo, agora });
    if (res.ignorado) return res;
    if (res.calar) {
      parar();
      return res;
    }

    clearTimeout(timerChamando);
    clearTimeout(timerRoteiro);
    aoMostrar?.(res.mostrar, alvo);
    aoRoteiro?.('');

    const mudo = estaMudo();
    if (!res.fala || mudo) {
      estado.falando = false;
      notificarEstado('');
      return res;
    }

    const minha = ++geracao;
    estado.falando = true;
    notificarEstado('falando');
    falar({ texto: res.fala }).then((como) => {
      if (minha !== geracao) return;
      estado.falando = false;
      notificarEstado('');
      if (como === 'sem-fala') {
        aoRoteiro?.(res.fala);
        timerRoteiro = setTimeout(() => aoRoteiro?.(''), ROTEIRO_MS);
      }
    });
    return res;
  }

  function atualizar(dt, { avancou = false, agora = performance.now() / 1000 } = {}) {
    const r = avancarAjuda(estado, { dt, avancou, agora });
    if (r.chamar && !estado.falando) {
      notificarEstado('chamando');
      clearTimeout(timerChamando);
      timerChamando = setTimeout(() => {
        if (!estado.falando) notificarEstado('');
      }, 4000);
    }
    return r;
  }

  return {
    estado,
    preparar,
    parar,
    acionar,
    atualizar,
  };
}
