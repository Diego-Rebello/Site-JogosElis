// Confere o vale sem abrir o navegador: node docs/planos/p21-referencia/conferir.mjs
import * as V from './vale.js';
const erros = [];
const itens = V.espalhar();
const porRegiao = {};
for (const e of V.ESTRELAS) {
  porRegiao[e.regiao] = (porRegiao[e.regiao] ?? 0) + 1;
  const h = V.alturaDoChao(e.x, e.z);
  if (Math.hypot(e.x, e.z) > V.RAIO_DO_VALE - 4) erros.push(`${e.id} fora do vale`);
  if (e.como !== 'voo' && V.inclinacao(e.x, e.z) > 0.55) erros.push(`${e.id} em ladeira ${V.inclinacao(e.x, e.z).toFixed(2)}`);
  if (e.como === 'chao' && e.regiao !== 'lago' && h < 0.6) erros.push(`${e.id} na água`);
  for (const o of V.ESTRELAS) if (o.id > e.id && Math.hypot(o.x - e.x, o.z - e.z) < 2.9) erros.push(`${e.id} colada em ${o.id}`);
}
// caminho a pé: malha de 1 m, sem passar por tronco/pedra (corpo de 0,9 m), água funda ou ladeira forte
const N = V.RAIO_DO_VALE;
const chave = (i, j) => (i + N) * 1000 + (j + N);
const bloqueios = itens.filter(i => i.r > 0);
const livre = (x, z) => Math.hypot(x, z) < N - 2 && V.alturaDoChao(x, z) > -0.9 && V.inclinacao(x, z) < 0.7
  && !bloqueios.some(b => Math.hypot(b.x - x, b.z - z) < b.r * b.escala + 0.9);
const visto = new Set([chave(V.LARGADA.x, V.LARGADA.z)]);
const fila = [[V.LARGADA.x, V.LARGADA.z]];
while (fila.length) {
  const [i, j] = fila.pop();
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const k = chave(i + a, j + b);
    if (visto.has(k) || !livre(i + a, j + b)) continue;
    visto.add(k); fila.push([i + a, j + b]);
  }
}
const alcanca = (x, z, r) => { for (let i = Math.floor(x - r); i <= x + r; i += 1) for (let j = Math.floor(z - r); j <= z + r; j += 1) if (Math.hypot(i - x, j - z) <= r && visto.has(chave(i, j))) return true; return false; };
for (const e of V.ESTRELAS) if (!['voo', 'agua'].includes(e.como) && !alcanca(e.x, e.z, 1.6)) erros.push(`${e.id} (${e.regiao}) não dá para chegar a pé`);
for (const p of V.PONTOS_LIVRES) {
  if (!alcanca(p.x, p.z, 1.5)) erros.push(`${p.id} não dá para chegar a pé`);
  if (V.inclinacao(p.x, p.z) > 0.45) erros.push(`${p.id} em ladeira ${V.inclinacao(p.x, p.z).toFixed(2)}`);
}
for (const e of V.ESTRELAS) if (e.como === 'agua' && V.alturaDoChao(e.x, e.z) > -1) erros.push(`${e.id} devia estar na água funda`);
for (const [x, y, z] of V.ARGOLAS) if (y - V.alturaDoChao(x, z) < 7) erros.push(`argola em ${x},${z} só ${(y - V.alturaDoChao(x, z)).toFixed(1)} m do chão`);
for (const p of V.PONTOS_LIVRES) for (const e of V.ESTRELAS) if (e.como === 'chao' && Math.hypot(p.x - e.x, p.z - e.z) < 2) erros.push(`${p.id} em cima da estrela ${e.id}`);
const tipos = {}; itens.forEach(i => { tipos[i.tipo] = (tipos[i.tipo] ?? 0) + 1; });
console.log('estrelas', V.ESTRELAS.length, porRegiao);
console.log('por jeito', V.ESTRELAS.reduce((m, e) => ({ ...m, [e.como]: (m[e.como] ?? 0) + 1 }), {}));
console.log('plantas e pedras', tipos, '· chão alcançável', visto.size, 'm²');
console.log(erros.length ? erros.join('\n') : 'tudo certo');
process.exit(erros.length ? 1 : 0);
