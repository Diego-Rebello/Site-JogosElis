import { describe, expect, it } from 'vitest';
import {
  avancarPasseio, criarEstadoInicial, prepararMissaoAtual, rotaAteAlvo, saidasDisponiveis,
} from '../rael/passeio-na-cidade/jogo.js';
import { MAPA, NO_LARGADA } from '../rael/passeio-na-cidade/mapa.js';
import { falaDaMissao, falaDeAcerto, textoDaMissao } from '../rael/passeio-na-cidade/missoes.js';
import { geradorComSemente, sortearLugar } from '../rael/passeio-na-cidade/sorteio.js';
import { obterVeiculo } from '../rael/passeio-na-cidade/veiculos.js';
import {
  definirPredioDaObraVisivel, restaurarPrediosDaObra,
} from '../rael/passeio-na-cidade/cena/cidade.js';

function pontoDaBetoneiraNaAresta(estado, mapa = MAPA) {
  const { de, para, comprimento, distancia } = estado.carro.trecho;
  const a = mapa.nos[de];
  const b = mapa.nos[para];
  const ux = (b.x - a.x) / comprimento;
  const uz = (b.z - a.z) / comprimento;
  const cx = a.x + ux * distancia;
  const cz = a.z + uz * distancia;
  // bocaCalha na referência tem z local +2.45 * 1.2 = 2.94 atrás do eixo central.
  const recuoCalha = 2.45 * 1.2;
  return {
    centro: { x: cx, z: cz },
    bocaCalha: { x: cx - ux * recuoCalha, z: cz - uz * recuoCalha },
  };
}

