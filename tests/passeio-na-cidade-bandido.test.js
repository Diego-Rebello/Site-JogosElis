import { describe, expect, it } from 'vitest';
import { MAPA, NO_LARGADA } from '../rael/passeio-na-cidade/mapa.js';
import { alvoAtualDe, avancarPasseio, criarEstadoInicial, prepararMissaoAtual, rotaAteAlvo } from '../rael/passeio-na-cidade/jogo.js';
import { falaDaMissao, falaDeAcerto, falaDeErro } from '../rael/passeio-na-cidade/missoes.js';
import { gerarRotaDeFuga, nosComSaida } from '../rael/passeio-na-cidade/missoes/bandido.js';
import { distanciaPelaRota, geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

describe('Passeio na Cidade — polícia e guaxinim (Etapa B3, seção 1.3)', () => {
  it('falas exatas do Apêndice A.2 para bandido e devolução do bolo', () => {
    const mBandido = { tipo: 'bandido', casaNumero: 3 };
    const mBolo = { tipo: 'levar', item: 'bolo', numero: 3, preparada: true };
    expect(falaDaMissao(mBandido)).toBe('O guaxinim pegou o bolo da casa número três! Siga o guaxinim!');
    expect(falaDeAcerto(mBandido)).toBe('Pegou o guaxinim!');
    expect(falaDaMissao(mBolo)).toBe('Agora leve o bolo de volta para a casa número três!');
    expect(falaDeAcerto(mBolo)).toBe('Devolveu o bolo! Muito bem, polícia!');
    expect(falaDeErro(mBolo, { tipo: 'casa', numero: 1 }))
      .toBe('Essa é a casa número um. O bolo é da casa número três!');
  });

  it('rota de fuga não repete nós e nunca entra em rua sem saída', () => {
    const casa = MAPA.alvos.find(a => a.tipo === 'casa' && a.numero === 1);
    const rota = gerarRotaDeFuga(casa, 'medio', MAPA, geradorComSemente(7));
    expect(rota).not.toBeNull();
    expect(new Set(rota.nos).size).toBe(rota.nos.length);
    const comSaida = nosComSaida(MAPA);
    for (const no of rota.nos) expect(comSaida.has(no)).toBe(true);
    for (const beco of MAPA.esconderijosDoBandido) expect(comSaida.has(beco)).toBe(false);
    expect(comSaida.has('garagem')).toBe(false);
    const cruzamentos = rota.pontos.filter(p => p.ehDecisao).length;
    expect(cruzamentos).toBeGreaterThanOrEqual(2);
  });

  it('rota de fuga tem exatamente 2 (curto), 3 (médio) ou 4 (longo) cruzamentos de decisão (seção 1.3, passo 1)', () => {
    const esperado = { curto: 2, medio: 3, longo: 4 };
    const comSaida = nosComSaida(MAPA);
    for (const nivel of Object.keys(esperado)) {
      for (let s = 1; s <= 100; s += 1) {
        let estado = criarEstadoInicial({
          nivel,
          veiculo: 'policia',
          missoes: [{ tipo: 'bandido' }, { tipo: 'garagem' }],
          noInicial: NO_LARGADA,
          semente: s * 31,
        });
        estado = prepararMissaoAtual(estado, MAPA).estado;
        const { rota, lugar } = estado.missoes[0];
        expect(rota.pontos.filter(p => p.ehDecisao)).toHaveLength(esperado[nivel]);
        expect(new Set(rota.nos).size).toBe(rota.nos.length);
        expect(rota.nos.at(-1)).toBe(lugar.id);
        expect(rota.nos.every(no => comSaida.has(no))).toBe(true);
      }
    }
  });

  it('casa roubada não se repete entre os guaxinins seguidos de um plantão (seção 1.2, filtro 5)', () => {
    for (let s = 1; s <= 40; s += 1) {
      let estado = criarEstadoInicial({
        nivel: 'longo',
        veiculo: 'policia',
        missoes: [{ tipo: 'bandido' }, { tipo: 'bandido' }, { tipo: 'bandido' }, { tipo: 'garagem' }],
        noInicial: NO_LARGADA,
        semente: s * 13,
      });
      const casas = [];
      for (let i = 0; i < 3; i += 1) {
        estado = prepararMissaoAtual({ ...estado, indiceMissao: i }, MAPA).estado;
        casas.push(estado.missoes[i].casa.id);
      }
      expect(new Set(casas).size).toBe(3);
      expect(estado.historico.bandidoCasa).toEqual(casas);
    }
  });

  it('guaxinim espera no cruzamento e quando carro erra; ajuda liga no 2º erro', () => {
    let estado = criarEstadoInicial({
      nivel: 'curto',
      veiculo: 'policia',
      missoes: [{ tipo: 'bandido' }, { tipo: 'garagem' }],
      noInicial: NO_LARGADA,
      semente: 7,
    });
    estado = prepararMissaoAtual(estado, MAPA, { sortear: geradorComSemente(7) }).estado;
    estado = { ...estado, bandido: { ...estado.missoes[0].bandidoInicial } };

    // Aproxima o carro até o guaxinim alcançar um ponto de decisão ou começar a correr, depois erra 2 vezes.
    let errou = 0;
    let viuEsperaPorErro = false;
    let passos = 0;
    while (estado.indiceMissao === 0 && passos < 4000) {
      const rota = rotaAteAlvo(estado, MAPA);
      let seta = rota?.proximaSeta || null;
      if (estado.carro.no && errou < 2 && passos > 60) {
        const opostas = { cima: 'baixo', baixo: 'cima', esquerda: 'direita', direita: 'esquerda' };
        const alternativa = opostas[seta];
        if (alternativa) {
          seta = alternativa;
          errou += 1;
        }
      }
      const res = avancarPasseio(estado, 1 / 30, { seta }, MAPA);
      estado = res.estado;
      if (res.eventos.some(e => e.tipo === 'bandidoEsperou')) viuEsperaPorErro = true;
      if (estado.ajudaVisivel && errou >= 2) break;
      passos += 1;
    }

    expect(viuEsperaPorErro).toBe(true);
    expect(estado.ajudaVisivel).toBe(true);
  });

  it('perseguição em 100 sementes nunca deixa o guaxinim fugir longe demais, pega e devolve o bolo na casa certa', { timeout: 30000 }, () => {
    for (let s = 1; s <= 100; s += 1) {
      let estado = criarEstadoInicial({
        nivel: s % 3 === 0 ? 'longo' : s % 2 === 0 ? 'medio' : 'curto',
        veiculo: 'policia',
        missoes: [{ tipo: 'bandido' }, { tipo: 'garagem' }],
        noInicial: NO_LARGADA,
        semente: s * 97,
      });
      estado = prepararMissaoAtual(estado, MAPA, { sortear: geradorComSemente(s * 97) }).estado;
      estado = { ...estado, bandido: { ...estado.missoes[0].bandidoInicial } };
      const casaRoubada = estado.missoes[0].casaNumero;

      const comSaida = nosComSaida(MAPA);
      let pego = false;
      let encurralou = false;
      let entregouBolo = false;
      let passos = 0;
      while (!estado.concluido && passos < 15000) {
        const m = estado.missoes[estado.indiceMissao];
        if (m?.tipo === 'bandido' && estado.bandido?.fase === 'fugindo') {
          const alvo = alvoAtualDe(estado, MAPA);
          const d = distanciaPelaRota(estado.carro, alvo, { mapa: MAPA });
          if (Number.isFinite(d)) expect(d).toBeLessThanOrEqual(13.5);
        }
        const rota = rotaAteAlvo(estado, MAPA);
        const res = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA);
        estado = res.estado;
        if (estado.bandido?.rota) {
          for (const no of estado.bandido.rota.nos) expect(comSaida.has(no)).toBe(true);
        }
        if (res.eventos.some(e => e.tipo === 'bandidoEncurralado')) encurralou = true;
        if (res.eventos.some(e => e.tipo === 'bandidoPego')) {
          pego = true;
          expect(estado.bandidoNoBanco).toBe(true);
          expect(estado.itens).toContain('bolo');
        }
        if (res.eventos.some(e => e.tipo === 'itemEntregue' && e.casa === casaRoubada)) {
          entregouBolo = true;
          expect(estado.bandidoNoBanco).toBe(false);
        }
        passos += 1;
      }
      expect(pego).toBe(true);
      expect(encurralou).toBe(false);
      expect(entregouBolo).toBe(true);
      expect(estado.concluido).toBe(true);
      expect(estado.feitos.bandidos).toBe(1);
    }
  });
});
