// Piloto com teclas da Fase 2 do “Além da névoa” (Ilha das Pegadas) — revisão do Claude, 2026-12-20.
//
// Joga a ilha inteira numa sessão só, com as teclas dela: fala com o dragão-folha → ele voa para o vale → mede as
// trilhas do nível (com um erro de propósito) → chama o filhote, mostra o rio fundo, passa pelo raso e chega à
// manada → a moita → o farol → a pegada de 4 m → o ramo → a última conversa. No fim, tira as fotos do farol.
// O piloto anterior abria cada passo já pronto e não viu que o filhote nunca saía do lugar: a fase não terminava.
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-nevoa-r5/piloto-fase2.mjs [http://localhost:5173] [passeio|aventura|desafio] [pasta-das-fotos]
// Leva uns 2 minutos por nível. Usa a placa de vídeo (Metal); sem ela, o Chrome desenha a 3–5 quadros por segundo.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

const [base = 'http://localhost:5173', nivel = 'aventura', fotos = ''] = process.argv.slice(2);
const TETO = { chamadas: 260, triangulos: 280000 };
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const perfil = mkdtempSync(path.join(tmpdir(), 'piloto-fase2-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
  '--use-angle=metal', '--enable-gpu', '--hide-scrollbars', '--mute-audio', 'about:blank',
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
const erros = [];
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pendentes.has(msg.id)) { pendentes.get(msg.id)(msg); pendentes.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    const texto = d.exception?.description ?? d.text;
    if (!/ViewTransition/.test(texto)) erros.push(texto);
  }
});
const cmd = (method, params = {}) => new Promise((r) => {
  id += 1;
  const meu = id;
  pendentes.set(meu, r);
  ws.send(JSON.stringify({ id: meu, method, params }));
  setTimeout(() => { if (pendentes.has(meu)) { pendentes.delete(meu); r({}); } }, 30000);
});
const avaliar = async (expr) => {
  const r = await cmd('Runtime.evaluate', { expression: `(async () => JSON.stringify(await (${expr})))()`, awaitPromise: true });
  return JSON.parse(r.result?.result?.value ?? 'null');
};
await cmd('Runtime.enable');
await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
await cmd('Emulation.setFocusEmulationEnabled', { enabled: true });
if (fotos) mkdirSync(fotos, { recursive: true });

const TECLAS = {
  KeyW: ['w', 87], KeyA: ['a', 65], KeyD: ['d', 68], KeyS: ['s', 83], KeyE: ['e', 69], Enter: ['Enter', 13], Space: [' ', 32],
  Escape: ['Escape', 27], ArrowRight: ['ArrowRight', 39],
};
async function tecla(code, tipo) {
  if (code === 'ShiftLeft') { // o Shift vindo do protocolo esconde a página: vai como evento dela mesma
    await avaliar(`window.dispatchEvent(new KeyboardEvent('${tipo === 'keyDown' ? 'keydown' : 'keyup'}', { code: 'ShiftLeft', key: 'Shift', shiftKey: ${tipo === 'keyDown'} })) && 1`);
    return;
  }
  const [key, kc] = TECLAS[code];
  const texto = tipo === 'keyDown' && (key.length === 1 || code === 'Enter') ? { text: code === 'Enter' ? '\r' : key } : {};
  await cmd('Input.dispatchKeyEvent', { type: tipo, code, key, windowsVirtualKeyCode: kc, nativeVirtualKeyCode: kc, ...texto });
}
const apertar = async (code) => { await tecla(code, 'keyDown'); await esperar(60); await tecla(code, 'keyUp'); await esperar(200); };
async function segurar(codes, ms) {
  for (const c of codes) await tecla(c, 'keyDown');
  await esperar(ms);
  for (const c of codes) await tecla(c, 'keyUp');
}
let maior = { chamadas: 0, triangulos: 0, ondeC: '', ondeT: '' };
/** O estado do jogo, medindo de passagem o que a placa desenhou no último quadro. */
async function estado() {
  const r = await avaliar('window.__cena?.obterEstado ? { s: window.__cena.obterEstado(), r: window.__cena.renderer?.info?.render } : null').catch(() => null);
  if (r?.r) {
    const p = r.s?.posicao ?? {};
    const onde = `(${p.x?.toFixed(0)}, ${p.y?.toFixed(0)}, ${p.z?.toFixed(0)}) rumo ${p.direcao?.toFixed(0)}, ${r.s?.alem?.ilhas?.pegadas?.etapa}`;
    if (r.r.calls > maior.chamadas) maior = { ...maior, chamadas: r.r.calls, ondeC: onde };
    if (r.r.triangles > maior.triangulos) maior = { ...maior, triangulos: r.r.triangles, ondeT: onde };
  }
  return r?.s ?? null;
}
const ilha = async () => (await estado())?.alem?.ilhas?.pegadas ?? {};
async function abrirJogo(busca) {
  await cmd('Page.navigate', { url: `${base}/Games/ilhas-dos-dragoes/?${busca}` });
  for (let i = 0; i < 300; i += 1) {
    if ((await estado())?.etapa === 'jogando') { await esperar(1000); return; }
    await esperar(200);
  }
  throw new Error(`o jogo não abriu: ${busca}`);
}
async function foto(nome) {
  if (!fotos) return;
  const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  if (r.result?.data) writeFileSync(path.join(fotos, `${nome}.jpg`), Buffer.from(r.result.data, 'base64'));
}
const rumoAte = (p, x, z) => ((Math.atan2(x - p.x, -(z - p.z)) * 180) / Math.PI + 360) % 360;
const diferenca = (a, b) => ((a - b + 540) % 360) - 180;

