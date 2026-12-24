// Em tempo real, com o mouse: enche o caminhão, recarrega no meio da brincadeira, e a caixa volta igual. Depois, areia nova.
const CAVA = 1, SOLTA = 2, ESQUERDO = 1;
export default async ({ abrir, ev, cmd, esperar, foto, rato, naTela, parou, conferir }) => {
  const recarregar = async () => { await esperar(400); for (let i = 0; i < 100; i += 1) { await esperar(100); if (await ev('Boolean(window.__caixa) && !window.__velha').catch(() => false)) return; } throw new Error('não recarregou'); };
  await abrir('', 1440, 810, 1);
  await esperar(1200);

  // Clica no telhado do caminhão com a concha vazia: só buzina. Cheia e perto: despeja na caçamba.
  await ev('(Object.assign(__caixa.m, { x: 0.8, z: 1.6, frente: -0.35, giro: -0.35, mira: null }), 0)'); await esperar(1500);
  await rato.ir(...await naTela(0.4, 1.3, 2.95)); await rato.clica(SOLTA); await esperar(700);
  conferir(await ev('__caixa.caminhao.carga === 0 && __caixa.m.cavadas === 0'), 'concha vazia no caminhão só buzina');
  for (let k = 0; k < 2; k += 1) {
    await rato.ir(...await naTela(1.6 + k * 0.3, 0.75, 2.6)); await esperar(700); await rato.clica(CAVA); await parou();
    await rato.ir(...await naTela(0.4, 1.3, 2.95)); await rato.clica(SOLTA); await parou(); await esperar(700);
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
  await rato.ir(...nova); await rato.clica(ESQUERDO); await esperar(500);
  conferir(await ev('__caixa.m.cavadas > 0'), 'um clique no castelinho não apaga nada');
  await rato.aperta(SOLTA); await esperar(1500); await rato.solta(SOLTA);
  await cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' }); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 }); await esperar(600);
  conferir(await ev('__caixa.m.cavadas > 0'), 'nem segurar o botão de cavar em cima dele, nem a barra de espaço depois');
  await ev('window.__velha = 1'); await rato.aperta(ESQUERDO); await recarregar(); await rato.solta(ESQUERDO); await esperar(500);
  conferir(await ev('__caixa.m.cavadas === 0 && __caixa.caminhao.carga === 0'), 'segurar o castelinho traz a areia nova');

  const cavadas = antes.cav;
  conferir(!(await ev(`document.getElementById('desfaz').hidden`)), 'aparece a seta de desfazer');
  await foto('g2-areia-nova');
  await ev('window.__velha = 1'); await ev(`document.getElementById('desfaz').click()`).catch(() => {}); await recarregar(); await esperar(600);
  conferir(await ev('__caixa.m.cavadas') === cavadas, 'desfazer traz a caixa de antes');

  // Toques de 0 a 12 ms, como os de um trackpad: os dois botões têm que buzinar sempre.
  await ev(`(() => { __caixa.m.carga = 0; window.__toques = 0; let v = ''; Object.defineProperty(__caixa.m, 'tocou', { get: () => v, set: (n) => { if (n && !v) window.__toques += 1; v = n; } }); })()`);
  await rato.ir(...await naTela(0.4, 1.3, 2.95)); await esperar(1500);
  for (let k = 0; k < 20; k += 1) { await rato.clica(k % 2 ? CAVA : SOLTA, (k % 3) * 6); await esperar(110); }
  conferir(await ev('window.__toques') === 20, `toques rápidos ouvidos: ${await ev('window.__toques')} de 20`);
};
