// piloto-fase5.mjs — A partida inteira do Vale dos Dinos (P21, Etapa 5C), do zero à festa, SÓ com teclas.
//
// Começa sem nada salvo e termina com 12 missões, 60 estrelas e 4 dinos: nada é semeado nem movido por fora.
// Fecha e abre o jogo no meio, dança a festa, vai embora, repete a Missão 1 nos lugares novos e confere o álbum.
// Do começo ao fim: 0 falas, nenhum erro, botões ≥ 64 px e os limites da seção 6.3 em todos os quadros.
//
// Uso (uns 90 s, sem mais nada pesado rodando):  GPU=1 node docs/planos/p21-referencia/piloto-fase5.mjs
// O relógio da página corre 8 vezes mais rápido (RITMO=1 joga no tempo real). O tempo de quadro sai de falhas-fase5.mjs.
import * as V from '../../../rael/vale-dos-dinos/vale.js';
import { lugarAgora } from '../../../rael/vale-dos-dinos/lugares.js';
import { PONTO_ENCHER_BOCA, configuracaoM6, posicaoDoFilhoteEscondido } from '../../../rael/vale-dos-dinos/missoes.js';
import { abrirChrome, abrirVite, criarPlacar } from './piloto-base.mjs';

const P = V.PONTO_POR_ID;
const placar = criarPlacar();
const { conferir } = placar;
const inicio = Date.now();
const vite = await abrirVite(5218);
const URL_JOGO = `${vite.url}/rael/vale-dos-dinos/`;
const j = await abrirChrome({ ritmo: Number(process.env.RITMO) || 8 });
const { ev, esperar, tecla, dino, dist, andarAte, voarAte, virarPara, ate, missoes } = j;

const gravados = [];
const guardar = async () => gravados.push({ ...(await ev('__grav')), falas: await ev('__falas.length') });
const feita = async id => Boolean((await missoes()).concluidas[id]?.feita);
const minutos = () => `${((Date.now() - inicio) / 1000).toFixed(0)} s`;

const NUMERO = { rex: 1, tri: 2, braq: 3, ptero: 4 };
async function virarDino(especie) {
  if ((await dino()).especie === especie) return true;
  await pousar();
  await tecla(NUMERO[especie]);
  return ate(async () => (await dino()).especie === especie, 3000);
}
const noChao = async () => (await dino()).voo === null;
async function decolar() { if (await noChao()) { await tecla('espaco'); await ate(async () => (await dino()).voo === 'voando', 4000); } }
async function pousar() { if (!(await noChao())) { await tecla('espaco'); await ate(noChao, 12000); } }

/** O caminho às vezes passa por um ovo ou osso de outra missão: leva para onde ele quer ir. */
const DESTINO = { m1: [V.NINHO, 4.6], m2: [P['m2-filhote'], 4.5], m9: [P['m9-esqueleto'], 5.2] };
async function maosLivres() {
  for (let i = 0; i < 4; i += 1) {
    const { carregando } = await missoes();
    if (!DESTINO[carregando?.missaoId]) return;
    const [onde, raio] = DESTINO[carregando.missaoId];
    await andarAte(onde, raio, { chegou: async e => dist(onde, e) <= raio && !(await missoes()).carregando });
    await esperar(150);
  }
}

async function quebrar(p) {
  const inteira = () => ev(`__cena.obstaculos.some(o => o.tipo === 'pedraRachada' && Math.hypot(o.x - ${p.x}, o.z - ${p.z}) < 0.5)`);
  for (let t = 0; t < 5 && await inteira(); t += 1) {
    await andarAte(p, 3.8);
    await virarPara(p);
    await tecla('espaco');
    await esperar(700);
  }
}