/** Voa (ou anda, com `aPe`) até perto de (x, z). Chega sempre no chão. */
async function irAte(x, z, { raio = 5, aPe = false, limite = 260, aCadaPasso = null } = {}) {
  let antes = null;
  for (let i = 0; i < limite; i += 1) {
    const s = await estado();
    if (!s) { await esperar(200); continue; }
    // Voando reto contra duas árvores coladas ela fica encostada: como uma criança faria, sobe para passar por cima.
    if (antes && s.posicao.modo === 'voo' && Math.hypot(x - s.posicao.x, z - s.posicao.z) > 40
      && Math.hypot(s.posicao.x - antes.x, s.posicao.z - antes.z) < 0.3) await segurar(['Space'], 1200);
    antes = s.posicao;
    if (await aCadaPasso?.(s)) return s;
    const p = s.posicao;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d <= raio && p.modo !== 'voo') return s; // no raso ela vai nadando
    if (!aPe && p.modo === 'chao' && d > 45) { await segurar(['Space', 'KeyW'], 900); continue; }
    const dd = diferenca(rumoAte(p, x, z), p.direcao);
    const teclas = [];
    if (Math.abs(dd) > 6) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
    if (p.modo === 'voo') teclas.push(d > 30 ? 'KeyW' : 'KeyS', ...(d < 40 ? ['ShiftLeft'] : []), ...(d > 60 && p.y < 34 ? ['Space'] : []));
    else if (Math.abs(dd) < 35) teclas.push('KeyW');
    await segurar(teclas, p.modo === 'chao' ? Math.min(300, Math.max(120, d * 60)) : 220);
  }
  const s = await estado();
  throw new Error(`não chegou em (${x}, ${z}); parou em (${s?.posicao.x.toFixed(0)}, ${s?.posicao.z.toFixed(0)}), ${s?.posicao.modo}`);
}
const regua = () => avaliar(`(() => { const t = document.getElementById('tela-regua'); if (!t || t.hidden) return null;
  const svg = t.querySelector('.regua-desenho svg').getBoundingClientRect();
  return { texto: t.innerText, dica: t.querySelector('.regua-dica')?.innerText ?? '', campo: Boolean(t.querySelector('#regua-input')),
    botoes: [...t.querySelectorAll('.regua-opcao')].map(b => b.textContent), foco: [...t.querySelectorAll('.regua-opcao')].indexOf(document.activeElement), larguraDoDesenho: svg.width }; })()`);
