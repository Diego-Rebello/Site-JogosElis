/**
 * conquistas-descobertas.js — as conquistas do álbum do Rael (P15).
 *
 * Conquista é uma figurinha especial que reconhece um feito dentro de uma
 * brincadeira: abrir o portão com a chave, baixar a ponte, terminar os dez
 * mapas de um nível. A figurinha comum de cada rodada continua vindo sempre;
 * a conquista é um extra.
 *
 * Regras (seção 5.0 do MELHORIAS): premiar o que foi feito e o que foi
 * acumulado, nunca rapidez, ausência de erro, prazo ou dias seguidos. Nada
 * aqui se perde com o tempo.
 *
 * Módulo puro: sem DOM e sem localStorage. Quem guarda é `descobertas.js`,
 * que passa para cá o contexto `{ atividades, marcas, figurinhas }`.
 */

export const LABIRINTO = 'meu-primeiro-labirinto';
export const PASSEIO = 'passeio-na-cidade';
export const VALE = 'vale-dos-dinos';

/** Quantas figurinhas comuns o álbum tem (FIGURINHAS em descobertas.js). */
export const TOTAL_FIGURINHAS = 18;

/** Datas guardadas para as conquistas de dias diferentes. */
const MAXIMO_DE_DIAS = 60;

/** As brincadeiras da etapa, com a figura do cartão na casa do Rael. */
export const ATIVIDADES_DESCOBERTAS = [
  { id: 'toque-na-figura', nome: 'Toque na Figura', figura: 'dinossauro', estreia: 'Primeiro toque', fa: 'Fã de figuras' },
  { id: 'encaixe-as-figuras', nome: 'Encaixe as Figuras', figura: 'foguete', estreia: 'Primeiro encaixe', fa: 'Fã de encaixar' },
  { id: 'palmas-nas-palavras', nome: 'Palmas nas Palavras', figura: 'banana', estreia: 'Primeiras palmas', fa: 'Fã de palmas' },
  { id: 'rimas-com-figuras', nome: 'Rimas com Figuras', figura: 'gato', estreia: 'Primeira rima', fa: 'Fã de rimas' },
  { id: 'comeca-com-o-mesmo-som', nome: 'Começa com o Mesmo Som', figura: 'abelha', estreia: 'Primeiro som', fa: 'Fã de sons' },
  { id: 'letras-para-explorar', nome: 'Letras para Explorar', figura: 'livro', estreia: 'Primeira letra', fa: 'Fã de letras' },
  { id: LABIRINTO, nome: 'Meu Primeiro Labirinto', figura: 'carro', estreia: null, fa: 'Fã de labirintos' },
  { id: 'chute-a-gol', nome: 'Chute a Gol', figura: 'bola', estreia: 'Primeiro gol', fa: 'Fã de futebol' },
  { id: 'corrida-do-rael', nome: 'Corrida do Rael', figura: 'carro', estreia: 'Primeira corrida', fa: 'Piloto experiente' },
  { id: 'grande-premio', nome: 'Grande Prêmio do Rael', figura: 'corrida/carro-de-corrida', estreia: 'Primeira bandeirada', fa: 'Campeão das pistas' },
  { id: 'corrida-3d', nome: 'Corrida 3D', figura: 'corrida/carro-de-corrida', estreia: 'Primeira corrida 3D', fa: 'Piloto 3D' },
  { id: PASSEIO, nome: 'Passeio na Cidade', figura: 'carro', estreia: 'Primeiro passeio', fa: 'Motorista da cidade' },
  { id: VALE, nome: 'Vale dos Dinos', figura: 'dinossauro', estreia: 'Primeira aventura', fa: 'Amigo dos dinos' },
];

export const PAGINAS = [
  { id: 'labirinto', nome: 'Labirinto', figura: '/figuras/carro.svg' },
  { id: 'cidade', nome: 'Cidade', figura: '/figuras/cidade/balao.svg' },
  { id: 'dinos', nome: 'Vale dos Dinos', figura: '/figuras/dinos/ovo-pintado.svg' },
  { id: 'brincadeiras', nome: 'Brincadeiras', figura: '/figuras/dinossauro.svg' },
  { id: 'geral', nome: 'Geral', figura: '/figuras/sol.svg' },
];

