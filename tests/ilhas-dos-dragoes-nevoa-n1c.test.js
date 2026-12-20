// N1C — o acampamento: alturas, não sobreposição, sono, companhia e HUD V9.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { folhaDe } from '../Games/ilhas-dos-dragoes/folhas.js';
import { acaoPerto, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarObstaculos } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  ACAMPAMENTO, PECAS_DO_ACAMPAMENTO, RAIO_DO_E, ilhaDasPegadas,
  obstaculosDoAlem, dormirNoAcampamento, atualizar,
  prepararSaidaDaTravessia,
} = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N1C — terreno e peças do acampamento', () => {
  it('todas as peças ficam no chão plano do terraço (3,00 m ± 5 cm) e nenhuma dentro de outra', () => {
    const nomes = ['fogueira', 'barraca', 'mesa', 'amigo', 'pouso', 'bandeira'];
    for (const nome of nomes) {
      const p = PECAS_DO_ACAMPAMENTO[nome];
      const h = alturaDoTerreno(p.x, p.z);
      expect(Math.abs(h - ACAMPAMENTO.altura), nome).toBeLessThanOrEqual(0.05);
    }
    const pontos = nomes.map(n => [n, PECAS_DO_ACAMPAMENTO[n]]);
    for (let i = 0; i < pontos.length; i += 1) {
      for (let j = i + 1; j < pontos.length; j += 1) {
        const [na, a] = pontos[i];
        const [nb, b] = pontos[j];
        expect(Math.hypot(a.x - b.x, a.z - b.z), `${na}×${nb}`).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it('as 4 peças sólidas do acampamento entram em criarObstaculos(2)', () => {
    const obs = obstaculosDoAlem();
    expect(obs).toHaveLength(4);
    const lista = criarObstaculos(2);
    for (const tipo of ['barraca', 'fogueira', 'mesaDoMapa', 'bandeiraAcamp']) {
      expect(lista.some(o => o.tipo === tipo)).toBe(true);
    }
  });
});

describe('N1C — dormir, descobrir o acampamento e ações do E', () => {
  it('pousar a até 12 m da fogueira conclui acampamento e descobre o-acampamento', () => {
    const base = criarFixtureAlem({
      alem: criarAlem('acampamento'),
      posicao: { x: PECAS_DO_ACAMPAMENTO.pouso.x, y: 3, z: PECAS_DO_ACAMPAMENTO.pouso.z, modo: 'chao' },
    });
    const r = atualizar(base, {}, 0.1);
    expect(r.estado.alem.etapa).toBe('mesa');
    expect(r.estado.caderno['o-acampamento']).toBeTruthy();
    expect(r.eventos.some(ev => ev.tipo === 'balaoAcampamento')).toBe(true);
  });

  it('E escolhe a ação mais perto (Mesa 6 m, fogueira 6 m no chão, amigo 8 m)', () => {
    const mesa = PECAS_DO_ACAMPAMENTO.mesa;
    const fog = PECAS_DO_ACAMPAMENTO.fogueira;
    const amg = PECAS_DO_ACAMPAMENTO.amigo;
    const pertoMesa = criarFixtureAlem({ alem: criarAlem('mesa'), posicao: { x: mesa.x, y: 3, z: mesa.z + 2, modo: 'chao' } });
    expect(acaoPerto(pertoMesa)?.tipo).toBe('alem-mesa');
    const pertoFog = criarFixtureAlem({ alem: criarAlem('mesa'), posicao: { x: fog.x, y: 3, z: fog.z + 2, modo: 'chao' } });
    expect(acaoPerto(pertoFog)?.tipo).toBe('alem-dormir');
    const pertoAmg = criarFixtureAlem({ alem: criarAlem('mesa'), posicao: { x: amg.x, y: 3, z: amg.z - 2, modo: 'chao' } });
    expect(acaoPerto(pertoAmg)?.tipo).toBe('alem-amigo');
  });

  it('dormir às 22 h leva às 6 h do dia seguinte; de dia leva às 19 h; acorda no pouso sem mexer na Ilha Misteriosa', () => {
    const noite = criarFixtureAlem({
      alem: criarAlem('mesa'),
      posicao: { x: PECAS_DO_ACAMPAMENTO.fogueira.x, y: 3, z: PECAS_DO_ACAMPAMENTO.fogueira.z + 2, modo: 'chao' },
    });
    const ilhaAntes = JSON.stringify(noite.ilhaNova);

    const rNoite = dormirNoAcampamento({ ...noite, relogio: { dia: 51, hora: 22 } });
    expect(rNoite.estado.relogio).toEqual({ dia: 52, hora: 6 });
    expect(rNoite.estado.posicao.x).toBe(PECAS_DO_ACAMPAMENTO.pouso.x);
    expect(rNoite.estado.posicao.z).toBe(PECAS_DO_ACAMPAMENTO.pouso.z);
    expect(JSON.stringify(rNoite.estado.ilhaNova)).toBe(ilhaAntes);

    const rDia = dormirNoAcampamento({ ...noite, relogio: { dia: 51, hora: 10 } });
    expect(rDia.estado.relogio).toEqual({ dia: 51, hora: 19 });
    expect(JSON.stringify(rDia.estado.ilhaNova)).toBe(ilhaAntes);
  });

  it('com o dragão-folha voando junto na folha 1, ele espera no acampamento e volta depois', () => {
    const base = {
      ...criarFixtureAlem({ alem: criarAlem('passagem'), posicao: { x: 700, y: 30, z: 0, direcao: 90, modo: 'voo' } }),
      companhia: 'folha',
    };
    const ida = prepararSaidaDaTravessia(base, 'ida');
    expect(folhaDe(ida.estado.posicao.x)).toBe(2);
    expect(ida.estado.companhia).toBeNull();
    expect(ida.estado.alem.companhiaDeCasa).toBe('folha');

    const volta = prepararSaidaDaTravessia({
      ...ida.estado,
      posicao: { ...ida.estado.posicao, x: 900, z: 0, direcao: 270, modo: 'voo' },
    }, 'volta');
    expect(volta.estado.companhia).toBe('folha');
    expect(volta.estado.alem.companhiaDeCasa).toBeNull();
  });

  it('robô pousa na praia vindo da passagem e anda até a fogueira sem prender', () => {
    let estado = criarFixtureAlem({
      alem: criarAlem('acampamento'),
      posicao: { x: 915, y: 20, z: 20, direcao: 90, modo: 'voo', velocidade: 15 },
    });
    for (let i = 0; i < 400; i += 1) {
      const dx = PECAS_DO_ACAMPAMENTO.fogueira.x - estado.posicao.x;
      const dz = PECAS_DO_ACAMPAMENTO.fogueira.z - estado.posicao.z;
      const d = Math.hypot(dx, dz);
      if (d <= 6) break;
      const direcao = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
      estado = { ...estado, posicao: { ...estado.posicao, direcao } };
      const descer = d < 40 && estado.posicao.modo === 'voo';
      estado = passo(estado, { frente: true, descer }, 0.1).estado;
    }
    const distFinal = Math.hypot(
      estado.posicao.x - PECAS_DO_ACAMPAMENTO.fogueira.x,
      estado.posicao.z - PECAS_DO_ACAMPAMENTO.fogueira.z,
    );
    expect(distFinal).toBeLessThanOrEqual(RAIO_DO_E.fogueira + 6);
  });
});
