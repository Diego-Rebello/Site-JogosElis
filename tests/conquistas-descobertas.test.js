import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ATIVIDADES_DESCOBERTAS, CONQUISTAS, LABIRINTO, PAGINAS, PASSEIO, TOTAL_FIGURINHAS, acumularFeitos, avaliarConquistas,
  diaLocal, progressoDe, resumirConquista,
} from '../shared/conquistas-descobertas.js';
import {
  FIGURINHAS, conquistasDaAtividade, obterAlbum, obterConfiguracoes, obterEstado, registrarFeitos, registrarRodada,
  salvarConfiguracoes, zerarAlbum,
} from '../shared/descobertas.js';

function criarArmazenamento(inicial) {
  const dados = new Map(inicial ? [['jogos-elis:descobertas', JSON.stringify(inicial)]] : []);
  return {
    dados,
    getItem: chave => dados.get(chave) ?? null,
    setItem: (chave, valor) => dados.set(chave, valor),
    removeItem: chave => dados.delete(chave),
  };
}

const ids = lista => lista.map(conquista => conquista.id);
const mapa = (nivel, numero, extra = {}) => ({
  mapaId: `rael-aventura-${nivel}-${numero}`, nivel, aventura: true, dicas: 1, ...extra,
});

describe('Conquistas — catálogo', () => {
  it('tem ids únicos, metas inteiras e páginas conhecidas', () => {
    expect(new Set(ids(CONQUISTAS)).size).toBe(CONQUISTAS.length);
    const paginas = new Set(PAGINAS.map(pagina => pagina.id));
    CONQUISTAS.forEach(conquista => {
      expect(Number.isInteger(conquista.meta) && conquista.meta >= 1).toBe(true);
      expect(paginas.has(conquista.pagina)).toBe(true);
      expect(conquista.nome && conquista.comoGanhar && conquista.parabens).toBeTruthy();
    });
  });

  it('usa só figuras que já existem em public/figuras', () => {
    [...CONQUISTAS, ...PAGINAS].forEach(item => {
      expect(existsSync(resolve('public', `.${item.figura}`)), item.figura).toBe(true);
    });
  });

  it('conta o mesmo número de figurinhas comuns que o álbum', () => {
    expect(TOTAL_FIGURINHAS).toBe(FIGURINHAS.length);
  });

  it('não premia rapidez, erro nem dias seguidos', () => {
    const frases = CONQUISTAS.map(conquista => `${conquista.nome} ${conquista.comoGanhar} ${conquista.parabens}`).join(' ');
    expect(frases).not.toMatch(/rápid|depressa|sem errar|seguid|perdeu/i);
  });

  it('gera duas conquistas por brincadeira, menos a estreia do labirinto', () => {
    const brincadeiras = CONQUISTAS.filter(conquista => conquista.pagina === 'brincadeiras');
    expect(brincadeiras).toHaveLength(ATIVIDADES_DESCOBERTAS.length * 2 - 1);
    expect(ids(brincadeiras)).not.toContain(`${LABIRINTO}-estreia`);
  });
});

describe('Conquistas — acumular feitos do labirinto', () => {
  it('não altera as marcas que recebeu', () => {
    const antes = { [LABIRINTO]: { estrelas: 1 } };
    acumularFeitos(LABIRINTO, antes, { estrela: true, aventura: true });
    expect(antes).toEqual({ [LABIRINTO]: { estrelas: 1 } });
  });

  it('guarda mapas, obstáculos, estrela e mapas sem dica', () => {
    let marcas = {};
    marcas = acumularFeitos(LABIRINTO, marcas, mapa('normal', 3, { ponte: true, semaforo: true, dicas: 0 }));
    marcas = acumularFeitos(LABIRINTO, marcas, mapa('normal', 3, { ponte: true }));
    marcas = acumularFeitos(LABIRINTO, marcas, mapa('esperto', 1, { estrela: true, portao: true }));
    expect(marcas[LABIRINTO]).toEqual({
      mapas: { 'rael-aventura-normal-3': 2, 'rael-aventura-esperto-1': 1 },
      estrelas: 1,
      semDica: 1,
      usou: { ponte: 2, semaforo: 1, portao: 1 },
    });
  });

  it('só conta "sem dica" nos níveis normal e esperto', () => {
    const marcas = acumularFeitos(LABIRINTO, {}, mapa('facil', 1, { dicas: 0 }));
    expect(marcas[LABIRINTO].semDica).toBe(0);
  });

  it('no modo clássico conta a estrela, mas não mapas, obstáculos nem "sem dica"', () => {
    const marcas = acumularFeitos(LABIRINTO, {}, {
      mapaId: 'classico-esperto-1', nivel: 'esperto', aventura: false, dicas: 0, estrela: true, ponte: true,
    });
    expect(marcas[LABIRINTO]).toEqual({ mapas: {}, estrelas: 1, semDica: 0, usou: {} });
  });

  it('marca o dia local de cada rodada, sem repetir', () => {
    const dia = new Date(2026, 8, 19, 23, 50);
    let marcas = acumularFeitos('toque-na-figura', {}, {}, dia);
    marcas = acumularFeitos('rimas-com-figuras', marcas, {}, dia);
    marcas = acumularFeitos('rimas-com-figuras', marcas, {}, new Date(2026, 8, 21, 8, 0));
    expect(marcas.geral.dias).toEqual(['2026-09-19', '2026-09-21']);
    expect(diaLocal(dia)).toBe('2026-09-19');
  });

  it('aguenta marcas estragadas', () => {
    const marcas = acumularFeitos(LABIRINTO, { geral: { dias: 'ontem' }, [LABIRINTO]: { mapas: 3, estrelas: 'x' } },
      mapa('facil', 2, { estrela: true }));
    expect(marcas[LABIRINTO].estrelas).toBe(1);
    expect(marcas[LABIRINTO].mapas).toEqual({ 'rael-aventura-facil-2': 1 });
    expect(marcas.geral.dias).toHaveLength(1);
  });
});

