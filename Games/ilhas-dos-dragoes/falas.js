// falas.js — todos os textos das falas e pistas do jogo (PURO: sem three, sem DOM).
// Copiados exatamente do Apêndice A do plano J16.

export const FALAS_COMECAR = Object.freeze({
  ovo: 'Olá, {exploradora}! Eu sou a Coruja, guardiã destas ilhas. Este ovo está quentinho… acho que está na hora! Aperte E para ajudar.',
  toque1: 'Ele mexeu!',
  toque2: 'Está rachando! Mais uma vez!',
  toque3: 'Um dragãozinho! Ele já gosta de você.',
  nome: 'Como vai se chamar o seu dragão?',
  cores: 'Escolha as cores dele: corpo, barriga e asas.',
  pronto: '{nome}! Que nome bonito. Vamos aprender a voar?',
});

export const PISTAS_TUTORIAL = Object.freeze({
  andar: 'Use W, A, S e D (ou as setas) para andar pela grama.',
  decolar: 'Aperte Espaço para bater as asas e decolar!',
  voar: 'No ar, Espaço sobe e Shift desce. A e D viram. W voa mais rápido.',
  pousar: 'Para pousar, chegue devagar perto do chão e segure Shift. Pouse no Campo de Pouso, a {rumo}.',
  coruja: 'Venha me visitar! Minha casa fica a {rumo}. Aperte E perto de mim.',
  crescer: 'Descubra 8 coisas na Ilha do Ninho para {nome} crescer. Procure os brilhos ✨! ({n} de 8)',
  cresceu: '{nome} cresceu! Agora é um dragão jovem e pode voar pelo mar. Aperte M e veja o mapa: há mais 5 ilhas para descobrir!',
});

export const PISTAS_HISTORIA = Object.freeze({
  relogio: Object.freeze({
    passeio: 'Siga a fita até o Relógio de Sol, ao lado da minha casa.',
    aventura: 'Vá ao Relógio de Sol, no quadrado E6. Fica a {rumo} de você.',
    desafio: 'O Relógio de Sol fica a {rumo} da minha casa.',
  }),
  'mirante-ninho': Object.freeze({
    passeio: 'Siga a fita até o Mirante do Ninho e chegue perto do topo da torre.',
    aventura: 'Suba no Mirante do Ninho, no quadrado D6, a {rumo} de você. Lá de cima, o mapa aparece!',
    desafio: 'O mirante fica a {rumo} do ninho. Lá de cima, o mapa aparece!',
  }),
  folha: Object.freeze({
    passeio: 'O dragão-folha gosta de sombra fresquinha. Siga a fita até os cogumelos gigantes, no quadrado C5.',
    aventura: 'O dragão-folha gosta de sombra fresquinha. Procure entre os cogumelos gigantes, no quadrado C5.',
    desafio: 'O dragão-folha gosta de sombra fresquinha. A floresta dele fica a {rumo} do Ninho.',
  }),
  brasa: Object.freeze({
    passeio: 'Um dragão triste mora no Monte Brasa. Siga a fita até os braseiros, no quadrado D3.',
    aventura: 'Um dragão triste mora no Monte Brasa, perto dos braseiros, no quadrado D3.',
    desafio: 'Um dragão triste mora na montanha de fogo, a {rumo} do Ninho.',
  }),
  agua: Object.freeze({
    passeio: 'Alguém nada na Lagoa de Cristal. Siga a fita até a ilhota, no quadrado G6.',
    aventura: 'Alguém nada na Lagoa de Cristal, perto da ilhota do meio, no quadrado G6.',
    desafio: 'Alguém nada na lagoa redonda, a {rumo} do Ninho.',
  }),
  gelo: Object.freeze({
    passeio: 'Faz frio nos Picos Gelados. Siga a fita até o Lago Congelado, no quadrado G3.',
    aventura: 'Faz frio nos Picos Gelados. Procure no Lago Congelado, no quadrado G3.',
    desafio: 'Faz frio nas montanhas brancas, a {rumo} do Monte Brasa.',
  }),
  cristal: Object.freeze({
    passeio: 'Os cristais do Cânion cantam! Siga a fita até eles, no quadrado B3.',
    aventura: 'Os cristais do Cânion Cantante cantam! Eles ficam no quadrado B3.',
    desafio: 'Pedras que cantam ficam no cânion, a {rumo} da Floresta.',
  }),
  corrente: Object.freeze({
    passeio: 'Há ilhas no céu! Siga a fita até a corrente de ar, no quadrado D4, e entre nela.',
    aventura: 'Há ilhas no céu! Entre na corrente de ar, no quadrado D4, e ela leva você lá para cima.',
    desafio: 'Há ilhas no céu, entre o Monte Brasa e a Floresta. Procure o ar que sobe.',
  }),
  nuvem: Object.freeze({
    passeio: 'Alguém fofinho mora numa ilha do céu. Siga a fita!',
    aventura: 'Alguém fofinho mora na maior ilha do céu.',
    desafio: 'Alguém fofinho mora na maior ilha do céu, a {rumo} da corrente.',
  }),
  lua: Object.freeze({
    passeio: 'Olhe para o céu sobre o Ninho! Alguém brilha lá em cima.',
    aventura: 'Olhe para o céu sobre o Ninho! Alguém brilha lá em cima.',
    desafio: 'Alguém brilha no céu da noite, sobre o lugar onde você nasceu.',
  }),
  festival: Object.freeze({
    passeio: 'Hoje à noite tem Festival dos Dragões no Ninho! Siga a fita quando escurecer.',
    aventura: 'Hoje à noite tem Festival dos Dragões no Ninho! Venha quando escurecer.',
    desafio: 'Hoje à noite tem Festival dos Dragões no Ninho! Venha quando escurecer.',
  }),
  explorar: Object.freeze({
    passeio: 'Que tal conhecer {ilha}? Siga a fita!',
    aventura: 'Que tal conhecer {ilha}? Fica a {rumo} daqui.',
    desafio: 'Ainda há coisas escondidas a {rumo} daqui.',
  }),
});

