// Quanto custa um quadro em cada degrau de qualidade (mediana, tela retina de 1440 × 810).
export default async ({ abrir, vai, ev }) => {
  await abrir('?controlado', 1440, 810, 2);
  await vai(1, 0.8, 0.7, false);
  console.log('parada ', await ev('JSON.stringify(__caixa.custo())'));
  await vai(0.6, 0.8, 0.7, true);
  for (const d of [0, 1, 2, 3, 4]) console.log(`cavando, degrau ${d}`, await ev(`(__caixa.aplicar(${d}), __caixa.nitidez().toFixed(2) + ' ' + JSON.stringify(__caixa.custo()))`));
};
