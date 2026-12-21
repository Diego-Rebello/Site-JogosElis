// falas.js — frases curtas da ajuda sob demanda no Vale dos Dinos (PURO: sem three e sem DOM).
// Tabela 3.2 do PLANO-P21: até 12 palavras cada. Só faladas dentro de ajuda.js quando o jogador aperta Enter ou o botão.

export const FALAS_MISSOES = Object.freeze({
  m1: Object.freeze({
    oQue: 'A mamãe perdeu três ovos. Vamos procurar?',
    como: 'Encoste no ovo e leve até o ninho.',
  }),
  m2: Object.freeze({
    oQue: 'O filhote quer comer três frutas.',
    como: 'Chegue perto da árvore e aperte a barra grande para rugir.',
  }),
  m3: Object.freeze({
    oQue: 'Quatro filhotes se perderam na floresta.',
    como: 'Encoste neles. Eles vão andar atrás de você.',
  }),
  m4: Object.freeze({
    oQue: 'Três pedras fecharam a trilha.',
    como: 'Fique de frente para a pedra e aperte a barra grande.',
  }),
  m5: Object.freeze({
    oQue: 'Os filhotes estão brincando de esconde-esconde.',
    como: 'Procure os rabinhos atrás das pedras.',
  }),
  m6: Object.freeze({
    oQue: 'Um amigo passou por aqui. Vamos achar?',
    como: 'Siga as pegadas iguais às do balão.',
  }),
  m7: Object.freeze({
    oQue: 'Os filhotes estão cheios de lama!',
    como: 'Entre no lago, volte e aperte a barra grande perto deles.',
  }),
  m8: Object.freeze({
    oQue: 'Três filhotes subiram na pedra e não conseguem descer.',
    como: 'Pare ao lado da pedra e aperte a barra grande.',
  }),
  m9: Object.freeze({
    oQue: 'Vamos montar o esqueleto gigante?',
    como: 'Pegue um osso e leve até o lugar que brilha.',
  }),
  m10: Object.freeze({
    oQue: 'Tem cinco argolas no céu!',
    como: 'Aperte a barra grande para voar. Siga a argola que brilha.',
  }),
  m11: Object.freeze({
    oQue: 'O vulcão está dormindo. Vamos acordar?',
    como: 'Pegue a pedra que brilha e voe até o vulcão.',
  }),
  m12: Object.freeze({
    oQue: 'Hoje tem festa das estrelas!',
    como: 'Vá até o ninho e aperte a barra grande para dançar.',
  }),
});

export const FALAS_LIVRES = Object.freeze({
  amigo: 'Tem um amigo chamando você!',
  estrela: 'Tem uma estrelinha ali!',
  tudo: 'Você achou tudo! Pode passear à vontade.',
  olhaAli: 'Olha ali!',
});

export const FALAS_OUTRO_DINO = Object.freeze({
  rex: 'Essa estrela é do tiranossauro. Aperte o número um.',
  tri: 'Essa estrela é do tricerátops. Aperte o número dois.',
  braq: 'Essa estrela é do braquiossauro. Aperte o número três.',
  ptero: 'Essa estrela é do pteranodonte. Aperte o número quatro.',
});

/** 2.º aperto quando a missão pede outro dino: a barra grande do dino de agora não resolveria. */
export const FALAS_TROCAR_DINO = Object.freeze({
  rex: 'Chame o tiranossauro. Aperte o número um.',
  tri: 'Chame o tricerátops. Aperte o número dois.',
  braq: 'Chame o braquiossauro. Aperte o número três.',
  ptero: 'Chame o pteranodonte. Aperte o número quatro.',
});

export function fraseDaAjuda(alvo, nivel = 1) {
  if (!alvo || alvo.tipo === 'tudo') return FALAS_LIVRES.tudo;
  if (nivel >= 3) return FALAS_LIVRES.olhaAli;
  if (alvo.tipo === 'missao') {
    const f = FALAS_MISSOES[alvo.missaoId];
    if (!f) return FALAS_LIVRES.olhaAli;
    if (nivel === 1) return f.oQue;
    return FALAS_TROCAR_DINO[alvo.trocarPara] ?? f.como;
  }
  if (alvo.tipo === 'amigo') return FALAS_LIVRES.amigo;
  if (alvo.tipo === 'estrelaOutroDino') {
    return FALAS_OUTRO_DINO[alvo.especieNecessaria] ?? FALAS_LIVRES.estrela;
  }
  if (alvo.tipo === 'estrela') return FALAS_LIVRES.estrela;
  return FALAS_LIVRES.tudo;
}
