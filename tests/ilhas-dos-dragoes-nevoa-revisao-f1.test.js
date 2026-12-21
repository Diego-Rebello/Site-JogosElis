// Revisão da Fase 1 do “Além da névoa” (Claude, 2026-12-20): o que só aparece jogando.
// O `tela.js` não roda no node (sem DOM nem WebGL). Estes testes leem o texto dele para travar os três
// defeitos que os robôs da Fase 1 não pegaram, porque chamam as funções puras sem passar pela tela.
// O teste de verdade é o piloto com teclas: docs/planos/j16-nevoa-r4/piloto-fase1.mjs.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const TELA = readFileSync(new URL('../Games/ilhas-dos-dragoes/tela.js', import.meta.url), 'utf8');
const TELAS_ALEM = readFileSync(new URL('../Games/ilhas-dos-dragoes/alem-telas.js', import.meta.url), 'utf8');

function corpoDe(fonte, assinatura) {
  const i = fonte.indexOf(assinatura);
  expect(i, assinatura).toBeGreaterThan(-1);
  let nivel = 0;
  for (let k = fonte.indexOf('{', i); k < fonte.length; k += 1) {
    if (fonte[k] === '{') nivel += 1;
    if (fonte[k] === '}') nivel -= 1;
    if (nivel === 0) return fonte.slice(i, k + 1);
  }
  return '';
}

describe('Fase 1 — o que a revisão achou jogando', () => {
  it('a travessia não é janela: com ela em temJanelaAberta, o laço nunca anda o `fechar` e o jogo congela na névoa', () => {
    expect(corpoDe(TELA, 'function temJanelaAberta()')).not.toContain('travessiaAtiva');
  });

  it('movReduzido é declaração de função: a cortina de névoa o chama ao abrir a página, antes da linha dele', () => {
    expect(TELA).toMatch(/\n {2}function movReduzido\(\)/);
    expect(TELA).not.toMatch(/const movReduzido\s*=/);
  });

  it('a folha rasgada é o mapa inteiro da avó da Coruja, sem a névoa do que ela explorou (R4)', () => {
    const trecho = corpoDe(TELA, 'function garantirFolhaRasgadaTela()');
    expect(trecho).toContain('desenharMapa(canvasEl, { folha: 1 })');
    expect(trecho).not.toContain('explorado');
  });

  it('na Mesa, o foco do teclado não começa na resposta da passagem (I5)', () => {
    expect(TELAS_ALEM).toMatch(/let focoLin = 0;/);
    expect(TELAS_ALEM).not.toMatch(/focoLin = 4;/);
  });
});