/** Uma missão, do jeito que uma criança faria. Lê os lugares da rodada, então serve também para a repetição. */
const FAZER = {
  async levar(id, quantos) {
    for (let i = 0; i < quantos; i += 1) {
      const m = await missoes();
      if (m.parciais[id]?.[i] || (m.concluidas[id]?.feita && !m.parciais[id])) continue;
      if (m.carregando?.missaoId !== id) await andarAte(lugarAgora(m, id, i), 2, { chegou: async () => (await missoes()).carregando?.missaoId === id });
      await maosLivres();
    }
  },
  m1: () => FAZER.levar('m1', 3),
  async m2() {
    for (let i = 0; i < 3; i += 1) {
      await maosLivres();
      await andarAte(P[`m2-arvore-${i + 1}`], 5);
      await tecla('espaco');
      await esperar(900);
      const m = await missoes();
      const fruta = m.derrubados.m2?.[i];
      if (fruta && !m.carregando) await andarAte(fruta, 1.8, { chegou: async () => Boolean((await missoes()).carregando) });
      await maosLivres();
    }
  },
  async m3() {
    for (const n of [4, 3, 1, 2]) await andarAte(P[`m3-filhote-${n}`], 2, { chegou: async () => (await missoes()).seguindo.includes(n - 1) });
    await andarAte(P['m3-mae'], 5, { chegou: () => feita('m3') });
  },
  async m4() { for (const n of [1, 2, 3]) await quebrar(P[`m4-pedra-${n}`]); },
  async m5() { for (const i of [0, 1, 2]) await andarAte(posicaoDoFilhoteEscondido(i), 2.4); },
  async m6() {
    const cfg = configuracaoM6(0);
    await andarAte(P['m6-amigo'], 5);
    const errado = cfg.rastros.find(r => !r.certo);
    await andarAte(P[errado.fimId], 2.8);
    await maosLivres();
    await andarAte(P[cfg.fimCerto], 2.8);
  },
  async m7() {
    for (const n of [1, 2, 3]) {
      if (!(await missoes()).aguaNaBoca) await andarAte(PONTO_ENCHER_BOCA, 2, { chegou: async () => (await missoes()).aguaNaBoca > 0 });
      await andarAte(P[`m7-filhote-${n}`], 5.5);
      await tecla('espaco');
      await ate(() => ev('!__cena.fase3().ocupado'), 6000);
      await esperar(200);
    }
  },
  async m8() {
    for (const p of V.PEDRAS_ESCORREGADOR) {
      await andarAte(p, 4.6);
      await tecla('espaco');
      await esperar(300);
      await ate(() => ev('!__cena.fase3().ocupado'), 9000);
      await esperar(200);
    }
  },
  m9: () => FAZER.levar('m9', 5),
  async m10() {
    await decolar();
    for (let i = 0; i < 5; i += 1) {
      const [x, , z] = V.ARGOLAS[i];
      const passou = async () => { const m = await missoes(); return Boolean(m.concluidas.m10?.feita || m.parciais.m10?.[i]); };
      await voarAte({ x, z }, passou);
    }
  },
  async m11() {
    for (const n of [2, 1, 3]) {
      const comigo = async () => (await missoes()).carregando?.missaoId === 'm11';
      await decolar();
      await voarAte(P[`m11-pedra-${n}`], async () => (await comigo()));
      await voarAte(V.CRATERA, async () => !(await comigo()));
      await esperar(1300);
    }
  },
};

const tentativas = new Map();
/** As estrelas que faltam de um tipo, sempre a mais perto. */
async function pegarEstrelas(tipos, regiao = null) {
  for (;;) {
    const pegas = new Set(await ev('[...__cena.estadoEstrelas.pegas]'));
    const e = await dino();
    const s = V.ESTRELAS.filter(x => tipos.includes(x.como) && !pegas.has(x.id) && (!regiao || x.regiao === regiao))
      .sort((a, b) => dist(a, e) - dist(b, e))[0];
    if (!s) return true;
    const pegou = () => ev(`__cena.estadoEstrelas.pegas.has('${s.id}')`);
    if (s.como === 'voo') { await decolar(); await voarAte(s, pegou, 40000); }
    else if (s.como === 'pescoco') { await andarAte(s, 2.6); await tecla('espaco'); await esperar(900); }
    else {
      if (s.como === 'rugido') { await andarAte(s, 5); await tecla('espaco'); await esperar(1200); }
      if (s.como === 'cabecada') { await quebrar(s); await esperar(700); }
      await andarAte(s, 1, { chegou: pegou, maxMs: 40000 });
    }
    if (await pegou()) continue;
    tentativas.set(s.id, (tentativas.get(s.id) ?? 0) + 1);
    if (tentativas.get(s.id) > 2) return conferir(false, `Não conseguiu a estrela ${s.id} (${s.como}, ${s.x},${s.z})`);
  }
}

async function capitulo(ids, especie) {
  for (const id of ids) {
    await maosLivres();
    await FAZER[id]();
    await esperar(150);
    conferir(await feita(id), `Missão ${id.slice(1)} feita com ${especie} (${minutos()})`);
  }
}
async function nascer(especie) {
  conferir(await ate(() => ev(`__cena.salvo.nascidos.includes('${especie}')`), 4000), `Nasceu: ${especie}`);
  await esperar(6500);
  await tecla('espaco'); // pula o resto
  await esperar(400);
  conferir(await virarDino(especie), `A tecla ${NUMERO[especie]} vira ${especie}`);
}

