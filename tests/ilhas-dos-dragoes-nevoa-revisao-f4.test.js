// Revisão da Fase 4 (Buraco Azul): o que não funcionava com as teclas, prendia, enganava ou não aparecia na tela.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { executarAcaoE } from '../Games/ilhas-dos-dragoes/jogo.js';
import { dadosDoPedaco } from '../Games/ilhas-dos-dragoes/cena/terreno-dados.js';
import { alturaDoTerreno, criarSorteio, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarEstadoDoVoo, passoDoVoo } from '../Games/ilhas-dos-dragoes/voo.js';
import { tocar } from '../shared/sons.js';
import { criarFixtureFase4 } from './apoio/ilhas-alem.js';

const {
  CAVERNA_AZUL, LUGARES_AZUL, PECAS_DO_ACAMPAMENTO, POCO_AZUL,
  anotarCorAzul, atualizarBaleiaAzul, atualizarFase4, cantarNoBuracoAzul, contextoMergulhoAlem, conversarComAgua,
  criarFilhoteBaleia, criarParedeDoPoco, criarCavernaAzul, dentroDoPocoDesenhado, dispararCantoBaleia, ilhasDoAlemProntas,
  modeloBaleia, pistaDaFase4, raioDaRocha, textoDaPistaAlem,
} = pedacoAlem;

const NIVEIS = ['passeio', 'aventura', 'desafio'];
const nadando = (x, y, z) => ({ x, y, z, modo: 'mergulho' });
const azul = e => e.alem.ilhas.azul;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras(ilhasDoAlemProntas());
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('Revisão da Fase 4 — o E', () => {
  const L = LUGARES_AZUL;
  const casos = [
    ['amigo', { ...PECAS_DO_ACAMPAMENTO.amigoAgua, y: 3, modo: 'chao' }, 'alem-amigo-agua'],
    ['cores', nadando(POCO_AZUL.x, -12, POCO_AZUL.z), 'alem-anotar-cor'],
    ['caverna', nadando(L.estalactites.x, L.estalactites.y, L.estalactites.z), 'alem-estalactite'],
    ['luzes', nadando(POCO_AZUL.x, -20, POCO_AZUL.z), 'alem-lanterna'],
    ['baleia', { x: L.filhoteBaleia.x + 30, y: 6, z: L.filhoteBaleia.z, modo: 'voo' }, 'alem-canto-baleia'],
    ['fujao', { x: L.moita.x, y: 3, z: L.moita.z, modo: 'chao' }, 'alem-fujao-azul'],
    ['farol', { x: L.farol.x - 7, y: 4, z: L.farol.z, modo: 'chao' }, 'alem-farol-azul'],
    ['canto', { x: L.farol.x + 60, y: 20, z: L.farol.z, modo: 'voo' }, 'alem-canto-grave'],
  ];
  it.each(casos)('na etapa `%s`, o E chega na tela e não vira sopro', (etapa, posicao, tipo) => {
    const r = executarAcaoE(criarFixtureFase4(etapa, { nivel: 'aventura', posicao }));
    expect(r.acao?.tipo).toBe(tipo);
    expect(r.eventos).toEqual([]);
  });

  it('toda fala do Buraco Azul diz quem fala', () => {
    const e = conversarComAgua(criarFixtureFase4('amigo'));
    expect(e.eventos[0].falante.nome).toBe('Dragão-d’água');
    const f = pedacoAlem.soltarFujaoAzul(criarFixtureFase4('fujao'));
    expect(f.eventos[0].falante.nome).not.toBe('Dragão-d’água');
    expect(f.eventos.filter(ev => ev.tipo === 'falaIlha').every(ev => ev.falante?.nome)).toBe(true);
  });

  it('no posto, o dragão-d’água ajuda na etapa de agora', () => {
    expect(conversarComAgua(criarFixtureFase4('caverna')).eventos[0].texto).toMatch(/caverna/);
  });
});

