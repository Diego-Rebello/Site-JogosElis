import { describe, expect, it } from 'vitest';
import { LUGARES } from '../Games/ilhas-dos-dragoes/mundo.js';
import {
  ALTURA_FREIO_POUSO, DADOS_IDADE, VELOCIDADE_POUSO, criarEstadoDoVoo, passoDoVoo,
} from '../Games/ilhas-dos-dragoes/voo.js';
import { RAIO_POUSO, podeDescobrir } from '../Games/ilhas-dos-dragoes/caderno.js';
import { ENTRADAS } from '../Games/ilhas-dos-dragoes/dados.js';
import { DICAS_CORUJA } from '../Games/ilhas-dos-dragoes/falas.js';
import {
  avancarRelogioDeSol,
  criarEstadoRelogio,
  iniciarRelogioDeSol,
  marcoQuePisca,
  proximaDicaCoruja,
  verificarMarcoRelogio,
} from '../Games/ilhas-dos-dragoes/pistas.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { vistasDoMirante } from '../Games/ilhas-dos-dragoes/mapa.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';
import { CHAVE_QUEBRADO, CHAVE_SALVO, zerarSalvo } from '../Games/ilhas-dos-dragoes/chaves.js';

// Correções da revisão da Fase A (2026-12-01): cada teste trava um defeito achado jogando.
describe('Ilhas dos Dragões — revisão da Fase A', () => {
  it('Shift perto do chão freia até a velocidade de pouso e pousa (antes deslizava a 10 m/s para sempre)', () => {
    const chao = 10;
    let s = criarEstadoDoVoo({ x: 0, y: chao + ALTURA_FREIO_POUSO - 1, z: 250, modo: 'voo' });
    s.velocidade = 10;
    let pousou = false;
    for (let i = 0; i < 60 * 8 && !pousou; i += 1) {
      s = passoDoVoo(s, { descer: true }, 1 / 60, { alturaDoChao: chao, idade: 'filhote' }).estadoDoVoo;
      pousou = s.modo === 'chao';
    }
    expect(pousou).toBe(true);
    expect(s.velocidade).toBeLessThanOrEqual(VELOCIDADE_POUSO + 0.5);
  });

  it('Shift alto no céu não freia (o freio é só nos últimos metros)', () => {
    const chao = 10;
    const folga = 1.2 * DADOS_IDADE.filhote.escala;
    let s = criarEstadoDoVoo({ x: 0, y: chao + 60, z: 250, modo: 'voo' });
    s.velocidade = 10;
    s = passoDoVoo(s, { descer: true }, 0.5, { alturaDoChao: chao, idade: 'filhote' }).estadoDoVoo;
    expect(s.velocidade).toBeGreaterThan(VELOCIDADE_POUSO + 2);
    expect(s.y).toBeGreaterThan(chao + folga);
  });

  it('o Campo de Pouso só se descobre pousando no gramado (22 m), não ao nascer no Ninho', () => {
    const campo = ENTRADAS.find(e => e.id === 'campo-de-pouso');
    const ninho = LUGARES.find(l => l.id === 'ninho');
    const lugarCampo = LUGARES.find(l => l.id === 'campo-de-pouso');
    const noNinho = { modo: 'chao', posDragao: { x: ninho.x, y: 30, z: ninho.z } };
    expect(podeDescobrir(campo, noNinho, 5)).toBe(false);

    const noGramado = { modo: 'chao', posDragao: { x: lugarCampo.x + RAIO_POUSO - 2, y: 30, z: lugarCampo.z } };
    expect(podeDescobrir(campo, noGramado, 0)).toBe(true);
    expect(podeDescobrir(campo, { ...noGramado, modo: 'voo' }, 5)).toBe(false);
  });

  it('a Coruja passa por todas as dicas em ordem (antes alternava só entre as 2 primeiras)', () => {
    const vistas = new Set();
    let estado = { ultimaDicaCoruja: -1, relogio: { dia: 20 }, ultimoDiaAvisoCopia: -10 };
    for (let i = 0; i < DICAS_CORUJA.length; i += 1) {
      const d = proximaDicaCoruja(estado);
      vistas.add(d.indice);
      estado = { ...estado, ultimaDicaCoruja: d.indice };
    }
    expect(vistas.size).toBe(DICAS_CORUJA.length);
  });

  it('a dica da cópia só volta depois de 5 dias de jogo', () => {
    const d = proximaDicaCoruja({ ultimaDicaCoruja: 4, relogio: { dia: 3 }, ultimoDiaAvisoCopia: 1 });
    expect(d.indice).not.toBe(5);
    expect(d.foiAvisoCopia).toBe(false);
  });

  it('Relógio: os erros contam e o N pisca no Passeio depois do 2º erro (Apêndice C.4)', () => {
    let r = iniciarRelogioDeSol(criarEstadoRelogio(), 9);
    r = avancarRelogioDeSol(r, 10, 'passeio').estadoRelogio;
    expect(r.etapa).toBe('esperando_pouso');
    expect(marcoQuePisca(r, 'passeio')).toBe(-1);
    r = verificarMarcoRelogio(r, 4, 'passeio').estadoRelogio;
    expect(r.erros).toBe(1);
    expect(marcoQuePisca(r, 'passeio')).toBe(-1);
    r = verificarMarcoRelogio(r, 6, 'passeio').estadoRelogio;
    expect(r.erros).toBe(2);
    expect(marcoQuePisca(r, 'passeio')).toBe(0);
    expect(marcoQuePisca(r, 'aventura')).toBe(-1);
    r = verificarMarcoRelogio(r, 0, 'passeio').estadoRelogio;
    expect(r.etapa).toBe('concluido');
    expect(marcoQuePisca(r, 'passeio')).toBe(-1);
  });

  it('o jogo salvo guarda o modo “nadando” (antes virava “chao” ao abrir)', () => {
    const e = criarEstado();
    e.posicao = { ...e.posicao, modo: 'nadando' };
    const res = carregar(serializar(e));
    expect(res.ok).toBe(true);
    expect(res.estado.posicao.modo).toBe('nadando');
  });

  it('o mirante só cita lugares já descobertos, completando com ilhas vizinhas', () => {
    const vazio = criarEstado();
    vazio.caderno = {};
    const semLugares = vistasDoMirante(vazio, 'ninho');
    expect(semLugares).toHaveLength(3);
    expect(semLugares.every(v => /Ilha|Floresta|Lagoa|Vulc|Praia|Cogumelo/i.test(v.nome) || !LUGARES.some(l => l.nome === v.nome))).toBe(true);

    const comNinho = criarEstado();
    comNinho.caderno = { 'o-ninho': { dia: 1, quadrado: 'D6' } };
    const vistas = vistasDoMirante(comNinho, 'ninho');
    expect(vistas.map(v => v.nome)).toContain('o Ninho');
    expect(vistas.map(v => v.nome)).not.toContain('Campo de Pouso');
  });

  it('chaves.js zera o mundo e a cópia quebrada sem carregar o jogo', () => {
    const dados = new Map([[CHAVE_SALVO, '{}'], [CHAVE_QUEBRADO, 'x'], ['outro', '1']]);
    const arm = { removeItem: k => dados.delete(k) };
    expect(zerarSalvo(arm)).toBe(true);
    expect([...dados.keys()]).toEqual(['outro']);
    expect(zerarSalvo(null)).toBe(false);
  });
});
