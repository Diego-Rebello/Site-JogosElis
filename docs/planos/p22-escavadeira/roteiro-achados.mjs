// O dinossauro, o baú e o morro: de verdade, com a concha, e a festa quando aparecem.
export default async ({ abrir, vai, por, foto, ev, esperar }) => {
  await abrir('?controlado');
  const antes = await ev('__caixa.volume()');
  await vai(0.5); await esperar(900);
  const dino = async () => +(await ev('__caixa.coisas.dino.visto')).toFixed(2);
  // Risca de fora para dentro e joga a areia longe, como o teste.
  await por(-2.7, 1.5, -Math.PI / 2); await vai(1); await foto('d1-dino-escondido');
  for (let k = 0; k < 14 && !(await ev('__caixa.coisas.dino.acordou')); k += 1) {
    const z = 0.75 + (k % 7) * 0.27;
    await vai(0.5, -4.35, z); await vai(1.2, -4.3, z, 'cava'); await vai(1.2, -3.55, z, 'cava'); await vai(0.2, -3.55, z);
    await vai(0.1, -2, 0, 'solta'); await vai(1.4, -2, 0);
    console.log('viagem', k + 1, 'à mostra', await dino());
  }
  await vai(1.4, -2.4, 0.3); await foto('d2-dino-achado'); await vai(3); await por(-2.1, 0.2, -0.95); await vai(1.5, -1.6, 1.4); await foto('d2b-dino-perto');
  await por(3.2, 1.75, 0.8); await vai(1); await foto('d3-x');
  for (let k = 0; k < 4 && await ev('__caixa.coisas.barcos[2].enterrado'); k += 1) { await vai(1.2, 4.1, 2.65, 'cava'); await vai(1, 3.95, 2.5, 'cava'); console.log('baú, cavada', k + 1); } await foto('d4-bau'); await vai(2); await foto('d4b-bau');
  console.log('baú enterrado?', await ev('__caixa.coisas.barcos[2].enterrado'));
  await por(0.1, 0.1, Math.PI); await vai(0.6); await vai(0.8, 0.1, -1.5, 'cava'); await vai(1.5, 0.1, -1.7, 'cava'); await vai(1.2, 0.1, -0.9, 'cava'); await vai(1.2); await foto('d5-cachoeira');
  await vai(3); await foto('d6-cachoeira-depois');
  console.log('areia', antes.toFixed(4), (await ev('__caixa.volume()')).toFixed(4));
};