describe('Conquistas — avaliação', () => {
  const contexto = (atividades = {}, marcas = {}, figurinhas = []) => ({ atividades, marcas, figurinhas });

  it('nada vem de graça sem brincar', () => {
    expect(avaliarConquistas(contexto())).toEqual([]);
  });

  it('não devolve de novo o que já foi ganho', () => {
    const ctx = contexto({ 'toque-na-figura': { rodadas: 1 } });
    expect(ids(avaliarConquistas(ctx))).toEqual(['toque-na-figura-estreia']);
    expect(avaliarConquistas(ctx, { 'toque-na-figura-estreia': '2026-09-19' })).toEqual([]);
  });

  it('limita o progresso à meta e resume sem a função de medir', () => {
    const fa = CONQUISTAS.find(conquista => conquista.id === 'toque-na-figura-fa');
    const ctx = contexto({ 'toque-na-figura': { rodadas: 14 } });
    expect(progressoDe(fa, ctx)).toBe(10);
    const resumo = resumirConquista(fa, contexto({ 'toque-na-figura': { rodadas: 4 } }));
    expect(resumo).toMatchObject({ id: 'toque-na-figura-fa', progresso: 4, meta: 10, ganha: false, ganhaEm: null });
    expect(resumo).not.toHaveProperty('medir');
  });
});

describe('Conquistas — no álbum do Rael', () => {
  let armazenamento;
  beforeEach(() => {
    armazenamento = criarArmazenamento();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 8, 19, 10, 0));
  });
  afterEach(() => vi.useRealTimers());

  const jogarLabirinto = feitos => registrarRodada(LABIRINTO, { feitos }, armazenamento);

  it('a primeira rodada continua dando a figurinha comum e celebra a estreia', () => {
    const resultado = registrarRodada('toque-na-figura', {}, armazenamento);
    expect(resultado.figurinha).toBe(FIGURINHAS[0]);
    expect(ids(resultado.conquistasNovas)).toEqual(['toque-na-figura-estreia']);
    expect(resultado.conquistasNovas[0]).toMatchObject({ ganha: true, nome: 'Primeiro toque' });
  });

  it('baixar a ponte concede a conquista uma vez só, com ou sem dica', () => {
    const primeira = jogarLabirinto(mapa('normal', 1, { ponte: true, dicas: 4 }));
    expect(ids(primeira.conquistasNovas)).toEqual(['lab-primeira-garagem', 'lab-ponte']);
    const segunda = jogarLabirinto(mapa('normal', 2, { ponte: true }));
    expect(segunda.conquistasNovas).toEqual([]);
    expect(segunda.figurinha).toBe(FIGURINHAS[1]);
  });

  it('dez mapas diferentes do nível concedem a conquista; o mesmo mapa dez vezes, não', () => {
    for (let vez = 0; vez < 10; vez += 1) jogarLabirinto(mapa('facil', 1));
    expect(obterEstado(armazenamento).conquistas).not.toHaveProperty('lab-explorar-10');
    let ultima;
    for (let numero = 2; numero <= 10; numero += 1) ultima = jogarLabirinto(mapa('facil', numero));
    expect(ids(ultima.conquistasNovas)).toContain('lab-explorar-10');
  });

  it('mapas do modo clássico não contam para os dez mapas do nível', () => {
    for (let numero = 1; numero <= 10; numero += 1) {
      jogarLabirinto({ mapaId: `rael-aventura-facil-${numero}`, nivel: 'facil', aventura: false, dicas: 0 });
    }
    expect(obterEstado(armazenamento).conquistas).not.toHaveProperty('lab-explorar-10');
  });

  it('"Eu consigo!" pede três mapas normal ou esperto sem dica', () => {
    jogarLabirinto(mapa('normal', 1, { dicas: 0 }));
    jogarLabirinto(mapa('facil', 1, { dicas: 0 }));
    jogarLabirinto(mapa('esperto', 1, { dicas: 2 }));
    jogarLabirinto(mapa('esperto', 2, { dicas: 0 }));
    expect(obterEstado(armazenamento).conquistas).not.toHaveProperty('lab-eu-consigo');
    const terceira = jogarLabirinto(mapa('normal', 2, { dicas: 0 }));
    expect(ids(terceira.conquistasNovas)).toContain('lab-eu-consigo');
  });

  it('usar os quatro obstáculos, em qualquer ordem e mapa, faz o mestre do trânsito', () => {
    jogarLabirinto(mapa('facil', 1, { semaforo: true }));
    jogarLabirinto(mapa('normal', 1, { ponte: true }));
    jogarLabirinto(mapa('esperto', 1, { portao: true }));
    const ultima = jogarLabirinto(mapa('esperto', 2, { obras: true }));
    expect(ids(ultima.conquistasNovas)).toEqual(['lab-desvio', 'lab-mestre-transito']);
  });

  it('dias diferentes contam mesmo sem serem seguidos', () => {
    [1, 4, 9, 20].forEach(dia => {
      vi.setSystemTime(new Date(2026, 9, dia, 9, 0));
      registrarRodada('rimas-com-figuras', {}, armazenamento);
    });
    expect(obterEstado(armazenamento).conquistas).not.toHaveProperty('geral-dias-5');
    vi.setSystemTime(new Date(2027, 0, 2, 9, 0));
    const quinta = registrarRodada('rimas-com-figuras', {}, armazenamento);
    expect(ids(quinta.conquistasNovas)).toContain('geral-dias-5');
  });

  it('completar as figurinhas comuns rende o álbum cheio', () => {
    let ultima;
    FIGURINHAS.forEach(() => { ultima = registrarRodada('toque-na-figura', {}, armazenamento); });
    expect(ids(ultima.conquistasNovas)).toContain('geral-album');
  });

  it('obterAlbum traz as conquistas com progresso e a contagem', () => {
    jogarLabirinto(mapa('normal', 1, { estrela: true }));
    const album = obterAlbum(armazenamento);
    expect(album.totalConquistas).toBe(CONQUISTAS.length);
    expect(album.conquistasGanhas).toBe(1);
    expect(album.conquistas.find(conquista => conquista.id === 'lab-estrelas')).toMatchObject({ progresso: 1, meta: 5, ganha: false });
    expect(album.conquistas.find(conquista => conquista.id === 'lab-primeira-garagem')).toMatchObject({ ganha: true });
  });

  it('conquistasDaAtividade devolve só as da brincadeira', () => {
    const doLabirinto = conquistasDaAtividade(LABIRINTO, armazenamento);
    expect(doLabirinto.every(conquista => conquista.atividade === LABIRINTO)).toBe(true);
    expect(ids(doLabirinto)).toContain('lab-chaveiro');
    expect(ids(doLabirinto)).toContain(`${LABIRINTO}-fa`);
  });

  it('zerar apaga marcas e conquistas e mantém as preferências', () => {
    salvarConfiguracoes({ tema: 'animais' }, armazenamento);
    jogarLabirinto(mapa('normal', 1, { ponte: true }));
    zerarAlbum(armazenamento);
    const estado = obterEstado(armazenamento);
    expect(estado).toMatchObject({ marcas: {}, conquistas: {}, figurinhas: [], atividades: {} });
    expect(obterConfiguracoes(armazenamento).tema).toBe('animais');
    expect(ids(jogarLabirinto(mapa('normal', 1, { ponte: true })).conquistasNovas)).toContain('lab-ponte');
  });
});