const numero = valor => Math.max(0, Math.floor(Number(valor) || 0));
const rodadas = (contexto, atividade) => numero(contexto.atividades?.[atividade]?.rodadas);
const labirinto = contexto => contexto.marcas?.[LABIRINTO] || {};
const usou = (contexto, obstaculo) => numero(labirinto(contexto).usou?.[obstaculo]);
const mapasDistintos = (contexto, nivel) => Object.keys(labirinto(contexto).mapas || {})
  .filter(id => id.startsWith(`rael-aventura-${nivel}-`)).length;

const CONQUISTAS_DO_LABIRINTO = [
  {
    id: 'lab-primeira-garagem', figura: 'casa.svg', nome: 'Primeira garagem', meta: 1,
    comoGanhar: 'Leve o carrinho até a garagem.',
    parabens: 'Você levou o carrinho até a garagem!',
    medir: contexto => rodadas(contexto, LABIRINTO),
  },
  {
    id: 'lab-sinal-verde', figura: 'labirinto/semaforo-verde.svg', nome: 'Sinal verde', meta: 1,
    comoGanhar: 'Espere o semáforo ficar verde e chegue à garagem.',
    parabens: 'Você esperou o sinal verde!',
    medir: contexto => usou(contexto, 'semaforo'),
  },
  {
    id: 'lab-ponte', figura: 'labirinto/ponte.svg', nome: 'Construtor de pontes', meta: 1,
    comoGanhar: 'Toque na alavanca para baixar a ponte e chegue à garagem.',
    parabens: 'Você baixou a ponte com a alavanca!',
    medir: contexto => usou(contexto, 'ponte'),
  },
  {
    id: 'lab-chaveiro', figura: 'chave.svg', nome: 'Chaveiro', meta: 1,
    comoGanhar: 'Pegue a chave e abra o portão.',
    parabens: 'Você abriu o portão com a chave!',
    medir: contexto => usou(contexto, 'portao'),
  },
  {
    id: 'lab-desvio', figura: 'labirinto/obras.svg', nome: 'Desvio esperto', meta: 1,
    comoGanhar: 'Desvie das obras e chegue à garagem.',
    parabens: 'Você desviou das obras!',
    medir: contexto => usou(contexto, 'obras'),
  },
  {
    id: 'lab-mestre-transito', figura: 'labirinto/semaforo.svg', nome: 'Mestre do trânsito', meta: 4,
    comoGanhar: 'Passe pelo semáforo, pela ponte, pelo portão e pelas obras.',
    parabens: 'Você já conhece todos os obstáculos!',
    medir: contexto => ['semaforo', 'ponte', 'portao', 'obras'].filter(item => usou(contexto, item) > 0).length,
  },
  {
    id: 'lab-estrelas', figura: 'estrela.svg', nome: 'Caçador de estrelas', meta: 5,
    comoGanhar: 'Pegue a estrela no caminho, cinco vezes.',
    parabens: 'Você pegou cinco estrelas!',
    medir: contexto => numero(labirinto(contexto).estrelas),
  },
  {
    id: 'lab-explorar-10', figura: 'carro.svg', nome: 'Explorador', meta: 10,
    comoGanhar: 'Chegue à garagem nos dez mapas do nível fácil.',
    parabens: 'Você terminou todos os mapas do nível fácil!',
    medir: contexto => mapasDistintos(contexto, 'facil'),
  },
  {
    id: 'lab-planejar-10', figura: 'onibus.svg', nome: 'Planejador', meta: 10,
    comoGanhar: 'Chegue à garagem nos dez mapas do nível normal.',
    parabens: 'Você terminou todos os mapas do nível normal!',
    medir: contexto => mapasDistintos(contexto, 'normal'),
  },
  {
    id: 'lab-combinar-10', figura: 'caminhao.svg', nome: 'Grande combinador', meta: 10,
    comoGanhar: 'Chegue à garagem nos dez mapas do nível esperto.',
    parabens: 'Você terminou todos os mapas do nível esperto!',
    medir: contexto => mapasDistintos(contexto, 'esperto'),
  },
  {
    // Decisão a confirmar na validação (P15, item 3): a única que olha a dica.
    // Pedir dica nunca gera aviso sobre ela; se o Rael passar a evitar a dica,
    // basta apagar esta entrada.
    id: 'lab-eu-consigo', figura: 'foguete.svg', nome: 'Eu consigo!', meta: 3,
    comoGanhar: 'Tente chegar à garagem sem pedir ajuda, três vezes.',
    parabens: 'Você achou o caminho sozinho!',
    medir: contexto => numero(labirinto(contexto).semDica),
  },
  {
    id: 'lab-viajante', figura: 'trem.svg', nome: 'Grande viajante', meta: 25,
    comoGanhar: 'Chegue à garagem vinte e cinco vezes.',
    parabens: 'Você já fez vinte e cinco viagens!',
    medir: contexto => rodadas(contexto, LABIRINTO),
  },
].map(conquista => ({ ...conquista, pagina: 'labirinto', atividade: LABIRINTO }));

