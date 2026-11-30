import { describe, expect, it } from 'vitest';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import {
  ALTURA_OVO_NO_NINHO,
  DURACAO_CHOCAR_OVOS,
  DURACAO_LEVAR_OVO,
  falaNinhoCerto,
  falaNinhoErrado,
  falaNinhoPedido,
} from '../rael/passeio-na-cidade/parque/ninho.js';
import { obterBrincadeira } from '../rael/passeio-na-cidade/parque/registro.js';
import { avancarPasseio, criarPasseio } from '../rael/passeio-na-cidade/jogo.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';
import { falaDeAcerto } from '../rael/passeio-na-cidade/missoes.js';

describe('Passeio na Cidade — Ninho do dino (Etapa D5)', () => {
  it('ordena botões 1..3 da esquerda para a direita (amarelo, azul, vermelho) e fala Apêndice A.4', () => {
    const def = obterBrincadeira('ninho');
    const b = def.criar('curto', geradorComSemente(4));
    expect(b.ninhos.map(n => n.id)).toEqual(['ninho-amarelo', 'ninho-azul', 'ninho-vermelho']);
    expect(b.ninhos.map(n => n.tecla)).toEqual(['1', '2', '3']);
    expect(def.falaPedido(b)).toBe(`Guarde o ovo ${b.ovoAtual} no ninho ${b.ovoAtual}!`);
    expect(def.falaFim()).toBe('Os ovos vão chocar… Nasceram os filhotes!');
    expect(falaNinhoPedido('azul')).toBe('Guarde o ovo azul no ninho azul!');
    expect(falaNinhoCerto('azul')).toBe('No ninho azul! Muito bem!');
    expect(falaNinhoErrado('vermelho', 'azul')).toBe('Esse ninho é vermelho. O ovo é azul!');
  });

  it('errar mantém o mesmo ovo e aciona balanço de cabeça; acertar assenta o ovo acima do fundo do ninho', () => {
    const def = obterBrincadeira('ninho');
    let b = def.criar('curto', geradorComSemente(9), { parado: true });
    expect(b.ovoAtual).toBe('azul');
    const errado = b.ninhos.find(n => n.cor !== 'azul');

    const resErro = def.avancar(b, 1 / 30, { tocou: errado.tecla });
    b = resErro.b;
    expect(b.ovoAtual).toBe('azul');
    expect(b.erroNinho).toMatchObject({ corTocada: errado.cor });
    expect(resErro.eventos).toContainEqual(expect.objectContaining({
      tipo: 'brincadeiraPasso', nome: 'ninho', certo: false, cor: 'azul', outraCor: errado.cor,
    }));

    const resCerto = def.avancar(b, 1 / 30, { tocou: '2' }); // '2' = ninho-azul
    b = resCerto.b;
    expect(b.fase).toBe('levando');
    b = def.avancar(b, DURACAO_LEVAR_OVO + 0.01, {}).b;
    expect(b.guardados).toHaveLength(1);
    expect(b.guardados[0].cor).toBe('azul');
    expect(b.guardados[0].y).toBe(ALTURA_OVO_NO_NINHO);
    expect(ALTURA_OVO_NO_NINHO).toBeGreaterThanOrEqual(0.5);
  });

  it('após guardar 3 ovos emite ovosChocando e conclui depois de 4,5 s (revisão da Fase D)', () => {
    let estado = criarPasseio({
      nivel: 'curto',
      modo: 'parque',
      sortear: geradorComSemente(5),
      missoes: [{ tipo: 'pulos', brincadeira: 'ninho', preparada: true }],
    });
    expect(estado.brincadeira.nome).toBe('ninho');

    const eventos = [];
    for (let i = 0; i < 900 && !estado.concluido; i += 1) {
      const br = estado.brincadeira;
      let tocou = null;
      if (br?.nome === 'ninho' && br.fase === 'escolhendo') {
        tocou = `ninho-${br.ovoAtual}`;
      } else if (br?.nome === 'esconde' && br.fase === 'procurando') {
        tocou = br.esconderijoId;
      } else if (br?.nome === 'lanche' && br.ativo && !br.animacao) {
        const p = br.pedido.find(x => (br.restante?.[x.tipo] || 0) > 0);
        const f = p ? br.frutas.find(x => !x.pega && x.tipo === p.tipo) : null;
        if (f) tocou = f.id;
      } else if (br?.nome === 'pulos' && br.ativo && !br.pulo && br.proximo) {
        tocou = `bloco-${br.proximo}`;
      }
      const passo = avancarPasseio(estado, 1 / 30, { tocou }, MAPA);
      estado = passo.estado;
      eventos.push(...passo.eventos);
    }

    expect(estado.concluido).toBe(true);
    expect(estado.feitos.ninhos).toBe(1);
    expect(eventos).toContainEqual({ tipo: 'ovosChocando' });
    expect(eventos).toContainEqual({ tipo: 'brincadeiraConcluida', nome: 'ninho' });
    expect(DURACAO_CHOCAR_OVOS).toBe(4.5);
    // Do ovosChocando até a conclusão passam 4,5 s: dá tempo de a voz dizer a fala do fim
    // (emendada no acerto do último ovo) com os filhotes à mostra.
    const iChocar = eventos.findIndex(e => e.tipo === 'ovosChocando');
    const iFim = eventos.findIndex(e => e.tipo === 'brincadeiraConcluida' && e.nome === 'ninho');
    expect(iFim).toBeGreaterThan(iChocar);
    // A fala do fim não se repete na conclusão (sai no acerto do último ovo).
    expect(obterBrincadeira('ninho').falaFimNoUltimoOvo).toBe(true);
    expect(falaDeAcerto({ tipo: 'pulos', brincadeira: 'ninho' })).toBeNull();
    expect(falaDeAcerto({ tipo: 'pulos', brincadeira: 'lanche' })).toBe('Nham, nham! Barriga cheia!');
  });
});
