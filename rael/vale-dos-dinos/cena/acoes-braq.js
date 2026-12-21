// acoes-braq.js — o que a barra de espaço faz com o Braquiossauro: pescoço, banho (M7) e escorregador (M8).
//
// Cada gesto tem três tempos: ele para e vira para o alvo, faz, e solta. A missão só conta no fim do gesto:
// quem sai do jogo no meio encontra o filhote onde estava, e nada se perde.
import { pegarEstrelasComPescoco } from '../estrelas.js';
import { acionarEscorregador, alvoDoBanho, alvoDoEscorregador, esguicharBanho } from '../missoes.js';
import * as V from '../vale.js';

const VEL_VIRAR = 200;      // graus por segundo: a câmera acompanha sem tranco
const FOLGA_BANHO = 38;     // para ao lado do filhote, senão o próprio pescoço tapa o banho; a cabeça vira o resto
/** Mais perto que isto, a cabeça dele ficaria dentro do filhote em cima da pedra: antes, dá um passinho para trás. */
export const LONGE_DA_PEDRA = 4.4;
const TEMPO_MAX_RECUO = 1.2; // se algo atrás segurar, desce daqui mesmo
const TEMPO_POSE = 0.3;
const TEMPO_ESTICAR = 0.8;
const TEMPO_JATO = 0.6;

const diferenca = (para, de) => ((para - de + 540) % 360) - 180;
const suave = u => u * u * (3 - 2 * u);

/** Vira `estadoAndar` para o alvo; devolve quantos graus ainda faltam para a cabeça. */
export function virarPara(estadoAndar, alvo, dt, folga = 0) {
  const quer = (Math.atan2(alvo.x - estadoAndar.x, -(alvo.z - estadoAndar.z)) * 180) / Math.PI;
  const erro = diferenca(quer, estadoAndar.rumo);
  const sobra = Math.max(0, Math.abs(erro) - folga);
  const anda = Math.sign(erro) * Math.min(sobra, VEL_VIRAR * dt);
  estadoAndar.rumo = (estadoAndar.rumo + anda + 360) % 360;
  return { falta: erro - anda, alinhado: sobra <= VEL_VIRAR * dt };
}

