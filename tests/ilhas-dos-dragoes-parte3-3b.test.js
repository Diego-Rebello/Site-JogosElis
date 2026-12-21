import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { ENTRADAS_ORIGINAIS, PODERES_IDS } from '../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { definirExpansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import { acaoPerto, criarEstado, executarAcaoE, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, criarSorteio, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';
import * as expansaoMod from '../Games/ilhas-dos-dragoes/expansao.js';
import {
  DISTANCIA_ABANDONO_ILHA,
  FILA_ESTICADA_LIMITE,
  ILHA_MISTERIOSA,
  ORDEM_DOS_FILHOTES,
  PALMEIRA_DO_COCHILO,
  PISTAS_PARTE_3,
  PRAIA_DO_BERCARIO,
  RAIO_DO_ANEL,
  RAIO_DO_CIRCULO,
  alvoDaParte3,
  alturaDaIlhaMisteriosa,
  aneisDaLicao,
  calcularCirculosDeTerra,
  criarEstadoParte2,
  criarEstadoParte3,
  distanciaNaFila,
  escolherCirculoDePouso,
  estadoFilhotesEscola,
  fecharCenaParte3,
  ilhaDaParte2,
  indiceAnelCochilo,
  indiceAnelMaisAlto,
  ordemDaFila,
  plantasDaIlha,
  posicoesNaPraiaParte3,
  raioEfetivoCirculo,
  textoDaPistaParte3,
  topoPalmeiraCochilo,
} from '../Games/ilhas-dos-dragoes/expansao.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PASTA_JOGO = path.resolve(RAIZ, 'Games/ilhas-dos-dragoes');
const RAD_PARA_GRAUS = 180 / Math.PI;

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

function limparPecasParaComparacao(codigo) {
  return codigo
    .replace(/^\/\/[^\r\n]*\r?\n/gm, '')
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\r?\n?/gm, '')
    .replace(/\/\*\* O poleiro de pedra[\s\S]*?^export function poleiro\(\) \{[\s\S]*?^\}\r?\n?/m, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function criarFixtureParte3({ nivel = 'desafio', etapa = 'abertura', licao = 1, companhia = null } = {}) {
  const marcas = ['recife', 'cadeia', 'casinha', 'tartarugas'];
  definirIlhasExtras([ilhaDaParte2(marcas)]);
  const circulo = escolherCirculoDePouso([], nivel);
  const base = criarEstado({
    etapa: 'jogando',
    idade: 'adulto',
    poderes: [...PODERES_IDS],
    nivel,
    x: circulo.x,
    z: circulo.z,
    modo: 'chao',
  });
  const circs = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
  return {
    ...base,
    companhia,
    relogio: { dia: 50, hora: 9 },
    estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
    caderno: Object.fromEntries(ENTRADAS_ORIGINAIS.map(e => [e.id, { dia: 12, quadrado: 'D6' }])),
    descobertas: ENTRADAS_ORIGINAIS.map(e => e.id),
    amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }])),
    segredos: SEGREDOS_DADOS.map(s => s.id),
    relogioFeito: true,
    festival: true,
    ilhaNova: {
      ...base.ilhaNova,
      aberta: true,
      dia: 20,
      fase: 3,
      capitulo: 4,
      etapa: 'esperar',
      dados: {},
      bercario: { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
      filhotes: {
        brasa: { nome: 'Fagulha', dia: 20 },
        nuvem: { nome: 'Garoa', dia: 20 },
        folha: { nome: 'Broto', dia: 21 },
        agua: { nome: 'Marola', dia: 21 },
        cristal: { nome: 'Quartzo', dia: 22 },
        gelo: { nome: 'Geada', dia: 23 },
        lua: { nome: 'Luar', dia: 25 },
      },
      terra: circs,
      mudas: [],
      ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
      parte2: {
        ...criarEstadoParte2(),
        capitulo: null,
        etapa: null,
        feitos: [4, 5, 6, 7],
        marcas,
        recife: [0, 2, 4, 5, 7],
        ninho: { dia: 16 },
      },
      parte3: {
        ...criarEstadoParte3(),
        etapa,
        diaAbre: 50,
        licao,
        anel: 0,
        emAula: false,
        circulo: { x: circulo.x, z: circulo.z },
      },
    },
  };
}

function rumoPara(de, para) {
  return ((Math.atan2(para.x - de.x, -(para.z - de.z)) * RAD_PARA_GRAUS) + 360) % 360;
}

function voarAtePonto(estadoInicial, alvo, {
  alcance = 3.2,
  maxPassos = 1200,
  dt = 1 / 20,
  pararNoAnel = null,
  rapido = false,
} = {}) {
  let est = estadoInicial;
  const eventos = [];
  for (let i = 0; i < maxPassos; i += 1) {
    const p = est.posicao;
    const dist = Math.hypot(p.x - alvo.x, (p.y ?? 0) - alvo.y, p.z - alvo.z);
    if (dist <= alcance) {
      return { estado: est, eventos, chegou: true };
    }
    if (pararNoAnel !== null && est.ilhaNova?.parte3?.anel !== pararNoAnel) {
      return { estado: est, eventos, chegou: true };
    }
    const dirAlvo = rumoPara(p, alvo);
    const dif = ((dirAlvo - p.direcao + 540) % 360) - 180;
    const entrada = {
      frente: rapido && Math.abs(dif) < 55 && dist > 10,
      esquerda: dif < -4,
      direita: dif > 4,
      subir: p.modo !== 'voo' || p.y < alvo.y - 1.0,
      descer: p.modo === 'voo' && p.y > alvo.y + 1.0,
    };
    const r = passo(est, entrada, dt, { temposMira: new Map() });
    est = r.estado;
    eventos.push(...r.eventos);
  }
  return { estado: est, eventos, chegou: false };
}

