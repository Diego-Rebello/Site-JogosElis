import { describe, expect, it } from 'vitest';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { avancarPasseio, criarPasseio, pularParaMissao } from '../rael/passeio-na-cidade/jogo.js';
import { tipoDaMissao } from '../rael/passeio-na-cidade/missoes.js';
import {
  aneisDaMissao,
  avancarEncaixe,
  criarEncaixe,
  criarEncaixeBandido,
  detectarChegadaNoAnel,
  poseCanonicoDoAlvo,
  posicaoMundialDoBandido,
} from '../rael/passeio-na-cidade/chegada.js';
import { resolverColisao, RAIO_CARRO } from '../rael/passeio-na-cidade/colisao.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

describe('Passeio na Cidade — anéis e encaixe na direção livre (Etapa B1)', () => {
  it('gera anéis sem sobreposição entre as casas 4 e 5 e marca apenas a certa', () => {
    const estado = criarPasseio({
      nivel: 'longo',
      direcao: 'livre',
      missoes: [{ tipo: 'casa', numero: 4 }, { tipo: 'garagem' }],
    });
    const aneis = aneisDaMissao(estado, MAPA);
    expect(aneis.length).toBe(5);
    const certos = aneis.filter(a => a.certo);
    expect(certos).toHaveLength(1);
    expect(certos[0].alvo.numero).toBe(4);

    const a4 = aneis.find(a => a.alvo.numero === 4);
    const a5 = aneis.find(a => a.alvo.numero === 5);
    const dist45 = Math.hypot(a4.x - a5.x, a4.z - a5.z);
    expect(dist45).toBeGreaterThan(a4.raio + a5.raio);
  });

  it('anel certo encaixa andando; anel errado só conta erro quando o carro para dentro dele', () => {
    const base = criarPasseio({
      nivel: 'curto',
      direcao: 'livre',
      missoes: [{ tipo: 'casa', numero: 1 }, { tipo: 'garagem' }],
    });
    const aneis = aneisDaMissao(base, MAPA);
    const errado = aneis.find(a => !a.certo);
    const certo = aneis.find(a => a.certo);

    // Passando andando por cima do anel errado: NÃO dispara erro!
    const andandoNoErrado = {
      ...base,
      carro: { ...base.carro, x: errado.x, z: errado.z, velocidade: 5.0 },
    };
    expect(detectarChegadaNoAnel(andandoNoErrado, MAPA)).toBeNull();

    // Parando dentro do anel errado: dispara erro.
    const paradoNoErrado = {
      ...base,
      carro: { ...base.carro, x: errado.x, z: errado.z, velocidade: 0.05 },
    };
    const resErro = detectarChegadaNoAnel(paradoNoErrado, MAPA);
    expect(resErro?.acao).toBe('erro');
    expect(resErro?.anel.id).toBe(errado.id);

    // Entrando andando no anel certo: dispara encaixe.
    const andandoNoCerto = {
      ...base,
      carro: { ...base.carro, x: certo.x, z: certo.z, velocidade: 6.0 },
    };
    const resCerto = detectarChegadaNoAnel(andandoNoCerto, MAPA);
    expect(resCerto?.acao).toBe('encaixar');
    expect(resCerto?.anel.id).toBe(certo.id);
  });

  it('gera anéis para loja, passageiro, balão, chave, parque, garagem, incêndio, obra, buraco, combustível e socorro', () => {
    const casos = [
      { veiculo: 'carro', tipo: 'balao' },
      { veiculo: 'carro', tipo: 'loja' },
      { veiculo: 'carro', tipo: 'levar' },
      { veiculo: 'carro', tipo: 'passageiro' },
      { veiculo: 'carro', tipo: 'chave' },
      { veiculo: 'carro', tipo: 'pulos' },
      { veiculo: 'carro', tipo: 'garagem' },
      { veiculo: 'bombeiros', tipo: 'incendio' },
      { veiculo: 'betoneira', tipo: 'obra' },
      { veiculo: 'betoneira', tipo: 'buraco' },
      { veiculo: 'tanque', tipo: 'combustivel' },
      { veiculo: 'ambulancia', tipo: 'socorro' },
    ];
    for (const c of casos) {
      if (c.tipo === 'pulos') {
        const estParque = criarPasseio({
          nivel: 'curto',
          direcao: 'livre',
          missoes: [{ tipo: 'pulos', brincadeira: 'pulos', quantidade: 3 }, { tipo: 'garagem' }],
        });
        const aneisParque = aneisDaMissao(estParque, MAPA);
        expect(aneisParque.some(a => a.certo && a.tipo === 'parque')).toBe(true);
        continue;
      }
      const ini = criarPasseio({
        nivel: 'longo',
        veiculo: c.veiculo,
        direcao: 'livre',
        sortear: geradorComSemente(42),
      });
      const est = pularParaMissao(ini, c.tipo, MAPA);
      const aneis = aneisDaMissao(est, MAPA);
      expect(aneis.some(a => a.certo), `faltou anel certo em ${c.veiculo}/${c.tipo}`).toBe(true);
    }
  });

  it('poseCanonicoDoAlvo respeita o sentido de chegada e alinha socorro (1 m antes) e combustível sem colisão', () => {
    const iniSoc = criarPasseio({
      nivel: 'curto',
      veiculo: 'ambulancia',
      direcao: 'livre',
      sortear: geradorComSemente(12),
    });
    const estSoc = pularParaMissao(iniSoc, 'socorro', MAPA);
    const alvoSoc = estSoc.missoes[estSoc.indiceMissao].lugar;

    const indoLeste = poseCanonicoDoAlvo(alvoSoc, estSoc.missoes[estSoc.indiceMissao], {
      ...estSoc,
      carro: { ...estSoc.carro, rumo: -Math.PI / 2 },
    }, MAPA);
    const indoOeste = poseCanonicoDoAlvo(alvoSoc, estSoc.missoes[estSoc.indiceMissao], {
      ...estSoc,
      carro: { ...estSoc.carro, rumo: Math.PI / 2 },
    }, MAPA);
    expect(indoLeste.direcao).not.toBe(indoOeste.direcao);
    expect(resolverColisao(MAPA, indoLeste.x, indoLeste.z, RAIO_CARRO).bateu).toBe(false);
    expect(resolverColisao(MAPA, indoOeste.x, indoOeste.z, RAIO_CARRO).bateu).toBe(false);

    // Combustível: também não colide e converge no encaixe em <= 0,95 s.
    const iniTan = criarPasseio({
      nivel: 'curto',
      veiculo: 'tanque',
      direcao: 'livre',
      sortear: geradorComSemente(15),
    });
    const estTan = pularParaMissao(iniTan, 'combustivel', MAPA);
    const alvoTan = estTan.missoes[estTan.indiceMissao].lugar;
    const poseTan = poseCanonicoDoAlvo(alvoTan, estTan.missoes[estTan.indiceMissao], estTan, MAPA);
    expect(resolverColisao(MAPA, poseTan.x, poseTan.z, RAIO_CARRO).bateu).toBe(false);

    let carro = { ...estTan.carro, x: poseTan.x - 1.5, z: poseTan.z + 0.5, rumo: poseTan.rumo + 0.4 };
    carro.encaixe = criarEncaixe(carro, poseTan, { alvo: alvoTan });
    for (let i = 0; i < 20 && carro.encaixe; i += 1) {
      carro = avancarEncaixe(carro, 0.05).carro;
    }
    expect(carro.encaixe).toBeNull();
    expect(carro.x).toBeCloseTo(poseTan.x, 4);
    expect(carro.z).toBeCloseTo(poseTan.z, 4);
    expect(carro.odometroRoda).toBeGreaterThan(0.5);
  });

  it('cria encaixe lateral do bandido livre sem colisão', () => {
    const ini = criarPasseio({
      nivel: 'curto',
      veiculo: 'policia',
      direcao: 'livre',
      sortear: geradorComSemente(7),
    });
    const est = pularParaMissao(ini, 'bandido', MAPA);
    const posB = posicaoMundialDoBandido(est.bandido, MAPA);
    expect(posB).toBeTruthy();

    const estPerto = {
      ...est,
      carro: { ...est.carro, x: posB.x - posB.fx * 3.0, z: posB.z - posB.fz * 3.0 },
    };
    const enc = criarEncaixeBandido(estPerto, est.bandido, MAPA);
    expect(enc).toBeTruthy();
    expect(enc.tipo).toBe('bandido');
    expect(resolverColisao(MAPA, enc.x1, enc.z1, RAIO_CARRO).bateu).toBe(false);
  });

  it('ambulância segurada pelo freio de segurança junto do paciente conta como chegada', () => {
    // Pose achada pelo piloto que dirige só com teclas (revisão da Fase B): ela vinha de leste,
    // puxando para a calçada do paciente. O freio de segurança a segurava a 3 m dele, fora do
    // anel; com ↑ apertado não contava como preso nem como inatividade: ficava ali para sempre.
    const base = criarPasseio({
      nivel: 'medio', veiculo: 'ambulancia', direcao: 'livre', sortear: geradorComSemente(3),
    });
    const socorro = tipoDaMissao('socorro').prepararMissao({
      estado: base, mapa: MAPA, lugarForcado: 'casa-x15.5z4.1', sortear: geradorComSemente(3),
    });
    expect(socorro.lugar.paciente).toEqual({ x: 16.18, z: 2.55 });
    let est = criarPasseio({
      nivel: 'medio',
      veiculo: 'ambulancia',
      direcao: 'livre',
      missoes: [socorro, { tipo: 'garagem' }],
      sortear: geradorComSemente(3),
    });
    est = { ...est, carro: { ...est.carro, x: 19.09, z: 1.82, rumo: 1.98, velocidade: 0 } };

    const eventos = [];
    for (let i = 0; i < 30 * 4 && !est.acao; i += 1) {
      const r = avancarPasseio(est, 1 / 30, { direcaoLivre: { frente: true } }, MAPA);
      est = r.estado;
      eventos.push(...r.eventos.map(e => e.tipo));
    }
    expect(eventos).toContain('paradaNoAlvo');
    expect(est.acao?.acao).toBe('maca');
  });

  it('a zona junto do paciente só vale para o anel certo e some com ele a bordo', () => {
    const est = pularParaMissao(
      criarPasseio({ nivel: 'curto', veiculo: 'ambulancia', direcao: 'livre', sortear: geradorComSemente(33) }),
      'socorro',
      MAPA,
    );
    const anel = aneisDaMissao(est, MAPA).find(a => a.certo);
    const pac = est.missoes[est.indiceMissao].lugar.paciente;
    expect(anel.zonaViva).toMatchObject({ x: pac.x, z: pac.z });
    const aBordo = {
      ...est,
      missoes: est.missoes.map((m, i) => (i === est.indiceMissao ? { ...m, aBordo: true } : m)),
    };
    expect(aneisDaMissao(aBordo, MAPA).every(a => !a.zonaViva)).toBe(true);
  });
});