describe('Revisão da Fase 4 — o poço', () => {
  const contexto = nivel => ({
    alturaDoChao: alturaDoTerreno, idade: 'adulto', poderes: ['mergulho'],
    ...contextoMergulhoAlem({ nivel, posicao: nadando(POCO_AZUL.x, -20, POCO_AZUL.z) }),
  });

  it.each(NIVEIS)('descidas compridas, com teclas sorteadas, não têm tranco (%s)', (nivel) => {
    const sorteio = criarSorteio(4141);
    const ctx = contexto(nivel);
    for (let d = 0; d < 6; d += 1) {
      let s = criarEstadoDoVoo({ x: POCO_AZUL.x, y: -5, z: POCO_AZUL.z, direcao: sorteio() * 360, modo: 'mergulho' });
      let teclas = {};
      for (let i = 0; i < 60 * 20; i += 1) {
        if (i % 40 === 0) teclas = { frente: true, esquerda: sorteio() > 0.6, direita: sorteio() > 0.6, descer: sorteio() > 0.25, subir: sorteio() > 0.85 };
        const n = passoDoVoo(s, teclas, 1 / 60, ctx).estadoDoVoo;
        if (n.modo !== 'mergulho') break;
        expect(Math.abs(n.y - s.y)).toBeLessThanOrEqual(0.1201);
        expect(Math.hypot(n.x - s.x, n.z - s.z)).toBeLessThan(0.25);
        s = n;
        const naCaverna = s.x >= CAVERNA_AZUL.x - 10 && Math.abs(s.z - CAVERNA_AZUL.z) <= CAVERNA_AZUL.meiaLargura;
        if (!naCaverna && s.y < -5) expect(Math.hypot(s.x - POCO_AZUL.x, s.z - POCO_AZUL.z)).toBeLessThan(raioDaRocha(s.y) + 2.3);
      }
      if (nivel === 'passeio') expect(s.y).toBeGreaterThanOrEqual(-30.01);
    }
  });

  it('entra e sai da caverna 10 vezes sem ficar presa', () => {
    const ctx = contexto('aventura');
    let s = criarEstadoDoVoo({ x: CAVERNA_AZUL.x - 16, y: CAVERNA_AZUL.y, z: CAVERNA_AZUL.z, direcao: 90, modo: 'mergulho' });
    const irPara = (x, z) => {
      for (let i = 0; i < 60 * 25; i += 1) {
        if (Math.hypot(x - s.x, z - s.z) < 3) return true;
        const quer = (Math.atan2(x - s.x, -(z - s.z)) * 180) / Math.PI;
        const dd = ((quer - s.direcao + 540) % 360) - 180;
        s = passoDoVoo(s, { frente: true, direita: dd > 5, esquerda: dd < -5 }, 1 / 60, ctx).estadoDoVoo;
      }
      return false;
    };
    for (let v = 0; v < 10; v += 1) {
      expect(irPara(CAVERNA_AZUL.fundoX - 6, CAVERNA_AZUL.z + (v % 3) - 1)).toBe(true);
      expect(irPara(CAVERNA_AZUL.x - 16, CAVERNA_AZUL.z + (v % 5) * 3 - 6)).toBe(true);
      expect(Math.abs(s.y - CAVERNA_AZUL.y)).toBeLessThan(0.5);
    }
  });

  it('recarregar no fundo e dentro da caverna acorda no mesmo lugar', () => {
    for (const p of [nadando(POCO_AZUL.x, -57, POCO_AZUL.z), nadando(CAVERNA_AZUL.fundoX - 6, CAVERNA_AZUL.y, CAVERNA_AZUL.z)]) {
      const { posicao } = carregar(serializar(criarFixtureFase4('luzes', { posicao: p }))).estado;
      expect(posicao).toMatchObject({ x: p.x, y: p.y, z: p.z, modo: 'mergulho' });
    }
    // No mar comum e na folha 1, continua valendo o limite de sempre.
    const { posicao } = carregar(serializar(criarFixtureFase4('luzes', { posicao: { x: 100, y: -40, z: 600, modo: 'mergulho' } }))).estado;
    expect(posicao.y).toBeGreaterThanOrEqual(-14);
  });

  it('o relevo não desenha nada dentro do poço, e a parede tem a boca da caverna aberta', () => {
    expect(dentroDoPocoDesenhado(POCO_AZUL.x - 4, POCO_AZUL.x, POCO_AZUL.z, POCO_AZUL.z + 4)).toBe(true);
    expect(dentroDoPocoDesenhado(LUGARES_AZUL.farol.x, LUGARES_AZUL.farol.x + 4, LUGARES_AZUL.farol.z, LUGARES_AZUL.farol.z + 4)).toBe(false);
    const cena = new THREE.Group();
    cena.add(criarParedeDoPoco(alturaDoTerreno));
    cena.updateMatrixWorld(true);
    const raio = (y, z) => {
      const r = new THREE.Raycaster(new THREE.Vector3(POCO_AZUL.x, y, z), new THREE.Vector3(1, 0, 0), 0, 60);
      return r.intersectObject(cena, true)[0]?.distance ?? Infinity;
    };
    // De frente para a boca, o olho atravessa a parede; ao lado dela, para na rocha.
    expect(raio(CAVERNA_AZUL.y, CAVERNA_AZUL.z)).toBeGreaterThan(raioDaRocha(CAVERNA_AZUL.y) + 2);
    expect(raio(-45, CAVERNA_AZUL.z)).toBeLessThan(raioDaRocha(-45) + 2);
    expect(criarCavernaAzul().children.length).toBeGreaterThan(0);
  });

  it('só o pedaço do poço tem vão no relevo; na folha 1, nenhum', () => {
    const vazios = (x0, z0) => {
      const { indices } = dadosDoPedaco(x0, z0, 4);
      let n = 0;
      for (let i = 0; i < indices.length; i += 3) if (indices[i] === indices[i + 1]) n += 1;
      return n;
    };
    expect(vazios(1700, 400)).toBeGreaterThan(100);
    expect(vazios(1200, 0)).toBe(0);
    definirIlhasExtras([]);
    expect(vazios(0, 200)).toBe(0);
    expect(dadosDoPedaco(1700, 400, 4)).toBeNull(); // sem a ilha, só mar
  });
});