function pousarNoAlvoComShift(estadoInicial, alvo, { maxPassos = 1400, dt = 1 / 20 } = {}) {
  const chaoAlvo = Math.max(0, alturaDoTerreno(alvo.x, alvo.z));
  let est = voarAtePonto(estadoInicial, { x: alvo.x, y: chaoAlvo + 8, z: alvo.z }, { alcance: 10, maxPassos: 800, dt }).estado;
  const eventos = [];
  for (let i = 0; i < maxPassos; i += 1) {
    const p = est.posicao;
    const dHoriz = Math.hypot(p.x - alvo.x, p.z - alvo.z);
    if (p.modo === 'chao') {
      return { estado: est, eventos, pousou: true, dist: dHoriz };
    }
    const dirAlvo = rumoPara(p, alvo);
    const dif = ((dirAlvo - p.direcao + 540) % 360) - 180;
    const emCima = dHoriz <= 2.5;
    const entrada = {
      frente: false,
      freio: emCima || (dHoriz <= 6 && (p.velocidade ?? 0) > 4.5),
      esquerda: !emCima && dif < -4,
      direita: !emCima && dif > 4,
      subir: p.modo !== 'voo',
      descer: p.modo === 'voo',
    };
    const r = passo(est, entrada, dt, { temposMira: new Map() });
    est = r.estado;
    eventos.push(...r.eventos);
  }
  return { estado: est, eventos, pousou: false, dist: Infinity };
}

function andarAtePonto(estadoInicial, alvo, { alcance = 3.5, maxPassos = 600, dt = 1 / 20 } = {}) {
  let est = estadoInicial;
  const eventos = [];
  for (let i = 0; i < maxPassos; i += 1) {
    const p = est.posicao;
    const dHoriz = Math.hypot(p.x - alvo.x, p.z - alvo.z);
    if (dHoriz <= alcance) {
      return { estado: est, eventos, chegou: true };
    }
    const dirAlvo = rumoPara(p, alvo);
    const dif = ((dirAlvo - p.direcao + 540) % 360) - 180;
    const r = passo(est, {
      frente: Math.abs(dif) < 50,
      esquerda: dif < -4,
      direita: dif > 4,
    }, dt, { temposMira: new Map() });
    est = r.estado;
    eventos.push(...r.eventos);
  }
  return { estado: est, eventos, chegou: false };
}

