// O caminhão inteiro, com o relógio na mão: enche com conchas de verdade, vai, vira e volta.
export default async ({ abrir, vai, ev, foto, esperar }) => {
  await abrir('?controlado');
  const antes = await ev('__caixa.volume()');
  const c = () => ev('JSON.parse(JSON.stringify({ e: __caixa.caminhao.estado, x: +__caixa.caminhao.x.toFixed(2), carga: +__caixa.caminhao.carga.toFixed(4), viagens: __caixa.caminhao.viagens }))');
  await vai(1.5, 0.3, 0.6, false);
  await esperar(1000);
  await foto('c1-estacionado');
  for (let k = 0; k < 6 && (await c()).e === 'espera'; k += 1) {
    await vai(0.1, 0.3 + k * 0.3, 0.6, true); await vai(2.4, 0.3 + k * 0.3, 0.6, false);
    await vai(0.1, -0.2, 2.15, true); await vai(1.35, -0.2, 2.15, false);
    if (k === 0) await foto('c2-enchendo');
    await vai(1.6, -0.2, 2.15, false);
    console.log('concha', k + 1, JSON.stringify(await c()));
  }
  await foto('c3-de-re');
  for (let k = 0; k < 40 && (await c()).e === 'sai'; k += 1) await vai(0.25, 0.3, 0.4, false);
  await vai(1.9, 0.3, 0.4, false);
  await foto('c4-virando');
  await vai(1.2, 0.3, 0.4, false);
  await foto('c4b-virando');
  for (let k = 0; k < 60 && (await c()).e !== 'espera'; k += 1) await vai(0.25, 0.3, 0.4, false);
  await foto('c5-voltou');
  console.log('fim', JSON.stringify(await c()), 'areia', antes.toFixed(4), (await ev('__caixa.volume()')).toFixed(4));
  // Daqui para baixo a carga é posta à mão, só para ver o monte crescer.
  for (let v = 2; v <= 7; v += 1) {
    await ev('__caixa.caminhao.carga = 0.067, 0');
    for (let k = 0; k < 40 && (await c()).viagens < v; k += 1) await vai(0.5, 0.3, 0.4, false);
  }
  await foto('c6-sete-viagens');
  await ev('__caixa.m.carga = 0.022, 0');
  for (let k = 0; k < 7; k += 1) await vai(0.1, 0.3, 0.4, false);
  await foto('c7-chamando');
};