export function criarAcoesBraq({ estadoMissoes, estadoEstrelas, salvo, fase3, capitulos, aoSom, aoPegarEstrelas, aoEntregar, aoConcluir, tracarRota }) {
  let gesto = null; // { tipo, tempo, fase, forca, alvo, olhar }

  function executar(estadoAndar) {
    if (gesto) return;
    const onde = { x: estadoAndar.x, z: estadoAndar.z, especie: 'braq', nascidos: salvo.nascidos };
    const pedra = alvoDoEscorregador(estadoMissoes, onde);
    const filhote = pedra ? null : alvoDoBanho(estadoMissoes, onde);
    if (pedra || filhote) {
      estadoAndar.velocidade = 0; // andando, ele saía de baixo do filhote
      estadoAndar.tempoFrente = 0;
      estadoAndar.giro = 0;
      gesto = { tipo: pedra ? 'escorregador' : 'banho', alvo: pedra ?? filhote, tempo: 0, fase: 'virar', forca: 0, olhar: 0 };
      aoSom('mola');
      return;
    }
    const pegou = pegarEstrelasComPescoco(estadoEstrelas, { ...onde, rumo: estadoAndar.rumo, capitulos });
    const temAgua = (estadoMissoes.aguaNaBoca ?? 0) > 0 && pegou.coletadas.length === 0;
    gesto = { tipo: temAgua ? 'graca' : 'esticar', alvo: null, tempo: 0, fase: 'fazer', forca: 0, olhar: 0, jorrou: false };
    if (!temAgua) aoSom('mola');
    if (pegou.coletadas.length > 0) aoPegarEstrelas(pegou);
  }

  function contar(resultado, sons) {
    sons.forEach(aoSom);
    for (const e of resultado.entregou) aoEntregar(e);
    if (resultado.concluiu) aoConcluir(resultado.concluiu);
  }

  function passoComAlvo(estadoAndar, dino, dt) {
    const g = gesto;
    const onde = { x: estadoAndar.x, z: estadoAndar.z, especie: 'braq', nascidos: salvo.nascidos };
    if (g.fase === 'recuar') {
      const perto = Math.hypot(g.alvo.x - estadoAndar.x, g.alvo.z - estadoAndar.z) < LONGE_DA_PEDRA;
      if (perto && g.tempo < TEMPO_MAX_RECUO) return;
      estadoAndar.velocidade = 0;
      g.fase = 'virar';
      g.tempo = 0;
      g.recuou = true;
    }
    if (g.fase === 'virar') {
      const { falta, alinhado } = virarPara(estadoAndar, g.alvo, dt, g.tipo === 'banho' ? FOLGA_BANHO : 0);
      if (g.tipo === 'escorregador' && !g.recuou) {
        if (alinhado) Object.assign(g, { fase: 'recuar', tempo: 0 });
        return;
      }
      g.forca = suave(Math.min(1, g.tempo / TEMPO_POSE));
      if (g.tipo === 'banho') g.olhar = (-falta * Math.PI / 180) * g.forca; // rumo cresce para a direita; o osso, para a esquerda
      if (alinhado && g.tempo >= TEMPO_POSE) g.fase = 'pronto'; // mais um quadro, para o desenho chegar à pose final
      return;
    }
    if (g.fase === 'pronto') {
      g.fase = 'fazer';
      const soltar = () => { g.fase = 'soltar'; g.tempo = 0; };
      if (g.tipo === 'banho') {
        aoSom('jato');
        fase3.iniciarJato(dino, g.alvo, {
          aoChegar: () => {
            contar(esguicharBanho(estadoMissoes, onde), ['respingo', 'risadinha', 'acerto']);
            soltar();
          },
        });
      } else {
        fase3.iniciarEscorregador(g.alvo.indice, dino, {
          tracarRota,
          aoTerminar: () => {
            contar(acionarEscorregador(estadoMissoes, onde), ['risadinha', 'acerto']);
            soltar();
          },
        });
      }
      return;
    }
    if (g.fase === 'soltar') {
      const resta = Math.max(0, 1 - g.tempo / TEMPO_POSE);
      if (g.tipo === 'banho' && g.forca > 0) g.olhar *= suave(resta) / g.forca;
      g.forca = suave(resta);
      if (resta === 0) gesto = null;
    }
  }

  /** Um quadro. Chamar antes de posar o dino. */
  function atualizar(estadoAndar, dino, dt) {
    if (!gesto) return;
    gesto.tempo += dt;
    if (gesto.alvo) {
      passoComAlvo(estadoAndar, dino, dt);
      return;
    }
    const dura = gesto.tipo === 'graca' ? TEMPO_JATO : TEMPO_ESTICAR;
    gesto.forca = Math.sin(Math.min(1, gesto.tempo / dura) * Math.PI);
    if (gesto.tipo === 'graca' && !gesto.jorrou && gesto.tempo >= dura * 0.3) {
      gesto.jorrou = true;
      aoSom('jato');
      fase3.iniciarJato(dino, null);
    }
    if (gesto.tempo >= dura) gesto = null;
  }

  return {
    executar,
    atualizar,
    ativo: () => Boolean(gesto),
    /** Virando, molhando ou com filhote nas costas, o dino espera parado e não troca. */
    ocupado: () => Boolean(gesto?.alvo) && gesto.fase !== 'soltar',
    /** O que as setas valem agora: nada, ou o passinho para trás. */
    entrada: () => (gesto?.fase === 'recuar' ? { tras: true } : {}),
    cancelar() { gesto = null; },
    pose: () => (gesto
      ? { modo: gesto.tipo === 'escorregador' ? 'escorregador' : 'esticar', forca: gesto.forca, olhar: gesto.olhar }
      : null),
  };
}
