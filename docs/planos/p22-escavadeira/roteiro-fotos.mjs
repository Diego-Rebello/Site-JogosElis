export default async ({ abrir, vai, foto }) => {
  await abrir('?controlado');
  await vai(1.5, 0.75, 0.75, false);
  await foto('1-inicio');
  await vai(0.55, 0.75, 0.75, true);
  await vai(0.5, 0.7, 0.55, true);
  await foto('2-cavando');
  await vai(1.2, 0.2, 1.4, false);
  await foto('3-carregando');
  await vai(0.75, 0.2, 1.4, true);
  await foto('4-despejando');
  await vai(2, 0.2, 1.4, false);
  for (let i = 0; i <= 40; i += 1) await vai(0.22, -2.75 + (4.8 * i) / 40, -1.75 + (2.9 * i) / 40, true);
  await foto('5-canal');
  await vai(14, 0.6, -0.9, false);
  await foto('6-rio');
};
