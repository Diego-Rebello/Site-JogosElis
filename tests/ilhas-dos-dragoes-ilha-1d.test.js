import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import {
  FAIXA_DOS_OVOS, FUMAROLAS, ILHA_MISTERIOSA, PRAIA_DO_BERCARIO, ilhaMisteriosa,
  serveParaOBercario, temperaturaDaAreia,
} from '../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
import {
  FALAS_CAP1, NOMES_DE_FILHOTE, atualizarIlhaNova, avaliarLeituraTermometro,
  confirmarNomeFilhote, criarEstadoIlhaNova, posicaoHomeFilhote,
} from '../Games/ilhas-dos-dragoes/ilha-nova.js';
import { acaoPerto, criarEstado, executarAcaoE, normalizarNome } from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { carregar } from '../Games/ilhas-dos-dragoes/salvar.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function estadoCap1(extra = {}) {
  const completo = carregar(
    readFileSync(resolve(RAIZ, 'tests/fixtures/ilhas-salvo-completo-v1.json'), 'utf8'),
  ).estado;
  return {
    ...completo,
    etapa: 'jogando',
    companhia: 'brasa',
    ilhaNova: {
      ...criarEstadoIlhaNova(),
      aberta: true,
      dia: 21,
      fase: 1,
      capitulo: 1,
      etapa: 'medir',
      ...(extra.ilhaNova ?? {}),
    },
    ...extra,
  };
}

function acharPontoBercario(hora, nivel) {
  for (let r = 0; r <= PRAIA_DO_BERCARIO.raio; r += 0.5) {
    for (let a = 0; a < 360; a += 10) {
      const rad = (a * Math.PI) / 180;
      const x = PRAIA_DO_BERCARIO.x + Math.cos(rad) * r;
      const z = PRAIA_DO_BERCARIO.z + Math.sin(rad) * r;
      if (serveParaOBercario(x, z, hora, nivel)) return { x, z };
    }
  }
  return null;
}

