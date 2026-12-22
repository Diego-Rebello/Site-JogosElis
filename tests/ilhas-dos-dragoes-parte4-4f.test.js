// Parte 4, Etapa 4F: a casa da água — “O que o mar trouxe”.
import { afterEach, describe, expect, it } from 'vitest';
import { TAMANHO_DOS_DADOS_DA_CASA } from '../Games/ilhas-dos-dragoes/casas-base.js';
import {
  DICAS_GRAFICO_AGUA, DICAS_LATAO_AGUA, FALAS_AGUA, LATOES, OBJETOS_PRAIA, PERGUNTAS_AGUA, TOTAL_OBJETOS_PRAIA,
  contagemDoGrafico, dicaDaAgua, escolherLatao, guardarBrinquedoAgua, lerBrinquedoAgua, perguntaAtualAgua,
  perguntasDaAgua, proximoObjeto, responderGraficoAgua,
} from '../Games/ilhas-dos-dragoes/casa-agua.js';
import { CASAS, CASAS_PRONTAS } from '../Games/ilhas-dos-dragoes/casas-lugares.js';
import { concluirBrinquedo, guardarDados, paredePronta } from '../Games/ilhas-dos-dragoes/casas-passos.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarObstaculos } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarFixtureCasa } from './apoio/ilhas-parte4.js';

const NIVEIS = ['passeio', 'aventura', 'desafio'];
const novo = nivel => lerBrinquedoAgua({}, nivel);
const separarN = (b, n) => {
  let x = b;
  for (let i = 0; i < n; i += 1) {
    const obj = proximoObjeto(x.mascara);
    if (!obj) break;
    x = escolherLatao(x, obj.material);
  }
  return x;
};

afterEach(() => definirIlhasExtras([]));

describe('4F — os 20 objetos na praia e na água rasa', () => {
  it('tem 20 objetos: 10 plástico, 5 metal, 3 papel e 2 vidro', () => {
    expect(OBJETOS_PRAIA).toHaveLength(TOTAL_OBJETOS_PRAIA);
    const total = { plastico: 0, metal: 0, papel: 0, vidro: 0 };
    for (const o of OBJETOS_PRAIA) total[o.material] += 1;
    expect(total).toEqual({ plastico: 10, metal: 5, papel: 3, vidro: 2 });
    expect(LATOES.map(l => [l.id, l.total])).toEqual([['plastico', 10], ['metal', 5], ['papel', 3], ['vidro', 2]]);
  });

  it('nenhum objeto a menos de 2 m de outro nem escondido em pedra; areia seca e água rasa certas', () => {
    expect(CASAS_PRONTAS).toContain('agua');
    const obs = criarObstaculos(1);
    for (let i = 0; i < OBJETOS_PRAIA.length; i += 1) {
      const a = OBJETOS_PRAIA[i];
      for (let j = i + 1; j < OBJETOS_PRAIA.length; j += 1) {
        const b = OBJETOS_PRAIA[j];
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(2);
      }
      const distCasa = Math.hypot(a.x - CASAS.agua.x, a.z - CASAS.agua.z);
      expect(distCasa).toBeGreaterThan(7);
      expect(distCasa).toBeLessThan(35);
      const menorObs = Math.min(...obs.map(o => Math.hypot(o.x - a.x, o.z - a.z) - (o.raio ?? o.r ?? 0)));
      expect(menorObs).toBeGreaterThan(3);
      const h = alturaDoTerreno(a.x, a.z);
      // De 2,8 m para cima já é grama: a frase “estava na areia” precisa ser verdade.
      if (a.onde === 'areia') { expect(h).toBeGreaterThan(0.4); expect(h).toBeLessThan(2.8); } else { expect(h).toBeLessThan(0); expect(h).toBeGreaterThan(-3); }
    }
  });
});

