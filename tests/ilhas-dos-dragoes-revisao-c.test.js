import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AMIGOS_IDS, ANEIS_DE_VENTO, BLOCOS_GELEIRA, CACHOEIRA_PICOS, CAMINHO_CACHOEIRA,
  atualizarAmigos, obterEstadoAmigo, pistaDaAtividade, posicaoDoAmigo,
} from '../Games/ilhas-dos-dragoes/amigos.js';
import {
  ILHAS_DO_CEU, LUGARES, RIOS, alturaDoTerreno, quadradoDe, topoDaIlhaDoCeu,
} from '../Games/ilhas-dos-dragoes/mundo.js';
import { acaoPerto, criarEstado, executarAcaoE } from '../Games/ilhas-dos-dragoes/jogo.js';
import { BAU_ARMARIO } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { pistaAtual, textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { faseDaLua, noiteDoRelogio } from '../Games/ilhas-dos-dragoes/tempo.js';

// Um teste por defeito de regra achado na revisão da Fase C (plano J16, “Revisão da Fase C”).

const lugar = id => LUGARES.find(l => l.id === id);
const NINHO = lugar('ninho');
const TUTORIAL_FEITO = {
  andou: true, decolou: true, voou: true, pousouNoCampo: true, falouCoruja: true,
};

function jovem({ nivel = 'aventura', dia = 1, hora = 10, ...posicao } = {}) {
  const e = criarEstado({ etapa: 'jogando', idade: 'jovem', nivel });
  return {
    ...e,
    relogio: { dia, hora },
    relogioFeito: true,
    mirantes: ['ninho'],
    progressoTutorial: TUTORIAL_FEITO,
    posicao: { ...e.posicao, ...posicao },
  };
}

const atividade = (dados = {}, passo = 0) => ({ etapa: 'atividade', passo, dados });
const noNinho = { x: NINHO.x, y: alturaDoTerreno(NINHO.x, NINHO.z), z: NINHO.z, modo: 'chao' };

describe('Revisão da Fase C — pistas das atividades (1.8 e A.3)', () => {
  it('o quadrado é o do mapa de verdade (tabela 1.9): C5, D3, G3, G6, B3, D4 e D6', () => {
    const casos = {
      folha: ['C5', { esconderijoAtual: 0 }],
      brasa: ['D3', { ordem: [2, 0, 4, 6], acesos: [] }],
      gelo: ['G3', { total: 3, carregando: -1, blocos: BLOCOS_GELEIRA.map((b, id) => ({ ...b, id, estado: 'geleira' })) }],
      agua: ['G6', { ordem: [0, 1, 2, 3, 4] }],
      cristal: ['B3', { fase: 'aguardando' }],
      nuvem: ['D4', { total: 8 }],
      lua: ['D6', { subetapa: 'cruzeiro', total: 3 }],
    };
    for (const [id, [quadrado, dados]] of Object.entries(casos)) {
      const e = { ...jovem({ hora: 21 }), amigos: { [id]: atividade(dados) } };
      const pista = pistaDaAtividade(e);
      expect(pista.id).toBe(`atividade-${id}`);
      expect(pista.quadrado, id).toBe(quadrado);
      expect(existsSync(`public/figuras/dragoes/${pista.marco.figura}.svg`), pista.marco.figura).toBe(true);
      expect(pistaDaAtividade({ ...e, nivel: 'desafio' }).quadrado).toBeNull();
    }
  });

  it('a fita do Passeio aponta para cima do chão em todas as atividades', () => {
    for (const id of AMIGOS_IDS) {
      const dados = id === 'lua' ? { subetapa: 'calendario', total: 2 } : {};
      const e = { ...jovem({ nivel: 'passeio', hora: 21 }), amigos: { [id]: atividade(dados) } };
      const { guia } = pistaDaAtividade(e);
      expect(guia.y, id).toBeGreaterThan(Math.max(0, alturaDoTerreno(guia.x, guia.z)));
    }
  });

  it('com duas atividades começadas, vale a do lugar em que ela está', () => {
    const b = posicaoDoAmigo({}, 'brasa');
    const amigos = { folha: atividade({ esconderijoAtual: 0 }), brasa: atividade({ ordem: [2, 0, 4, 6] }) };
    const e = { ...jovem({ x: b.x, y: b.y, z: b.z }), amigos };
    expect(pistaAtual(e)).toBe('atividade-brasa');
    expect(textoDaPista(pistaAtual(e), e).texto).toContain('LESTE');
  });

  it('a Lua só vale de noite, e passa na frente de uma atividade que ficou longe', () => {
    const lua = atividade({ subetapa: 'calendario', total: 3 });
    expect(pistaAtual({ ...jovem({ hora: 10 }), amigos: { lua } })).toBe('folha');
    expect(pistaAtual({ ...jovem({ hora: 21 }), amigos: { lua } })).toBe('atividade-lua');

    const folha = atividade({ esconderijoAtual: 0 });
    expect(pistaAtual({ ...jovem({ hora: 21, ...noNinho }), amigos: { folha } })).toBe('lua');
    expect(pistaAtual({ ...jovem({ hora: 21, x: -360, z: 120 }), amigos: { folha } })).toBe('atividade-folha');
  });

  it('com a Lua desta noite já anotada, a pista volta para as outras histórias', () => {
    const e = { ...jovem({ hora: 21 }), amigos: { lua: atividade({ subetapa: 'calendario', total: 3, ultimoDiaAnotado: 1 }) }, lua: { fasesAnotadas: [2] } };
    expect(pistaAtual(e)).toBe('folha');
  });
});

describe('Revisão da Fase C — dragão-lua (1.10.7 e 1.13)', () => {
  it('a noite é uma só: a fase não muda à meia-noite e não dá para anotar duas', () => {
    expect(noiteDoRelogio({ dia: 2, hora: 22 })).toBe(2);
    expect(noiteDoRelogio({ dia: 3, hora: 2 })).toBe(2);
    expect(faseDaLua(2)).not.toBe(faseDaLua(3));

    let e = {
      ...jovem({ dia: 2, hora: 22, ...noNinho }),
      amigos: { lua: atividade({ subetapa: 'calendario', total: 3, ultimoDiaAnotado: -1 }) },
    };
    e = executarAcaoE(e).estado;
    expect(e.lua.fasesAnotadas).toEqual([2]);
    const madrugada = executarAcaoE({ ...e, relogio: { dia: 3, hora: 2 } });
    expect(madrugada.estado.lua.fasesAnotadas).toEqual([2]);
    expect(madrugada.acao.tipo).toBe('dormir');
  });

  it('se ela já está virada para o sul, dá tempo de ler o pedido antes do “Isso!”', () => {
    let e = executarAcaoE({ ...jovem({ hora: 21, ...noNinho, direcao: 180 }) }).estado;
    for (let i = 0; i < 100; i += 1) e = atualizarAmigos(e, 0.1).estado;
    expect(obterEstadoAmigo(e, 'lua').dados.subetapa).toBe('cruzeiro');
    for (let i = 0; i < 50; i += 1) e = atualizarAmigos(e, 0.1).estado;
    expect(obterEstadoAmigo(e, 'lua').dados.subetapa).toBe('calendario');
  });

  it('a conversa de longe não tira o E do baú nem do ninho de dormir', () => {
    const bau = { x: BAU_ARMARIO.x + 1, z: BAU_ARMARIO.z, y: alturaDoTerreno(BAU_ARMARIO.x, BAU_ARMARIO.z), modo: 'chao' };
    expect(acaoPerto(jovem({ hora: 21, ...bau })).tipo).toBe('armario');
    expect(acaoPerto(jovem({ hora: 21, ...noNinho })).amigo).toBe('lua');
    const procurandoOSul = { ...jovem({ hora: 21, ...noNinho }), amigos: { lua: atividade({ subetapa: 'cruzeiro' }) } };
    expect(acaoPerto(procurandoOSul).tipo).toBe('dormir');
  });
});

describe('Revisão da Fase C — lugares, poderes e falas', () => {
  it('nenhum amigo fica enterrado: no chão, no ar ou boiando onde há água', () => {
    for (const id of AMIGOS_IDS) {
      const p = posicaoDoAmigo({}, id);
      const chao = alturaDoTerreno(p.x, p.z);
      expect(p.y, id).toBeGreaterThanOrEqual(chao - 0.01);
    }
    const agua = posicaoDoAmigo({}, 'agua');
    expect(alturaDoTerreno(agua.x, agua.z)).toBeLessThan(-0.8);
    expect(Math.hypot(agua.x - lugar('ilhota').x, agua.z - lugar('ilhota').z)).toBeLessThan(30);
  });

  it('os blocos ficam na beira da geleira, fora do gelo, e em chão plano', () => {
    const { pontos, larguras } = RIOS.geleira;
    for (const b of BLOCOS_GELEIRA) {
      const folga = Math.min(...pontos.slice(1).flatMap(([x1, z1], i) => {
        const [x0, z0] = pontos[i];
        return Array.from({ length: 21 }, (_, k) => {
          const t = k / 20;
          const largura = larguras[i] + (larguras[i + 1] - larguras[i]) * t;
          return Math.hypot(b.x - (x0 + (x1 - x0) * t), b.z - (z0 + (z1 - z0) * t)) - largura;
        });
      }));
      expect(folga).toBeGreaterThan(1);
      expect(folga).toBeLessThan(6);
      for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
        expect(Math.abs(alturaDoTerreno(b.x + dx, b.z + dz) - alturaDoTerreno(b.x, b.z))).toBeLessThan(1);
      }
    }
  });

  it('a cachoeira desce sempre, e bastante, até o pé onde o Sopro gelado pega', () => {
    const alturas = CAMINHO_CACHOEIRA.pontos.map(([x, z]) => alturaDoTerreno(x, z));
    for (let i = 1; i < alturas.length; i += 1) expect(alturas[i]).toBeLessThan(alturas[i - 1]);
    expect(alturas[0] - alturas.at(-1)).toBeGreaterThan(30);
    const [x, z] = CAMINHO_CACHOEIRA.pontos.at(-1);
    expect(Math.hypot(x - CACHOEIRA_PICOS.x, z - CACHOEIRA_PICOS.z)).toBeLessThan(3);
  });

  it('o E no alvo usa o poder certo, mesmo com outro escolhido para o sopro livre (1.9)', () => {
    const e = {
      ...jovem({ x: CACHOEIRA_PICOS.x, y: 86, z: CACHOEIRA_PICOS.z, modo: 'voo' }),
      poderes: ['brasa', 'gelo'],
      poderEscolhido: 'brasa',
      amigos: { gelo: { etapa: 'amigo', passo: 3, dados: {} } },
    };
    const r = executarAcaoE(e, { faseAtual: 'C' });
    expect(r.acao.alvoId).toBe('cachoeira-picos');
    expect(r.estado.cachoeiraCongelada).toBe(true);
    expect(r.estado.poderEscolhido).toBe('brasa');
  });

  it('nenhum anel de vento entra na grama das Ilhas do Céu', () => {
    for (const a of ANEIS_DE_VENTO) {
      const grama = Math.max(...ILHAS_DO_CEU.map(ic => topoDaIlhaDoCeu(ic, a.x, a.z)));
      expect(a.y - 5.5, `anel ${a.indice}`).toBeGreaterThan(grama);
    }
  });

  it('o amigo pede o número que o nível vai cobrar (C.4)', () => {
    const fala = (nivel, id) => {
      const p = posicaoDoAmigo({}, id);
      return executarAcaoE(jovem({ nivel, ...p })).eventos.find(ev => ev.tipo === 'amigoFala').texto;
    };
    expect(fala('passeio', 'gelo')).toContain('guardar 2 blocos');
    expect(fala('aventura', 'gelo')).toContain('guardar 3 blocos');
    expect(fala('passeio', 'agua')).toContain('cair 3 pérolas');
    expect(fala('desafio', 'agua')).toContain('cair 5 pérolas');
    for (const [nivel, n] of [['passeio', 2], ['aventura', 3], ['desafio', 4]]) {
      const e = { ...jovem({ nivel, hora: 21 }), amigos: { lua: atividade({ subetapa: 'calendario', total: n }) } };
      expect(pistaDaAtividade(e).texto).toContain(`em ${n} noites`);
    }
  });

  it('o quadrado da pista é sempre o do marco no mapa', () => {
    const e = { ...jovem(), amigos: { agua: atividade({ ordem: [0, 1, 2] }) } };
    const { marco, quadrado } = pistaDaAtividade(e);
    expect(quadrado).toBe(quadradoDe(marco.x, marco.z));
  });
});