const passeio = contexto => contexto.marcas?.[PASSEIO] || {};
const CASAS_DA_CIDADE = [1, 2, 3, 4, 5];
const VEICULOS_DA_CIDADE = ['bombeiros', 'policia', 'betoneira', 'tanque', 'ambulancia'];
const LOJAS_DA_CIDADE = ['bolo', 'pizzaria', 'padaria', 'frutas'];
/** Figuras das vagas do estádio (P20, carro da família). */
const VAGAS_COM_FIGURA = ['circulo', 'triangulo', 'quadrado', 'estrela', 'coracao'];
/** Marcos que o helicóptero fotografa (P20, Fase E): os tipos de `MARCOS` do Passeio. */
const MARCOS_DA_CIDADE = ['cataVento', 'guindaste', 'torreDoRelogio', 'rodaGigante', 'caixaDaguaAlta', 'torreDeControle', 'farol'];
const listaUnica = (lista, permitidos) => (
  Array.isArray(lista)
    ? [...new Set(lista.filter(item => permitidos.includes(item)))]
    : []
);

/** Conquistas do Passeio na Cidade (P17 + P18): somas e conjuntos, nada de tempo ou acerto. */
const CONQUISTAS_DA_CIDADE = [
  {
    id: 'cidade-baloes', figura: 'cidade/balao.svg', nome: 'Pegador de balões', meta: 10,
    comoGanhar: 'Pegue dez balões nos passeios pela cidade.',
    parabens: 'Você já pegou dez balões!',
    medir: contexto => numero(passeio(contexto).baloes),
  },
  {
    id: 'cidade-carteiro', figura: 'casa.svg', nome: 'Carteiro da cidade', meta: 5,
    comoGanhar: 'Visite as cinco casas numeradas da cidade.',
    parabens: 'Você já visitou as cinco casas da cidade!',
    medir: contexto => listaUnica(passeio(contexto).casas, CASAS_DA_CIDADE).length,
  },
  {
    id: 'cidade-ponte', figura: 'labirinto/ponte.svg', nome: 'Abre-ponte', meta: 1,
    comoGanhar: 'Baixe a ponte com a alavanca e leve o carrinho até a garagem.',
    parabens: 'Você baixou a ponte da cidade!',
    medir: contexto => numero(passeio(contexto).ponte),
  },
  {
    id: 'cidade-chave', figura: 'chave.svg', nome: 'Chave do parque', meta: 1,
    comoGanhar: 'Ache a chave, abra o portão do parque e leve o carrinho até a garagem.',
    parabens: 'Você abriu o portão do parque com a chave!',
    medir: contexto => numero(passeio(contexto).portao),
  },
  {
    id: 'cidade-dino', figura: 'dinossauro.svg', nome: 'Amigo do dino', meta: 5,
    comoGanhar: 'Brinque com o dino no parque cinco vezes.',
    parabens: 'Você já brincou com o dino cinco vezes!',
    medir: contexto => Math.max(numero(passeio(contexto).dinoBrincadeiras), numero(passeio(contexto).pulos)),
  },
  {
    id: 'cidade-bombeiro', figura: 'cidade/caminhao-de-bombeiros.svg', nome: 'Bombeiro herói', meta: 3,
    comoGanhar: 'Apague três incêndios com o caminhão de bombeiros.',
    parabens: 'Você apagou três incêndios pela cidade!',
    medir: contexto => numero(passeio(contexto).incendios),
  },
  {
    id: 'cidade-policia', figura: 'cidade/carro-de-policia.svg', nome: 'Polícia da cidade', meta: 3,
    comoGanhar: 'Pegue o guaxinim três vezes com o carro da polícia.',
    parabens: 'Você recuperou o bolo três vezes!',
    medir: contexto => numero(passeio(contexto).bandidos),
  },
  {
    id: 'cidade-construtor', figura: 'cidade/obra.svg', nome: 'Construtor', meta: 3,
    comoGanhar: 'Deixe três prédios prontos com a betoneira.',
    parabens: 'Você construiu três prédios na cidade!',
    medir: contexto => numero(passeio(contexto).obras),
  },
  {
    id: 'cidade-abastecedor', figura: 'cidade/bomba-de-combustivel.svg', nome: 'Abastecedor', meta: 3,
    comoGanhar: 'Abasteça três carros parados com o caminhão-tanque.',
    parabens: 'Você abasteceu três carros na rua!',
    medir: contexto => numero(passeio(contexto).abastecidos),
  },
  {
    id: 'cidade-frota', figura: 'caminhao.svg', nome: 'Motorista de tudo', meta: 5,
    comoGanhar: 'Faça um plantão com bombeiros, polícia, betoneira, caminhão-tanque e ambulância.',
    parabens: 'Você já dirigiu todos os veículos de trabalho!',
    medir: contexto => listaUnica(passeio(contexto).veiculos, VEICULOS_DA_CIDADE).length,
  },
  {
    id: 'cidade-fregues', figura: 'pizza.svg', nome: 'Freguês', meta: 4,
    comoGanhar: 'Visite a loja de bolo, a pizzaria, a padaria e a loja de frutas.',
    parabens: 'Você já visitou todas as quatro lojas da cidade!',
    medir: contexto => listaUnica(passeio(contexto).lojas, LOJAS_DA_CIDADE).length,
  },
  {
    id: 'cidade-entregador', figura: 'bolo.svg', nome: 'Entregador', meta: 5,
    comoGanhar: 'Faça cinco entregas das lojas até as casas da cidade.',
    parabens: 'Você já fez cinco entregas pela cidade!',
    medir: contexto => numero(passeio(contexto).entregas),
  },
  {
    id: 'cidade-motorista-bichos', figura: 'coelho.svg', nome: 'Motorista dos bichos', meta: 5,
    comoGanhar: 'Leve cinco bichinhos do ponto de ônibus até a loja.',
    parabens: 'Você já deu carona para cinco bichinhos!',
    medir: contexto => numero(passeio(contexto).passageiros),
  },
  {
    id: 'cidade-estrelas', figura: 'estrela.svg', nome: 'Caçador de estrelas', meta: 20,
    comoGanhar: 'Pegue vinte estrelas pelas ruas da cidade.',
    parabens: 'Você já juntou vinte estrelas na cidade!',
    medir: contexto => numero(passeio(contexto).estrelas),
  },
  {
    id: 'cidade-lava', figura: 'carro.svg', nome: 'Carro brilhando', meta: 3,
    comoGanhar: 'Lave o carrinho e deixe ele brilhando três vezes.',
    parabens: 'Seu carrinho já ficou brilhando três vezes!',
    medir: contexto => numero(passeio(contexto).lavagens),
  },
  {
    id: 'cidade-lanche', figura: 'maca.svg', nome: 'Barriga cheia', meta: 3,
    comoGanhar: 'Dê o lanche completo para o dino três vezes.',
    parabens: 'O dino já lanchou três vezes com você!',
    medir: contexto => numero(passeio(contexto).lanches),
  },
  {
    id: 'cidade-esconde', figura: 'dinossauro.svg', nome: 'Achei o dino', meta: 5,
    comoGanhar: 'Ache o dino escondido no parque cinco vezes.',
    parabens: 'Você achou o dino cinco vezes!',
    medir: contexto => numero(passeio(contexto).esconde),
  },
  {
    id: 'cidade-ninho', figura: 'ovo.svg', nome: 'Ninho cheio', meta: 3,
    comoGanhar: 'Guarde todos os ovos no ninho certo três vezes.',
    parabens: 'Os filhotes já nasceram três vezes com você!',
    medir: contexto => numero(passeio(contexto).ninhos),
  },
  {
    id: 'cidade-maestro', figura: 'cidade/nota-musical.svg', nome: 'Maestro', meta: 3,
    comoGanhar: 'Complete a brincadeira de música do dino três vezes.',
    parabens: 'Você já tocou três músicas inteiras com o dino!',
    medir: contexto => numero(passeio(contexto).musicas),
  },
  {
    id: 'cidade-socorrista', figura: 'cidade/ambulancia.svg', nome: 'Socorrista', meta: 3,
    comoGanhar: 'Leve três pacientes da ambulância até o hospital.',
    parabens: 'Você já levou três pacientes ao hospital!',
    medir: contexto => numero(passeio(contexto).pacientes),
  },
  {
    id: 'cidade-doutor', figura: 'cidade/curativo.svg', nome: 'Ajudante do doutor', meta: 3,
    comoGanhar: 'Ajude o doutor a cuidar de três pacientes.',
    parabens: 'Você já ajudou o doutor três vezes!',
    medir: contexto => numero(passeio(contexto).consultas),
  },
].map(conquista => ({ ...conquista, pagina: 'cidade', atividade: PASSEIO }));

