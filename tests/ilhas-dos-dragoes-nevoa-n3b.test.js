// N3B — A dança das abelhas: ângulo em relação ao Sol em todas as horas, deriva de 20 s, 17h59→18h e robô no Desafio.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  FLORES_DANCA, ilhasDoAlemProntas,
  rumoDoSol, anguloDaDanca, tempoDaDanca,
  abrirDancaAbelha, florAlvoAtualDanca, solNaBussola, tentarFlorDanca,
} = pedacoAlem;

const diffAng = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

function fixtureDanca(hora = 9, nivel = 'desafio') {
  return {
    ...criarFixtureAlem({
      nivel,
      alem: criarAlem('duas-ilhas', {
        mesa: ['passagem', 'acampamento', 'pegadas', 'jardim'],
        farois: ['pegadas'],
        daVez: 'jardim',
        ilhas: {
          pegadas: { etapa: 'fim', feitos: [], dados: {} },
          jardim: { etapa: 'danca', feitos: [], dados: {} },
        },
      }),
    }),
    relogio: { dia: 51, hora },
  };
}

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras(ilhasDoAlemProntas());
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N3B — a dança das abelhas', () => {
  it('todas as flores da dança ficam a >= 40° uma da outra', () => {
    for (let i = 0; i < FLORES_DANCA.length; i += 1) {
      for (let j = i + 1; j < FLORES_DANCA.length; j += 1) {
        expect(diffAng(FLORES_DANCA[i].rumo, FLORES_DANCA[j].rumo)).toBeGreaterThanOrEqual(40);
      }
    }
  });

  it('de 6h às 18h (de 10 em 10 min, inclusive 12h), o rumo lido aponta para a flor certa', () => {
    const boas = FLORES_DANCA.filter(f => f.boa);
    for (let min = 6 * 60; min < 18 * 60; min += 10) {
      const hora = min / 60;
      const sol = rumoDoSol(hora);
      for (const flor of boas) {
        const ang = anguloDaDanca(flor.rumo, hora);
        const lido = ((sol + ang) % 360 + 360) % 360;
        expect(diffAng(lido, flor.rumo)).toBeLessThanOrEqual(10);
        const maisPerto = [...FLORES_DANCA].sort((a, b) => diffAng(a.rumo, lido) - diffAng(b.rumo, lido))[0];
        expect(maisPerto.id).toBe(flor.id);
      }
    }
    expect(diffAng(rumoDoSol(12), 0)).toBeLessThan(0.5);
  });

  it('o Sol andando 20 s no caminho não troca a flor mais perto do rumo lido', () => {
    const hora = 12; // onde o Sol anda mais rápido (~0,53°/s)
    const solAntes = rumoDoSol(hora);
    const solDepois = rumoDoSol(hora + 20 / 60);
    expect(diffAng(solAntes, solDepois)).toBeLessThan(20);
    for (const flor of FLORES_DANCA.filter(f => f.boa)) {
      const ang = anguloDaDanca(flor.rumo, hora);
      const lidoAntes = ((solAntes + ang) % 360 + 360) % 360;
      const maisPerto = [...FLORES_DANCA].sort((a, b) => diffAng(a.rumo, lidoAntes) - diffAng(b.rumo, lidoAntes))[0];
      expect(maisPerto.id).toBe(flor.id);
    }
  });

  it('das 18h às 6h as abelhas dormem; abrir às 17h59 e fechar às 18h não trava', () => {
    expect(abrirDancaAbelha(fixtureDanca(22)).podeAbrir).toBe(false);
    expect(abrirDancaAbelha(fixtureDanca(3)).podeAbrir).toBe(false);
    const abriu = abrirDancaAbelha(fixtureDanca(17 + 59 / 60));
    expect(abriu.podeAbrir).toBe(true);
    const fechou = { ...abriu.estado, relogio: { dia: 51, hora: 18 } };
    expect(tentarFlorDanca(fechou, florAlvoAtualDanca(fechou).id).acertou).toBe(true);
  });

  it('no Desafio, o 1.º engano liga o Sol na bússola e não trava', () => {
    let est = fixtureDanca(10, 'desafio');
    expect(solNaBussola(est)).toBe(false);
    const erro = tentarFlorDanca(est, 'danca-falsa-1');
    expect(erro.acertou).toBe(false);
    est = erro.estado;
    expect(solNaBussola(est)).toBe(true);
  });

  it('robô acha as 3 flores no Desafio lendo só o ângulo e o tempo da dança', () => {
    let est = fixtureDanca(10.5, 'desafio');
    for (let k = 0; k < 3; k += 1) {
      const d = abrirDancaAbelha(est);
      expect(d.podeAbrir).toBe(true);
      const sol = rumoDoSol(d.hora);
      const ang = anguloDaDanca(d.flor.rumo, d.hora);
      const tempo = tempoDaDanca(d.flor.distancia);
      const rumoLido = ((sol + ang) % 360 + 360) % 360;
      const distLida = tempo * 40;
      const escolhida = FLORES_DANCA.find(f => diffAng(f.rumo, rumoLido) < 1 && Math.abs(f.distancia - distLida) < 1);
      expect(escolhida).toBeTruthy();
      const res = tentarFlorDanca(d.estado, escolhida.id);
      expect(res.acertou).toBe(true);
      est = res.estado;
    }
    expect(est.alem.ilhas.jardim.etapa).toBe('polen');
    expect(est.alem.ilhas.jardim.feitos).toEqual(expect.arrayContaining(['flor-1', 'flor-2', 'flor-3']));
  });
});
