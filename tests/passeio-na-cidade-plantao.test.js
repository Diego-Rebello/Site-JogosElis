import { describe, expect, it } from 'vitest';
import { FALAS_LEMBRETE_ACAO } from '../rael/passeio-na-cidade/acao.js';
import { avancarPasseio, criarPasseio, rotaAteAlvo } from '../rael/passeio-na-cidade/jogo.js';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { falaDaMissao, falaDeAcerto } from '../rael/passeio-na-cidade/missoes.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';
import { FALAS_VEICULOS, montarPlantao } from '../rael/passeio-na-cidade/veiculos.js';
import { DODOIS } from '../rael/passeio-na-cidade/missoes/socorro.js';

const VEICULOS_TRABALHO = ['bombeiros', 'policia', 'betoneira', 'tanque', 'ambulancia'];
const NIVEIS = ['curto', 'medio', 'longo'];
const SEMENTES = [101, 202, 303, 404, 505];

function rodarPlantaoCompleto(veiculo, nivel, semente) {
  const sortear = geradorComSemente(semente);
  let estado = criarPasseio({ nivel, veiculo, sortear, mapa: MAPA });
  let passos = 0;

  while (!estado.concluido && passos < 45000) {
    let entrada;
    if (estado.socorro?.fase === 'consulta') {
      const m = estado.missoes[estado.indiceMissao];
      entrada = { cuidado: DODOIS[m?.dodoi]?.cuidado || 'curativo' };
    } else if (estado.acao) {
      entrada = { acaoToque: estado.acao.animando <= 0 };
    } else {
      entrada = { seta: rotaAteAlvo(estado, MAPA)?.proximaSeta || null };
    }
    estado = avancarPasseio(estado, 1 / 30, entrada, MAPA).estado;
    passos += 1;
  }
  return estado;
}

