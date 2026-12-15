/**
 * cena/familia-visual.js — o que se mexe no Carro da família e nas missões dele (P20, Fase D):
 * pisca na curva, porta-malas, tampa do tanque, sacolas, quem vai no banco de trás, quem espera
 * na calçada e o sorvete. Chamado a cada quadro pelo sincronizador.
 */
import { acenderPisca } from './familia-3d.js';

/** Volante a partir do qual o pisca acende (rad; o máximo é 0,62). */
export const VOLANTE_DO_PISCA = 0.12;

/** Lado do pisca para o estado do carro: 'esquerda', 'direita' ou null. */
export function ladoDoPisca(carro) {
  if (!carro) return null;
  const curva = carro.curvaAssistida?.direcao;
  if (curva === 'esquerda' || curva === 'direita') return curva;
  if (Math.abs(carro.velocidade || 0) < 0.3 || carro.encaixe) return null;
  const volante = carro.volante || 0;
  if (volante > VOLANTE_DO_PISCA) return 'esquerda';
  if (volante < -VOLANTE_DO_PISCA) return 'direita';
  return null;
}

export function criarVisualDaFamilia({ cidade }) {
  let relogio = 0;
  let ladoAtual = null;
  let segurarPisca = 0;

  function carroDaFamilia() {
    const carro = cidade.dinamicos.carro;
    return carro?.userData?.tipo === 'familia' ? carro : null;
  }

  function atualizar(estado, dt, { tempoFixo = null } = {}) {
    const carro = carroDaFamilia();
    if (!carro) return;
    relogio = tempoFixo ?? (relogio + Math.max(0, dt || 0));

    // O pisca segura meio segundo depois da curva, para não piscar só uma vez.
    const lado = ladoDoPisca(estado.carro);
    if (lado) {
      ladoAtual = lado;
      segurarPisca = 0.5;
    } else if (segurarPisca > 0) {
      segurarPisca = Math.max(0, segurarPisca - Math.max(0, dt || 0));
      if (segurarPisca <= 0) ladoAtual = null;
    }
    acenderPisca(carro, ladoAtual, relogio);
  }

  function limpar() {
    ladoAtual = null;
    segurarPisca = 0;
  }

  return { atualizar, limpar };
}
