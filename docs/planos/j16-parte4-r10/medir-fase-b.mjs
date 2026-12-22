// Chamadas e triângulos ao lado das casas da Fase B e no Santuário: sem casa nenhuma, com o brinquedo na mesa e com
// as casas prontas.
//
// Uso, com o servidor do Vite rodando (as partes podem ir ao mesmo tempo):
//   node docs/planos/j16-parte4-r10/medir-fase-b.mjs [http://localhost:5173] [folha|agua|nuvem|santuario|tudo]
import * as P from '../../../Games/ilhas-dos-dragoes/casas.js';
import { criarCasas, criarFixtureCasa, criarFixtureParte4 } from '../../../tests/apoio/ilhas-parte4.js';
import { abrirNoChrome } from '../j16-parte4-r9/no-chrome.mjs';

const [base = 'http://localhost:5173', parte = 'tudo'] = process.argv.slice(2);
const LUZES = ['brasa', 'gelo', 'folha', 'agua', 'nuvem'];
const prontas = criarCasas('casas', { luzes: LUZES, casa: Object.fromEntries(LUZES.map(id => [id, { etapa: 'pronta', feitos: [], dados: {} }])) });
const DADOS = {
  folha: { f: 'plantar', t: 3.5, p: 3, e: 2, m: 0b11111, g: 0 },
  agua: { f: 'separar', m: 0, p: 0, g: 0 },
  nuvem: { r: 3, p: 0 },
};
/** `[onde, casa, de, para]`: em metros da casa, onde ela está e para onde olha. */
const PONTOS = [
  ['Folha, no jardim', 'folha', [2.6, 16], [0, 0]],
  ['Folha, de longe', 'folha', [0, 24], [0, 0]],
  ['Folha, olhando o jardim', 'folha', [2, 6], [0, 14]],
  ['Água, para os latões', 'agua', [3, 8], [0, 14]],
  ['Água, do lado', 'agua', [9, 6], [0, 13]],
  ['Água, para a casa', 'agua', [0, 9], [0, 0]],
  ['Nuvem, para a casa', 'nuvem', [5, 8], [2, -2]],
].filter(p => parte === 'tudo' || p[1] === parte);

const j = await abrirNoChrome({ base });
const medir = async (estado) => {
  await j.comecarDe(estado, 'parado');
  await j.esperar(700);
  const r = await j.avaliar('window.__cena.renderer.info.render');
  return `${r.calls} · ${r.triangles.toLocaleString('pt-BR')}`;
};
try {
  console.log('| Ponto | Sem casas | No brinquedo | Casas prontas |\n|---|---|---|---|');
  for (const [nome, id, de, para] of PONTOS) {
    const a = P.pontoDaCasa(id, ...de);
    const b = P.pontoDaCasa(id, ...para);
    const direcao = ((Math.atan2(b.x - a.x, -(b.z - a.z)) * 180) / Math.PI + 360) % 360;
    const comum = { nivel: 'desafio', relogio: { hora: 10 }, posicao: { ...a, y: P.pisoEm(a.x, a.z), modo: 'chao', direcao, naZonaDoCeu: id === 'nuvem' } };
    const sem = await medir(criarFixtureParte4({ ...comum, casas: null }));
    const brinca = await medir(criarFixtureCasa(id, 'brinquedo', { ...comum, luzes: ['brasa', 'gelo'], dados: DADOS[id] }));
    const pronta = await medir(criarFixtureParte4({ ...comum, casas: prontas }));
    console.log(`| ${nome} | ${sem} | ${brinca} | ${pronta} |`);
  }
  if (['tudo', 'santuario'].includes(parte)) {
    for (const [rumo, direcao] of [['norte', 0], ['leste', 90], ['sul', 180], ['oeste', 270]]) {
      const comum = { nivel: 'desafio', relogio: { hora: 10 }, posicao: { x: 6, z: 246, modo: 'chao', direcao } };
      console.log(`| Santuário, para o ${rumo} | ${await medir(criarFixtureParte4({ ...comum, casas: null }))} | — | ${await medir(criarFixtureParte4({ ...comum, casas: prontas }))} |`);
    }
  }
} finally {
  await j.fechar();
}
