// Teste de ouro da folha 1 (Etapa N0A do PLANO-J16-ALEM-DA-NEVOA-FASE-0-E-1.md): o chão, os quadrados
// do mapa e o voo do jogo de antes do “Além da névoa”. NÃO REGRAVAR a fixture: se falhar, o jogo mudou.
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { centroDoQuadrado, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { decodificar, ligarMundo, medirPonto, repetirVoo } from './apoio/ilhas-folha-1.js';

const ouro = JSON.parse(readFileSync(new URL('./fixtures/ilhas-folha-1-ouro.json', import.meta.url), 'utf8'));

describe('Ilhas dos Dragões — ouro da folha 1 (Etapa N0A)', () => {
  afterAll(() => definirIlhasExtras([]));

  it('a fixture tem 400 pontos, os 64 centros, e um voo de 2.000 passos que chega à beira leste', () => {
    expect(ouro.pontos).toHaveLength(400);
    expect(Object.keys(ouro.centros)).toHaveLength(64);
    expect(decodificar(ouro.voos['vai-e-volta'].teclas)).toHaveLength(2000);
    const { posicoes, passosNoVento } = ouro.voos['vai-e-volta'].sem;
    expect(Math.max(...posicoes.map(p => p[0]))).toBeGreaterThan(775);
    expect(passosNoVento).toBeGreaterThan(100);
    expect(new Set(posicoes.map(p => p[5]))).toEqual(new Set(['chao', 'voo', 'mergulho']));
  });

  it.each(['sem', 'com'])('a altura do chão e o quadrado dos 400 pontos (%s a Ilha Misteriosa)', (qual) => {
    ligarMundo(qual);
    const atual = ouro.pontos.map(({ x, z }) => ({ x, z, ...medirPonto([x, z]) }));
    expect(atual).toEqual(ouro.pontos.map(p => ({ x: p.x, z: p.z, altura: p[qual], quadrado: p.quadrado })));
  });

  it('o centro dos 64 quadrados, de A1 a H8', () => {
    const atual = Object.fromEntries(Object.keys(ouro.centros).map((q) => {
      const c = centroDoQuadrado(q);
      return [q, [c.x, c.z]];
    }));
    expect(atual).toEqual(ouro.centros);
  });

  it.each(
    Object.keys(ouro.voos).flatMap(nome => ['sem', 'com'].map(qual => [nome, qual])),
  )('o voo gravado “%s” (%s a Ilha Misteriosa) passa pelos mesmos lugares', (nome, qual) => {
    ligarMundo(qual);
    expect(repetirVoo(ouro.voos[nome])).toEqual(ouro.voos[nome][qual]);
  });
});
