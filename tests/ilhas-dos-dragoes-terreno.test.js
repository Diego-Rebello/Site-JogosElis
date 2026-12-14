import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { COR_CHAO, ILHAS, alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import { alturaDaMalha } from '../Games/ilhas-dos-dragoes/cena/rios.js';
import {
  dadosDoPedaco, gradeDoPedaco, hexParaLinear,
} from '../Games/ilhas-dos-dragoes/cena/terreno-dados.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const ARQUIVOS_PUROS = [
  'Games/ilhas-dos-dragoes/mundo.js',
  'Games/ilhas-dos-dragoes/cena/terreno-dados.js',
  'Games/ilhas-dos-dragoes/espalhamento.js',
  'Games/ilhas-dos-dragoes/obstaculos.js',
  'Games/ilhas-dos-dragoes/voo.js',
  'Games/ilhas-dos-dragoes/jogo.js',
  'Games/ilhas-dos-dragoes/falas.js',
  'Games/ilhas-dos-dragoes/dados.js',
  'Games/ilhas-dos-dragoes/caderno.js',
  'Games/ilhas-dos-dragoes/mapa.js',
  'Games/ilhas-dos-dragoes/pistas.js',
  'Games/ilhas-dos-dragoes/tempo.js',
  'Games/ilhas-dos-dragoes/salvar.js',
  'Games/ilhas-dos-dragoes/chaves.js',
  'Games/ilhas-dos-dragoes/bichos.js',
  'Games/ilhas-dos-dragoes/estrelas.js',
  'Games/ilhas-dos-dragoes/amigos.js',
  'Games/ilhas-dos-dragoes/poderes.js',
  'Games/ilhas-dos-dragoes/segredos.js',
  'Games/ilhas-dos-dragoes/qualidade.js',
];

