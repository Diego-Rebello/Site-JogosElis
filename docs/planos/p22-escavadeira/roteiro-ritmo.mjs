// Tempo real, sem controlar o relógio: quadros por segundo com o mouse de verdade, em tela retina.
export default async ({ abrir, ev, esperar, rato, tecla }) => {
  await abrir('', 1440, 810, 2);
  await esperar(2500);
  await ev(`(() => { window.__q = []; let a = performance.now(); const f = (t) => { window.__q.push(t - a); a = t; requestAnimationFrame(f); }; requestAnimationFrame(f); })()`);
  await rato.ir(800, 450); await rato.aperta(1); await tecla('ArrowDown', true);
  for (let i = 0; i < 50; i += 1) { await rato.ir(800 - i * 3, 450 + Math.sin(i / 5) * 60, 4); await esperar(30); }
  await tecla('ArrowDown', false); await rato.solta(1); await esperar(1200); await rato.clica(2); await esperar(1500);
  console.log(await ev(`(() => { const q = window.__q.slice(5).sort((a, b) => a - b); return JSON.stringify({ quadros: q.length, mediana: q[q.length >> 1].toFixed(1), p95: q[Math.floor(q.length * .95)].toFixed(1), pior: q.at(-1).toFixed(1), nitidez: __caixa.nitidez(), desenho: __caixa.renderer.info.render, cavadas: __caixa.m.cavadas, despejadas: __caixa.m.despejadas }); })()`));
};
