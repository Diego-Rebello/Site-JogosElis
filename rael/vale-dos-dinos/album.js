// album.js — o que o vale conta para o álbum do Rael (PURO: sem three e sem DOM).

/** O retrato do que já foi feito, a partir do estado do jogo. Quem guarda o maior é `conquistas-descobertas.js`. */
export function feitosDoVale(estadoEstrelas, estadoMissoes) {
  const itens = id => (estadoMissoes.atual?.id === id ? estadoMissoes.atual.itens : estadoMissoes.parciais[id]) ?? [];
  const feita = id => Boolean(estadoMissoes.concluidas[id]?.feita);
  const quantos = (id, total) => (feita(id) ? total : itens(id).filter(Boolean).length);
  return {
    estrelas: estadoEstrelas.pegas.size,
    filhotes: quantos('m5', 3),
    esqueleto: feita('m9') ? 1 : 0,
    argolas: quantos('m10', 5),
    festa: feita('m12') ? 1 : 0,
  };
}
