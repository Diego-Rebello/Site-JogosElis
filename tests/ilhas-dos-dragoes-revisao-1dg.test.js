// Revisão do Claude das Etapas 1D a 1G da expansão (2026-12-14): cada teste cobre um defeito achado jogando.
// O empurrão das nuvens com voo de verdade está em ilhas-dos-dragoes-ilha-1e.test.js.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import {
  criarFila, descartarChave, passoDaFila, pedirFala,
} from '../Games/ilhas-dos-dragoes/falas-fila.js';
import {
  FALAS_CAP1, NUVENS_CAP2, acaoIlhaNovaPerto, atualizarIlhaNova, criarEstadoIlhaNova, posicaoHomeFilhote,
} from '../Games/ilhas-dos-dragoes/ilha-nova.js';
import {
  ILHA_MISTERIOSA, PRAIA_DO_BERCARIO, alturaDaIlhaMisteriosa, ilhaMisteriosa,
} from '../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar } from '../Games/ilhas-dos-dragoes/salvar.js';

const raiz = new URL('../Games/ilhas-dos-dragoes/', import.meta.url);
const ler = nome => readFileSync(new URL(nome, raiz), 'utf8');
const completo = () => carregar(
  readFileSync(new URL('../tests/fixtures/ilhas-salvo-completo-v1.json', import.meta.url), 'utf8'),
).estado;

afterEach(() => {
  definirIlhasExtras([]);
});

describe('Revisão 1D — leituras do termômetro', () => {
  it('a leitura nova troca a que ainda espera; a da tela fica até o tempo de leitura', () => {
    const fila = criarFila();
    pedirFala(fila, { texto: 'Os ovos precisam de areia.', prioridade: 'historia', duracao: 9 });
    pedirFala(fila, { texto: FALAS_CAP1.quente, prioridade: 'historia', chave: 'termometro', duracao: 0 });
    pedirFala(fila, { texto: FALAS_CAP1.fria, prioridade: 'historia', chave: 'termometro', duracao: 0 });
    pedirFala(fila, { texto: FALAS_CAP1.certa, prioridade: 'historia', chave: 'termometro', duracao: 0 });
    // Antes: as 3 leituras esperavam uma atrás da outra (uns 18 s de atraso).
    expect(fila.fila.map(f => f.texto)).toEqual([FALAS_CAP1.certa]);

    // A leitura na tela não sai antes do tempo de leitura e não é trocada por ela mesma.
    passoDaFila(fila, 9.1);
    expect(fila.atual.texto).toBe(FALAS_CAP1.certa);
    expect(pedirFala(fila, { texto: FALAS_CAP1.certa, prioridade: 'historia', chave: 'termometro' })).toBe(false);
    pedirFala(fila, { texto: FALAS_CAP1.fria, prioridade: 'historia', chave: 'termometro', duracao: 0 });
    passoDaFila(fila, 1);
    expect(fila.atual.texto).toBe(FALAS_CAP1.certa);

    // Ao cavar, nenhuma leitura velha fica esperando.
    descartarChave(fila, 'termometro');
    expect(fila.fila).toEqual([]);
    expect(fila.atual.texto).toBe(FALAS_CAP1.certa);
  });

  it('as falas do termômetro saem com a chave, e o jogo descarta as que sobram ao cavar', () => {
    definirIlhasExtras([ilhaMisteriosa(1)]);
    const base = completo();
    const est = {
      ...base,
      etapa: 'jogando',
      nivel: 'desafio',
      companhia: 'brasa',
      relogio: { dia: 30, hora: 10 },
      posicao: { x: PRAIA_DO_BERCARIO.x, y: 3, z: PRAIA_DO_BERCARIO.z, direcao: 0, modo: 'chao' },
      ilhaNova: { ...criarEstadoIlhaNova(), aberta: true, fase: 1, capitulo: 1, etapa: 'medir' },
    };
    const res = atualizarIlhaNova(est, {}, 0.1);
    const leitura = res.eventos.find(e => e.tipo === 'falaIlha' && Object.values(FALAS_CAP1).includes(e.texto));
    expect(leitura).toMatchObject({ chave: 'termometro', duracao: 0 });

    const tela = ler('tela.js');
    expect(tela).toMatch(/mostrarConversaCoruja\(ev\.texto, ev\.duracao \?\? 9, ev\.falante \?\? null, ev\.chave \?\? null\)/);
    expect(tela).toMatch(/ev\.tipo === 'cavarBercario'[\s\S]{0,200}descartarChave\(filaFalas, 'termometro'\)/);
  });
});

describe('Revisão 1E — nuvens', () => {
  it('ela consegue ficar atrás de cada nuvem sem entrar no vento do mar aberto (720 m)', () => {
    for (const n of NUVENS_CAP2) {
      const dx = ILHA_MISTERIOSA.x - n.x;
      const dz = ILHA_MISTERIOSA.z - n.z;
      const d = Math.hypot(dx, dz);
      const atras = { x: n.x - (dx / d) * 25, z: n.z - (dz / d) * 25 };
      expect(Math.hypot(atras.x, atras.z), `nuvem ${n.id}`).toBeLessThan(700);
    }
  });
});

describe('Revisão 1F — filhotes', () => {
  it('o E de brincar com o filhote só vale perto dele, não voando alto por cima', () => {
    definirIlhasExtras([ilhaMisteriosa(3)]);
    const home = posicaoHomeFilhote('brasa');
    const chao = Math.max(0, alturaDaIlhaMisteriosa(home.x, home.z));
    const est = {
      ...completo(),
      etapa: 'jogando',
      nivel: 'desafio',
      ilhaNova: {
        ...criarEstadoIlhaNova(),
        aberta: true,
        fase: 3,
        capitulo: 4,
        etapa: 'esperar',
        filhotes: { brasa: { nome: 'Fagulha', dia: 29 } },
      },
    };
    const noAlto = { ...est, posicao: { x: home.x + 2, y: chao + 30, z: home.z, direcao: 0, modo: 'voo' } };
    expect(acaoIlhaNovaPerto(noAlto)).toBeNull();
    const pertinho = { ...est, posicao: { x: home.x + 2, y: chao, z: home.z, direcao: 0, modo: 'chao' } };
    expect(acaoIlhaNovaPerto(pertinho)).toMatchObject({ acao: 'brincar-filhote', especie: 'brasa' });
  });
});
