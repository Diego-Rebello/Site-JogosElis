// Joga com o mouse de verdade, em tempo real, e confere o que uma criança faria.
export default async ({ abrir, ev, cmd, esperar, foto }) => {
  const rato = (type, x, y, buttons = 0) => cmd('Input.dispatchMouseEvent', { type, x, y, button: buttons || type === 'mouseReleased' ? 'left' : 'none', buttons, clickCount: 1 });
  const onde = async () => JSON.parse(await ev('JSON.stringify([__caixa.m.concha.x, __caixa.m.concha.z])'));
  const conferir = (sim, nome) => console.log(sim ? 'OK  ' : 'FAIL', nome);
  const tela = async (x, z) => JSON.parse(await ev(`(() => { const c = __caixa.camera, v = c.position.clone().set(${x}, .72, ${z}).project(c); return JSON.stringify([(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]); })()`));
  await abrir('', 1440, 810, 1);
  await esperar(1500);

  await rato('mouseMoved', 760, 480); await esperar(1500);
  const [ax, az] = await onde();
  await rato('mousePressed', 760, 480, 1); await esperar(4000);
  const [bx, bz] = await onde();
  conferir(Math.hypot(ax - bx, az - bz) < 0.08, `segurar parado não anda (${Math.hypot(ax - bx, az - bz).toFixed(3)})`);
  await rato('mouseReleased', 760, 480); await esperar(500);
  conferir(!(await ev(`document.getElementById('mostra').hidden`)), 'com a concha cheia, o mousezinho ensina a despejar');

  await rato('mousePressed', 48, 48, 1); await esperar(80); await rato('mouseReleased', 48, 48); await esperar(400);
  conferir((await ev('location.pathname')).includes('escavadeira'), 'um clique na casinha não sai do jogo');

  // O canal do lago ao barco, num arrasto de 5 s.
  const [x0, y0] = await tela(-2.7, -1.6), [x1, y1] = await tela(2.1, 1.15);
  await rato('mousePressed', x0, y0, 1);
  for (let i = 0; i <= 100; i += 1) { await rato('mouseMoved', x0 + ((x1 - x0) * i) / 100, y0 + ((y1 - y0) * i) / 100, 1); await esperar(50); }
  await rato('mouseReleased', x1, y1);
  const t0 = Date.now();
  let pronto = 0, boiou = 0;
  while (Date.now() - t0 < 32000 && !boiou) {
    await esperar(250);
    if (!pronto && await ev(`__caixa.m.modo === 'passeia'`)) { pronto = Date.now(); await foto('12-canal-pronto'); }
    if (await ev('__caixa.coisas.barcos[0].boia')) boiou = Date.now();
  }
  conferir(pronto > 0 && boiou > 0, `canal pronto ${((pronto - t0) / 1000).toFixed(1)} s depois de soltar; barco boiou aos ${((boiou - t0) / 1000).toFixed(1)} s`);
  await esperar(4000);
  await foto('13-barco-boiando');
  await rato('mousePressed', 48, 48, 1); await esperar(1500);
  conferir(!(await ev('location.pathname')).includes('escavadeira'), 'segurar a casinha volta para o início');
};
