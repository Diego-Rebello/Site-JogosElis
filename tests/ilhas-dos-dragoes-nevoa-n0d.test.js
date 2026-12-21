// N0D — o pedaço `alem` e a cena por folha.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {
  afterEach, beforeEach, describe, expect, it,
} from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { carregarAlem, definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { aplicarPassoDoAlem } from '../Games/ilhas-dos-dragoes/alem-passos.js';
import { criarAgua } from '../Games/ilhas-dos-dragoes/cena/agua.js';
import { criarCeu } from '../Games/ilhas-dos-dragoes/cena/ceu.js';
import { criarEfeitos } from '../Games/ilhas-dos-dragoes/cena/efeitos.js';
import { criarEspalhamento } from '../Games/ilhas-dos-dragoes/cena/espalhar.js';
import { estaProibidoNaRelva } from '../Games/ilhas-dos-dragoes/cena/relva.js';
import { criarTerreno } from '../Games/ilhas-dos-dragoes/cena/terreno.js';
import * as vazia from '../Games/ilhas-dos-dragoes/cena/vazia.js';
import { espalharMundo } from '../Games/ilhas-dos-dragoes/espalhamento.js';
import * as pedacoExpansao from '../Games/ilhas-dos-dragoes/expansao.js';
import { folhaDe } from '../Games/ilhas-dos-dragoes/folhas.js';
import { acaoPerto, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras, ilhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarObstaculos, obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { acordarNoNinho, carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const ler = arq => readFileSync(new URL(`../${arq}`, import.meta.url), 'utf8');
const JOGO = 'Games/ilhas-dos-dragoes/';
const R4 = 'docs/planos/j16-nevoa-r4/';
const R5 = 'docs/planos/j16-nevoa-r5/';
const semImports = texto => texto.replace(/ from '[^']*';/g, '');
const { CENARIO_DO_ALEM, ACAMPAMENTO, ilhaDasPegadas } = pedacoAlem;
const naPraia = { x: ACAMPAMENTO.x, y: 3, z: ACAMPAMENTO.z, modo: 'chao', direcao: 0 };

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('o pedaço alem.js', () => {
  it('não repete nenhum nome do expansao.js', () => {
    const nomes = new Set(Object.keys(pedacoExpansao));
    expect(Object.keys(pedacoAlem).filter(n => nomes.has(n))).toEqual([]);
  });

  it('exporta tudo o que os arquivos dele exportam (um nome repetido sumiria calado)', async () => {
    const arquivos = await Promise.all([
      import('../Games/ilhas-dos-dragoes/ilha-das-pegadas.js'), import('../Games/ilhas-dos-dragoes/jardim-gigante.js'),
      import('../Games/ilhas-dos-dragoes/buraco-azul.js'), import('../Games/ilhas-dos-dragoes/ilha-da-nevoa.js'),
      import('../Games/ilhas-dos-dragoes/travessia.js'),
      import('../Games/ilhas-dos-dragoes/alem-ilhas.js'),
      import('../Games/ilhas-dos-dragoes/alem-fase1.js'), import('../Games/ilhas-dos-dragoes/alem-fase2.js'),
      import('../Games/ilhas-dos-dragoes/alem-fase3.js'), import('../Games/ilhas-dos-dragoes/alem-fase4.js'),
      import('../Games/ilhas-dos-dragoes/alem-fase5.js'),
      import('../Games/ilhas-dos-dragoes/alem-telas.js'), import('../Games/ilhas-dos-dragoes/alem-telas-2.js'),
      import('../Games/ilhas-dos-dragoes/alem-telas-3.js'), import('../Games/ilhas-dos-dragoes/alem-telas-4.js'),
      import('../Games/ilhas-dos-dragoes/alem-telas-5.js'),
      import('../Games/ilhas-dos-dragoes/cena/pecas-alem.js'), import('../Games/ilhas-dos-dragoes/cena/pecas-pegadas.js'),
      import('../Games/ilhas-dos-dragoes/cena/pecas-jardim.js'), import('../Games/ilhas-dos-dragoes/cena/pecas-azul.js'),
      import('../Games/ilhas-dos-dragoes/cena/pecas-nevoa.js'),
      import('../Games/ilhas-dos-dragoes/cena/alem.js'),
    ]);
    const todos = arquivos.flatMap(a => Object.keys(a));
    expect(todos.sort()).toEqual(Object.keys(pedacoAlem).sort());
  });

  it.each([
    ['ilha-das-pegadas.js', R5 + 'ilha-das-pegadas.js'],
    ['cena/pecas-alem.js', R4 + 'pecas-alem.js'],
    ['cena/pecas-pegadas.js', R5 + 'pecas-pegadas.js'],
    ['jardim-gigante.js', 'docs/planos/j16-nevoa-r6/jardim-gigante.js'],
    ['cena/pecas-jardim.js', 'docs/planos/j16-nevoa-r6/pecas-jardim.js'],
    ['buraco-azul.js', 'docs/planos/j16-nevoa-r7/buraco-azul.js'],
    ['cena/pecas-azul.js', 'docs/planos/j16-nevoa-r7/pecas-azul.js'],
    ['ilha-da-nevoa.js', 'docs/planos/j16-nevoa-r8/ilha-da-nevoa.js'],
    ['cena/pecas-nevoa.js', 'docs/planos/j16-nevoa-r8/pecas-nevoa.js'],
  ])('%s é a cópia da referência, trocando só os imports', (noJogo, naRef) => {
    expect(semImports(ler(JOGO + noJogo))).toBe(semImports(ler(naRef)));
  });

  it('o principal só chega nele pela ponte', () => {
    for (const arq of ['tela.js', 'jogo.js', 'salvar.js', 'hud.js', 'espalhamento.js', 'obstaculos.js', 'cena/ceu.js', 'cena/agua.js', 'cena/vazia.js']) {
      expect(ler(JOGO + arq), arq).not.toMatch(/from '[^']*(\/alem|ilha-das-pegadas|travessia|pecas-alem|alem-passos)\.js'/);
    }
  });

  it('a ponte carrega uma vez e guarda', async () => {
    definirAlem(null);
    const a = await carregarAlem();
    expect(a.ilhaDasPegadas().id).toBe('pegadas');
    expect(await carregarAlem()).toBe(a);
  });
});

describe('a cena da folha 2', () => {
  const dentro = (caixa, folha) => folhaDe(caixa.min.x) === folha && folhaDe(caixa.max.x) === folha;

  it('o terreno e o plano do fundo são desta folha', () => {
    const t = criarTerreno(new THREE.Scene(), ACAMPAMENTO, { folha: 2, corDoFundo: CENARIO_DO_ALEM.fundoDoMar });
    expect(t.pedacos.length).toBeGreaterThan(0);
    expect(t.pedacos.every(p => p.x0 >= 800 && p.x0 + 100 <= 2400 && p.z0 >= -800 && p.z0 + 100 <= 800)).toBe(true);
    expect(dentro(new THREE.Box3().setFromObject(t.grupo), 2)).toBe(true);
    expect(t.setores.size).toBeLessThanOrEqual(16);
    expect(t.fundo.position.x).toBe(1600);
    // a ilha inteira: nenhum pedaço dela ficou de fora
    expect(t.pedacos.some(p => p.cx === 1250 && p.cz === 50)).toBe(true);
  });

  it('o terreno da folha 1 não leva nada da ilha nova', () => {
    const t = criarTerreno(new THREE.Scene(), { x: 0, z: 250 });
    expect(t.pedacos.every(p => p.x0 >= -800 && p.x0 < 800)).toBe(true);
    expect(t.fundo.position.x).toBe(0);
  });

  it('o mar mede a profundidade de 800 a 2.400 e tem os tons da névoa, de dia e de noite', () => {
    const agua = criarAgua(new THREE.Scene(), { folha: 2, foco: ACAMPAMENTO, imediato: true, tons: CENARIO_DO_ALEM.mar });
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <color_fragment>' };
    agua.mar.material.onBeforeCompile(shader);
    expect(shader.fragmentShader).toContain('(vMundo.xz - vec2(1600.0, 0.0)) / 1600.0 + 0.5');
    expect(shader.uniforms.uRaso.value.getHex()).toBe(CENARIO_DO_ALEM.mar.raso);
    agua.atualizarNoite(1);
    expect(shader.uniforms.uFundo.value.getHex()).toBe(CENARIO_DO_ALEM.mar.fundoNoite);
    const { data } = shader.uniforms.uRelevo.value.image;
    const altura = (x, z) => THREE.DataUtils.fromHalfFloat(
      data[Math.floor(((z + 800) / 1600) * 512) * 512 + Math.floor(((x - 800) / 1600) * 512)],
    );
    expect(altura(ACAMPAMENTO.x, ACAMPAMENTO.z)).toBeCloseTo(3, 0);
    expect(altura(850, 0)).toBe(-14);
  });

  it('o mar da folha 1 usa o mesmo shader de sempre', () => {
    const agua = criarAgua(new THREE.Scene());
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <color_fragment>' };
    agua.mar.material.onBeforeCompile(shader);
    expect(shader.fragmentShader).toContain('texture2D(uRelevo, vMundo.xz / 1600.0 + 0.5)');
  });

  it('o céu: uma cor só no horizonte, nuvens em volta do centro e nada do Ninho', () => {
    const cena = new THREE.Scene();
    const ceu = criarCeu(cena);
    ceu.vestirFolha(CENARIO_DO_ALEM);
    const cores = () => ['horizonte', 'baixo'].map(k => ceu.domo.material.uniforms[k].value.getHex());
    for (const [hora, cor] of [[10, CENARIO_DO_ALEM.ceu.dia.horizonte], [22, CENARIO_DO_ALEM.ceu.noite.horizonte]]) {
      ceu.atualizarTempo(hora);
      expect([cena.fog.color.getHex(), ...cores()]).toEqual([cor, cor, cor]);
    }
    // no amanhecer e na tarde, a mistura muda, mas as três continuam iguais
    ceu.atualizarTempo(17);
    expect(new Set([cena.fog.color.getHex(), ...cores()]).size).toBe(1);

    const nuvens = cena.children.filter(o => o.isInstancedMesh);
    expect(nuvens).toHaveLength(3);
    const m = new THREE.Matrix4();
    for (const inst of nuvens) {
      inst.getMatrixAt(0, m);
      const p = new THREE.Vector3().setFromMatrixPosition(m).add(inst.position);
      expect(Math.hypot(p.x - 1600, p.z)).toBeLessThanOrEqual(800);
    }
    expect(cena.children.some(o => o.isPoints || o.isPointLight || o.name === 'clima-chuva')).toBe(false);
  });

  it('trocar de qualidade não traz a névoa da folha 1 de volta, nem saindo do mergulho', () => {
    const cena = new THREE.Scene();
    const ceu = criarCeu(cena);
    ceu.vestirFolha(CENARIO_DO_ALEM);
    const distancias = () => [cena.fog.near, cena.fog.far];
    for (const q of ['leve', 'normal', 'bonito']) {
      ceu.aplicarQualidade(q);
      expect(distancias()).toEqual([70, 430]);
    }
    ceu.definirSubmerso(true);
    ceu.aplicarQualidade('leve');
    ceu.atualizarTempo(22);
    expect(distancias()).toEqual([5, 60]);
    ceu.definirSubmerso(false);
    expect(distancias()).toEqual([60, 380]);
  });

  it('na folha 1, a névoa continua a da qualidade', () => {
    const cena = new THREE.Scene();
    const ceu = criarCeu(cena);
    const antes = [cena.fog.near, cena.fog.far];
    ceu.atualizarTempo(22);
    expect([cena.fog.near, cena.fog.far]).toEqual(antes);
    ceu.aplicarQualidade('leve');
    expect([cena.fog.near, cena.fog.far]).not.toEqual(antes);
  });

  it('a vegetação é só a da folha, e a praia e o meio da ilha ficam livres', () => {
    const cena = new THREE.Scene();
    criarEspalhamento(cena, { folha: 2 });
    expect(cena.children.map(o => o.name)).toEqual(['espalhamento-pegadas']);
    const { porIlha, corais, algas } = espalharMundo([], 2);
    expect(Object.keys(porIlha)).toEqual(['pegadas']);
    expect([...corais, ...algas]).toEqual([]);
    const contagem = {};
    for (const i of porIlha.pegadas) {
      contagem[i.tipo] = (contagem[i.tipo] ?? 0) + 1;
      expect(Math.hypot(i.x - ACAMPAMENTO.x, i.z - ACAMPAMENTO.z)).toBeGreaterThanOrEqual(ACAMPAMENTO.plano + 5);
      expect(Math.hypot(i.x - 1235, i.z - 20)).toBeGreaterThanOrEqual(12);
    }
    expect(contagem).toEqual({ samambaia: 260, arvoreF2: 65, arvore: 45, palmeira: 24, rochaP: 42 });
    expect(espalharMundo([], 2).porIlha).toEqual(porIlha);
  });

  it('a vegetação da folha 1 não muda com a ilha nova na lista', () => {
    const com = espalharMundo();
    definirIlhasExtras([]);
    expect(espalharMundo()).toEqual(com);
  });

  it('as 100 estrelas não entram na cena', () => {
    const [c1, c2] = [new THREE.Scene(), new THREE.Scene()];
    criarEfeitos(c1);
    criarEfeitos(c2, { folha: 2 });
    expect(c1.getObjectByName('estrelas-do-ceu')).toBeTruthy();
    expect(c2.getObjectByName('estrelas-do-ceu')).toBeUndefined();
    expect(c1.children.length - c2.children.length).toBe(1);
  });

  it('os objetos vazios têm os métodos que o tela.js chama', () => {
    const tela = ler(`${JOGO}tela.js`);
    for (const [nome, obj] of [
      ['lugares', vazia.lugaresVazios()], ['bichos', vazia.bichosVazios()],
      ['amigosCena', vazia.amigosVazios()], ['segredosCena', vazia.segredosVazios()],
    ]) {
      const usados = new Set([...tela.matchAll(new RegExp(`\\b${nome}\\??\\.(?!js)(\\w+)`, 'g'))].map(m => m[1]));
      for (const metodo of usados) expect(obj, `${nome}.${metodo}`).toHaveProperty(metodo);
    }
    expect(vazia.bichosVazios().atualizar()).toEqual({});
  });
});

describe('obstáculos e capim por folha', () => {
  it('cada folha tem a sua lista, e as árvores da ilha nova seguram o dragão', () => {
    const daFolha2 = criarObstaculos(2);
    expect(daFolha2.length).toBe(65 + 45 + 24 + 42 + 5 + 2 + 75 + 1); // +1 farol do Buraco Azul
    expect(daFolha2.every(o => folhaDe(o.x) === 2)).toBe(true);
    expect(criarObstaculos().every(o => folhaDe(o.x) === 1)).toBe(true);
    const arvore = daFolha2.find(o => o.tipo === 'arvoreF2');
    expect(obstaculosPerto(arvore.x, arvore.z)).toContainEqual(arvore);
    expect(estaProibidoNaRelva(arvore.x, arvore.z, arvore.y)).toBe(true);
    // perguntar de uma folha não apaga a outra
    expect(obstaculosPerto(0, 250).length + obstaculosPerto(arvore.x, arvore.z).length).toBeGreaterThan(0);
  });
});

describe('o jogo na folha 2', () => {
  const mundo = posicao => criarFixtureAlem({ alem: criarAlem('acampamento'), posicao });

  it('em x = 820 o mapa da folha 1 não é explorado', () => {
    const estado = mundo({ x: 820, y: 30, z: 0, modo: 'voo', direcao: 90, velocidade: 20 });
    const mapa = 'A'.repeat(estado.mapa?.length ?? 0) || null;
    const r = passo({ ...estado, mapa }, {}, 0.1);
    expect(r.estado.mapa).toBe(mapa);
    expect(folhaDe(r.estado.posicao.x)).toBe(2);
  });

  it('quem anda com a história e responde à tecla E é o pedaço novo; sem ele, nada', () => {
    const estado = mundo(naPraia);
    definirAlem(null);
    expect(acaoPerto(estado)).toBeNull();
    expect(() => passo(estado, {}, 0.1)).not.toThrow();
    definirAlem({
      ...pedacoAlem,
      acaoPerto: () => ({ tipo: 'fogueira', rotulo: 'E: dormir' }),
      atualizar: e => ({ estado: { ...e, marca: 1 }, eventos: [{ tipo: 'teste' }] }),
    });
    expect(acaoPerto(estado)).toEqual({ tipo: 'fogueira', rotulo: 'E: dormir' });
    const r = passo(estado, {}, 0.1);
    expect(r.estado.marca).toBe(1);
    expect(r.eventos).toContainEqual({ tipo: 'teste' });
  });

  it('na folha 1 o pedaço novo não é chamado', () => {
    let chamadas = 0;
    const conta = () => { chamadas += 1; return null; };
    definirAlem({ ...pedacoAlem, acaoPerto: conta, atualizar: conta });
    const estado = criarFixtureAlem({ alem: criarAlem('passagem') });
    acaoPerto(estado);
    passo(estado, {}, 0.1);
    expect(chamadas).toBe(0);
  });

  it('antes do dia marcado, a névoa não abre sozinha', () => {
    let estado = criarFixtureAlem({ alem: null });
    estado = { ...estado, alem: { ...estado.alem, diaAbre: 52 } };
    for (let i = 0; i < 400; i += 1) ({ estado } = passo(estado, {}, 1));
    expect(estado.alem.aberta).toBe(false);
  });
});

describe('carregar na folha 2', () => {
  const texto = (alem, posicao) => serializar(criarFixtureAlem({ alem, posicao }));

  it('a ilha nova entra na lista só de quem está lá', () => {
    expect(carregar(texto(criarAlem('mesa'), naPraia)).ok).toBe(true);
    expect(ilhasExtras().some(i => i.id === 'pegadas')).toBe(true);
    carregar(texto(criarAlem('passagem'), {}));
    expect(ilhasExtras().some(i => i.id === 'pegadas')).toBe(false);
    carregar(texto(null, naPraia));
    expect(ilhasExtras().some(i => i.id === 'pegadas')).toBe(false);
  });

  it('conferir uma cópia não mexe nas ilhas do mundo aberto', () => {
    const copia = texto(criarAlem('passagem'), {}); // o apoio dos testes também põe a Ilha Misteriosa na lista
    definirIlhasExtras([ilhaDasPegadas()]);
    const antes = ilhasExtras();
    carregar(copia, { aplicarIlhas: false });
    expect(ilhasExtras()).toEqual(antes);
  });

  it('V13: sem o pedaço, ela acorda no Ninho, com tudo o mais guardado', () => {
    definirAlem(null);
    const { estado } = carregar(texto(criarAlem('mesa', { mesa: ['passagem'] }), naPraia));
    expect(folhaDe(estado.posicao.x)).toBe(2); // o salvo continua dizendo onde ela está
    const acordada = acordarNoNinho(estado);
    expect(folhaDe(acordada.posicao.x)).toBe(1);
    expect({ ...acordada, posicao: null }).toEqual({ ...estado, posicao: null });
  });
});

describe('?passo=n1.*', () => {
  it.each([
    ['chamado', 1, 'chamado', 'chao'], ['passagem', 1, 'passagem', 'voo'], ['chegada', 2, 'acampamento', 'voo'],
    ['acampamento', 2, 'acampamento', 'chao'], ['mesa', 2, 'mesa', 'chao'], ['pegadas', 2, 'pegadas', 'voo'],
  ])('%s: folha %i, etapa %s', (nome, folha, etapa, modo) => {
    definirIlhasExtras([]);
    const e = aplicarPassoDoAlem(criarFixtureAlem({ alem: null }), nome);
    expect(folhaDe(e.posicao.x)).toBe(folha);
    expect(e.alem).toMatchObject({ aberta: true, etapa });
    expect(e.posicao.modo).toBe(modo);
    expect(ilhasExtras().some(i => i.id === 'pegadas')).toBe(folha === 2);
    if (folha === 2 && modo === 'chao') expect(e.posicao.y).toBeCloseTo(3, 0);
  });

  it('chegada sem o pedaço (V13): abre no Ninho, com a névoa fechada', () => {
    definirAlem(null);
    const e = aplicarPassoDoAlem(criarFixtureAlem({ alem: null }), 'chegada');
    expect(folhaDe(e.posicao.x)).toBe(1);
    expect(e.alem.aberta).toBe(false);
  });
});
