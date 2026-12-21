// acoes-ptero.js — a barra de espaço do Pteranodonte: decolar, pousar e trocar de dino no ar (Etapa 4A).
import { passoVoar, alvosDoVoo, decolar, pousar } from '../voar.js';

const TEMPO_ABRIR = 0.35; // s para abrir ou fechar as asas
const aproximar = (de, para, k, dt) => de + (para - de) * (1 - Math.exp(-k * dt));

export function criarAcoesPtero({ estadoMissoes, estadoEstrelas, capitulos, aoSom, aoPoeira, aoTrocar }) {
  let abre = 0;       // 0 = asas dobradas, 1 = abertas
  let bate = 1;       // força da batida: forte subindo, quase nada planando
  let inclina = 0;
  let empina = 0;
  let trocaDepois = null; // o dino que entra assim que ele pousar
  let batida = 0;

  /** Espaço. Devolve `false` se não havia o que fazer. */
  function executar(estado, obstaculos) {
    if (!estado.voo || (estado.voo.fase === 'pousando' && !trocaDepois)) {
      if (!decolar(estado)) return false;
      batida = 0;
      aoSom('asa');
      aoPoeira(estado, 5);
      return true;
    }
    if (!pousar(estado, { obstaculos })) return false;
    aoSom('asa');
    return true;
  }

  /** Trocar de dino no ar pousa antes. Devolve `true` se a troca ficou para depois do pouso. */
  function adiarTroca(estado, especie, obstaculos) {
    if (!estado.voo) return false;
    trocaDepois = especie === 'ptero' ? null : especie;
    pousar(estado, { obstaculos });
    return true;
  }

  function passo(estado, entrada, dt, obstaculos) {
    const ev = passoVoar(estado, entrada, dt, { obstaculos, alvos: alvosDoVoo(estadoMissoes, estadoEstrelas, capitulos) });
    const subindo = estado.voo?.fase === 'voando' && estado.voo.vy > 3;
    batida -= dt;
    if (subindo && batida <= 0) { // só na subida, senão a batida vira barulho de fundo
      aoSom('asa');
      batida = 0.6;
    }
    if (ev.pousou) {
      aoSom('passo');
      aoPoeira(estado, 4);
      if (trocaDepois) {
        const especie = trocaDepois;
        trocaDepois = null;
        aoTrocar(especie);
      }
    }
    return ev;
  }

  /** Ajusta a pose e inclina o corpo nas curvas. `null` quando ele está no chão com as asas dobradas. */
  function pose(estado, dino, dt) {
    const v = estado.voo;
    const quer = v && !(v.fase === 'pousando' && v.tempo > v.duracao - TEMPO_ABRIR) ? 1 : 0;
    abre = estado.especie === 'ptero' ? Math.max(0, Math.min(1, abre + (Math.sign(quer - abre) * dt) / TEMPO_ABRIR)) : 0;
    const vy = v?.vy ?? 0;
    const parado = Math.abs(estado.velocidade) < 2;
    bate = aproximar(bate, vy > 2 ? 1.25 : (vy < -3 ? 0.18 : (parado ? 1 : 0.6)), 5, dt);
    inclina = aproximar(inclina, v ? estado.giro * 0.42 : 0, 6, dt);
    empina = aproximar(empina, v ? Math.max(-0.3, Math.min(0.3, -vy * 0.035)) : 0, 5, dt);
    dino.raiz.rotation.order = 'YXZ';
    dino.raiz.rotation.x = abre > 0 ? empina : 0;
    dino.raiz.rotation.z = abre > 0 ? inclina : 0;
    return abre > 0 ? { modo: 'voar', forca: bate, abre: abre * abre * (3 - 2 * abre) } : null;
  }

  return { executar, adiarTroca, passo, pose, trocando: () => trocaDepois };
}
