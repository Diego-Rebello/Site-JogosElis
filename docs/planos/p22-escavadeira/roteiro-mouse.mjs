// Setas, mouse e os dois botões de verdade, em tempo real: o que uma criança faria.
const CAVA = 1, SOLTA = 2, ESQUERDO = 1;
export default async ({ abrir, ev, esperar, foto, rato, tecla, seta, naTela, parou, conferir }) => {
  const m = async () => JSON.parse(await ev('JSON.stringify({ x: __caixa.m.x, z: __caixa.m.z, f: __caixa.m.frente, a: __caixa.m.giro - __caixa.m.frente, cx: __caixa.m.concha.x, cz: __caixa.m.concha.z, carga: __caixa.m.carga, cav: __caixa.m.cavadas, des: __caixa.m.despejadas })'));
  const licao = () => ev(`document.getElementById('mostra').hidden ? '' : document.getElementById('mostra').dataset.licao`);
  const entre = (a, b) => Math.hypot(a.cx - b.cx, a.cz - b.cz);
  await abrir('', 1440, 810, 1);
  await esperar(2500);
  conferir(await licao() === 'setas', 'primeiro ensina as setas'); await foto('m1-setas');

  const a = await m();
  for (const [x, y] of [[200, 300], [1200, 200], [1300, 700], [760, 480]]) { await rato.ir(x, y, 15); await esperar(300); }
  await esperar(1200);
  const b = await m();
  conferir(a.x === b.x && a.z === b.z && a.f === b.f, 'o mouse não faz a máquina andar');
  await seta('ArrowUp', 900); await esperar(500);
  const c = await m();
  conferir(Math.hypot(c.x - b.x, c.z - b.z) > 0.6 && Math.abs(Math.sin(c.a - b.a)) < 0.1, `seta anda (${Math.hypot(c.x - b.x, c.z - b.z).toFixed(2)}) e o braço vai junto`);
  conferir(await licao() === 'cava', 'depois ensina o botão que cava'); await foto('m2-cava');
  await rato.ir(764, 483, 3); await esperar(500);
  const d = await m();
  if (entre(c, d) >= 0.12) console.log('antes', JSON.stringify(c), 'depois', JSON.stringify(d));
  conferir(entre(c, d) < 0.12, `mouse tremeu depois de andar: o braço não pula (${entre(c, d).toFixed(3)})`);

  // A câmera fica atrás dela, mesmo depois de girar; e a seta da esquerda vira para a esquerda da tela.
  const atras = () => ev(`(() => { const { camera: c, m } = __caixa, dx = m.x - c.position.x, dz = m.z - c.position.z, r = Math.hypot(dx, dz); return (dx * Math.sin(m.frente) + dz * Math.cos(m.frente)) / r; })()`);
  const antesDeGirar = (await m()).f, [px] = await naTela(d.cx, 0.8, d.cz);
  await tecla('ArrowLeft', true); await esperar(250);
  const [qx] = await naTela(d.cx, 0.8, d.cz);
  await esperar(500); await tecla('ArrowLeft', false); await esperar(900);
  conferir(qx > px + 20, `seta esquerda: o mundo passa para a direita da tela (${Math.round(qx - px)} px)`);
  conferir(Math.abs((await m()).f - antesDeGirar) > 0.8 && await atras() > 0.96, 'girou e a câmera continua atrás');
  // Mouse embaixo da máquina: o braço para de lado, não vem para cima da câmera.
  for (const x of [900, 720, 540]) { await rato.ir(x, 780, 6); await esperar(900); const a = Math.abs((await m()).a % (2 * Math.PI)); conferir(Math.min(a, 2 * Math.PI - a) < 2.1, `mouse atrás dela (${x}): o braço fica de lado (${a.toFixed(2)})`); }
  // Com o mouse à direita, o braço vai para a direita, também andando.
  await rato.ir(1000, 420, 8); await tecla('ArrowUp', true); await esperar(500); await rato.ir(960, 380, 6); await esperar(400); await tecla('ArrowUp', false); await esperar(700);
  const [mx] = await naTela((await m()).x, 0.8, (await m()).z), [bx] = await naTela((await m()).cx, 0.8, (await m()).cz);
  conferir(bx > mx + 100, 'mirando com ela andando, o braço obedece');
  await rato.ir(800, 430, 8); await esperar(1200);
  const e = await m();

  await rato.aperta(CAVA); await esperar(2500);
  const f = await m();
  // O golpe puxa a concha para perto, no mesmo rumo; a máquina fica no lugar e não cava de novo.
  conferir(e.x === f.x && e.z === f.z && Math.abs(Math.sin(f.a - e.a)) < 0.05 && f.cav === 1, `segurar parado dá um golpe só, sem andar (concha puxada ${entre(e, f).toFixed(2)}, cavadas ${f.cav})`);
  await rato.solta(CAVA); await parou();
  conferir((await m()).carga > 0.012 && (await m()).cav === 1, 'o esquerdo cava'); await esperar(300);
  conferir(await licao() === 'solta', 'com a concha cheia, ensina o direito'); await foto('m3-solta');
  await rato.ir(900, 400); await esperar(500); await rato.clica(SOLTA); await parou();
  conferir((await m()).carga === 0 && (await m()).des === 1, 'o direito solta');
  await esperar(300); conferir(await licao() === '', 'e não ensina mais');

  // Os dois botões e as setas, tudo junto e largado fora de ordem.
  await rato.aperta(CAVA); await rato.aperta(SOLTA); await tecla('ArrowLeft', true); await esperar(300); await rato.solta(CAVA); await esperar(300); await rato.solta(SOLTA); await tecla('ArrowLeft', false); await parou(6000); await esperar(1200); await parou(6000); await esperar(800);
  const g = await m(); await esperar(700); const h = await m();
  conferir(entre(g, h) < 0.02 && await ev(`__caixa.m.modo === 'passeia' && !__caixa.mando.cava && !__caixa.mando.solta`), 'tudo apertado junto: nada fica preso');

  // O canal: de frente para o barquinho, segura o esquerdo e dá ré até o lago; no fim o braço alcança a água.
  await ev(`(() => { const r = Math.atan2(5.6, 3.1); Object.assign(__caixa.m, { x: 0.45, z: -0.07, frente: r, giro: r, mira: null }); })()`);
  await rato.ir(720, 330, 6); await esperar(1200);
  await rato.aperta(CAVA); await esperar(600); await tecla('ArrowDown', true); await esperar(8000); await tecla('ArrowDown', false);
  await rato.ir(...await naTela(-2.6, 0.7, -1.75), 25); await esperar(900); await rato.ir(...await naTela(-2.9, 0.7, -1.92), 15); await esperar(900); await rato.solta(CAVA); // puxa a concha até a água
  const t0 = Date.now(); let boiou = 0; await parou(); await foto('m4-canal');
  while (Date.now() - t0 < 32000 && !boiou) { await esperar(250); if (await ev('__caixa.coisas.barcos[0].boia')) boiou = Date.now(); }
  conferir(boiou > 0, `canal cavado de ré: o barco boiou ${boiou ? `aos ${((boiou - t0) / 1000).toFixed(1)} s` : 'não'}`);
  await esperar(4000); await foto('m5-boiando');

  const vista = JSON.parse(await ev(`(() => { const r = document.getElementById('vista').getBoundingClientRect(); return JSON.stringify([r.x + r.width / 2, r.y + r.height / 2]); })()`));
  await rato.ir(...vista); await rato.clica(ESQUERDO); await esperar(900); await foto('m6-de-cima');
  conferir(await ev(`localStorage['jogos-elis:escavadeira:vista'] === 'cima' && __caixa.camera.fov === 26`), 'o botão mostra a caixa de cima e lembra');
  const i0 = await m(); await rato.ir(500, 500, 10); await seta('ArrowUp', 500); await esperar(500); const i1 = await m();
  conferir(Math.hypot(i0.x - i1.x, i0.z - i1.z) > 0.2, 'de cima também se joga');
  await rato.ir(...vista); await rato.clica(ESQUERDO); await esperar(500);
  conferir(await atras() > 0.96, 'e volta para trás da escavadeira');

  const casa = JSON.parse(await ev(`(() => { const r = document.getElementById('casa').getBoundingClientRect(); return JSON.stringify([r.x + r.width / 2, r.y + r.height / 2]); })()`));
  await rato.ir(...casa); await rato.clica(ESQUERDO); await esperar(400);
  conferir((await ev('location.pathname')).includes('escavadeira'), 'um clique na casinha não sai do jogo');
  await rato.aperta(ESQUERDO); await esperar(1500);
  conferir(!(await ev('location.pathname')).includes('escavadeira'), 'segurar a casinha volta para o início');
};
