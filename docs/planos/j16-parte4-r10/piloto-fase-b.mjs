// Piloto com teclas da Fase B da Parte 4 (“Terra, mar e vento”).
// Joga numa sessão só, com teclas e mouse de verdade, sem abrir passo pronto:
//   Fase A pronta → Folha (rampas + 20 canteiros + recarrega + pedido + crescer) →
//   Água (20 objetos + latão trocado + recarrega com 7 + gráfico + pedido + crescer) →
//   Nuvem (corrente de ar até ceu-4 + carona no vento + pena + chuva nas ilhas + recarrega na nuvem + crescer).
//
// Uso, com o servidor do Vite rodando (npm run dev):
//   node docs/planos/j16-parte4-r10/piloto-fase-b.mjs [http://localhost:5173] [passeio|aventura|desafio] [pasta-das-fotos] [tudo|agua|nuvem]
import * as pedacoCasas from '../../../Games/ilhas-dos-dragoes/casas.js';
import { definirCasas } from '../../../Games/ilhas-dos-dragoes/casas-ponte.js';
import { definirExpansao } from '../../../Games/ilhas-dos-dragoes/expansao-ponte.js';
import * as pedacoExpansao from '../../../Games/ilhas-dos-dragoes/expansao.js';
import { CORRENTE_DE_AR, ILHAS_DO_CEU } from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarCasas, criarFixtureParte4 } from '../../../tests/apoio/ilhas-parte4.js';
import { abrirNoChrome } from '../j16-parte4-r9/no-chrome.mjs';

const [base = 'http://localhost:5173', nivel = 'desafio', fotos = '', parte = 'tudo'] = process.argv.slice(2);
definirCasas(pedacoCasas);
definirExpansao(pedacoExpansao);
const { HISTORIA_DAS_CASAS: H, pontoDaCasa, ilhasAlvoDoNivel, ilhaSobANuvem, ilhaRegada, lerBrinquedoNuvem } = pedacoCasas;

let falhas = 0;
const conferir = (nome, ok, extra = '') => {
  if (!ok) falhas += 1;
  console.log(`${ok ? 'ok   ' : 'FALHA'} [${nivel}] ${nome}${extra ? ` — ${extra}` : ''}`);
};
const j = await abrirNoChrome({ base, fotos });
const {
  apertar, ate, avaliar, clicar, esperar, estado, foto, irAte, prender, soltar, textoDe, visivel,
} = j;
const passoDe = (s, id) => pedacoCasas.passoDaCasa(s, id);
const acaoNaTela = () => textoDe('.hud-acao-e');
const comMouse = nivel === 'passeio';
const confirmar = async (seletor) => { if (comMouse) await clicar(seletor); else await apertar('Enter'); };
const BOTAO_DO_BALAO = '.conversa-amigo .aviso-botao';

async function falarCom(id) {
  const nome = pedacoCasas.nomeDoDono(await estado(), id);
  const serve = texto => texto.includes(`falar com ${nome}`) || texto.includes('acender a luz') || (id === 'nuvem' && texto.includes('subir na nuvem'));
  let achou = false;
  for (let i = 0; i < 6; i += 1) {
    const f = pedacoExpansao.lugarDoFilhote(await estado(), id);
    const ang = (f.giro ?? 0) + [0, 0.9, -0.9, 1.8, -1.8, 3.1][i];
    const s = Math.sin(ang);
    const k = Math.cos(ang);
    // No convite ele ainda está no Santuário; lá em cima, só depois da ida.
    const noCeu = f.y > 150;
    if (noCeu && (await estado()).posicao.y < 155) {
      await voarParaCeu4();
    } else {
      await irAte(f.x + s * 2.2, f.z + k * 2.2, { raio: 1.8 + (i % 2) * 0.4, teto: noCeu ? 168 : 45, limite: 90000 });
    }
    await esperar(300);
    if (serve(await acaoNaTela())) { achou = true; break; }
  }
  conferir(`o E fala com ${nome}`, achou, await acaoNaTela());
  if (!achou) throw new Error(`não conseguiu abrir conversa com ${nome}`);
  await apertar('KeyE');
  await esperar(250);
}