describe('Conquistas — estado salvo na versão 1', () => {
  const versao1 = {
    versao: 1,
    nome: 'Rael',
    alternativas: 3,
    atividades: {
      'toque-na-figura': { rodadas: 12, ultimaEm: '2026-09-10T10:00:00.000Z' },
      [LABIRINTO]: { rodadas: 2, ultimaEm: '2026-09-11T10:00:00.000Z' },
    },
    figurinhas: [FIGURINHAS[0], FIGURINHAS[1]],
  };

  it('abre sem erro, mantém o que havia e ganha o que dá para deduzir', () => {
    const armazenamento = criarArmazenamento(versao1);
    const estado = obterEstado(armazenamento);
    expect(estado.figurinhas).toEqual(versao1.figurinhas);
    expect(estado.atividades).toEqual(versao1.atividades);
    expect(Object.keys(estado.conquistas).sort()).toEqual(
      ['lab-primeira-garagem', 'toque-na-figura-estreia', 'toque-na-figura-fa'].sort(),
    );
  });

  it('não celebra as conquistas deduzidas na primeira rodada depois da migração', () => {
    const armazenamento = criarArmazenamento(versao1);
    const resultado = registrarRodada('toque-na-figura', {}, armazenamento);
    expect(resultado.conquistasNovas).toEqual([]);
    expect(obterEstado(armazenamento).conquistas).toHaveProperty('toque-na-figura-fa');
  });

  it('mantém ids desconhecidos e descarta datas inválidas', () => {
    const armazenamento = criarArmazenamento({ ...versao1, versao: 2, conquistas: { antiga: '2026-01-01', ruim: 5 } });
    expect(obterEstado(armazenamento).conquistas).toEqual({ antiga: '2026-01-01' });
    expect(() => obterAlbum(armazenamento)).not.toThrow();
  });
});

describe('Conquistas — Corrida do Rael (Etapa 5)', () => {
  it('A5.2: conclui uma rodada em armazenamento falso e recebe figurinha, atividade com rodadas: 1 e somente corrida-do-rael-estreia entre as conquistas específicas do jogo', () => {
    const armazenamento = criarArmazenamento();
    const premio = registrarRodada('corrida-do-rael', {}, armazenamento);
    expect(premio.figurinha).toBeTruthy();
    expect(premio.atividade).toMatchObject({ rodadas: 1 });
    const novasIds = ids(premio.conquistasNovas);
    const conquistasDoJogo = novasIds.filter(id => id.startsWith('corrida-do-rael-'));
    expect(conquistasDoJogo).toEqual(['corrida-do-rael-estreia']);
  });

  it('A5.3: após nove rodadas, "Piloto experiente" ainda não foi liberada; na décima, aparece uma vez; na décima primeira, não reaparece', () => {
    const armazenamento = criarArmazenamento();
    for (let i = 1; i <= 9; i++) {
      const res = registrarRodada('corrida-do-rael', {}, armazenamento);
      expect(ids(res.conquistasNovas)).not.toContain('corrida-do-rael-fa');
    }
    const decima = registrarRodada('corrida-do-rael', {}, armazenamento);
    expect(ids(decima.conquistasNovas)).toContain('corrida-do-rael-fa');
    expect(obterEstado(armazenamento).atividades['corrida-do-rael'].rodadas).toBe(10);

    const decimaPrimeira = registrarRodada('corrida-do-rael', {}, armazenamento);
    expect(ids(decimaPrimeira.conquistasNovas)).not.toContain('corrida-do-rael-fa');
    expect(obterEstado(armazenamento).atividades['corrida-do-rael'].rodadas).toBe(11);
  });

  it('A5.4: rodada representada como "com ajuda" recebe exatamente as mesmas conquistas de quantidade; sem condição de rapidez ou acerto de primeira', () => {
    const armazenamento = criarArmazenamento();
    const res = registrarRodada('corrida-do-rael', { feitos: { comAjuda: 6 } }, armazenamento);
    expect(ids(res.conquistasNovas)).toContain('corrida-do-rael-estreia');
    expect(res.atividade.rodadas).toBe(1);
  });

  it('A5.5: teste de catálogo confirma IDs únicos, figuras existentes e duas conquistas ligadas à atividade corrida-do-rael', () => {
    const doJogo = CONQUISTAS.filter(c => c.atividade === 'corrida-do-rael');
    expect(doJogo).toHaveLength(2);
    expect(ids(doJogo)).toEqual(['corrida-do-rael-estreia', 'corrida-do-rael-fa']);
    doJogo.forEach(c => {
      expect(existsSync(resolve('public', `.${c.figura}`)), c.figura).toBe(true);
      expect(c.nome).toBeTruthy();
      expect(c.comoGanhar).toBeTruthy();
      expect(c.parabens).toBeTruthy();
    });
  });

  it('A5.6: "Explorador de brincadeiras" exige agora também a Corrida do Rael e só é liberada quando todas as atividades do catálogo têm rodada >= 1', () => {
    const armazenamento = criarArmazenamento();
    const outras = ATIVIDADES_DESCOBERTAS.filter(a => a.id !== 'corrida-do-rael');

    outras.forEach(a => {
      registrarRodada(a.id, {}, armazenamento);
    });
    expect(obterEstado(armazenamento).conquistas).not.toHaveProperty('geral-todas');

    const final = registrarRodada('corrida-do-rael', {}, armazenamento);
    expect(ids(final.conquistasNovas)).toContain('geral-todas');
    expect(obterEstado(armazenamento).conquistas).toHaveProperty('geral-todas');
  });
});

