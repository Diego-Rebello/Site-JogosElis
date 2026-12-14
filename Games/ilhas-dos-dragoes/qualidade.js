// qualidade.js — medição da qualidade Automática em voo (módulo puro).

/** Estado inicial do medidor automático de qualidade (começa no Normal). */
export function criarMedidorQualidadeAuto() {
  return {
    ilhaAtual: null,
    medindo: true,
    segundos: 0,
    quadros: 0,
    ruinsSeguidas: 0,
    rebaixado: false,
  };
}

/**
 * Atualiza a janela de 5 s de voo do modo Automático (PLANO-J16-VISUAL, Etapa C1).
 * Mede novamente ao mudar de ilha e só rebaixa para o Leve após 2 medidas ruins seguidas (> 22 ms),
 * evitando rebaixar por um tropeço isolado de carregamento.
 */
export function atualizarMedidorQualidadeAuto(
  medidor,
  { dt = 0, voando = false, ilhaId = null, limiteMs = 22, janelaS = 5 } = {},
) {
  if (!medidor || medidor.rebaixado) {
    return { medidor, rebaixar: false };
  }

  let atual = medidor;
  if (ilhaId && ilhaId !== atual.ilhaAtual) {
    atual = {
      ...atual,
      ilhaAtual: ilhaId,
      medindo: true,
      segundos: 0,
      quadros: 0,
    };
  }

  if (!atual.medindo || !voando || dt <= 0) {
    return { medidor: atual, rebaixar: false };
  }

  const segundos = atual.segundos + dt;
  const quadros = atual.quadros + 1;
  if (segundos < janelaS) {
    return {
      medidor: { ...atual, segundos, quadros },
      rebaixar: false,
    };
  }

  const msMedio = (segundos / quadros) * 1000;
  if (msMedio > limiteMs) {
    const ruinsSeguidas = atual.ruinsSeguidas + 1;
    if (ruinsSeguidas >= 2) {
      return {
        medidor: {
          ...atual,
          medindo: false,
          segundos: 0,
          quadros: 0,
          ruinsSeguidas,
          rebaixado: true,
        },
        rebaixar: true,
      };
    }
    return {
      medidor: {
        ...atual,
        medindo: true,
        segundos: 0,
        quadros: 0,
        ruinsSeguidas,
      },
      rebaixar: false,
    };
  }

  return {
    medidor: {
      ...atual,
      medindo: false,
      segundos: 0,
      quadros: 0,
      ruinsSeguidas: 0,
    },
    rebaixar: false,
  };
}