const vale = contexto => contexto.marcas?.[VALE] || {};

/** Conquistas do Vale dos Dinos (P21, Etapa 5B): o que ele já juntou no vale, sem conta de tempo nem de erro. */
const CONQUISTAS_DOS_DINOS = [
  {
    id: 'dinos-estrelas-10', figura: 'estrela.svg', nome: 'Dez estrelinhas', meta: 10,
    comoGanhar: 'Pegue dez estrelinhas no Vale dos Dinos.',
    parabens: 'Você já pegou dez estrelinhas no vale!',
    medir: contexto => numero(vale(contexto).estrelas),
  },
  {
    id: 'dinos-estrelas-60', figura: 'dinos/ceu-de-estrelas.svg', nome: 'Céu cheio de estrelas', meta: 60,
    comoGanhar: 'Pegue todas as sessenta estrelinhas do Vale dos Dinos.',
    parabens: 'Você pegou todas as estrelinhas do vale!',
    medir: contexto => numero(vale(contexto).estrelas),
  },
  {
    id: 'dinos-filhotes', figura: 'dinos/filhote.svg', nome: 'Achei os filhotes', meta: 3,
    comoGanhar: 'Ache os três filhotes escondidos atrás das pedras.',
    parabens: 'Você achou os três filhotes escondidos!',
    medir: contexto => numero(vale(contexto).filhotes),
  },
  {
    id: 'dinos-esqueleto', figura: 'dinos/esqueleto.svg', nome: 'Esqueleto gigante', meta: 1,
    comoGanhar: 'Junte os ossos e monte o esqueleto gigante.',
    parabens: 'Você montou o esqueleto gigante!',
    medir: contexto => numero(vale(contexto).esqueleto),
  },
  {
    id: 'dinos-argolas', figura: 'dinos/argola.svg', nome: 'Voo das argolas', meta: 5,
    comoGanhar: 'Voe por dentro das cinco argolas com o Pteranodonte.',
    parabens: 'Você passou por dentro das cinco argolas!',
    medir: contexto => numero(vale(contexto).argolas),
  },
  {
    id: 'dinos-festa', figura: 'dinos/festa.svg', nome: 'Festa das estrelas', meta: 1,
    comoGanhar: 'Dance com todos os amigos na festa do ninho.',
    parabens: 'Você fez a festa das estrelas com os dinos!',
    medir: contexto => numero(vale(contexto).festa),
  },
].map(conquista => ({ ...conquista, pagina: 'dinos', atividade: VALE }));

