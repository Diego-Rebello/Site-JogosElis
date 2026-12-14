import { describe, expect, it } from 'vitest';
import {
  CHAVE_QUEBRADO,
  CHAVE_SALVO,
  TAMANHO_MAXIMO_SALVO,
  VERSAO_ATUAL,
  carregar,
  gravarSalvo,
  lerSalvo,
  nomeArquivoCopia,
  serializar,
  zerarSalvo,
} from '../Games/ilhas-dos-dragoes/salvar.js';
import { ENTRADAS, ENTRADAS_ORIGINAIS } from '../Games/ilhas-dos-dragoes/dados.js';
import { criarEstado, criarEstadoDemo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { BYTES_NEVOA, deBase64, paraBase64 } from '../Games/ilhas-dos-dragoes/mapa.js';

function criarArmazenamentoFake() {
  const dados = new Map();
  return {
    getItem: k => (dados.has(k) ? dados.get(k) : null),
    setItem: (k, v) => { dados.set(k, String(v)); },
    removeItem: k => { dados.delete(k); },
  };
}

describe('Ilhas dos Dragões — jogo salvo, migrações, cópia e :quebrado (Etapa A7)', () => {
  it('faz ida e volta idêntica entre serializar e carregar', () => {
    const e0 = criarEstadoDemo();
    const texto = serializar(e0);
    const res = carregar(texto);
    expect(res.ok).toBe(true);
    expect(res.migrado).toBe(false);
    expect(res.estado.dragao.nome).toBe(e0.dragao.nome);
    expect(res.estado.dragao.idade).toBe(e0.dragao.idade);
    expect(res.estado.estrelas).toEqual(e0.estrelas);
    expect(Object.keys(res.estado.caderno)).toEqual(Object.keys(e0.caderno));
    expect(res.estado.mirantes).toEqual(e0.mirantes);
    expect(res.estado.mapa).toBe(e0.mapa);
  });

  it('migra da versão 0 para a versão atual via MIGRACOES', () => {
    const base = JSON.parse(serializar(criarEstado({ etapa: 'jogando' })));
    delete base.opcoes;
    base.versao = 0;

    const res = carregar(JSON.stringify(base));
    expect(res.ok).toBe(true);
    expect(res.migrado).toBe(true);
    expect(res.estado.opcoes.qualidade).toBe('auto');
  });

  it('JSON inválido ou versão futura preservam dados na chave :quebrado sem apagar', () => {
    const arm = criarArmazenamentoFake();
    arm.setItem(CHAVE_SALVO, '{json-estragado');
    const rInv = lerSalvo(arm);
    expect(rInv.existe).toBe(false);
    expect(rInv.quebrado).toBe(true);
    expect(arm.getItem(CHAVE_QUEBRADO)).toBe('{json-estragado');
    expect(rInv.aviso).toContain('guardado');

    const futuro = JSON.stringify({ versao: VERSAO_ATUAL + 9, dragao: { nome: 'Futuro' } });
    arm.setItem(CHAVE_SALVO, futuro);
    const rFut = lerSalvo(arm);
    expect(rFut.existe).toBe(false);
    expect(rFut.quebrado).toBe(true);
    expect(arm.getItem(CHAVE_QUEBRADO)).toBe(futuro);
  });

  it('ignora ids desconhecidos, normaliza posição inválida e mantém estado completo < 20 KB', () => {
    const completo = {
      ...criarEstadoDemo(),
      caderno: {
        ...Object.fromEntries(ENTRADAS_ORIGINAIS.map(e => [e.id, { dia: 12, quadrado: 'C4' }])),
        'entrada-inventada': { dia: 1, quadrado: 'A1' },
      },
      estrelas: [...Array.from({ length: 100 }, (_, i) => i), 999, -5],
      mirantes: ['ninho', 'floresta', 'vulcao', 'gelo', 'lagoa', 'canion', 'inexistente'],
      amigos: {
        folha: { etapa: 'amigo' },
        brasa: { etapa: 'amigo' },
        gelo: { etapa: 'amigo' },
        agua: { etapa: 'amigo' },
        cristal: { etapa: 'amigo' },
        nuvem: { etapa: 'amigo' },
        lua: { etapa: 'amigo' },
        alien: { etapa: 'amigo' },
      },
      segredos: ENTRADAS.filter(e => e.aba === 'segredos').map(e => e.id),
      mapa: paraBase64(new Uint8Array(BYTES_NEVOA).fill(255)),
      posicao: { x: 99999, y: NaN, z: -99999, direcao: 0, modo: 'voo' },
    };

    const json = serializar(completo);
    expect(Buffer.byteLength(json, 'utf8')).toBeLessThan(20 * 1024);

    const res = carregar(json);
    expect(res.ok).toBe(true);
    expect(Object.keys(res.estado.caderno)).toHaveLength(96);
    expect(res.estado.caderno['entrada-inventada']).toBeUndefined();
    expect(res.estado.estrelas).toHaveLength(100);
    expect(res.estado.mirantes).toHaveLength(6);
    expect(res.estado.amigos.alien).toBeUndefined();
    // Posição inválida volta para o Ninho / Campo de Pouso padrão
    expect(Math.hypot(res.estado.posicao.x, res.estado.posicao.z)).toBeLessThan(500);

    const arm = criarArmazenamentoFake();
    gravarSalvo(res.estado, arm);
    expect(arm.getItem(CHAVE_SALVO)).toBeTruthy();
    zerarSalvo(arm);
    expect(arm.getItem(CHAVE_SALVO)).toBeNull();
    expect(arm.getItem(CHAVE_QUEBRADO)).toBeNull();
    expect(nomeArquivoCopia('Faísca Azul', new Date(2026, 11, 1))).toBe('ilhas-dos-dragoes-faisca-azul-2026-12-01.json');
  });

  it('Etapa B3: carrega salvo da Fase A sem campos de enfeites sem quebrar', () => {
    const salvoFaseA = JSON.parse(serializar(criarEstado({ etapa: 'jogando' })));
    delete salvoFaseA.dragao.enfeites;
    delete salvoFaseA.dragao.enfeiteUsado;
    const res = carregar(JSON.stringify(salvoFaseA));
    expect(res.ok).toBe(true);
    expect(res.estado.dragao.enfeites).toEqual([]);
    expect(res.estado.dragao.enfeiteUsado).toBeNull();
  });

  it('Etapa C7: carrega salvo anterior à Fase C sem campos de amigos/poderes/lua mantendo tudo intacto', () => {
    const salvoAntesC = JSON.parse(serializar(criarEstado({ etapa: 'jogando' })));
    salvoAntesC.dragao.nome = 'Coral';
    delete salvoAntesC.amigos;
    delete salvoAntesC.poderes;
    delete salvoAntesC.poderEscolhido;
    delete salvoAntesC.lua;
    const res = carregar(JSON.stringify(salvoAntesC));
    expect(res.ok).toBe(true);
    expect(res.estado.dragao.nome).toBe('Coral');
    expect(res.estado.amigos).toEqual({});
    expect(res.estado.poderes).toEqual([]);
    expect(res.estado.poderEscolhido).toBeNull();
    expect(res.estado.lua).toEqual({ fasesAnotadas: [] });
  });

  it('Etapa D2: carrega salvo anterior à Fase D sem segredos/festival e preserva segredos permanentes + festival', () => {
    const salvoAntesD = JSON.parse(serializar(criarEstado({ etapa: 'jogando' })));
    delete salvoAntesD.segredos;
    delete salvoAntesD.festival;
    delete salvoAntesD.cachoeiraCongelada;
    const rAntigo = carregar(JSON.stringify(salvoAntesD));
    expect(rAntigo.ok).toBe(true);
    expect(rAntigo.estado.segredos).toEqual([]);
    expect(rAntigo.estado.festival).toBe(false);

    const comFaseD = {
      ...criarEstadoDemo(),
      segredos: ['ponte-de-lava-fria', 'farol-de-conchas', 'gruta-azul'],
      festival: true,
    };
    const json = serializar(comFaseD);
    expect(Buffer.byteLength(json, 'utf8')).toBeLessThan(20 * 1024);
    const rNovo = carregar(json);
    expect(rNovo.ok).toBe(true);
    expect(rNovo.estado.segredos).toEqual(['ponte-de-lava-fria', 'farol-de-conchas', 'gruta-azul']);
    expect(rNovo.estado.cachoeiraCongelada).toBe(true);
    expect(rNovo.estado.festival).toBe(true);
  });

  it('Segurança: recusa texto maior que o limite sem tentar ler', () => {
    const grande = JSON.stringify({ versao: 1, lixo: 'x'.repeat(TAMANHO_MAXIMO_SALVO) });
    const res = carregar(grande);
    expect(res.ok).toBe(false);
    expect(res.motivo).toBe('grande_demais');
  });

  it('Segurança: o mapa só é lido se tiver o tamanho de um mapa', () => {
    const vazio = deBase64('');
    expect(deBase64('A'.repeat(10000))).toEqual(vazio);
    const cheio = new Uint8Array(BYTES_NEVOA).fill(255);
    expect(deBase64(paraBase64(cheio))).toEqual(cheio);
  });

  it('Segurança: amigos[id].dados mantém o andamento e descarta o que não é JSON simples e pequeno', () => {
    const salvo = JSON.parse(serializar(criarEstado({ etapa: 'jogando' })));
    salvo.amigos = {
      gelo: {
        etapa: 'atividade',
        passo: 1,
        dados: {
          carregando: -1,
          blocos: [{ id: 0, estado: 'geleira', x: 1.5, z: -2 }],
          sequencias: [[0, 1], [2, 1, 0]],
          texto: 'x'.repeat(500),
          fundo: { a: { b: { c: { d: 1 } } } },
          lista: Array.from({ length: 200 }, (_, i) => i),
        },
      },
    };
    const texto = JSON.stringify(salvo).replace('"carregando":-1', '"__proto__":{"fase":"aguardando"},"carregando":-1');
    const res = carregar(texto);
    expect(res.ok).toBe(true);
    const dados = res.estado.amigos.gelo.dados;
    expect(dados.carregando).toBe(-1);
    expect(dados.blocos).toEqual([{ id: 0, estado: 'geleira', x: 1.5, z: -2 }]);
    expect(dados.sequencias).toEqual([[0, 1], [2, 1, 0]]);
    expect(dados.texto).toBeUndefined();
    expect(dados.fundo).toEqual({ a: { b: {} } });
    expect(dados.lista).toHaveLength(64);
    expect(Object.getPrototypeOf(dados)).toBe(Object.prototype);
    expect(dados.fase).toBeUndefined();
  });
});
