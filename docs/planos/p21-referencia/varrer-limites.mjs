// varrer-limites.mjs — chamadas e triângulos (seção 6.3 do PLANO-P21) no vale inteiro, uns 20 s por dino.
//
// Os pilotos só medem por onde passam, e nas Fases 1 a 3 o pior ponto nunca estava no caminho. Aqui a câmera de trás
// vai a cada 10 m do vale, virada para 12 lados, com o jogo de verdade na tela. São duas voltas: jogo novo e missões
// feitas, porque os filhotes entregues ficam juntos das mamães.
//
// `voo` é o Pteranodonte no ar: do alto cabe muito mais vale na tela.
//
// Uso:  GPU=1 node docs/planos/p21-referencia/varrer-limites.mjs [rex|tri|braq|ptero|voo]
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ESPECIES = ['rex', 'tri', 'braq', 'ptero'];
const voando = process.argv[2] === 'voo';
const especie = voando ? 'ptero' : (ESPECIES.includes(process.argv[2]) ? process.argv[2] : 'braq');
const PORTA = voando ? 5224 : 5220 + ESPECIES.indexOf(especie); // dá para rodar os cinco ao mesmo tempo
const FEITAS = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`m${i + 1}`, { feita: true, vezes: 1 }]));
const salvo = missoes => ({ versao: 1, dino: especie, nascidos: ESPECIES, estrelas: [], missoes, parciais: {}, atual: null, posicao: { x: 0, z: 34, rumo: 0 } });

const vite = spawn('node', ['./node_modules/vite/bin/vite.js', '--port', String(PORTA), '--strictPort'], { cwd: RAIZ, stdio: 'ignore' });
await esperar(1800);
const perfil = mkdtempSync(path.join(tmpdir(), 'varrer-p21-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
  ...(process.env.GPU ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });

let falhou = false;
try {
  const wsBrowser = await new Promise((res, rej) => {
    let texto = '';
    chrome.stderr.on('data', (d) => { texto += d; const m = texto.match(/ws:\/\/\S+/); if (m) res(m[0]); });
    setTimeout(() => rej(new Error('Chrome não abriu')), 20000);
  });
  const alvos = await (await fetch(`http://127.0.0.1:${new URL(wsBrowser).port}/json`)).json();
  const ws = new WebSocket(alvos.find(a => a.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0;
  const pendentes = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); pendentes.get(m.id)?.(m); pendentes.delete(m.id); });
  const cmd = (method, params = {}) => new Promise(r => { id += 1; pendentes.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (expression) => {
    const { result } = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `
    const salvos = ${JSON.stringify([salvo({}), salvo(FEITAS)].map(x => JSON.stringify(x)))};
    localStorage.setItem('jogos-elis:vale-dos-dinos', salvos[location.search === '?feitas' ? 1 : 0]);
  ` });
  for (const volta of ['novo', 'feitas']) {
    await cmd('Page.navigate', { url: `http://localhost:${PORTA}/rael/vale-dos-dinos/?${volta}` });
    await esperar(400);
    for (let i = 0; i < 80 && !(await ev('!!document.querySelector("[data-ref=comecar]")')); i += 1) await esperar(150);
    await ev('document.querySelector("[data-ref=comecar]").click()');
    for (let i = 0; i < 40 && !(await ev('!!window.__cena?.estadoAndar')); i += 1) await esperar(100);
    await esperar(500);

    const r = await ev(`(async () => {
      const { resolverPosicaoCamera } = await import('/rael/vale-dos-dinos/cena/camera.js');
      const V = await import('/rael/vale-dos-dinos/vale.js');
      const { alturaDeCruzeiro } = await import('/rael/vale-dos-dinos/voar.js');
      const c = window.__cena;
      let sol;
      c.cena.traverse((o) => { if (o.isDirectionalLight && o.castShadow) sol = o; });
      const medidas = [];
      for (let x = -100; x <= 100; x += 10) {
        for (let z = -100; z <= 100; z += 10) {
          const chao = V.alturaDoChao(x, z);
          if (Math.hypot(x, z) > 104) continue;
          if (!${voando} && Math.hypot(x - V.CRATERA.x, z - V.CRATERA.z) < 8) continue;
          if (!${voando} && chao < -0.9 && '${especie}' !== 'braq') continue;
          for (let rumo = 0; rumo < 360; rumo += 30) {
            const y = ${voando} ? alturaDeCruzeiro(x, z, rumo) : chao;
            const q = resolverPosicaoCamera({ x, y, z, rumo, especie: '${especie}', voando: ${voando}, alturaDoChao: V.alturaDoChao, obstaculos: c.obstaculos });
            c.camera.fov = q.fov;
            c.camera.position.set(...q.pos);
            c.camera.lookAt(...q.alvo);
            c.camera.updateProjectionMatrix();
            sol.target.position.set(x, chao, z);
            sol.position.set(x - 34, 62, z + 26);
            c.prepararVista();
            c.renderer.render(c.cena, c.camera);
            const { triangles, calls } = c.renderer.info.render;
            medidas.push({ x, z, rumo, triangles, calls });
          }
        }
        await new Promise(ok => setTimeout(ok, 0));
      }
      const pior = campo => [...medidas].sort((a, b) => b[campo] - a[campo]).slice(0, 3);
      return { vistas: medidas.length, triangulos: pior('triangles'), chamadas: pior('calls') };
    })()`);
    const texto = l => l.map(m => `${m.triangles} tri / ${m.calls} chamadas em (${m.x}, ${m.z}) rumo ${m.rumo}`).join('\n     ');
    const passou = r.triangulos[0].triangles <= 250000 && r.chamadas[0].calls <= 80;
    falhou ||= !passou;
    console.log(`${passou ? 'OK  ' : 'FAIL'} ${voando ? 'voo' : especie}, ${volta}: ${r.vistas} vistas\n     ${texto(r.triangulos)}\n  e  ${texto(r.chamadas.slice(0, 1))}`);
  }
  ws.close();
} finally {
  chrome.kill();
  vite.kill();
  await esperar(300);
  try { rmSync(perfil, { recursive: true, force: true }); } catch {}
}
process.exit(falhou ? 1 : 0);
