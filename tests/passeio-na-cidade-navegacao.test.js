import { describe, expect, it } from 'vitest';
import { MAPA, retanguloDaConstrucao } from '../rael/passeio-na-cidade/mapa.js';
import { criarPasseio } from '../rael/passeio-na-cidade/jogo.js';
import {
  ALCANCE_TRILHA_LIVRE,
  calcularRotaLivre,
  direcaoDaSetaGuia,
  pontosDaTrilhaDeLuzinhas,
  projetarNaArestaMaisPerto,
} from '../rael/passeio-na-cidade/navegacao.js';

describe('Passeio na Cidade — navegação na direção livre (Etapa B2)', () => {
  it('projeta na aresta mais perto e calcula rota pelo grafo respeitando ponte e portão', () => {
    const proj = projetarNaArestaMaisPerto(-1.1, -7.5, MAPA);
    expect(proj).toBeTruthy();
    expect(proj.distAteAresta).toBeCloseTo(1.1, 2);

    const estadoPonteFechada = criarPasseio({
      nivel: 'longo',
      direcao: 'livre',
      missoes: [{ tipo: 'garagem' }],
    });
    const alvoGaragem = MAPA.alvos.find(a => a.tipo === 'garagem');
    // No nível longo, ponte começa levantada e portão trancado -> sem rota até a garagem.
    expect(calcularRotaLivre(estadoPonteFechada, alvoGaragem, MAPA)).toBeNull();

    const estadoAberto = {
      ...estadoPonteFechada,
      ponte: { ...estadoPonteFechada.ponte, baixa: true },
      portao: { ...estadoPonteFechada.portao, aberto: true },
    };
    const rota = calcularRotaLivre(estadoAberto, alvoGaragem, MAPA);
    expect(rota).toBeTruthy();
    expect(rota.comprimentoTotal).toBeGreaterThan(20);
  });

  it('seta-guia aponta pelo próximo trecho da rua e não em linha reta através de prédios', () => {
    // Carro na rua z = -22, x = -22 (ao norte de uma quadra inteira), indo para a casa 1 (x = 15.5, z = 4.1 -> parada (15.5, 0)).
    // O caminho mais curto segue pela rua z = -22 para leste (ou desce x = -22 ou x = 0). Não aponta na diagonal através da quadra!
    const estado = {
      ...criarPasseio({
        nivel: 'curto',
        direcao: 'livre',
        missoes: [{ tipo: 'casa', numero: 1 }],
      }),
      carro: { x: -22, z: -22, rumo: Math.PI },
    };
    const alvoCasa1 = MAPA.alvos.find(a => a.tipo === 'casa' && a.numero === 1);
    const guia = direcaoDaSetaGuia(estado, alvoCasa1, MAPA);
    expect(guia.visivel).toBe(true);

    // O ponto-alvo da seta (5 m à frente) deve ficar perto da rua, nunca dentro de uma construção.
    const dentroDePredio = MAPA.construcoes.some(c => {
      const r = retanguloDaConstrucao(c);
      return guia.pontoAlvo.x > r.x0 && guia.pontoAlvo.x < r.x1
        && guia.pontoAlvo.z > r.z0 && guia.pontoAlvo.z < r.z1;
    });
    expect(dentroDePredio).toBe(false);
  });

  it('pontosDaTrilhaDeLuzinhas limita a trilha aos próximos 30 m da rota', () => {
    const estado = {
      ...criarPasseio({
        nivel: 'curto',
        direcao: 'livre',
        missoes: [{ tipo: 'garagem' }],
      }),
      carro: { x: -44, z: -22, rumo: -Math.PI / 2 },
    };
    const alvoGaragem = MAPA.alvos.find(a => a.tipo === 'garagem');
    const rota = calcularRotaLivre(estado, alvoGaragem, MAPA);
    expect(rota.comprimentoTotal).toBeGreaterThan(60);

    const pontos = pontosDaTrilhaDeLuzinhas(rota, { alcanceMaximo: ALCANCE_TRILHA_LIVRE });
    expect(pontos.length).toBeGreaterThan(5);
    expect(pontos.length).toBeLessThanOrEqual(Math.ceil(ALCANCE_TRILHA_LIVRE / 2.4) + 1);
  });

  it('oculta a seta-guia durante ação de 3 toques, encaixe ou conclusão', () => {
    const alvo = MAPA.alvos.find(a => a.tipo === 'casa' && a.numero === 1);
    const base = criarPasseio({
      nivel: 'curto',
      direcao: 'livre',
      missoes: [{ tipo: 'casa', numero: 1 }],
    });
    expect(direcaoDaSetaGuia({ ...base, acao: { acao: 'agua', passo: 0 } }, alvo, MAPA).visivel).toBe(false);
    expect(direcaoDaSetaGuia({ ...base, carro: { ...base.carro, encaixe: {} } }, alvo, MAPA).visivel).toBe(false);
    expect(direcaoDaSetaGuia({ ...base, concluido: true }, alvo, MAPA).visivel).toBe(false);
  });
});
