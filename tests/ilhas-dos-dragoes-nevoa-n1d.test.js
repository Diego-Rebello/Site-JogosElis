// N1D — a Mesa do Mapa, duas páginas, alfinete na folha 2 e robô ponta a ponta da Fase 1.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { abrirAlemSeNaHora, criarEstadoAlem } from '../Games/ilhas-dos-dragoes/alem-base.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { FOLHAS, metrosEntre, quadradoDasFolhas } from '../Games/ilhas-dos-dragoes/folhas.js';
import { alternarAlfinete } from '../Games/ilhas-dos-dragoes/mapa.js';
import { doMapa } from '../Games/ilhas-dos-dragoes/mapa-tela.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  lugaresDaMesaPara, PECAS_DO_ACAMPAMENTO,
  quadradoDoLugar, contaDoLugar, respostasDaConta,
  proximoLugarDaMesa, tentarQuadradoNaMesa, tentarContaNaMesa,
  concluirFolhaRasgada, prepararSaidaDaTravessia, atualizar,
  ilhaDasPegadas,
} = pedacoAlem;
const LUGARES_DA_MESA = lugaresDaMesaPara('mesa');

const TODOS_QUADRADOS_FOLHA_2 = [...FOLHAS[2].colunas].flatMap(c => [1, 2, 3, 4, 5, 6, 7, 8].map(l => `${c}${l}`));

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N1D — Mesa do Mapa', () => {
  it('nos 3 níveis, dos 64 quadrados: exatamente 1 acerta e 63 dão dica sem "errado" nem vazia', () => {
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      let estado = criarFixtureAlem({ nivel, alem: criarAlem('mesa', { mesa: [] }) });
      for (const lugar of LUGARES_DA_MESA) {
        const certo = quadradoDoLugar(lugar.id);
        expect(certo).toBe(quadradoDasFolhas(lugar.x, lugar.z));
        let acertos = 0;
        let dicas = 0;
        for (const q of TODOS_QUADRADOS_FOLHA_2) {
          const r = tentarQuadradoNaMesa(estado, q, { tentativa: 1 });
          if (r.acertou) {
            expect(q).toBe(certo);
            acertos += 1;
          } else {
            expect(r.dica.length).toBeGreaterThan(0);
            expect(r.dica.toLowerCase()).not.toContain('errado');
            dicas += 1;
          }
        }
        expect(acertos).toBe(1);
        expect(dicas).toBe(63);
        // avança para o próximo lugar
        const ok = tentarQuadradoNaMesa(estado, certo);
        estado = ok.pedirConta
          ? tentarContaNaMesa(estado, lugar.id, contaDoLugar(lugar.id).metros).estado
          : ok.estado;
      }
      expect(estado.alem.etapa).toBe('pegadas');
      expect(estado.alem.mesa).toEqual(['passagem', 'acampamento', 'pegadas']);
    }
  });

  it('a conta bate com metrosEntre; as 3 respostas são diferentes e só uma está certa', () => {
    const conta = contaDoLugar('pegadas');
    expect(conta.metros).toBe(metrosEntre(conta.quadradoDe, conta.quadradoAte));
    const respostas = respostasDaConta('pegadas');
    expect(respostas).toHaveLength(3);
    expect(new Set(respostas).size).toBe(3);
    expect(respostas.filter(r => r === conta.metros)).toHaveLength(1);

    // 1 quadrado não tem conta (V10)
    expect(pedacoAlem.textoDaConta('acampamento')).toBeNull();
  });

  it('fechar no meio e recarregar mantém o progresso', () => {
    let estado = criarFixtureAlem({ nivel: 'desafio', alem: criarAlem('mesa', { mesa: [] }) });
    estado = tentarQuadradoNaMesa(estado, quadradoDoLugar('passagem')).estado;
    const rec = carregar(serializar(estado)).estado;
    expect(rec.alem.mesa).toEqual(['passagem']);
    expect(proximoLugarDaMesa(rec.alem.mesa)?.id).toBe('acampamento');
  });

  it('alfinete posto na página I–P vai e volta no salvo', () => {
    const pt = doMapa(0.5, 0.5, 2); // centro da folha 2 (1600, 0)
    expect(pt.x).toBe(1600);
    expect(pt.z).toBe(0);
    let estado = criarFixtureAlem({ alem: criarAlem('mesa') });
    estado = alternarAlfinete(estado, pt);
    const rec = carregar(serializar(estado)).estado;
    expect(rec.alfinete).toEqual(pt);
  });

  it('com a névoa fechada, mapa-tela.js não injeta abas nem escala no HTML', () => {
    const html = readFileSync(new URL('../Games/ilhas-dos-dragoes/index.html', import.meta.url), 'utf8');
    expect(html).not.toContain('mapa__folhas');
    expect(html).not.toContain('mapa__escala');
  });
});

describe('N1D — ponta a ponta da Fase 1 (fim → pegadas nos 3 níveis)', () => {
  it.each(['passeio', 'aventura', 'desafio'])('completa toda a Fase 1 no nível %s salvando em cada etapa', (nivel) => {
    let estado = criarFixtureAlem({ nivel, alem: criarEstadoAlem() });
    // 1. Abrir às 6 h
    estado = abrirAlemSeNaHora({ ...estado, relogio: { dia: 51, hora: 6 } }).estado;
    estado = carregar(serializar(estado)).estado;
    expect(estado.alem.aberta).toBe(true);
    expect(estado.alem.etapa).toBe('chamado');

    // 2. Folha rasgada
    estado = concluirFolhaRasgada(estado).estado;
    estado = carregar(serializar(estado)).estado;
    expect(estado.alem.etapa).toBe('passagem');

    // 3. Travessia
    estado = { ...estado, posicao: { ...estado.posicao, x: 700, y: 30, z: 20, direcao: 90, modo: 'voo' } };
    estado = prepararSaidaDaTravessia(estado, 'ida').estado;
    estado = carregar(serializar(estado)).estado;
    expect(estado.alem.etapa).toBe('acampamento');
    expect(estado.caderno['a-passagem']).toBeTruthy();

    // 4. Acampamento
    estado = {
      ...estado,
      posicao: { ...estado.posicao, x: PECAS_DO_ACAMPAMENTO.pouso.x, y: 3, z: PECAS_DO_ACAMPAMENTO.pouso.z, modo: 'chao' },
    };
    estado = atualizar(estado, {}, 0.1).estado;
    estado = carregar(serializar(estado)).estado;
    expect(estado.alem.etapa).toBe('mesa');
    expect(estado.caderno['o-acampamento']).toBeTruthy();

    // 5. Mesa do Mapa
    for (const l of LUGARES_DA_MESA) {
      const r = tentarQuadradoNaMesa(estado, quadradoDoLugar(l.id));
      expect(r.acertou).toBe(true);
      estado = r.pedirConta
        ? tentarContaNaMesa(estado, l.id, contaDoLugar(l.id).metros).estado
        : r.estado;
      estado = carregar(serializar(estado)).estado;
    }
    expect(estado.alem.etapa).toBe('pegadas');
    expect(estado.alem.mesa).toEqual(['passagem', 'acampamento', 'pegadas']);
  });
});
