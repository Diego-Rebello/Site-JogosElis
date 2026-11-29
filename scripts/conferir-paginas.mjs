// Abre todas as páginas de um build no Chrome sem janela, servindo os arquivos
// com os cabeçalhos do `_headers` do próprio build, e anota o que deu errado:
// violações de CSP, exceções, erros de console, respostas 4xx/5xx e downloads
// que falharam. No fim confere se o service worker instalou e encheu o cache.
//
// Serve para validar mudanças em public/_headers antes de publicar: uma CSP
// errada não aparece no `npm test` nem no `npm run build`, só no navegador.
//
// Uso (depois de `npm run build`):
//   node scripts/conferir-paginas.mjs [pasta-do-build] [clicar]
//
//   pasta-do-build  padrão: dist
//   clicar          aperta até 6 botões visíveis em cada página, para exercitar
//                   as telas que só aparecem depois do "Jogar"
//
// Sai com código 1 se houver qualquer achado que não seja só aviso.
// Não tem dependências: usa o Google Chrome instalado, pelo protocolo de
// depuração. Outro caminho do Chrome: variável de ambiente CHROME.

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const argumentos = process.argv.slice(2);
const clicar = argumentos.includes('clicar');
const raiz = path.resolve(argumentos.find(item => item !== 'clicar') || 'dist');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

if (!existsSync(path.join(raiz, 'index.html'))) {
  throw new Error(`Não achei ${path.join(raiz, 'index.html')}. Rode "npm run build" antes.`);
}

/**
 * Lê o `_headers` no formato do Netlify: uma linha sem recuo é o caminho
 * (com `*` valendo qualquer coisa), as linhas recuadas abaixo são
 * `Nome: valor`. Todas as regras que casam com o endereço são somadas.
 */
function lerRegras(arquivo) {
  if (!existsSync(arquivo)) return [];
  const regras = [];
  for (const linha of readFileSync(arquivo, 'utf8').split('\n')) {
    if (!linha.trim() || linha.trim().startsWith('#')) continue;
    if (!/^\s/.test(linha)) {
      const padrao = linha.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      regras.push({ padrao: new RegExp(`^${padrao}$`), cabecalhos: {} });
    } else if (regras.length) {
      const separador = linha.indexOf(':');
      if (separador > 0) regras.at(-1).cabecalhos[linha.slice(0, separador).trim()] = linha.slice(separador + 1).trim();
    }
  }
  return regras;
}
const regras = lerRegras(path.join(raiz, '_headers'));
const cabecalhosDe = caminho => Object.assign({}, ...regras.filter(regra => regra.padrao.test(caminho)).map(regra => regra.cabecalhos));

const TIPOS = {
  '.html': 'text/html; charset=UTF-8', '.js': 'application/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.webmanifest': 'application/octet-stream',
  '.txt': 'text/plain; charset=UTF-8', '.json': 'application/json',
};

const servidor = createServer((pedido, resposta) => {
  const caminho = decodeURIComponent(new URL(pedido.url, 'http://x').pathname);
  let arquivo = path.join(raiz, caminho);
  if (!arquivo.startsWith(raiz)) { resposta.writeHead(403).end(); return; }
  if (existsSync(arquivo) && statSync(arquivo).isDirectory()) {
    if (!caminho.endsWith('/')) { resposta.writeHead(301, { Location: `${caminho}/` }).end(); return; }
    arquivo = path.join(arquivo, 'index.html');
  }
  if (!existsSync(arquivo) && existsSync(`${arquivo}.html`)) arquivo = `${arquivo}.html`;
  const extras = cabecalhosDe(caminho);
  if (!existsSync(arquivo)) {
    const pagina404 = path.join(raiz, '404.html');
    resposta.writeHead(404, { 'Content-Type': TIPOS['.html'], ...extras })
      .end(existsSync(pagina404) ? readFileSync(pagina404) : '404');
    return;
  }
  resposta.writeHead(200, {
    'Content-Type': TIPOS[path.extname(arquivo)] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
    ...extras,
  }).end(readFileSync(arquivo));
});
await new Promise(pronto => servidor.listen(0, '127.0.0.1', pronto));
const base = `http://127.0.0.1:${servidor.address().port}`;