afterEach(() => {
  definirExpansao(null);
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 3B: Escola de voo', () => {
  it('copia pecas-parte3.js da R3 sem poleiro(), isola módulos do bundle principal e exporta sem colisões', () => {
    const refPecas = fs.readFileSync(path.join(RAIZ, 'docs/planos/j16-expansao-r3/pecas-parte3.js'), 'utf8');
    const jogoPecas = fs.readFileSync(path.join(PASTA_JOGO, 'cena/pecas-parte3.js'), 'utf8');
    expect(limparPecasParaComparacao(jogoPecas)).toBe(limparPecasParaComparacao(refPecas));
    expect(jogoPecas).not.toContain('function poleiro');

    const html = fs.readFileSync(path.join(PASTA_JOGO, 'index.html'), 'utf8');
    const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]);
    const alcancaveis = new Set();
    for (const src of scripts) {
      const entrada = src.startsWith('/') ? path.resolve(RAIZ, 'public', src.slice(1)) : path.resolve(PASTA_JOGO, src);
      for (const arq of coletarGrafoEstatico(entrada)) {
        alcancaveis.add(arq);
      }
    }
    for (const arq of ['cena/pecas-parte3.js', 'parte3-telas.js', 'parte3.js', 'cena/ilha-parte3.js']) {
      expect(alcancaveis.has(arq), `${arq} não pode entrar no bundle principal`).toBe(false);
    }

    expect(typeof expansaoMod.circuloDePouso).toBe('function');
    expect(typeof expansaoMod.atualizarHudParte3).toBe('function');
    expect(typeof expansaoMod.fecharCenaParte3).toBe('function');
  });

  it.each(['passeio', 'aventura', 'desafio'])(
    'robô com passo() completa abertura e as 3 lições até grande-voo no nível %s',
    (nivel) => {
      definirExpansao(expansaoMod);
      let est = criarFixtureParte3({ nivel, etapa: 'abertura', companhia: nivel === 'desafio' ? 'brasa' : null });
      const circulo = est.ilhaNova.parte3.circulo;

      // 1) Abertura (≤ 40 m do círculo) -> cena p3-abertura -> escola lição 1
      const rAb = passo(est, {}, 0.05, { temposMira: new Map() });
      est = rAb.estado;
      expect(rAb.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'p3-abertura')).toBe(true);
      const rFimAb = fecharCenaParte3(est, 'p3-abertura');
      est = rFimAb.estado;
      expect(est.ilhaNova.parte3.etapa).toBe('escola');
      expect(est.ilhaNova.parte3.licao).toBe(1);
      expect(rFimAb.eventos.some(e => e.tipo === 'falaIlha' && e.texto.includes('Ensina?'))).toBe(true);

      // 2) Aproxima do 1.º filhote na praia e aperta E para começar a lição 1
      const posPraia = posicoesNaPraiaParte3(circulo, ordemDaFila(est.ilhaNova));
      const primeiroFilhote = posPraia[ordemDaFila(est.ilhaNova)[0]];
      est = andarAtePonto(est, primeiroFilhote, { alcance: 3.5 }).estado;
      const acao1 = acaoPerto(est);
      expect(acao1?.acao).toBe('comecar-licao');
      expect(acao1?.rotulo).toBe('E: começar a lição 1');
      const rL1 = executarAcaoE(est);
      est = rL1.estado;
      if (nivel === 'desafio') {
        expect(est.companhia).toBeNull();
        expect(rL1.eventos.some(e => e.tipo === 'dispensarCompanhia' && e.amigo === 'brasa')).toBe(true);
        expect(rL1.eventos.some(e => e.tipo === 'falaIlha' && e.texto === 'Hoje a aula é dos filhotes. Até depois!')).toBe(true);
      }
      expect(rL1.eventos.some(e => e.tipo === 'falaIlha' && e.texto === 'Eu primeiro! Eu primeiro!')).toBe(true);
      expect(est.ilhaNova.parte3.emAula).toBe(true);

      // Lição 1: passa pelo anel (sem impulso Q4) e pousa no círculo
      const aneis1 = aneisDaLicao(1, nivel, alturaDoTerreno, circulo);
      const rAnel1 = voarAtePonto(est, aneis1[0], { alcance: 4.5, pararNoAnel: 0 });
      est = rAnel1.estado;
      expect(est.ilhaNova.parte3.anel).toBe(1);
      // Q4: passar no anel não dá impulso (não sobe para 28 m/s como os anéis do nuvem)
      expect(est.posicao.velocidade).toBeLessThanOrEqual(21);

      const rPouso1 = pousarNoAlvoComShift(est, circulo);
      est = rPouso1.estado;
      expect(rPouso1.pousou).toBe(true);
      expect(rPouso1.dist).toBeLessThanOrEqual(RAIO_DO_CIRCULO[nivel]);

      const evFimL1 = [];
      for (let i = 0; i < 400 && est.ilhaNova.parte3.licao === 1; i += 1) {
        const r = passo(est, {}, 0.05, { temposMira: new Map() });
        est = r.estado;
        evFimL1.push(...r.eventos);
      }
      expect(est.ilhaNova.parte3.licao).toBe(2);
      expect(est.ilhaNova.parte3.emAula).toBe(false);
      expect(est.caderno['primeiro-voo']).toBeTruthy();
      expect(evFimL1.some(e => e.tipo === 'descoberta' && e.id === 'primeiro-voo')).toBe(true);
      expect(evFimL1.some(e => e.tipo === 'falaIlha' && e.texto === 'A gente voou! A gente voou!')).toBe(true);

      // 3) Lição 2: começa com E na praia, passa pela escada (gelo hesita no alto), pousa na ilha
      est = andarAtePonto(est, primeiroFilhote, { alcance: 3.5 }).estado;
      expect(acaoPerto(est)?.rotulo).toBe('E: começar a lição 2');
      const rL2 = executarAcaoE(est);
      est = rL2.estado;
      expect(rL2.eventos.some(e => e.tipo === 'falaIlha' && e.texto === 'Subir e descer? Igual nuvem!')).toBe(true);

      const aneis2 = aneisDaLicao(2, nivel, alturaDoTerreno, circulo);
      const idxAlto = indiceAnelMaisAlto(aneis2);
      for (let i = 0; i < aneis2.length; i += 1) {
        const a = aneis2[i];
        est = voarAtePonto(est, a, { alcance: 4.5, pararNoAnel: i }).estado;
        if (i === idxAlto) {
          expect(est.ilhaNova.parte3.dados.geloRecusou).toBe(true);
          expect(est.ilhaNova.parte3.anel).toBe(idxAlto);
          // Volta para trás até o filhote do gelo (> 10 m do anel) e passa de novo com ele
          const fora = { x: a.x - Math.sin(a.giro) * 16, y: a.y, z: a.z - Math.cos(a.giro) * 16 };
          est = voarAtePonto(est, fora, { alcance: 4.5 }).estado;
          est = voarAtePonto(est, a, { alcance: 4.5, pararNoAnel: idxAlto }).estado;
          expect(est.ilhaNova.parte3.dados.geloConseguiu).toBe(true);
        }
        expect(est.ilhaNova.parte3.anel).toBe(i + 1);
      }
      // Pousa na ilha (perto do círculo ou da encosta dentro da ilha)
      const rPouso2 = pousarNoAlvoComShift(est, circulo);
      est = rPouso2.estado;
      for (let i = 0; i < 200 && est.ilhaNova.parte3.licao === 2; i += 1) {
        est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
      }
      expect(est.ilhaNova.parte3.licao).toBe(3);
      expect(est.ilhaNova.parte3.emAula).toBe(false);

      // 4) Lição 3: começa com E, dá a volta nos anéis, acorda a lua na palmeira e pousa no círculo
      est = andarAtePonto(est, primeiroFilhote, { alcance: 3.5 }).estado;
      expect(acaoPerto(est)?.rotulo).toBe('E: começar a lição 3');
      const rL3 = executarAcaoE(est);
      est = rL3.estado;
      expect(rL3.eventos.some(e => e.tipo === 'falaIlha' && e.texto === 'Vamos dar a volta na ilha inteira!')).toBe(true);

      const aneis3 = aneisDaLicao(3, nivel, alturaDoTerreno, circulo);
      for (let i = 0; i < aneis3.length; i += 1) {
        est = voarAtePonto(est, aneis3[i], { alcance: 4.5, pararNoAnel: i }).estado;
        expect(est.ilhaNova.parte3.anel).toBe(i + 1);
      }
      expect(est.ilhaNova.parte3.dados.luaDormindo).toBe(true);

      // Acorda o filhote da lua na palmeira
      const topo = topoPalmeiraCochilo();
      est = voarAtePonto(est, { x: topo.x, y: topo.y + 1, z: topo.z }, { alcance: 4.5 }).estado;
      const acaoLua = acaoPerto(est);
      expect(acaoLua?.acao).toBe('acordar-lua');
      expect(acaoLua?.rotulo).toBe('E: acordar Luar');
      const rAc = executarAcaoE(est);
      est = rAc.estado;
      expect(rAc.eventos.some(e => e.tipo === 'falaIlha' && e.texto === 'Ops! Já acabou?')).toBe(true);

      // Pousa no círculo para concluir lição 3
      const rPouso3 = pousarNoAlvoComShift(est, circulo);
      est = rPouso3.estado;
      const evFimL3 = [];
      for (let i = 0; i < 400 && est.ilhaNova.parte3.etapa === 'escola'; i += 1) {
        const r = passo(est, {}, 0.05, { temposMira: new Map() });
        est = r.estado;
        evFimL3.push(...r.eventos);
      }
      expect(est.ilhaNova.parte3.etapa).toBe('grande-voo');
      expect(evFimL3.some(e => e.tipo === 'falaIlha' && e.texto === 'Agora a gente quer mostrar para os nossos pais!')).toBe(true);
    },
  );

  it('pouso fora: 3 pousos fora no Desafio fazem o círculo crescer para 5 m; Passeio e Aventura não crescem', () => {
    definirExpansao(expansaoMod);
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      let est = criarFixtureParte3({ nivel, etapa: 'escola', licao: 1 });
      const circulo = est.ilhaNova.parte3.circulo;
      est = executarAcaoE(est).estado; // começa lição 1
      est.ilhaNova.parte3.anel = 1; // já passou pelo anel
      // Posiciona 4,4 m fora do centro (no Desafio > 3,5 m, mas dentro de 5 m depois de crescer!)
      const dxMar = circulo.x - ILHA_MISTERIOSA.x;
      const dzMar = circulo.z - ILHA_MISTERIOSA.z;
      const n = Math.hypot(dxMar, dzMar) || 1;
      // Para garantir fora em todos os níveis nas 3 tentativas iniciais, pousa a 10 m do centro na areia
      const tx = circulo.x - (dzMar / n) * 10;
      const tz = circulo.z + (dxMar / n) * 10;

      const evTodos = [];
      for (let tent = 1; tent <= 3; tent += 1) {
        // Decola / fica no ar e pousa fora
        est = {
          ...est,
          posicao: { ...est.posicao, x: tx, y: Math.max(0, alturaDoTerreno(tx, tz)) + 6, z: tz, modo: 'voo' },
        };
        est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
        est = {
          ...est,
          posicao: { ...est.posicao, x: tx, y: Math.max(0, alturaDoTerreno(tx, tz)), z: tz, modo: 'chao' },
        };
        const r = passo(est, {}, 0.05, { temposMira: new Map() });
        est = r.estado;
        evTodos.push(...r.eventos);
        expect(est.ilhaNova.parte3.tentativas).toBe(tent);
        expect(r.eventos.some(e => e.tipo === 'relogioErro' || (e.tipo === 'som' && e.som === 'erro'))).toBe(false);
      }

      if (nivel === 'desafio') {
        expect(est.ilhaNova.parte3.cresceu).toBe(true);
        expect(raioEfetivoCirculo(nivel, est.ilhaNova.parte3.cresceu)).toBe(5);
        // Agora um pouso a 4,4 m do centro conta!
        const p44x = circulo.x - (dzMar / n) * 4.4;
        const p44z = circulo.z + (dxMar / n) * 4.4;
        est = {
          ...est,
          posicao: { ...est.posicao, x: p44x, y: Math.max(0, alturaDoTerreno(p44x, p44z)) + 5, z: p44z, modo: 'voo' },
        };
        est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
        est = {
          ...est,
          posicao: { ...est.posicao, x: p44x, y: Math.max(0, alturaDoTerreno(p44x, p44z)), z: p44z, modo: 'chao' },
        };
        est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
        expect(est.ilhaNova.parte3.dados.pousandoNoCirculo).toBe(true);
      } else {
        expect(est.ilhaNova.parte3.cresceu).toBe(false);
        expect(raioEfetivoCirculo(nivel, est.ilhaNova.parte3.cresceu)).toBe(RAIO_DO_CIRCULO[nivel]);
      }
      // Fala só na 1.ª tentativa
      expect(evTodos.filter(e => e.tipo === 'falaIlha' && e.texto === 'Pousa no círculo, a gente quer ver!')).toHaveLength(1);
    }
  });

  it('fila esticada: com ela a 30 m/s em linha reta, 1.º filhote passa de 60 m, anel não conta e “Espera a gente!” sai 1 vez', () => {
    definirExpansao(expansaoMod);
    let est = criarFixtureParte3({ nivel: 'desafio', etapa: 'escola', licao: 3 });
    const circulo = est.ilhaNova.parte3.circulo;
    est = executarAcaoE(est).estado;

    const aneis3 = aneisDaLicao(3, 'desafio', alturaDoTerreno, circulo);
    const anelAlvo = aneis3[0];
    // Começa dentro da ilha e voa a 30 m/s em linha reta até o anel 0 (sem passar de DISTANCIA_ABANDONO_ILHA)
    est = {
      ...est,
      posicao: {
        ...est.posicao,
        x: ILHA_MISTERIOSA.x,
        y: anelAlvo.y,
        z: ILHA_MISTERIOSA.z,
        modo: 'voo',
        direcao: rumoPara(ILHA_MISTERIOSA, anelAlvo),
        velocidade: 30,
      },
    };

    const falasEspera = [];
    for (let s = 0; s < 350; s += 1) {
      const p = est.posicao;
      const dist1 = distanciaNaFila(est.bandoParte3, ordemDaFila(est.ilhaNova)[0]);
      if (dist1 > FILA_ESTICADA_LIMITE && Math.hypot(p.x - anelAlvo.x, p.z - anelAlvo.z) <= 4) {
        break;
      }
      // Mantém velocidade 30 m/s voando para a frente (em círculos ou em direção ao anel quando a fila já esticou)
      const alvoPasso = dist1 > FILA_ESTICADA_LIMITE
        ? anelAlvo
        : {
          x: ILHA_MISTERIOSA.x + Math.cos(s * 0.05) * 95,
          y: anelAlvo.y,
          z: ILHA_MISTERIOSA.z + Math.sin(s * 0.05) * 95,
        };
      const dir = rumoPara(p, alvoPasso);
      const dif = ((dir - p.direcao + 540) % 360) - 180;
      const r = passo(est, { frente: true, esquerda: dif < -3, direita: dif > 3 }, 0.1, { temposMira: new Map() });
      est = r.estado;
      falasEspera.push(...r.eventos.filter(e => e.tipo === 'falaIlha' && e.texto === 'Espera a gente!'));
    }

    // Garante que a fila esticou > 60 m e tenta passar no anel 0
    expect(distanciaNaFila(est.bandoParte3, ordemDaFila(est.ilhaNova)[0])).toBeGreaterThan(FILA_ESTICADA_LIMITE);
    est = {
      ...est,
      posicao: { ...est.posicao, x: anelAlvo.x, y: anelAlvo.y, z: anelAlvo.z, modo: 'voo', velocidade: 30 },
    };
    const rAnel = passo(est, { frente: true }, 0.05, { temposMira: new Map() });
    est = rAnel.estado;
    falasEspera.push(...rAnel.eventos.filter(e => e.tipo === 'falaIlha' && e.texto === 'Espera a gente!'));

    expect(est.ilhaNova.parte3.anel).toBe(0);
    expect(falasEspera).toHaveLength(1);
    expect(falasEspera[0].chave).toBe('p3-espera');
  });

  it('gelo: 1.ª passagem no anel alto não acende o próximo, muda pista e retém atrás; 2.ª passagem acende', () => {
    definirExpansao(expansaoMod);
    let est = criarFixtureParte3({ nivel: 'desafio', etapa: 'escola', licao: 2 });
    const circulo = est.ilhaNova.parte3.circulo;
    est = executarAcaoE(est).estado;

    const aneis2 = aneisDaLicao(2, 'desafio', alturaDoTerreno, circulo);
    const idxAlto = indiceAnelMaisAlto(aneis2);
    est.ilhaNova.parte3.anel = idxAlto;
    const alto = aneis2[idxAlto];

    // 1.ª passagem
    est = { ...est, posicao: { ...est.posicao, x: alto.x, y: alto.y, z: alto.z, modo: 'voo', velocidade: 18 } };
    const r1 = passo(est, { frente: true }, 0.05, { temposMira: new Map() });
    est = r1.estado;
    expect(est.ilhaNova.parte3.anel).toBe(idxAlto);
    expect(est.ilhaNova.parte3.dados.geloRecusou).toBe(true);
    expect(r1.eventos.some(e => e.tipo === 'falaIlha' && e.texto === 'Tá muito alto! Passa de novo comigo?')).toBe(true);
    expect(textoDaPistaParte3(est, 'desafio').texto).toBe(PISTAS_PARTE_3['p3.licao2.gelo'].desafio);
    const estadosPainel = estadoFilhotesEscola(est);
    expect(estadosPainel.find(x => x.especie === 'gelo')?.estado).toBe('esperando');
    expect(estadosPainel.find(x => x.especie === 'lua')?.estado).toBe('esperando');

    // Afasta > 10 m e volta para 2.ª passagem
    est = { ...est, posicao: { ...est.posicao, x: alto.x + 12, y: alto.y, z: alto.z, modo: 'voo', velocidade: 18 } };
    est = passo(est, { frente: true }, 0.05, { temposMira: new Map() }).estado;
    est = { ...est, posicao: { ...est.posicao, x: alto.x, y: alto.y, z: alto.z, modo: 'voo', velocidade: 18 } };
    const r2 = passo(est, { frente: true }, 0.05, { temposMira: new Map() });
    est = r2.estado;
    expect(est.ilhaNova.parte3.anel).toBe(idxAlto + 1);
    expect(est.ilhaNova.parte3.dados.geloConseguiu).toBe(true);
    expect(r2.eventos.some(e => e.tipo === 'falaIlha' && e.texto === 'Consegui!')).toBe(true);
  });

  it.each(['passeio', 'aventura', 'desafio'])('%s: com todos os anéis passados, a pista manda pousar (nunca “Faltam 1”)', (nivel) => {
    definirExpansao(expansaoMod);
    for (const licao of [1, 2, 3]) {
      let est = criarFixtureParte3({ nivel, etapa: 'escola', licao });
      est = executarAcaoE(est).estado;
      const total = aneisDaLicao(licao, nivel, alturaDoTerreno, est.ilhaNova.parte3.circulo).length;
      est.ilhaNova.parte3.anel = total - 1;
      expect(textoDaPistaParte3(est, nivel).texto).not.toContain('Agora pouse');
      est.ilhaNova.parte3.anel = total;
      const { texto } = textoDaPistaParte3(est, nivel);
      expect(texto).toContain('Agora pouse');
      expect(texto).not.toMatch(/Faltam|próximo|[{}]/);
    }
  });

  it.each(['voo', 'chao'])('lição 2: depois do último anel (passado em modo %s), estar no chão da ilha termina a lição', (modo) => {
    definirExpansao(expansaoMod);
    let est = criarFixtureParte3({ nivel: 'desafio', etapa: 'escola', licao: 2 });
    est = executarAcaoE(est).estado;
    const aneis = aneisDaLicao(2, 'desafio', alturaDoTerreno, est.ilhaNova.parte3.circulo);
    const ultimo = aneis[aneis.length - 1];
    const yChao = Math.max(0, alturaDoTerreno(ultimo.x, ultimo.z));
    est.ilhaNova.parte3.anel = aneis.length - 1;
    est = { ...est, posicao: { ...est.posicao, x: ultimo.x, z: ultimo.z, y: modo === 'voo' ? ultimo.y : yChao, modo, velocidade: 0 } };
    est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
    expect(est.ilhaNova.parte3.anel).toBe(aneis.length);

    est = { ...est, posicao: { ...est.posicao, y: yChao, modo: 'chao', velocidade: 0 } };
    for (let i = 0; i < 100 && est.ilhaNova.parte3.licao === 2; i += 1) {
      est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
    }
    expect(est.ilhaNova.parte3.licao).toBe(3);
    expect(est.ilhaNova.parte3.emAula).toBe(false);
  });

  it('lua: cochila na palmeira, bloqueia fim da lição 3 até E a 7 m e calcula rumo na pista do Desafio', () => {
    definirExpansao(expansaoMod);
    let est = criarFixtureParte3({ nivel: 'desafio', etapa: 'escola', licao: 3 });
    const circulo = est.ilhaNova.parte3.circulo;
    est = executarAcaoE(est).estado;

    const aneis3 = aneisDaLicao(3, 'desafio', alturaDoTerreno, circulo);
    const idxCochilo = indiceAnelCochilo(aneis3);
    est.ilhaNova.parte3.anel = idxCochilo;
    const ac = aneis3[idxCochilo];
    est = { ...est, posicao: { ...est.posicao, x: ac.x, y: ac.y, z: ac.z, modo: 'voo', velocidade: 18 } };
    const rAnel = passo(est, { frente: true }, 0.05, { temposMira: new Map() });
    est = rAnel.estado;
    expect(est.ilhaNova.parte3.dados.luaDormindo).toBe(true);
    // Enquanto ainda há anéis restantes, a pista calcula o rumo dinâmico do próximo anel
    const pistaAnel = textoDaPistaParte3(est, 'desafio', { pos: { x: ac.x, z: ac.z } });
    const pistaDeOutroLado = textoDaPistaParte3(est, 'desafio', {
      pos: { x: aneis3[est.ilhaNova.parte3.anel].x + 50, z: aneis3[est.ilhaNova.parte3.anel].z + 50 },
    });
    expect(pistaAnel.texto).not.toBe(pistaDeOutroLado.texto);

    // Completa anéis restantes e pousa no círculo sem acordar a lua
    est.ilhaNova.parte3.anel = aneis3.length;
    est = { ...est, posicao: { ...est.posicao, x: circulo.x, y: Math.max(0, alturaDoTerreno(circulo.x, circulo.z)) + 4, z: circulo.z, modo: 'voo' } };
    est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
    est = { ...est, posicao: { ...est.posicao, x: circulo.x, y: Math.max(0, alturaDoTerreno(circulo.x, circulo.z)), z: circulo.z, modo: 'chao' } };
    const rPouso = passo(est, {}, 0.05, { temposMira: new Map() });
    est = rPouso.estado;
    expect(rPouso.eventos.some(e => e.tipo === 'falaIlha' && e.texto === 'Cadê o Luar? Ele ficou na palmeira!')).toBe(true);
    expect(alvoDaParte3(est)?.nome).toBe('Palmeira do cochilo');
    expect(textoDaPistaParte3(est, 'desafio').texto).toContain('Luar ficou dormindo numa palmeira');

    // Avança 8 s: os outros 6 pousam no círculo, mas a lição 3 NÃO termina sem a lua
    for (let i = 0; i < 160; i += 1) {
      est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
    }
    expect(est.ilhaNova.parte3.etapa).toBe('escola');
    expect(est.ilhaNova.parte3.dados.pousados).toHaveLength(6);

    // Fora da altura (> 6 m acima do topo) ou > 7 m não oferece E
    const topo = topoPalmeiraCochilo();
    est = { ...est, posicao: { ...est.posicao, x: topo.x, y: topo.y + 8, z: topo.z, modo: 'voo' } };
    expect(acaoPerto(est)).toBeNull();
    est = { ...est, posicao: { ...est.posicao, x: topo.x + 8.5, y: topo.y, z: topo.z, modo: 'voo' } };
    expect(acaoPerto(est)).toBeNull();

    // A <= 7 m e ±6 m acorda e termina a lição 3 ao pousar no círculo
    est = { ...est, posicao: { ...est.posicao, x: topo.x + 5, y: topo.y, z: topo.z, modo: 'voo' } };
    expect(acaoPerto(est)?.acao).toBe('acordar-lua');
    est = executarAcaoE(est).estado;
    for (let i = 0; i < 250 && est.ilhaNova.parte3.etapa === 'escola'; i += 1) {
      est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
    }
    expect(est.ilhaNova.parte3.etapa).toBe('grande-voo');
  });

  it('sair da ilha (Q14): > 150 m da praia encerra aula de graça e volta os filhotes para a praia', () => {
    definirExpansao(expansaoMod);
    let est = criarFixtureParte3({ nivel: 'desafio', etapa: 'escola', licao: 2 });
    const circulo = est.ilhaNova.parte3.circulo;
    est = executarAcaoE(est).estado;
    est.ilhaNova.parte3.anel = 2;

    est = {
      ...est,
      posicao: {
        ...est.posicao,
        x: ILHA_MISTERIOSA.x + DISTANCIA_ABANDONO_ILHA + 10,
        y: 25,
        z: ILHA_MISTERIOSA.z,
        modo: 'voo',
      },
    };
    const r = passo(est, {}, 0.05, { temposMira: new Map() });
    est = r.estado;
    expect(est.ilhaNova.parte3.emAula).toBe(false);
    expect(est.ilhaNova.parte3.anel).toBe(0);
    expect(est.bandoParte3).toBeNull();
    expect(est.ilhaNova.parte3.licao).toBe(2);

    // De volta na praia, E recomeça a lição 2 do anel 0
    const posPraia = posicoesNaPraiaParte3(circulo, ordemDaFila(est.ilhaNova));
    const p0 = posPraia[ordemDaFila(est.ilhaNova)[0]];
    est = { ...est, posicao: { ...est.posicao, x: p0.x, y: p0.y, z: p0.z, modo: 'chao' } };
    expect(acaoPerto(est)?.rotulo).toBe('E: começar a lição 2');
  });

  it('círculo (Q2) e pontos fixos: 300 sorteios de coqueiros sempre têm folga, areia seca e não mudam depois; anéis >= 4 m acima da água', () => {
    definirIlhasExtras([ilhaDaParte2(['recife', 'cadeia', 'casinha', 'tartarugas'])]);
    const plantas = plantasDaIlha(3).filter(p => p.tipo !== 'denteLeao');
    const rand = criarSorteio(3030);
    const regras = [
      { nivel: 'passeio', maxCoqueiros: 1, raioMax: 8 },
      { nivel: 'aventura', maxCoqueiros: 1, raioMax: 5 },
      { nivel: 'desafio', maxCoqueiros: 3, raioMax: 5 },
    ];

    for (const { nivel, maxCoqueiros, raioMax } of regras) {
      for (let s = 0; s < 300; s += 1) {
        const mudas = Array.from({ length: maxCoqueiros }, () => {
          const ang = rand() * Math.PI * 2;
          const d = (0.68 + rand() * 0.22) * ILHA_MISTERIOSA.raio;
          return {
            tipo: 'coqueiro',
            x: ILHA_MISTERIOSA.x + Math.cos(ang) * d,
            z: ILHA_MISTERIOSA.z + Math.sin(ang) * d,
          };
        });
        const c = escolherCirculoDePouso(mudas, nivel);
        const h = alturaDaIlhaMisteriosa(c.x, c.z);
        expect(h).toBeGreaterThanOrEqual(0.8);
        expect(h).toBeLessThanOrEqual(4.0);
        for (const o of [...plantas, ...mudas]) {
          expect(Math.hypot(o.x - c.x, o.z - c.z)).toBeGreaterThanOrEqual(raioMax + 1 - 1e-6);
        }
      }

      // Pontos fixos da Parte 3 acima da água e do chão
      const cBase = escolherCirculoDePouso([], nivel);
      for (const licao of [1, 2, 3]) {
        const aneis = aneisDaLicao(licao, nivel, alturaDoTerreno, cBase);
        for (const a of aneis) {
          expect(a.y).toBeGreaterThanOrEqual(4.0);
          expect(a.y).toBeGreaterThanOrEqual(Math.max(0, alturaDoTerreno(a.x, a.z)) + 4.0 - 0.1);
        }
      }
    }

    expect(alturaDaIlhaMisteriosa(PALMEIRA_DO_COCHILO.x, PALMEIRA_DO_COCHILO.z)).toBeGreaterThanOrEqual(0.8);

    // Não muda depois de escolhido na abertura
    definirExpansao(expansaoMod);
    let est = criarFixtureParte3({ nivel: 'desafio', etapa: 'abertura' });
    const escolhido = { ...est.ilhaNova.parte3.circulo };
    est.ilhaNova.mudas = [{ tipo: 'coqueiro', x: escolhido.x + 1, z: escolhido.z + 1 }];
    est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
    est = fecharCenaParte3(est, 'p3-abertura').estado;
    expect(est.ilhaNova.parte3.circulo).toEqual(escolhido);
  });

  it('Q13: em 60 s de lição, no máximo 1 fala de filhote a cada 6 s', () => {
    definirExpansao(expansaoMod);
    let est = criarFixtureParte3({ nivel: 'desafio', etapa: 'escola', licao: 3 });
    const circulo = est.ilhaNova.parte3.circulo;
    est = executarAcaoE(est).estado;

    const temposFala = [0]; // fala inicial ao dar E
    for (let k = 1; k <= 600; k += 1) {
      const tAtual = k * 0.1;
      const p = est.posicao;
      const ang = tAtual * 0.25;
      const alvo = {
        x: circulo.x + Math.cos(ang) * 90,
        y: 14,
        z: circulo.z + Math.sin(ang) * 90,
      };
      const dir = rumoPara(p, alvo);
      const dif = ((dir - p.direcao + 540) % 360) - 180;
      const r = passo(est, {
        frente: true,
        rajada: true,
        esquerda: dif < -4,
        direita: dif > 4,
        subir: p.modo !== 'voo' || p.y < 14,
      }, 0.1, { temposMira: new Map() });
      est = r.estado;
      for (const ev of r.eventos) {
        if (ev.tipo === 'falaIlha') {
          const ultima = temposFala[temposFala.length - 1];
          expect(tAtual - ultima).toBeGreaterThanOrEqual(6 - 1e-6);
          temposFala.push(tAtual);
        }
      }
    }
    expect(temposFala.length).toBeGreaterThanOrEqual(2);
  });
  it('revisão: no fim da lição 1, os filhotes voltam voando para a praia, sem pular', () => {
    definirExpansao(expansaoMod);
    let est = criarFixtureParte3({ nivel: 'desafio', etapa: 'escola', licao: 1 });
    const circulo = est.ilhaNova.parte3.circulo;
    const ordem = ordemDaFila(est.ilhaNova);
    const noCirculo = expansaoMod.posicoesNoCirculo(circulo, ordem, raioEfetivoCirculo('desafio', false));
    const sentados = Object.fromEntries(ordem.map(e => [e, { ...noCirculo[e], pose: 'sentado' }]));
    est = {
      ...est,
      bandoParte3: expansaoMod.criarBando(ordem, sentados),
      ilhaNova: {
        ...est.ilhaNova,
        parte3: {
          ...est.ilhaNova.parte3,
          emAula: true,
          anel: 1,
          dados: { pousandoNoCirculo: true, pousados: [...ordem], tempoPouso: 8, modoAnterior: 'chao' },
        },
      },
    };
    est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
    expect(est.ilhaNova.parte3.licao).toBe(2);
    expect(est.bandoParte3).not.toBeNull();

    const praia = posicoesNaPraiaParte3(circulo, ordem);
    let anterior = est.bandoParte3.filhotes;
    let maiorSalto = 0;
    for (let i = 0; i < 20 * 20 && est.bandoParte3; i += 1) {
      est = passo(est, {}, 0.05, { temposMira: new Map() }).estado;
      const atual = est.bandoParte3?.filhotes;
      if (atual) {
        for (const e of ordem) {
          maiorSalto = Math.max(maiorSalto, Math.hypot(atual[e].x - anterior[e].x, atual[e].z - anterior[e].z));
        }
        anterior = atual;
      }
    }
    expect(est.bandoParte3).toBeNull();
    for (const e of ordem) {
      expect(Math.hypot(anterior[e].x - praia[e].x, anterior[e].z - praia[e].z)).toBeLessThanOrEqual(0.7);
    }
    // 1 m por quadro voando (20 m/s × 0,05 s), mais o afastamento entre filhotes que cruzam (até 1,5 m).
    // Antes da revisão, eles iam do círculo para a praia num quadro só.
    expect(maiorSalto).toBeLessThan(2.5);
  });

  it('revisão: a pista avisa do cochilo da lua na hora, ainda com anéis para passar', () => {
    definirExpansao(expansaoMod);
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      let est = criarFixtureParte3({ nivel, etapa: 'escola', licao: 3 });
      est = {
        ...est,
        ilhaNova: {
          ...est.ilhaNova,
          parte3: { ...est.ilhaNova.parte3, emAula: true, anel: 2, dados: { luaDormindo: true, luaAcordou: false } },
        },
      };
      const pista = textoDaPistaParte3(est, nivel);
      expect(pista.texto).toContain('Luar ficou dormindo numa palmeira!');
      expect(alvoDaParte3(est).nome).toBe('Anel 3');
    }
  });
});
