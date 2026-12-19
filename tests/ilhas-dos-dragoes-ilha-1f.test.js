import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { espalharMundo } from '../Games/ilhas-dos-dragoes/espalhamento.js';
import {
  ILHA_MISTERIOSA, LAGO_DA_CRATERA, PRAIA_DO_BERCARIO, RIACHO_DA_ILHA, alturaDaIlhaMisteriosa,
  ilhaMisteriosa,
} from '../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
import {
  BOCA_CORRENTEZA, CIRCULO_COGUMELOS, COCO_LAGOA, CORRENTEZA_PONTOS, DENTE_DE_LEAO_MADURO,
  FRUTA_TUCANO, MAX_MUDAS_ILHA, MUDAS_POR_NIVEL, SOPRO_DENTE, acaoIlhaNovaPerto, aplicarSonoTerra,
  atualizarIlhaNova, calcularCirculosDeTerra, circuloMaisPertoDoRiacho, confirmarNomeFilhote,
  criarEstadoIlhaNova, executarAcaoIlhaNova, pontoNaCorrenteza, validarLugarMuda,
} from '../Games/ilhas-dos-dragoes/ilha-nova.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { definirMudasObstaculos, obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function estadoCap3(extra = {}) {
  const completo = carregar(
    readFileSync(resolve(RAIZ, 'tests/fixtures/ilhas-salvo-completo-v1.json'), 'utf8'),
  ).estado;
  return {
    ...completo,
    etapa: 'jogando',
    companhia: 'folha',
    ilhaNova: {
      ...criarEstadoIlhaNova(),
      aberta: true,
      dia: 24,
      fase: 2,
      capitulo: 3,
      etapa: 'chamar',
      bercario: { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
      filhotes: {
        brasa: { nome: 'Fagulha', dia: 21 },
        nuvem: { nome: 'Garoa', dia: 22 },
      },
      ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
      ...(extra.ilhaNova ?? {}),
    },
    ...extra,
  };
}

afterEach(() => {
  definirIlhasExtras([]);
  definirMudasObstaculos([]);
});

