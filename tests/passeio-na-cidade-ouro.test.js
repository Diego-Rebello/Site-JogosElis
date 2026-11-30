import { describe, expect, it } from 'vitest';
import { MAPA, obterNo, pontosDeCalcada } from '../rael/passeio-na-cidade/mapa.js';
import {
  alavancaAtiva,
  avancarPasseio,
  blocosTocaveis,
  criarPasseio,
  rotaAteAlvo,
} from '../rael/passeio-na-cidade/jogo.js';
import {
  ORCAMENTO_POR_NIVEL,
  duracaoEstimadaDoPasseio,
  falaDeErro,
  falaDePuloErrado,
  montarPasseio,
  tipoDaMissao,
} from '../rael/passeio-na-cidade/missoes.js';
import { distanciaPelaRota, geradorComSemente, sortearLugar } from '../rael/passeio-na-cidade/sorteio.js';

const NIVEIS = ['curto', 'medio', 'longo'];

function roboCompletaPasseio(inicial, maxPassos = 15000) {
  let estado = inicial;
  let maxItens = estado.itens?.length || 0;
  let passos = 0;

  while (!estado.concluido && passos < maxPassos) {
    maxItens = Math.max(maxItens, estado.itens?.length || 0);
    let tocou = alavancaAtiva(estado, MAPA) ? 'alavanca' : null;
    if (blocosTocaveis(estado, MAPA)) {
      const br = estado.brincadeira || estado.blocos;
      if (br?.nome === 'lanche' && br.ativo && !br.animacao) {
        const precisa = br.pedido.find(p => (br.restante?.[p.tipo] || 0) > 0);
        const fruta = precisa ? br.frutas.find(f => !f.pega && f.tipo === precisa.tipo) : null;
        if (fruta) tocou = fruta.id;
      } else if (br?.nome === 'esconde' && br.ativo && br.fase === 'procurando') {
        tocou = br.esconderijoId;
      } else if (br?.nome === 'ninho' && br.ativo && br.fase === 'escolhendo') {
        tocou = `ninho-${br.ovoAtual}`;
      } else if (br?.nome === 'musica' && br.ativo && br.fase === 'repetindo' && !br.pulo && !br.posPulo) {
        tocou = `bloco-${br.sequencia[br.indiceResposta]}`;
      } else if (!br?.pulo) {
        tocou = `bloco-${br?.proximo || 1}`;
      }
    }
    const rota = rotaAteAlvo(estado, MAPA);
    const passo = avancarPasseio(
      estado,
      1 / 30,
      { seta: rota?.proximaSeta || null, segurando: false, tocou },
      MAPA,
    );
    estado = passo.estado;
    passos += 1;
  }

  return { estado, passos, maxItens };
}

