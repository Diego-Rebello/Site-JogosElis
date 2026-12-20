import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { ENTRADAS_ORIGINAIS, PODERES_IDS } from '../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';
import { definirExpansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import { criarEstado, dormirNoNinho, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, criarSorteio, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import * as expansaoMod from '../Games/ilhas-dos-dragoes/expansao.js';
import * as ilhaParte3Mod from '../Games/ilhas-dos-dragoes/ilha-parte3.js';
import {
  DISTANCIA_MINIMA_BANDO,
  ORDEM_DOS_FILHOTES,
  PISTAS_PARTE_3,
  PRAIA_DO_BERCARIO,
  alvoDaIlhaNova,
  aneisDaLicao,
  calcularCirculosDeTerra,
  confirmarNomeFilhote,
  criarBando,
  criarEstadoParte2,
  criarEstadoParte3,
  distanciaNaFila,
  escolherCirculoDePouso,
  giroDaDirecao,
  ilhaDaParte2,
  normalizarParte3,
  passoDoBando,
  pisoSeguro,
  pontoNoLado,
  posicoesNaPraiaParte3,
  temPistaIlha,
  textoDaPistaIlha,
} from '../Games/ilhas-dos-dragoes/expansao.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PASTA_JOGO = path.resolve(RAIZ, 'Games/ilhas-dos-dragoes');

function limparParaComparacao(codigo) {
  return codigo
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\r?\n?/gm, '')
    .replace(/\/\*\* Ponto a `d` raios[\s\S]*?export const pontoNoLado = [\s\S]*?\}\);\r?\n?/m, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extrairImportsEstaticos(codigo) {
  const caminhos = [];
  const regex = /(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"](\.[^'"]+)['"]/g;
  let m;
  while ((m = regex.exec(codigo)) !== null) {
    const antes = codigo.slice(Math.max(0, m.index - 20), m.index);
    if (antes.endsWith('import(')) continue;
    caminhos.push(m[1]);
  }
  return caminhos;
}

function coletarGrafoEstatico(entradaAbs) {
  const visitados = new Set();
  const fila = [entradaAbs];
  while (fila.length > 0) {
    const atual = fila.pop();
    if (visitados.has(atual)) continue;
    visitados.add(atual);
    const codigo = fs.readFileSync(atual, 'utf8');
    for (const rel of extrairImportsEstaticos(codigo)) {
      if (!rel.endsWith('.js')) continue;
      const prox = path.resolve(path.dirname(atual), rel);
      if (!visitados.has(prox)) fila.push(prox);
    }
  }
  return [...visitados].map(p => path.relative(PASTA_JOGO, p).replace(/\\/g, '/'));
}

function criarFixtureP2Fim({ dia = 49, hora = 23, comParte3 = true, semLua = false } = {}) {
  const base = criarEstado({
    etapa: 'jogando',
    idade: 'adulto',
    poderes: [...PODERES_IDS],
    nivel: 'desafio',
    x: -18,
    z: 250,
    modo: 'chao',
  });
  const circs = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
  const filhotes = {
    brasa: { nome: 'Fagulha', dia: 20 },
    nuvem: { nome: 'Garoa', dia: 20 },
    folha: { nome: 'Broto', dia: 21 },
    agua: { nome: 'Marola', dia: 21 },
    cristal: { nome: 'Quartzo', dia: 22 },
    gelo: { nome: 'Geada', dia: 23 },
  };
  if (!semLua) filhotes.lua = { nome: 'Luar', dia };

  const marcas = ['recife', 'cadeia', 'casinha', 'tartarugas'];
  definirIlhasExtras([ilhaDaParte2(marcas)]);

  const ilhaNova = {
    ...base.ilhaNova,
    aberta: true,
    dia: 20,
    fase: 3,
    capitulo: 4,
    etapa: 'esperar',
    dados: { ovosProntos: semLua ? ['lua'] : [] },
    bercario: { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
    filhotes,
    terra: circs,
    mudas: [],
    ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
    parte2: {
      ...criarEstadoParte2(),
      capitulo: semLua ? 7 : null,
      etapa: semLua ? 'nome' : null,
      feitos: semLua ? [4, 5, 6] : [4, 5, 6, 7],
      marcas,
      recife: [0, 2, 4, 5, 7],
      ninho: { dia: 16 },
    },
  };
  if (comParte3) {
    ilhaNova.parte3 = {
      ...criarEstadoParte3(),
      etapa: 'esperar',
      diaAbre: semLua ? null : dia + 1,
    };
  }

  return {
    ...base,
    relogio: { dia, hora },
    estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
    caderno: Object.fromEntries(ENTRADAS_ORIGINAIS.map(e => [e.id, { dia: 12, quadrado: 'D6' }])),
    descobertas: ENTRADAS_ORIGINAIS.map(e => e.id),
    amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }])),
    segredos: SEGREDOS_DADOS.map(s => s.id),
    relogioFeito: true,
    festival: true,
    ilhaNova,
  };
}