describe('Conquistas — Grande Prêmio do Rael (Etapa 5)', () => {
  it('a primeira corrida concluída dá figurinha e "Primeira bandeirada"', () => {
    const armazenamento = criarArmazenamento();
    const premio = registrarRodada('grande-premio', {}, armazenamento);
    expect(premio.figurinha).toBeTruthy();
    expect(premio.atividade).toMatchObject({ rodadas: 1 });
    const doJogo = ids(premio.conquistasNovas).filter(id => id.startsWith('grande-premio-'));
    expect(doJogo).toEqual(['grande-premio-estreia']);
    expect(premio.conquistasNovas.find(c => c.id === 'grande-premio-estreia').nome).toBe('Primeira bandeirada');
  });

  it('"Campeão das pistas" não vem em 9 corridas, vem na 10.ª e não se repete na 11.ª', () => {
    const armazenamento = criarArmazenamento();
    for (let i = 1; i <= 9; i++) {
      const res = registrarRodada('grande-premio', {}, armazenamento);
      expect(ids(res.conquistasNovas)).not.toContain('grande-premio-fa');
    }
    const decima = registrarRodada('grande-premio', {}, armazenamento);
    expect(ids(decima.conquistasNovas)).toEqual(expect.arrayContaining(['grande-premio-fa']));
    expect(decima.conquistasNovas.find(c => c.id === 'grande-premio-fa').nome).toBe('Campeão das pistas');
    expect(obterEstado(armazenamento).atividades['grande-premio'].rodadas).toBe(10);

    const decimaPrimeira = registrarRodada('grande-premio', {}, armazenamento);
    expect(ids(decimaPrimeira.conquistasNovas)).not.toContain('grande-premio-fa');
    expect(obterEstado(armazenamento).atividades['grande-premio'].rodadas).toBe(11);
  });

  it('a figura das duas conquistas é o carro de corrida da subpasta, e o arquivo existe', () => {
    const doJogo = CONQUISTAS.filter(c => c.atividade === 'grande-premio');
    expect(ids(doJogo)).toEqual(['grande-premio-estreia', 'grande-premio-fa']);
    doJogo.forEach(c => {
      expect(c.figura).toBe('/figuras/corrida/carro-de-corrida.svg');
      expect(existsSync(resolve('public', `.${c.figura}`)), c.figura).toBe(true);
    });
  });

  it('entra no catálogo logo depois da Corrida do Rael', () => {
    const idsDasAtividades = ATIVIDADES_DESCOBERTAS.map(a => a.id);
    expect(idsDasAtividades.indexOf('grande-premio')).toBe(idsDasAtividades.indexOf('corrida-do-rael') + 1);
  });

  it('"Explorador de brincadeiras" passa a exigir também o Grande Prêmio', () => {
    const armazenamento = criarArmazenamento();
    ATIVIDADES_DESCOBERTAS.filter(a => a.id !== 'grande-premio')
      .forEach(a => registrarRodada(a.id, {}, armazenamento));
    expect(obterEstado(armazenamento).conquistas).not.toHaveProperty('geral-todas');

    const final = registrarRodada('grande-premio', {}, armazenamento);
    expect(ids(final.conquistasNovas)).toContain('geral-todas');
  });
});

describe('Conquistas — Corrida 3D (Etapa 5)', () => {
  it('premia a primeira corrida concluída com figurinha e conquista própria', () => {
    const armazenamento = criarArmazenamento();
    const premio = registrarRodada('corrida-3d', {}, armazenamento);
    expect(FIGURINHAS).toContain(premio.figurinha);
    expect(premio.atividade.rodadas).toBe(1);
    expect(ids(premio.conquistasNovas).filter(id => id.startsWith('corrida-3d-'))).toEqual(['corrida-3d-estreia']);
    expect(premio.conquistasNovas.find(c => c.id === 'corrida-3d-estreia').nome).toBe('Primeira corrida 3D');
  });

  it('entrega Piloto 3D só na décima rodada, e mantém as conquistas anteriores', () => {
    const armazenamento = criarArmazenamento();
    registrarRodada('grande-premio', {}, armazenamento);
    registrarRodada('corrida-do-rael', {}, armazenamento);
    for (let rodada = 1; rodada <= 9; rodada++) {
      const premio = registrarRodada('corrida-3d', {}, armazenamento);
      expect(ids(premio.conquistasNovas)).not.toContain('corrida-3d-fa');
    }
    const decima = registrarRodada('corrida-3d', {}, armazenamento);
    expect(ids(decima.conquistasNovas)).toContain('corrida-3d-fa');
    expect(decima.conquistasNovas.find(c => c.id === 'corrida-3d-fa').nome).toBe('Piloto 3D');
    const decimaPrimeira = registrarRodada('corrida-3d', {}, armazenamento);
    expect(ids(decimaPrimeira.conquistasNovas)).not.toContain('corrida-3d-fa');
    const estado = obterEstado(armazenamento);
    expect(estado.atividades['corrida-3d'].rodadas).toBe(11);
    expect(estado.atividades['grande-premio'].rodadas).toBe(1);
    expect(estado.atividades['corrida-do-rael'].rodadas).toBe(1);
    expect(estado.conquistas).toHaveProperty('grande-premio-estreia');
    expect(estado.conquistas).toHaveProperty('corrida-do-rael-estreia');
  });

  it('usa a figura existente e entra após o Grande Prêmio no catálogo', () => {
    const doJogo = CONQUISTAS.filter(c => c.atividade === 'corrida-3d');
    expect(ids(doJogo)).toEqual(['corrida-3d-estreia', 'corrida-3d-fa']);
    doJogo.forEach(c => {
      expect(c.figura).toBe('/figuras/corrida/carro-de-corrida.svg');
      expect(existsSync(resolve('public', `.${c.figura}`))).toBe(true);
    });
    const atividades = ATIVIDADES_DESCOBERTAS.map(a => a.id);
    expect(atividades.indexOf('corrida-3d')).toBe(atividades.indexOf('grande-premio') + 1);
  });

  it('Explorador exige a Corrida 3D, mas não retira conquista já obtida', () => {
    const armazenamento = criarArmazenamento();
    ATIVIDADES_DESCOBERTAS.filter(a => a.id !== 'corrida-3d')
      .forEach(a => registrarRodada(a.id, {}, armazenamento));
    expect(obterEstado(armazenamento).conquistas).not.toHaveProperty('geral-todas');
    const premio = registrarRodada('corrida-3d', {}, armazenamento);
    expect(ids(premio.conquistasNovas)).toContain('geral-todas');

    const antigo = obterEstado(armazenamento);
    antigo.atividades['corrida-3d'] = { rodadas: 0, ultimaEm: null };
    armazenamento.setItem('jogos-elis:descobertas', JSON.stringify(antigo));
    const album = obterAlbum(armazenamento);
    expect(album.conquistas.find(c => c.id === 'geral-todas').ganha).toBe(true);
  });
});

