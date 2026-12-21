import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { obstaculosDoVale } from '../rael/vale-dos-dinos/andar.js';
import { avancarAjuda, criarEstadoAjuda, pedirAjuda } from '../rael/vale-dos-dinos/ajuda.js';
import { amostrarPegadas, calcularCaminho, criarGradeCaminho } from '../rael/vale-dos-dinos/caminho.js';
import { escolherLadoDaViagem } from '../rael/vale-dos-dinos/cena/camera.js';
import { OBSTACULOS_MISSOES } from '../rael/vale-dos-dinos/cena/missoes-3d.js';
import { estrelasDisponiveis } from '../rael/vale-dos-dinos/dados.js';
import * as V from '../rael/vale-dos-dinos/vale.js';
import { FALAS_LIVRES, FALAS_MISSOES, FALAS_OUTRO_DINO, fraseDaAjuda } from '../rael/vale-dos-dinos/falas.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PASTA_JOGO = resolve(RAIZ, 'rael/vale-dos-dinos');

function listarJs(pasta) {
  const arquivos = [];
  for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
    const caminho = join(pasta, entrada.name);
    if (entrada.isDirectory()) arquivos.push(...listarJs(caminho));
    else if (entrada.name.endsWith('.js')) arquivos.push(caminho);
  }
  return arquivos;
}

const contarPalavras = (texto) => texto.trim().split(/\s+/).filter(Boolean).length;