afterEach(() => {
  definirExpansao(null);
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 3A: base da Parte 3', () => {
  it('copia ilha-parte3.js da R3 sem reexportar pontoNoLado e mantém expansão isolada', () => {
    const refIlha = fs.readFileSync(path.join(RAIZ, 'docs/planos/j16-expansao-r3/ilha-parte3.js'), 'utf8');
    const jogoIlha = fs.readFileSync(path.join(PASTA_JOGO, 'ilha-parte3.js'), 'utf8');
    expect(limparParaComparacao(jogoIlha)).toBe(limparParaComparacao(refIlha));
    expect('pontoNoLado' in ilhaParte3Mod).toBe(false);
    expect(typeof expansaoMod.pontoNoLado).toBe('function');
    expect(pontoNoLado(-36, 0.8)).toEqual(PRAIA_DO_BERCARIO ? { x: expect.any(Number), z: expect.any(Number) } : {});

    const html = fs.readFileSync(path.join(PASTA_JOGO, 'index.html'), 'utf8');
    const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]);
    const alcancaveis = new Set();
    for (const src of scripts) {
      const entrada = src.startsWith('/') ? path.resolve(RAIZ, 'public', src.slice(1)) : path.resolve(PASTA_JOGO, src);
      for (const arq of coletarGrafoEstatico(entrada)) {
        alcancaveis.add(arq);
      }
    }
    for (const arq of ['ilha-parte3.js', 'bando.js', 'parte3.js', 'cena/ilha-parte3.js']) {
      expect(alcancaveis.has(arq), `${arq} não pode entrar no bundle principal`).toBe(false);
    }
  });

  it('normalizador raso guarda parte3 intacto, completo valida campos, migra salvo antigo e ignora bandoParte3', () => {
    const exemploParte3 = {
      etapa: 'escola',
      diaAbre: 50,
      licao: 2,
      anel: 3,
      emAula: true,
      circulo: { x: -245.9, z: 429 },
      tentativas: 2,
      cresceu: false,
      dados: { geloRecusou: true },
      pedidoFeito: 55,
      carimbos: {
        brasa: [{ entrada: 'faisca', dia: 54 }, { entrada: 'mirante-ninho', dia: 55 }],
      },
      passeio: { especie: 'lua', entrada: 'faisca' },
    };

    // 1) Sem pedaço: normalizador raso preserva parte3 intacto em ida e volta
    definirExpansao(null);
    const fixComP3 = criarFixtureP2Fim({ dia: 49, hora: 10 });
    fixComP3.ilhaNova.parte3 = exemploParte3;
    const salvoRaso = carregar(serializar(fixComP3));
    expect(salvoRaso.ok).toBe(true);
    expect(salvoRaso.estado.ilhaNova.parte3).toEqual(exemploParte3);

    // 2) Com pedaço: normalizador completo valida cada campo
    definirExpansao(expansaoMod);
    const normalizado = normalizarParte3({
      etapa: 'inventada',
      diaAbre: 99999,
      licao: 8,
      anel: -2,
      emAula: 'sim',
      circulo: { x: 999, z: 999 },
      tentativas: -5,
      cresceu: true,
      dados: { ok: 1 },
      pedidoFeito: 0,
      carimbos: {
        brasa: Array.from({ length: 15 }, (_, i) => ({ entrada: 'faisca', dia: 50 + i })),
        invalida: [{ entrada: 'faisca', dia: 51 }],
        lua: [{ entrada: 'nao-existe', dia: 51 }, { entrada: 'faisca', dia: -1 }],
      },
      passeio: { especie: 'brasa', entrada: 'nao-existe' },
    });
    expect(normalizado.etapa).toBe('esperar');
    expect(normalizado.diaAbre).toBe(9999);
    expect(normalizado.licao).toBe(3);
    expect(normalizado.anel).toBe(0);
    expect(normalizado.emAula).toBe(false);
    expect(normalizado.circulo).toBeNull();
    expect(normalizado.tentativas).toBe(0);
    expect(normalizado.cresceu).toBe(true);
    expect(normalizado.dados).toEqual({ ok: 1 });
    expect(normalizado.pedidoFeito).toBe(1);
    expect(normalizado.carimbos.brasa).toHaveLength(12);
    expect(normalizado.carimbos.invalida).toBeUndefined();
    expect(normalizado.carimbos.lua).toBeUndefined();
    expect(normalizado.passeio).toBeNull();

    // 3) Migração: salvo com Parte 2 completa e sem parte3 ganha diaAbre = maior dia + 1
    const antigo = JSON.parse(serializar(criarFixtureP2Fim({ dia: 49, hora: 10, comParte3: false })));
    delete antigo.ilhaNova.parte3;
    const carregadoMigrado = carregar(JSON.stringify(antigo));
    expect(carregadoMigrado.ok).toBe(true);
    expect(carregadoMigrado.estado.ilhaNova.parte3).toEqual({
      ...criarEstadoParte3(),
      etapa: 'esperar',
      diaAbre: 50,
    });

    // 4) Estado transitório bandoParte3 não vai para o JSON salvo
    const comTransitorio = { ...fixComP3, bandoParte3: criarBando() };
    const textoSalvo = serializar(comTransitorio);
    expect(textoSalvo).not.toContain('bandoParte3');
  });

  it('grava diaAbre no 7.º nome, substitui pista p2.fim e abre às 6h (dormindo ou jogando)', () => {
    definirExpansao(expansaoMod);
    const antesNome = criarFixtureP2Fim({ dia: 49, hora: 14, comParte3: false, semLua: true });
    const aposNome = confirmarNomeFilhote(antesNome, 'lua', 'Luar').estado;
    expect(aposNome.ilhaNova.parte3).toEqual({
      ...criarEstadoParte3(),
      etapa: 'esperar',
      diaAbre: 50,
    });

    expect(temPistaIlha(aposNome)).toBe(true);
    expect(alvoDaIlhaNova(aposNome)).toBeNull();
    expect(textoDaPistaIlha(aposNome, 'desafio').texto).toBe(PISTAS_PARTE_3['p3.esperar'].desafio);

    // 1) Dormir no dia 49, 23h -> dia 50, 6h: abre para abertura e escolhe círculo uma vez
    const noite49 = { ...aposNome, relogio: { dia: 49, hora: 23 } };
    const acordou = dormirNoNinho(noite49);
    expect(acordou.abriuParte3).toBe(true);
    expect(acordou.estado.relogio).toEqual({ dia: 50, hora: 6 });
    expect(acordou.estado.ilhaNova.parte3.etapa).toBe('abertura');
    expect(acordou.estado.ilhaNova.parte3.circulo).toEqual(escolherCirculoDePouso([], 'desafio'));
    expect(textoDaPistaIlha(acordou.estado, 'desafio').texto).toBe(PISTAS_PARTE_3['p3.abertura'].desafio);

    // 2) Sem dormir: passar das 6h do dia 50 também abre
    let madrugando = { ...aposNome, relogio: { dia: 50, hora: 5.99 } };
    for (let i = 0; i < 30 && madrugando.ilhaNova.parte3.etapa === 'esperar'; i += 1) {
      madrugando = passo(madrugando, {}, 0.1).estado;
    }
    expect(madrugando.relogio.hora).toBeGreaterThanOrEqual(6);
    expect(madrugando.ilhaNova.parte3.etapa).toBe('abertura');
    expect(madrugando.ilhaNova.parte3.circulo).toEqual(escolherCirculoDePouso([], 'desafio'));
  });

  it('bando.js: 2.000 passos aleatórios em fila e em V sem colisão, abaixo do piso ou NaN', () => {
    for (const modo of ['fila', 'v']) {
      const rand = criarSorteio(modo === 'fila' ? 101 : 202);
      let lider = { x: -240, y: 20, z: 430, direcao: 35, modo: 'voo', velocidade: 20 };
      let bando = criarBando(ORDEM_DOS_FILHOTES, {
        x: lider.x, y: lider.y, z: lider.z, giro: giroDaDirecao(lider.direcao),
      });

      for (let i = 0; i < 2000; i += 1) {
        const dt = 0.02 + rand() * 0.04;
        if (modo === 'v' && i % 250 >= 200 && i % 250 < 235) {
          lider = {
            ...lider,
            modo: 'chao',
            y: Math.max(0, alturaDoTerreno(lider.x, lider.z)),
            velocidade: 0,
          };
        } else {
          const dDir = (rand() - 0.5) * 28;
          const dir = ((lider.direcao + dDir) % 360 + 360) % 360;
          const rad = (dir * Math.PI) / 180;
          const vel = rand() < 0.08 ? 0 : 12 + rand() * 14;
          const nx = Math.max(-700, Math.min(700, lider.x + Math.sin(rad) * vel * dt));
          const nz = Math.max(-700, Math.min(700, lider.z - Math.cos(rad) * vel * dt));
          const pisoL = pisoSeguro(nx, nz);
          const ny = Math.max(pisoL + 1, Math.min(110, lider.y + (rand() - 0.48) * 18 * dt));
          lider = { x: nx, y: ny, z: nz, direcao: dir, modo: 'voo', velocidade: vel };
        }

        bando = passoDoBando(bando, lider, dt, { modo });

        for (let a = 0; a < ORDEM_DOS_FILHOTES.length; a += 1) {
          const fa = bando.filhotes[ORDEM_DOS_FILHOTES[a]];
          expect(Number.isFinite(fa.x)).toBe(true);
          expect(Number.isFinite(fa.y)).toBe(true);
          expect(Number.isFinite(fa.z)).toBe(true);
          expect(Number.isFinite(fa.giro)).toBe(true);

          const pisoMin = (modo === 'v' && lider.modo === 'chao') || fa.pose === 'sentado'
            ? Math.max(0, alturaDoTerreno(fa.x, fa.z))
            : pisoSeguro(fa.x, fa.z);
          expect(fa.y).toBeGreaterThanOrEqual(pisoMin - 1e-6);

          for (let b = a + 1; b < ORDEM_DOS_FILHOTES.length; b += 1) {
            const fb = bando.filhotes[ORDEM_DOS_FILHOTES[b]];
            const dist = Math.hypot(fb.x - fa.x, fb.y - fa.y, fb.z - fa.z);
            expect(dist).toBeGreaterThanOrEqual(DISTANCIA_MINIMA_BANDO - 1e-3);
          }
        }
      }
    }
  });

  it('bando.js: a fila passa a até 2 m de cada anel e respeita parada no ar, teletransporte e retidos', () => {
    definirIlhasExtras([ilhaDaParte2(['recife', 'cadeia', 'casinha', 'tartarugas'])]);
    const circulo = escolherCirculoDePouso([], 'desafio');
    const aneis = aneisDaLicao(2, 'desafio', alturaDoTerreno, circulo);
    const waypoints = [
      { x: circulo.x, y: Math.max(0, alturaDoTerreno(circulo.x, circulo.z)) + 6, z: circulo.z },
      ...aneis,
      { x: aneis[aneis.length - 1].x + 25, y: aneis[aneis.length - 1].y, z: aneis[aneis.length - 1].z + 25 },
    ];

    let lider = { ...waypoints[0], direcao: 0, modo: 'voo', velocidade: 22 };
    let bando = criarBando(ORDEM_DOS_FILHOTES, lider);
    const minDistAnel = Object.fromEntries(ORDEM_DOS_FILHOTES.map(e => [e, aneis.map(() => Infinity)]));

    for (let w = 1; w < waypoints.length; w += 1) {
      const alvo = waypoints[w];
      for (let s = 0; s < 300; s += 1) {
        const dx = alvo.x - lider.x;
        const dy = alvo.y - lider.y;
        const dz = alvo.z - lider.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < 0.8) break;
        const dt = 1 / 30;
        const passoL = Math.min(d, 20 * dt);
        lider = {
          x: lider.x + (dx / d) * passoL,
          y: lider.y + (dy / d) * passoL,
          z: lider.z + (dz / d) * passoL,
          direcao: ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360,
          modo: 'voo',
          velocidade: 20,
        };
        bando = passoDoBando(bando, lider, dt, { modo: 'fila' });
        for (const esp of ORDEM_DOS_FILHOTES) {
          const f = bando.filhotes[esp];
          aneis.forEach((a, idx) => {
            const da = Math.hypot(f.x - a.x, f.y - a.y, f.z - a.z);
            if (da < minDistAnel[esp][idx]) minDistAnel[esp][idx] = da;
          });
        }
      }
    }

    for (const esp of ORDEM_DOS_FILHOTES) {
      aneis.forEach((_, idx) => {
        expect(minDistAnel[esp][idx], `${esp} no anel ${idx}`).toBeLessThanOrEqual(2);
      });
    }

    // Líder parada no ar não gasta rastro
    const tamAntes = bando.rastro.length;
    const semMover = passoDoBando(bando, lider, 1 / 30, { modo: 'fila' });
    expect(semMover.rastro).toHaveLength(tamAntes);

    // Retidos: filhote retido fica no ponto e os outros fecham o espaço
    const retidoPonto = { x: -260, y: 12, z: 549, giro: 0, pose: 'sentado' };
    const comRetido = passoDoBando(semMover, lider, 1 / 30, { modo: 'fila', retidos: { lua: retidoPonto } });
    expect(comRetido.filhotes.lua).toMatchObject(retidoPonto);
    expect(distanciaNaFila(comRetido, 'gelo')).toBeGreaterThan(0);

    // Teletransporte acima de 150 m
    const longe = { ...lider, x: lider.x + 250 };
    const teleportado = passoDoBando(comRetido, longe, 1 / 30, { modo: 'fila' });
    expect(Math.hypot(teleportado.filhotes.brasa.x - longe.x, teleportado.filhotes.brasa.z - longe.z)).toBeLessThanOrEqual(40);
  });

  it('posicoesNaPraiaParte3 coloca os 7 filhotes em areia seca e espaçados', () => {
    definirIlhasExtras([ilhaDaParte2(['recife', 'cadeia', 'casinha', 'tartarugas'])]);
    const circulo = escolherCirculoDePouso([], 'desafio');
    const posicoes = posicoesNaPraiaParte3(circulo, ORDEM_DOS_FILHOTES);
    for (let i = 0; i < ORDEM_DOS_FILHOTES.length; i += 1) {
      const a = posicoes[ORDEM_DOS_FILHOTES[i]];
      expect(a.y).toBeGreaterThanOrEqual(0.8);
      for (let j = i + 1; j < ORDEM_DOS_FILHOTES.length; j += 1) {
        const b = posicoes[ORDEM_DOS_FILHOTES[j]];
        expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThanOrEqual(2.0);
      }
    }
  });
});
