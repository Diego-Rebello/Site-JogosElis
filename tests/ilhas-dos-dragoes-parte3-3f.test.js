import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  nomeDaFoto, pedirFoto, podeFotografar, tirarFotoSePedida,
} from '../Games/ilhas-dos-dragoes/foto.js';

const ler = nome => readFileSync(new URL(`../Games/ilhas-dos-dragoes/${nome}`, import.meta.url), 'utf8');

function cenario(blob = { tamanho: 1 }) {
  const ordem = [];
  return {
    ordem,
    opcoes: {
      renderer: {
        render: () => ordem.push('render'),
        domElement: { toBlob: (pronto, tipo) => { ordem.push(`toBlob ${tipo}`); pronto(blob); } },
      },
      cena: {},
      camera: {},
      esconder: () => ordem.push('esconder'),
      mostrar: () => ordem.push('mostrar'),
      baixar: (_blob, nome) => ordem.push(nome),
      aoTerminar: vi.fn(),
      agora: () => new Date(2026, 11, 20, 15, 32),
    },
  };
}

describe('Ilhas dos Dragões — Etapa 3F: o modo foto', () => {
  it('o nome do arquivo tem o dia e a hora do computador dela', () => {
    expect(nomeDaFoto(new Date(2026, 11, 20, 15, 32))).toBe('ilhas-dos-dragoes-2026-12-20-1532.png');
    expect(nomeDaFoto(new Date(2027, 0, 5, 9, 7))).toBe('ilhas-dos-dragoes-2027-01-05-0907.png');
  });

  it('a tecla F não vale escrevendo, com o caderno aberto, na pausa ou fora do jogo', () => {
    expect(podeFotografar({ etapa: 'jogando' })).toBe(true);
    expect(podeFotografar({ etapa: 'jogando', emCampoTexto: true })).toBe(false);
    expect(podeFotografar({ etapa: 'jogando', janelaAberta: true })).toBe(false);
    expect(podeFotografar({ etapa: 'inicio' })).toBe(false);
    // O cartão final é uma janela, mas a foto sai da cena atrás dele.
    expect(podeFotografar({ etapa: 'jogando', janelaAberta: true, cartaoFinal: true })).toBe(true);
  });

  it('desenha sem as marcas, lê o canvas no mesmo quadro e só então mostra as marcas', () => {
    const { ordem, opcoes } = cenario();
    expect(tirarFotoSePedida(opcoes)).toBe(false);
    expect(ordem).toEqual([]);
    pedirFoto();
    expect(tirarFotoSePedida(opcoes)).toBe(true);
    expect(ordem).toEqual(['esconder', 'render', 'toBlob image/png', 'ilhas-dos-dragoes-2026-12-20-1532.png', 'mostrar']);
    expect(opcoes.aoTerminar).toHaveBeenCalledWith(true);
    // Uma foto por pedido.
    expect(tirarFotoSePedida(opcoes)).toBe(false);
  });

  it('se o navegador não der o PNG, avisa e não baixa nada; e um erro não deixa as marcas escondidas', () => {
    const { ordem, opcoes } = cenario(null);
    pedirFoto();
    tirarFotoSePedida(opcoes);
    expect(ordem).not.toContain('ilhas-dos-dragoes-2026-12-20-1532.png');
    expect(opcoes.aoTerminar).toHaveBeenCalledWith(false);
    pedirFoto();
    opcoes.renderer.render = () => { throw new Error('sem contexto'); };
    expect(() => tirarFotoSePedida(opcoes)).toThrow('sem contexto');
    expect(ordem.at(-1)).toBe('mostrar');
  });

  it('o renderizador não guarda o desenho, e a linha de teclas tem o F', () => {
    expect(ler('cena/renderizador.js')).not.toContain('preserveDrawingBuffer: true');
    expect(ler('index.html')).toContain('<kbd>F</kbd> foto');
  });
});
