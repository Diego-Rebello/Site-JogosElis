// Chamadas e triângulos da Fase C (Cristal, Lua, foto das estrelas, noite das sete luzes e Santuário).
// Uso, com o Vite rodando (npm run dev):
//   node docs/planos/j16-parte4-r11/medir-fase-c.mjs [http://localhost:5173] [pasta-das-fotos]
import * as P from '../../../Games/ilhas-dos-dragoes/casas.js';
import { DONOS_DAS_CASAS } from '../../../Games/ilhas-dos-dragoes/casas-base.js';
import { criarCasas, criarFixtureCasa, criarFixtureParte4 } from '../../../tests/apoio/ilhas-parte4.js';
import { abrirNoChrome } from '../j16-parte4-r9/no-chrome.mjs';

const [base = 'http://localhost:5173', fotos = 'docs/planos/j16-parte4-r11/capturas'] = process.argv.slice(2);
const SETE = [...DONOS_DAS_CASAS];
const prontas = criarCasas('fim', {
  luzes: SETE,
  casa: Object.fromEntries(SETE.map(id => [id, { etapa: 'pronta', feitos: [], dados: {} }])),
  constelacao: { nome: 'Sete Luzes', linhas: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]] },
});

const j = await abrirNoChrome({ base, fotos });
const medir = async (estado, nomeFoto = '') => {
  await j.comecarDe(estado, 'parado');
  await j.esperar(800);
  const r = await j.avaliar('window.__cena.renderer.info.render');
  if (nomeFoto) await j.foto(nomeFoto);
  return { calls: r.calls, triangles: r.triangles, texto: `${r.calls} · ${r.triangles.toLocaleString('pt-BR')}` };
};
try {
  console.log('| Ponto | Sem casas | Com casa / cena |\n|---|---|---|');
  // Cristal
  const aC = P.pontoDaCasa('cristal', 2.2, 10.5);
  const bC = P.pontoDaCasa('cristal', 0, 0);
  const dirC = ((Math.atan2(bC.x - aC.x, -(bC.z - aC.z)) * 180) / Math.PI + 360) % 360;
  const comumC = { nivel: 'desafio', relogio: { hora: 10 }, posicao: { ...aC, y: P.pisoEm(aC.x, aC.z), modo: 'chao', direcao: dirC } };
  const cSem = await medir(criarFixtureParte4({ ...comumC, casas: null }));
  const cPronta = await medir(criarFixtureParte4({ ...comumC, casas: prontas }), 'cristal-pronta');
  console.log(`| Cristal, para a gruta | ${cSem.texto} | ${cPronta.texto} |`);

  // Lua (noite)
  const aL = P.pontoDaCasa('lua', 2.0, 10.0);
  const bL = P.pontoDaCasa('lua', 0, 0);
  const dirL = ((Math.atan2(bL.x - aL.x, -(bL.z - aL.z)) * 180) / Math.PI + 360) % 360;
  const comumL = { nivel: 'desafio', relogio: { hora: 22 }, posicao: { ...aL, y: P.pisoEm(aL.x, aL.z), modo: 'chao', direcao: dirL } };
  const lSem = await medir(criarFixtureParte4({ ...comumL, casas: null }));
  const lPronta = await medir(criarFixtureParte4({ ...comumL, casas: prontas }), 'lua-pronta');
  console.log(`| Lua, para o observatório (noite) | ${lSem.texto} | ${lPronta.texto} |`);

  // Foto das estrelas: diferença de chamadas entre comparar (sem arcos) e foto (com arcos)
  const pLun = P.pontoDaCasa('lua', P.PECAS.lua.luneta.x, P.PECAS.lua.luneta.z);
  const luaComparar = criarFixtureCasa('lua', 'brinquedo', {
    nivel: 'desafio', relogio: { hora: 22 }, luzes: ['brasa', 'gelo', 'folha', 'agua', 'nuvem', 'cristal'],
    posicao: { x: pLun.x, y: P.CASAS.lua.piso, z: pLun.z, modo: 'chao', direcao: 180 },
    dados: { f: 'comparar', p: 4.5, m: 180, t: 0, s: 'horas', e: 0 },
  });
  await j.comecarDe(luaComparar);
  await j.esperar(600);
  await j.apertar('KeyE');
  await j.esperar(500);
  await j.clicar('.casa-painel .botao-primario');
  await j.esperar(1200);
  const ler = () => j.avaliar('({ calls: window.__cena.renderer.info.render.calls, triangles: window.__cena.renderer.info.render.triangles })');
  const rFoto = await ler();
  await j.foto('lua-foto-arcos');
  // O mesmo quadro sem os arcos: entre a comparação e a foto a câmera muda de lado, e a conta mudaria junto.
  const arcos = visivel => j.avaliar(`(() => { let n = 0; window.__cena.cena.getObjectByName('arcos-das-estrelas').children.forEach((o) => { o.visible = ${visivel}; n += 1; }); return n; })()`);
  await arcos(false);
  await j.esperar(400);
  const rSem = await ler();
  await arcos(true);
  console.log(`| Foto das estrelas (arcos, teto ≤ +2) | ${rSem.calls} · ${rSem.triangles.toLocaleString('pt-BR')} | ${rFoto.calls} · ${rFoto.triangles.toLocaleString('pt-BR')} (Δ +${rFoto.calls - rSem.calls}) |`);

  // Cena da noite das sete luzes em (-45, 235, -60)
  const luzesEstado = criarFixtureParte4({
    nivel: 'desafio',
    relogio: { hora: 22 },
    posicao: { x: -45, y: 164, z: -158, modo: 'chao', direcao: 0, naZonaDoCeu: true },
    casas: criarCasas('luzes', { luzes: SETE, casa: Object.fromEntries(SETE.map(id => [id, { etapa: 'pronta', feitos: [], dados: {} }])) }),
  });
  // Com o jogo andando (no `?parado` a cena não sai do 1.º quadro). Ela já está no alto: a cena começa sozinha.
  await j.comecarDe(luzesEstado);
  // A volta inteira: o pior quadro, e não o primeiro.
  const pior = async (segundos, nomeFoto, aos) => {
    let max = { calls: 0, triangles: 0 };
    let fotografou = false;
    for (let t = 0; t < segundos; t += 0.4) {
      await j.esperar(400);
      const r = await j.avaliar('({ calls: window.__cena.renderer.info.render.calls, triangles: window.__cena.renderer.info.render.triangles })');
      if (r.calls > max.calls) max = r;
      if (!fotografou && t >= aos) { fotografou = true; await j.foto(nomeFoto); }
    }
    return max;
  };
  const rSete = await pior(30, 'sete-luzes-noite', 12);
  console.log(`| Noite das sete luzes, pior quadro da volta (teto ≤ 330) | — | ${rSete.calls} · ${rSete.triangles.toLocaleString('pt-BR')} |`);

  // Santuário com os 7 mudados
  for (const [rumo, direcao] of [['norte', 0], ['leste', 90], ['sul', 180], ['oeste', 270]]) {
    const comum = { nivel: 'desafio', relogio: { hora: 10 }, posicao: { x: 6, z: 246, modo: 'chao', direcao } };
    const sSem = await medir(criarFixtureParte4({ ...comum, casas: null }));
    const sCom = await medir(criarFixtureParte4({ ...comum, casas: prontas }), rumo === 'norte' ? 'santuario-norte' : '');
    console.log(`| Santuário, para o ${rumo} | ${sSem.texto} | ${sCom.texto} |`);
  }

  // Constelação à noite olhando para o norte
  const consEstado = criarFixtureParte4({
    nivel: 'desafio',
    relogio: { hora: 22 },
    posicao: { x: 0, y: 20, z: 250, modo: 'chao', direcao: 0 },
    casas: prontas,
  });
  await j.comecarDe(consEstado);
  await j.esperar(600);
  await j.prender(['KeyV']);
  await j.esperar(1500);
  await j.foto('constelacao-norte');
  await j.soltar();

  console.log('Erros de console:', j.erros.length, j.erros.slice(0, 5));
} finally {
  await j.fechar();
}