const CONQUISTAS_DAS_BRINCADEIRAS = ATIVIDADES_DESCOBERTAS.flatMap(atividade => [
  atividade.estreia && {
    id: `${atividade.id}-estreia`, figura: `${atividade.figura}.svg`, nome: atividade.estreia, meta: 1,
    comoGanhar: `Brinque de ${atividade.nome} até o fim.`,
    parabens: `Você brincou de ${atividade.nome}!`,
    medir: contexto => rodadas(contexto, atividade.id),
  },
  {
    id: `${atividade.id}-fa`, figura: `${atividade.figura}.svg`, nome: atividade.fa, meta: 10,
    comoGanhar: `Brinque de ${atividade.nome} dez vezes.`,
    parabens: `Você já brincou dez vezes de ${atividade.nome}!`,
    medir: contexto => rodadas(contexto, atividade.id),
  },
].filter(Boolean).map(conquista => ({ ...conquista, pagina: 'brincadeiras', atividade: atividade.id })));

const CONQUISTAS_GERAIS = [
  {
    id: 'geral-todas', figura: 'ilha.svg', nome: 'Explorador de brincadeiras', meta: ATIVIDADES_DESCOBERTAS.length,
    comoGanhar: 'Brinque de todas as brincadeiras pelo menos uma vez.',
    parabens: 'Você já brincou de todas as brincadeiras!',
    medir: contexto => ATIVIDADES_DESCOBERTAS.filter(atividade => rodadas(contexto, atividade.id) > 0).length,
  },
  {
    id: 'geral-dias-5', figura: 'sol.svg', nome: 'Visitas animadas', meta: 5,
    comoGanhar: 'Venha brincar em cinco dias diferentes.',
    parabens: 'Você já brincou em cinco dias diferentes!',
    medir: contexto => diasDiferentes(contexto),
  },
  {
    id: 'geral-dias-15', figura: 'lua.svg', nome: 'Amigo das descobertas', meta: 15,
    comoGanhar: 'Venha brincar em quinze dias diferentes.',
    parabens: 'Você já brincou em quinze dias diferentes!',
    medir: contexto => diasDiferentes(contexto),
  },
  {
    id: 'geral-album', figura: 'bolo.svg', nome: 'Álbum cheio', meta: TOTAL_FIGURINHAS,
    comoGanhar: 'Junte todas as figurinhas do álbum.',
    parabens: 'Você juntou todas as figurinhas!',
    medir: contexto => new Set(contexto.figurinhas || []).size,
  },
].map(conquista => ({ ...conquista, pagina: 'geral', atividade: null }));

