// O caminho do “Além da névoa” tem de estar sempre claro, nos 3 níveis (2026-12-23). A Elis pôs a ilha na Mesa do
// Mapa antes de pousar junto da fogueira e ficou presa: a pista mandava ir à Mesa, que já estava pronta.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as pedaco from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { criarEstadoAlem } from '../Games/ilhas-dos-dragoes/alem-base.js';
import { folhaDe } from '../Games/ilhas-dos-dragoes/folhas.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';
import { rumoEntre, textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

const NIVEIS = ['passeio', 'aventura', 'desafio'];
const MESA = ['passagem', 'acampamento', 'pegadas'];
const { PECAS_DO_ACAMPAMENTO: P } = pedaco;
const mundo = (alem, { nivel = 'desafio', x = 1227, z = 14, y = 7.4, modo = 'chao', hora = 11 } = {}) => ({
  ...criarEstado({ etapa: 'jogando' }),
  nivel,
  relogio: { dia: 59, hora },
  posicao: { x, y, z, direcao: 131, modo, velocidade: 0, vy: 0 },
  alem: { ...criarEstadoAlem(), aberta: true, ...alem },
});
const naIlha = (id, etapa, mais = {}) => ({
  etapa: id === 'pegadas' ? 'pegadas' : 'duas-ilhas',
  mesa: id === 'pegadas' ? MESA : [...MESA, id],
  daVez: id,
  ilhas: { ...(id === 'pegadas' ? {} : { pegadas: { etapa: 'fim', feitos: [], dados: {} } }), [id]: { etapa, feitos: [], dados: {}, ...mais } },
});

beforeAll(() => definirAlem({ ...pedaco, __carregada: true }));
afterAll(() => definirAlem(null));

/** Põe os 3 lugares na Mesa, com a conta do Desafio. */
function porNaMesa(e0) {
  let e = e0;
  for (const id of MESA) {
    const r = pedaco.tentarQuadradoNaMesa(e, pedaco.quadradoDoLugar(id));
    e = r.pedirConta ? pedaco.tentarContaNaMesa(e, id, pedaco.contaDoLugar(id).metros).estado : r.estado;
  }
  return e;
}

describe('a Mesa do Mapa antes da fogueira não trava mais', () => {
  it('chegar voando, abrir a Mesa e só depois pousar leva ao dragão-folha, nos 3 níveis', () => {
    for (const nivel of NIVEIS) {
      let e = mundo({ etapa: 'acampamento' }, { nivel, x: P.mesa.x, z: P.mesa.z - 4, y: 6, modo: 'voo' });
      expect(pedaco.acaoPerto(e).tipo).toBe('alem-mesa');
      e = porNaMesa(e);
      expect(e.alem.etapa).toBe('pegadas');
      e = { ...e, posicao: { ...e.posicao, x: P.pouso.x, z: P.pouso.z, y: 3, modo: 'chao' } };
      const r = pedaco.atualizar(e, {}, 0.016);
      expect(r.estado.alem.etapa).toBe('pegadas');
      expect(r.estado.caderno['o-acampamento']).toBeTruthy();
      expect(r.eventos.map(ev => ev.tipo)).not.toContain('balaoAcampamento');
    }
  });

  it('o mundo que já estava preso se conserta ao abrir, sem perder as pegadas medidas', () => {
    const preso = mundo({
      etapa: 'mesa', mesa: MESA, daVez: 'pegadas',
      ilhas: { pegadas: { etapa: 'amigo', feitos: ['gordinha', 'redonda', 'fina'], dados: { regua: { fina: 15, gordinha: 30, redonda: 75 } } } },
    });
    let e = carregar(serializar(preso)).estado;
    const r = pedaco.atualizar(e, {}, 0.016);
    expect(r.estado.alem.etapa).toBe('pegadas');
    expect(r.eventos.map(ev => ev.tipo)).toContain('salvar');
    expect(r.eventos.find(ev => ev.chave === 'alem-mapa-pronto').texto).toContain('dragão-folha');
    expect(textoDaPista('alem', r.estado, 'desafio').texto).toContain('dragão-folha');
    // Só uma vez.
    expect(pedaco.atualizar(r.estado, {}, 0.016).eventos.map(ev => ev.chave)).not.toContain('alem-mapa-pronto');

    e = { ...r.estado, posicao: { ...r.estado.posicao, x: P.amigo.x - 3, y: 3, z: P.amigo.z } };
    expect(pedaco.acaoPerto(e).tipo).toBe('alem-amigo');
    const conversa = pedaco.conversarComFolhaNoVale(e);
    expect(conversa.estado.alem.ilhas.pegadas).toMatchObject({ etapa: 'filhote', feitos: ['gordinha', 'redonda', 'fina'] });
    expect(conversa.fala).toContain('filhotinho');
  });
});

describe('a pista diz o que fazer em todos os passos', () => {
  const casos = [
    ['acampamento', { etapa: 'acampamento' }],
    ['mesa', { etapa: 'mesa' }],
    ...['amigo', 'trilhas', 'filhote', 'fujao', 'farol', 'pegadona'].map(e => [`pegadas ${e}`, { ...naIlha('pegadas', e), farois: e === 'pegadona' ? ['pegadas'] : [] }]),
    ['abrir o jardim', { etapa: 'duas-ilhas', mesa: MESA, ilhas: { pegadas: { etapa: 'fim', feitos: [], dados: {} } } }],
    ...pedaco.ETAPAS_JARDIM.filter(e => e !== 'fim').map(e => [`jardim ${e}`, naIlha('jardim', e)]),
    ...pedaco.ETAPAS_AZUL.filter(e => !['mapa', 'fim'].includes(e)).map(e => [`azul ${e}`, naIlha('azul', e)]),
    ['três rumos', { etapa: 'tres-rumos' }],
    ['presentes', { etapa: 'morro' }],
    ['morro', { etapa: 'morro', presentes: { ramo: 'guardado', flor: 'guardado', concha: 'guardado' } }],
    ['nome', { etapa: 'nome' }],
  ];

  it.each(casos)('%s: título com o passo, seta, distância e marca no mapa, nos 3 níveis', (_nome, alem) => {
    for (const nivel of NIVEIS) {
      for (const hora of [11, 22]) {
        const pista = textoDaPista('alem', mundo(alem, { nivel, hora }), nivel);
        expect(pista.titulo).toMatch(/ · passo \d de \d$/);
        expect(pista.texto.length).toBeGreaterThan(20);
        expect(pista.texto).not.toMatch(/undefined|null|NaN/);
        expect(pista.onde).toMatch(/quadrado \w\d|bem aqui/);
        expect(folhaDe(pista.marco.x)).toBe(2);
        expect(pista.guia).toMatchObject({ x: pista.marco.x, z: pista.marco.z, sempre: true });
      }
    }
  });

  it('na dança, a seta some para ela procurar a flor e volta depois de um engano', () => {
    const procurando = naIlha('jardim', 'danca', { dados: { horaDanca: 11 } });
    expect(textoDaPista('alem', mundo(procurando), 'desafio').marco).toBeNull();
    const errou = naIlha('jardim', 'danca', { dados: { horaDanca: 11, enganoDanca: true } });
    expect(textoDaPista('alem', mundo(errou), 'desafio').marco).toMatchObject({ x: pedaco.FLORES_DANCA[0].x });
  });

  it('em casa no meio da aventura, a pista manda atravessar a névoa de novo', () => {
    for (const nivel of NIVEIS) {
      const pista = textoDaPista('alem', mundo(naIlha('pegadas', 'trilhas'), { nivel, x: 0, z: 250 }), nivel);
      expect(pista.texto).toContain('parede branca');
      expect(folhaDe(pista.marco.x)).toBe(1);
    }
  });
});

describe('como abrir cada ilha', () => {
  const situacoes = alem => pedaco.caminhoDasIlhas(mundo(alem)).map(i => i.situacao);

  it('a lista do mapa acompanha a história', () => {
    expect(situacoes({ etapa: 'mesa' })).toEqual(['abrir', 'fechada', 'fechada', 'fechada']);
    expect(situacoes(naIlha('pegadas', 'trilhas'))).toEqual(['aberta', 'fechada', 'fechada', 'fechada']);
    expect(situacoes({ ...naIlha('jardim', 'amigo') })).toEqual(['pronta', 'aberta', 'abrir', 'fechada']);
    expect(situacoes({ etapa: 'fim' })).toEqual(['pronta', 'pronta', 'pronta', 'pronta']);
  });

  it('chegar numa ilha fechada, ou olhar o farol dela, diz como se abre', () => {
    const J = pedaco.FAROIS_ALEM.jardim;
    const e = { ...mundo(naIlha('pegadas', 'trilhas'), { x: J.x + 6, z: J.z, y: 6.2 }), tempoDeJogo: 5000 };
    const aviso = pedaco.atualizar(e, {}, 0.016).eventos.find(ev => ev.chave === 'alem-ilha-fechada');
    expect(aviso.texto).toBe('O Jardim Gigante ainda está fechado. Para abrir, termine primeiro a Ilha das Pegadas.');
    expect(pedaco.atualizar({ ...e, tempoDeJogo: 5010 }, {}, 0.016).eventos.some(ev => ev.chave === 'alem-ilha-fechada')).toBe(false);
    const farol = pedaco.falaDoFarolFrio(e, 'jardim', { rumoEntre });
    expect(farol).toContain('termine primeiro a Ilha das Pegadas');
    expect(farol).toContain('Agora: Meça as pegadas');
  });

  it('com as duas ilhas postas de uma vez na Mesa, a pista segue a primeira', () => {
    let e = mundo({ etapa: 'duas-ilhas', mesa: MESA, ilhas: { pegadas: { etapa: 'fim', feitos: [], dados: {} } } }, { nivel: 'aventura' });
    for (const id of ['jardim', 'azul']) e = pedaco.tentarQuadradoNaMesa(e, pedaco.quadradoDoLugar(id)).estado;
    expect(e.alem.mesa).toEqual([...MESA, 'jardim', 'azul']);
    expect(textoDaPista('alem', e, 'aventura').texto).toContain('dragão-nuvem');
  });
});
