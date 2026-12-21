import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CHAVE_SALVO, apagarVale, zerarSalvo } from '../rael/vale-dos-dinos/chaves.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PASTA_JOGO = resolve(RAIZ, 'rael/vale-dos-dinos');

function listarJs(pasta) {
  const arquivos = [];
  for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
    const caminho = join(pasta, entrada.name);
    if (entrada.isDirectory()) {
      arquivos.push(...listarJs(caminho));
    } else if (entrada.name.endsWith('.js')) {
      arquivos.push(caminho);
    }
  }
  return arquivos;
}

describe('Vale dos Dinos — Etapa 0A: página e esqueleto', () => {
  it('chaves.js usa a chave própria e apaga só o Vale dos Dinos', () => {
    expect(CHAVE_SALVO).toBe('jogos-elis:vale-dos-dinos');

    const dados = new Map([
      [CHAVE_SALVO, '{"versao":1}'],
      ['jogos-elis:descobertas', '{"ok":true}'],
    ]);
    const armazenamento = {
      removeItem(chave) {
        dados.delete(chave);
      },
    };

    expect(apagarVale(null)).toBe(false);
    expect(apagarVale(undefined)).toBe(false);
    expect(apagarVale({ removeItem() { throw new Error('bloqueado'); } })).toBe(false);

    expect(apagarVale(armazenamento)).toBe(true);
    expect(dados.has(CHAVE_SALVO)).toBe(false);
    expect(dados.get('jogos-elis:descobertas')).toBe('{"ok":true}');

    dados.set(CHAVE_SALVO, '{"versao":1}');
    expect(zerarSalvo(armazenamento)).toBe(true);
    expect(dados.has(CHAVE_SALVO)).toBe(false);
  });

  it('tela.js lê parâmetros de inspeção e expõe window.__cena só em DEV', () => {
    const tela = readFileSync(resolve(PASTA_JOGO, 'tela.js'), 'utf8');
    const ocorrenciasSearch = [...tela.matchAll(/location\.search/g)];
    expect(ocorrenciasSearch).toHaveLength(1);

    const idxDev = tela.indexOf('if (import.meta.env.DEV)');
    expect(idxDev).toBeGreaterThan(-1);
    expect(ocorrenciasSearch[0].index).toBeGreaterThan(idxDev);

    const fimDoDev = tela.indexOf('\n}\n', idxDev);
    expect(ocorrenciasSearch[0].index).toBeLessThan(fimDoDev);

    const idxCena = tela.indexOf('window.__cena');
    expect(idxCena).toBeGreaterThan(-1);
    const antes = tela.slice(Math.max(0, idxCena - 80), idxCena);
    expect(antes).toContain('import.meta.env.DEV');

    for (const parametro of ['vista', 'parado', 'medir', 'dino', 'em', 'passo']) {
      expect(tela).toContain(`'${parametro}'`);
    }
  });

  it('regra do silêncio: nenhum arquivo fora de ajuda.js importa shared/fala.js ou usa speechSynthesis', () => {
    const arquivos = listarJs(PASTA_JOGO);
    expect(arquivos.length).toBeGreaterThan(0);

    for (const arquivo of arquivos) {
      if (arquivo === resolve(PASTA_JOGO, 'ajuda.js')) continue;
      const conteudo = readFileSync(arquivo, 'utf8');
      expect(conteudo, `${arquivo} não pode importar shared/fala.js`).not.toMatch(/shared\/fala\.js/);
      expect(conteudo, `${arquivo} não pode usar speechSynthesis`).not.toContain('speechSynthesis');
    }
  });

  it('index.html tem tela sem WebGL com figura e botão de casa, e nenhum texto visível no body', () => {
    const html = readFileSync(resolve(PASTA_JOGO, 'index.html'), 'utf8');
    expect(html).toContain('id="tela-sem-webgl"');
    expect(html).toMatch(/id="tela-sem-webgl"[^>]*hidden/);
    expect(html).toContain('src="/figuras/dinossauro.svg"');
    expect(html).toMatch(/<a[^>]*href="\.\.\/index\.html"[^>]*aria-label=/);

    const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? '';
    const semScriptsESvgs = body
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<svg[\s\S]*?<\/svg>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<[^>]+>/g, '')
      .trim();
    expect(semScriptsESvgs).toBe('');
  });

  it('vite.config.ts registra a entrada, rael/index.html tem o cartão e configuracoes.html tem zerar-vale', () => {
    const viteConfig = readFileSync(resolve(RAIZ, 'vite.config.ts'), 'utf8');
    expect(viteConfig).toContain("'rael-vale-dos-dinos': 'rael/vale-dos-dinos/index.html'");

    const raelIndex = readFileSync(resolve(RAIZ, 'rael/index.html'), 'utf8');
    expect(raelIndex).toContain('vale-dos-dinos/index.html');
    expect(raelIndex).toContain('data-rodadas="vale-dos-dinos"');

    const raelCfg = readFileSync(resolve(RAIZ, 'rael/configuracoes.html'), 'utf8');
    expect(raelCfg).toContain('id="zerar-vale"');
    expect(raelCfg).toContain('apagarVale');
  });
});