describe('Conquistas — Passeio na Cidade (P17)', () => {
  const passeio = (extra = {}) => ({ baloes: 1, casas: [3], ponte: false, portao: false, pulos: true, ...extra });

  it('entra no catálogo depois da Corrida 3D, com estreia, fã e cinco conquistas na página Cidade', () => {
    const atividades = ATIVIDADES_DESCOBERTAS.map(a => a.id);
    expect(atividades.at(-1)).toBe('vale-dos-dinos');
    expect(atividades.indexOf(PASSEIO)).toBe(atividades.indexOf('corrida-3d') + 1);
    expect(ATIVIDADES_DESCOBERTAS.find(a => a.id === PASSEIO)).toEqual({
      id: PASSEIO, nome: 'Passeio na Cidade', figura: 'carro', estreia: 'Primeiro passeio', fa: 'Motorista da cidade',
    });
    expect(PAGINAS.map(p => p.id)).toEqual(['labirinto', 'cidade', 'dinos', 'brincadeiras', 'geral']);
    const daCidade = CONQUISTAS.filter(c => c.pagina === 'cidade');
    expect(daCidade.slice(0, 5).map(c => [c.id, c.nome, c.meta, c.figura])).toEqual([
      ['cidade-baloes', 'Pegador de balões', 10, '/figuras/cidade/balao.svg'],
      ['cidade-carteiro', 'Carteiro da cidade', 5, '/figuras/casa.svg'],
      ['cidade-ponte', 'Abre-ponte', 1, '/figuras/labirinto/ponte.svg'],
      ['cidade-chave', 'Chave do parque', 1, '/figuras/chave.svg'],
      ['cidade-dino', 'Amigo do dino', 5, '/figuras/dinossauro.svg'],
    ]);
    expect(daCidade).toHaveLength(21);
    daCidade.forEach(c => expect(c.atividade).toBe(PASSEIO));
    expect(ids(CONQUISTAS.filter(c => c.atividade === PASSEIO && c.pagina === 'brincadeiras')))
      .toEqual([`${PASSEIO}-estreia`, `${PASSEIO}-fa`]);
  });

  it('acumularPasseio soma balões, junta casas diferentes e conta passeios com ponte, portão e pulos', () => {
    const antes = { [PASSEIO]: { baloes: 2, casas: [1], ponte: 0, portao: 0, pulos: 1 } };
    let marcas = acumularFeitos(PASSEIO, antes, passeio({ baloes: 2, casas: [3, 1], ponte: true }));
    expect(antes[PASSEIO]).toEqual({ baloes: 2, casas: [1], ponte: 0, portao: 0, pulos: 1 });
    expect(marcas[PASSEIO]).toMatchObject({ baloes: 4, casas: [1, 3], ponte: 1, portao: 0, pulos: 2 });
    marcas = acumularFeitos(PASSEIO, marcas, passeio({ baloes: 0, casas: [9, 'x', 2], pulos: false, portao: true }));
    expect(marcas[PASSEIO]).toMatchObject({ baloes: 4, casas: [1, 2, 3], ponte: 1, portao: 1, pulos: 2 });
    // Sem feitos (rodada antiga ou dado estragado) só conta o dia.
    expect(acumularFeitos(PASSEIO, { [PASSEIO]: 'lixo' }, undefined)[PASSEIO])
      .toMatchObject({ baloes: 0, casas: [], ponte: 0, portao: 0, pulos: 0 });
    // Outras atividades não mexem nas marcas do passeio.
    expect(acumularFeitos('corrida-3d', marcas, passeio())[PASSEIO]).toEqual(marcas[PASSEIO]);
  });

  it('registrarRodada com feitos libera as conquistas no passeio certo e nunca as retira', () => {
    const armazenamento = criarArmazenamento();
    const primeiro = registrarRodada(PASSEIO, { feitos: passeio({ casas: [1] }) }, armazenamento);
    expect(ids(primeiro.conquistasNovas)).toEqual([`${PASSEIO}-estreia`]);

    const comPonte = registrarRodada(PASSEIO, { feitos: passeio({ casas: [2], ponte: true }) }, armazenamento);
    expect(ids(comPonte.conquistasNovas)).toEqual(['cidade-ponte']);
    const comChave = registrarRodada(PASSEIO, { feitos: passeio({ casas: [4], ponte: true, portao: true }) }, armazenamento);
    expect(ids(comChave.conquistasNovas)).toEqual(['cidade-chave']);
    registrarRodada(PASSEIO, { feitos: passeio({ casas: [4] }) }, armazenamento);
    // Quinto passeio com pulos e quinta casa diferente.
    const quinto = registrarRodada(PASSEIO, { feitos: passeio({ casas: [5, 3] }) }, armazenamento);
    expect(ids(quinto.conquistasNovas)).toEqual(['cidade-carteiro', 'cidade-dino']);
    for (let i = 0; i < 4; i += 1) {
      expect(ids(registrarRodada(PASSEIO, { feitos: passeio() }, armazenamento).conquistasNovas)).toEqual([]);
    }
    // Décimo passeio, décimo balão: fã e pegador de balões juntos.
    const decimo = registrarRodada(PASSEIO, { feitos: passeio() }, armazenamento);
    expect(ids(decimo.conquistasNovas)).toEqual(['cidade-baloes', `${PASSEIO}-fa`]);

    const daAtividade = conquistasDaAtividade(PASSEIO, armazenamento);
    expect(daAtividade).toHaveLength(23);
    expect(daAtividade.filter(c => c.ganha)).toHaveLength(7);

    // Conquista nunca se perde, mesmo se as marcas sumirem.
    const estado = obterEstado(armazenamento);
    estado.marcas[PASSEIO] = {};
    armazenamento.setItem('jogos-elis:descobertas', JSON.stringify(estado));
    expect(conquistasDaAtividade(PASSEIO, armazenamento).filter(c => c.ganha)).toHaveLength(7);
    expect(registrarRodada(PASSEIO, { feitos: passeio() }, armazenamento).conquistasNovas).toEqual([]);
  });

  it('“Explorador de brincadeiras” tem meta 13 e passa a exigir o Vale dos Dinos', () => {
    const explorador = CONQUISTAS.find(c => c.id === 'geral-todas');
    expect(explorador.meta).toBe(13);
    const armazenamento = criarArmazenamento();
    ATIVIDADES_DESCOBERTAS.filter(a => a.id !== 'vale-dos-dinos').forEach(a => registrarRodada(a.id, {}, armazenamento));
    expect(obterEstado(armazenamento).conquistas).not.toHaveProperty('geral-todas');
    const final = registrarRodada('vale-dos-dinos', {}, armazenamento);
    expect(ids(final.conquistasNovas)).toContain('geral-todas');
    expect(ids(final.conquistasNovas)).toContain('vale-dos-dinos-estreia');

    // Quem já ganhou com 12 atividades num salvo antigo não perde a conquista.
    const antigo = criarArmazenamento();
    antigo.setItem('jogos-elis:descobertas', JSON.stringify({
      versao: 2,
      atividades: Object.fromEntries(
        ATIVIDADES_DESCOBERTAS.filter(a => a.id !== 'vale-dos-dinos').map(a => [a.id, { rodadas: 1, ultimaEm: '2026-12-01T12:00:00.000Z' }]),
      ),
      conquistas: { 'geral-todas': '2026-12-01T12:00:00.000Z' },
    }));
    expect(obterAlbum(antigo).conquistas.find(c => c.id === 'geral-todas').ganha).toBe(true);
  });
});

