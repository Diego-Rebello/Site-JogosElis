import { describe, expect, it } from 'vitest';
import { avancarPasseio, criarPasseio } from '../rael/passeio-na-cidade/jogo.js';
import { MAPA, PARQUE_DO_DINO } from '../rael/passeio-na-cidade/mapa.js';
import '../rael/passeio-na-cidade/missoes.js';
import {
  DURACAO_LANCHE_BOCA,
  DURACAO_LANCHE_CESTA,
  DURACAO_LANCHE_MASTIGAR,
  falaFrutaCerta,
  falaFrutaErrada,
} from '../rael/passeio-na-cidade/parque/lanche.js';
import { obterBrincadeira } from '../rael/passeio-na-cidade/parque/registro.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

describe('Passeio na Cidade — Lanche do dino (Etapa D3, seção 1.5 e Apêndice A.4)', () => {
  it('registra lanche e gera pedidos por nível (curto 2, médio 3, longo 2+1)', () => {
    const def = obterBrincadeira('lanche');
    expect(def).not.toBeNull();
    expect(def.estacao).toBe('lanche');

    const curto = def.criar('curto', geradorComSemente(1));
    expect(curto.pedido).toHaveLength(1);
    expect(curto.pedido[0].quantidade).toBe(2);
    expect(curto.frutas).toHaveLength(6);

    const medio = def.criar('medio', geradorComSemente(2));
    expect(medio.pedido).toHaveLength(1);
    expect(medio.pedido[0].quantidade).toBe(3);

    const longo = def.criar('longo', geradorComSemente(3));
    expect(longo.pedido).toHaveLength(2);
    expect(longo.pedido[0].quantidade).toBe(2);
    expect(longo.pedido[1].quantidade).toBe(1);
    expect(longo.pedido[0].tipo).not.toBe(longo.pedido[1].tipo);

    // Garante pelo menos 1 distrator na árvore
    const pedidas = new Set(longo.pedido.map(p => p.tipo));
    expect(longo.frutas.some(f => !pedidas.has(f.tipo))).toBe(true);
  });

  it('ordena as frutas da esquerda para a direita (+x → −x); teclas 1 a 3 = os 3 botões numerados', () => {
    const def = obterBrincadeira('lanche');
    const b = def.criar('curto', geradorComSemente(5));
    for (let i = 0; i < 5; i += 1) {
      expect(b.frutas[i].x).toBeGreaterThan(b.frutas[i + 1].x);
      expect(b.frutas[i].tecla).toBe(String(i + 1));
    }
    const botoes = def.botoes(b);
    expect(botoes.map(bt => bt.id)).toEqual(['fruta-tipo-maca', 'fruta-tipo-banana', 'fruta-tipo-uva']);
    // Revisão da Fase D: a tecla é o número que o botão mostra, não uma fruta sem número na árvore.
    for (const botao of botoes) {
      const temNaArvore = b.frutas.some(f => !f.pega && f.tipo === botao.tipo);
      expect(def.teclaParaAlvo(b, botao.tecla)).toBe(temNaArvore ? botao.id : null);
    }
    expect(def.teclaParaAlvo(b, '4')).toBeNull();
    const tipoNaArvore = b.frutas[0].tipo;
    const res = def.avancar(b, 1 / 30, { tocou: def.teclaParaAlvo(b, String(botoes.findIndex(bt => bt.tipo === tipoNaArvore) + 1)) });
    expect(res.eventos).toContainEqual(expect.objectContaining({ tipo: 'brincadeiraPasso', fruta: tipoNaArvore }));
  });

  it('errar nunca tira fruta já dada e falas conferem com o Apêndice A.4', () => {
    const def = obterBrincadeira('lanche');
    let b = def.criar('curto', geradorComSemente(7));
    const pedida = b.pedido[0].tipo;
    const certa = b.frutas.find(f => f.tipo === pedida);
    const errada = b.frutas.find(f => f.tipo !== pedida);

    // Dá a 1ª fruta certa e espera a animação (cesta -> boca -> mastigando)
    let res = def.avancar(b, 1 / 30, { tocou: certa.id });
    b = res.b;
    expect(res.eventos[0]).toMatchObject({ tipo: 'brincadeiraPasso', certo: true, numero: 1 });
    expect(falaFrutaCerta(1)).toBe('Uma!');
    expect(falaFrutaCerta(2)).toBe('Duas!');
    expect(falaFrutaCerta(3)).toBe('Três!');
    const totalAnim = DURACAO_LANCHE_CESTA + DURACAO_LANCHE_BOCA + DURACAO_LANCHE_MASTIGAR;
    for (let q = 0; q < Math.ceil(totalAnim * 30) + 2; q += 1) {
      b = def.avancar(b, 1 / 30, {}).b;
    }
    expect(b.comidas).toBe(1);
    expect(b.restante[pedida]).toBe(1);

    // Toca numa fruta errada: comidas continua 1 e restante continua 1
    res = def.avancar(b, 1 / 30, { tocou: errada.id });
    b = res.b;
    expect(res.eventos[0]).toMatchObject({ tipo: 'brincadeiraPasso', certo: false, fruta: errada.tipo, frutaPedida: pedida });
    expect(b.comidas).toBe(1);
    expect(b.restante[pedida]).toBe(1);
    expect(falaFrutaErrada(errada.tipo, pedida)).toMatch(/^Essa é uma .+\. O dino quer .+\!$/);
    expect(def.falaFim()).toBe('Nham, nham! Barriga cheia!');
  });

  it('conclui um lanche completo via modo Parque usando botões de tipo e teclas 1 a 6', () => {
    const def = obterBrincadeira('lanche');
    let estado = criarPasseio({
      nivel: 'longo',
      modo: 'parque',
      sortear: geradorComSemente(11),
      missoes: [{ tipo: 'pulos', brincadeira: 'lanche', quantidade: 5, preparada: true }],
    });
    expect(estado.brincadeira.nome).toBe('lanche');
    expect(def.falaPedido(estado.brincadeira)).toMatch(/^O dino está com fome! Ele quer .+ e .+\.$/);

    for (let i = 0; i < 600 && !estado.concluido; i += 1) {
      let tocou = null;
      if (estado.brincadeira.ativo && !estado.brincadeira.animacao) {
        const precisa = estado.brincadeira.pedido.find(p => estado.brincadeira.restante[p.tipo] > 0);
        if (precisa) tocou = `fruta-tipo-${precisa.tipo}`;
      }
      estado = avancarPasseio(estado, 1 / 30, { tocou }, MAPA).estado;
    }
    expect(estado.concluido).toBe(true);
    expect(estado.feitos.lanches).toBe(1);
    expect(PARQUE_DO_DINO.estacoes.lanche.frutas).toHaveLength(6);
  });
});
