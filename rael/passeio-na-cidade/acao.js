/**
 * acao.js — lógica pura da ação de 3 passos comum aos veículos de trabalho (seção 1.3 e 2.5).
 *
 * Regras:
 * - 3 passos no total; cada passo anima 0,8 s.
 * - Um toque durante a animação fica guardado (no máximo 1).
 * - Segurar o botão/tecla dispara 1 passo a cada 0,9 s.
 * - Depois de 8 s sem tocar, emite `acaoLembrete` uma vez só.
 *
 * Módulo puro: sem three, sem DOM.
 */

export const PASSOS_ACAO = 3;
export const DURACAO_PASSO_ACAO = 0.8;
export const INTERVALO_SEGURAR_ACAO = 0.9;
export const TEMPO_LEMBRETE_ACAO = 8;

export const FALAS_LEMBRETE_ACAO = Object.freeze({
  gasolina: 'Aperta o botão para encher o tanque!',
  sacolas: 'Aperta o botão das sacolas!',
  agua: 'Aperta o botão da água!',
  cimento: 'Aperta o botão do cimento!',
  combustivel: 'Aperta o botão para abastecer!',
  maca: 'Aperta o botão da maca!',
  cesta: 'Aperta o botão da cesta!',
  balde: 'Aperta o botão da água!',
  gancho: 'Aperta o botão do gancho!',
  soltar: 'Aperta o botão para soltar a caixa!',
  foto: 'Aperta o botão da foto!',
});

export const BOTOES_ACAO = Object.freeze({
  gasolina: Object.freeze({ icone: '⛽', label: 'Encher', ariaLabel: 'Encher o tanque' }),
  sacolas: Object.freeze({ icone: '🛍️', label: 'Sacola', ariaLabel: 'Pôr uma sacola no porta-malas' }),
  agua: Object.freeze({ icone: '🔥💧', label: 'Água', ariaLabel: 'Jogar água' }),
  cimento: Object.freeze({ icone: '🪣', label: 'Cimento', ariaLabel: 'Despejar cimento' }),
  combustivel: Object.freeze({ icone: '⛽', label: 'Abastecer', ariaLabel: 'Abastecer combustível' }),
  maca: Object.freeze({ icone: '🚑', label: 'Maca', ariaLabel: 'Pegar o paciente com a maca' }),
  cesta: Object.freeze({ icone: '🧺', label: 'Cesta', ariaLabel: 'Descer a cesta do helicóptero' }),
  balde: Object.freeze({ icone: '🔥💧', label: 'Água', ariaLabel: 'Soltar a água do balde' }),
  gancho: Object.freeze({ icone: '📦', label: 'Gancho', ariaLabel: 'Descer o gancho para pegar a caixa' }),
  soltar: Object.freeze({ icone: '📦', label: 'Soltar', ariaLabel: 'Soltar a caixa' }),
  foto: Object.freeze({ icone: '📷', label: 'Foto', ariaLabel: 'Tirar a foto' }),
});

/** Quantos passos a ação tem: 3 (como sempre) ou o `total` dela (as sacolas do mercado). */
export function passosDaAcao(acao) {
  return acao?.total || PASSOS_ACAO;
}

/**
 * Cria o estado inicial da ação pendente (ou em andamento, via `?acao=`). `total` muda o número
 * de passos (P20, D3: uma sacola por toque); com 3 o estado fica igual ao de antes.
 */
export function criarAcao(acao, { passoInicial = 0, animando = 0, total = PASSOS_ACAO } = {}) {
  const totalSeguro = Math.max(1, Math.floor(total) || PASSOS_ACAO);
  const passo = Math.max(0, Math.min(totalSeguro, Math.floor(passoInicial) || 0));
  return {
    acao,
    ...(totalSeguro !== PASSOS_ACAO ? { total: totalSeguro } : {}),
    passo,
    animando: Math.max(0, Number(animando) || 0),
    guardado: 0,
    parado: 0,
    segurandoTempo: 0,
    lembrado: false,
  };
}

/**
 * Avança a ação de 3 passos por `dt` segundos com `{ acaoToque, acaoSegurando }`.
 * Devolve `{ acao, eventos }`. Quando os 3 passos terminam, `acao` vira `null`.
 */
export function avancarAcao(acaoAtual, dt, entrada = {}) {
  if (!acaoAtual) return { acao: null, eventos: [] };

  const dtSeguro = Math.max(0, Number(dt) || 0);
  const acao = { ...acaoAtual };
  const eventos = [];
  const toque = Boolean(entrada?.acaoToque);
  const segurando = Boolean(entrada?.acaoSegurando);
  const total = passosDaAcao(acao);

  const iniciarPasso = () => {
    if (acao.passo >= total) return false;
    acao.passo += 1;
    acao.animando = DURACAO_PASSO_ACAO;
    acao.parado = 0;
    eventos.push({
      tipo: 'acaoPasso',
      acao: acao.acao,
      passo: acao.passo,
      total,
    });
    return true;
  };

  if (toque) {
    acao.parado = 0;
    acao.segurandoTempo = 0;
    if (acao.animando > 0) {
      if (acao.passo < total) acao.guardado = 1;
    } else {
      iniciarPasso();
    }
  } else if (segurando) {
    acao.parado = 0;
    acao.segurandoTempo += dtSeguro;
    if (acao.segurandoTempo + 1e-6 >= INTERVALO_SEGURAR_ACAO && acao.passo < total) {
      acao.segurandoTempo -= INTERVALO_SEGURAR_ACAO;
      if (acao.animando <= 0) iniciarPasso();
      else acao.guardado = 1;
    }
  } else {
    acao.segurandoTempo = 0;
  }

  if (acao.animando > 0) {
    acao.animando = Math.max(0, acao.animando - dtSeguro);
    if (acao.animando <= 1e-9) {
      acao.animando = 0;
      if (acao.passo >= total) {
        eventos.push({ tipo: 'acaoConcluida', acao: acao.acao });
        return { acao: null, eventos };
      }
      if (acao.guardado > 0) {
        acao.guardado = 0;
        iniciarPasso();
      }
    }
  } else if (!toque && !segurando) {
    acao.parado += dtSeguro;
    if (!acao.lembrado && acao.parado + 1e-6 >= TEMPO_LEMBRETE_ACAO) {
      acao.lembrado = true;
      eventos.push({ tipo: 'acaoLembrete', acao: acao.acao });
    }
  }

  return { acao, eventos };
}