/** Voa até perto de `(x, z)` sem exigir pouso (para passar por dentro da corrente de ar). */
async function voarPerto(x, z, { raio = 12, teto = 45, limite = 120000 } = {}) {
  const rumoAte = (p) => ((Math.atan2(x - p.x, -(z - p.z)) * 180) / Math.PI + 360) % 360;
  const dif = (a, b) => ((a - b + 540) % 360) - 180;
  const fim = Date.now() + limite;
  while (Date.now() < fim) {
    const s = await estado();
    if (!s) { await esperar(80); continue; }
    const p = s.posicao;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d <= raio || (teto === 45 && p.y >= 166)) { await soltar(); return s; }
    const dd = dif(rumoAte(p), p.direcao);
    const teclas = [];
    if (Math.abs(dd) > 7) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
    if (p.modo !== 'voo') teclas.push('Space', 'KeyW');
    else {
      teclas.push('KeyW');
      if (p.y < teto) teclas.push('Space');
    }
    await prender(teclas);
    await esperar(80);
  }
  await soltar();
  throw new Error(`não passou perto de (${x}, ${z})`);
}

/** Sobe pela corrente de ar até a zona do céu e pousa na ilha ceu-4. */
async function voarParaCeu4() {
  const s0 = await estado();
  if (Math.hypot(s0.posicao.x - (-45), s0.posicao.z - (-165)) < 24 && s0.posicao.y > 158) return;
  if (s0.posicao.y < 166) {
    await voarPerto(CORRENTE_DE_AR.x, CORRENTE_DE_AR.z, { raio: 14, teto: 45, limite: 120000 });
    const fimSubida = Date.now() + 25000;
    while (Date.now() < fimSubida) {
      const s = await estado();
      if (s.posicao.y >= 168) break;
      await prender(['Space']);
      await esperar(120);
    }
    await soltar();
  }
  await irAte(-45, -160, { raio: 14, teto: 168, limite: 90000 });
}

async function responderDigitado(val) {
  await avaliar("document.querySelector('#casa-resposta')?.focus()");
  for (const ch of String(val)) await apertar(`Digit${ch}`);
  await apertar('Enter');
  await esperar(180);
}

async function brincarFolha() {
  conferir('Folha: botão fazer chover aparece', await visivel('.casa-painel .botao-primario'));
  await foto(`f-${nivel}-3-rampas`);
  await confirmar('.casa-painel .botao-primario');
  await ate(async () => /Do mais limpo/.test(await textoDe('.casa-painel h2')), 10000);
  // Engano proposital na ordem
  await apertar('Digit3');
  await esperar(150);
  conferir('Folha: engano na ordem dá dica', Boolean(await textoDe('.casa-painel .mesa__dica')));
  // Ordem correta nos botões misturados [folhas(1), plantas(2), pelada(3)]
  for (const d of ['Digit2', 'Digit1', 'Digit3']) { await apertar(d); await esperar(140); }
  await esperar(200);
  await foto(`f-${nivel}-4-jardim`);

  // Avança contas/plantio até pelo menos 2 mudas e recarrega no meio
  let recarregouFolha = false;
  for (let guard = 0; guard < 25; guard += 1) {
    const titulo = await textoDe('.casa-painel h2');
    if (/Jardim pronto/.test(titulo)) break;
    if (/Contar/.test(titulo)) {
      const txt = await textoDe('.casa-painel');
      const ans = txt.includes('décima') ? '2' : (txt.includes('quarta') ? '5' : '10');
      if (nivel === 'aventura') {
        const idx = ans === '5' ? 1 : (ans === '10' ? 1 : 0);
        await clicar('.mesa__resposta', idx);
      } else {
        await responderDigitado(ans);
      }
      continue;
    }
    if (/Plantar/.test(titulo)) {
      await apertar('KeyE');
      await esperar(110);
      const mask = (await estado()).casas.casa.folha?.dados?.m ?? 0;
      if (!recarregouFolha && mask >= 3) {
        recarregouFolha = true;
        await apertar('Escape');
        await esperar(250);
        const antes = (await estado()).casas.casa.folha.dados.m;
        await j.recarregar();
        conferir('Folha: recarregar guarda mudas plantadas', (await estado()).casas.casa.folha.dados.m === antes, `m=${antes}`);
        if (!/rampas/.test(await acaoNaTela())) {
          const b = pontoDaCasa('folha', H.folha.brinquedo.x, H.folha.brinquedo.z);
          await irAte(b.x, b.z, { raio: 4.5, aPe: true });
        }
        await apertar('KeyE');
        await esperar(300);
        if (await visivel('.conversa-amigo')) await confirmar(BOTAO_DO_BALAO);
      }
    }
  }
  conferir('Folha: concluiu o jardim', /Jardim pronto/.test(await textoDe('.casa-painel h2')));
  await confirmar('.casa-painel .botao-primario');
}

