import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { jogoCompleto } from '../Games/ilhas-dos-dragoes/ilha-nova.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { VERSAO_ATUAL, carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

// O arquivo real fica fora do repositório: ILHAS_SALVO_ELIS=<arquivo> npm test. Serve qualquer cópia, de
// qualquer versão: nenhum campo que ela já tinha pode mudar.
const CAMINHO_ELIS = process.env.ILHAS_SALVO_ELIS;

afterEach(() => {
  definirIlhasExtras([]);
});

describe.skipIf(!CAMINHO_ELIS)('Ilhas dos Dragões — mundo real da Elis (local, X15)', () => {
  it('abre sem erros, migra para a versão de hoje sem perdas e fica estável', () => {
    const bruto = readFileSync(CAMINHO_ELIS, 'utf8');
    const { versao, ...original } = JSON.parse(bruto);
    const res = carregar(bruto);
    expect(res.ok).toBe(true);
    expect(res.migrado).toBe(versao < VERSAO_ATUAL);

    const texto = serializar(res.estado);
    const migrado = JSON.parse(texto);
    expect(migrado.versao).toBe(VERSAO_ATUAL);
    for (const [campo, valor] of Object.entries(original)) {
      // Campo a mais pode (o jogo cresceu depois da cópia); valor mudado ou sumido, não.
      expect({ [campo]: migrado[campo] }).toMatchObject({ [campo]: valor });
    }
    expect(serializar(carregar(texto).estado)).toBe(texto);
    // Sem as 100 estrelas, a Ilha Misteriosa não abre (X15)
    if (original.estrelas.length < 100) expect(jogoCompleto(res.estado)).toBe(false);
  });
});
