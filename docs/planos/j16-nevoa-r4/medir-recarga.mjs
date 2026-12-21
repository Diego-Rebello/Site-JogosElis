// Tempo de recarregar a página do J16 (Etapa N0A; teto de 5 s com a CPU 4 vezes mais lenta, seção 3.12).
// Conta do pedido de recarregar até o painel do jogo aparecer e mais 2 quadros serem desenhados.
//
// Uso, depois de `npm run build`:
//   node docs/planos/j16-nevoa-r4/medir-recarga.mjs [vezes=5] [arquivo-do-salvo.json]
// Serve o dist/ com o _headers, com o service worker ligado, igual ao site. Sem arquivo de salvo, usa o mundo
// completo no fim da Parte 3, ao lado do Santuário (o lugar mais pesado). Usa a placa de vídeo. Com SOFTWARE=1
// o desenho é feito pela CPU, a uns 3 s por quadro: só serve para ver quanto demora até o painel aparecer.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';
import { ENTRADAS } from '../../../Games/ilhas-dos-dragoes/dados.js';
import { CHAVE_SALVO, serializar } from '../../../Games/ilhas-dos-dragoes/salvar.js';
import { criarFixtureParte3 } from '../../../tests/apoio/ilhas-parte3.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../dist');
const [vezes = '5', arquivo = ''] = process.argv.slice(2);
const PAGINA = '/Games/ilhas-dos-dragoes/';

function salvoDoFim() {
  const base = criarFixtureParte3({ etapa: 'fim', nivel: 'desafio' });
  return serializar({
    ...base,
    criadoEm: '2026-12-01T12:00:00.000Z',
    progressoTutorial: { andou: true, decolou: true, voou: true, pousouNoCampo: true, falouCoruja: true },
    caderno: Object.fromEntries(ENTRADAS.map(e => [e.id, { dia: 30, quadrado: 'C7' }])),
    relogio: { dia: 60, hora: 10 },
    posicao: { ...base.posicao, x: -18, y: 27, z: 272, direcao: 0, modo: 'chao' },
  });
}
const salvo = arquivo ? readFileSync(arquivo, 'utf8') : salvoDoFim();

// --- o servidor: dist/ com as regras do _headers ---
const regras = [];
for (const linha of readFileSync(path.join(RAIZ, '_headers'), 'utf8').split('\n')) {
  if (!linha.trim() || linha.trim().startsWith('#')) continue;
  if (!/^\s/.test(linha)) {
    regras.push({ rota: new RegExp(`^${linha.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`), cabecalhos: {} });
  } else {
    const i = linha.indexOf(':');
    regras.at(-1).cabecalhos[linha.slice(0, i).trim()] = linha.slice(i + 1).trim();
  }
}
const TIPOS = {
  '.html': 'text/html; charset=UTF-8', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.json': 'application/json',
};
const servidor = createServer((pedido, resposta) => {
  const rota = decodeURIComponent(new URL(pedido.url, 'http://x').pathname);
  let alvo = path.join(RAIZ, rota);
  if (existsSync(alvo) && statSync(alvo).isDirectory()) alvo = path.join(alvo, 'index.html');
  const cabecalhos = Object.assign({}, ...regras.filter(r => r.rota.test(rota)).map(r => r.cabecalhos));
  if (!alvo.startsWith(RAIZ) || !existsSync(alvo)) {
    resposta.writeHead(404, { 'Content-Type': 'text/html', ...cabecalhos }).end('404');
    return;
  }
  resposta.writeHead(200, { 'Content-Type': TIPOS[path.extname(alvo)] ?? 'application/octet-stream', ...cabecalhos }).end(readFileSync(alvo));
});
await new Promise(r => servidor.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${servidor.address().port}`;

// --- o Chrome ---
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'medir-recarga-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--mute-audio', '--hide-scrollbars',
  ...(process.env.SOFTWARE === '1' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--enable-gpu']),
  'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsBrowser = await new Promise((resolver, rejeitar) => {
  let texto = '';
  chrome.stderr.on('data', (d) => { texto += d; const m = texto.match(/ws:\/\/\S+/); if (m) resolver(m[0]); });
  setTimeout(() => rejeitar(new Error('Chrome não abriu')), 20000);
});
const alvos = await (await fetch(`http://127.0.0.1:${new URL(wsBrowser).port}/json`)).json();
const ws = new WebSocket(alvos.find(a => a.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0;
const pendentes = new Map();
const erros = new Set();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pendentes.has(msg.id)) { pendentes.get(msg.id)(msg); pendentes.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') erros.add(msg.params.exceptionDetails.exception?.description);
});
const cmd = (method, params = {}) => new Promise((r) => { id += 1; pendentes.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const avaliar = async expression => (await cmd('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
await cmd('Runtime.enable');
await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });

// Marca a hora, dentro da própria página, em que o painel do jogo aparece e mais 2 quadros são desenhados.
await cmd('Page.addScriptToEvaluateOnNewDocument', {
  source: `(() => {
    const visivel = () => [...document.querySelectorAll('#hud .painel')].some(p => p.getClientRects().length && /Pista da Coruja/.test(p.innerText));
    const ver = () => {
      if (!visivel()) { requestAnimationFrame(ver); return; }
      window.__painel = performance.now();
      requestAnimationFrame(() => requestAnimationFrame(() => { window.__pronto = performance.now(); }));
    };
    requestAnimationFrame(ver);
  })();`,
});

await cmd('Page.navigate', { url: `${base}/nao-existe` });
await esperar(400);
await avaliar(`localStorage.setItem(${JSON.stringify(CHAVE_SALVO)}, ${JSON.stringify(salvo)})`);
await cmd('Page.navigate', { url: base + PAGINA });
const comSw = await avaliar("navigator.serviceWorker.ready.then(() => true)");
await esperar(1500);

const resultado = {};
for (const [nome, rate] of [['Mac', 1], ['CPU 4× mais lenta', 4]]) {
  await cmd('Emulation.setCPUThrottlingRate', { rate });
  const tempos = [];
  const paineis = [];
  for (let k = 0; k < Number(vezes); k += 1) {
    // O mesmo caminho do jogo ao acordar e, depois, da travessia: recarrega já continuando, atrás da cortina.
    // Com CORTINA=nevoa, a cortina é a da travessia (revisão da Fase 1): use um salvo na folha 2.
    await avaliar(`sessionStorage.setItem('ilhas-continuar', '1'); sessionStorage.setItem('ilhas-cortina', '${process.env.CORTINA === 'nevoa' ? 'nevoa' : '1'}'); window.__pronto = 0;`);
    await cmd('Page.reload');
    let ms = 0;
    for (let i = 0; i < 400 && !ms; i += 1) {
      await esperar(50);
      ms = await avaliar('Math.round(window.__pronto ?? 0)') || 0;
    }
    tempos.push(ms || 'não ficou pronta');
    paineis.push(await avaliar('Math.round(window.__painel ?? 0)'));
  }
  resultado[nome] = tempos;
  console.log(`${nome}: ${tempos.join(', ')} ms (o painel apareceu em ${paineis.join(', ')} ms)`);
}
console.log('service worker:', comSw === true ? 'ligado' : 'NÃO', '· controlou a página:', await avaliar('Boolean(navigator.serviceWorker.controller)'), '· erros:', [...erros]);
ws.close();
chrome.kill();
servidor.close();
await esperar(500);
try { rmSync(perfil, { recursive: true, force: true }); } catch { /* pasta temporária */ }
const lentos = resultado['CPU 4× mais lenta'];
process.exit(erros.size || lentos.some(t => typeof t !== 'number' || t > 5000) ? 1 : 0);
