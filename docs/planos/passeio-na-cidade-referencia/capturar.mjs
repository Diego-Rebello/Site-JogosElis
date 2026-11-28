// Tira uma captura de uma página 3D no Chrome sem janela e lista os erros do console.
// Serve para comparar o jogo com as capturas da referência (pasta capturas/).
//
// Uso, com o `npm run dev` rodando em outro terminal:
//   node docs/planos/passeio-na-cidade-referencia/capturar.mjs <url> <saida.png> [largura] [altura]
//
// Exemplos:
//   node docs/planos/passeio-na-cidade-referencia/capturar.mjs \
//     "http://localhost:5173/docs/planos/passeio-na-cidade-referencia/?parado&ponte=1&portao=0&sinal=vermelho" \
//     /tmp/ref-paisagem.png 1180 820
//   node docs/planos/passeio-na-cidade-referencia/capturar.mjs \
//     "http://localhost:5173/rael/passeio-na-cidade/?parado&vista=jogo" /tmp/jogo-paisagem.png 1180 820
//
// A página avisa que terminou de desenhar de um destes jeitos (o script espera até 30 s):
//   document.title === 'pronto'                  (a referência faz assim)
//   document.documentElement.dataset.pronto === '1'   (o jogo faz assim, só em DEV com ?parado)
//
// Usa o renderizador por software do Chrome (SwiftShader), igual em qualquer Mac: a imagem não
// depende da placa de vídeo. Não mede desempenho: o tempo de quadro aqui não vale nada.
// Sem dependências. Outro caminho do Chrome: variável de ambiente CHROME.
// Sai com código 1 se a página não ficou pronta ou se houve exceção.

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const [url, saida, largura = '1180', altura = '820'] = process.argv.slice(2);
if (!url || !saida) {
  console.error('Uso: node capturar.mjs <url> <saida.png> [largura] [altura]');
  process.exit(2);
}
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'captura-'));
const porta = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`,
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' });

let alvos = [];
for (let i = 0; i < 50 && !alvos.length; i += 1) {
  try { alvos = await (await fetch(`http://127.0.0.1:${porta}/json`)).json(); } catch { /* ainda abrindo */ }
  await esperar(200);
}
const pagina = alvos.find(alvo => alvo.type === 'page');
const ws = new WebSocket(pagina.webSocketDebuggerUrl);
await new Promise(resolver => ws.addEventListener('open', resolver));

let id = 0;
const pendentes = new Map();
const erros = [];
ws.addEventListener('message', evento => {
  const msg = JSON.parse(evento.data);
  if (msg.id && pendentes.has(msg.id)) { pendentes.get(msg.id)(msg); pendentes.delete(msg.id); }
  if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
    erros.push(`${msg.params.type}: ${msg.params.args.map(a => a.value ?? a.description).join(' ')}`);
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    erros.push(`EXCEÇÃO: ${msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text}`);
  }
});
const comando = (method, params = {}) => new Promise(resolver => {
  id += 1;
  pendentes.set(id, resolver);
  ws.send(JSON.stringify({ id, method, params }));
});

await comando('Runtime.enable');
await comando('Emulation.setDeviceMetricsOverride', {
  width: Number(largura), height: Number(altura), deviceScaleFactor: 1, mobile: false,
});
await comando('Page.navigate', { url });

let pronto = false;
for (let i = 0; i < 150 && !pronto; i += 1) {
  const r = await comando('Runtime.evaluate', {
    expression: "document.title === 'pronto' || document.documentElement.dataset.pronto === '1'",
  });
  pronto = r.result?.result?.value === true;
  if (!pronto) await esperar(200);
}
const info = await comando('Runtime.evaluate', {
  expression: 'JSON.stringify(window.__cena?.renderer?.info?.render ?? null)',
});
const foto = await comando('Page.captureScreenshot', { format: 'png' });
writeFileSync(saida, Buffer.from(foto.result.data, 'base64'));

console.log(JSON.stringify({ saida, pronto, desenho: JSON.parse(info.result?.result?.value || 'null'), erros }, null, 2));
ws.close();
const fechou = new Promise(resolver => chrome.once('exit', resolver));
chrome.kill();
await Promise.race([fechou, esperar(3000)]);
try {
  rmSync(perfil, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
} catch {
  /* o Chrome às vezes ainda segura o perfil; é uma pasta temporária, o sistema limpa depois */
}
process.exit(pronto && !erros.some(erro => erro.startsWith('EXCEÇÃO')) ? 0 : 1);