describe('Ilhas dos Dragões — Etapa 1F: Capítulo 3, terra e sementes', () => {
  it('calcularCirculosDeTerra reproduz exatamente os 3 pontos do Apêndice C e 2 no Passeio', () => {
    const dois = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 2);
    const tres = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
    expect(dois).toHaveLength(2);
    expect(tres).toEqual([
      { x: -290.7, z: 399.2 },
      { x: -296.1, z: 377.0 },
      { x: -301.3, z: 391.1 },
    ]);
  });

  it('correnteza do coco tem ~588 m e fica no mar (< -1 m) até 10 m antes da praia', () => {
    definirIlhasExtras([ilhaMisteriosa(2)]);
    const fim = pontoNaCorrenteza(9999);
    expect(Math.round(fim.comprimentoTotal)).toBe(588);
    expect(CORRENTEZA_PONTOS).toHaveLength(6);

    for (let d = 0; d < fim.comprimentoTotal - 10; d += 4) {
      const pt = pontoNaCorrenteza(d);
      expect(alturaDoTerreno(pt.x, pt.z)).toBeLessThan(-1);
    }
    expect(alturaDaIlhaMisteriosa(fim.x, fim.z)).toBeLessThan(0);
  });

  it('caminhos das sementes e totais de mudas respeitam Passeio (3), Aventura (5) e Desafio (8)', () => {
    const soma = obj => Object.values(obj).reduce((s, v) => s + v, 0);
    expect(soma(MUDAS_POR_NIVEL.passeio)).toBe(3);
    expect(soma(MUDAS_POR_NIVEL.aventura)).toBe(5);
    expect(soma(MUDAS_POR_NIVEL.desafio)).toBe(8);

    // No Passeio, vento + água já avançam para plantar sem precisar do tucano
    definirIlhasExtras([ilhaMisteriosa(2)]);
    const passeioSem = estadoCap3({
      nivel: 'passeio',
      ilhaNova: {
        ...estadoCap3().ilhaNova,
        etapa: 'sementes',
        terra: calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 2),
        dados: {
          sementes: { vento: true, agua: false, bicho: false },
          cocoViajando: { dist: 587 },
        },
      },
    });
    const resPasseio = atualizarIlhaNova(passeioSem, {}, 0.5);
    expect(resPasseio.estado.ilhaNova.etapa).toBe('plantar');
    expect(resPasseio.estado.ilhaNova.dados.mudasFaltam).toEqual(MUDAS_POR_NIVEL.passeio);
    expect(resPasseio.estado.caderno['coco-viajante']).toBeTruthy();

    // No Desafio, só vento + água ainda espera bicho
    const desafioSem = estadoCap3({
      nivel: 'desafio',
      ilhaNova: {
        ...estadoCap3().ilhaNova,
        etapa: 'sementes',
        terra: calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3),
        dados: {
          sementes: { vento: true, agua: true, bicho: false },
        },
      },
    });
    expect(textoDaPista('ilha', desafioSem, 'desafio').texto).toContain('por um bicho');
  });

  it('validarLugarMuda e salvar.js recusam lago, riacho, distância < 1,2 m e lugares errados por espécie', () => {
    definirIlhasExtras([ilhaMisteriosa(2)]);
    const terra = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
    const il = {
      ...estadoCap3().ilhaNova,
      terra,
      mudas: [{ tipo: 'coqueiro', x: -245.5, z: 408.6 }],
    };

    // Coqueiro na areia (distante da muda existente) passa; no morro (> 4 m) e no lago/riacho falha
    expect(validarLugarMuda('coqueiro', -252.3, 413.6, il, 'desafio').ok).toBe(true);
    expect(validarLugarMuda('coqueiro', terra[0].x, terra[0].z, il, 'desafio')).toEqual({ ok: false, motivo: 'erroCoqueiro' });
    expect(validarLugarMuda('coqueiro', -245.9, 408.9, il, 'desafio').ok).toBe(false); // < 1.2 m

    // Lago da cratera e riacho falham sempre
    expect(validarLugarMuda('samambaia', LAGO_DA_CRATERA.x, LAGO_DA_CRATERA.z, il, 'passeio').ok).toBe(false);
    const [rx, rz] = RIACHO_DA_ILHA.pontos[3];
    expect(validarLugarMuda('arvore', rx, rz, il, 'aventura').ok).toBe(false);

    // No Desafio, samambaia só aceita o círculo mais perto do riacho
    const umido = circuloMaisPertoDoRiacho(terra);
    const outro = terra.find(c => c.x !== umido.x || c.z !== umido.z);
    expect(validarLugarMuda('samambaia', umido.x, umido.z, il, 'desafio').ok).toBe(true);
    expect(validarLugarMuda('samambaia', outro.x, outro.z, il, 'desafio')).toEqual({ ok: false, motivo: 'erroSamambaia' });
    expect(validarLugarMuda('arvore', outro.x, outro.z, il, 'desafio').ok).toBe(true);

    // salvar.js também remove mudas inválidas dentro do lago ou do riacho
    const bruto = estadoCap3({
      ilhaNova: {
        ...il,
        fase: 3,
        mudas: [
          { tipo: 'coqueiro', x: -252.3, z: 413.6 },
          { tipo: 'samambaia', x: LAGO_DA_CRATERA.x, z: LAGO_DA_CRATERA.z },
          { tipo: 'arvore', x: rx, z: rz },
        ],
      },
    });
    const rec = carregar(serializar(bruto)).estado;
    expect(rec.ilhaNova.mudas).toEqual([{ tipo: 'coqueiro', x: -252.3, z: 413.6 }]);
  });

  it('mudas crescidas na fase 3 entram em espalharMundo e obstaculosPerto, e salvo limita a 40 mudas', () => {
    definirIlhasExtras([ilhaMisteriosa(3)]);
    const terra = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
    const mudas = [
      { tipo: 'coqueiro', x: -252.3, z: 413.6 },
      { tipo: 'arvore', x: terra[1].x, z: terra[1].z },
      { tipo: 'samambaia', x: terra[0].x, z: terra[0].z },
    ];
    const mundo = espalharMundo(mudas);
    expect(mundo.porIlha.misteriosa).toHaveLength(73); // 70 naturais + 3 mudas

    definirMudasObstaculos(mudas);
    const obsArvore = obstaculosPerto(terra[1].x, terra[1].z);
    expect(obsArvore.some(o => o.tipo === 'arvore2' && Math.hypot(o.x - terra[1].x, o.z - terra[1].z) < 0.2)).toBe(true);

    // Limite de 40 mudas + ida e volta de montes/sementes no jogo salvo
    const mudas45 = Array.from({ length: 45 }, (_, i) => ({
      tipo: 'coqueiro',
      x: -245 - (i % 5) * 2,
      z: 405 + Math.floor(i / 5) * 1.5,
    }));
    const est45 = estadoCap3({
      ilhaNova: {
        ...estadoCap3().ilhaNova,
        fase: 3,
        terra,
        mudas: mudas45,
        dados: {
          circulos: terra.map(c => ({ ...c, comFolhas: true })),
          sementes: { vento: true, agua: false, bicho: false },
          mudasFaltam: { samambaia: 1, coqueiro: 1, arvore: 0 },
        },
      },
    });
    const rec = carregar(serializar(est45)).estado;
    expect(rec.ilhaNova.mudas).toHaveLength(MAX_MUDAS_ILHA);
    expect(rec.ilhaNova.terra).toEqual(terra);
    expect(rec.ilhaNova.dados.sementes).toEqual({ vento: true, agua: false, bicho: false });
  });

  it('fluxo completo Cap. 3 no Desafio: 3 montes → dormir-terra → 3 sementes → 8 mudas → choca folha → Broto', () => {
    definirIlhasExtras([ilhaMisteriosa(2)]);
    let est = estadoCap3({
      nivel: 'desafio',
      posicao: { x: ILHA_MISTERIOSA.x, y: 30, z: ILHA_MISTERIOSA.z, direcao: 0, modo: 'voo' },
    });

    // Chegada com folha cria 3 círculos e vai para 3.folhas
    est = atualizarIlhaNova(est, {}, 0.1).estado;
    expect(est.ilhaNova.etapa).toBe('folhas');
    expect(est.ilhaNova.dados.circulos).toHaveLength(3);

    // Leva os 3 montes de folhas do Círculo de Cogumelos até os 3 círculos
    for (let i = 0; i < 3; i += 1) {
      est = { ...est, posicao: { ...est.posicao, x: CIRCULO_COGUMELOS.x, y: 4, z: CIRCULO_COGUMELOS.z, modo: 'chao' } };
      const acaoPegar = acaoIlhaNovaPerto(est);
      expect(acaoPegar?.acao).toBe('pegar-folhas');
      est = executarAcaoIlhaNova(est, acaoPegar).estado;
      const c = est.ilhaNova.dados.circulos[i];
      est = { ...est, posicao: { ...est.posicao, x: c.x, y: 15, z: c.z, modo: 'chao' } };
      const acaoSoltar = acaoIlhaNovaPerto(est);
      expect(acaoSoltar?.acao).toBe('soltar-folhas');
      est = executarAcaoIlhaNova(est, acaoSoltar).estado;
    }
    expect(est.ilhaNova.etapa).toBe('dormir-terra');

    // Dormir transforma folhas em terra sem subir a fase
    est = aplicarSonoTerra(est);
    expect(est.ilhaNova.fase).toBe(2);
    expect(est.ilhaNova.etapa).toBe('sementes');
    expect(est.ilhaNova.terra).toHaveLength(3);

    // Visitar a terra descobre minhoca
    const t0 = est.ilhaNova.terra[0];
    est = atualizarIlhaNova({ ...est, posicao: { ...est.posicao, x: t0.x, y: 15, z: t0.z, modo: 'chao' } }, {}, 0.1).estado;
    expect(est.caderno.minhoca).toBeTruthy();

    // Vento (Rajada SW no dente-de-leão maduro)
    est = {
      ...est,
      posicao: { x: DENTE_DE_LEAO_MADURO.x, y: 6, z: DENTE_DE_LEAO_MADURO.z, direcao: 225, modo: 'chao' },
    };
    est = atualizarIlhaNova(est, { rajada: true }, 0.1).estado;
    expect(est.ilhaNova.dados.ventoVoando).toBeTruthy();
    for (let k = 0; k < 45 && est.ilhaNova.dados.ventoVoando; k += 1) {
      est = atualizarIlhaNova(est, {}, 1).estado;
    }
    expect(est.ilhaNova.dados.sementes.vento).toBe(true);

    // Água (coco na Lagoa → correnteza)
    est = { ...est, posicao: { ...est.posicao, x: COCO_LAGOA.x, y: 3, z: COCO_LAGOA.z, modo: 'chao' } };
    est = executarAcaoIlhaNova(est, acaoIlhaNovaPerto(est)).estado;
    expect(est.ilhaNova.dados.carregando).toBe('coco');
    est = { ...est, posicao: { ...est.posicao, x: BOCA_CORRENTEZA.x, y: 4, z: BOCA_CORRENTEZA.z, modo: 'voo' } };
    est = executarAcaoIlhaNova(est, acaoIlhaNovaPerto(est)).estado;
    for (let k = 0; k < 65 && est.ilhaNova.dados.cocoViajando; k += 1) {
      est = atualizarIlhaNova(est, {}, 1).estado;
    }
    expect(est.ilhaNova.dados.sementes.agua).toBe(true);
    expect(est.caderno['coco-viajante']).toBeTruthy();

    // Bicho (fruta do tucano → terra)
    est = { ...est, posicao: { ...est.posicao, x: FRUTA_TUCANO.x, y: 4, z: FRUTA_TUCANO.z, modo: 'chao' } };
    est = executarAcaoIlhaNova(est, acaoIlhaNovaPerto(est)).estado;
    expect(est.ilhaNova.dados.tucanoSeguindo).toBe(true);
    est = { ...est, posicao: { ...est.posicao, x: t0.x, y: 15, z: t0.z, modo: 'chao' } };
    est = executarAcaoIlhaNova(est, acaoIlhaNovaPerto(est)).estado;
    expect(est.ilhaNova.etapa).toBe('plantar');

    // Planta as 8 mudas do Desafio (3 samambaias no círculo úmido, 3 coqueiros na areia, 2 árvores na terra)
    const umido = circuloMaisPertoDoRiacho(est.ilhaNova.terra);
    const lugares = [
      { x: umido.x - 1.5, z: umido.z },
      { x: umido.x, z: umido.z },
      { x: umido.x + 1.5, z: umido.z },
      { x: PRAIA_DO_BERCARIO.x - 2, z: PRAIA_DO_BERCARIO.z },
      { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
      { x: PRAIA_DO_BERCARIO.x + 2, z: PRAIA_DO_BERCARIO.z },
      { x: est.ilhaNova.terra[1].x, z: est.ilhaNova.terra[1].z },
      { x: est.ilhaNova.terra[2].x, z: est.ilhaNova.terra[2].z },
    ];
    for (const pos of lugares) {
      est = { ...est, posicao: { ...est.posicao, x: pos.x, y: Math.max(0, alturaDoTerreno(pos.x, pos.z)), z: pos.z, modo: 'chao' } };
      est = executarAcaoIlhaNova(est, acaoIlhaNovaPerto(est)).estado;
    }
    expect(est.ilhaNova.mudas).toHaveLength(8);
    expect(est.ilhaNova.etapa).toBe('dormir-verde');

    // Fase 3 → choca folha → Broto → 4.esperar
    definirIlhasExtras([ilhaMisteriosa(3)]);
    est = {
      ...est,
      ilhaNova: { ...est.ilhaNova, fase: 3, etapa: 'ver' },
      posicao: { ...est.posicao, x: PRAIA_DO_BERCARIO.x, y: 8, z: PRAIA_DO_BERCARIO.z, modo: 'voo' },
    };
    const choca = atualizarIlhaNova(est, {}, 0.1);
    expect(choca.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'choca' && e.especie === 'folha')).toBe(true);
    const nomeado = confirmarNomeFilhote(choca.estado, 'folha', '');
    expect(nomeado.estado.ilhaNova.filhotes.folha.nome).toBe('Broto');
    expect(nomeado.estado.ilhaNova.capitulo).toBe(4);
    expect(nomeado.estado.ilhaNova.etapa).toBe('esperar');
  });

  it('no dente-de-leão, o lugar do E avisa o que falta para soprar com o R (pousar, chegar perto, virar, soprar)', () => {
    const base = estadoCap3();
    const comPos = posicao => ({
      ...base,
      nivel: 'desafio',
      posicao,
      ilhaNova: {
        ...base.ilhaNova,
        etapa: 'sementes',
        terra: [{ x: -250.4, z: 416.3 }],
        dados: { ...base.ilhaNova.dados, sementes: { vento: false, agua: false, bicho: true } },
      },
    });
    const { x, z } = DENTE_DE_LEAO_MADURO;
    const chao = alturaDoTerreno(x, z);
    const rotulo = est => acaoIlhaNovaPerto(est)?.rotulo ?? null;

    expect(rotulo(comPos({ x, y: chao + 8, z: z + 10, direcao: 0, modo: 'voo' }))).toBe('Pouse do lado do dente-de-leão');
    expect(rotulo(comPos({ x, y: chao + 60, z: z + 10, direcao: 0, modo: 'voo' }))).toBeNull();
    expect(rotulo(comPos({ x, y: chao, z: z + 10, direcao: 0, modo: 'chao' }))).toBe('Chegue mais perto do dente-de-leão');
    expect(rotulo(comPos({ x, y: chao, z: z + 2, direcao: 90, modo: 'chao' }))).toBe('Vire para o sudoeste (SO) e aperte R');
    const pronto = comPos({ x, y: chao, z: z + 2, direcao: SOPRO_DENTE.rumo + 20, modo: 'chao' });
    expect(rotulo(pronto)).toBe('R: soprar o dente-de-leão');
    expect(rotulo(comPos({ x, y: chao, z: z + 40, direcao: 225, modo: 'chao' }))).toBeNull();

    // Onde o aviso diz "R: soprar", o R solta mesmo as sementes
    expect(atualizarIlhaNova(pronto, { rajada: true }, 0.1).estado.ilhaNova.dados.ventoVoando).toBeTruthy();

    // O E ali repete a dica do dragão-folha e não muda nada
    const resE = executarAcaoIlhaNova(pronto, acaoIlhaNovaPerto(pronto));
    expect(resE.estado).toBe(pronto);
    expect(resE.eventos.map(e => e.texto)).toContain('Pouse do lado do dente-de-leão e sopre com a Rajada para o sudoeste.');

    // Com a semente do vento feita, o aviso some
    const feito = { ...pronto, ilhaNova: { ...pronto.ilhaNova, dados: { ...pronto.ilhaNova.dados, sementes: { vento: true, agua: false, bicho: true } } } };
    expect(rotulo(feito)).toBeNull();
  });
});
