import { describe, expect, it } from 'vitest';
import { PASSOS_ACAO, avancarAcao, criarAcao, passosDaAcao } from '../rael/passeio-na-cidade/acao.js';
import { obterMapaGrande } from '../rael/passeio-na-cidade/bairros.js';
import { aneisDaMissao, poseCanonicoDoAlvo } from '../rael/passeio-na-cidade/chegada.js';
import { criarEstadoInicial, criarPasseio } from '../rael/passeio-na-cidade/jogo.js';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { montarDiaDaFamilia } from '../rael/passeio-na-cidade/missoes.js';
import { MISSOES_DO_DIA_POR_NIVEL } from '../rael/passeio-na-cidade/missoes/familia.js';
import { figuraDaVaga, lugaresDaFamilia } from '../rael/passeio-na-cidade/missoes/familia-lugares.js';
import { calcularRotaLivre } from '../rael/passeio-na-cidade/navegacao.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';
import {
  CHAVE_COR_DA_FAMILIA,
  CORES_DA_FAMILIA,
  FALAS_VEICULOS,
  VEICULOS,
  ehCarroDePasseio,
  ehVeiculoDeTrabalho,
  frenteDoVeiculo,
  lerCorDaFamilia,
  miniaturaDoVeiculo,
  obterCorDaFamilia,
  salvarCorDaFamilia,
  veiculoDisponivel,
} from '../rael/passeio-na-cidade/veiculos.js';

function armazenamento() {
  const dados = new Map();
  return {
    getItem: k => (dados.has(k) ? dados.get(k) : null),
    setItem: (k, v) => dados.set(k, String(v)),
  };
}

describe('Passeio na Cidade — P20 D1: carro da família', () => {
  it('é o 7.º veículo: de passeio, não de trabalho, só na direção livre', () => {
    expect(VEICULOS).toHaveLength(7);
    expect(VEICULOS[6].id).toBe('familia');
    expect(ehVeiculoDeTrabalho('familia')).toBe(false);
    expect(ehCarroDePasseio('familia')).toBe(true);
    expect(ehCarroDePasseio('carro')).toBe(true);
    expect(ehCarroDePasseio('policia')).toBe(false);
    for (const id of ['bombeiros', 'policia', 'betoneira', 'tanque', 'ambulancia']) {
      expect(ehVeiculoDeTrabalho(id)).toBe(true);
    }
    expect(ehVeiculoDeTrabalho('carro')).toBe(false);
    expect(veiculoDisponivel('familia', 'livre')).toBe(true);
    expect(veiculoDisponivel('familia', 'trilho')).toBe(false);
    expect(veiculoDisponivel('carro', 'trilho')).toBe(true);
    expect(frenteDoVeiculo('familia')).toBe(1.86);
    expect(FALAS_VEICULOS.cartao.familia).toBe('Carro da família! Escolha a cor!');
  });

  it('cinco cores, cada uma com miniatura; a escolha fica guardada', () => {
    expect(CORES_DA_FAMILIA.map(c => c.id)).toEqual(['vermelho', 'prata', 'preto', 'branco', 'azul']);
    for (const cor of CORES_DA_FAMILIA) {
      expect(cor.miniatura).toBe(`/figuras/cidade/veiculos/familia-${cor.id}.png`);
      expect(miniaturaDoVeiculo('familia', cor.id)).toBe(cor.miniatura);
    }
    expect(obterCorDaFamilia('xyz').id).toBe('vermelho');
    expect(miniaturaDoVeiculo('carro', 'azul')).toBe('/figuras/cidade/veiculos/carro.png');

    const storage = armazenamento();
    expect(lerCorDaFamilia(storage)).toBe('vermelho');
    salvarCorDaFamilia('azul', storage);
    expect(storage.getItem(CHAVE_COR_DA_FAMILIA)).toBe('azul');
    expect(lerCorDaFamilia(storage)).toBe('azul');
    salvarCorDaFamilia('roxo', storage);
    expect(lerCorDaFamilia(storage)).toBe('vermelho');
  });

  it('só o estado do carro da família ganha a cor (os outros ficam iguais aos de antes)', () => {
    expect(criarEstadoInicial({ veiculo: 'carro' })).not.toHaveProperty('corDaFamilia');
    expect(criarEstadoInicial({ veiculo: 'familia' }).corDaFamilia).toBe('vermelho');
    expect(criarEstadoInicial({ veiculo: 'familia', corDaFamilia: 'prata' }).corDaFamilia).toBe('prata');
  });

  it('o Dia da família tem cartas sem repetir e termina na garagem', () => {
    const mapa = obterMapaGrande();
    for (const nivel of ['curto', 'medio', 'longo']) {
      for (let semente = 1; semente <= 20; semente += 1) {
        const plano = montarDiaDaFamilia(nivel, geradorComSemente(semente), { mapa });
        expect(plano.missoes.at(-1)).toEqual({ tipo: 'garagem' });
        expect(plano.missoes.length).toBeGreaterThanOrEqual(MISSOES_DO_DIA_POR_NIVEL[nivel] + 1);
        expect(plano.missoes.filter(m => m.tipo === 'garagem')).toHaveLength(1);
      }
    }
    expect(montarDiaDaFamilia('livre', geradorComSemente(1), { mapa }).missoes).toEqual([]);
  });

  it('criarPasseio com o carro da família monta o Dia da família na Cidade Grande', () => {
    const mapa = obterMapaGrande();
    const estado = criarPasseio({
      nivel: 'medio', veiculo: 'familia', corDaFamilia: 'branco', direcao: 'livre', mapa,
      sortear: geradorComSemente(7),
    });
    expect(estado.veiculo).toBe('familia');
    expect(estado.corDaFamilia).toBe('branco');
    expect(estado.missoes.at(-1).tipo).toBe('garagem');
    expect(estado.missoes.every(m => m.tipo !== 'passeio')).toBe(true);
  });
});

