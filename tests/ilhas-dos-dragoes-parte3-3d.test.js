import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  AMIGOS_IDS, POLEIROS_SANTUARIO, amigoPertoParaFalar, estaNoSantuario,
} from '../Games/ilhas-dos-dragoes/amigos.js';
import { ENTRADAS } from '../Games/ilhas-dos-dragoes/dados.js';
import { definirExpansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import * as expansaoMod from '../Games/ilhas-dos-dragoes/expansao.js';
import {
  acaoPerto, dormirNoNinho, executarAcaoE, iniciarFestival, passo, podeIniciarFestival,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import {
  DISTANCIA_DA_VIAGEM, DURACAO_DA_FESTA, HORARIO_DA_VISITA, ILHA_MISTERIOSA, ORDEM_DOS_FILHOTES, PISCINA,
  SANTUARIO, concluirFestaParte3, dadosDoCartaoFinal, estaDormindo, fecharCenaParte3, filhotePertoParaFalar,
  iniciarFestaParte3, lugarDaVisita, lugarDoFilhote, lugarNoSantuario, momentoDaFestaNaFila, ordemDaFila,
  passoDaViagem, podeAbrirBalaoDaFesta, roteiroDaFesta,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import { criarFixtureParte3 } from './apoio/ilhas-parte3.js';

const DT = 1 / 20;
const semTeclas = (estado, n = 1) => {
  const eventos = [];
  let e = estado;
  for (let i = 0; i < n; i += 1) {
    const r = passo(e, {}, DT, { temposMira: new Map() });
    e = r.estado;
    eventos.push(...r.eventos);
  }
  return { estado: e, eventos };
};
const noSantuario = (estado, hora, { dx = 0, dz = 3, dia = 52 } = {}) => {
  const x = SANTUARIO.x + dx;
  const z = SANTUARIO.z + dz;
  return {
    ...estado,
    relogio: { dia, hora },
    posicao: { ...estado.posicao, x, z, y: Math.max(0, alturaDoTerreno(x, z)), modo: 'chao', velocidade: 0, vy: 0 },
  };
};
const noPonto = (estado, p, hora) => noSantuario(estado, hora, { dx: p.x - SANTUARIO.x, dz: p.z - SANTUARIO.z });

beforeEach(() => definirExpansao(expansaoMod));
afterEach(() => {
  definirExpansao(null);
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 3D: a Festa dos Filhotes', () => {
  it('chegou de dia: espera, o sono do Ninho leva às 19 h e a festa começa com ela no Santuário', () => {
    const espera = noSantuario(criarFixtureParte3({ etapa: 'esperar-noite' }), 14);
    expect(semTeclas(espera, 40).estado.ilhaNova.parte3.etapa).toBe('esperar-noite');
    expect(podeAbrirBalaoDaFesta(espera)).toBe(true);
    expect(podeAbrirBalaoDaFesta(noSantuario(espera, 14, { dx: 80 }))).toBe(false);
    expect(podeAbrirBalaoDaFesta(noSantuario(espera, 20))).toBe(false);

    const dormiu = dormirNoNinho(espera);
    expect(dormiu.ate).toBe('noite');
    expect(dormiu.estado.relogio.hora).toBe(19);
    const r = semTeclas(dormiu.estado);
    expect(r.estado.ilhaNova.parte3.etapa).toBe('festa');
    expect(r.eventos.some(e => e.tipo === 'festaParte3')).toBe(true);
  });

  it('chegou de noite: a cena acaba e a festa começa direto; longe do Santuário, ela espera', () => {
    const chegada = noSantuario(criarFixtureParte3({ etapa: 'chegada' }), 20, { dx: 10 });
    const fim = fecharCenaParte3(chegada, 'p3-chegada');
    expect(fim.eventos.some(e => e.tipo === 'balaoFestaNoite')).toBe(false);
    expect(semTeclas(fim.estado).estado.ilhaNova.parte3.etapa).toBe('festa');

    const longe = noSantuario(criarFixtureParte3({ etapa: 'esperar-noite' }), 20, { dx: 55, dz: 0 });
    expect(semTeclas(longe, 5).estado.ilhaNova.parte3.etapa).toBe('esperar-noite');
  });

  it('o roteiro: abertura, os 7 na ordem da fila dela e o final, em 42 s', () => {
    const ordem = ['lua', 'gelo', 'brasa', 'agua', 'nuvem', 'folha', 'cristal'];
    expect(DURACAO_DA_FESTA).toBe(42);
    expect(momentoDaFestaNaFila(0, ordem)).toMatchObject({ ato: 'abertura', especie: null });
    expect(ordem.map((_, i) => momentoDaFestaNaFila(6 + i * 4 + 0.1, ordem).especie)).toEqual(ordem);
    expect(momentoDaFestaNaFila(33.9, ordem).especie).toBe('cristal');
    expect(momentoDaFestaNaFila(34.1, ordem)).toMatchObject({ ato: 'final', especie: null });
  });

  it('a câmera passa pelos 7 em ordem, sem dar a volta por trás e sem entrar no chão', () => {
    for (const ordem of [ORDEM_DOS_FILHOTES, ['cristal', 'brasa', 'lua', 'folha', 'gelo', 'nuvem', 'agua']]) {
      const { quadros, parado } = roteiroDaFesta(ordem);
      expect(quadros.at(-1)[0]).toBe(DURACAO_DA_FESTA);
      quadros.forEach((q, i) => {
        expect(q.every(Number.isFinite)).toBe(true);
        if (i > 0) {
          expect(q[0]).toBeGreaterThan(quadros[i - 1][0]);
          expect(Math.abs(q[1] - quadros[i - 1][1])).toBeLessThanOrEqual(181);
        }
      });
      for (let t = 0; t <= 42; t += 0.5) expect(quadros[parado(t)]).toBeTruthy();
    }
  });

  it('durante a festa, os 7 adultos estão no Santuário e o Festival dos Dragões não começa', () => {
    const base = { ...noSantuario(criarFixtureParte3({ etapa: 'esperar-noite', companhia: 'gelo' }), 21), festival: false };
    expect(AMIGOS_IDS.filter(id => estaNoSantuario(base, id))).toEqual(['lua']);
    expect(podeIniciarFestival(base)).toBe(true);
    const { estado } = iniciarFestaParte3(base);
    expect(AMIGOS_IDS.every(id => estaNoSantuario(estado, id))).toBe(true);
    expect(podeIniciarFestival(estado)).toBe(false);
    expect(iniciarFestival(estado).eventos).toEqual([]);
  });

  it('a festa acaba aos 42 s (ou com Esc): a entrada, a etapa fim e o cartão, uma vez só', () => {
    const inicio = semTeclas(noSantuario(criarFixtureParte3({ etapa: 'esperar-noite' }), 21)).estado;
    const quase = semTeclas(inicio, 20 * 41);
    expect(quase.estado.ilhaNova.parte3.etapa).toBe('festa');
    const fim = semTeclas(quase.estado, 25);
    expect(fim.estado.ilhaNova.parte3.etapa).toBe('fim');
    expect(fim.estado.caderno['festa-dos-filhotes']).toBeTruthy();
    expect(fim.estado.tempoFestaParte3).toBeUndefined();
    expect(fim.eventos.filter(e => e.tipo === 'cartaoFinalParte3')).toHaveLength(1);
    expect(concluirFestaParte3(fim.estado).eventos).toEqual([]);
    // Esc no começo leva ao mesmo fim.
    expect(concluirFestaParte3(inicio).estado.ilhaNova.parte3.etapa).toBe('fim');
  });

  it('recarregar no meio da festa começa a festa de novo, sem gravar o tempo', () => {
    const meio = semTeclas(noSantuario(criarFixtureParte3({ etapa: 'esperar-noite' }), 21), 200).estado;
    const texto = serializar(meio);
    expect(texto).not.toContain('tempoFestaParte3');
    const volta = carregar(texto);
    const salvo = volta.estado ?? volta;
    expect(salvo.ilhaNova.parte3.etapa).toBe('festa');
    expect(semTeclas({ ...salvo, etapa: 'jogando' }).estado.tempoFestaParte3).toBeLessThan(0.1);
  });

  it('o cartão final: os 7 nomes e dias do salvo na ordem, 29 de 29 e os dias na ilha', () => {
    const base = noSantuario(criarFixtureParte3({ etapa: 'fim' }), 21);
    const caderno = { ...base.caderno };
    for (const e of ENTRADAS.filter(x => x.aba === 'misteriosa')) caderno[e.id] = { dia: 30, quadrado: 'C7' };
    const d = dadosDoCartaoFinal({ ...base, caderno }, 'Elis');
    expect(d.filhotes.map(f => f.especie)).toEqual(ordemDaFila(base.ilhaNova));
    expect(d.filhotes[0]).toEqual({ especie: 'brasa', nome: 'Fagulha', dia: 20 });
    expect(d.filhotes[6]).toEqual({ especie: 'lua', nome: 'Luar', dia: 25 });
    expect(d.noCaderno).toBe('29 de 29');
    expect(d.diasNaIlha).toBe(32);
    expect(d.frase).toBe(`${base.dragao.nome} e Elis trouxeram a vida para a ilha nova, e os 7 filhotes aprenderam a voar!`);
  });
});

describe('Ilhas dos Dragões — Etapa 3D: os filhotes moram no Santuário', () => {
  it('Q5: o E vai para o dragão mais perto dela, filhote ou adulto', () => {
    const base = noSantuario(criarFixtureParte3({ etapa: 'fim' }), 10);
    for (const esp of ['brasa', 'folha', 'agua', 'cristal', 'gelo']) {
      const f = lugarNoSantuario(esp);
      const pai = POLEIROS_SANTUARIO[esp];
      const dele = noPonto(base, { x: f.x + (f.x - pai.x) * 0.2, z: f.z + (f.z - pai.z) * 0.2 }, 10);
      expect(amigoPertoParaFalar(dele)?.amigo).toBe(esp); // sem a regra, ganharia o pai
      expect(acaoPerto(dele)).toMatchObject({ acao: 'brincar-filhote', especie: esp });
      const doPai = noPonto(base, { x: pai.x + (pai.x - f.x) * 0.2, z: pai.z + (pai.z - f.z) * 0.2 }, 10);
      expect(acaoPerto(doPai)).toMatchObject({ tipo: 'santuario', amigo: esp });
    }
  });

  it('o E no filhote brinca onde ele está, e voando alto por cima não vale', () => {
    const f = lugarNoSantuario('brasa');
    const base = noPonto(criarFixtureParte3({ etapa: 'fim' }), { x: f.x - 1.5, z: f.z }, 10);
    expect(acaoPerto(base).rotulo).toBe('E: brincar com Fagulha');
    const ev = executarAcaoE(base).eventos.find(e => e.tipo === 'brincarFilhote');
    expect(Math.hypot(ev.pos.x - f.x, ev.pos.z - f.z)).toBeLessThan(0.2);
    const alto = { ...base, posicao: { ...base.posicao, y: base.posicao.y + 12, modo: 'voo' } };
    expect(filhotePertoParaFalar(alto)).toBeNull();
    // Voando de um lugar para o outro, ele não conversa.
    expect(filhotePertoParaFalar(base, { posFilhotes: { brasa: { x: f.x, y: base.posicao.y, z: f.z, noAr: true } } })).toBeNull();
  });

  it('Q8: cada um visita a ilha na sua hora, um de cada vez, das 7 h às 21 h', () => {
    const base = criarFixtureParte3({ etapa: 'fim' });
    const em = (esp, hora) => lugarDoFilhote({ ...base, relogio: { dia: 60, hora } }, esp);
    expect(Math.hypot(em('agua', 14).x - PISCINA.x, em('agua', 14).z - PISCINA.z)).toBeLessThan(1);
    expect(em('agua', 16)).toMatchObject({ visita: false, x: lugarNoSantuario('agua').x });
    for (let hora = 0; hora < 24; hora += 0.5) {
      const fora = ORDEM_DOS_FILHOTES.filter(esp => em(esp, hora).visita);
      expect(fora).toHaveLength(hora >= 7 && hora < 21 ? 1 : 0);
    }
    for (const esp of ORDEM_DOS_FILHOTES) {
      const v = lugarDaVisita(esp, base.ilhaNova);
      expect(Math.hypot(v.x - ILHA_MISTERIOSA.x, v.z - ILHA_MISTERIOSA.z)).toBeLessThan(ILHA_MISTERIOSA.raio);
      if (esp !== 'agua') expect(alturaDoTerreno(v.x, v.z)).toBeGreaterThan(0.5);
      expect(HORARIO_DA_VISITA[esp][1] - HORARIO_DA_VISITA[esp][0]).toBe(2);
    }
    // Antes da festa, ninguém sai do Santuário.
    expect(lugarDoFilhote({ ...criarFixtureParte3({ etapa: 'esperar-noite' }), relogio: { dia: 60, hora: 14 } }, 'agua').visita).toBe(false);
  });

  it('de noite todos dormem, menos o da lua; de dia, só o da lua cochila', () => {
    const base = criarFixtureParte3({ etapa: 'fim' });
    const dormem = hora => ORDEM_DOS_FILHOTES.filter(esp => estaDormindo({ ...base, relogio: { dia: 60, hora } }, esp));
    expect(dormem(22)).toEqual(ORDEM_DOS_FILHOTES.filter(e => e !== 'lua'));
    expect(dormem(10)).toEqual(['lua']);
  });

  it('indo e voltando da ilha, o filhote voa perto dela e nunca pula de lugar à vista', () => {
    const base = criarFixtureParte3({ etapa: 'fim' });
    const casa = lugarDoFilhote({ ...base, relogio: { dia: 60, hora: 6 } }, 'brasa');
    const visita = lugarDaVisita('brasa', base.ilhaNova);
    const longe = (p, c) => Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) > DISTANCIA_DA_VIAGEM;
    for (const [de, para, cam] of [
      [casa, visita, { x: SANTUARIO.x, y: 40, z: SANTUARIO.z }],
      [visita, casa, { x: SANTUARIO.x, y: 40, z: SANTUARIO.z }],
      [casa, visita, { x: visita.x + 10, y: 8, z: visita.z }],
    ]) {
      let f = passoDaViagem(null, de, DT, cam);
      let chegou = false;
      for (let i = 0; i < 1200 && !chegou; i += 1) {
        const antes = f;
        f = passoDaViagem(f, para, DT, cam);
        if (!longe(antes, cam)) expect(Math.hypot(f.x - antes.x, f.y - antes.y, f.z - antes.z)).toBeLessThan(2);
        expect(f.y).toBeGreaterThanOrEqual(Math.max(0, alturaDoTerreno(f.x, f.z)) - 0.2);
        chegou = !f.noAr;
      }
      expect(chegou).toBe(true);
      expect(Math.hypot(f.x - para.x, f.z - para.z)).toBeLessThan(0.1);
    }
  });
});
