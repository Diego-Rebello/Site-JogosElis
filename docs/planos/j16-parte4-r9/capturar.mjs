// Captura em lote da referência R9: abre o Chrome sem janela UMA vez e tira todas as capturas,
// medindo as caixas das telas (elementos com data-ref) e as chamadas de desenho de cada vista.
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-parte4-r9/capturar.mjs [http://localhost:5173] [só-este-nome]
// Um terceiro argumento é somado à URL (ex.: '&cam=1,2,3&mira=4,5,6', para enquadrar).
// Grava docs/planos/j16-parte4-r9/capturas/<nome>.jpg e capturas/medidas.json.
// Usa SwiftShader (igual em qualquer Mac). As partículas (Points) não aparecem aqui: a R9 só usa malhas.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as esperar } from 'node:timers/promises';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [base = 'http://localhost:5173', so, extra = ''] = process.argv.slice(2);
const PAGINA = `${base}/docs/planos/j16-parte4-r9/`;

const TODAS = [
  ['desenhos', '?vista=desenhos'],
  ['desenhos-jogo', '?vista=desenhos-jogo'],
  ['brasa-antes', '?vista=brasa-antes'],
  ['brasa-depois', '?vista=brasa-depois'],
  ['brasa-jogo', '?vista=brasa-jogo'],
  ['brasa-longe', '?vista=brasa-longe'],
  ['placas', '?vista=placas'],
  ['placas-10s', '?vista=placas-10s'],
  ['placas-fim', '?vista=placas-fim'],
  ['pedido', '?vista=pedido'],
  ['crescer', '?vista=crescer'],
  ['lanterna-dia', '?vista=lanterna-dia'],
  ['lanterna-noite', '?vista=lanterna-noite'],
  ['gelo-antes', '?vista=gelo-antes'],
  ['gelo-depois', '?vista=gelo-depois'],
  ['gelo-jogo', '?vista=gelo-jogo'],
  ['gelo-longe', '?vista=gelo-longe'],
  ['gelo-noite', '?vista=gelo-noite'],
  ['blocos-vazio', '?vista=blocos-vazio'],
  ['blocos-pilha', '?vista=blocos-pilha'],
  ['blocos-obra', '?vista=blocos-obra'],
  ['luzes-longe', '?vista=luzes-longe'],
  ['tela-chamado', '?vista=desenhos&tela=chamado'],
  ['tela-desenhos', '?vista=desenhos&tela=desenhos'],
  ['tela-pista-passeio', '?vista=desenhos-jogo&tela=pista&nivel=passeio'],
  ['tela-pista', '?vista=desenhos-jogo&tela=pista'],
  ['tela-problema', '?vista=brasa-antes&tela=problema'],
  ['tela-aposta-passeio', '?vista=placas&tela=aposta&nivel=passeio'],
  ['tela-aposta', '?vista=placas&tela=aposta'],
  ['tela-derretendo', '?vista=placas-10s&tela=derretendo'],
  ['tela-ordem', '?vista=placas-fim&tela=ordem&nivel=aventura'],
  ['tela-vezes', '?vista=placas-fim&tela=vezes'],
  ['tela-vezes-dica', '?vista=placas-fim&tela=vezes-dica'],
  ['tela-pedido', '?vista=pedido&tela=pedido'],
  ['tela-cresceu', '?vista=crescer&tela=cresceu'],
  ['tela-contagem-passeio', '?vista=blocos-pilha&tela=contagem&nivel=passeio'],
  ['tela-contagem-aventura', '?vista=blocos-pilha&tela=contagem&nivel=aventura'],
  ['tela-contagem', '?vista=blocos-pilha&tela=contagem'],
  ['tela-contagem-pilha', '?vista=blocos-pilha&tela=contagem-pilha'],
  ['tela-contagem-dica', '?vista=blocos-pilha&tela=contagem-dica'],
  ['tela-construir', '?vista=blocos-obra&tela=construir'],
  ['tela-caderno', '?vista=brasa-depois&tela=caderno'],
];
const CAPTURAS = TODAS.filter(([nome]) => !so || so.split(',').includes(nome));

// Em paralelo: 3 Chromes, cada um com a sua parte da lista (LOTES=1 para um só).
const LOTES = Math.max(1, Math.min(CAPTURAS.length, Number(process.env.LOTES) || 3));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SAIDA = process.env.SAIDA || path.join(AQUI, 'capturas'); // SAIDA=<pasta> para só olhar, sem trocar as oficiais
mkdirSync(SAIDA, { recursive: true });
const medidas = {};
let falhou = false;

async function capturarLote(lista) {
  const perfil = mkdtempSync(path.join(tmpdir(), 'captura-r9-'));
  const chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    const wsBrowser = await new Promise((resolver, rejeitar) => {
      let texto = '';
      chrome.stderr.on('data', (d) => { texto += d; const m = texto.match(/ws:\/\/\S+/); if (m) resolver(m[0]); });
      setTimeout(() => rejeitar(new Error('Chrome não abriu')), 20000).unref();
    });
    const alvos = await (await fetch(`http://127.0.0.1:${new URL(wsBrowser).port}/json`)).json();
    const ws = new WebSocket(alvos.find(a => a.type === 'page').webSocketDebuggerUrl);
    await new Promise(r => ws.addEventListener('open', r));
    let id = 0;
    const pendentes = new Map();
    let erros = [];
    ws.addEventListener('message', (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id && pendentes.has(msg.id)) { pendentes.get(msg.id)(msg); pendentes.delete(msg.id); }
      if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
        erros.push(`${msg.params.type}: ${msg.params.args.map(a => a.value ?? a.description).join(' ')}`);
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        erros.push(`EXCEÇÃO: ${msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text}`);
      }
    });
    const cmd = (method, params = {}) => new Promise((r) => { id += 1; pendentes.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
    const avaliar = async expr => JSON.parse((await cmd('Runtime.evaluate', { expression: `JSON.stringify(${expr})` })).result?.result?.value ?? 'null');
    await cmd('Runtime.enable');
    await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    for (const [nome, busca] of lista) {
      erros = [];
      await cmd('Page.navigate', { url: `${PAGINA}${busca}${extra}&parado` });
      let pronto = false;
      for (let i = 0; i < 300 && !pronto; i += 1) {
        await esperar(150);
        pronto = (await avaliar("document.title === 'pronto'")) === true;
      }
      await esperar(250); // imagens das telas
      const desenho = await avaliar('window.__cena?.renderer?.info?.render ?? null');
      const caixas = await avaliar(`Object.fromEntries([...document.querySelectorAll('[data-ref]')].map(el => {
        const r = el.getBoundingClientRect();
        return [el.dataset.ref, { x: Math.round(r.x), y: Math.round(r.y), l: Math.round(r.width), a: Math.round(r.height),
          corta: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1 }];
      }))`);
      const foto = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      writeFileSync(path.join(SAIDA, `${nome}.jpg`), Buffer.from(foto.result.data, 'base64'));
      medidas[nome] = { busca, chamadas: desenho?.calls, triangulos: desenho?.triangles, caixas, erros };
      console.log(nome, pronto ? 'ok' : 'NÃO FICOU PRONTA', `chamadas=${desenho?.calls}`, erros.length ? erros : '');
      if (!pronto || erros.some(e => e.startsWith('EXCEÇÃO'))) falhou = true;
    }
    ws.close();
  } finally {
    chrome.kill();
    await esperar(400);
    try { rmSync(perfil, { recursive: true, force: true }); } catch { /* pasta temporária */ }
  }
}

await Promise.all(Array.from({ length: LOTES }, (_, k) => capturarLote(CAPTURAS.filter((_c, i) => i % LOTES === k))));
if (process.env.SAIDA) writeFileSync(path.join(SAIDA, 'medidas.json'), JSON.stringify(medidas, null, 1));
if (!process.env.SAIDA && !extra) { // uma leva parcial atualiza só as dela
  const arquivo = path.join(AQUI, 'capturas', 'medidas.json');
  const antes = existsSync(arquivo) ? JSON.parse(readFileSync(arquivo, 'utf8')) : {};
  const emOrdem = Object.fromEntries(TODAS.map(([nome]) => [nome, medidas[nome] ?? antes[nome]]).filter(([, m]) => m));
  writeFileSync(arquivo, `${JSON.stringify(emOrdem, null, 2)}\n`);
}
process.exit(falhou ? 1 : 0);