describe('Conquistas — Passeio na Cidade (P18, Etapa E2, seção 1.7)', () => {
  it('catálogo tem as 14 conquistas novas da seção 1.7 na página Cidade', () => {
    const esperadas = [
      ['cidade-bombeiro', 'Bombeiro herói', 3, '/figuras/cidade/caminhao-de-bombeiros.svg'],
      ['cidade-policia', 'Polícia da cidade', 3, '/figuras/cidade/carro-de-policia.svg'],
      ['cidade-construtor', 'Construtor', 3, '/figuras/cidade/obra.svg'],
      ['cidade-abastecedor', 'Abastecedor', 3, '/figuras/cidade/bomba-de-combustivel.svg'],
      ['cidade-frota', 'Motorista de tudo', 5, '/figuras/caminhao.svg'],
      ['cidade-fregues', 'Freguês', 4, '/figuras/pizza.svg'],
      ['cidade-entregador', 'Entregador', 5, '/figuras/bolo.svg'],
      ['cidade-motorista-bichos', 'Motorista dos bichos', 5, '/figuras/coelho.svg'],
      ['cidade-estrelas', 'Caçador de estrelas', 20, '/figuras/estrela.svg'],
      ['cidade-lava', 'Carro brilhando', 3, '/figuras/carro.svg'],
      ['cidade-lanche', 'Barriga cheia', 3, '/figuras/maca.svg'],
      ['cidade-esconde', 'Achei o dino', 5, '/figuras/dinossauro.svg'],
      ['cidade-ninho', 'Ninho cheio', 3, '/figuras/ovo.svg'],
      ['cidade-maestro', 'Maestro', 3, '/figuras/cidade/nota-musical.svg'],
    ];
    for (const [id, nome, meta, figura] of esperadas) {
      const c = CONQUISTAS.find(item => item.id === id);
      expect(c, id).toBeDefined();
      expect(c).toMatchObject({ id, nome, meta, figura, pagina: 'cidade', atividade: PASSEIO });
    }
  });

  it('marcas antigas reais do P17 abrem sem erro, preservam tudo e mantêm Amigo do dino com o máximo', () => {
    const marcasReaisP17 = {
      versao: 2,
      nome: 'Rael',
      alternativas: 3,
      atividades: {
        [PASSEIO]: { rodadas: 4, ultimaEm: '2026-11-28T15:00:00.000Z' },
      },
      figurinhas: [FIGURINHAS[0], FIGURINHAS[1], FIGURINHAS[2], FIGURINHAS[3]],
      marcas: {
        geral: { dias: ['2026-11-28'] },
        [PASSEIO]: { baloes: 6, casas: [1, 3], ponte: 1, portao: 0, pulos: 4 },
      },
      conquistas: {
        [`${PASSEIO}-estreia`]: '2026-11-28',
        'cidade-ponte': '2026-11-28',
      },
    };
    const armazenamento = criarArmazenamento(marcasReaisP17);
    const albumAntes = obterAlbum(armazenamento);
    const dinoAntes = albumAntes.conquistas.find(c => c.id === 'cidade-dino');
    expect(dinoAntes).toMatchObject({ progresso: 4, meta: 5, ganha: false });
    expect(albumAntes.conquistas.find(c => c.id === 'cidade-baloes').progresso).toBe(6);
    expect(albumAntes.conquistas.find(c => c.id === 'cidade-ponte').ganha).toBe(true);

    // Qualquer brincadeira nova do dino completa os 5 sem perder os 4 pulos antigos.
    const premio = registrarRodada(PASSEIO, { feitos: { dinoBrincadeiras: 1, lanches: 1 } }, armazenamento);
    expect(ids(premio.conquistasNovas)).toContain('cidade-dino');

    // Valor guardado de dinoBrincadeiras nunca diminui (max(anterior, novo)).
    const marcasDepois = acumularFeitos(PASSEIO, { [PASSEIO]: { pulos: 4, dinoBrincadeiras: 2 } }, { dinoBrincadeiras: 0 });
    expect(marcasDepois[PASSEIO].dinoBrincadeiras).toBe(4);
  });

  it.each([
    ['cidade-bombeiro', { incendios: 2 }, { incendios: 1 }],
    ['cidade-policia', { bandidos: 2 }, { bandidos: 1 }],
    ['cidade-construtor', { obras: 2 }, { obras: 1 }],
    ['cidade-abastecedor', { abastecidos: 2 }, { abastecidos: 1 }],
    ['cidade-frota', { veiculos: ['bombeiros', 'policia', 'betoneira', 'tanque', 'bombeiros', 'carro'] }, { veiculos: ['ambulancia'] }],
    ['cidade-fregues', { lojas: ['bolo', 'pizzaria', 'padaria', 'bolo', 'invalida'] }, { lojas: ['frutas'] }],
    ['cidade-entregador', { entregas: 4 }, { entregas: 1 }],
    ['cidade-motorista-bichos', { passageiros: 4 }, { passageiros: 1 }],
    ['cidade-estrelas', { estrelas: 19 }, { estrelas: 1 }],
    ['cidade-lava', { lavagens: 2 }, { lavagens: 1 }],
    ['cidade-lanche', { lanches: 2 }, { lanches: 1 }],
    ['cidade-esconde', { esconde: 4 }, { esconde: 1 }],
    ['cidade-ninho', { ninhos: 2 }, { ninhos: 1 }],
    ['cidade-maestro', { musicas: 2 }, { musicas: 1 }],
    ['cidade-socorrista', { pacientes: 2 }, { pacientes: 1 }],
    ['cidade-doutor', { consultas: 2 }, { consultas: 1 }],
  ])('teste de meta para %s: só libera ao atingir a meta e não repete depois', (id, antesDaMeta, fechamento) => {
    const armazenamento = criarArmazenamento();
    const antes = registrarRodada(PASSEIO, { feitos: antesDaMeta }, armazenamento);
    expect(ids(antes.conquistasNovas)).not.toContain(id);

    const bateu = registrarRodada(PASSEIO, { feitos: fechamento }, armazenamento);
    expect(ids(bateu.conquistasNovas)).toContain(id);

    const depois = registrarRodada(PASSEIO, { feitos: fechamento }, armazenamento);
    expect(ids(depois.conquistasNovas)).not.toContain(id);
  });
});