async function brincarAgua() {
  // Latão trocado proposital no primeiro objeto (garrafa de plástico = 1)
  await apertar('Digit4');
  await esperar(150);
  conferir('Água: latão trocado dá dica e não soma', Boolean(await textoDe('.casa-painel .mesa__dica')) && (await textoDe('.agua-grafico__topo')).includes('0 de 20'));
  // Separa 7 objetos e recarrega
  const teclaMat = { plastico: 'Digit1', metal: 'Digit2', papel: 'Digit3', vidro: 'Digit4' };
  for (let i = 0; i < 7; i += 1) {
    const m = (await estado()).casas.casa.agua?.dados?.m ?? 0;
    const obj = pedacoCasas.proximoObjeto(m);
    await apertar(teclaMat[obj.material]);
    await esperar(100);
  }
  await apertar('Escape');
  await esperar(250);
  const m7 = (await estado()).casas.casa.agua?.dados?.m ?? 0;
  await j.recarregar();
  conferir('Água: recarregar com 7 separados volta igual', (await estado()).casas.casa.agua?.dados?.m === m7, String(pedacoCasas.contagemDoGrafico(m7).total));
  if (!/lixo/.test(await acaoNaTela())) {
    const b = pontoDaCasa('agua', H.agua.brinquedo.x, H.agua.brinquedo.z);
    await irAte(b.x, b.z, { raio: 5.5 });
  }
  await apertar('KeyE');
  await esperar(300);
  if (await visivel('.conversa-amigo')) await confirmar(BOTAO_DO_BALAO);
  // Separa os 13 restantes
  for (let i = 0; i < 15; i += 1) {
    if (/Lendo o gráfico/.test(await textoDe('.casa-painel h2'))) break;
    const m = (await estado()).casas.casa.agua?.dados?.m ?? 0;
    const obj = pedacoCasas.proximoObjeto(m);
    if (!obj) break;
    await apertar(teclaMat[obj.material]);
    await esperar(90);
  }
  await esperar(200);
  await foto(`g-${nivel}-4-grafico`);
  // Responde perguntas do gráfico
  const qs = pedacoCasas.perguntasDaAgua(nivel);
  for (const q of qs) {
    if (q.tipo === 'numero') await responderDigitado(q.resposta);
    else if (q.tipo === 'parte') await apertar({ metade: 'Digit1', quarta: 'Digit2', decima: 'Digit3' }[q.resposta]);
    else if (q.tipo === 'material') await apertar(`Digit${q.opcoes.indexOf(q.resposta) + 1}`);
    else await apertar(`Digit${q.opcoes.indexOf(q.resposta) + 1}`);
    await esperar(160);
  }
  conferir('Água: concluiu leitura do gráfico', /Praia limpa/.test(await textoDe('.casa-painel h2')));
  await confirmar('.casa-painel .botao-primario');
}

async function guiarNuvemAte(ilhaId) {
  const alvo = ILHAS_DO_CEU.find(ic => ic.id === ilhaId);
  const alturaDaFaixa = { norte: 227, leste: 212, sul: 197, oeste: 182 };
  let eixo = 'x';
  const fim = Date.now() + 90000;
  while (Date.now() < fim) {
    const s = await estado();
    const n = s?.casaNuvem;
    if (!n?.emCima) throw new Error('saiu da nuvem durante a carona');
    if (ilhaSobANuvem(n.x, n.z, 10)?.id === ilhaId) { await soltar(); return true; }
    const dx = alvo.x - n.x;
    const dz = alvo.z - n.z;
    if (eixo === 'x' && Math.abs(dx) <= 4) eixo = 'z';
    else if (eixo === 'z' && Math.abs(dx) > 22) eixo = 'x';
    const faixa = eixo === 'x' ? (dx > 0 ? 'leste' : 'oeste') : (dz > 0 ? 'sul' : 'norte');
    const yAlvo = alturaDaFaixa[faixa];
    if (n.y < yAlvo - 1.2) await prender(['KeyW']);
    else if (n.y > yAlvo + 1.2) await prender(['KeyS']);
    else await soltar();
    await esperar(90);
  }
  await soltar();
  return false;
}

