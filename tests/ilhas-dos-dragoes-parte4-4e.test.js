// Parte 4, Etapa 4E: a casa da folha — “A água que sai limpa”.
import { afterEach, describe, expect, it } from 'vitest';
import { TAMANHO_DOS_DADOS_DA_CASA } from '../Games/ilhas-dos-dragoes/casas-base.js';
import {
  DICAS_CONTA_FOLHA, DICAS_ORDEM_FOLHA, FALAS_FOLHA, ORDEM_LIMPA, RAMPAS, TEMPO_DA_CHUVA, TOTAL_CANTEIROS,
  avancarChuva, canteirosPiscando, clarezaDaAgua, contarPlantados, dicaDaFolha, etapasDaFolha, fazerChover,
  guardarBrinquedoFolha, lerBrinquedoFolha, plantarCanteiro, porPoteNaOrdem, recomecarOrdemFolha, responderContaFolha,
  tomDaAgua,
} from '../Games/ilhas-dos-dragoes/casa-folha.js';
import { CASAS, CASAS_PRONTAS, PECAS, pontoDaCasa } from '../Games/ilhas-dos-dragoes/casas-lugares.js';
import {
  atualizarCasas, comecarPedido, concluirBrinquedo, concluirCrescer, guardarDados, paredePronta, passoDaCasa, pedidoEsperando,
} from '../Games/ilhas-dos-dragoes/casas-passos.js';
import { localDoCanteiro } from '../Games/ilhas-dos-dragoes/cena/pecas-casas-b.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarObstaculos } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarFixtureCasa } from './apoio/ilhas-parte4.js';

const NIVEIS = ['passeio', 'aventura', 'desafio'];
const novo = nivel => lerBrinquedoFolha({}, nivel);
const aposChuva = (nivel) => {
  let b = fazerChover(novo(nivel));
  for (let i = 0; i < 40 && b.fase === 'chovendo'; i += 1) b = avancarChuva(b, 0.2);
  return b;
};
const aposOrdem = (nivel) => {
  let b = aposChuva(nivel);
  for (const id of ORDEM_LIMPA) b = porPoteNaOrdem(b, id, nivel);
  return b;
};

afterEach(() => definirIlhasExtras([]));

describe('4E — as três rampas e a água mais clara', () => {
  it('as rampas vão da mais limpa à mais suja: plantas, folhas, pelada', () => {
    expect(RAMPAS.map(r => r.id)).toEqual(['pelada', 'folhas', 'plantas']);
    expect(ORDEM_LIMPA).toEqual(['plantas', 'folhas', 'pelada']);
    const b = aposChuva('desafio');
    expect(b.fase).toBe('ordem');
    expect(b.t).toBe(TEMPO_DA_CHUVA);
  });

  it('quanto mais plantado, mais clara a água, sempre (de 0 a 20)', () => {
    for (let i = 0; i < TOTAL_CANTEIROS; i += 1) {
      expect(clarezaDaAgua(i + 1)).toBeGreaterThan(clarezaDaAgua(i));
    }
    expect(tomDaAgua(0).id).toBe('barrenta');
    expect(tomDaAgua(2).id).toBe('turva');
    expect(tomDaAgua(5).id).toBe('clareando');
    expect(tomDaAgua(10).id).toBe('limpa');
    expect(tomDaAgua(20).id).toBe('limpa');
  });

  it('décima, quarta e metade de 20 dão 2, 5 e 10', () => {
    expect(etapasDaFolha('passeio').map(e => e.meta)).toEqual([10]);
    expect(etapasDaFolha('aventura').map(e => e.meta)).toEqual([5, 10]);
    expect(etapasDaFolha('desafio').map(e => e.meta)).toEqual([2, 5, 10]);
  });
});

describe('4E — ordenação, contas e plantar a mais', () => {
  it('engano na ordem dá dica sem repetir e não desmancha o que já foi posto', () => {
    let b = aposChuva('aventura');
    let anterior = '';
    for (let i = 0; i < 6; i += 1) {
      b = porPoteNaOrdem(b, i % 2 ? 'pelada' : 'folhas', 'aventura');
      const d = dicaDaFolha(b, 'aventura');
      expect(DICAS_ORDEM_FOLHA).toContain(d);
      expect(d).not.toBe(anterior);
      anterior = d;
    }
    b = porPoteNaOrdem(b, 'plantas', 'aventura');
    expect(b.postas).toBe(1);
    expect(recomecarOrdemFolha(b).postas).toBe(0);
    expect(porPoteNaOrdem(porPoteNaOrdem(b, 'folhas', 'aventura'), 'pelada', 'aventura').fase).toBe('conta');
  });

  it.each(NIVEIS)('%s: plantar a mais não trava e conclui o jardim', (nivel) => {
    let b = aposOrdem(nivel);
    if (nivel === 'passeio') expect(canteirosPiscando(b, nivel)).toHaveLength(10);
    if (b.fase === 'conta') {
      const meta = etapasDaFolha(nivel)[0].meta;
      let ant = '';
      for (const errado of [1, 3, 7, 11, 20]) {
        if (errado === meta) continue;
        b = responderContaFolha(b, String(errado), nivel);
        const d = dicaDaFolha(b, nivel);
        expect(d).toBeTruthy();
        expect(d).not.toBe(ant);
        ant = d;
      }
      b = responderContaFolha(b, String(meta), nivel);
    }
    expect(b.fase).toBe('plantar');
    // Simula plantar além da meta em todos os passos (até encher todos os 20 canteiros).
    let proximoIdx = 0;
    for (let guard = 0; guard < 40 && b.fase !== 'fim'; guard += 1) {
      if (b.fase === 'conta') {
        const meta = etapasDaFolha(nivel)[b.passo].meta;
        b = responderContaFolha(b, String(meta), nivel);
      } else {
        b = plantarCanteiro(b, proximoIdx, nivel);
        proximoIdx = (proximoIdx + 1) % TOTAL_CANTEIROS;
      }
    }
    expect(b.fase).toBe('fim');
    expect(contarPlantados(b.mascara)).toBeGreaterThanOrEqual(10);
    // Mesmo depois de 'fim', plantar outro canteiro vazio nunca trava.
    const extra = plantarCanteiro(b, 19, nivel);
    expect(extra.fase).toBe('fim');
  });

  it('nenhum texto do 5.º ano nem "errado" nas falas e dicas da folha', () => {
    const textos = [
      ...Object.values(FALAS_FOLHA),
      ...DICAS_ORDEM_FOLHA,
      ...Object.values(DICAS_CONTA_FOLHA).flat(),
    ];
    for (const t of textos) {
      expect(t).not.toMatch(/%|por cento|volume|45\s*°|\berrad|\berrou|não é/i);
    }
  });
});

