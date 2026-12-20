// alem-fase1.js — pistas, abertura e etapas da Fase 1 (“A travessia”) do “Além da névoa” (PURO).

import { folhaDe } from './folhas.js';
import { ACAMPAMENTO } from './ilha-das-pegadas.js';
import { alturaDoTerreno, quadradoDe } from './mundo.js';
import { PASSAGEM, PECAS_DO_ACAMPAMENTO } from './travessia.js';

/** Falas da abertura na Casa da Coruja (Apêndice A.2). */
export function falaAberturaAlem(nomeCrianca = '') {
  const nome = typeof nomeCrianca === 'string' ? nomeCrianca.trim() : '';
  return nome
    ? `${nome}, venha ver uma coisa. Olhe a beirada deste mapa… ele está rasgado!`
    : 'Venha ver uma coisa. Olhe a beirada deste mapa… ele está rasgado!';
}

/** Pistas da Coruja por etapa e nível (Apêndice A.1). */
export const PISTAS_DO_ALEM = Object.freeze({
  chamado: Object.freeze({
    passeio: 'A Coruja quer te mostrar uma coisa! Siga a seta até a casa dela.',
    aventura: 'A Coruja quer te mostrar uma coisa! Vá até a casa dela, no Ninho.',
    desafio: 'A Coruja quer te mostrar uma coisa! Vá até a casa dela, no Ninho.',
  }),
  passagem: Object.freeze({
    passeio: 'A passagem fica a leste, no meio do mar. Siga a seta até a parede branca!',
    aventura: 'A passagem fica a leste, no quadrado H5.',
    desafio: 'A passagem fica no quadrado H5.',
  }),
  acampamento: Object.freeze({
    passeio: 'Uma ilha que não está em mapa nenhum! Pouse na praia, perto da barraca.',
    aventura: 'Uma ilha que não está em mapa nenhum! Pouse na praia, perto da barraca.',
    desafio: 'Uma ilha que não está em mapa nenhum! Pouse na praia, perto da barraca.',
  }),
  mesa: Object.freeze({
    passeio: 'Chegue perto da Mesa do Mapa e aperte E.',
    aventura: 'Chegue perto da Mesa do Mapa e aperte E.',
    desafio: 'Chegue perto da Mesa do Mapa e aperte E.',
  }),
  pegadas: Object.freeze({
    passeio: 'Ainda tem névoa demais no resto da ilha.',
    aventura: 'Ainda tem névoa demais no resto da ilha.',
    desafio: 'Ainda tem névoa demais no resto da ilha.',
  }),
});

/** Onde a seta do Passeio e o marcador do mapa apontam em cada etapa da Fase 1. */
export function alvoDoAlem(estado, { lugarPorId } = {}) {
  const etapa = estado?.alem?.etapa ?? 'chamado';
  switch (etapa) {
    case 'chamado': {
      const coruja = lugarPorId?.('casa-da-coruja') ?? { x: 30, z: 286, nome: 'Casa da Coruja' };
      return { x: coruja.x, y: Math.max(0, alturaDoTerreno(coruja.x, coruja.z)) + 4, z: coruja.z, nome: 'Casa da Coruja' };
    }
    case 'passagem':
      return { x: PASSAGEM.ida.x, y: 27, z: 0, nome: 'A passagem' };
    case 'acampamento':
      return { x: ACAMPAMENTO.x, y: ACAMPAMENTO.altura + 2, z: ACAMPAMENTO.z, nome: 'Acampamento' };
    case 'mesa':
      return { x: PECAS_DO_ACAMPAMENTO.mesa.x, y: ACAMPAMENTO.altura + 2, z: PECAS_DO_ACAMPAMENTO.mesa.z, nome: 'Mesa do Mapa' };
    default:
      return null;
  }
}

/** Formata a pista da Coruja para o “Além da névoa” conforme o nível. */
export function textoDaPistaAlem(estado, nivel = 'aventura', { lugarPorId, rumoEntre } = {}) {
  const etapa = estado?.alem?.etapa ?? 'chamado';
  const modelos = PISTAS_DO_ALEM[etapa] ?? PISTAS_DO_ALEM.pegadas;
  const texto = modelos[nivel] ?? modelos.aventura;
  const alvo = alvoDoAlem(estado, { lugarPorId });
  const quadrado = alvo ? quadradoDe(alvo.x, alvo.z) : null;
  const rumo = alvo && estado?.posicao && rumoEntre ? rumoEntre(estado.posicao, alvo) : null;
  const figura = etapa === 'chamado' ? 'coruja' : (etapa === 'passagem' ? 'nevoa' : 'barraca');
  const naFolhaDaPista = alvo ? folhaDe(alvo.x) === folhaDe(estado?.posicao?.x ?? 0) : false;
  return {
    id: 'alem',
    texto,
    guia: nivel === 'passeio' && alvo && naFolhaDaPista ? { x: alvo.x, y: alvo.y, z: alvo.z } : null,
    quadrado: nivel === 'desafio' ? null : quadrado,
    rumo,
    marco: nivel === 'desafio' || !alvo ? null : {
      x: alvo.x,
      z: alvo.z,
      figura,
      rotulo: quadrado,
    },
  };
}

/** Fecha a etapa `chamado` quando ela confirma “Vou procurar a outra metade!”. */
export function concluirFolhaRasgada(estado) {
  const atual = estado?.alem;
  if (!atual?.aberta || atual.etapa !== 'chamado') {
    return { estado, eventos: [] };
  }
  const nivel = estado.nivel ?? 'aventura';
  const proximo = {
    ...estado,
    alem: {
      ...atual,
      etapa: 'passagem',
      dados: {},
    },
  };
  return {
    estado: {
      ...proximo,
      pistaAtual: 'alem',
      pistaTexto: textoDaPistaAlem(proximo, nivel).texto,
    },
    eventos: [{ tipo: 'salvar' }],
  };
}