describe('Revisão da Fase 4 — as cores', () => {
  const aos = (nivel, m) => criarFixtureFase4('cores', { nivel, posicao: nadando(POCO_AZUL.x, -m, POCO_AZUL.z) });

  it('só vale quando a cor quase sumiu na placa, e não muito abaixo disso', () => {
    expect(anotarCorAzul(aos('desafio', 10), 'vermelho').acertou).toBe(false);
    expect(anotarCorAzul(aos('desafio', 11), 'vermelho').acertou).toBe(true);
    const fundo = anotarCorAzul(aos('desafio', 40), 'vermelho');
    expect(fundo.acertou).toBe(false);
    expect(fundo.dica).toMatch(/Suba/);
    expect(fundo.dica).not.toMatch(/errad/i);
  });

  it('a Aventura guarda só a anotação, sem restos nos dados', () => {
    const r = anotarCorAzul(aos('aventura', 12), 'vermelho');
    expect(azul(r.estado)).toMatchObject({ etapa: 'caverna', dados: { anotacoes: { vermelho: 12 } } });
    expect(Object.keys(azul(r.estado).dados)).toEqual(['anotacoes']);
  });

  it('no Passeio não há E para as cores: ela só desce', () => {
    const e = aos('passeio', 12);
    expect(executarAcaoE(e).acao?.tipo).not.toBe('alem-anotar-cor');
    expect(azul(atualizarFase4(aos('passeio', 15.2), {}, 0.016).estado).etapa).toBe('caverna');
  });
});