describe('Passeio na Cidade — betoneira, obra e buraco (Etapa B4, seção 1.3)', () => {
  it('falas e textos exatos do Apêndice A.2 para obra e buraco', () => {
    const obra = { tipo: 'obra', lugar: { id: 'obra-3', x: 33.9, z: -29.9 } };
    const buraco = { tipo: 'buraco', lugar: { id: 'rua-x-11z0', x: -11, z: 0 } };

    expect(falaDaMissao(obra)).toBe('A obra precisa de cimento! Siga o guindaste amarelo!');
    expect(falaDeAcerto(obra)).toBe('O prédio ficou pronto! Que bonito!');
    expect(textoDaMissao(obra)).toBe('Levar cimento à obra');

    expect(falaDaMissao(buraco)).toBe('Tem um buraco na rua! Procure os cones!');
    expect(falaDeAcerto(buraco)).toBe('Tapou o buraco! A rua ficou lisinha!');
    expect(textoDaMissao(buraco)).toBe('Tapar buraco na rua');
  });

  it('prédios dos lotes de obra são ocultados por lote e restaurados no reiniciar', () => {
    const prediosObra = new Map(MAPA.lotesDeObra.map(l => [l.id, { visible: true }]));
    const cidade = { dinamicos: { prediosObra } };

    expect(prediosObra.size).toBe(4);
    definirPredioDaObraVisivel(cidade, 'obra-3', false);
    expect(prediosObra.get('obra-3').visible).toBe(false);
    expect(prediosObra.get('obra-2').visible).toBe(true);

    restaurarPrediosDaObra(cidade);
    for (const lote of MAPA.lotesDeObra) {
      expect(prediosObra.get(lote.id).visible).toBe(true);
    }
  });

  it('sorteio de buraco nunca cai a menos de 6 m de qualquer nó em 100 sorteios', () => {
    const sortear = geradorComSemente(404);
    let anterior = null;
    for (let i = 0; i < 100; i += 1) {
      const lugar = sortearLugar('buraco', {
        mapa: MAPA,
        sortear,
        historico: anterior ? { buraco: [anterior] } : {},
      });
      expect(lugar).toBeTruthy();
      expect(lugar.id).not.toBe(anterior);
      for (const no of Object.values(MAPA.nos)) {
        const distNo = Math.hypot(lugar.parada.x - no.x, lugar.parada.z - no.z);
        expect(distNo).toBeGreaterThanOrEqual(6 - 1e-6);
      }
      anterior = lugar.id;
    }
  });

  it('boca da calha para a <= 1 m da frente do lote em obra-2, obra-3 e obra-4 e respeita trecho em obra-1', () => {
    for (const lote of MAPA.lotesDeObra) {
      let estado = criarEstadoInicial({
        nivel: 'curto',
        veiculo: 'betoneira',
        missoes: [{ tipo: 'obra' }, { tipo: 'garagem' }],
        noInicial: NO_LARGADA,
        semente: 99,
      });
      estado = prepararMissaoAtual(estado, MAPA, { lugarForcado: lote.id }).estado;
      const lugar = estado.missoes[0].lugar;

      let paradoNoAlvo = false;
      let passos = 0;
      while (!estado.acao && passos < 15000) {
        const rota = rotaAteAlvo(estado, MAPA);
        const res = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA);
        estado = res.estado;
        if (estado.acao) {
          paradoNoAlvo = true;
          break;
        }
        passos += 1;
      }
      expect(paradoNoAlvo).toBe(true);
      expect(estado.carro.trecho.distancia).toBeGreaterThan(0);
      expect(estado.carro.trecho.distancia).toBeLessThanOrEqual(estado.carro.trecho.comprimento);

      const { bocaCalha } = pontoDaBetoneiraNaAresta(estado, MAPA);
      // Como a betoneira tem traseira = 3.09 m e bocaCalha = 2.94 m, a frente do lote está na parada (z = -22, x = lote.x).
      if (lote.id !== 'obra-1') {
        expect(Math.hypot(bocaCalha.x - lugar.x, bocaCalha.z - lugar.parada.z)).toBeLessThanOrEqual(1.0);
      } else {
        // obra-1 fica junto ao sem saída x-38z-22: a traseira encosta perto do lote dentro dos limites da rua.
        expect(bocaCalha.x).toBeLessThanOrEqual(-34);
        expect(bocaCalha.z).toBe(lugar.parada.z);
      }
    }
  });

  it('robô cumpre 2 obras e 2 buracos sem repetir lote de obra e chega à garagem', () => {
    const sortear = geradorComSemente(1313);
    const missoes = [
      { tipo: 'obra' },
      { tipo: 'buraco' },
      { tipo: 'obra' },
      { tipo: 'buraco' },
      { tipo: 'garagem' },
    ];
    let estado = criarEstadoInicial({
      nivel: 'longo',
      veiculo: 'betoneira',
      missoes,
      noInicial: NO_LARGADA,
      semente: 88,
    });
    estado = prepararMissaoAtual(estado, MAPA, { sortear }).estado;

    const eventosColetados = [];
    let verificouSetasTravadas = false;
    let passos = 0;

    while (!estado.concluido && passos < 40000) {
      if (estado.acao) {
        expect(saidasDisponiveis(estado, MAPA)).toEqual({
          cima: false, baixo: false, esquerda: false, direita: false,
        });
        verificouSetasTravadas = true;
      }
      const rota = estado.acao ? null : rotaAteAlvo(estado, MAPA);
      const entrada = estado.acao
        ? { acaoToque: estado.acao.animando <= 0 }
        : { seta: rota?.proximaSeta || null };
      const res = avancarPasseio(estado, 1 / 30, entrada, MAPA);
      estado = res.estado;
      eventosColetados.push(...res.eventos);
      passos += 1;
    }

    expect(estado.concluido).toBe(true);
    expect(verificouSetasTravadas).toBe(true);
    expect(estado.feitos.obras).toBe(2);
    expect(estado.feitos.buracos).toBe(2);
    expect(estado.obrasFeitas).toHaveLength(2);
    expect(new Set(estado.obrasFeitas).size).toBe(2);

    const etapas = eventosColetados.filter(e => e.tipo === 'obraSubiu').map(e => e.etapa);
    expect(etapas).toEqual([1, 2, 3, 1, 2, 3]);
    expect(obterVeiculo('betoneira').som).toBe('buzinaGrossa');
  });
});
