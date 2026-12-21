// N2A — a Ilha das Pegadas definitiva, posto do amigo, farol apagado e corte da névoa.
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { alturaDaIlhaDasPegadas as alturaR4 } from '../docs/planos/j16-nevoa-r4/ilha-das-pegadas.js';
import { criarCenaDoAlem } from '../Games/ilhas-dos-dragoes/cena/alem.js';
import { passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, criarSorteio, definirIlhasExtras, inclinacao } from '../Games/ilhas-dos-dragoes/mundo.js';
import { espalharMundo } from '../Games/ilhas-dos-dragoes/espalhamento.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  ILHA_DAS_PEGADAS, ILHAS_DO_ALEM, LUGARES_PEGADAS, RIO_PEGADAS,
  ILHAS_PRONTAS, ilhaPronta, ilhaVisivelNaNevoa, rumoDoFarol,
  alturaDaIlhaDasPegadas, ilhaDasPegadas, PECAS_DO_ACAMPAMENTO,
} = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N2A — relevo e praia oeste', () => {
  it('alturas da praia oeste (x < 1130) são iguais às da R4', () => {
    for (let x = 1000; x < 1130; x += 3) {
      for (let z = -180; z <= 220; z += 5) {
        const a = alturaR4(x, z);
        const b = alturaDaIlhaDasPegadas(x, z);
        if (a === -Infinity && b === -Infinity) continue;
        expect(b).toBe(a);
      }
    }
  });

  it('o rio tem trecho fundo (> 1,2 m) e um raso de até 1 m no caminho da manada', () => {
    expect(alturaDaIlhaDasPegadas(1266, 46)).toBeLessThan(-1.2);
    const fundoRaso = alturaDaIlhaDasPegadas(RIO_PEGADAS.raso.x, RIO_PEGADAS.raso.z);
    expect(fundoRaso).toBeGreaterThanOrEqual(-1.0);
    expect(fundoRaso).toBeLessThan(0);
  });

  it('cada lugar de missão fica no seco, inclinação < 0,35 e >= 4 m de pedra e árvore', () => {
    const { porIlha } = espalharMundo([], 2);
    const itens = porIlha.pegadas ?? [];
    for (const [nome, p] of Object.entries(LUGARES_PEGADAS)) {
      if (nome === 'raso') continue;
      expect(alturaDoTerreno(p.x, p.z), nome).toBeGreaterThan(2.5);
      expect(inclinacao(p.x, p.z), nome).toBeLessThan(0.35);
      for (const it of itens) {
        expect(Math.hypot(it.x - p.x, it.z - p.z), `${nome}×${it.tipo}`).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('o rumo do farol das Pegadas até a ilha do Dragão-Névoa dá 90° (< 0,5° de erro)', () => {
    expect(Math.abs(rumoDoFarol('pegadas') - 90)).toBeLessThan(0.5);
  });
});

describe('N2A — corte da névoa e ILHAS_PRONTAS (W16 / W18)', () => {
  it('em 2.000 posições, nada some a menos de 98% da névoa', () => {
    const sorteio = criarSorteio(4242);
    for (let i = 0; i < 2000; i += 1) {
      const fimNevoa = 430 + sorteio() * 220;
      const pos = { x: 800 + sorteio() * 1600, z: -800 + sorteio() * 1600 };
      const distBorda = Math.hypot(ILHA_DAS_PEGADAS.x - pos.x, ILHA_DAS_PEGADAS.z - pos.z) - ILHA_DAS_PEGADAS.raio;
      if (distBorda <= fimNevoa * 0.98) {
        expect(ilhaVisivelNaNevoa(ILHAS_DO_ALEM.pegadas, pos, fimNevoa)).toBe(true);
      }
    }
  });

  it('sem o Buraco Azul em ILHAS_PRONTAS, nada dele é montado na cena', () => {
    expect(ILHAS_PRONTAS).toEqual(['pegadas', 'jardim', 'azul', 'nevoa']);
    expect(ilhaPronta('azul')).toBe(true);
    const cena = new THREE.Scene();
    const alemCena = criarCenaDoAlem(cena, { folha: 2 });
    const nomes = alemCena.grupo.children.map(c => c.name);
    expect(nomes).toContain('alem-ilha-pegadas');
    expect(nomes).toContain('alem-ilha-jardim');
    expect(nomes.some(n => n.includes('azul'))).toBe(true);
  });

  it('robô vai do acampamento ao farol voando e a pé', () => {
    for (const voando of [true, false]) {
      let estado = criarFixtureAlem({
        alem: criarAlem('pegadas'),
        posicao: {
          x: PECAS_DO_ACAMPAMENTO.pouso.x,
          y: voando ? 26 : 3,
          z: PECAS_DO_ACAMPAMENTO.pouso.z,
          direcao: 90,
          modo: voando ? 'voo' : 'chao',
        },
      });
      definirIlhasExtras([ilhaDasPegadas()]);
      let chegou = false;
      for (let i = 0; i < 650; i += 1) {
        const dx = LUGARES_PEGADAS.farol.x - estado.posicao.x;
        const dz = LUGARES_PEGADAS.farol.z - estado.posicao.z;
        const d = Math.hypot(dx, dz);
        if (d <= 12) { chegou = true; break; }
        const direcao = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
        estado = { ...estado, posicao: { ...estado.posicao, direcao } };
        estado = passo(estado, { frente: true }, 0.1).estado;
      }
      expect(chegou, voando ? 'voando' : 'a pé').toBe(true);
    }
  });
});
