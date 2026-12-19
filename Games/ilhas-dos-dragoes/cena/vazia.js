// cena/vazia.js — o que a folha 2 põe no lugar do que é da folha 1 (seção 3.8 do plano).
//
// Lugares, bichos, amigos e segredos ficam a mais de 1 km de quem está além da névoa: não são montados.
// Estes objetos têm os mesmos métodos e não fazem nada, para o laço do jogo não ganhar um `if` por linha.

const nada = () => {};

export const lugaresVazios = () => ({ objetos: {}, atualizar: nada, atualizarEstado: nada });

/** `atualizar` devolve as posições dos bichos: aqui, nenhuma. */
export const bichosVazios = () => ({ atualizar: () => ({}) });

export const amigosVazios = () => ({
  atualizar: nada, iniciarVoo: nada, dispararBrincadeira: nada, obterModelo: () => null,
});

export const segredosVazios = () => ({ atualizar: nada });