async function responder(valor) {
  const r = await regua();
  if (r.campo) {
    await cmd('Input.insertText', { text: String(valor) });
    await apertar('Enter');
    return;
  }
  const alvo = r.botoes.findIndex(b => b === valor || b.startsWith(`${valor} `));
  if (alvo < 0) throw new Error(`a régua não tem o botão “${valor}”: ${r.botoes.join(', ')}`);
  for (let i = r.foco; i !== alvo; i = (i + 1) % r.botoes.length) await apertar('ArrowRight');
  await apertar('Enter');
}
/** Mede uma pegada só com o teclado. `errarAntes`: uma resposta errada de propósito no primeiro passo. */
async function medir(id_, medida, perna, dono, errarAntes = null, nomeDaFoto = '') {
  await apertar('KeyE');
  await esperar(300);
  let r = await regua();
  conferir(`${id_}: o E abre a régua, com o desenho grande`, Boolean(r) && r.larguraDoDesenho > 600, `${r?.larguraDoDesenho?.toFixed(0)} px`);
  if (nivel !== 'passeio') {
    if (errarAntes !== null) {
      await responder(errarAntes);
      r = await regua();
      conferir(`${id_}: a resposta errada dá dica, sem “errado”`, r.dica.length > 0 && !/errad/i.test(r.dica), r.dica);
      if (r.campo) await avaliar(`(document.getElementById('regua-input').value = '') || 1`);
    }
    if (nomeDaFoto) await foto(nomeDaFoto);
    await responder(medida);
    await responder(perna);
  } else {
    conferir(`${id_}: no Passeio a conta já vem pronta`, r.texto.includes(`4 × ${medida} = ${perna}`));
    if (nomeDaFoto) await foto(nomeDaFoto);
  }
  await responder(dono);
  await apertar('Enter'); // “Pronto”
  const feitos = (await ilha()).feitos ?? [];
  conferir(`${id_}: medida`, feitos.includes(id_) && !(await regua()), feitos.join(', '));
}

let falhas = 0;
function conferir(nome, ok, detalhe = '') {
  console.log(`${ok ? 'ok    ' : 'FALHOU'}  [${nivel}] ${nome}${detalhe ? ` (${detalhe})` : ''}`);
  if (!ok) falhas += 1;
}
const objeto = nome => avaliar(`(() => { const o = window.__cena.cena.getObjectByName(${JSON.stringify(nome)}); return o ? { x: o.position.x, y: o.position.y, z: o.position.z, visivel: o.visible } : null; })()`);

