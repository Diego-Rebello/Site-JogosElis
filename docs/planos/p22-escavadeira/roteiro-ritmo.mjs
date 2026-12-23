// Tempo real, sem controlar o relógio: quadros por segundo com o mouse de verdade, em tela retina.
export default async ({ abrir, ev, cmd, esperar }) => {
  await abrir('', 1440, 810, 2);
  await esperar(2500);
  const rato = (type, x, y, buttons = 0) => cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 });
  await ev(`(() => { window.__q = []; let a = performance.now(); const f = (t) => { window.__q.push(t - a); a = t; requestAnimationFrame(f); }; requestAnimationFrame(f); })()`);
  await rato('mousePressed', 800, 450, 1);
  for (let i = 0; i < 100; i += 1) { await rato('mouseMoved', 800 - i * 4, 450 + Math.sin(i / 9) * 90, 1); await esperar(40); }
  await rato('mouseReleased', 400, 450);
  await esperar(500);
  await rato('mousePressed', 700, 500, 1); await esperar(1500); await rato('mouseReleased', 700, 500);
  console.log(await ev(`(() => { const q = window.__q.slice(5).sort((a, b) => a - b); return JSON.stringify({ quadros: q.length, mediana: q[q.length >> 1].toFixed(1), p95: q[Math.floor(q.length * .95)].toFixed(1), pior: q.at(-1).toFixed(1), nitidez: __caixa.nitidez(), desenho: __caixa.renderer.info.render, cavadas: __caixa.m.cavadas, despejadas: __caixa.m.despejadas }); })()`));
};