describe('4E — salvar no meio e floresta intacta', () => {
  it('recarregar com 7 mudas plantadas volta igual e cabe em 180 bytes', () => {
    let b = aposOrdem('desafio');
    b = responderContaFolha(b, '2', 'desafio');
    b = plantarCanteiro(b, 0, 'desafio');
    b = plantarCanteiro(b, 1, 'desafio');
    b = responderContaFolha(b, '5', 'desafio');
    for (const i of [2, 3, 4]) b = plantarCanteiro(b, i, 'desafio');
    b = responderContaFolha(b, '10', 'desafio');
    b = plantarCanteiro(b, 5, 'desafio');
    b = plantarCanteiro(b, 6, 'desafio');
    expect(contarPlantados(b.mascara)).toBe(7);

    const dados = guardarBrinquedoFolha(b);
    expect(JSON.stringify(dados).length).toBeLessThanOrEqual(TAMANHO_DOS_DADOS_DA_CASA);
    const e = guardarDados(criarFixtureCasa('folha', 'brinquedo', { nivel: 'desafio' }), 'folha', dados);
    const volta = carregar(serializar(e)).estado;
    expect(lerBrinquedoFolha(volta.casas.casa.folha.dados, 'desafio')).toEqual(b);

    const fim = concluirBrinquedo(volta, 'folha');
    expect(paredePronta(fim.estado, 'folha')).toBe(true);
    expect(fim.estado.caderno['terra-coberta']).toBeTruthy();
  });

  it('a casa da folha e os 20 canteiros não colidem com nenhuma árvore da floresta', () => {
    expect(CASAS_PRONTAS).toContain('folha');
    const obs = criarObstaculos(1);
    // Base da casa acima do relevo
    let maxBase = -Infinity;
    for (let r = 0; r <= CASAS.folha.raio; r += 0.5) {
      for (let a = 0; a < 360; a += 15) {
        maxBase = Math.max(maxBase, alturaDoTerreno(CASAS.folha.x + Math.cos(a * Math.PI / 180) * r, CASAS.folha.z + Math.sin(a * Math.PI / 180) * r));
      }
    }
    expect(CASAS.folha.piso).toBeGreaterThanOrEqual(maxBase);
    // Nenhum dos 20 canteiros encosta em árvore/obstáculo
    for (let i = 0; i < TOTAL_CANTEIROS; i += 1) {
      const loc = localDoCanteiro(i);
      const p = pontoDaCasa('folha', loc.x, loc.z);
      const menor = Math.min(...obs.map(o => Math.hypot(o.x - p.x, o.z - p.z) - (o.raio ?? o.r ?? 0)));
      expect(menor).toBeGreaterThan(2.5);
      // Nem por baixo da base da casa e dos degraus.
      expect(Math.hypot(loc.x, loc.z)).toBeGreaterThan(CASAS.folha.raio + 1);
    }
    expect(Math.hypot(PECAS.folha.rampas.x, PECAS.folha.rampas.z)).toBeLessThan(CASAS.folha.raio);
  });

  it('as mudas plantadas ficam no jardim depois da conta, até ele crescer', () => {
    const dados = { f: 'plantar', t: TEMPO_DA_CHUVA, p: 3, e: 2, m: 0b1111111111, g: 0 };
    let s = concluirBrinquedo(criarFixtureCasa('folha', 'brinquedo', {
      dados, luzes: ['brasa'], relogio: { hora: 9 }, posicao: { x: CASAS.folha.x, y: CASAS.folha.piso, z: CASAS.folha.z, modo: 'chao' },
    }), 'folha').estado;
    expect(s.casas.casa.folha.dados.m).toBe(dados.m);
    const alvo = pedidoEsperando(s);
    s = comecarPedido({ ...s, posicao: { ...s.posicao, x: alvo.x, y: alvo.y, z: alvo.z } }).estado;
    for (let i = 0; i < 400 && s.casaPedido; i += 1) s = atualizarCasas(s, 0.05).estado;
    expect(passoDaCasa(s, 'folha')).toBe('luz');
    expect(s.casas.casa.folha.dados.m).toBe(dados.m);
    expect(concluirCrescer(s, 'folha').estado.casas.casa.folha.dados).toEqual({});
  });
});