describe('Passeio na Cidade — plantões e falas da Fase B (Etapa B6)', () => {
  it('montarPlantao segue exatamente quantidades, ordem e abertura de ponte/portão por nível', () => {
    expect(montarPlantao('bombeiros', 'curto').missoes.map(m => m.tipo)).toEqual(['incendio', 'incendio', 'garagem']);
    expect(montarPlantao('bombeiros', 'medio').missoes.map(m => m.tipo)).toEqual(['incendio', 'incendio', 'incendio', 'garagem']);
    expect(montarPlantao('bombeiros', 'longo').missoes.map(m => m.tipo)).toEqual(['incendio', 'incendio', 'incendio', 'incendio', 'garagem']);

    expect(montarPlantao('policia', 'curto').missoes.map(m => m.tipo)).toEqual(['bandido', 'garagem']);
    expect(montarPlantao('policia', 'medio').missoes.map(m => m.tipo)).toEqual(['bandido', 'bandido', 'garagem']);
    expect(montarPlantao('policia', 'longo').missoes.map(m => m.tipo)).toEqual(['bandido', 'bandido', 'bandido', 'garagem']);

    expect(montarPlantao('betoneira', 'curto').missoes.map(m => m.tipo)).toEqual(['obra', 'buraco', 'garagem']);
    expect(montarPlantao('betoneira', 'medio').missoes.map(m => m.tipo)).toEqual(['obra', 'buraco', 'obra', 'garagem']);
    expect(montarPlantao('betoneira', 'longo').missoes.map(m => m.tipo)).toEqual(['obra', 'buraco', 'obra', 'buraco', 'garagem']);

    expect(montarPlantao('tanque', 'curto').missoes.map(m => m.tipo)).toEqual(['combustivel', 'combustivel', 'garagem']);
    expect(montarPlantao('tanque', 'medio').missoes.map(m => m.tipo)).toEqual(['combustivel', 'combustivel', 'combustivel', 'garagem']);
    expect(montarPlantao('tanque', 'longo').missoes.map(m => m.tipo)).toEqual(['combustivel', 'combustivel', 'combustivel', 'combustivel', 'garagem']);

    expect(montarPlantao('ambulancia', 'curto').missoes.map(m => m.tipo)).toEqual(['socorro', 'socorro', 'garagem']);
    expect(montarPlantao('ambulancia', 'medio').missoes.map(m => m.tipo)).toEqual(['socorro', 'socorro', 'socorro', 'garagem']);
    expect(montarPlantao('ambulancia', 'longo').missoes.map(m => m.tipo)).toEqual(['socorro', 'socorro', 'socorro', 'socorro', 'garagem']);

    for (const v of VEICULOS_TRABALHO) {
      const p = montarPlantao(v, 'curto');
      expect(p.ponteBaixa).toBe(true);
      expect(p.portaoAberto).toBe(true);
      expect(p.baloesVisiveis).toEqual([]);
      expect(montarPlantao(v, 'livre').missoes).toEqual([]);
    }
  });

  it('falas exatas de largada, fim do último pedido, garagem e lembretes de ação (Apêndice A)', () => {
    expect(FALAS_VEICULOS.largada).toEqual({
      bombeiros: 'Plantão dos bombeiros! Vamos ajudar a cidade.',
      policia: 'Plantão da polícia! Vamos cuidar da cidade.',
      betoneira: 'Plantão da betoneira! Vamos construir.',
      tanque: 'Plantão do caminhão-tanque! Vamos abastecer.',
      ambulancia: 'Plantão da ambulância! Vamos cuidar de quem precisa.',
      familia: 'Dia da família! Vamos passear de carro.',
      helicoptero: 'Plantão do helicóptero! Aperta a seta para cima para decolar.',
    });
    expect(FALAS_LEMBRETE_ACAO).toEqual({
      agua: 'Aperta o botão da água!',
      cimento: 'Aperta o botão do cimento!',
      combustivel: 'Aperta o botão para abastecer!',
      maca: 'Aperta o botão da maca!',
      gasolina: 'Aperta o botão para encher o tanque!',
      sacolas: 'Aperta o botão das sacolas!',
      cesta: 'Aperta o botão da cesta!',
      balde: 'Aperta o botão da água!',
      gancho: 'Aperta o botão do gancho!',
      soltar: 'Aperta o botão para soltar a caixa!',
      foto: 'Aperta o botão da foto!',
    });

    const garagem = { tipo: 'garagem' };
    expect(falaDaMissao(garagem, { veiculo: 'carro' })).toBe('Agora leve o carrinho para a garagem!');
    expect(falaDeAcerto(garagem, null, { veiculo: 'carro' })).toBe('Chegou em casa! Que passeio legal!');

    for (const v of VEICULOS_TRABALHO) {
      expect(falaDaMissao(garagem, { veiculo: v })).toBe('Plantão terminado! Vamos voltar para a garagem.');
      expect(falaDeAcerto(garagem, null, { veiculo: v })).toBe('Que plantão! Você ajudou a cidade inteira!');
    }
  });

  it('75 plantões do robô (5 veículos × 3 níveis × 5 sementes) terminam sempre na garagem', () => {
    let executados = 0;
    for (const veiculo of VEICULOS_TRABALHO) {
      for (const nivel of NIVEIS) {
        const idx = { curto: 0, medio: 1, longo: 2 }[nivel];
        for (const semente of SEMENTES) {
          const fim = rodarPlantaoCompleto(veiculo, nivel, semente);
          executados += 1;

          expect(fim.concluido).toBe(true);
          expect(fim.ponte.baixa).toBe(true);
          expect(fim.portao.aberto).toBe(true);
          expect(fim.baloesNoCarro).toEqual([]);
          expect(fim.feitos.veiculos).toEqual([veiculo]);

          if (veiculo === 'bombeiros') {
            expect(fim.feitos.incendios).toBe([2, 3, 4][idx]);
          } else if (veiculo === 'policia') {
            expect(fim.feitos.bandidos).toBe([1, 2, 3][idx]);
          } else if (veiculo === 'betoneira') {
            const esperadasObras = [1, 2, 2][idx];
            const esperadosBuracos = [1, 1, 2][idx];
            expect(fim.feitos.obras).toBe(esperadasObras);
            expect(fim.feitos.buracos).toBe(esperadosBuracos);
            expect(new Set(fim.obrasFeitas).size).toBe(esperadasObras);
          } else if (veiculo === 'tanque') {
            expect(fim.feitos.abastecidos).toBe([2, 3, 4][idx]);
          } else if (veiculo === 'ambulancia') {
            expect(fim.feitos.pacientes).toBe([2, 3, 4][idx]);
            expect(fim.feitos.consultas).toBe([2, 3, 4][idx]);
          }
        }
      }
    }
    expect(executados).toBe(75);
  }, 30000);
});
