// suavizar.js — aproxima um valor do alvo no mesmo ritmo em qualquer tela (30, 60 ou 120 Hz).

/**
 * `rapidez` em 1/s: a cada segundo, a distância até o alvo fica `e^-rapidez` vezes menor. Na primeira
 * chamada o valor já nasce no alvo: um mundo salvo com a cachoeira congelada abre congelado.
 */
export function criarSuavizador(rapidez) {
  let ultimoT = null;
  return (t, atual, alvo) => {
    const dt = ultimoT === null ? Infinity : Math.min(0.1, Math.max(0, t - ultimoT));
    ultimoT = t;
    return atual + (alvo - atual) * (1 - Math.exp(-rapidez * dt));
  };
}
