import { describe, expect, it } from 'vitest';
import {
  BRASEIROS_ALVOS,
  ESCONDERIJOS_FOLHA,
  atualizarAmigos,
  obterEstadoAmigo,
  pistaDaAtividade,
  posicaoDoAmigo,
  rumoOposto,
} from '../Games/ilhas-dos-dragoes/amigos.js';
import {
  ALVOS_FOGO,
  alvosFaroProximos,
  escolherPoder,
} from '../Games/ilhas-dos-dragoes/poderes.js';
import { descobrir } from '../Games/ilhas-dos-dragoes/caderno.js';
import { criarEstado, executarAcaoE } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, quadradoDe } from '../Games/ilhas-dos-dragoes/mundo.js';

function olharPara(de, para) {
  const dx = para.x - de.x;
  const dy = (para.y ?? 0) - de.y;
  const dz = para.z - de.z;
  const mag = Math.hypot(dx, dy, dz) || 1;
  return { x: dx / mag, y: dy / mag, z: dz / mag };
}

function posicionarParaAchar(estado, alvo) {
  const posDragao = {
    ...estado.posicao,
    x: alvo.x,
    y: alvo.y + 0.5,
    z: alvo.z + 4,
    modo: 'chao',
  };
  const posCamera = { x: alvo.x, y: alvo.y + 2.5, z: alvo.z + 10 };
  const dirCamera = olharPara(posCamera, { x: alvo.x, y: alvo.y + 1, z: alvo.z });
  return {
    estado: { ...estado, posicao: posDragao },
    contexto: { posCamera, dirCamera, faseAtual: 'C' },
  };
}

