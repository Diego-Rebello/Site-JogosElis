// Chamadas de desenho e triângulos da folha 1, em 6 pontos (Etapa N0A; orçamento na seção 3.12 do plano).
// As etapas seguintes rodam de novo e comparam com a tabela da N0A.
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-nevoa-r4/medir-folha-1.mjs [http://localhost:5173] [pasta-das-fotos] [passo=p3.fim]
// Com `passos=n1.chegada,n1.acampamento` no lugar do `passo=`, mede esses passos, cada um no seu lugar (folha 2).
// O jogo fica parado (`&parado`): o mesmo quadro sai igual toda vez. Cada ponto é medido 2 vezes.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const [base = 'http://localhost:5173', fotos = '', passo = 'passo=p3.fim'] = process.argv.slice(2);

/** [nome, x, z, y (vazio = no chão), direção em graus: 0 = norte, 90 = leste] */
const PASSOS = passo.startsWith('passos=') ? passo.slice(7).split(',') : [];
const PONTOS = PASSOS.length ? PASSOS.map(p => [p]) : [
  ['Ninho', -48, 238, '', 129],
  ['Santuário', -18, 272, '', 0],
  ['G5, olhando para leste', 500, 100, 30, 90],
  ['Monte Brasa', 120, -230, 70, 318],
  ['Ilha Misteriosa', -150, 420, 40, 254],
  ['Ilhas do Céu', -60, -60, 150, 330],
];

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'medir-folha-1-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', 'about:blank',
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
const avaliar = async expr => JSON.parse((await cmd('Runtime.evaluate', { expression: `JSON.stringify(${expr})` })).result?.result?.value ?? 'null');
await cmd('Runtime.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
if (fotos) mkdirSync(fotos, { recursive: true });

async function medir([nome, x, z, y, direcao], qualidade, foto) {
  const em = [x, z, y].filter(v => v !== '').join(',');
  const onde = PASSOS.length ? `passo=${nome}` : `${passo}&em=${em}&direcao=${direcao}`;
  const url = `${base}/Games/ilhas-dos-dragoes/?${onde}&hora=10&dia=26&nivel=desafio`
    + `&qualidade=${qualidade}&parado&semSalvar`;
  await cmd('Page.navigate', { url: 'about:blank' });
  await cmd('Page.navigate', { url });
  let pronto = false;
  for (let i = 0; i < 300 && !pronto; i += 1) {
    await esperar(200);
    pronto = (await avaliar("document.documentElement.dataset.pronto === '1'")) === true;
  }
  if (!pronto) return null;
  const r = await avaliar('({ chamadas: __cena.renderer.info.render.calls, triangulos: __cena.renderer.info.render.triangles })');
  if (foto) {
    const f = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    writeFileSync(path.join(fotos, `${nome.normalize('NFD').replace(/[^a-z0-9]/gi, '')}-${qualidade}.jpg`), Buffer.from(f.result.data, 'base64'));
  }
  return r;
}

console.log('| Ponto | `em` e direção | Normal | Bonito |\n|---|---|---|---|');
let falhou = false;
for (const ponto of PONTOS) {
  const celulas = [];
  for (const qualidade of ['normal', 'bonito']) {
    const a = await medir(ponto, qualidade, Boolean(fotos));
    const b = await medir(ponto, qualidade, false);
    const igual = a && b && a.chamadas === b.chamadas && a.triangulos === b.triangulos;
    if (!igual) falhou = true;
    celulas.push(igual ? `${a.chamadas} · ${a.triangulos}` : `DIFERENTE: ${JSON.stringify([a, b])}`);
  }
  console.log(`| ${ponto[0]} | ${PASSOS.length ? 'o do passo' : `${ponto.slice(1, 4).filter(v => v !== '').join(', ')} · ${ponto[4]}°`} | ${celulas.join(' | ')} |`);
}
if (erros.size) { console.log('ERROS', [...erros]); falhou = true; }
ws.close();
chrome.kill();
await esperar(500);
try { rmSync(perfil, { recursive: true, force: true }); } catch { /* pasta temporária */ }
process.exit(falhou ? 1 : 0);