try {
  await j.abrir(URL_JOGO, { comecar: false });
  conferir(await ev('localStorage.getItem("jogos-elis:vale-dos-dinos") === null'), 'Começa sem nada salvo');
  conferir(await ev('document.body.innerText.trim() === ""'), 'Nenhuma palavra na tela inicial');
  await tecla('enter');
  await ate(() => ev('!!window.__cena?.estadoAndar'));
  await esperar(300);

  // Tiranossauro: Missões 1 a 3
  await pegarEstrelas(['chao'], 'clareira');
  await capitulo(['m1'], 'o Tiranossauro');
  await pegarEstrelas(['chao', 'rugido'], 'samambaias');
  await capitulo(['m2', 'm3'], 'o Tiranossauro');
  await nascer('tri');

  // Tricerátops: Missões 4 a 6
  await capitulo(['m4', 'm5'], 'o Tricerátops');
  await pegarEstrelas(['chao', 'cabecada'], 'pedras');
  await capitulo(['m6'], 'o Tricerátops');
  await nascer('braq');
  await virarDino('tri');
  await pegarEstrelas(['chao', 'cabecada'], 'ossos');
  await maosLivres();
  await virarDino('braq');

  // Fecha e abre o jogo: tudo continua
  const antes = await ev('({ estrelas: __cena.estadoEstrelas.pegas.size, missoes: Object.keys(__cena.estadoMissoes.concluidas).length })');
  await guardar();
  await j.abrir(URL_JOGO);
  const depois = await ev('({ estrelas: __cena.estadoEstrelas.pegas.size, missoes: Object.keys(__cena.estadoMissoes.concluidas).length })');
  conferir(JSON.stringify(antes) === JSON.stringify(depois) && depois.missoes === 6, `Fechou e abriu: ${depois.missoes} missões e ${depois.estrelas} estrelas continuam`);

  // Braquiossauro: Missões 7 a 9
  await capitulo(['m9', 'm7', 'm8'], 'o Braquiossauro');
  await nascer('ptero');
  await virarDino('braq');
  await pegarEstrelas(['chao', 'agua', 'pescoco'], 'lago');
  await pegarEstrelas(['chao', 'pescoco'], 'vulcao');
  await virarDino('ptero');

  // Pteranodonte: Missões 10 e 11, e as estrelas do céu
  await capitulo(['m10'], 'o Pteranodonte');
  await pegarEstrelas(['voo']);
  await capitulo(['m11'], 'o Pteranodonte');
  await esperar(6500);

  // O que tiver sobrado
  await virarDino('rex');
  await pegarEstrelas(['chao', 'rugido']);
  const total = await ev('__cena.estadoEstrelas.pegas.size');
  conferir(total === 60, `Todas as estrelas: ${total} de 60`);

  // Missão 12: a festa
  await andarAte(V.NINHO, 5.5);
  await esperar(1500);
  await tecla('espaco');
  await ate(() => ev('!__cena.emViagem() && __cena.festa().noite >= 1'), 15000);
  for (let i = 0; i < 8 && !(await feita('m12')); i += 1) {
    await tecla('espaco');
    await esperar(600);
    if (i === 2) await j.foto('5c-festa-com-60-estrelas.jpg');
    await esperar(900);
  }
  conferir(await feita('m12'), `Missão 12: a festa das estrelas (${minutos()})`);
  await esperar(6000);
  await andarAte({ x: 0, z: 26 }, 2);
  conferir(await ate(() => ev('__cena.festa().noite === 0'), 8000), 'Foi embora, e o dia voltou');

  // D10: com as 12 prontas, encostar na mamãe repete a missão em outros lugares
  const prontas = await missoes();
  conferir(Object.values(prontas.concluidas).filter(m => m.feita).length === 12, '12 missões feitas');
  await andarAte(P['m1-mae'], 5, { chegou: async () => Boolean((await missoes()).parciais.m1) });
  const novos = [0, 1, 2].map(i => ({ i, p: null }));
  const repetindo = await missoes();
  for (const n of novos) n.p = lugarAgora(repetindo, 'm1', n.i);
  conferir(novos.some(({ i, p }) => dist(p, P[`m1-ovo-${i + 1}`]) > 5), 'A Missão 1 recomeçou com ovos em outros lugares');
  await FAZER.m1();
  await esperar(300);
  conferir((await missoes()).concluidas.m1.vezes === 2, `Missão 1 feita pela 2.ª vez (${minutos()})`);

  // Álbum
  const ganhas = await ev(`import('/shared/descobertas.js').then(m => m.conquistasDaAtividade('vale-dos-dinos').filter(c => c.ganha && c.id.startsWith('dinos-')).map(c => c.id))`);
  conferir(ganhas.length === 6, `As 6 conquistas do vale no álbum (${ganhas.join(', ')})`);
  await guardar();

  // Silêncio e limites da seção 6.3, em todos os quadros da partida
  const max = c => Math.max(...gravados.map(g => g[c]));
  const pior = gravados.reduce((a, b) => (b.tri > a.tri ? b : a));
  console.log('INFO gravação', JSON.stringify(gravados));
  conferir(gravados.every(g => g.falas === 0), 'Regra do silêncio: 0 falas do zero à festa');
  conferir(max('calls') <= 80, `Chamadas <= 80 no vale (${max('calls')})`);
  conferir(max('callsFesta') <= 110, `Chamadas <= 110 na festa (${max('callsFesta')})`);
  conferir(pior.tri <= 250000, `Triângulos <= 250.000 (${pior.tri} em ${pior.onde})`);
  conferir(Math.min(...gravados.map(g => g.camMin)) >= 1.3, 'A câmera nunca entrou no chão nem na água');
  conferir(max('pequenos') === 0, 'Todos os botões >= 64 px a partida inteira');
  conferir(j.erros.length === 0, `Zero erros no console (${j.erros.join(' | ') || 0})`);
} catch (erro) {
  conferir(false, `Parou: ${erro.stack}`);
} finally {
  await j.fechar();
  vite.fechar();
}
console.log(`${placar.total - placar.falhas} de ${placar.total} em ${minutos()}`);
process.exit(placar.falhas ? 1 : 0);