try {
  await abrirJogo(`passo=n2.amigo&nivel=${nivel}&qualidade=bonito`);

  const L = await avaliar(`Promise.all([import('/Games/ilhas-dos-dragoes/ilha-das-pegadas.js'), import('/Games/ilhas-dos-dragoes/travessia.js')])
    .then(([m, t]) => ({ ...Object.fromEntries(m.TRILHAS_PEGADAS.map(x => [x.id, x.inicio])), amigo: t.PECAS_DO_ACAMPAMENTO.amigo }))`);

  // 1. A conversa no acampamento e o voo do dragão-folha até o vale (W3)
  conferir('o filhote só aparece quando chega a vez dele', (await objeto('alem-filhote-pescocudinho'))?.visivel === false);
  const { amigo: A } = L;
  await irAte(A.x - 4, A.z - 1, { raio: 2, aPe: true });
  await apertar('KeyE');
  await esperar(2500);
  conferir('a conversa leva às trilhas', (await ilha()).etapa === 'trilhas', await avaliar(`(() => { const p = window.__cena.obterEstado().posicao; return p.modo + ' ' + p.x.toFixed(1) + ' ' + p.z.toFixed(1); })()`));
  const noAr = await objeto('alem-dragao-folha');
  conferir('o dragão-folha vai voando, sem sumir', noAr.y > 8 && noAr.x > 1095 && noAr.x < 1168, `x ${noAr.x.toFixed(0)}, y ${noAr.y.toFixed(0)}`);
  await foto('jogo-f2-0-voo-do-amigo');

  // 2. As trilhas do nível
  await irAte(L.fina.x, L.fina.z, { raio: 5 });
  await foto('jogo-f2-1-trilhas');
  await medir('fina', 15, 60, 'Caçador pequeno', 20, 'jogo-f2-regua');
  if (nivel !== 'passeio') {
    await irAte(L.gordinha.x, L.gordinha.z, { raio: 5 });
    await medir('gordinha', 30, 120, 'Três-dedos');
  }
  await irAte(L.redonda.x, L.redonda.z, { raio: 5 });
  await medir('redonda', 75, 300, 'Pescoçudo');
  conferir('as trilhas do nível levam ao filhote', (await ilha()).etapa === 'filhote', (await ilha()).etapa);

  // 3. O filhote perdido: pelo chão, com a volta pelo raso
  await irAte(1234, 64, { raio: 5 });
  await apertar('KeyE');
  conferir('ele vem quando ela chama', (await ilha()).dados?.filhote?.seguindo === true);
  let maiorPulo = 0;
  let antes = null;
  const rota = [[1256, 66], [1267, 79], [1274, 86], [1297, 85], [1306, 86], [1318, 81], [1320, 66], [1328, 56]];
  for (const [i, [x, z]] of rota.entries()) {
    await irAte(x, z, {
      raio: 2.5,
      aPe: true,
      aCadaPasso: async (s) => {
        const f = await objeto('alem-filhote-pescocudinho');
        const agora = Date.now();
        if (antes) maiorPulo = Math.max(maiorPulo, Math.hypot(f.x - antes.x, f.z - antes.z) / Math.max(0.05, (agora - antes.t) / 1000));
        antes = { ...f, t: agora };
        // espera por ele quando abre demais
        for (let k = 0; k < 20 && s.alem.ilhas.pegadas.etapa === 'filhote'; k += 1) {
          const g = await objeto('alem-filhote-pescocudinho');
          if (Math.hypot(g.x - s.posicao.x, g.z - s.posicao.z) < 14) break;
          await esperar(250);
        }
        return s.alem.ilhas.pegadas.etapa === 'fujao';
      },
    });
    if (i === 2) await foto('jogo-f2-2-filhote');
  }
  for (let i = 0; i < 40 && (await ilha()).etapa === 'filhote'; i += 1) await esperar(250);
  conferir('ele chega à manada pelo raso', (await ilha()).etapa === 'fujao', (await ilha()).etapa);
  conferir('andou o caminho todo, sem se teletransportar', maiorPulo > 1 && maiorPulo < 12, `no máximo ${maiorPulo.toFixed(1)} m/s`);
  await esperar(2500);
  await foto('jogo-f2-3-manada');

  // 4. A moita, o farol, a pegada de 4 m e o ramo
  await irAte(1221, 11, { raio: 6 });
  await apertar('KeyE');
  await esperar(1500);
  conferir('a moita solta o filhote brasa', (await ilha()).etapa === 'farol' && (await objeto('alem-fujao-brasa')).visivel);
  await irAte(1228, 28, { raio: 5 });
  await apertar('KeyE');
  await esperar(5000);
  const aceso = await estado();
  conferir('o farol acende e a névoa abre', aceso.alem.farois.includes('pegadas') && await avaliar('window.__cena.cena.fog.far > 590'));
  await foto('jogo-f2-4-farol-aceso');
  await irAte(1246, 5, { raio: 5 });
  await esperar(1500);
  await foto('jogo-f2-5-pegadona');
  await medir('pegadona', 4, 16, 'Nenhum desses!', nivel === 'passeio' ? null : 3);
  await irAte(1253, 12, { raio: 4, aPe: true });
  await apertar('KeyE');
  conferir('o ramo fica guardado', (await estado()).alem.presentes?.ramo === 'guardado');

  // 5. A última conversa
  await irAte(1174, 14, { raio: 3 });
  await apertar('KeyE');
  await esperar(500);
  const fim = await estado();
  conferir('a ilha termina', fim.alem.ilhas.pegadas.etapa === 'fim' && fim.alem.etapa === 'duas-ilhas', `${fim.alem.ilhas.pegadas.etapa}, ${fim.alem.etapa}`);
  // a última conversa espera as falas da pegada e do ramo acabarem
  let caixa = '';
  for (let i = 0; i < 80 && !/Dragão-folha: 16 metros/.test(caixa); i += 1) { await esperar(250); caixa = await avaliar('document.body.innerText'); }
  conferir('as falas têm o nome de quem fala', !/undefined/.test(caixa) && /Dragão-folha: 16 metros/.test(caixa));
  await foto('jogo-f2-6-fim');

  // 6. O farol visto de fora, de dia e de noite
  for (const [nome, hora] of [['jogo-f2-7-farol-dia', 11], ['jogo-f2-8-farol-noite', 22]]) {
    await abrirJogo(`passo=n2.pegadona&nivel=${nivel}&qualidade=bonito&hora=${hora}&parado&hud=0&cam=1190,24,62&mira=1262,24,12`);
    await esperar(1500);
    await foto(nome);
  }
  conferir('dentro do teto de desenho', maior.chamadas <= TETO.chamadas && maior.triangulos <= TETO.triangulos, `${maior.chamadas} chamadas em ${maior.ondeC}; ${maior.triangulos} triângulos em ${maior.ondeT}`);
  conferir('console sem erro', erros.length === 0, erros.slice(0, 3).join(' | '));
} catch (e) {
  await foto('piloto-parou');
  conferir('o piloto terminou', false, `${e.message} ${erros.slice(0, 2).join(' | ')}`);
} finally {
  ws.close();
  chrome.kill('SIGKILL');
  await esperar(300);
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* o Chrome pode ainda estar saindo */ }
}
console.log(falhas ? `\n[${nivel}] ${falhas} falha(s).` : `\n[${nivel}] Tudo certo.`);
process.exitCode = falhas ? 1 : 0;
