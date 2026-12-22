// entradas.js — a aba “As Sete Casas”: os 24 ids (Apêndice A do plano) e o texto final das 6 da Fase A.
// Vai para dados.js: os ids na 4A, os textos na 4C e na 4D. As fontes estão no LEIA-ME.

export const ENTRADAS_DAS_CASAS = Object.freeze([
  'casa-do-brasa', 'brasa-jovem', 'gelo-que-derrete', 'casa-do-gelo', 'gelo-jovem', 'blocos-de-neve',
  'casa-da-folha', 'folha-jovem', 'terra-coberta', 'casa-da-agua', 'agua-jovem', 'lixo-que-viaja',
  'casa-da-nuvem', 'nuvem-jovem', 'ventos-de-cada-altura', 'casa-do-cristal', 'cristal-jovem', 'periscopio',
  'casa-da-lua', 'lua-jovem', 'estrelas-que-giram', 'achar-o-sul', 'minha-constelacao', 'sete-luzes',
]);
export const ENTRADAS_FASE_A = Object.freeze({
  'casa-do-brasa': { nome: 'A casa do vulcão', figura: 'casa', dica: 'uma parede que não deixa o calor passar',
    texto: 'De dia não torra, de noite não gela. A parede é toda de pedra-pomes.',
    deVerdade: 'A pedra-pomes é pedra de vulcão cheia de furinhos com ar. Por isso o calor passa devagar por ela.' },
  'brasa-jovem': { nome: 'Cresceu no vulcão', figura: 'fogo', dica: 'acenda a primeira luz',
    texto: 'Acendeu a luz da casa e virou um dragão jovem. O nome é o mesmo que você deu.',
    deVerdade: 'Muitas aves, quando crescem, saem do lugar onde nasceram e procuram um só delas.' },
  'gelo-que-derrete': { nome: 'O gelo que derrete', figura: 'placas', dica: 'três placas e três cubos de gelo',
    texto: 'As três placas tinham a mesma temperatura. No cobre, o gelo virou água primeiro.',
    deVerdade: 'O calor faz o gelo virar água. Se esfriar bastante, a água vira gelo de novo. Dá para ir e voltar!' },
  'casa-do-gelo': { nome: 'A casa de blocos', figura: 'iglu', dica: 'um iglu com um rombo do lado',
    texto: 'Um iglu com túnel na porta. O vento dá a volta e vai embora.',
    deVerdade: 'A neve tem muito ar preso, e o ar segura o calor. Dentro de um iglu faz bem menos frio do que fora.' },
  'gelo-jovem': { nome: 'Cresceu na neve', figura: 'floco', dica: 'acenda a luz dos Picos',
    texto: 'As asas ficaram compridas de um dia para o outro. Já quer construir outra coisa!',
    deVerdade: 'Cientistas seguiram 24 águias jovens. Uma se mudou 39 dias depois de aprender a voar, e outra só depois de 250.' },
  'blocos-de-neve': { nome: 'Blocos que não aparecem', figura: 'blocos', dica: 'conte uma pilha inteira',
    texto: 'Conte uma camada e multiplique pelo número de camadas. Assim, nenhum bloco escondido escapa.',
    deVerdade: 'Fileiras iguais ajudam a contar depressa: 3 fileiras de 4 blocos são 3 × 4 = 12.' },
});