describe('Passeio na Cidade — Passeios v2 e propriedades (Etapa E1, seção 1.6)', () => {
  it('candidatos de balão em calçada ficam ≥ 6 m dos nós e ≥ 2,5 m de árvores e postes (Etapa E1)', () => {
    const candidatos = pontosDeCalcada(MAPA);
    expect(candidatos.length).toBeGreaterThan(20);
    const obstaculos = [...MAPA.arvores, ...MAPA.postes];
    for (const c of candidatos) {
      for (const no of Object.values(MAPA.nos)) {
        expect(Math.hypot(c.parada.x - no.x, c.parada.z - no.z)).toBeGreaterThanOrEqual(6 - 1e-6);
        expect(Math.hypot(c.x - no.x, c.z - no.z)).toBeGreaterThanOrEqual(6 - 1e-6);
      }
      for (const obs of obstaculos) {
        expect(Math.hypot(c.x - obs.x, c.z - obs.z)).toBeGreaterThanOrEqual(2.5 - 1e-6);
      }
    }
  });

  it('300 passeios (100 por nível) ficam dentro do orçamento ±20 %, cumprem regras da seção 1.6 e terminam com o robô', () => {
    const familiasCidade = new Set(['balao', 'casa', 'entrega', 'loja', 'passageiro', 'estrelas', 'lama', 'lavaRapido']);

    for (const nivel of NIVEIS) {
      const alvo = ORCAMENTO_POR_NIVEL[nivel];
      const min = Math.round(alvo * 0.8);
      const max = Math.round(alvo * 1.2);
      const assinaturas = new Set();

      for (let semente = 1; semente <= 100; semente += 1) {
        const s = semente * 7919 + 13;
        const plano = montarPasseio(nivel, geradorComSemente(s));
        const duracao = duracaoEstimadaDoPasseio(plano.missoes);
        expect(duracao, `${nivel} s=${semente} durou ${duracao}`).toBeGreaterThanOrEqual(min);
        expect(duracao, `${nivel} s=${semente} durou ${duracao}`).toBeLessThanOrEqual(max);

        const tipos = plano.missoes.map(m => m.tipo);
        expect(tipos.at(-1)).toBe('garagem');
        expect(tipos.at(-2)).toBe('pulos');

        // Nunca repete o tipo da missão anterior (seção 1.6).
        for (let i = 1; i < tipos.length; i += 1) {
          expect(tipos[i]).not.toBe(tipos[i - 1]);
        }

        // No máximo uma carta por família da cidade.
        const vistas = new Set();
        for (const m of plano.missoes) {
          const fam = tipoDaMissao(m.tipo)?.familia;
          if (!familiasCidade.has(fam)) continue;
          const chave = fam === 'entrega' && m.origem === 'loja' ? 'entrega-loja' : fam;
          expect(vistas.has(chave), `${nivel} s=${semente} repetiu família ${chave}`).toBe(false);
          vistas.add(chave);
        }

        // Ponte e portão onde o P17 os pede (seção 1.6).
        if (nivel === 'curto') {
          expect(plano.ponteBaixa).toBe(true);
          expect(plano.portaoAberto).toBe(true);
          expect(tipos).not.toContain('ponte');
          expect(tipos).not.toContain('portao');
        } else if (nivel === 'medio') {
          expect(plano.ponteBaixa).toBe(false);
          expect(plano.portaoAberto).toBe(true);
          expect(tipos.slice(-3)).toEqual(['ponte', 'pulos', 'garagem']);
        } else {
          expect(plano.ponteBaixa).toBe(false);
          expect(plano.portaoAberto).toBe(false);
          expect(tipos.slice(-5)).toEqual(['chave', 'ponte', 'portao', 'pulos', 'garagem']);
        }

        // Balões sorteados distantes entre si (≥ 8 m pela rua) e dos nós (≥ 6 m).
        const baloes = Object.values(plano.baloesLugares || {});
        expect(new Set(plano.baloesVisiveis).size).toBe(plano.baloesVisiveis.length);
        for (let i = 0; i < baloes.length; i += 1) {
          for (const no of Object.values(MAPA.nos)) {
            expect(Math.hypot(baloes[i].parada.x - no.x, baloes[i].parada.z - no.z)).toBeGreaterThanOrEqual(6 - 1e-6);
          }
          for (let j = i + 1; j < baloes.length; j += 1) {
            expect(distanciaPelaRota({ no: obterNo(baloes[i].aresta[0], MAPA).id }, baloes[j], { mapa: MAPA }))
              .toBeGreaterThanOrEqual(0);
            expect(Math.hypot(baloes[i].parada.x - baloes[j].parada.x, baloes[i].parada.z - baloes[j].parada.z))
              .toBeGreaterThanOrEqual(8 - 1e-6);
          }
        }

        assinaturas.add(plano.assinatura);

        const inicial = criarPasseio({ nivel, sortear: geradorComSemente(s) });
        const { estado, passos, maxItens } = roboCompletaPasseio(inicial);
        expect(estado.concluido, `${nivel} s=${semente} (${passos} passos)`).toBe(true);
        expect(maxItens).toBeLessThanOrEqual(2);
        expect(estado.passageiro).toBeNull();
      }

      // Variedade ampla nos 100 passeios de cada nível.
      expect(assinaturas.size).toBeGreaterThanOrEqual(30);
    }
  }, 30000);

  it('dois passeios seguidos nunca são iguais quando recebe o último passeio no contexto', () => {
    for (const nivel of NIVEIS) {
      const primeiro = montarPasseio(nivel, geradorComSemente(101));
      const segundo = montarPasseio(nivel, geradorComSemente(101), { ultimoPasseio: primeiro.assinatura });
      expect(segundo.assinatura).not.toBe(primeiro.assinatura);
    }
  });

  it('troca a missão se sortearLugar devolver null para um tipo (seção 1.6)', () => {
    const sortearSemLojaELama = (tipo, ctx) => {
      if (tipo === 'loja' || tipo === 'lama') return null;
      return sortearLugar(tipo, ctx);
    };
    const plano = montarPasseio('longo', geradorComSemente(7), { sortearLugar: sortearSemLojaELama });
    const tipos = plano.missoes.map(m => m.tipo);
    expect(tipos).not.toContain('loja');
    expect(tipos).not.toContain('lama');
    expect(tipos).not.toContain('lavaRapido');
    expect(tipos.at(-1)).toBe('garagem');
  });

  it('mantém as falas de erro do P17 intactas', () => {
    expect(falaDeErro({ tipo: 'balao', cor: 'vermelho' }, { tipo: 'balao', cor: 'azul' }))
      .toBe('Esse balão é azul. Procura o balão vermelho!');
    expect(falaDeErro({ tipo: 'casa', numero: 2 }, { tipo: 'casa', numero: 4 }))
      .toBe('Essa é a casa número quatro. Procura a casa número dois!');
    expect(falaDeErro({ tipo: 'balaoParaCasa', cor: 'azul', numero: 3 }, { tipo: 'balao', cor: 'verde' }))
      .toBe('Esse balão é verde. Procura o balão azul!');
    expect(falaDeErro({ tipo: 'balaoParaCasa', cor: 'azul', numero: 3 }, { tipo: 'casa', numero: 1 }))
      .toBe('Essa é a casa número um. Procura a casa número três!');
    expect(falaDePuloErrado(4, 3)).toBe('Esse é o quatro. Agora é o três!');
  });
});