describe('Conquistas — P19 Etapa C1: Socorrista e Ajudante do doutor', () => {
  it('marcas antigas sem pacientes/consultas valem 0, soma entre rodadas e libera com 3 sem mudar conquistas antigas', () => {
    const semCampos = {
      versao: 2,
      atividades: { [PASSEIO]: { rodadas: 2 } },
      figurinhas: [],
      marcas: {
        geral: { dias: ['2026-11-28'] },
        [PASSEIO]: { baloes: 4, casas: [1], ponte: 1, portao: 0, pulos: 2 },
      },
      conquistas: { 'cidade-ponte': '2026-11-28' },
    };
    const arm = criarArmazenamento(semCampos);
    const album = obterAlbum(arm);
    expect(album.conquistas.find(c => c.id === 'cidade-socorrista')).toMatchObject({
      nome: 'Socorrista', meta: 3, progresso: 0, ganha: false, pagina: 'cidade',
    });
    expect(album.conquistas.find(c => c.id === 'cidade-doutor')).toMatchObject({
      nome: 'Ajudante do doutor', meta: 3, progresso: 0, ganha: false, pagina: 'cidade',
    });
    expect(album.conquistas.find(c => c.id === 'cidade-ponte').ganha).toBe(true);

    // Soma de duas rodadas: 2 + 1 = 3.
    const r1 = registrarRodada(PASSEIO, { feitos: { pacientes: 2, consultas: 1 } }, arm);
    expect(ids(r1.conquistasNovas)).not.toContain('cidade-socorrista');
    expect(ids(r1.conquistasNovas)).not.toContain('cidade-doutor');

    const r2 = registrarRodada(PASSEIO, { feitos: { pacientes: 1, consultas: 2 } }, arm);
    expect(ids(r2.conquistasNovas)).toContain('cidade-socorrista');
    expect(ids(r2.conquistasNovas)).toContain('cidade-doutor');
    expect(obterEstado(arm).marcas[PASSEIO]).toMatchObject({
      pacientes: 3, consultas: 3, baloes: 4, ponte: 1,
    });
  });
});

describe('Conquistas — P20 Etapa D5: marcas do Dia da família', () => {
  it('soma tanques, sacolas, amiguinhos, vovó e sorvetes e junta as figuras das vagas sem repetir', () => {
    const arm = criarArmazenamento();
    registrarRodada(PASSEIO, {
      feitos: { tanquesCheios: 1, sacolas: 3, vagas: ['estrela'], amiguinhos: 2, vovo: 1, sorvetes: 1 },
    }, arm);
    registrarRodada(PASSEIO, {
      feitos: { tanquesCheios: 1, sacolas: 2, vagas: ['estrela', 'coracao', 'losango'], sorvetes: 2 },
    }, arm);
    expect(obterEstado(arm).marcas[PASSEIO]).toMatchObject({
      tanquesCheios: 2, sacolas: 5, vagas: ['estrela', 'coracao'], amiguinhos: 2, vovo: 1, sorvetes: 3,
    });
  });
});

