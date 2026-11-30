import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  avancarPasseio, criarEstadoInicial, criarPasseio, rotaAteAlvo, saidasDisponiveis,
} from '../rael/passeio-na-cidade/jogo.js';
import { CASAS_DO_SOCORRO, MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { falaDaMissao } from '../rael/passeio-na-cidade/missoes.js';
import { CANDIDATOS, geradorComSemente, sortearLugar } from '../rael/passeio-na-cidade/sorteio.js';
import { traseiraDoVeiculo } from '../rael/passeio-na-cidade/veiculos.js';

describe('Passeio na Cidade — P19 Etapa A3: chamado e maca (seções 1.2, 1.4, 1.5 e Apêndice A.2)', () => {
  it('missoes/socorro.js é puro (sem three, sem DOM, sem localStorage)', () => {
    const bruto = readFileSync('rael/passeio-na-cidade/missoes/socorro.js', 'utf8');
    const semComentarios = bruto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(semComentarios).not.toMatch(/\bthree\b|localStorage|document\.|window\./);
  });

  it('CANDIDATOS.socorro devolve exatamente as 7 casas de lugares.js, nenhuma loja nem o hospital (seção 1.2)', () => {
    const candidatas = CANDIDATOS.socorro(MAPA);
    expect(candidatas.map(c => c.id)).toEqual(CASAS_DO_SOCORRO.map(c => c.id));
    expect(candidatas).toHaveLength(7);

    const obstaculos = [...MAPA.arvores, ...MAPA.postes];
    for (const casa of candidatas) {
      expect(casa.tipo).toBe('casaDoSocorro');
      for (const loja of MAPA.lojas) {
        expect(Math.hypot(casa.x - loja.x, casa.z - loja.z)).toBeGreaterThan(1);
      }
      expect(Math.hypot(casa.x - MAPA.hospital.x, casa.z - MAPA.hospital.z)).toBeGreaterThan(1);
      for (const noId of casa.aresta) {
        const no = MAPA.nos[noId];
        expect(Math.hypot(casa.parada.x - no.x, casa.parada.z - no.z)).toBeGreaterThanOrEqual(4.6 - 1e-6);
      }
      for (const obs of obstaculos) {
        expect(Math.hypot(casa.paciente.x - obs.x, casa.paciente.z - obs.z)).toBeGreaterThanOrEqual(2.2 - 1e-6);
      }
    }
  });

  it('200 sementes nunca devolvem null e nunca repetem a casa nem o bicho do chamado anterior (seção 1.2 / 1.3)', () => {
    let historico = {};
    for (let s = 1; s <= 200; s += 1) {
      const sortear = geradorComSemente(s * 977 + 13);
      const estado = criarPasseio({
        nivel: 'curto',
        veiculo: 'ambulancia',
        missoes: [{ tipo: 'socorro' }, { tipo: 'garagem' }],
        sortear,
        historico,
        mapa: MAPA,
      });
      const m1 = estado.missoes[0];
      expect(m1.preparada).toBe(true);
      expect(m1.lugar).toBeTruthy();
      expect(m1.bicho).toBeTruthy();
      if (historico.socorro?.length) {
        expect(m1.lugar.id).not.toBe(historico.socorro.at(-1));
      }
      if (historico.socorroBicho?.length) {
        expect(m1.bicho).not.toBe(historico.socorroBicho.at(-1));
      }
      historico = estado.historico;
    }

    // Mudando a posição do carro (nós variados), sortearLugar nunca devolve null.
    const nos = Object.keys(MAPA.nos).slice(0, 12);
    for (let s = 1; s <= 200; s += 1) {
      const origem = nos[s % nos.length];
      const lugar = sortearLugar('socorro', {
        mapa: MAPA,
        sortear: geradorComSemente(s),
        origem,
        historico: { socorro: [CASAS_DO_SOCORRO[s % CASAS_DO_SOCORRO.length].id] },
      });
      expect(lugar).not.toBeNull();
    }
  });

  it('parada pela traseira com recuo de 1,5 m nos dois sentidos em pelo menos 3 casas (seção 1.4)', () => {
    const casos = [
      { id: 'casa-x-9z-17.9', no: 'x-22z-22', direcao: 'leste', sinal: 1 },
      { id: 'casa-x-9z-17.9', no: 'x0z-22', direcao: 'oeste', sinal: -1 },
      { id: 'casa-x6.1z4.1', no: 'x0z0', direcao: 'leste', sinal: 1 },
      { id: 'casa-x10.8z4.1', no: 'x22z0', direcao: 'oeste', sinal: -1 },
    ];
    const traseira = traseiraDoVeiculo('ambulancia');

    for (const caso of casos) {
      const lugar = CANDIDATOS.socorro(MAPA).find(c => c.id === caso.id);
      let estado = criarEstadoInicial({
        nivel: 'curto',
        veiculo: 'ambulancia',
        noInicial: caso.no,
        missoes: [{ tipo: 'socorro', lugar, bicho: 'coelho', aBordo: false, preparada: true }],
      });
      let parou = false;
      for (let i = 0; i < 1200; i += 1) {
        const rota = rotaAteAlvo(estado, MAPA);
        const res = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA);
        estado = res.estado;
        if (estado.socorro?.fase === 'maca') {
          parou = true;
          break;
        }
      }
      expect(parou).toBe(true);
      expect(estado.carro.direcao).toBe(caso.direcao);
      const a = MAPA.nos[estado.carro.trecho.de];
      const b = MAPA.nos[estado.carro.trecho.para];
      const f = estado.carro.trecho.distancia / estado.carro.trecho.comprimento;
      const centroX = a.x + (b.x - a.x) * f;
      const traseiraX = centroX - caso.sinal * traseira;
      expect(Math.abs(traseiraX - (lugar.paciente.x + caso.sinal * 1.5))).toBeLessThanOrEqual(0.05);
    }
  });

  it('ação da maca: 3 toques levam a fase a-caminho e aBordo: true, setas desligadas e lembrete aos 8 s (seção 1.5)', () => {
    const lugar = CANDIDATOS.socorro(MAPA).find(c => c.id === 'casa-x6.1z4.1');
    let estado = criarEstadoInicial({
      nivel: 'curto',
      veiculo: 'ambulancia',
      noInicial: 'x0z0',
      missoes: [{ tipo: 'socorro', lugar, bicho: 'coelho', aBordo: false, preparada: true }],
    });
    for (let i = 0; i < 600 && estado.socorro?.fase !== 'maca'; i += 1) {
      const rota = rotaAteAlvo(estado, MAPA);
      estado = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA).estado;
    }
    expect(estado.socorro?.fase).toBe('maca');
    expect(saidasDisponiveis(estado, MAPA)).toEqual({ cima: false, baixo: false, esquerda: false, direita: false });

    // Lembrete aos 8 s uma vez só.
    let lembretes = 0;
    for (let i = 0; i < 300; i += 1) {
      const res = avancarPasseio(estado, 1 / 30, {}, MAPA);
      estado = res.estado;
      lembretes += res.eventos.filter(e => e.tipo === 'acaoLembrete' && e.acao === 'maca').length;
    }
    expect(lembretes).toBe(1);

    // 3 toques com animação.
    let naMaca = 0;
    let naAmb = 0;
    for (let passo = 0; passo < 3; passo += 1) {
      const rToque = avancarPasseio(estado, 1 / 30, { acaoToque: true }, MAPA);
      estado = rToque.estado;
      naMaca += rToque.eventos.filter(e => e.tipo === 'pacienteNaMaca').length;
      for (let q = 0; q < 26; q += 1) {
        const rAnim = avancarPasseio(estado, 1 / 30, {}, MAPA);
        estado = rAnim.estado;
        naAmb += rAnim.eventos.filter(e => e.tipo === 'pacienteNaAmbulancia').length;
      }
    }
    expect(naMaca).toBe(1);
    expect(naAmb).toBe(1);
    expect(estado.socorro?.fase).toBe('a-caminho');
    expect(estado.missoes[0].aBordo).toBe(true);
    expect(estado.acao).toBeNull();
  });

  it('falas exatas do chamado com e sem número (Apêndice A.2)', () => {
    expect(falaDaMissao({ tipo: 'socorro', bicho: 'coelho', lugar: { numero: 3 }, aBordo: false }))
      .toBe('Alô, ambulância! O coelhinho precisa de ajuda na casa número três. Siga a cruz vermelha!');
    expect(falaDaMissao({ tipo: 'socorro', bicho: 'pato', lugar: { numero: null }, aBordo: false }))
      .toBe('Alô, ambulância! O patinho precisa de ajuda. Siga a cruz vermelha!');
    expect(falaDaMissao({ tipo: 'socorro', bicho: 'gato', lugar: { numero: 2 }, aBordo: true }))
      .toBe('Leve o gatinho para o hospital. Siga a cruz vermelha!');
  });
});