describe('Revisão da Fase 4 — a baleia', () => {
  const F = LUGARES_AZUL.filhoteBaleia;

  it('seguindo a pista (cantar na abertura), o filhote chega na mãe e não para no meio do canal', () => {
    let e = criarFixtureFase4('baleia', { dados: { filhote: { x: 1610, z: 436 }, ultimoCanto: { x: 1640, z: 440, n: 2 } } });
    const alvo = pistaDaFase4(e, 'aventura').marco;
    expect(alvo).toMatchObject({ x: LUGARES_AZUL.abertura.x, z: LUGARES_AZUL.abertura.z });
    const b = criarFilhoteBaleia(e);
    e = dispararCantoBaleia(e, alvo).estado;
    for (let i = 0; i < 60 * 40 && !b.chegou; i += 1) e = atualizarBaleiaAzul(b, e, 1 / 60).estado;
    expect(b.chegou).toBe(true);
  });

  it('a pista aponta primeiro para o filhote e, depois do 1.º Canto, para a saída', () => {
    const e = criarFixtureFase4('baleia');
    expect(pistaDaFase4(e, 'aventura').marco).toMatchObject({ x: F.x, z: F.z });
    expect(pistaDaFase4(e, 'desafio').marco).toMatchObject({ x: F.x, z: F.z }); // o caminho é igual nos 3 níveis
  });

  it('o Canto só alcança 60 m; de longe, dica, e o filhote não vem', () => {
    const e = criarFixtureFase4('baleia', { posicao: { x: F.x + 90, y: 8, z: F.z, modo: 'voo' } });
    const r = dispararCantoBaleia(e);
    expect(r).toMatchObject({ ouviu: false, estado: e });
    expect(r.eventos[0].texto).toMatch(/mais perto/);
    expect(executarAcaoE(e).acao?.tipo).not.toBe('alem-canto-baleia');
  });

  it('antes do 1.º Canto ele dá voltas perto de onde nasceu, sem gravar nada', () => {
    const e = criarFixtureFase4('baleia');
    const b = criarFilhoteBaleia(e);
    let andou = 0;
    for (let i = 0; i < 600; i += 1) {
      const antes = { x: b.x, z: b.z };
      expect(atualizarBaleiaAzul(b, e, 0.05).estado).toBe(e);
      andou += Math.hypot(b.x - antes.x, b.z - antes.z);
      expect(Math.hypot(b.x - F.x, b.z - F.z)).toBeLessThan(9);
    }
    expect(andou).toBeGreaterThan(40);
  });

  it('ele nada de frente: o nariz do modelo (+x) aponta para onde ele vai', () => {
    let e = criarFixtureFase4('baleia');
    const b = criarFilhoteBaleia(e);
    e = dispararCantoBaleia(e, { x: F.x - 50, z: F.z + 20 }).estado;
    for (let i = 0; i < 120; i += 1) e = atualizarBaleiaAzul(b, e, 0.05).estado;
    const antes = { x: b.x, z: b.z };
    atualizarBaleiaAzul(b, e, 0.05);
    const nariz = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, b.giro, 0));
    const anda = new THREE.Vector3(b.x - antes.x, 0, b.z - antes.z).normalize();
    expect(nariz.dot(anda)).toBeGreaterThan(0.99);
    const caixa = new THREE.Box3().setFromObject(modeloBaleia({ filhote: true }));
    expect(caixa.max.x - caixa.min.x).toBeGreaterThan(4);
    expect(caixa.max.x - caixa.min.x).toBeLessThan(6);
  });

  it('o Canto livre longe da ilha, ou em outra etapa, é só o Canto', () => {
    expect(cantarNoBuracoAzul(criarFixtureFase4('baleia', { posicao: { x: 1235, y: 20, z: 20, modo: 'voo' } }))).toBeNull();
    expect(cantarNoBuracoAzul(criarFixtureFase4('luzes', { posicao: nadando(POCO_AZUL.x, -20, POCO_AZUL.z) }))).toBeNull();
    const perto = { x: LUGARES_AZUL.farol.x, y: 12, z: LUGARES_AZUL.farol.z, modo: 'voo' };
    expect(azul(cantarNoBuracoAzul(criarFixtureFase4('canto', { posicao: perto })).estado).etapa).toBe('fim');
    expect(cantarNoBuracoAzul(criarFixtureFase4('fim', { posicao: perto }))).toBeNull();
  });
});

describe('Revisão da Fase 4 — som e pista', () => {
  it('a mãe e o Canto grave têm som próprio', async () => {
    const fonte = await import('node:fs').then(fs => fs.readFileSync('shared/sons.js', 'utf8'));
    expect(fonte).toMatch(/^ {2}cantoBaleia: ctx =>/m);
    expect(fonte).toMatch(/^ {2}cantoGrave: ctx =>/m);
    expect(() => { tocar('cantoBaleia'); tocar('cantoGrave'); }).not.toThrow();
  });

  it('com uma ilha só faltando na Mesa, a pista não diz “duas”', () => {
    const e = criarFixtureFase4('amigo');
    delete e.alem.ilhas.azul;
    e.alem = { ...e.alem, mesa: e.alem.mesa.filter(id => id !== 'azul'), daVez: 'jardim' };
    e.posicao = { x: 1094, y: 3, z: 20, modo: 'chao' };
    for (const nivel of NIVEIS) expect(textoDaPistaAlem(e, nivel).texto).toMatch(/abrir o Buraco Azul/);
  });
});