describe('Ilhas dos Dragões — Fase C1: amigos, poderes, dragão-folha e Faro', () => {
  it('conclui o esconde-esconde do dragão-folha nos 3 níveis sem repetir esconderijo e sem regredir (1.10.1, C.4)', () => {
    for (const [nivel, esperadas] of [['passeio', 2], ['aventura', 3], ['desafio', 3]]) {
      let e = criarEstado({ etapa: 'jogando', idade: 'jovem', nivel });
      const visitados = [0];

      // 1.º encontro no esconderijo inicial (0)
      const p0 = posicaoDoAmigo(e, 'folha');
      expect(p0.x).toBe(ESCONDERIJOS_FOLHA[0].x);
      expect(p0.z).toBe(ESCONDERIJOS_FOLHA[0].z);

      ({ estado: e } = posicionarParaAchar(e, p0));
      let res = atualizarAmigos(e, 0.1, { ...posicionarParaAchar(e, p0).contexto });
      e = res.estado;
      expect(obterEstadoAmigo(e, 'folha').etapa).toBe('atividade');
      expect(obterEstadoAmigo(e, 'folha').passo).toBe(0);
      expect(res.eventos.some(ev => ev.tipo === 'amigoVoar')).toBe(true);

      for (let rodada = 1; rodada <= esperadas; rodada += 1) {
        const info = obterEstadoAmigo(e, 'folha');
        const idxAtual = info.dados.esconderijoAtual;
        expect(idxAtual).not.toBe(visitados.at(-1));
        visitados.push(idxAtual);

        // Verifica pista por nível
        const pista = pistaDaAtividade(e, nivel);
        expect(pista).not.toBeNull();
        if (nivel === 'passeio') {
          expect(pista.guia).not.toBeNull();
          expect(pista.texto).toContain('Siga a fita');
        } else if (nivel === 'aventura') {
          expect(pista.quadrado).toBe(quadradoDe(ESCONDERIJOS_FOLHA[idxAtual].x, ESCONDERIJOS_FOLHA[idxAtual].z));
          expect(pista.texto).toContain(pista.quadrado);
        } else {
          expect(pista.quadrado).toBeNull();
          expect(pista.marco).toBeNull();
        }

        // Enquanto está voando para o esconderijo (tempoVoo > 0), ainda não conta a nova rodada
        const alvo = posicaoDoAmigo(e, 'folha');
        let prep = posicionarParaAchar(e, alvo);
        res = atualizarAmigos(prep.estado, 0.5, prep.contexto);
        e = res.estado;
        expect(obterEstadoAmigo(e, 'folha').passo).toBe(rodada - 1);

        // Termina o voo de transição; se passar 60 s no Passeio longe do alvo, brilha a dica sem perder passo
        e = { ...e, posicao: { ...e.posicao, x: -300, z: 100 } };
        e = atualizarAmigos(e, 3.0, { faseAtual: 'C' }).estado;
        if (nivel === 'passeio' && rodada === 1) {
          e = atualizarAmigos(e, 61, { faseAtual: 'C' }).estado;
          expect(obterEstadoAmigo(e, 'folha').dados.brilharDica).toBe(true);
          expect(obterEstadoAmigo(e, 'folha').passo).toBe(0);
        }

        // Acha o dragão-folha no esconderijo
        prep = posicionarParaAchar(e, alvo);
        res = atualizarAmigos(prep.estado, 0.1, prep.contexto);
        e = res.estado;
      }

      expect(obterEstadoAmigo(e, 'folha').etapa).toBe('amigo');
      expect(e.poderes).toContain('faro');
      expect(e.caderno['dragao-folha']).toBeDefined();
      expect(res.eventos.some(ev => ev.tipo === 'amigo' && ev.amigo === 'folha')).toBe(true);
      expect(res.eventos.some(ev => ev.tipo === 'poder' && ev.poder === 'faro')).toBe(true);
    }
  });

  it('ativa o Faro a <= 60 m do bicho-pau e some ao descobrir (1.9, C1)', () => {
    let e = criarEstado({ etapa: 'jogando', idade: 'jovem', poderes: ['faro'] });
    const perto = { x: -395, y: alturaDoTerreno(-395, 115), z: 115 };
    const longe = { x: -200, y: 10, z: 115 };

    const achadosPerto = alvosFaroProximos(e, perto, { faseAtual: 'C' });
    expect(achadosPerto.map(a => a.id)).toContain('bicho-pau');
    expect(alvosFaroProximos(e, longe, { faseAtual: 'C' })).toEqual([]);

    // Após descobrir o bicho-pau, as pegadas do Faro somem
    e = descobrir(e, 'bicho-pau', { dia: 1, quadrado: 'C5' }).estado;
    expect(alvosFaroProximos(e, perto, { faseAtual: 'C' })).toEqual([]);
  });

  it('permite escolher apenas sopros aprendidos e respeita prioridade do E (1.9)', () => {
    const semBrasa = criarEstado({ etapa: 'jogando', poderes: ['faro'] });
    expect(escolherPoder(semBrasa, 'brasa').poderEscolhido).toBeNull();
    expect(escolherPoder(semBrasa, 'faro').poderEscolhido).toBeNull();

    let comPoderes = criarEstado({ etapa: 'jogando', poderes: ['faro', 'brasa', 'gelo'] });
    comPoderes = escolherPoder(comPoderes, 'gelo');
    expect(comPoderes.poderEscolhido).toBe('gelo');

    // Fora de alvo do mundo, E dispara o sopro livre escolhido
    const fora = executarAcaoE({
      ...comPoderes,
      posicao: { ...comPoderes.posicao, x: -200, z: 200 },
    });
    expect(fora.eventos).toEqual([{ tipo: 'sopro', poder: 'gelo', livre: true }]);

    // Perto da Coruja, falar com a Coruja tem prioridade 1 sobre o sopro livre
    const pertoCoruja = executarAcaoE({
      ...comPoderes,
      posicao: { ...comPoderes.posicao, x: 30, z: 286 },
    });
    expect(pertoCoruja.acao?.tipo).toBe('coruja');
    expect(pertoCoruja.eventos).toEqual([]);
  });

  it('conclui os braseiros do dragão-brasa nos 3 níveis, valida opostos nos 8 rumos e não acende braseiro errado (1.10.2, C.4)', () => {
    expect(ALVOS_FOGO).toHaveLength(8);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(rumoOposto)).toEqual([4, 5, 6, 7, 0, 1, 2, 3]);

    for (const [nivel, esperados] of [['passeio', 4], ['aventura', 4], ['desafio', 8]]) {
      let e = criarEstado({ etapa: 'jogando', idade: 'jovem', nivel });
      const posBrasa = posicaoDoAmigo(e, 'brasa');
      e = { ...e, posicao: { ...e.posicao, x: posBrasa.x, y: posBrasa.y, z: posBrasa.z } };

      const inicio = executarAcaoE(e);
      expect(inicio.acao?.tipo).toBe('amigo');
      e = inicio.estado;
      expect(obterEstadoAmigo(e, 'brasa').etapa).toBe('atividade');
      expect(obterEstadoAmigo(e, 'brasa').dados.brasaEmprestada).toBe(true);

      const ordem = obterEstadoAmigo(e, 'brasa').dados.ordem;
      expect(ordem).toHaveLength(esperados);

      let opostosContados = 0;
      for (let i = 0; i < ordem.length; i += 1) {
        const alvoIdx = ordem[i];
        const pista = pistaDaAtividade(e, nivel);
        if (pista.texto.includes('oposto')) opostosContados += 1;

        // Tenta um braseiro errado 2 vezes: nunca acende novo nem volta passo; no Passeio, brilha após 2 erros
        const acesosAntes = obterEstadoAmigo(e, 'brasa').dados.acesos;
        const erradoIdx = Array.from({ length: 8 }, (_, k) => (alvoIdx + 1 + k) % 8)
          .find(k => k !== alvoIdx && !acesosAntes.includes(k)) ?? ((alvoIdx + 1) % 8);
        const eraApagado = !acesosAntes.includes(erradoIdx);
        const bErrado = BRASEIROS_ALVOS[erradoIdx];
        for (let err = 0; err < 2; err += 1) {
          const rErr = executarAcaoE({
            ...e,
            posicao: { ...e.posicao, x: bErrado.x, y: bErrado.y, z: bErrado.z },
          });
          e = rErr.estado;
          expect(obterEstadoAmigo(e, 'brasa').passo).toBe(i);
          if (eraApagado) {
            expect(obterEstadoAmigo(e, 'brasa').dados.acesos).not.toContain(erradoIdx);
          }
        }
        if (nivel === 'passeio') {
          expect(obterEstadoAmigo(e, 'brasa').dados.brilharBraseiro).toBe(alvoIdx);
        }

        // Acende o braseiro certo
        const bCerto = BRASEIROS_ALVOS[alvoIdx];
        const rOk = executarAcaoE({
          ...e,
          posicao: { ...e.posicao, x: bCerto.x, y: bCerto.y, z: bCerto.z },
        });
        e = rOk.estado;
        expect(rOk.eventos.some(ev => ev.tipo === 'sopro' && ev.poder === 'brasa')).toBe(true);
      }

      if (nivel === 'desafio') {
        expect(opostosContados).toBe(2);
      }
      expect(obterEstadoAmigo(e, 'brasa').etapa).toBe('amigo');
      expect(obterEstadoAmigo(e, 'brasa').dados.acesos).toHaveLength(8);
      expect(obterEstadoAmigo(e, 'brasa').dados.brasaEmprestada).toBe(false);
      expect(e.poderes).toContain('brasa');
      expect(e.caderno['dragao-brasa']).toBeDefined();
    }
  });
});