describe('4F — latões, gráfico e perguntas', () => {
  it('latão trocado devolve o objeto com dica sem repetir e não muda a contagem', () => {
    let b = novo('desafio');
    const obj = proximoObjeto(b.mascara);
    const errados = LATOES.map(l => l.id).filter(id => id !== obj.material);
    let ant = '';
    for (let i = 0; i < 6; i += 1) {
      b = escolherLatao(b, errados[i % errados.length]);
      expect(proximoObjeto(b.mascara).id).toBe(obj.id);
      expect(contagemDoGrafico(b.mascara).total).toBe(0);
      const d = dicaDaAgua(b, 'desafio');
      expect(DICAS_LATAO_AGUA).toContain(d);
      expect(d).not.toBe(ant);
      ant = d;
    }
    b = escolherLatao(b, obj.material);
    expect(contagemDoGrafico(b.mascara).total).toBe(1);
    expect(b.enganos).toBe(0);
  });

  it('o gráfico é sempre a contagem de verdade e as partes perguntadas dão 10, 5 e 2', () => {
    let b = novo('desafio');
    for (let i = 1; i <= 20; i += 1) {
      b = separarN(b, 1);
      const g = contagemDoGrafico(b.mascara);
      expect(g.total).toBe(i);
      expect(g.plastico + g.metal + g.papel + g.vidro).toBe(i);
    }
    expect(b.fase).toBe('grafico');
    expect(contagemDoGrafico(b.mascara)).toEqual({ plastico: 10, metal: 5, papel: 3, vidro: 2, total: 20 });
    expect(PERGUNTAS_AGUA.desafio.slice(0, 3).map(q => q.quantos)).toEqual([10, 5, 2]);
  });

  it.each(NIVEIS)('%s: responde todas as perguntas até concluir', (nivel) => {
    let b = separarN(novo(nivel), 20);
    for (const q of perguntasDaAgua(nivel)) {
      expect(perguntaAtualAgua(b, nivel).id).toBe(q.id);
      const antes = b;
      b = responderGraficoAgua(b, q.tipo === 'numero' ? '9' : 'errado', nivel);
      expect(dicaDaAgua(b, nivel)).toBeTruthy();
      b = responderGraficoAgua(antes, q.resposta, nivel);
    }
    expect(b.fase).toBe('fim');
  });

  it('recarregar com 7 separados volta com exatamente 7 e cabe no jogo salvo', () => {
    const b = separarN(novo('desafio'), 7);
    expect(contagemDoGrafico(b.mascara).total).toBe(7);
    const dados = guardarBrinquedoAgua(b);
    expect(JSON.stringify(dados).length).toBeLessThanOrEqual(TAMANHO_DOS_DADOS_DA_CASA);
    const e = guardarDados(criarFixtureCasa('agua', 'brinquedo', { nivel: 'desafio' }), 'agua', dados);
    const volta = carregar(serializar(e)).estado;
    const lido = lerBrinquedoAgua(volta.casas.casa.agua.dados, 'desafio');
    expect(lido).toEqual(b);
    expect(contagemDoGrafico(lido.mascara).total).toBe(7);

    const fim = concluirBrinquedo(volta, 'agua');
    expect(paredePronta(fim.estado, 'agua')).toBe(true);
    expect(fim.estado.caderno['lixo-que-viaja']).toBeTruthy();
  });

  it('nenhuma pergunta entrega o número que ela precisa ler no gráfico', () => {
    for (const q of Object.values(PERGUNTAS_AGUA).flat()) {
      if (q.quantos) expect(q.texto).not.toMatch(new RegExp(`\\b${q.quantos}\\b`));
    }
  });

  it('textos do 4.º ano: sem proibidas, sem "errado", sem bicho ferido', () => {
    const textos = [
      ...Object.values(FALAS_AGUA),
      ...DICAS_LATAO_AGUA,
      ...Object.values(DICAS_GRAFICO_AGUA).flat(),
      ...Object.values(PERGUNTAS_AGUA).flat().map(q => q.texto),
    ];
    for (const t of textos) {
      expect(t).not.toMatch(/%|por cento|volume|45\s*°|\berrad|\berrou|não é|ferid|machucad|culpa/i);
    }
  });
});
