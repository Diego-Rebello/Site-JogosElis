import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { criarEspalhamento } from '../Games/ilhas-dos-dragoes/cena/espalhar.js';
import { criarLugares } from '../Games/ilhas-dos-dragoes/cena/lugares.js';
import { ESTRELAS_DO_MUNDO, RAIO_COLETA_ESTRELA } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { acaoPerto, criarEstado, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { ILHAS, LUGARES, alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import { circuloNaAltura, criarObstaculos, obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import {
  CORPO_DO_DRAGAO, DADOS_IDADE, alturaDoSuporte, contatoComCirculo, criarEstadoDoVoo, passoDoVoo,
} from '../Games/ilhas-dos-dragoes/voo.js';

const IDADES = ['filhote', 'jovem', 'adulto'];
const ARVORES = criarObstaculos();
const NINHO = ILHAS.find(i => i.id === 'ninho');
const contexto = idade => ({ alturaDoChao: alturaDoTerreno, idade, obstaculos: obstaculosPerto });

/** Quanto o corpo do dragão está enfiado na árvore mais funda (0 = fora de todas). */
function enfiado(s, idade) {
  const y = s.y + 0.9 * DADOS_IDADE[idade].escala;
  const rad = (s.direcao * Math.PI) / 180;
  let pior = 0;
  for (const o of obstaculosPerto(s.x, s.z)) {
    const c = circuloNaAltura(o, y);
    if (!c || c.raio === 0) continue;
    pior = Math.max(pior, contatoComCirculo(s, CORPO_DO_DRAGAO[idade], Math.sin(rad), -Math.cos(rad), c).dentro);
  }
  return pior;
}

/** Desce segurando Shift e S até pousar, como a Elis faz, e devolve o estado final. */
function pousarEm(x, z, idade, direcao = 0, y = alturaDoTerreno(x, z) + 14) {
  let s = criarEstadoDoVoo({ x, y, z, direcao, modo: 'voo' });
  for (let i = 0; i < 600 && s.modo === 'voo'; i += 1) {
    s = passoDoVoo(s, { descer: true, freio: true }, 1 / 60, contexto(idade)).estadoDoVoo;
  }
  return s;
}

describe('Ilhas dos Dragões — as árvores seguram o dragão', () => {
  it('pousar em cima de qualquer árvore termina no chão e fora do tronco', () => {
    const ruins = [];
    for (const idade of IDADES) {
      for (const [i, o] of ARVORES.entries()) {
        if (idade === 'filhote' && Math.hypot(o.x - NINHO.x, o.z - NINHO.z) > 190) continue;
        const s = pousarEm(o.x, o.z, idade, (i * 47) % 360, o.topo + 3);
        // entre duas árvores coladas ele ainda se ajeita um pouco: em 1 s, parado, está fora de tudo
        let depois = s;
        for (let k = 0; k < 60; k += 1) depois = passoDoVoo(depois, {}, 1 / 60, contexto(idade)).estadoDoVoo;
        const fundo = enfiado(depois, idade);
        if (s.modo !== 'chao' || enfiado(s, idade) > 1 || fundo > 0.05) ruins.push([idade, o.tipo, o.x.toFixed(1), o.z.toFixed(1), s.modo, fundo.toFixed(2)]);
      }
    }
    expect(ruins).toEqual([]);
  });

  it('andando de frente para uma árvore sozinha, encosta, contorna e segue', () => {
    for (const idade of IDADES) {
      const o = ARVORES.find(a => a.tipo === (idade === 'filhote' ? 'casaDaCoruja' : 'barriguda'));
      let s = criarEstadoDoVoo({ x: o.x, y: alturaDoTerreno(o.x, o.z + 8), z: o.z + 8, direcao: 0 });
      let pior = 0;
      for (let i = 0; i < 60 * 9; i += 1) {
        s = passoDoVoo(s, { frente: true }, 1 / 60, contexto(idade)).estadoDoVoo;
        pior = Math.max(pior, enfiado(s, idade));
      }
      expect(pior).toBeLessThan(0.15);
      expect(s.z).toBeLessThan(o.z - 3);
    }
  });

  it('voando rápido contra o tronco, desvia sem atravessar, sem parar e sem tranco', () => {
    for (const idade of IDADES) {
      const o = ARVORES.find(a => a.tipo === (idade === 'filhote' ? 'casaDaCoruja' : 'jequitiba'));
      const y = o.y + 6;
      let s = criarEstadoDoVoo({ x: o.x, y, z: o.z + 30, direcao: 0, modo: 'voo' });
      s.velocidade = DADOS_IDADE[idade].rapida;
      let pior = 0;
      let tranco = 0;
      for (let i = 0; i < 60 * 6; i += 1) {
        const antes = s;
        s = passoDoVoo({ ...s, y, vy: 0 }, { frente: true }, 1 / 60, contexto(idade)).estadoDoVoo;
        pior = Math.max(pior, enfiado(s, idade));
        tranco = Math.max(tranco, Math.hypot(s.x - antes.x, s.z - antes.z) * 60);
      }
      expect(pior).toBeLessThan(0.2);
      expect(s.z).toBeLessThan(o.z - 20);
      expect(tranco).toBeLessThan(DADOS_IDADE[idade].rapida * 2.2);
    }
  });

  it('nunca prende: no meio da Floresta, Espaço sempre sobe até sair das copas', () => {
    const floresta = ILHAS.find(i => i.id === 'floresta');
    for (const idade of ['jovem', 'adulto']) {
      for (let k = 0; k < 150; k += 1) {
        const a = k * 2.4;
        const r = Math.sqrt(k / 150) * floresta.raio * 0.8;
        const x = floresta.x + Math.cos(a) * r;
        const z = floresta.z + Math.sin(a) * r;
        if (alturaDoTerreno(x, z) < 3) continue;
        let s = pousarEm(x, z, idade, (k * 31) % 360);
        expect(s.modo).toBe('chao');
        for (let i = 0; i < 60; i += 1) s = passoDoVoo(s, {}, 1 / 60, contexto(idade)).estadoDoVoo;
        expect(enfiado(s, idade)).toBeLessThan(0.05);
        const y0 = s.y;
        for (let i = 0; i < 60 * 4; i += 1) {
          s = passoDoVoo(s, { subir: true, freio: true }, 1 / 60, contexto(idade)).estadoDoVoo;
        }
        expect(s.y - y0).toBeGreaterThan(15);
      }
    }
  });

  it('dá para atravessar a Floresta a pé só segurando W e virando quando emperra', () => {
    for (const idade of ['jovem', 'adulto']) {
      for (const direcao of [0, 60, 130, 200, 290]) {
        let s = pousarEm(-395, 95, idade, direcao);
        const x0 = s.x;
        const z0 = s.z;
        let parado = 0;
        let longe = 0;
        for (let i = 0; i < 60 * 30; i += 1) {
          const antes = s;
          s = passoDoVoo(s, { frente: true, direita: parado > 0 }, 1 / 60, contexto(idade)).estadoDoVoo;
          const andou = Math.hypot(s.x - antes.x, s.z - antes.z) * 60;
          parado = andou < 0.8 ? 30 : Math.max(0, parado - 1);
          longe = Math.max(longe, Math.hypot(s.x - x0, s.z - z0));
        }
        expect(longe).toBeGreaterThan(35);
      }
    }
  });

  it('toda estrela fora da água continua ao alcance, em todas as idades que chegam lá', () => {
    const presas = [];
    for (const e of ESTRELAS_DO_MUNDO) {
      if (e.submersa) continue;
      for (const idade of e.lugar === 'ninho' ? IDADES : ['jovem', 'adulto']) {
        let melhor = Infinity;
        for (let direcao = 0; direcao < 360; direcao += 45) {
          const chao = alturaDoSuporte(alturaDoTerreno, e.x, e.z, e.y + 2);
          const y = Math.max(e.y, chao + 1.2 * DADOS_IDADE[idade].escala);
          const s = passoDoVoo(
            criarEstadoDoVoo({ x: e.x, y, z: e.z, direcao, modo: 'voo' }), { freio: true }, 1 / 60, contexto(idade),
          ).estadoDoVoo;
          melhor = Math.min(melhor, Math.hypot(s.x - e.x, s.y - e.y, s.z - e.z));
        }
        if (melhor > RAIO_COLETA_ESTRELA - 0.3) presas.push([e.indice, idade, melhor.toFixed(2)]);
      }
    }
    expect(presas).toEqual([]);
  });

  it('a Casa da Coruja segura o dragão e a conversa com ela continua ao alcance', () => {
    const casa = LUGARES.find(l => l.id === 'casa-da-coruja');
    const s = pousarEm(casa.x, casa.z, 'filhote', 90, alturaDoTerreno(casa.x, casa.z) + 18);
    expect(Math.hypot(s.x - casa.x, s.z - casa.z)).toBeGreaterThan(2.4);
    expect(Math.hypot(s.x - casa.x, s.z - casa.z)).toBeLessThan(8);
    expect(acaoPerto({ ...criarEstado({ etapa: 'jogando' }), posicao: s })?.tipo).toBe('coruja');
  });

  it('um jogo salvo com o dragão dentro do tronco sai dele no primeiro passo', () => {
    const o = ARVORES.find(a => a.tipo === 'ipe');
    const posicao = criarEstadoDoVoo({ x: o.x, y: alturaDoTerreno(o.x, o.z), z: o.z });
    const { estado } = passo(criarEstado({ etapa: 'jogando', posicao }), {}, 1 / 60, {});
    expect(enfiado(estado.posicao, 'filhote')).toBeLessThan(0.05);
  });

  it('no modo Leve, só as árvores desenhadas seguram', () => {
    const cena = new THREE.Scene();
    const { instancias } = criarEspalhamento(cena, { qualidade: 'leve' });
    const desenhada = (x, z) => instancias.some((inst) => {
      const m = inst.instanceMatrix.array;
      for (let i = 0; i < inst.count; i += 1) {
        if (Math.hypot(m[i * 16 + 12] - x, m[i * 16 + 14] - z) < 0.01) return true;
      }
      return false;
    });
    const espalhadas = ARVORES.filter(o => ILHAS.some(i => i.id === 'floresta'
      && Math.hypot(o.x - i.x, o.z - i.z) < i.raio) && /^(arvoreF|pinheiro|cogumelo\d)/.test(o.tipo));
    expect(espalhadas.length).toBeGreaterThan(500);
    for (const o of espalhadas) expect(desenhada(o.x, o.z), `${o.tipo} ${o.x}`).toBe(o.noLeve);
  });

  it('os perfis batem com as peças desenhadas: há casca onde a regra diz que há árvore', () => {
    const cena = new THREE.Scene();
    criarEspalhamento(cena, { qualidade: 'normal' });
    criarLugares(cena);
    cena.updateMatrixWorld(true);
    const raio = new THREE.Raycaster();
    const tipos = new Map();
    for (const o of ARVORES) {
      const nome = o.y > 95 && o.escala !== 1 && o.tipo !== 'pinheiroN' ? `${o.tipo}-alto` : o.tipo;
      if (!tipos.has(nome)) tipos.set(nome, []);
      if (tipos.get(nome).length < 2) tipos.get(nome).push(o);
    }
    for (const [nome, lista] of tipos) {
      for (const o of lista) {
        // Na altura do corpo e no meio da árvore, um raio vindo de fora acerta perto do círculo
        for (const fracao of [0.22, 0.6]) {
          const y = o.y + (o.topo - o.y) * fracao;
          const c = circuloNaAltura(o, y);
          const acertos = [];
          for (let k = 0; k < 8; k += 1) {
            const a = (k / 8) * Math.PI * 2;
            const de = new THREE.Vector3(c.x + Math.cos(a) * 12, y, c.z + Math.sin(a) * 12);
            raio.set(de, new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a)));
            raio.far = 12;
            const hit = raio.intersectObjects(cena.children, true)
              .filter(h => Math.hypot(h.point.x - c.x, h.point.z - c.z) < c.raio + 4);
            if (hit.length) acertos.push(Math.min(...hit.map(h => Math.hypot(h.point.x - c.x, h.point.z - c.z))));
          }
          expect(acertos.length, `${nome} a ${fracao}`).toBeGreaterThanOrEqual(5);
          expect(Math.min(...acertos), `${nome} a ${fracao}`).toBeLessThan(c.raio + 0.7);
        }
      }
    }
  });
});
