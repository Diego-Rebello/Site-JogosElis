import { describe, expect, it } from 'vitest';
import {
  ANEIS_DE_VENTO,
  BLOCOS_GELEIRA,
  BRASEIROS_ALVOS,
  CACHOEIRA_PICOS,
  CRISTAIS_MUNDO,
  ESCONDERIJOS_FOLHA,
  PEROLAS_LAGOA,
  SEQUENCIAS_CRISTAL,
  ZONA_SOMBRA_GRUTA,
  atualizarAmigos,
  cristalNaDirecao,
  ehNoite,
  estaCarregandoBloco,
  obterEstadoAmigo,
  olhandoParaSul,
  pistaDaAtividade,
  posicaoDoAmigo,
  rumoOposto,
} from '../Games/ilhas-dos-dragoes/amigos.js';
import {
  ALVOS_FOGO,
  alvosFaroProximos,
  escolherPoder,
} from '../Games/ilhas-dos-dragoes/poderes.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { ESTRELAS_DO_MUNDO, estrelasProximasParaColetar } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { descobrir, podeDescobrir } from '../Games/ilhas-dos-dragoes/caderno.js';
import { criarEstado, executarAcaoE } from '../Games/ilhas-dos-dragoes/jogo.js';
import { ILHAS, alturaDoTerreno, quadradoDe } from '../Games/ilhas-dos-dragoes/mundo.js';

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

  it('Etapa C3: zona de sombra da gruta fria fica na encosta sul do pico gelado', () => {
    const picos = ILHAS.find(i => i.id === 'gelo');
    expect(ZONA_SOMBRA_GRUTA.z).toBeGreaterThan(picos.z);
  });

  it('Etapa C3: atividade do dragão-gelo nos 3 níveis, derretimento em 6 s e Sopro gelado na cachoeira', () => {
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      let e = criarEstado({ nome: 'Faísca', nivel });
      e = { ...e, etapa: 'jogando', dragao: { ...e.dragao, idade: 'jovem' } };

      const posG = posicaoDoAmigo(e, 'gelo');
      e = executarAcaoE({ ...e, posicao: { ...e.posicao, x: posG.x, y: posG.y, z: posG.z } }).estado;
      expect(obterEstadoAmigo(e, 'gelo').etapa).toBe('atividade');

      const total = nivel === 'passeio' ? 2 : 3;
      expect(obterEstadoAmigo(e, 'gelo').dados.total).toBe(total);

      // Pega bloco 0 e solta no sol (fora da zona da gruta): não perde passo e derrete em 6 s voltando para a geleira
      const b0 = BLOCOS_GELEIRA[0];
      const yB0 = Math.max(0, alturaDoTerreno(b0.x, b0.z));
      e = executarAcaoE({ ...e, posicao: { ...e.posicao, x: b0.x, y: yB0, z: b0.z } }).estado;
      expect(estaCarregandoBloco(e)).toBe(true);
      e = executarAcaoE({ ...e, posicao: { ...e.posicao, x: b0.x + 15, y: yB0, z: b0.z + 15 } }).estado;
      expect(estaCarregandoBloco(e)).toBe(false);
      expect(obterEstadoAmigo(e, 'gelo').passo).toBe(0);
      expect(obterEstadoAmigo(e, 'gelo').dados.blocos[0].estado).toBe('derretendo');

      e = atualizarAmigos(e, 6.1).estado;
      expect(obterEstadoAmigo(e, 'gelo').dados.blocos[0].estado).toBe('geleira');
      expect(obterEstadoAmigo(e, 'gelo').passo).toBe(0);

      // Agora entrega os blocos na zona de sombra da gruta fria
      const yGruta = Math.max(0, alturaDoTerreno(ZONA_SOMBRA_GRUTA.x, ZONA_SOMBRA_GRUTA.z));
      for (let i = 0; i < total; i += 1) {
        const b = BLOCOS_GELEIRA[i];
        const yb = Math.max(0, alturaDoTerreno(b.x, b.z));
        e = executarAcaoE({ ...e, posicao: { ...e.posicao, x: b.x, y: yb, z: b.z } }).estado;
        expect(estaCarregandoBloco(e)).toBe(true);
        const pistaCarregando = pistaDaAtividade(e, nivel);
        expect(pistaCarregando.id).toBe('atividade-gelo');
        e = executarAcaoE({
          ...e,
          posicao: { ...e.posicao, x: ZONA_SOMBRA_GRUTA.x, y: yGruta, z: ZONA_SOMBRA_GRUTA.z },
        }).estado;
        expect(estaCarregandoBloco(e)).toBe(false);
      }

      expect(obterEstadoAmigo(e, 'gelo').etapa).toBe('amigo');
      expect(e.poderes).toContain('gelo');
      expect(e.caderno['dragao-gelo']).toBeDefined();

      // Sopro gelado congela a cachoeira até 12 m e descongela após > 100 m
      // (na Fase D o mesmo sopro abre a Gruta Azul e a escada fica para sempre: ver revisao-d.test.js)
      e = escolherPoder(e, 'gelo');
      const rFreeze = executarAcaoE({
        ...e,
        posicao: { ...e.posicao, x: CACHOEIRA_PICOS.x + 4, y: Math.max(0, alturaDoTerreno(CACHOEIRA_PICOS.x, CACHOEIRA_PICOS.z)), z: CACHOEIRA_PICOS.z },
      }, { faseAtual: 'C' });
      e = rFreeze.estado;
      expect(rFreeze.eventos.some(ev => ev.tipo === 'sopro' && ev.poder === 'gelo')).toBe(true);
      expect(e.cachoeiraCongelada).toBe(true);

      e = atualizarAmigos({ ...e, posicao: { ...e.posicao, x: CACHOEIRA_PICOS.x + 110, z: CACHOEIRA_PICOS.z } }, 0.1).estado;
      expect(e.cachoeiraCongelada).toBe(false);
    }
  });

  it('Etapa C4: atividade das pérolas do dragão-d’água nos 3 níveis e travas de Mergulho', () => {
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      let e = criarEstado({ nome: 'Faísca', nivel });
      e = { ...e, etapa: 'jogando', dragao: { ...e.dragao, idade: 'jovem' } };

      const posA = posicaoDoAmigo(e, 'agua');
      const rIni = executarAcaoE({ ...e, posicao: { ...e.posicao, x: posA.x, y: posA.y, z: posA.z } });
      e = rIni.estado;
      expect(obterEstadoAmigo(e, 'agua').etapa).toBe('atividade');

      const ordem = obterEstadoAmigo(e, 'agua').dados.ordem;
      expect(ordem).toHaveLength(nivel === 'passeio' ? 3 : 5);
      if (nivel === 'desafio') {
        expect(rIni.eventos.find(ev => ev.tipo === 'amigoFala').texto).toContain('metros');
      }

      for (const idx of ordem) {
        const perola = PEROLAS_LAGOA[idx];
        const pista = pistaDaAtividade(e, nivel);
        expect(pista.id).toBe('atividade-agua');
        e = executarAcaoE({
          ...e,
          posicao: { ...e.posicao, x: perola.x, y: 0.2, z: perola.z, modo: 'nadando' },
        }).estado;
      }

      expect(obterEstadoAmigo(e, 'agua').etapa).toBe('amigo');
      expect(e.poderes).toContain('mergulho');
      expect(e.caderno['dragao-agua']).toBeDefined();
    }

    // peixe-palhaco, alga e as 4 estrelas submersas só contam depois de aprender o Mergulho
    const peixe = ENTRADA_POR_ID['peixe-palhaco'];
    const alga = ENTRADA_POR_ID.alga;
    expect(podeDescobrir(peixe, {
      posDragao: { x: 375, y: -3, z: 225 },
      dirCamera: { x: 0, y: 0, z: -1 },
      posCamera: { x: 375, y: -3, z: 230 },
      poderes: [],
      faseAtual: 'C',
    }, 0.9)).toBe(false);
    expect(podeDescobrir(peixe, {
      posDragao: { x: 375, y: -3, z: 225 },
      dirCamera: { x: 0, y: 0, z: -1 },
      posCamera: { x: 375, y: -3, z: 230 },
      poderes: ['mergulho'],
      faseAtual: 'C',
    }, 0.9)).toBe(true);
    expect(podeDescobrir(alga, {
      posDragao: { x: 440, y: -4, z: 245 },
      dirCamera: { x: 0, y: 0, z: -1 },
      posCamera: { x: 440, y: -4, z: 250 },
      poderes: ['mergulho'],
      faseAtual: 'C',
    }, 0.9)).toBe(true);

    const submersas = ESTRELAS_DO_MUNDO.filter(est => est.submersa);
    expect(submersas).toHaveLength(4);
    const est0 = submersas[0];
    expect(estrelasProximasParaColetar(est0, [], [])).not.toContain(est0.indice);
    expect(estrelasProximasParaColetar(est0, [], ['mergulho'])).toContain(est0.indice);
  });

  it('Etapa C5: música dos cristais nos 3 níveis, erro mais devagar sem perder passo e Canto livre', () => {
    expect(SEQUENCIAS_CRISTAL.passeio).toEqual([2, 3, 3]);
    expect(SEQUENCIAS_CRISTAL.aventura).toEqual([3, 4, 5]);
    expect(SEQUENCIAS_CRISTAL.desafio).toEqual([4, 5, 6, 7]);

    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      let e = criarEstado({ nome: 'Faísca', nivel });
      e = { ...e, etapa: 'jogando', dragao: { ...e.dragao, idade: 'jovem' } };

      const posC = posicaoDoAmigo(e, 'cristal');
      e = executarAcaoE({ ...e, posicao: { ...e.posicao, x: posC.x, y: posC.y, z: posC.z } }).estado;
      const sequencias = obterEstadoAmigo(e, 'cristal').dados.sequencias;
      expect(sequencias.map(s => s.length)).toEqual(SEQUENCIAS_CRISTAL[nivel]);

      // Deixa tocar a sequência 0
      const interval0 = obterEstadoAmigo(e, 'cristal').dados.intervaloNota;
      for (let t = 0; t < 12 && obterEstadoAmigo(e, 'cristal').dados.fase === 'tocando'; t += 1) {
        e = atualizarAmigos(e, interval0).estado;
      }
      expect(obterEstadoAmigo(e, 'cristal').dados.fase).toBe('aguardando');

      // Erra a primeira nota: não perde o passo e o intervalo fica maior (mais devagar)
      const c0 = CRISTAIS_MUNDO[0];
      const pxTeste = c0.x + 2;
      const pzTeste = c0.z + 1;
      const errIdx = (sequencias[0][0] + 1) % CRISTAIS_MUNDO.length;
      const cErr = CRISTAIS_MUNDO[errIdx];
      const angErr = (Math.atan2(cErr.x - pxTeste, -(cErr.z - pzTeste)) * 180) / Math.PI;
      e = executarAcaoE({
        ...e,
        posicao: { ...e.posicao, x: pxTeste, y: c0.y, z: pzTeste, direcao: angErr },
      }).estado;
      expect(obterEstadoAmigo(e, 'cristal').passo).toBe(0);
      expect(obterEstadoAmigo(e, 'cristal').dados.fase).toBe('tocando');
      expect(obterEstadoAmigo(e, 'cristal').dados.intervaloNota).toBeGreaterThan(interval0);

      // Agora toca até aguardar e completa todas as rodadas mirando em cada cristal
      for (let r = 0; r < sequencias.length; r += 1) {
        const iv = obterEstadoAmigo(e, 'cristal').dados.intervaloNota;
        for (let k = 0; k < 20 && obterEstadoAmigo(e, 'cristal').dados.fase === 'tocando'; k += 1) {
          e = atualizarAmigos(e, iv).estado;
        }
        expect(obterEstadoAmigo(e, 'cristal').dados.fase).toBe('aguardando');
        for (const alvoIdx of sequencias[r]) {
          const alvoC = CRISTAIS_MUNDO[alvoIdx];
          const ang = (Math.atan2(alvoC.x - pxTeste, -(alvoC.z - pzTeste)) * 180) / Math.PI;
          const posTeste = { ...e.posicao, x: pxTeste, y: c0.y, z: pzTeste, direcao: ang };
          expect(cristalNaDirecao(posTeste, ang)).toBe(alvoIdx);
          e = executarAcaoE({ ...e, posicao: posTeste }).estado;
        }
      }

      expect(obterEstadoAmigo(e, 'cristal').etapa).toBe('amigo');
      expect(e.poderes).toContain('canto');
      expect(e.caderno['dragao-cristal']).toBeDefined();

      // Canto livre com o poder escolhido
      e = escolherPoder(e, 'canto');
      const rLivre = executarAcaoE({ ...e, posicao: { ...e.posicao, x: 0, z: 220 } });
      expect(rLivre.eventos.some(ev => ev.tipo === 'sopro' && ev.poder === 'canto' && ev.livre)).toBe(true);
    }
  });

  it('Etapa C6: anéis de vento do dragão-nuvem nos 3 níveis e raio de 6 m', () => {
    expect(ANEIS_DE_VENTO).toHaveLength(8);
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      let e = criarEstado({ nome: 'Faísca', nivel });
      e = { ...e, etapa: 'jogando', dragao: { ...e.dragao, idade: 'jovem' } };

      const posN = posicaoDoAmigo(e, 'nuvem');
      const rIni = executarAcaoE({ ...e, posicao: { ...e.posicao, x: posN.x, y: posN.y, z: posN.z } });
      e = rIni.estado;
      expect(obterEstadoAmigo(e, 'nuvem').etapa).toBe('atividade');
      const total = nivel === 'passeio' ? 5 : 8;
      expect(obterEstadoAmigo(e, 'nuvem').dados.total).toBe(total);
      if (nivel === 'desafio') {
        expect(rIni.eventos.find(ev => ev.tipo === 'amigoFala').texto).toContain('próximo anel');
      }

      // Passar a 6,5 m do primeiro anel NÃO conta; a 6,0 m conta e dá empurrão
      const a0 = ANEIS_DE_VENTO[0];
      e = atualizarAmigos({
        ...e,
        posicao: { ...e.posicao, x: a0.x + 6.5, y: a0.y, z: a0.z, modo: 'voo', velocidade: 12 },
      }, 0.05).estado;
      expect(obterEstadoAmigo(e, 'nuvem').passo).toBe(0);

      for (let i = 0; i < total; i += 1) {
        const a = ANEIS_DE_VENTO[i];
        const pista = pistaDaAtividade(e, nivel);
        expect(pista.id).toBe('atividade-nuvem');
        const dist = i === 0 ? 6 : 0;
        e = atualizarAmigos({
          ...e,
          posicao: { ...e.posicao, x: a.x + dist, y: a.y, z: a.z, modo: 'voo', velocidade: 12 },
        }, 0.05).estado;
        if (i === 0) {
          expect(e.posicao.velocidade).toBeGreaterThanOrEqual(28);
        }
      }

      expect(obterEstadoAmigo(e, 'nuvem').etapa).toBe('amigo');
      expect(e.poderes).toContain('rajada');
      expect(e.caderno['dragao-nuvem']).toBeDefined();
    }
  });

  it('Etapa C7: dragão-lua nos 3 níveis, Cruzeiro do Sul (±22,5°), 1 fase/noite sem repetir e Luz da lua', () => {
    expect(ehNoite(21)).toBe(true);
    expect(ehNoite(10)).toBe(false);
    expect(olhandoParaSul(180)).toBe(true);
    expect(olhandoParaSul(180 + 22.5)).toBe(true);
    expect(olhandoParaSul(180 - 22.5)).toBe(true);
    expect(olhandoParaSul(180 + 23)).toBe(false);
    expect(olhandoParaSul(0)).toBe(false);

    // Filhote ou de dia não inicia com o dragão-lua
    const diaJovem = {
      ...criarEstado({ nome: 'Faísca', nivel: 'aventura' }),
      etapa: 'jogando',
      dragao: { ...criarEstado().dragao, idade: 'jovem' },
      relogio: { dia: 1, hora: 10 },
    };
    const deDia = executarAcaoE({ ...diaJovem, posicao: { ...diaJovem.posicao, x: 0, z: 250 } }).estado;
    expect(obterEstadoAmigo(deDia, 'lua').etapa).toBe('escondido');
    const filhoteDeNoite = executarAcaoE({
      ...diaJovem,
      dragao: { ...diaJovem.dragao, idade: 'filhote' },
      relogio: { dia: 1, hora: 21 },
      posicao: { ...diaJovem.posicao, x: 0, z: 250 },
    }).estado;
    expect(obterEstadoAmigo(filhoteDeNoite, 'lua').etapa).toBe('escondido');

    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      let e = criarEstado({ nome: 'Faísca', nivel });
      e = {
        ...e,
        etapa: 'jogando',
        dragao: { ...e.dragao, idade: 'jovem' },
        relogio: { dia: 1, hora: 21 },
      };

      // Conversa à noite no Ninho -> etapa 'atividade', subetapa 'cruzeiro'
      e = executarAcaoE({ ...e, posicao: { ...e.posicao, x: -18, y: 14, z: 262 } }).estado;
      expect(obterEstadoAmigo(e, 'lua').etapa).toBe('atividade');
      expect(obterEstadoAmigo(e, 'lua').dados.subetapa).toBe('cruzeiro');

      // 23° do sul NÃO descobre o Cruzeiro do Sul; 22° descobre
      e = atualizarAmigos({ ...e, posicao: { ...e.posicao, direcao: 203 } }, 0.1).estado;
      expect(obterEstadoAmigo(e, 'lua').dados.subetapa).toBe('cruzeiro');

      e = atualizarAmigos({ ...e, posicao: { ...e.posicao, direcao: 202 } }, 0.5).estado;
      expect(obterEstadoAmigo(e, 'lua').dados.subetapa).toBe('cruzeiro'); // precisa ficar no sul
      e = atualizarAmigos(e, 0.5).estado;
      expect(obterEstadoAmigo(e, 'lua').dados.subetapa).toBe('calendario');
      expect(e.caderno['cruzeiro-do-sul']).toBeDefined();

      // Pousado no Ninho no dia 1 (fase cheia=2): anota 1 vez; no dia 2 (também cheia=2) não duplica
      const pousadoNinho = { ...e.posicao, x: -18, y: 13.7, z: 262, modo: 'chao' };
      e = executarAcaoE({ ...e, posicao: pousadoNinho }).estado;
      expect(e.lua.fasesAnotadas).toEqual([2]);

      const rMesmoDia = executarAcaoE({ ...e, posicao: pousadoNinho });
      expect(rMesmoDia.acao?.tipo).toBe('dormir');
      expect(rMesmoDia.estado.lua.fasesAnotadas).toEqual([2]);

      const rDia2MesmaFase = executarAcaoE({ ...e, relogio: { dia: 2, hora: 21 }, posicao: pousadoNinho });
      expect(rDia2MesmaFase.eventos.some(ev => ev.tipo === 'amigoFala' && ev.texto.includes('já anotou'))).toBe(true);
      expect(rDia2MesmaFase.estado.lua.fasesAnotadas).toEqual([2]);

      // Avança para dias com fases distintas: dia 3 (fase 3), dia 5 (fase 0), dia 7 (fase 1)
      const total = nivel === 'passeio' ? 2 : (nivel === 'desafio' ? 4 : 3);
      const diasDistintos = [3, 5, 7];
      for (let i = 0; i < total - 1; i += 1) {
        e = executarAcaoE({
          ...e,
          relogio: { dia: diasDistintos[i], hora: 21 },
          posicao: pousadoNinho,
        }).estado;
      }

      expect(e.lua.fasesAnotadas).toHaveLength(total);
      expect(obterEstadoAmigo(e, 'lua').etapa).toBe('amigo');
      expect(e.poderes).toContain('lua');
      expect(e.caderno['dragao-lua']).toBeDefined();
    }
  });
});