afterEach(() => {
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 1D: termômetro, berçário e filhote-brasa', () => {
  it('termômetro é determinístico, fica em 21–23 °C na beira d’água e passa de 60 °C a 2 m da fumarola', () => {
    definirIlhasExtras([ilhaMisteriosa(1)]);
    const p1 = temperaturaDaAreia(PRAIA_DO_BERCARIO.x, PRAIA_DO_BERCARIO.z, 15);
    const p2 = temperaturaDaAreia(PRAIA_DO_BERCARIO.x, PRAIA_DO_BERCARIO.z, 15);
    expect(p1).toBe(p2);

    // Beira d'água a nordeste da praia
    const dirMar = Math.atan2(PRAIA_DO_BERCARIO.x - ILHA_MISTERIOSA.x, PRAIA_DO_BERCARIO.z - ILHA_MISTERIOSA.z);
    let tempAgua = null;
    for (let r = 0; r <= 30; r += 0.5) {
      const x = PRAIA_DO_BERCARIO.x + Math.sin(dirMar) * r;
      const z = PRAIA_DO_BERCARIO.z + Math.cos(dirMar) * r;
      const t = temperaturaDaAreia(x, z, 12);
      if (t >= 21 && t <= 23) { tempAgua = t; break; }
    }
    expect(tempAgua).not.toBeNull();

    // A 2 m de cada fumarola, passa de 60 °C
    for (const f of FUMAROLAS) {
      expect(temperaturaDaAreia(f.x + 2, f.z, 12)).toBeGreaterThan(60);
    }
  });

  it('existe lugar certo para cavar nos 3 níveis às 9h, 15h e 22h, e só serve onde serveParaOBercario deixa', () => {
    definirIlhasExtras([ilhaMisteriosa(1)]);
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      for (const hora of [9, 15, 22]) {
        const pt = acharPontoBercario(hora, nivel);
        expect(pt, `${nivel} às ${hora}h`).not.toBeNull();
        expect(avaliarLeituraTermometro(pt.x, pt.z, hora, nivel).tipo).toBe('certa');
      }
    }
    expect(avaliarLeituraTermometro(FUMAROLAS[0].x + 1.5, FUMAROLAS[0].z, 12, 'desafio').tipo).toBe('quente');
    expect(avaliarLeituraTermometro(ILHA_MISTERIOSA.x, ILHA_MISTERIOSA.z, 12, 'desafio').tipo).toBe('pedra');
  });

  it('pista 1.chamar com brasa junto aponta para a ilha; sem brasa manda chamar no Santuário', () => {
    const comBrasa = estadoCap1({ ilhaNova: { ...criarEstadoIlhaNova(), aberta: true, fase: 1, capitulo: 1, etapa: 'chamar' } });
    const semBrasa = { ...comBrasa, companhia: null };
    expect(textoDaPista('ilha', comBrasa, 'desafio').texto).toContain('Ilha Misteriosa');
    expect(textoDaPista('ilha', comBrasa, 'desafio').texto).not.toContain('Santuário');
    expect(textoDaPista('ilha', semBrasa, 'desafio').texto).toContain('Santuário');
  });

  it('E para cavar passa antes da companhia e só cava no lugar certo; noite no Desafio avisa mudança', () => {
    definirIlhasExtras([ilhaMisteriosa(1)]);
    const pt = acharPontoBercario(22, 'desafio');
    const est = estadoCap1({
      nivel: 'desafio',
      relogio: { dia: 21, hora: 22 },
      posicao: { x: pt.x, y: 2.8, z: pt.z, direcao: 0, modo: 'chao' },
    });

    const ctx = { posCompanhia: { x: pt.x + 4, y: 2.8, z: pt.z } };
    expect(acaoPerto(est, ctx)?.acao).toBe('cavar');

    const resFala = atualizarIlhaNova(est);
    expect(resFala.eventos.some(e => e.texto === FALAS_CAP1.noiteDesafio)).toBe(true);
    expect(resFala.eventos.some(e => e.texto === FALAS_CAP1.certa)).toBe(true);

    const resCavar = executarAcaoE(resFala.estado, ctx);
    expect(resCavar.estado.ilhaNova.bercario).toEqual({
      x: Math.round(pt.x * 10) / 10,
      z: Math.round(pt.z * 10) / 10,
    });
    expect(resCavar.estado.caderno.bercario).toBeTruthy();
    expect(resCavar.estado.ilhaNova.etapa).toBe('ovos');
    expect(resCavar.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'ovos')).toBe(true);

    // Fora da faixa não oferece cavar
    const quente = {
      ...est,
      posicao: { ...est.posicao, x: FUMAROLAS[1].x + 1.5, z: FUMAROLAS[1].z },
    };
    expect(acaoPerto(quente, ctx)).toBeNull();
  });

  it('nome vazio vira 1.ª sugestão da espécie; nome comprido passa por normalizarNome; filhote-brasa fica longe das fumarolas', () => {
    const est = estadoCap1({
      ilhaNova: {
        ...criarEstadoIlhaNova(),
        aberta: true,
        dia: 21,
        fase: 1,
        capitulo: 1,
        etapa: 'nome',
        bercario: { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
        dados: { ovosProntos: ['brasa'] },
      },
    });

    const vazio = confirmarNomeFilhote(est, 'brasa', '   ');
    expect(vazio.estado.ilhaNova.filhotes.brasa.nome).toBe(NOMES_DE_FILHOTE.brasa[0]);
    expect(vazio.estado.caderno['filhote-brasa']).toBeTruthy();
    expect(vazio.estado.ilhaNova.capitulo).toBe(2);
    expect(vazio.estado.ilhaNova.etapa).toBe('chamar');

    const longo = confirmarNomeFilhote(est, 'brasa', '  Nome Comprido Demais Aqui!  ');
    expect(longo.estado.ilhaNova.filhotes.brasa.nome).toBe(normalizarNome('  Nome Comprido Demais Aqui!  ', 'Fagulha'));
    expect(longo.estado.ilhaNova.filhotes.brasa.nome.length).toBeLessThanOrEqual(12);

    // Salvo v2 também usa a 1.ª sugestão quando o nome vem vazio
    const bruto = JSON.parse(readFileSync(resolve(RAIZ, 'tests/fixtures/ilhas-salvo-completo-v1.json'), 'utf8'));
    bruto.versao = 2;
    bruto.amigos = Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }]));
    bruto.ilhaNova = {
      ...criarEstadoIlhaNova(),
      aberta: true,
      dia: 21,
      fase: 1,
      capitulo: 2,
      etapa: 'chamar',
      filhotes: { brasa: { nome: '', dia: 21 }, folha: { nome: '   ', dia: 22 } },
    };
    const carregado = carregar(JSON.stringify(bruto)).estado;
    expect(carregado.ilhaNova.filhotes.brasa.nome).toBe('Fagulha');
    expect(carregado.ilhaNova.filhotes.folha.nome).toBe('Broto');

    const homeBrasa = posicaoHomeFilhote('brasa', carregado.ilhaNova);
    for (const f of FUMAROLAS) {
      expect(Math.hypot(homeBrasa.x - f.x, homeBrasa.z - f.z)).toBeGreaterThanOrEqual(8);
    }
    expect(FAIXA_DOS_OVOS.desafio).toEqual([32, 34]);
  });
});
