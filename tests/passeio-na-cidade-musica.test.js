import { describe, expect, it } from 'vitest';
import { ENVELOPE_NOTA_S, FREQUENCIAS_NOTAS } from '../shared/sons.js';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import {
  DURACAO_ERRO_MUSICA,
  DURACAO_NOTA_DINO,
  DURACAO_PULO_MUSICA,
  TAMANHOS_MUSICA,
  falaMusicaCerta,
  falaMusicaErrada,
} from '../rael/passeio-na-cidade/parque/musica.js';
import { obterBrincadeira } from '../rael/passeio-na-cidade/parque/registro.js';
import { avancarPasseio, blocosTocaveis, criarPasseio } from '../rael/passeio-na-cidade/jogo.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';
import '../rael/passeio-na-cidade/missoes.js';

function tocarRobotParque(estado) {
  const br = estado.brincadeira;
  if (!blocosTocaveis(estado, MAPA) || !br?.ativo) return null;
  if (br.nome === 'lanche' && !br.animacao) {
    const p = br.pedido.find(x => (br.restante?.[x.tipo] || 0) > 0);
    const f = p ? br.frutas.find(x => !x.pega && x.tipo === p.tipo) : null;
    return f ? f.id : null;
  }
  if (br.nome === 'esconde') return br.fase === 'procurando' ? br.esconderijoId : null;
  if (br.nome === 'ninho') return br.fase === 'escolhendo' ? `ninho-${br.ovoAtual}` : null;
  if (br.nome === 'musica') {
    return br.fase === 'repetindo' && !br.pulo && !br.posPulo
      ? `bloco-${br.sequencia[br.indiceResposta]}`
      : null;
  }
  return !br.pulo && br.proximo ? `bloco-${br.proximo}` : null;
}

describe('Passeio na Cidade — Dino músico (Etapa D6)', () => {
  it('tem notas afinadas (dó, ré, mi, sol, lá) com envelope de 10 ms e falas do Apêndice A.4', () => {
    expect(FREQUENCIAS_NOTAS).toEqual([523.25, 587.33, 659.25, 783.99, 880.00]);
    // Intervalos justos / temperados da escala pentatônica maior em dó.
    expect(FREQUENCIAS_NOTAS[3] / FREQUENCIAS_NOTAS[0]).toBeCloseTo(1.5, 2); // sol/dó = 3:2
    expect(FREQUENCIAS_NOTAS[4] / FREQUENCIAS_NOTAS[1]).toBeCloseTo(1.5, 2); // lá/ré = 3:2
    expect(ENVELOPE_NOTA_S).toBe(0.01);

    const def = obterBrincadeira('musica');
    expect(def.falaPedido()).toBe('Escuta o dino e toca igual!');
    expect(def.falaFim()).toBe('Que música bonita! Você é um maestro!');
    expect(falaMusicaCerta()).toBe('Igualzinho!');
    expect(falaMusicaErrada()).toBe('Quase! Escuta de novo.');
  });

  it('gera sequências por nível e começa em cima do bloco 3 mostrando 0,9 s por nota', () => {
    expect(TAMANHOS_MUSICA).toEqual({
      curto: [2, 2, 3],
      medio: [2, 3, 3],
      longo: [3, 3, 4],
    });
    const def = obterBrincadeira('musica');
    for (const nivel of ['curto', 'medio', 'longo']) {
      const b = def.criar(nivel, geradorComSemente(7));
      expect(b.emCima).toBe(3);
      expect(b.fase).toBe('mostrando');
      expect(b.rodadas.map(r => r.length)).toEqual(TAMANHOS_MUSICA[nivel]);
    }

    let b = def.criar('curto', geradorComSemente(3));
    const notasMostradas = [];
    for (let i = 0; i < b.sequencia.length; i += 1) {
      const r0 = def.avancar(b, 0.01, {});
      b = r0.b;
      for (const ev of r0.eventos) {
        if (ev.tipo === 'musicaNota') notasMostradas.push(ev.bloco);
      }
      b = def.avancar(b, DURACAO_NOTA_DINO, {}).b;
    }
    expect(notasMostradas).toEqual(b.sequencia);
    expect(b.fase).toBe('repetindo');
  });

  it('errar repete a mesma sequência sem aumentar e sem perder a rodada', () => {
    const def = obterBrincadeira('musica');
    let b = def.criar('medio', geradorComSemente(12));
    const esperadoSeq = [...b.sequencia];
    while (b.fase === 'mostrando') b = def.avancar(b, 0.1, {}).b;

    const blocoErrado = esperadoSeq[0] === 5 ? 1 : esperadoSeq[0] + 1;
    const resErro = def.avancar(b, 1 / 30, { tocou: `bloco-${blocoErrado}` });
    b = resErro.b;
    expect(resErro.eventos).toContainEqual(expect.objectContaining({
      tipo: 'brincadeiraPasso', nome: 'musica', certo: false, bloco: blocoErrado, esperado: esperadoSeq[0],
    }));

    // Termina pulo de erro + espera e volta a mostrar exatamente a mesma sequência.
    let passos = 0;
    while (b.fase !== 'mostrando' && passos < 60) {
      b = def.avancar(b, Math.max(DURACAO_PULO_MUSICA, DURACAO_ERRO_MUSICA) * 0.25, {}).b;
      passos += 1;
    }
    expect(b.fase).toBe('mostrando');
    expect(b.rodada).toBe(0);
    expect(b.sequencia).toEqual(esperadoSeq);
  });

  it('modo Parque do Dino completo joga todas as 5 brincadeiras em curto, médio e longo com o robô', () => {
    for (const [nivel, totalEsperado] of [['curto', 2], ['medio', 3], ['longo', 5]]) {
      let estado = criarPasseio({ nivel, modo: 'parque', sortear: geradorComSemente(17) });
      const nomesJogados = new Set([estado.brincadeira.nome]);
      for (let i = 0; i < 4000 && !estado.concluido; i += 1) {
        const tocou = tocarRobotParque(estado);
        estado = avancarPasseio(estado, 1 / 30, { tocou }, MAPA).estado;
        if (estado.brincadeira?.nome) nomesJogados.add(estado.brincadeira.nome);
      }
      expect(estado.concluido, `nivel ${nivel}`).toBe(true);
      expect(estado.feitos.dinoBrincadeiras).toBe(totalEsperado);
      if (nivel === 'longo') {
        expect(nomesJogados).toEqual(new Set(['pulos', 'lanche', 'esconde', 'ninho', 'musica']));
      }
    }
  });
});
