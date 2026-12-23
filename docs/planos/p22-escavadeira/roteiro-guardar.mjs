// Em tempo real, com o mouse: enche o caminhão, recarrega no meio da brincadeira, e a caixa volta igual. Depois, areia nova.
export default async ({ abrir, ev, cmd, esperar, foto }) => {
  const rato = (type, x, y, buttons = 0) => cmd('Input.dispatchMouseEvent', { type, x, y, button: buttons || type === 'mouseReleased' ? 'left' : 'none', buttons, clickCount: 1 });
  const conferir = (sim, nome) => console.log(sim ? 'OK  ' : 'FAIL', nome);
  const tela = async (x, y, z) => JSON.parse(await ev(`(() => { const c = __caixa.camera, v = c.position.clone().set(${x}, ${y}, ${z}).project(c); return JSON.stringify([(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]); })()`));
  const clicar = async ([x, y]) => { await rato('mouseMoved', x, y); await esperar(60); await rato('mousePressed', x, y, 1); await esperar(90); await rato('mouseReleased', x, y); };
  const parou = async (ms = 9000) => { const t = Date.now(); await esperar(300); while (Date.now() - t < ms && await ev(`__caixa.m.modo !== 'passeia'`)) await esperar(100); };
  const recarregar = async () => { await esperar(400); for (let i = 0; i < 100; i += 1) { await esperar(100); if (await ev('Boolean(window.__caixa) && !window.__velha').catch(() => false)) return; } throw new Error('não recarregou'); };
  await abrir('', 1440, 810, 1);
  await esperar(1200);

  // Clica no telhado do caminhão com a concha vazia: só buzina. Cheia: despeja na caçamba.
  const telhado = await tela(0.4, 1.3, 2.15);
  await clicar(telhado); await esperar(700);
  conferir(await ev('__caixa.caminhao.carga === 0 && __caixa.m.cavadas === 0'), 'concha vazia no caminhão só buzina');
  for (let k = 0; k < 2; k += 1) {
    await clicar(await tela(0.6 + k * 0.4, 0.75, 0.5)); await parou();
    await clicar(telhado); await parou(); await esperar(700);
  }
  const carga = await ev('__caixa.caminhao.carga');
  conferir(carga > 0.03, `duas conchas na caçamba, clicando no telhado (${carga.toFixed(4)})`);

  const resumo = `JSON.stringify({ v: __caixa.volume(), c: __caixa.caminhao.carga, x: __caixa.m.x, cav: __caixa.m.cavadas, h: Array.from(__caixa.areia.h).filter((_, i) => i % 97 === 0), agua: Array.from(__caixa.agua.d).reduce((a, b) => a + b, 0) })`;
  const antes = JSON.parse(await ev(resumo));
  await ev('window.__velha = 1'); await cmd('Page.reload'); await recarregar(); await esperar(900);
  const depois = JSON.parse(await ev(resumo));
  const difere = Math.max(...antes.h.map((h, i) => Math.abs(h - depois.h[i])));
  conferir(Math.abs(antes.v - depois.v) < 0.003 && difere < 0.03, `a areia voltou igual (total ${antes.v.toFixed(4)} → ${depois.v.toFixed(4)}, maior diferença ${difere.toFixed(3)})`);
  conferir(Math.abs(antes.c - depois.c) < 0.0005 && antes.cav === depois.cav && Math.abs(antes.x - depois.x) < 0.3, 'o caminhão, a carga e a escavadeira também');
  conferir(Math.abs(antes.agua / depois.agua - 1) < 0.05, 'e a água');
  await foto('g1-recarregada');
  console.log('tamanho guardado:', await ev(`Math.round(localStorage['jogos-elis:escavadeira'].length / 1024) + ' kB; gravar leva ' + (() => { const a = performance.now(); __caixa.guardarJa(); return (performance.now() - a).toFixed(1); })() + ' ms'`));

  const nova = JSON.parse(await ev(`(() => { const r = document.getElementById('nova').getBoundingClientRect(); return JSON.stringify([r.x + r.width / 2, r.y + r.height / 2]); })()`));
  await clicar(nova); await esperar(500);
  conferir(await ev('__caixa.m.cavadas > 0'), 'um clique no castelinho não apaga nada');
  await ev('window.__velha = 1'); await rato('mousePressed', ...nova, 1); await recarregar(); await rato('mouseReleased', ...nova); await esperar(500);
  conferir(await ev('__caixa.m.cavadas === 0 && __caixa.caminhao.carga === 0'), 'segurar o castelinho traz a areia nova');

  const cavadas = antes.cav;
  conferir(!(await ev(`document.getElementById('desfaz').hidden`)), 'aparece a seta de desfazer');
  await foto('g2-areia-nova');
  await ev('window.__velha = 1'); await ev(`document.getElementById('desfaz').click()`).catch(() => {}); await recarregar(); await esperar(600);
  conferir(await ev('__caixa.m.cavadas') === cavadas, 'desfazer traz a caixa de antes');

  // Toques de 0 a 12 ms, como os de um trackpad: todos têm que buzinar.
  await ev(`(() => { __caixa.m.carga = 0; window.__toques = 0; let v = ''; Object.defineProperty(__caixa.m, 'tocou', { get: () => v, set: (n) => { if (n && !v) window.__toques += 1; v = n; } }); })()`);
  const t = await tela(0.4, 1.3, 2.15);
  await rato('mouseMoved', ...t); await esperar(1500);
  for (let k = 0; k < 20; k += 1) { await rato('mousePressed', ...t, 1); if (k % 3) await esperar(k % 3 * 6); await rato('mouseReleased', ...t); await esperar(110); }
  conferir(await ev('window.__toques') === 20, `toques rápidos ouvidos: ${await ev('window.__toques')} de 20`);
};
