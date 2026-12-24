// As fotos do plano, com o relógio na mão.
export default async ({ abrir, vai, por, foto, ev, esperar }) => {
  await abrir('?controlado');
  const antes = await ev('__caixa.volume()');
  await vai(1.5); await esperar(1000); await foto('f1-inicio');
  await vai(0.6, null, null, 'cava'); await foto('f2-cavando');
  await vai(1.2, -0.9, 1.2); await foto('f3-carregando');
  await vai(0.8, -0.9, 1.2, 'solta'); await foto('f4-soltando');
  await vai(2);
  await por(0.8, 0.13, Math.atan2(5.6, 3.1)); await vai(0.6); await vai(0.6, null, null, 'cava'); await vai(3, null, null, 'cava', -1); await foto('f5-canal-de-re');
  await por(1.9, -2.2, 1.65); await vai(1); await vai(1, null, null, 'cava'); await vai(0.8, null, null, 'cava', 0, 1); await foto('f6-castelo');
  await vai(1.5);
  // Os cantos: a máquina e a concha têm que aparecer.
  for (const [nome, x, z, f] of [['f7-canto-frente-dir', 4, 2.8, 0.8], ['f8-canto-fundo-dir', 4, -2.8, 2.4], ['f9-canto-fundo-esq', -4, -2.8, -2.4], ['f10-frente-esq', -4, 2.07, -0.8]]) { await por(x, z, f); await vai(3); await foto(nome); }
  console.log('areia no começo e no fim:', antes.toFixed(4), (await ev('__caixa.volume()')).toFixed(4));
};