describe('Vale dos Dinos — Etapa 1C: ajuda, falas, A* e regra do silêncio', () => {
  it('todas as frases têm até 12 palavras e não são vazias', () => {
    const todas = [];
    for (const [id, m] of Object.entries(FALAS_MISSOES)) {
      todas.push([`${id}.oQue`, m.oQue], [`${id}.como`, m.como]);
    }
    for (const [id, f] of Object.entries(FALAS_LIVRES)) todas.push([`livre.${id}`, f]);
    for (const [id, f] of Object.entries(FALAS_OUTRO_DINO)) todas.push([`outro.${id}`, f]);

    expect(Object.keys(FALAS_MISSOES)).toHaveLength(12);
    for (const [nome, texto] of todas) {
      const n = contarPalavras(texto);
      expect(n, `${nome}: "${texto}"`).toBeGreaterThan(0);
      expect(n, `${nome}: "${texto}" tem ${n} palavras`).toBeLessThanOrEqual(12);
    }
    expect(fraseDaAjuda({ tipo: 'missao', missaoId: 'm1' }, 3)).toBe('Olha ali!');
  });

  it('máquina da ajuda segue toda a tabela 3.1', () => {
    const est = criarEstadoAjuda();
    const alvo1 = { tipo: 'missao', missaoId: 'm1', chave: 'm:m1:item:0', x: 10, z: 10 };

    // 1º aperto
    const r1 = pedirAjuda(est, { alvo: alvo1, agora: 1 });
    expect(r1.nivel).toBe(1);
    expect(r1.mostrar).toEqual(['pegadas']);
    expect(r1.fala).toBe(FALAS_MISSOES.m1.oQue);

    // Debounce < 0,4 s ignorado
    expect(pedirAjuda(est, { alvo: alvo1, agora: 1.2 }).ignorado).toBe(true);

    // Enter falando cala sem mudar nível
    est.falando = true;
    const calar = pedirAjuda(est, { alvo: alvo1, agora: 2 });
    expect(calar.calar).toBe(true);
    expect(est.nivel).toBe(1);
    expect(est.falando).toBe(false);

    // 2º aperto
    const r2 = pedirAjuda(est, { alvo: alvo1, agora: 3 });
    expect(r2.nivel).toBe(2);
    expect(r2.mostrar).toEqual(['pegadas', 'facho']);
    expect(r2.fala).toBe(FALAS_MISSOES.m1.como);

    // 3º aperto e repetição no 3
    const r3 = pedirAjuda(est, { alvo: alvo1, agora: 4 });
    expect(r3.nivel).toBe(3);
    expect(r3.mostrar).toEqual(['pegadas', 'facho', 'camera']);
    expect(r3.fala).toBe('Olha ali!');
    expect(pedirAjuda(est, { alvo: alvo1, agora: 5 }).nivel).toBe(3);

    // Após 40 s volta ao nível 0 -> próximo é 1
    expect(pedirAjuda(est, { alvo: alvo1, agora: 46 }).nivel).toBe(1);

    // Alvo novo volta ao nível 0 -> próximo é 1
    const alvo2 = { tipo: 'missao', missaoId: 'm1', chave: 'm:m1:item:1', x: -10, z: 10 };
    expect(pedirAjuda(est, { alvo: alvo2, agora: 47 }).nivel).toBe(1);

    // Avanço zera nível e tempo sem avançar
    expect(avancarAjuda(est, { dt: 0, avancou: true, agora: 48 }).chamar).toBe(false);
    expect(est.nivel).toBe(0);
    expect(est.semAvancar).toBe(0);

    // 40 s sem avançar chama uma vez; não repete antes de 60 s
    expect(avancarAjuda(est, { dt: 39, agora: 87 }).chamar).toBe(false);
    expect(avancarAjuda(est, { dt: 1.5, agora: 88.5 }).chamar).toBe(true);
    expect(avancarAjuda(est, { dt: 40, agora: 128.5 }).chamar).toBe(false);
    expect(avancarAjuda(est, { dt: 25, agora: 153.5 }).chamar).toBe(true);
  });

  it('regra do silêncio: só ajuda.js importa shared/fala.js e só fala em acionar()', () => {
    const arquivos = listarJs(PASTA_JOGO);
    for (const arquivo of arquivos) {
      const conteudo = readFileSync(arquivo, 'utf8');
      if (arquivo === resolve(PASTA_JOGO, 'ajuda.js')) {
        expect(conteudo).toMatch(/shared\/fala\.js/);
        const chamadasFalar = [...conteudo.matchAll(/\bfalar\(/g)];
        expect(chamadasFalar).toHaveLength(1);
        const idxAcionar = conteudo.indexOf('function acionar(');
        expect(idxAcionar).toBeGreaterThan(-1);
        expect(chamadasFalar[0].index).toBeGreaterThan(idxAcionar);
      } else {
        expect(conteudo, arquivo).not.toMatch(/shared\/fala\.js/);
        expect(conteudo, arquivo).not.toContain('speechSynthesis');
      }
    }
  });

  it('caminho A* evita água e obstáculos, devolve <= 24 pegadas e roda em < 8 ms', () => {
    const obs = obstaculosDoVale();
    const grade = criarGradeCaminho(obs, { podeAgua: false });
    const pares = [
      [{ x: 0, z: 34 }, { x: 22, z: 18 }],
      [{ x: 0, z: 6 }, { x: -62, z: -4 }],
      [{ x: -40, z: 58 }, { x: 40, z: 60 }],
      [{ x: 0, z: 34 }, { x: 0, z: -38 }],
    ];

    for (const [de, para] of pares) {
      const t0 = performance.now();
      const pts = calcularCaminho(grade, de, para);
      const dt = performance.now() - t0;
      expect(pts.length).toBeGreaterThanOrEqual(2);
      expect(dt).toBeLessThan(8);
      const pegadas = amostrarPegadas(pts);
      expect(pegadas.length).toBeGreaterThan(0);
      expect(pegadas.length).toBeLessThanOrEqual(24);
    }

    // Sem grade / bloqueado faz fallback para linha reta
    expect(calcularCaminho(null, { x: 0, z: 0 }, { x: 10, z: 10 })).toEqual([
      { x: 0, z: 0 },
      { x: 10, z: 10 },
    ]);
  });

  it('“Olha ali!”: a câmera acha um lado sem árvore nem pedra na frente do alvo', () => {
    const obs = [...obstaculosDoVale(), ...OBSTACULOS_MISSOES];
    const alvos = [...['m1-mae', 'm2-filhote', 'm3-mae', 'm1-ovo-1', 'm1-ovo-2', 'm1-ovo-3', 'm3-filhote-1', 'm3-filhote-2', 'm3-filhote-3', 'm3-filhote-4'].map(i => V.PONTO_POR_ID[i]), ...estrelasDisponiveis(1)];
    const tapados = alvos.filter(a => escolherLadoDaViagem(a, V.LARGADA, obs).tapa > 0.35);
    expect(tapados.map(a => a.id)).toEqual([]);
  });
});