describe('Ilhas dos Dragões — terreno-dados.js e módulos puros (Etapa A1, seções 2.1 e 2.4)', () => {
  it('gera 25×25×2 triângulos de topo mais a saia em um pedaço de terra com passo 4 m', () => {
    const ninho = ILHAS.find(i => i.id === 'ninho');
    const x0 = Math.floor(ninho.x / 100) * 100;
    const z0 = Math.floor(ninho.z / 100) * 100;
    const dados = dadosDoPedaco(x0, z0, 4);
    expect(dados).not.toBeNull();
    expect(dados.triangulosTopo).toBe(25 * 25 * 2);
    expect(dados.triangulosSaia).toBe(25 * 4 * 2);
    expect(dados.indices.length).toBe((dados.triangulosTopo + dados.triangulosSaia) * 3);
    expect(Math.max(...dados.indices)).toBe(dados.posicoes.length / 3 - 1);
    expect(dados.cores.length).toBe(dados.posicoes.length);
    expect(dados.normais.length).toBe(dados.posicoes.length);
  });

  it('desenha o topo virado para cima e nunca acima de alturaDaMalha (rios e marcas não afundam)', () => {
    const { posicoes: p, indices: ix, triangulosTopo } = dadosDoPedaco(0, 200, 4);
    for (let t = 0; t < triangulosTopo; t += 1) {
      const [a, b, c] = [ix[t * 3] * 3, ix[t * 3 + 1] * 3, ix[t * 3 + 2] * 3];
      const giro = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]);
      expect(giro).toBeGreaterThan(0);
      const [x, z] = [(p[a] + p[b] + p[c]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3];
      const sobra = alturaDaMalha(alturaDoTerreno, x, z) - (p[a + 1] + p[b + 1] + p[c + 1]) / 3;
      expect(sobra).toBeGreaterThan(-1e-3);
      expect(sobra).toBeLessThan(1);
    }
  });

  it('dá a mesma luz e a mesma cor nos pontos divididos por vizinhos, em qualquer nível de detalhe', () => {
    const naDivisa = (dados) => {
      const mapa = new Map();
      for (let k = 0; k < 3 * Math.sqrt(dados.triangulosTopo / 2 + 1) ** 2; k += 3) {
        if (dados.posicoes[k] !== 0) continue;
        const z = dados.posicoes[k + 2];
        if (mapa.has(z)) continue; // a saia repete o ponto
        mapa.set(z, [...dados.normais.slice(k, k + 3), ...dados.cores.slice(k, k + 3)]);
      }
      return mapa;
    };
    for (const [passoA, passoB] of [[4, 4], [4, 8], [8, 16], [16, 16]]) {
      const a = naDivisa(dadosDoPedaco(-100, 200, passoA));
      const b = naDivisa(dadosDoPedaco(0, 200, passoB));
      let iguais = 0;
      for (const [z, va] of a) {
        const vb = b.get(z);
        if (!vb) continue;
        va.forEach((v, i) => expect(v).toBeCloseTo(vb[i], 4));
        iguais += 1;
      }
      expect(iguais).toBeGreaterThan(5);
    }
  });

  it('devolve null para pedaço de mar fundo', () => {
    expect(dadosDoPedaco(-800, 700, 4)).toBeNull();
  });

  it('converte hex sRGB para linear exatamente como THREE.Color.setHex em 50 cores', () => {
    const amostras = [
      ...Object.values(COR_CHAO),
      0x2c77a8, 0x000000, 0xffffff, 0xff0000, 0x00ff00, 0x0000ff,
      0x3fb7b0, 0xffe6b0, 0xff8f7e, 0xe8504a, 0x23405a, 0xfffaf0,
      0x123456, 0xabcdef, 0x778899, 0x102030, 0xfe7a19, 0x45b29d,
      0x8855cc, 0x33aa44, 0xddaa22, 0x991144, 0x5577ff, 0x0a0b0c,
      0x4f9fea, 0xcdebff, 0xffd2a8, 0x081433, 0x1f3768, 0x3bb3d3,
      0x6a8fd8, 0x1d4f84,
    ].slice(0, 50);
    expect(amostras).toHaveLength(50);

    const cor = new THREE.Color();
    for (const hex of amostras) {
      cor.setHex(hex);
      const [r, g, b] = hexParaLinear(hex);
      expect(r).toBeCloseTo(cor.r, 5);
      expect(g).toBeCloseTo(cor.g, 5);
      expect(b).toBeCloseTo(cor.b, 5);
    }
  });

  it('mantém a mesma altura nas bordas compartilhadas entre passos 4 e 8 a cada 8 m', () => {
    const offs4 = gradeDoPedaco(4);
    const offs8 = gradeDoPedaco(8);
    expect(offs4.at(-1)).toBe(100);
    expect(offs8.at(-1)).toBe(100);

    // Todos os pontos da grade de passo 8 existem na grade de passo 4
    for (const o of offs8) {
      expect(offs4).toContain(o);
    }

    const x0 = -100;
    const z0 = 200;
    const d4 = dadosDoPedaco(x0, z0, 4);
    const d8 = dadosDoPedaco(x0, z0, 8);
    expect(d4).not.toBeNull();
    expect(d8).not.toBeNull();

    // Altura em cada vértice de borda do passo 8 bate com o passo 4 e com alturaDoTerreno
    const bordas = (dados) => {
      const mapa = new Map();
      for (let k = 0; k < dados.posicoes.length; k += 3) {
        const vx = dados.posicoes[k];
        const vy = dados.posicoes[k + 1];
        const vz = dados.posicoes[k + 2];
        const hReal = alturaDoTerreno(vx, vz);
        expect(Math.abs(vy - hReal) < 1e-4 || Math.abs(vy - (hReal - 3)) < 1e-4).toBe(true);
        if (Math.abs(vy - hReal) < 1e-4 && (vx === x0 || vx === x0 + 100 || vz === z0 || vz === z0 + 100)) {
          mapa.set(`${vx},${vz}`, vy);
        }
      }
      return mapa;
    };
    const b4 = bordas(d4);
    const b8 = bordas(d8);
    expect(b8.size).toBeGreaterThan(20);
    for (const [chave, y8] of b8.entries()) {
      expect(b4.get(chave)).toBeCloseTo(y8, 4);
    }
  });

  it('cumpre a regra dos módulos puros (seção 2.1): sem three, DOM nem localStorage', () => {
    for (const rel of ARQUIVOS_PUROS) {
      const texto = readFileSync(resolve(RAIZ, rel), 'utf8');
      expect(texto, `${rel} não pode importar three`).not.toMatch(/from\s+['"]three/);
      expect(texto, `${rel} não pode usar document.`).not.toMatch(/\bdocument\./);
      expect(texto, `${rel} não pode usar window.`).not.toMatch(/\bwindow\./);
      expect(texto, `${rel} não pode usar localStorage`).not.toMatch(/\blocalStorage\b/);
    }
  });
});
