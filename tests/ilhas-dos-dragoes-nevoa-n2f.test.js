// N2F — fechamento da Fase 2: ponta a ponta N1A → duas-ilhas nos 3 níveis, caderno 12/12 e sem vazar para a Folha 1.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { abrirAlemSeNaHora, criarEstadoAlem } from '../Games/ilhas-dos-dragoes/alem-base.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { contagens, entradasComBrilho } from '../Games/ilhas-dos-dragoes/caderno.js';
import { ENTRADAS_ORIGINAIS } from '../Games/ilhas-dos-dragoes/dados.js';
import { jogoCompleto } from '../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  lugaresDaMesaPara, LUGARES_PEGADAS, PECAS_DO_ACAMPAMENTO, TRILHAS_PEGADAS,
  quadradoDoLugar, contaDoLugar, tentarQuadradoNaMesa, tentarContaNaMesa,
  concluirFolhaRasgada, prepararSaidaDaTravessia, atualizar,
  conversarComFolhaNoVale, tentarPassoRegua, trilhasDoNivel,
  criarFilhotePegadas, iniciarSeguimentoFilhote, atualizarFilhotePegadas,
  soltarFujaoPegadas, acenderFarolPegadas, pegarRamoPegadas,
  ilhaDasPegadas,
} = pedacoAlem;
const LUGARES_DA_MESA = lugaresDaMesaPara('mesa');

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N2F — fechamento da Fase 2', () => {
  it('com 12 entradas na aba alem, a conta de 96 e a Ilha Misteriosa não mudam', () => {
    const base = criarFixtureAlem({ alem: criarAlem('duas-ilhas', { farois: ['pegadas'] }) });
    expect(ENTRADAS_ORIGINAIS).toHaveLength(96);
    expect(jogoCompleto(base)).toBe(true);
    expect(contagens(base).total).toBe(96);
    expect(contagens(base).totalMaximo).toBe(96);
    expect(contagens(base).porAba.alem.total).toBe(28);
    // Nenhuma entrada `alem` brilha na Folha 1
    expect(entradasComBrilho({ ...base, posicao: { x: 0, y: 6, z: 250 } }).some(e => e.aba === 'alem')).toBe(false);
  });

  it('terminada a Fase 2 com o Jardim já pronto, a pista aponta para a Mesa do Mapa (e sem mapear)', () => {
    const base = criarFixtureAlem({
      alem: criarAlem('duas-ilhas', { farois: ['pegadas'], ilhas: { pegadas: { etapa: 'fim', feitos: [], dados: {} } } }),
      posicao: { x: 1235, y: 8, z: 20, modo: 'chao' },
    });
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      const p = textoDaPista('alem', base, nivel);
      expect(p.texto).toBe('Na Mesa do Mapa cabem mais duas ilhas. Qual vai ser a primeira?');
    }
    const depois = criarFixtureAlem({
      alem: criarAlem('duas-ilhas', {
        mesa: ['passagem', 'acampamento', 'pegadas', 'jardim'],
        farois: ['pegadas', 'jardim'],
        ilhas: {
          pegadas: { etapa: 'fim', feitos: [], dados: {} },
          jardim: { etapa: 'fim', feitos: [], dados: {} },
        },
      }),
      posicao: { x: 1695, y: 8, z: -395, modo: 'chao' },
    });
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      const p = textoDaPista('alem', depois, nivel);
      expect(p.texto).toBe('Na Mesa do Mapa cabem mais duas ilhas. Qual vai ser a primeira?');
      expect(p.marco === null || typeof p.marco === 'object').toBe(true);
      expect(p.guia === null || typeof p.guia === "object").toBe(true);
    }
  });

  it.each(['passeio', 'aventura', 'desafio'])('robô completo da folha rasgada (N1A) até duas-ilhas (%s)', (nivel) => {
    let estado = criarFixtureAlem({ nivel, alem: criarEstadoAlem() });
    estado = abrirAlemSeNaHora({ ...estado, relogio: { dia: 51, hora: 6 } }).estado;
    estado = carregar(serializar(estado)).estado;

    estado = concluirFolhaRasgada(estado).estado;
    estado = { ...estado, posicao: { ...estado.posicao, x: 700, y: 30, z: 20, direcao: 90, modo: 'voo' } };
    estado = prepararSaidaDaTravessia(estado, 'ida').estado;
    estado = { ...estado, posicao: { ...estado.posicao, x: PECAS_DO_ACAMPAMENTO.pouso.x, y: 3, z: PECAS_DO_ACAMPAMENTO.pouso.z, modo: 'chao' } };
    estado = atualizar(estado, {}, 0.1).estado;
    for (const l of LUGARES_DA_MESA) {
      const r = tentarQuadradoNaMesa(estado, quadradoDoLugar(l.id));
      estado = r.pedirConta ? tentarContaNaMesa(estado, l.id, contaDoLugar(l.id).metros).estado : r.estado;
    }
    estado = carregar(serializar(estado)).estado;
    expect(estado.alem.etapa).toBe('pegadas');

    // Amigo
    estado = conversarComFolhaNoVale(estado).estado;
    expect(estado.alem.ilhas.pegadas.etapa).toBe('trilhas');

    // Trilhas
    for (const tr of trilhasDoNivel(nivel)) {
      if (nivel !== 'passeio') {
        estado = tentarPassoRegua(estado, tr.id, 'ler', tr.pegadaCm).estado;
        estado = tentarPassoRegua(estado, tr.id, 'conta', tr.pernaCm).estado;
      }
      estado = tentarPassoRegua(estado, tr.id, 'dono', tr.donoId).estado;
      estado = carregar(serializar(estado)).estado;
    }
    expect(estado.alem.ilhas.pegadas.etapa).toBe('filhote');

    // Filhote perdido
    estado = iniciarSeguimentoFilhote(estado).estado;
    const f = criarFilhotePegadas(estado);
    f.x = LUGARES_PEGADAS.manada.x - 15;
    f.z = LUGARES_PEGADAS.manada.z;
    estado = atualizarFilhotePegadas(f, estado, 0.1).estado;
    estado = carregar(serializar(estado)).estado;
    expect(estado.alem.ilhas.pegadas.etapa).toBe('fujao');

    // Fujão, farol, ramo e pegadona
    estado = soltarFujaoPegadas(estado).estado;
    estado = acenderFarolPegadas(estado).estado;
    estado = pegarRamoPegadas(estado).estado;
    estado = tentarPassoRegua(estado, 'pegadona', 'ler', 4).estado;
    estado = tentarPassoRegua(estado, 'pegadona', 'conta', 16).estado;
    estado = tentarPassoRegua(estado, 'pegadona', 'dono', 'nenhum').estado;
    estado = conversarComFolhaNoVale(estado).estado;
    estado = carregar(serializar(estado)).estado;

    expect(estado.alem.etapa).toBe('duas-ilhas');
    expect(estado.alem.farois).toContain('pegadas');
    expect(estado.alem.presentes.ramo).toBe('guardado');
    expect(estado.caderno['farol-das-pegadas']).toBeTruthy();
  });
});