/** Espaço sai voando de verdade (sem ser puxada de volta), e Shift em cima da nuvem pousa nela. */
async function conferirDecolagem() {
  const n0 = (await estado()).casaNuvem;
  await prender(['Space']);
  await esperar(700);
  await soltar();
  await esperar(900);
  const s = await estado();
  conferir('Nuvem: Espaço sai voando e ela não é puxada de volta', !s.casaNuvem?.emCima && s.posicao.modo === 'voo', `y ${n0.y.toFixed(0)} → ${s.posicao.y.toFixed(0)}`);
  // Volta para cima da nuvem e desce com Shift.
  const fim = Date.now() + 60000;
  while (Date.now() < fim) {
    const e = await estado();
    const n = e.casaNuvem;
    if (n?.emCima) break;
    const p = e.posicao;
    const d = Math.hypot(n.x - p.x, n.z - p.z);
    const dd = ((((Math.atan2(n.x - p.x, -(n.z - p.z)) * 180) / Math.PI - p.direcao + 540) % 360) + 360) % 360 - 180;
    const teclas = [];
    if (d <= 6.5) { teclas.push('KeyS', 'ShiftLeft'); } else {
      if (Math.abs(dd) > 7) teclas.push(dd > 0 ? 'KeyD' : 'KeyA');
      if (Math.abs(dd) < 40) teclas.push(d > 25 || p.velocidade < 6 ? 'KeyW' : 'KeyS');
      else teclas.push('KeyS');
      if (p.y < n.y + 4) teclas.push('Space');
      else if (p.y > n.y + 7) teclas.push('ShiftLeft');
    }
    await prender(teclas);
    await esperar(60);
  }
  await soltar();
  conferir('Nuvem: Shift em cima dela pousa de volta', Boolean((await estado()).casaNuvem?.emCima));
}

async function brincarNuvem() {
  conferir('Nuvem: subiu na nuvem', Boolean((await estado()).casaNuvem?.emCima));
  conferir('Nuvem: sai do lado da casa até a altura dos ventos', await ate(s => s.casaNuvem?.emCima && !s.casaNuvem.saindo && s.casaNuvem.y >= 190, 8000));
  await conferirDecolagem();
  if (nivel === 'desafio') {
    await clicar('.nuvem-hud__acoes button', 0);
    await esperar(300);
    conferir('Nuvem: soltou pena no desafio', ((await estado()).casas.casa.nuvem?.dados?.p ?? 0) > 0);
  }
  await apertar('KeyP');
  await esperar(250);
  conferir('Nuvem: P continua sendo a pausa', await visivel('#tela-pausa'));
  await apertar('Escape');
  await esperar(250);
  await foto(`n-${nivel}-3-carona`);
  const alvos = ilhasAlvoDoNivel(nivel);
  for (let i = 0; i < alvos.length; i += 1) {
    const id = alvos[i];
    const chegou = await guiarNuvemAte(id);
    conferir(`Nuvem: alcançou ${id}`, chegou);
    await apertar('KeyE');
    await esperar(400);
    const b = lerBrinquedoNuvem((await estado()).casas.casa.nuvem?.dados);
    conferir(`Nuvem: regou ${id}`, ilhaRegada(b, id));
    if (i === 0) {
      await j.recarregar();
      const sr = await estado();
      conferir('Nuvem: recarregar acorda numa ilha do céu com rega salva', !sr.casaNuvem?.emCima && sr.posicao.y > 95 && ilhaRegada(lerBrinquedoNuvem(sr.casas.casa.nuvem?.dados), id));
      if (i + 1 < alvos.length) {
        await voarParaCeu4();
        await falarCom('nuvem');
        await esperar(250);
        if (await visivel('.conversa-amigo')) await confirmar(BOTAO_DO_BALAO);
        await esperar(400);
      }
    }
  }
  // Volta para a casa na ceu-4
  await ate(s => passoDe(s, 'nuvem') === 'luz', 5000);
  if ((await estado()).casaNuvem?.emCima) {
    await clicar('.nuvem-hud__acoes button', 1);
    await esperar(400);
  }
  conferir('Nuvem: pronto para acender a luz', passoDe(await estado(), 'nuvem') === 'luz');
}

