// Confere os lugares e as contas da R9 com o relevo do jogo: node docs/planos/j16-parte4-r9/conferir.mjs
import * as M from '../../../Games/ilhas-dos-dragoes/mundo.js';
import { criarObstaculos } from '../../../Games/ilhas-dos-dragoes/obstaculos.js';
import { ENTRADAS } from '../../../Games/ilhas-dos-dragoes/dados.js';
import { pontosDaEntrada } from '../../../Games/ilhas-dos-dragoes/caderno.js';
import { CASAS, CASAS_PRONTAS, LAJE, PECAS, pontoDaCasa } from './casas-lugares.js';
import { DICAS_VEZES, FALAS_BRASA, PLACAS, VEZES, geloQueResta } from './casa-brasa.js';
import * as G from './casa-gelo.js';
import { ENTRADAS_DAS_CASAS, ENTRADAS_FASE_A } from './entradas.js';

let falhas = 0;
const conferir = (ok, texto) => { if (!ok) falhas += 1; console.log(ok ? 'ok   ' : 'FALHA', texto); };
const obstaculos = criarObstaculos(1);
const maior = (pontos) => Math.max(...pontos.map(([x, z]) => M.alturaDoTerreno(x, z)));
const disco = (x, z, r) => { const l = []; for (let k = 0; k <= r; k += 0.25) for (let a = 0; a < 360; a += 6) l.push([x + Math.cos(a / 57.2958) * Math.min(k, r), z + Math.sin(a / 57.2958) * Math.min(k, r)]); return l; };

for (const id of CASAS_PRONTAS) {
  const c = CASAS[id];
  const alto = maior(disco(c.x, c.z, c.raio));
  conferir(alto <= c.piso, `${id}: a base (${c.piso} m) cobre o chão (até ${alto.toFixed(2)} m)`);
  conferir(M.quadradoDe(c.x, c.z) === c.quadrado, `${id}: quadrado ${c.quadrado}`);
  const perto = obstaculos.map(o => [Math.hypot(o.x - c.x, o.z - c.z) - (o.raio ?? o.r ?? 0), o.tipo]).sort((a, b) => a[0] - b[0])[0];
  conferir(perto[0] > c.raio, `${id}: obstáculo mais perto a ${perto[0].toFixed(1)} m (${perto[1]})`);
  let e = [Infinity];
  for (const x of ENTRADAS) { let ps = []; try { ps = pontosDaEntrada(x) ?? []; } catch { /* sem ponto fixo */ } for (const p of ps) { const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < e[0]) e = [d, x.id]; } }
  conferir(e[0] > c.raio, `${id}: entrada do caderno mais perto a ${e[0].toFixed(1)} m (${e[1]})`);
}
const naLaje = []; for (let x = -4.35; x <= 4.36; x += 0.29) for (let z = -4.35; z <= 4.36; z += 0.29) naLaje.push([LAJE.x + x, LAJE.z + z]);
conferir(maior(naLaje) <= LAJE.topo, `laje: o topo (${LAJE.topo} m) cobre o chão (até ${maior(naLaje).toFixed(2)} m)`);
const daLaje = obstaculos.filter(o => Math.abs(o.x - LAJE.x) < 4.5 + (o.raio ?? o.r ?? 0) && Math.abs(o.z - LAJE.z) < 4.5 + (o.raio ?? o.r ?? 0));
conferir(daLaje.length === 0, `laje: nenhum obstáculo em cima (${daLaje.length})`);

// A noite final: de onde as 7 luzes aparecem
const luz = (id) => { const c = CASAS[id]; const L = PECAS[id]?.lanterna; const p = L ? pontoDaCasa(id, L.x, L.z) : c; return { x: p.x, z: p.z, y: (c.piso ?? (id === 'nuvem' ? 160 : M.alturaDoTerreno(c.x, c.z))) + 2.3 }; };
const livre = (o, p) => { for (let i = 1; i < 600; i += 1) { const u = i / 600; const x = o.x + (p.x - o.x) * u; const z = o.z + (p.z - o.z) * u; const y = o.y + (p.y - o.y) * u; if (M.alturaDoTerreno(x, z) > y || M.ILHAS_DO_CEU.some(k => Math.hypot(x - k.x, z - k.z) < k.raio && y < k.y + 1 && y > k.y - k.raio * 0.9)) return false; } return true; };
const chao = { x: -45, y: 165, z: -165 };
const alto = { x: -45, y: 235, z: -60 };
const ids = Object.keys(CASAS);
console.log('     em cima da ceu-4 aparecem', ids.filter(i => livre(chao, luz(i))).join(', '));
conferir(ids.every(i => livre(alto, luz(i))), 'do alto (−45, 235, −60) as 7 luzes aparecem');

for (const [n, t] of [['passeio', 8], ['aventura', 18], ['desafio', 34]]) conferir(G.totalDaPilha(n) === t && G.blocosQueAparecem(n) < t, `pilha ${n}: ${t} blocos, ${G.blocosQueAparecem(n)} à vista`);
conferir(G.camadaCheia('desafio') === 12 && G.camadaCheia('desafio') * G.PILHAS.desafio.y - G.PILHAS.desafio.falta === 34, 'pilha desafio: camada cheia 12, e 3 camadas menos 2 dão 34');
let o = G.obraVazia();
for (let x = 0; x < 8; x += 1) for (let z = 0; z < 8; z += 1) for (let k = 0; k < 5; k += 1) o = G.porBloco(o, x, z, 1 + ((x + z + k) % 3));
const t = G.guardarObra(o);
conferir(G.quantosBlocos(o) === 256 && t.length === 88 && G.lerObra(t).every((v, i) => v === o[i]), 'obra cheia: 256 blocos, 88 letras, volta igual');
conferir(G.quantosBlocos(G.lerObra('estragado')) === 0, 'obra estragada vira chão vazio');
conferir(PLACAS.every((p, i) => !i || geloQueResta(p.id, 8) > geloQueResta(PLACAS[i - 1].id, 8)) && VEZES === 4, 'placas: cobre, obsidiana, pedra-pomes; 4 vezes');
conferir(ENTRADAS_DAS_CASAS.length === 24 && new Set(ENTRADAS_DAS_CASAS).size === 24 && !ENTRADAS.some(x => ENTRADAS_DAS_CASAS.includes(x.id)), '24 entradas, sem id repetido');
conferir(Object.keys(ENTRADAS_FASE_A).length === 6, '6 entradas com texto final');
const textos = JSON.stringify([FALAS_BRASA, DICAS_VEZES, G.FALAS_GELO, G.DICAS_CONTA, ENTRADAS_FASE_A]);
conferir(!/%|por cento|volume|45°/i.test(textos), 'nada do 5.º ano nas falas, dicas e entradas');
console.log(falhas ? `${falhas} falha(s)` : 'tudo certo');
process.exit(falhas ? 1 : 0);