describe('Conquistas — P20 Etapa E6: marcas do helicóptero', () => {
  it('soma resgates, incêndios do alto, entregas no ar, holofotes e argolas e junta as fotos sem repetir', () => {
    const arm = criarArmazenamento();
    registrarRodada(PASSEIO, {
      feitos: { resgates: 1, incendiosDoAlto: 1, argolas: 1, fotos: ['farol'] },
    }, arm);
    registrarRodada(PASSEIO, {
      feitos: { resgates: 2, entregasNoAr: 1, holofotes: 1, fotos: ['farol', 'guindaste', 'discoVoador'] },
    }, arm);
    expect(obterEstado(arm).marcas[PASSEIO]).toMatchObject({
      resgates: 3, incendiosDoAlto: 1, entregasNoAr: 1, holofotes: 1, argolas: 1, fotos: ['farol', 'guindaste'],
    });
  });

  it('a lista de marcos das marcas é a mesma de MARCOS do Passeio', async () => {
    const { MARCOS } = await import('../rael/passeio-na-cidade/bairros-conteudo.js');
    const arm = criarArmazenamento();
    const todos = Object.values(MARCOS).map(m => m.tipo);
    registrarRodada(PASSEIO, { feitos: { fotos: todos } }, arm);
    expect(obterEstado(arm).marcas[PASSEIO].fotos).toEqual(todos);
  });
});

describe('Conquistas — Vale dos Dinos (P21, Etapa 5B)', () => {
  const VALE = 'vale-dos-dinos';
  const tudo = { estrelas: 60, filhotes: 3, esqueleto: 1, argolas: 5, festa: 1 };
  const DOS_DINOS = ['dinos-estrelas-10', 'dinos-estrelas-60', 'dinos-filhotes', 'dinos-esqueleto', 'dinos-argolas', 'dinos-festa'];

  it('a página tem as 6 do plano', () => {
    expect(ids(CONQUISTAS.filter(c => c.pagina === 'dinos'))).toEqual(DOS_DINOS);
  });

  it('guarda o maior de cada feito: recomeçar o vale não tira nada', () => {
    const armazenamento = criarArmazenamento();
    expect(ids(registrarFeitos(VALE, { estrelas: 12, filhotes: 1 }, armazenamento))).toEqual(['dinos-estrelas-10']);
    expect(registrarFeitos(VALE, { estrelas: 2 }, armazenamento)).toEqual([]);
    expect(obterEstado(armazenamento).marcas[VALE]).toEqual({ estrelas: 12, filhotes: 1, esqueleto: 0, argolas: 0, festa: 0 });
    expect(ids(registrarFeitos(VALE, tudo, armazenamento))).toEqual(DOS_DINOS.slice(1));
    expect(registrarFeitos(VALE, tudo, armazenamento)).toEqual([]);
  });

  it('feito no meio do jogo não conta rodada, figurinha nem dia', () => {
    const armazenamento = criarArmazenamento();
    registrarFeitos(VALE, tudo, armazenamento);
    const estado = obterEstado(armazenamento);
    expect(estado.atividades).toEqual({});
    expect(estado.figurinhas).toEqual([]);
    expect(estado.marcas.geral).toBeUndefined();
  });

  it('o álbum de quem já joga hoje não perde nada', () => {
    // Um álbum como o publicado antes desta etapa: rodadas do vale sem marcas dele, e o resto da casa.
    const antigo = {
      versao: 2,
      nome: 'Rael',
      alternativas: 3,
      atividades: { [VALE]: { rodadas: 11, ultimaEm: '2026-12-20T10:00:00.000Z' }, [PASSEIO]: { rodadas: 30, ultimaEm: '2026-12-19T10:00:00.000Z' }, 'toque-na-figura': { rodadas: 12, ultimaEm: '2026-09-10T10:00:00.000Z' } },
      figurinhas: FIGURINHAS.slice(0, 9),
      marcas: { geral: { dias: ['2026-12-18', '2026-12-19', '2026-12-20'] }, [PASSEIO]: { baloes: 14, casas: [1, 2, 3], estrelas: 21, novidadeDoFuturo: 7 }, [LABIRINTO]: { mapas: { 'rael-aventura-facil-1': 2 }, estrelas: 3, semDica: 1, usou: { ponte: 1 } } },
      conquistas: { [`${VALE}-estreia`]: '2026-12-01T10:00:00.000Z', [`${VALE}-fa`]: '2026-12-20T10:00:00.000Z', 'cidade-baloes': '2026-12-19T10:00:00.000Z', 'lab-ponte': '2026-10-01T10:00:00.000Z' },
    };
    const armazenamento = criarArmazenamento(antigo);
    const antes = obterAlbum(armazenamento);
    registrarFeitos(VALE, { estrelas: 34, filhotes: 3, esqueleto: 1, argolas: 2, festa: 0 }, armazenamento);
    const estado = obterEstado(armazenamento);
    expect(estado.atividades).toEqual(antigo.atividades);
    expect(estado.figurinhas).toEqual(antigo.figurinhas);
    expect(estado.marcas).toMatchObject(antigo.marcas);
    expect(estado.conquistas).toMatchObject(antigo.conquistas);
    const depois = obterAlbum(armazenamento);
    for (const c of antes.conquistas.filter(a => a.ganha)) expect(depois.conquistas.find(d => d.id === c.id)).toMatchObject({ ganha: true, ganhaEm: c.ganhaEm });
    expect(depois.conquistas.filter(c => c.pagina === 'dinos' && c.ganha).map(c => c.id)).toEqual(['dinos-estrelas-10', 'dinos-filhotes', 'dinos-esqueleto']);
  });

  it('aguenta marcas estragadas do vale', () => {
    const armazenamento = criarArmazenamento({ versao: 2, marcas: { [VALE]: 'oi' }, conquistas: {}, atividades: {}, figurinhas: [] });
    expect(ids(registrarFeitos(VALE, { estrelas: 'x', argolas: 5, festa: -3 }, armazenamento))).toEqual(['dinos-argolas']);
  });
});