describe('Passeio na Cidade — P20 D1: peças novas da chegada e da ação', () => {
  it('criarAcao com 3 passos fica igual ao de antes; com outro total, conta até ele', () => {
    expect(criarAcao('agua')).not.toHaveProperty('total');
    expect(passosDaAcao(criarAcao('agua'))).toBe(PASSOS_ACAO);
    let acao = criarAcao('sacolas', { total: 5 });
    expect(acao.total).toBe(5);
    const passos = [];
    for (let i = 0; i < 200 && acao; i += 1) {
      const r = avancarAcao(acao, 0.1, { acaoToque: i % 8 === 0 });
      for (const e of r.eventos) if (e.tipo === 'acaoPasso') passos.push(`${e.passo}/${e.total}`);
      acao = r.acao;
    }
    expect(acao).toBeNull();
    expect(passos).toEqual(['1/5', '2/5', '3/5', '4/5', '5/5']);
  });

  it('lugares da família existem na Cidade Grande e não no mapa de hoje', () => {
    const grande = lugaresDaFamilia(obterMapaGrande());
    expect(grande.posto?.parada).toBeTruthy();
    expect(grande.vagasDoMercado).toHaveLength(8);
    expect(grande.vagasDoMercado.map(v => v.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(grande.escola?.parada).toBeTruthy();
    expect(grande.terminal?.parada).toBeTruthy();
    expect(grande.sorveteria?.anel).toBeTruthy();
    const hoje = lugaresDaFamilia(MAPA);
    expect(hoje.posto).toBeNull();
    expect(hoje.vagasDoMercado).toEqual([]);
    expect(figuraDaVaga('estrela').artigo).toBe('da');
  });

  it('alvo com poses: o encaixe escolhe a pose de rumo mais perto do carro', () => {
    const alvo = {
      id: 'teste', parada: { x: 0, z: 0 },
      poses: [{ x: 1, z: 2, rumo: 0 }, { x: -1, z: -2, rumo: Math.PI }],
    };
    const indoNorte = poseCanonicoDoAlvo(alvo, null, { carro: { rumo: 0.2 } });
    expect(indoNorte).toMatchObject({ x: 1, z: 2 });
    const indoSul = poseCanonicoDoAlvo(alvo, null, { carro: { rumo: 3 } });
    expect(indoSul).toMatchObject({ x: -1, z: -2 });
  });

  it('a rota livre termina no meio do anel quando o alvo sai da rua', () => {
    const mapa = obterMapaGrande();
    const vaga = lugaresDaFamilia(mapa).vagasDoMercado[0];
    const estado = criarPasseio({ nivel: 'livre', direcao: 'livre', mapa });
    const rota = calcularRotaLivre(estado, vaga, mapa);
    const fim = rota.pontos.at(-1);
    expect(fim.x).toBeCloseTo(vaga.anel.x, 6);
    expect(fim.z).toBeCloseTo(vaga.anel.z, 6);
  });

  it('missão sem tipo que trave o carro continua com anéis (aneisDaMissao segue igual)', () => {
    const estado = criarEstadoInicial({ veiculo: 'carro', missoes: [{ tipo: 'casa', numero: 1 }] });
    expect(Array.isArray(aneisDaMissao(estado, MAPA))).toBe(true);
  });
});
