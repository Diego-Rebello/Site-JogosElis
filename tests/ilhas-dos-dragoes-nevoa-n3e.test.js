// N3E — O 2.º farol, presente `flor`, rumo 135°, rabo de 40 m, robô completo nos 3 níveis e ordem inversa (W2).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { contagens } from '../Games/ilhas-dos-dragoes/caderno.js';
import { ENTRADAS_ORIGINAIS } from '../Games/ilhas-dos-dragoes/dados.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarFixtureFase3 } from './apoio/ilhas-alem.js';

const {
  FLORES_DANCA, FLORES_DOADORAS, LUGARES_JARDIM, ilhasDoAlemProntas,
  rumoDoFarol, conversarComNuvem, abrirDancaAbelha, tentarFlorDanca,
  botoesDoNivel, atualizarFase3, usarRajadaEmDupla, tentarRespostaFracao,
  dormirNoAcampamento, soltarFujaoJardim, acenderFarolJardim, pegarFlorJardim,
  prepararSaidaDaTravessia,
} = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras(ilhasDoAlemProntas());
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N3E — o 2.º farol, presente flor e fechamento da Fase 3', () => {
  it('rumo do farol do Jardim dá 135° com erro menor que 0,5°', () => {
    expect(Math.abs(rumoDoFarol('jardim') - 135)).toBeLessThan(0.5);
  });

  it('com 20 entradas na aba alem, ENTRADAS_ORIGINAIS continua 96', () => {
    const est = criarFixtureFase3('fim', { farois: ['pegadas', 'jardim'] });
    expect(ENTRADAS_ORIGINAIS).toHaveLength(96);
    expect(contagens(est).total).toBe(96);
    expect(contagens(est).totalMaximo).toBe(96);
    expect(contagens(est).porAba.alem.total).toBe(28);
  });

  it('a flor caída só aparece com farol aceso, não duplica nem se perde ao recarregar/atravessar', () => {
    let est = criarFixtureFase3('farol', { farois: ['pegadas'] });
    expect(pegarFlorJardim(est).estado.alem.presentes.flor).toBeUndefined();
    est = acenderFarolJardim(est).estado;
    expect(est.alem.farois).toContain('jardim');
    est = pegarFlorJardim(est).estado;
    expect(est.alem.presentes.flor).toBe('guardado');
    est = carregar(serializar(est)).estado;
    expect(est.alem.presentes.flor).toBe('guardado');
    // Voltar e ir de novo não perde nem duplica
    est = prepararSaidaDaTravessia(est, 'volta').estado;
    est = prepararSaidaDaTravessia(est, 'ida').estado;
    expect(est.alem.presentes.flor).toBe('guardado');
  });

  it('com o Buraco Azul já preenchido no salvo (W2), jogar o Jardim não perde o progresso dele', () => {
    let est = criarFixtureFase3('amigo', { farois: ['pegadas', 'azul'] });
    est = {
      ...est,
      alem: {
        ...est.alem,
        ilhas: {
          ...est.alem.ilhas,
          azul: { etapa: 'fim', feitos: ['vermelho', 'amarelo', 'verde'], dados: {} },
        },
      },
    };
    est = conversarComNuvem(est).estado;
    expect(est.alem.ilhas.azul.etapa).toBe('fim');
    expect(est.alem.ilhas.azul.feitos).toEqual(['vermelho', 'amarelo', 'verde']);
    expect(est.alem.ilhas.jardim.etapa).toBe('danca');
  });

  it.each(['passeio', 'aventura', 'desafio'])('robô completo da Fase 3 no nível %s salvando em cada etapa', (nivel) => {
    let est = criarFixtureFase3('amigo', { nivel, hora: 10 });
    // 1. Amigo
    est = conversarComNuvem(est).estado;
    est = carregar(serializar(est)).estado;
    expect(est.alem.ilhas.jardim.etapa).toBe('danca');

    // 2. Dança
    for (const f of FLORES_DANCA.filter(x => x.boa)) {
      const ab = abrirDancaAbelha(est);
      expect(ab.podeAbrir).toBe(true);
      est = tentarFlorDanca(ab.estado, f.id).estado;
      est = carregar(serializar(est)).estado;
    }
    expect(est.alem.ilhas.jardim.etapa).toBe('polen');
    expect(est.caderno['danca-das-abelhas']).toBeTruthy();

    // 3. Pólen + botões (+ Rajada e frações no Desafio)
    const req = botoesDoNivel(nivel);
    const porCor = new Map();
    for (const b of req) {
      if (!porCor.has(b.cor)) porCor.set(b.cor, []);
      porCor.get(b.cor).push(b);
    }
    for (const [cor, botoes] of porCor.entries()) {
      const doadora = FLORES_DOADORAS.find(f => f.cor === cor);
      est = { ...est, posicao: { ...est.posicao, x: doadora.x, y: 6, z: doadora.z, modo: 'chao' } };
      est = atualizarFase3(est, {}, 0.1).estado;
      for (const b of botoes.filter(x => !x.espinhos)) {
        est = { ...est, posicao: { ...est.posicao, x: b.x, y: 6, z: b.z, modo: 'chao' } };
        est = atualizarFase3(est, {}, 0.1).estado;
      }
      if (botoes.some(x => x.espinhos)) {
        est = { ...est, posicao: { ...est.posicao, x: LUGARES_JARDIM.posto.x, y: 8, z: LUGARES_JARDIM.posto.z, modo: 'voo' } };
        est = usarRajadaEmDupla(est).estado;
      }
      est = carregar(serializar(est)).estado;
    }
    if (nivel === 'desafio') {
      est = tentarRespostaFracao(est, 'fracao-3', '1/4').estado;
      est = tentarRespostaFracao(est, 'fracao-6', '1/2').estado;
    }
    expect(est.alem.ilhas.jardim.etapa).toBe('noite');

    // 4. Flor da noite (4 s com Luz da lua)
    est = {
      ...est,
      relogio: { dia: 51, hora: 21 },
      posicao: { ...est.posicao, x: LUGARES_JARDIM.florDaNoite.x, y: 6, z: LUGARES_JARDIM.florDaNoite.z, modo: 'chao' },
    };
    for (let i = 0; i < 20; i += 1) est = atualizarFase3(est, {}, 0.25).estado;
    est = carregar(serializar(est)).estado;
    expect(est.alem.ilhas.jardim.etapa).toBe('frutos');
    expect(est.caderno['flor-da-noite']).toBeTruthy();
    expect(est.caderno.mariposa).toBeTruthy();

    // 5. Dormir -> frutos
    est = dormirNoAcampamento(est).estado;
    est = carregar(serializar(est)).estado;
    expect(est.alem.ilhas.jardim.etapa).toBe('fujao');
    // o fruto entra no caderno quando ela chega para ver, e não enquanto ela dorme na outra ilha
    expect(est.caderno['fruto-gigante']).toBeFalsy();
    est = { ...est, posicao: { ...est.posicao, x: LUGARES_JARDIM.moita.x, y: 6, z: LUGARES_JARDIM.moita.z, modo: 'chao' } };
    est = atualizarFase3(est, {}, 0.1).estado;
    expect(est.caderno['fruto-gigante']).toBeTruthy();

    // 6. Fujão folha, 2.º farol, presente `flor` e rabo de 40 m visto de cima
    est = soltarFujaoJardim(est).estado;
    est = acenderFarolJardim(est).estado;
    est = carregar(serializar(est)).estado;
    expect(est.alem.farois).toContain('jardim');
    expect(est.caderno['farol-do-jardim']).toBeTruthy();
    est = pegarFlorJardim(est).estado;
    expect(est.alem.presentes.flor).toBe('guardado');

    est = { ...est, posicao: { ...est.posicao, x: LUGARES_JARDIM.rabo.x, y: 38, z: LUGARES_JARDIM.rabo.z, modo: 'voo' } };
    est = atualizarFase3(est, {}, 0.1).estado;
    est = carregar(serializar(est)).estado;
    expect(est.alem.ilhas.jardim.etapa).toBe('fim');
    expect(est.alem.ilhas.jardim.feitos).toContain('rabo');
  });
});
