// N1B — a passagem: parede, faixa, travessia, salvamento, V5 e “Voltar para o Ninho”.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { criarEstadoAlem } from '../Games/ilhas-dos-dragoes/alem-base.js';
import { folhaDe } from '../Games/ilhas-dos-dragoes/folhas.js';
import { passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  PASSAGEM, vaiAtravessar, saidaDaPassagem, prepararSaidaDaTravessia,
  prepararVoltaAoNinho, reverterTravessiaSemSalvar, atualizarFolha1,
} = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N1B — regras da passagem', () => {
  it('faixa inteira z de -160 a 160 atravessa; fora (±170), de costas, >80°, nadando, mergulhando e a pé não', () => {
    expect(vaiAtravessar({ x: 700, z: -160, direcao: 90, modo: 'voo' }, true)).toBe('ida');
    expect(vaiAtravessar({ x: 700, z: 160, direcao: 90, modo: 'voo' }, true)).toBe('ida');
    expect(vaiAtravessar({ x: 700, z: 170, direcao: 90, modo: 'voo' }, true)).toBeNull();
    expect(vaiAtravessar({ x: 700, z: -170, direcao: 90, modo: 'voo' }, true)).toBeNull();

    expect(vaiAtravessar({ x: 700, z: 0, direcao: 270, modo: 'voo' }, true)).toBeNull();
    expect(vaiAtravessar({ x: 700, z: 0, direcao: 0, modo: 'voo' }, true)).toBeNull(); // 90°
    expect(vaiAtravessar({ x: 700, z: 0, direcao: 10, modo: 'voo' }, true)).toBe('ida'); // 80°
    expect(vaiAtravessar({ x: 700, z: 0, direcao: 90, modo: 'nadando' }, true)).toBeNull();
    expect(vaiAtravessar({ x: 700, z: 0, direcao: 90, modo: 'mergulho' }, true)).toBeNull();
    expect(vaiAtravessar({ x: 700, z: 0, direcao: 90, modo: 'chao' }, true)).toBeNull();
    expect(vaiAtravessar({ x: 700, z: 0, direcao: 90, modo: 'voo' }, false)).toBeNull();

    expect(vaiAtravessar({ x: 900, z: 0, direcao: 270, modo: 'voo' }, true)).toBe('volta');
    expect(vaiAtravessar({ x: 900, z: 0, direcao: 90, modo: 'voo' }, true)).toBeNull();
  });

  it('robô atravessa e volta 10 vezes, salvando e carregando em cada lado', () => {
    let estado = criarFixtureAlem({
      alem: criarAlem('passagem'),
      posicao: { x: 695, y: 30, z: 25, direcao: 90, modo: 'voo', velocidade: 20 },
    });
    estado = { ...estado, companhia: 'brasa' };
    const horaOriginal = estado.relogio.hora;
    const diaOriginal = estado.relogio.dia;

    for (let i = 0; i < 10; i += 1) {
      // ida
      estado = { ...estado, posicao: { ...estado.posicao, x: 700, z: 25, y: 30, direcao: 90, modo: 'voo' } };
      const ladoIda = vaiAtravessar(estado.posicao, estado.alem.aberta);
      expect(ladoIda).toBe('ida');
      const ida = prepararSaidaDaTravessia(estado, ladoIda);
      estado = carregar(serializar(ida.estado)).estado;
      expect(folhaDe(estado.posicao.x)).toBe(2);
      expect(estado.posicao.z).toBe(25);
      expect(estado.posicao.y).toBeGreaterThanOrEqual(PASSAGEM.alturaDeSaida[0]);
      expect(estado.posicao.y).toBeLessThanOrEqual(PASSAGEM.alturaDeSaida[1]);
      expect(estado.companhia).toBeNull();
      expect(estado.alem.companhiaDeCasa).toBe('brasa');
      if (i === 0) {
        expect(estado.alem.etapa).toBe('acampamento');
        expect(estado.caderno['a-passagem']).toBeTruthy();
        expect(ida.falaCortina).toContain('branquinho');
      }

      // volta
      estado = { ...estado, posicao: { ...estado.posicao, x: 900, z: 25, y: 30, direcao: 270, modo: 'voo' } };
      const ladoVolta = vaiAtravessar(estado.posicao, estado.alem.aberta);
      expect(ladoVolta).toBe('volta');
      const volta = prepararSaidaDaTravessia(estado, ladoVolta);
      estado = carregar(serializar(volta.estado)).estado;
      expect(folhaDe(estado.posicao.x)).toBe(1);
      expect(estado.posicao.z).toBe(25);
      expect(estado.companhia).toBe('brasa');
      expect(estado.alem.companhiaDeCasa).toBeNull();
    }
    expect(estado.relogio.dia).toBe(diaOriginal);
    expect(estado.relogio.hora).toBe(horaOriginal);
  });

  it('altura de saída fica presa entre 14 e 60 m', () => {
    expect(saidaDaPassagem('ida', { z: 0, y: 5 }).y).toBe(14);
    expect(saidaDaPassagem('ida', { z: 0, y: 95 }).y).toBe(60);
    expect(saidaDaPassagem('ida', { z: 0, y: 32 }).y).toBe(32);
  });

  it('com a névoa fechada, voar para leste em z = 0 para antes da divisa', () => {
    let estado = criarFixtureAlem({
      alem: criarEstadoAlem(),
      posicao: { x: 680, y: 30, z: 0, direcao: 90, modo: 'voo', velocidade: 20 },
    });
    for (let i = 0; i < 60; i += 1) {
      estado = passo(estado, { frente: true }, 0.2).estado;
    }
    expect(estado.posicao.x).toBeLessThanOrEqual(780);
    expect(folhaDe(estado.posicao.x)).toBe(1);
  });

  it('descobre nevoa-do-mar a até 250 m e avisa ao nadar na faixa (no máximo 1x/20s)', () => {
    const perto = criarFixtureAlem({
      alem: criarAlem('passagem'),
      posicao: { x: 500, y: 25, z: 0, direcao: 90, modo: 'voo' },
    });
    const r = atualizarFolha1(perto, {}, 0.1);
    expect(r.estado.caderno['nevoa-do-mar']).toBeTruthy();

    const nadando = { ...r.estado, tempoDeJogo: 200, posicao: { ...r.estado.posicao, x: 705, y: 0, z: 0, modo: 'nadando' } };
    const a1 = atualizarFolha1(nadando, {}, 0.1);
    expect(a1.eventos.some(ev => ev.chave === 'alem-so-voando')).toBe(true);
    const a2 = atualizarFolha1({ ...a1.estado, tempoDeJogo: 210 }, {}, 0.1);
    expect(a2.eventos.some(ev => ev.chave === 'alem-so-voando')).toBe(false);
    const a3 = atualizarFolha1({ ...a1.estado, tempoDeJogo: 221 }, {}, 0.1);
    expect(a3.eventos.some(ev => ev.chave === 'alem-so-voando')).toBe(true);
  });

  it('V5: se salvar falhar, reverte virando 180° e recuando 10 m', () => {
    const base = criarFixtureAlem({
      alem: criarAlem('passagem'),
      posicao: { x: 700, y: 30, z: 0, direcao: 90, modo: 'voo' },
    });
    const rev = reverterTravessiaSemSalvar(base, 'ida');
    expect(rev.estado.posicao.x).toBe(PASSAGEM.ida.x - 10);
    expect(rev.estado.posicao.direcao).toBe(270);
    expect(rev.falaCoruja).toContain('não abriu agora');
  });

  it('Voltar para o Ninho devolve a companhia e acorda no chão do Ninho', () => {
    const naFolha2 = criarFixtureAlem({
      alem: criarAlem('acampamento', { companhiaDeCasa: 'folha' }),
      posicao: { x: 1094, y: 3, z: 20, direcao: 0, modo: 'chao' },
    });
    const res = prepararVoltaAoNinho(naFolha2);
    expect(folhaDe(res.estado.posicao.x)).toBe(1);
    expect(res.estado.posicao.modo).toBe('chao');
    expect(res.estado.companhia).toBe('folha');
    expect(res.estado.alem.companhiaDeCasa).toBeNull();
  });

  it('nunca deixa a posição entre 780 e 820 após prepararSaidaDaTravessia ou salvar/recarregar', () => {
    for (const [lado, x] of [['ida', 700], ['volta', 900]]) {
      const base = criarFixtureAlem({
        alem: criarAlem('passagem'),
        posicao: { x, y: 30, z: 0, direcao: lado === 'ida' ? 90 : 270, modo: 'voo' },
      });
      const sai = prepararSaidaDaTravessia(base, lado).estado;
      const rec = carregar(serializar(sai)).estado;
      expect(rec.posicao.x <= 780 || rec.posicao.x >= 820).toBe(true);
    }
  });
});