function diasDiferentes(contexto) {
  const dias = contexto.marcas?.geral?.dias;
  return Array.isArray(dias) ? new Set(dias).size : 0;
}

/** O catálogo inteiro, na ordem em que aparece no álbum. */
export const CONQUISTAS = [
  ...CONQUISTAS_DO_LABIRINTO, ...CONQUISTAS_DA_CIDADE, ...CONQUISTAS_DOS_DINOS, ...CONQUISTAS_DAS_BRINCADEIRAS, ...CONQUISTAS_GERAIS,
]
  .map(conquista => Object.freeze({ ...conquista, figura: `/figuras/${conquista.figura}` }));

/** Data local no formato AAAA-MM-DD: "dia diferente" é o dia do aparelho, não o de Greenwich. */
export function diaLocal(data = new Date()) {
  const dois = valor => String(valor).padStart(2, '0');
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

/** Marcas salvas passam por aqui ao serem lidas: só objetos, sem nada que quebre as contas. */
export function limparMarcas(marcas) {
  return marcas && typeof marcas === 'object' && !Array.isArray(marcas) ? marcas : {};
}

function acumularLabirinto(anterior = {}, feitos = {}) {
  const marcas = {
    mapas: { ...(anterior.mapas && typeof anterior.mapas === 'object' ? anterior.mapas : {}) },
    estrelas: numero(anterior.estrelas),
    semDica: numero(anterior.semDica),
    usou: { ...(anterior.usou && typeof anterior.usou === 'object' ? anterior.usou : {}) },
  };
  if (feitos.estrela) marcas.estrelas += 1;
  // O modo clássico conta nas rodadas e na estrela; o resto é do modo aventura.
  if (!feitos.aventura) return marcas;

  if (typeof feitos.mapaId === 'string' && feitos.mapaId) {
    marcas.mapas[feitos.mapaId] = numero(marcas.mapas[feitos.mapaId]) + 1;
  }
  ['semaforo', 'ponte', 'portao', 'obras'].forEach(obstaculo => {
    if (feitos[obstaculo]) marcas.usou[obstaculo] = numero(marcas.usou[obstaculo]) + 1;
  });
  if (numero(feitos.dicas) === 0 && ['normal', 'esperto'].includes(feitos.nivel)) marcas.semDica += 1;
  return marcas;
}

/**
 * Passeio na Cidade: soma contadores, une conjuntos (casas, veículos, lojas) sem repetir
 * e é compatível com marcas antigas do P17.
 */
function acumularPasseio(anterior = {}, feitos = {}) {
  const casas = listaUnica([...(Array.isArray(anterior.casas) ? anterior.casas : []), ...(Array.isArray(feitos.casas) ? feitos.casas : [])], CASAS_DA_CIDADE)
    .sort((a, b) => a - b);
  const veiculos = listaUnica(
    [...(Array.isArray(anterior.veiculos) ? anterior.veiculos : []), ...(Array.isArray(feitos.veiculos) ? feitos.veiculos : [])],
    VEICULOS_DA_CIDADE,
  );
  const lojas = listaUnica(
    [...(Array.isArray(anterior.lojas) ? anterior.lojas : []), ...(Array.isArray(feitos.lojas) ? feitos.lojas : [])],
    LOJAS_DA_CIDADE,
  );
  const pulosAntes = numero(anterior.pulos);
  const pulos = pulosAntes + (feitos.pulos ? 1 : 0);
  const dinoAntes = Math.max(numero(anterior.dinoBrincadeiras), pulosAntes);
  const incDino = feitos.dinoBrincadeiras !== undefined
    ? numero(feitos.dinoBrincadeiras)
    : (feitos.pulos ? 1 : 0);
  const dinoBrincadeiras = Math.max(dinoAntes + incDino, pulos);

  return {
    baloes: numero(anterior.baloes) + numero(feitos.baloes),
    casas,
    ponte: numero(anterior.ponte) + (feitos.ponte ? 1 : 0),
    portao: numero(anterior.portao) + (feitos.portao ? 1 : 0),
    pulos,
    incendios: numero(anterior.incendios) + numero(feitos.incendios),
    bandidos: numero(anterior.bandidos) + numero(feitos.bandidos),
    obras: numero(anterior.obras) + numero(feitos.obras),
    buracos: numero(anterior.buracos) + numero(feitos.buracos),
    abastecidos: numero(anterior.abastecidos) + numero(feitos.abastecidos),
    veiculos,
    lojas,
    entregas: numero(anterior.entregas) + numero(feitos.entregas),
    passageiros: numero(anterior.passageiros) + numero(feitos.passageiros),
    estrelas: numero(anterior.estrelas) + numero(feitos.estrelas),
    lavagens: numero(anterior.lavagens) + numero(feitos.lavagens),
    dinoBrincadeiras,
    lanches: numero(anterior.lanches) + numero(feitos.lanches),
    esconde: numero(anterior.esconde) + numero(feitos.esconde),
    ninhos: numero(anterior.ninhos) + numero(feitos.ninhos),
    musicas: numero(anterior.musicas) + numero(feitos.musicas),
    pacientes: numero(anterior.pacientes) + numero(feitos.pacientes),
    consultas: numero(anterior.consultas) + numero(feitos.consultas),
    // P20, Dia da família: guardados desde já para as conquistas da Fase F.
    tanquesCheios: numero(anterior.tanquesCheios) + numero(feitos.tanquesCheios),
    sacolas: numero(anterior.sacolas) + numero(feitos.sacolas),
    vagas: listaUnica(
      [...(Array.isArray(anterior.vagas) ? anterior.vagas : []), ...(Array.isArray(feitos.vagas) ? feitos.vagas : [])],
      VAGAS_COM_FIGURA,
    ),
    amiguinhos: numero(anterior.amiguinhos) + numero(feitos.amiguinhos),
    vovo: numero(anterior.vovo) + numero(feitos.vovo),
    sorvetes: numero(anterior.sorvetes) + numero(feitos.sorvetes),
    // P20, helicóptero: também para as conquistas da Fase F (e as fotos, para o álbum).
    resgates: numero(anterior.resgates) + numero(feitos.resgates),
    incendiosDoAlto: numero(anterior.incendiosDoAlto) + numero(feitos.incendiosDoAlto),
    entregasNoAr: numero(anterior.entregasNoAr) + numero(feitos.entregasNoAr),
    holofotes: numero(anterior.holofotes) + numero(feitos.holofotes),
    argolas: numero(anterior.argolas) + numero(feitos.argolas),
    fotos: listaUnica(
      [...(Array.isArray(anterior.fotos) ? anterior.fotos : []), ...(Array.isArray(feitos.fotos) ? feitos.fotos : [])],
      MARCOS_DA_CIDADE,
    ),
  };
}

/**
 * Vale dos Dinos: os feitos são um retrato do que já está feito no vale, não o que foi feito agora. Vale o maior: recomeçar
 * ou perder o jogo salvo não tira nada do álbum.
 */
function acumularVale(anterior = {}, feitos = {}) {
  return Object.fromEntries(['estrelas', 'filhotes', 'esqueleto', 'argolas', 'festa']
    .map(nome => [nome, Math.max(numero(anterior[nome]), numero(feitos[nome]))]));
}

/**
 * Soma os feitos de uma rodada às marcas e devolve marcas novas (não altera
 * as que vieram). Toda rodada marca o dia; o labirinto guarda também mapas,
 * estrelas, obstáculos e mapas sem dica; o Passeio na Cidade, balões, casas,
 * ponte, portão e pulos do dino.
 */
export function acumularFeitos(atividade, marcasRecebidas, feitos = {}, agora = new Date()) {
  const marcas = { ...limparMarcas(marcasRecebidas) };
  const diasAntes = Array.isArray(marcas.geral?.dias) ? marcas.geral.dias.filter(dia => typeof dia === 'string') : [];
  const dias = [...new Set([...diasAntes, diaLocal(agora)])].slice(-MAXIMO_DE_DIAS);
  marcas.geral = { ...(marcas.geral || {}), dias };
  if (atividade === LABIRINTO) marcas[LABIRINTO] = acumularLabirinto(marcas[LABIRINTO], feitos || {});
  if (atividade === PASSEIO) {
    const anterior = marcas[PASSEIO] && typeof marcas[PASSEIO] === 'object' ? marcas[PASSEIO] : {};
    marcas[PASSEIO] = acumularPasseio(anterior, feitos || {});
  }
  if (atividade === VALE) marcas[VALE] = acumularVale(marcas[VALE] && typeof marcas[VALE] === 'object' ? marcas[VALE] : {}, feitos || {});
  return marcas;
}

/** Quanto falta, limitado à meta: 7 de 10 continua 10 de 10 depois de passar. */
export function progressoDe(conquista, contexto) {
  return Math.min(conquista.meta, numero(conquista.medir(contexto)));
}

/** As conquistas que o contexto já alcança e ainda não estão em `ganhas`, na ordem do catálogo. */
export function avaliarConquistas(contexto, ganhas = {}) {
  return CONQUISTAS.filter(conquista => !ganhas[conquista.id] && progressoDe(conquista, contexto) >= conquista.meta);
}

/** O que a tela precisa de uma conquista: dados do catálogo, progresso e data. */
export function resumirConquista(conquista, contexto, ganhas = {}) {
  const ganhaEm = typeof ganhas[conquista.id] === 'string' ? ganhas[conquista.id] : null;
  const { medir, ...dados } = conquista;
  return { ...dados, progresso: ganhaEm ? conquista.meta : progressoDe(conquista, contexto), ganha: Boolean(ganhaEm), ganhaEm };
}