async function fazerCasa(id, letra) {
  const nome = pedacoCasas.nomeDoDono(await estado(), id);
  await falarCom(id);
  await foto(`${letra}-${nivel}-1-convite`);
  await confirmar(BOTAO_DO_BALAO);
  await esperar(500);
  conferir(`${nome} sai voando junto`, pedacoCasas.quemVai(await estado()) === id);
  if (id === 'nuvem') {
    await voarParaCeu4();
  } else {
    const chegada = pontoDaCasa(id, ...H[id].obra);
    await irAte(chegada.x, chegada.z, { raio: 6 });
  }
  conferir(`${id}: os dois chegam à obra`, await ate(s => passoDe(s, id) === 'problema', 15000));
  await esperar(1200);
  await falarCom(id);
  await foto(`${letra}-${nivel}-2-problema`);
  await confirmar(BOTAO_DO_BALAO);
  await esperar(500);

  if (id === 'folha') await brincarFolha();
  else if (id === 'agua') await brincarAgua();
  else await brincarNuvem();

  if (id !== 'nuvem') {
    await esperar(400);
    conferir(`${id}: parede sobe e falta o pedido`, pedacoCasas.paredePronta(await estado(), id));
    const alvo = pedacoCasas.pedidoEsperando(await estado());
    if (!(await acaoNaTela()).includes('pedir a')) await irAte(alvo.pe.x, alvo.pe.z, { raio: 5, aPe: true });
    await esperar(200);
    conferir(`${id}: o E faz o pedido`, (await acaoNaTela()).includes(`pedir a ${nome}`), await acaoNaTela());
    await apertar('KeyE');
    await ate(s => s.casaPedido?.fase === 'sopra', 8000);
    await esperar(600);
    await foto(`${letra}-${nivel}-5-pedido`);
    conferir(`${id}: ele sopra e a casa fica pronta`, await ate(s => passoDe(s, id) === 'luz' && !s.casaPedido, 14000));
  }
  await falarCom(id);
  await confirmar(BOTAO_DO_BALAO);
  conferir(`${id}: cena de crescer começa`, await ate(async () => avaliar("window.__cena.obterCenaIlha()?.tipo === 'casa-cresce'"), 3000));
  await ate(async () => (await avaliar('window.__cena.obterCenaIlha()?.t ?? 0')) > 5.8, 9000);
  await foto(`${letra}-${nivel}-6-cresceu`);
  conferir(`${nome} cresceu`, await ate(s => pedacoCasas.jaCresceu(s, id), 9000));
  await esperar(400);
  await confirmar(BOTAO_DO_BALAO);
  const cad = (await estado()).caderno;
  conferir(`${id}: 3 entradas no caderno`, [...H[id].entradas, H[id].entradaDoBrinquedo].every(e => cad[e]));
}

try {
  const prontas = { nuvem: ['brasa', 'gelo', 'folha', 'agua'], agua: ['brasa', 'gelo', 'folha'] }[parte] ?? ['brasa', 'gelo'];
  const inicial = criarFixtureParte4({
    nivel,
    casas: criarCasas('casas', {
      daVez: parte === 'tudo' ? 'folha' : parte,
      luzes: prontas,
      casa: Object.fromEntries(prontas.map(id => [id, { etapa: 'pronta', feitos: [], dados: {} }])),
    }),
    posicao: parte === 'nuvem' ? { x: -45, y: 163.3, z: -160, modo: 'chao', direcao: 0, naZonaDoCeu: true } : { x: 6, z: 246, modo: 'chao', direcao: 0 },
    relogio: { hora: 8 },
  });
  await j.comecarDe(inicial);
  if (parte === 'tudo') await fazerCasa('folha', 'f');
  if (parte !== 'nuvem') await fazerCasa('agua', 'g');
  await fazerCasa('nuvem', 'n');

  const sFim = await estado();
  conferir('5 luzes acesas no total', sFim.casas.luzes.length === 5, sFim.casas.luzes.join(','));
  conferir('nenhuma fala estranha', !/undefined|NaN|\{\w+\}/.test(await avaliar('document.body.innerText')));
  conferir('console sem erro', j.erros.length === 0, j.erros.slice(0, 3).join(' | '));
  console.log(`      desenho: até ${j.maior.chamadas} chamadas em ${j.maior.ondeC}; ${j.maior.triangulos} triângulos em ${j.maior.ondeT}`);
} catch (e) {
  await j.soltar();
  await foto(`parou-${nivel}`);
  conferir('o piloto terminou', false, `${e.message} ${j.erros.slice(0, 2).join(' | ')}`);
} finally {
  await j.fechar();
}
console.log(falhas ? `\n[${nivel}] ${falhas} falha(s).` : `\n[${nivel}] Tudo certo.`);
process.exit(falhas ? 1 : 0);