export const DICAS_CORUJA = Object.freeze([
  'Quando não souber para onde ir, suba num mirante.',
  'Os brilhos ✨ mostram coisas que você ainda não descobriu.',
  'Clique no mapa para pôr um alfinete: ele vira uma luz no céu.',
  'À noite aparecem bichos que de dia ficam escondidos.',
  'Seu caderno guarda tudo o que você descobriu. Aperte C.',
  'Quer guardar uma cópia do seu mundo? Está na pausa.',
]);

export const FALAS_RELOGIO = Object.freeze({
  inicio: 'Este é o Relógio de Sol. A vareta do meio se chama gnômon. Vou fazer o tempo correr até o meio-dia… pronto!',
  sombra: 'Veja a sombra da vareta. Aqui, ao meio-dia, o Sol fica do lado norte do céu. Por isso a sombra aponta para o sul!',
  pedirNorte: 'Se a sombra aponta para o sul, onde fica o norte? Pouse no marco do norte.',
  pedirLeste: 'O norte fica do lado contrário à sombra. E o leste? Pouse no marco do leste.',
  erroNorte: 'Quase! Esse marco fica a {rumo}. Olhe a sombra: o norte fica do lado contrário a ela.',
  erroLeste: 'Quase! Fique de frente para o norte: o leste fica à sua direita.',
  acerto: 'Isso! Agora olhe a bússola lá em cima: o N dela aponta para o mesmo lado. A sombra e a bússola concordam!',
});

export const FALAS_MIRANTE = Object.freeze({
  panorama: 'Daqui você vê: {a} a {rumoA}, {b} a {rumoB} e {c} a {rumoC}.',
  mapa: 'O mapa desta ilha apareceu! Aperte M para ver.',
});

export const AVISOS = Object.freeze({
  teto: 'O ar está fininho aqui em cima!',
  longeNinho: 'Ainda sou pequeno para voar tão longe! Faltam {n} descobertas para eu crescer.',
  limite: 'O vento do mar aberto empurra você de volta.',
  lava: 'Ui, que quente!',
  respingo: 'Splash! {nome} ainda não sabe mergulhar. Aperte Espaço para sair da água.',
  dormirNoite: 'Boa noite, {nome}…',
  dormirManha: 'Bom dia! Dia {dia}.',
  lembrete: 'Você está voando há 30 minutos! Que tal descansar os olhos e beber água? O jogo fica salvo.',
  modoLeve: 'Deixei o jogo mais leve para rodar melhor.',
  segredoSemPoder: 'Aqui tem algo… {poder} ajudaria.',
});

export const RUMOS_EXTENSO = Object.freeze({
  N: 'norte',
  NE: 'nordeste',
  L: 'leste',
  SE: 'sudeste',
  S: 'sul',
  SO: 'sudoeste',
  O: 'oeste',
  NO: 'noroeste',
});

export function rumoPorExtenso(rumo) {
  return RUMOS_EXTENSO[rumo] ?? 'norte';
}

export function formatarFala(modelo, vars = {}) {
  return modelo.replace(/\{(\w+)\}/g, (_tudo, chave) => (vars[chave] !== undefined ? String(vars[chave]) : `{${chave}}`));
}
