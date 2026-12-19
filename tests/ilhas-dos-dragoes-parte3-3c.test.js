import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { definirExpansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import * as expansaoMod from '../Games/ilhas-dos-dragoes/expansao.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { passo, podeIniciarFestival } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { passoDoVoo } from '../Games/ilhas-dos-dragoes/voo.js';
import {
  DURACAO_DA_CHEGADA, ORDEM_DOS_FILHOTES, SANTUARIO, VELOCIDADE_DO_BANDO, bandoNoV, chegouAoSantuario,
  contarJuntos, fecharCenaParte3, lugarDelaNaChegada, lugarNoSantuario, ordemDaFila, pisoSeguro, quadroDaChegada,
  textoDaPistaParte3, velocidadeMaximaParte3,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import { criarFixtureParte3, rumoPara } from './apoio/ilhas-parte3.js';

const DT = 1 / 20;

/** Decola da praia e voa até o Santuário segurando W e R o tempo todo. */
function grandeVoo(inicial, { aoPasso = null, maxPassos = 3000, parar = null } = {}) {
  let estado = inicial;
  const eventos = [];
  for (let i = 0; i < maxPassos; i += 1) {
    const p = estado.posicao;
    const dif = ((rumoPara(p, SANTUARIO) - p.direcao + 540) % 360) - 180;
    const r = passo(estado, {
      frente: Math.abs(dif) < 60,
      rajada: true,
      esquerda: dif < -4,
      direita: dif > 4,
      subir: p.modo !== 'voo' || p.y < 45,
      descer: p.modo === 'voo' && p.y > 50,
    }, DT, { temposMira: new Map() });
    estado = r.estado;
    eventos.push(...r.eventos);
    aoPasso?.(estado, i);
    if (estado.ilhaNova.parte3.etapa !== 'grande-voo' || parar?.(estado)) break;
  }
  return { estado, eventos };
}

beforeEach(() => definirExpansao(expansaoMod));
afterEach(() => {
  definirExpansao(null);
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 3C: o grande voo', () => {
  it.each(['passeio', 'aventura', 'desafio'])('voa da praia ao Santuário com W e R sem passar de 24 m/s, e chega 7 de 7 (%s)', (nivel) => {
    let maior = 0;
    let menosJuntos = 7;
    const r = grandeVoo(criarFixtureParte3({ nivel, etapa: 'grande-voo' }), {
      aoPasso: (e, i) => {
        if (e.posicao.modo === 'voo') maior = Math.max(maior, e.posicao.velocidade);
        if (i > 120 && e.bandoParte3) menosJuntos = Math.min(menosJuntos, contarJuntos(e.bandoParte3, e.posicao));
        for (const f of Object.values(e.bandoParte3?.filhotes ?? {})) {
          expect(f.y).toBeGreaterThanOrEqual(Math.max(0, alturaDoTerreno(f.x, f.z)) - 0.01);
        }
      },
    });
    expect(r.estado.ilhaNova.parte3.etapa).toBe('chegada');
    expect(maior).toBeLessThanOrEqual(VELOCIDADE_DO_BANDO + 1e-9);
    expect(maior).toBeGreaterThan(VELOCIDADE_DO_BANDO - 1);
    expect(menosJuntos).toBe(7);
    expect(contarJuntos(r.estado.bandoParte3, r.estado.posicao)).toBe(7);
    expect(r.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'p3-chegada')).toBe(true);
    // Segurar R o caminho todo dá uma fala só: ela não repete enquanto a tecla está apertada.
    expect(r.eventos.filter(e => e.chave === 'p3-devagar' && e.tipo === 'falaIlha')).toHaveLength(1);
  });

  it('a fala do R sai no máximo a cada 6 s, mesmo apertando várias vezes', () => {
    let estado = criarFixtureParte3({ etapa: 'grande-voo' });
    estado = { ...estado, posicao: { ...estado.posicao, y: 60, modo: 'voo', velocidade: 14, direcao: 270 } };
    let falas = 0;
    for (let i = 0; i < 20 * 13; i += 1) {
      const r = passo(estado, { rajada: i % 10 < 5 }, DT, { temposMira: new Map() });
      estado = r.estado;
      falas += r.eventos.filter(e => e.tipo === 'falaIlha' && e.chave === 'p3-devagar').length;
    }
    expect(falas).toBe(3);
  });

  it('sem o campo velocidadeMaxima, o voo e a Rajada são os de antes; fora do grande voo não há limite', () => {
    const inicio = { x: 0, y: 60, z: 0, direcao: 0, velocidade: 30, vy: 0, modo: 'voo', rajadaTempo: 0 };
    const voar = (contexto) => {
      let s = inicio;
      for (let i = 0; i < 60; i += 1) s = passoDoVoo(s, { frente: true, rajada: true }, DT, contexto).estadoDoVoo;
      return s;
    };
    const base = { idade: 'adulto', poderes: ['rajada'] };
    expect(voar({ ...base, velocidadeMaxima: null })).toEqual(voar(base));
    expect(voar(base).velocidade).toBeGreaterThan(30);
    expect(voar({ ...base, velocidadeMaxima: 24 }).velocidade).toBeLessThanOrEqual(24);
    expect(velocidadeMaximaParte3(criarFixtureParte3({ etapa: 'grande-voo' }))).toBe(24);
    for (const etapa of ['escola', 'chegada', 'esperar-noite', 'fim']) {
      expect(velocidadeMaximaParte3(criarFixtureParte3({ etapa }))).toBeNull();
    }
  });

  it('se ela pousa no caminho, os 7 pousam em meia-lua atrás dela e voltam ao V quando ela decola', () => {
    let estado = criarFixtureParte3({ etapa: 'grande-voo' });
    for (let i = 0; i < 160; i += 1) estado = passo(estado, {}, DT, { temposMira: new Map() }).estado;
    const p = estado.posicao;
    expect(p.modo).toBe('chao');
    for (const esp of ORDEM_DOS_FILHOTES) {
      const f = estado.bandoParte3.filhotes[esp];
      expect(f.pose).toBe('sentado');
      expect(Math.hypot(f.x - p.x, f.z - p.z)).toBeLessThan(8);
      expect(f.y - Math.max(0, alturaDoTerreno(f.x, f.z))).toBeLessThan(1.3);
    }
    const r = grandeVoo(estado, { parar: e => e.posicao.modo === 'voo' && Math.hypot(e.posicao.x - p.x, e.posicao.z - p.z) > 150 });
    expect(contarJuntos(r.estado.bandoParte3, r.estado.posicao)).toBe(7);
    expect(Object.values(r.estado.bandoParte3.filhotes).every(f => f.y > 10)).toBe(true);
  });

  it('recarregar no meio do grande voo recomeça com os 7 em V atrás dela', () => {
    const meio = grandeVoo(criarFixtureParte3({ etapa: 'grande-voo' }), { parar: e => e.posicao.modo === 'voo' && e.posicao.y > 40 }).estado;
    const texto = serializar(meio);
    expect(texto).not.toContain('bandoParte3');
    const volta = carregar(texto);
    const salvo = volta.estado ?? volta;
    expect(salvo.ilhaNova.parte3.etapa).toBe('grande-voo');
    const r = passo({ ...salvo, etapa: 'jogando' }, {}, DT, { temposMira: new Map() });
    expect(Object.keys(r.estado.bandoParte3.filhotes)).toHaveLength(7);
    expect(contarJuntos(r.estado.bandoParte3, r.estado.posicao)).toBe(7);
    expect(Object.keys(bandoNoV(salvo).filhotes)).toHaveLength(7);
  });

  it('a chegada conta no chão ou até 60 m acima do Santuário, a até 30 m do meio', () => {
    const y = Math.max(0, alturaDoTerreno(SANTUARIO.x, SANTUARIO.z));
    expect(chegouAoSantuario({ x: SANTUARIO.x, z: SANTUARIO.z, y: y + 59, modo: 'voo' })).toBe(true);
    expect(chegouAoSantuario({ x: SANTUARIO.x, z: SANTUARIO.z, y: y + 70, modo: 'voo' })).toBe(false);
    expect(chegouAoSantuario({ x: SANTUARIO.x + 31, z: SANTUARIO.z, y, modo: 'chao' })).toBe(false);
  });

  it('na cena, cada um desce na ordem da fila e termina a até 1 m do lugar dele, sem salto nem chão atravessado', () => {
    const estado = grandeVoo(criarFixtureParte3({ etapa: 'grande-voo' })).estado;
    const ordem = ordemDaFila(estado.ilhaNova);
    const inicio = estado.bandoParte3.filhotes;
    let antes = null;
    const pousou = {};
    for (let t = 0; t <= DURACAO_DA_CHEGADA; t += DT) {
      const { filhotes } = quadroDaChegada(t, inicio, ordem);
      for (const esp of ordem) {
        const f = filhotes[esp];
        expect(f.y).toBeGreaterThanOrEqual(Math.max(0, alturaDoTerreno(f.x, f.z)) - 0.01);
        if (antes) expect(Math.hypot(f.x - antes[esp].x, f.y - antes[esp].y, f.z - antes[esp].z)).toBeLessThan(4);
        if (pousou[esp] === undefined && f.pose !== 'voando') pousou[esp] = t;
      }
      antes = filhotes;
    }
    const tempos = ordem.map(esp => pousou[esp]);
    expect(tempos).toEqual([...tempos].sort((a, b) => a - b));
    for (const esp of ordem) {
      const lugar = lugarNoSantuario(esp);
      expect(Math.hypot(antes[esp].x - lugar.x, antes[esp].z - lugar.z)).toBeLessThan(1);
    }
    expect(pisoSeguro(0, 0)).toBeGreaterThan(0);
  });

  it('o fim da cena grava “Voo em V” e espera a noite; de dia, o filhote da lua fala do papai', () => {
    const estado = grandeVoo(criarFixtureParte3({ etapa: 'grande-voo' })).estado;
    const dia = fecharCenaParte3(estado, 'p3-chegada');
    expect(dia.estado.ilhaNova.parte3.etapa).toBe('esperar-noite');
    expect(dia.estado.bandoParte3).toBeNull();
    // Ela chegou voando: fica pairando ao lado do Ninho, onde a cena a mostrou.
    expect(dia.estado.posicao).toMatchObject({ modo: 'voo', velocidade: 0, ...lugarDelaNaChegada(estado.posicao) });
    expect(Math.hypot(dia.estado.posicao.x - SANTUARIO.x, dia.estado.posicao.z - SANTUARIO.z)).toBeLessThan(10);
    const noChao = { ...estado.posicao, modo: 'chao' };
    expect(fecharCenaParte3({ ...estado, posicao: noChao }, 'p3-chegada').estado.posicao).toEqual(noChao);
    expect(dia.estado.caderno['voo-em-v']).toBeTruthy();
    expect(dia.eventos.find(e => e.tipo === 'descoberta')?.entrada?.nome).toBe(ENTRADA_POR_ID['voo-em-v'].nome);
    expect(dia.eventos.find(e => e.tipo === 'falaIlha')).toMatchObject({
      texto: 'O papai lua chega de noite. Eu espero!', falante: { nome: 'Luar' },
    });
    const noite = fecharCenaParte3({ ...estado, relogio: { dia: 50, hora: 20 } }, 'p3-chegada');
    expect(noite.eventos.some(e => e.tipo === 'falaIlha' || e.tipo === 'balaoFestaNoite')).toBe(false);
    // Chamar de novo não repete nada.
    expect(fecharCenaParte3(dia.estado, 'p3-chegada').eventos).toEqual([]);
  });

  it('recarregar no meio da chegada toca a cena de novo', () => {
    const estado = grandeVoo(criarFixtureParte3({ etapa: 'grande-voo' })).estado;
    const volta = carregar(serializar(estado));
    const salvo = { ...(volta.estado ?? volta), etapa: 'jogando' };
    const r = passo(salvo, {}, DT, { temposMira: new Map() });
    expect(r.eventos.filter(e => e.tipo === 'cenaIlha' && e.cena === 'p3-chegada')).toHaveLength(1);
    expect(passo(r.estado, {}, DT, { temposMira: new Map() }).eventos.some(e => e.tipo === 'cenaIlha')).toBe(false);
  });

  it('as pistas mudam com o nível', () => {
    const texto = (nivel) => {
      const e = criarFixtureParte3({ nivel, etapa: 'grande-voo' });
      return textoDaPistaParte3(e, nivel);
    };
    expect(texto('passeio').texto).toBe('Leve o bando até o Santuário do Ninho. Siga a seta!');
    expect(texto('passeio').guia).toBeTruthy();
    expect(texto('aventura').texto).toBe('Leve o bando até o Santuário: quadrado D6, a nordeste.');
    expect(texto('desafio').texto).toBe('Leve o bando até o Santuário, no quadrado D6.');
    expect(texto('desafio').guia).toBeNull();
    expect(podeIniciarFestival).toBeTypeOf('function');
  });
});