function listarPaginas(pasta, prefixo = '') {
  return readdirSync(pasta, { withFileTypes: true }).flatMap(item => {
    const relativo = path.posix.join(prefixo, item.name);
    if (item.isDirectory()) return item.name === 'assets' ? [] : listarPaginas(path.join(pasta, item.name), relativo);
    return item.name.endsWith('.html') ? [relativo] : [];
  });
}
const paginas = listarPaginas(raiz).map(pagina => `/${pagina.replace(/index\.html$/, '')}`).sort();

const perfil = mkdtempSync(path.join(tmpdir(), 'conferir-paginas-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
  '--no-first-run', '--no-default-browser-check', '--mute-audio', '--window-size=412,900', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
const enderecoWs = await new Promise((achou, falhou) => {
  let saida = '';
  chrome.stderr.on('data', pedaco => {
    saida += pedaco;
    const achado = saida.match(/DevTools listening on (ws:\/\/\S+)/);
    if (achado) achou(achado[1]);
  });
  chrome.on('error', erro => falhou(new Error(`Não consegui abrir o Chrome em ${CHROME}: ${erro.message}`)));
  chrome.on('exit', codigo => falhou(new Error(`O Chrome fechou sozinho (código ${codigo}).`)));
  setTimeout(() => falhou(new Error('O Chrome não respondeu em 20 s.')), 20000).unref();
});

const ws = new WebSocket(enderecoWs);
await new Promise(aberto => ws.addEventListener('open', aberto, { once: true }));
let proximoId = 1;
const pendentes = new Map();
const ouvintes = new Set();
ws.addEventListener('message', evento => {
  const mensagem = JSON.parse(evento.data);
  if (mensagem.id && pendentes.has(mensagem.id)) {
    const { ok, falha } = pendentes.get(mensagem.id);
    pendentes.delete(mensagem.id);
    if (mensagem.error) falha(new Error(mensagem.error.message)); else ok(mensagem.result);
  } else ouvintes.forEach(ouvinte => ouvinte(mensagem));
});
const enviar = (method, params = {}, sessionId) => new Promise((ok, falha) => {
  const id = proximoId++;
  pendentes.set(id, { ok, falha });
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});

// Roda dentro de cada página antes de qualquer script dela.
const ESPIA = `document.addEventListener('securitypolicyviolation', e => {
  console.error('CSP-VIOLACAO ' + JSON.stringify({ diretiva: e.effectiveDirective, bloqueado: e.blockedURI, linha: e.lineNumber }));
});`;

// Nunca aperta "Zerar": o perfil é descartável, mas o confirm() travaria a página.
const CLIQUES = `(async () => {
  const visivel = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  let feitos = 0;
  for (let rodada = 0; rodada < 6; rodada++) {
    const botoes = [...document.querySelectorAll('main button, #root button')]
      .filter(b => !b.disabled && visivel(b) && !/zerar|apagar/i.test(b.id + b.textContent));
    if (!botoes.length) break;
    botoes[Math.min(rodada, botoes.length - 1)].click();
    feitos++;
    await new Promise(r => setTimeout(r, 350));
  }
  return feitos;
})()`;

async function abrirAba() {
  const { targetId } = await enviar('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await enviar('Target.attachToTarget', { targetId, flatten: true });
  await enviar('Page.enable', {}, sessionId);
  await enviar('Runtime.enable', {}, sessionId);
  return { targetId, sessionId };
}

const relatorio = [];
for (const pagina of paginas) {
  const { targetId, sessionId } = await abrirAba();
  const erros = new Set();
  const avisos = new Set();
  const enderecos = new Map();
  const ouvir = mensagem => {
    if (mensagem.sessionId !== sessionId) return;
    const p = mensagem.params;
    if (mensagem.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) {
      const texto = p.args.map(arg => arg.value ?? arg.description ?? '').join(' ').slice(0, 300);
      (p.type === 'error' ? erros : avisos).add(`console.${p.type}: ${texto}`);
    } else if (mensagem.method === 'Runtime.exceptionThrown') {
      erros.add(`exceção: ${(p.exceptionDetails.exception?.description || p.exceptionDetails.text).slice(0, 300)}`);
    } else if (mensagem.method === 'Log.entryAdded' && ['error', 'warning'].includes(p.entry.level)) {
      (p.entry.level === 'error' ? erros : avisos).add(`navegador: ${p.entry.text.slice(0, 300)}`);
    } else if (mensagem.method === 'Network.requestWillBeSent') {
      enderecos.set(p.requestId, p.request.url.replace(base, ''));
    } else if (mensagem.method === 'Network.responseReceived' && p.response.status >= 400) {
      erros.add(`HTTP ${p.response.status}: ${p.response.url.replace(base, '')}`);
    } else if (mensagem.method === 'Network.loadingFailed' && !p.canceled) {
      erros.add(`download falhou (${p.blockedReason || p.errorText}): ${enderecos.get(p.requestId) || '?'}`);
    }
  };
  ouvintes.add(ouvir);
  await enviar('Log.enable', {}, sessionId);
  await enviar('Network.enable', {}, sessionId);
  await enviar('Page.addScriptToEvaluateOnNewDocument', { source: ESPIA }, sessionId);
  const carregou = new Promise(ok => {
    const aoCarregar = mensagem => {
      if (mensagem.sessionId !== sessionId || mensagem.method !== 'Page.loadEventFired') return;
      ouvintes.delete(aoCarregar);
      ok();
    };
    ouvintes.add(aoCarregar);
  });
  await enviar('Page.navigate', { url: base + pagina }, sessionId);
  await Promise.race([carregou, esperar(15000)]);
  await esperar(1200);
  let cliques = 0;
  if (clicar) {
    const resultado = await enviar('Runtime.evaluate',
      { expression: CLIQUES, awaitPromise: true, userGesture: true, returnByValue: true }, sessionId)
      .catch(erro => { erros.add(`os cliques automáticos falharam: ${erro.message}`); });
    cliques = resultado?.result?.value ?? 0;
    await esperar(600);
  }
  ouvintes.delete(ouvir);
  await enviar('Target.closeTarget', { targetId });
  relatorio.push({ pagina, cliques, erros: [...erros], avisos: [...avisos] });
}

// O service worker só registra no load; seis segundos bastam para o precache local.
const { targetId, sessionId } = await abrirAba();
await enviar('Page.navigate', { url: `${base}/` }, sessionId);
await esperar(6000);
const estadoDoSw = await enviar('Runtime.evaluate', {
  expression: `(async () => {
    if (!('serviceWorker' in navigator)) return JSON.stringify({ ativo: false, itens: 0 });
    const registro = await navigator.serviceWorker.getRegistration();
    let itens = 0;
    for (const chave of await caches.keys()) itens += (await (await caches.open(chave)).keys()).length;
    return JSON.stringify({ ativo: registro?.active?.state === 'activated', itens });
  })()`,
  awaitPromise: true, returnByValue: true,
}, sessionId);
await enviar('Target.closeTarget', { targetId });
const sw = JSON.parse(estadoDoSw.result.value);

chrome.kill();
servidor.close();
ws.close();
await esperar(300);
rmSync(perfil, { recursive: true, force: true });

const temSw = existsSync(path.join(raiz, 'sw.js'));
const comErro = relatorio.filter(item => item.erros.length);
const csp = cabecalhosDe('/')['Content-Security-Policy'];
console.log(`Build: ${raiz}`);
console.log(`CSP em /: ${csp || '(nenhuma no _headers)'}`);
for (const item of relatorio) {
  console.log(`${item.erros.length ? '✗' : '✓'} ${item.pagina}${clicar ? ` (${item.cliques} cliques)` : ''}`);
  item.erros.forEach(erro => console.log(`    ERRO  ${erro}`));
  item.avisos.forEach(aviso => console.log(`    aviso ${aviso}`));
}
const swOk = !temSw || (sw.ativo && sw.itens > 0);
console.log(temSw
  ? `Service worker: ${sw.ativo ? 'ativo' : 'NÃO ATIVOU'}, ${sw.itens} itens no cache`
  : 'Service worker: o build não tem sw.js (rode "npm run build", não só o vite build)');
console.log(`\n${relatorio.length} páginas, ${comErro.length} com erro.`);
process.exit(comErro.length || !swOk ? 1 : 0);
