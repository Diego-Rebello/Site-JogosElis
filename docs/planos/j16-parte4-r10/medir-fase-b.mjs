// Medição rápida de chamadas e triângulos da Fase B (Folha, Água, Nuvem + Santuário + 6 pontos da folha 1).
import { criarCasas, criarFixtureParte4 } from '../../../tests/apoio/ilhas-parte4.js';
import { abrirNoChrome } from '../j16-parte4-r9/no-chrome.mjs';

const base = process.argv[2] || 'http://localhost:5173';
const j = await abrirNoChrome({ base });

const medir = async (nome, estado, query = 'parado') => {
  await j.comecarDe(estado, query);
  await j.esperar(800);
  const r = await j.avaliar('window.__cena?.renderer?.info?.render');
  console.log(`${nome.padEnd(28)} ${String(r?.calls ?? '?').padStart(4)} chamadas · ${String(r?.triangles ?? '?').padStart(7)} triângulos`);
};

try {
  const com5 = criarCasas('casas', {
    luzes: ['brasa', 'gelo', 'folha', 'agua', 'nuvem'],
    casa: Object.fromEntries(['brasa', 'gelo', 'folha', 'agua', 'nuvem'].map(id => [id, { etapa: 'pronta', feitos: [], dados: {} }])),
  });
  const base5 = (pos, extra = {}) => criarFixtureParte4({
    nivel: 'desafio', casas: com5, posicao: { modo: 'chao', ...pos }, relogio: { hora: 10 }, ...extra,
  });

  console.log('=== Com as 5 casas prontas (Bonito, 10 h) ===');
  await medir('Santuário (norte, 0°)', base5({ x: 6, z: 246, direcao: 0 }));
  await medir('Folha (perto)', base5({ x: -390, z: 95, y: 38.2, direcao: 340 }));
  await medir('Água (perto)', base5({ x: 354, z: 175, y: 9.75, direcao: 315 }));
  await medir('Nuvem (ceu-4)', base5({ x: -45, z: -158, y: 163.3, direcao: 0 }));

  console.log('\n=== Sem casas abertas (controle) ===');
  const sem = (pos) => criarFixtureParte4({
    nivel: 'desafio', casas: null, posicao: { modo: 'chao', ...pos }, relogio: { hora: 10 },
  });
  await medir('Santuário (norte, sem)', sem({ x: 6, z: 246, direcao: 0 }));
  await medir('Folha (sem)', sem({ x: -390, z: 95, y: 38.2, direcao: 340 }));
  await medir('Água (sem)', sem({ x: 354, z: 175, y: 9.75, direcao: 315 }));
  await medir('Nuvem (sem)', sem({ x: -45, z: -158, y: 163.3, direcao: 0 }));
} finally {
  await j.fechar();
}
