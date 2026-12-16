/**
 * veiculos.js — catálogo puro dos veículos do Passeio na Cidade, dimensões de parada,
 * falas do Apêndice A.1 e helpers puros de persistência.
 *
 * Módulo puro: não importa three, não toca no DOM e não acessa localStorage diretamente.
 */

export const CHAVE_VEICULO_SALVO = 'passeio-na-cidade:veiculo';
export const CHAVE_COR_DA_FAMILIA = 'passeio-na-cidade:cor-da-familia';

/**
 * Cores do Carro da família (P20, D1): o Rael escolhe no convite, depois do cartão do carro.
 * `fala` é o que a voz diz ao escolher; `miniatura` é o cartão do convite nessa cor.
 */
export const CORES_DA_FAMILIA = Object.freeze([
  Object.freeze({ id: 'vermelho', nome: 'Vermelho', fala: 'Vermelho!', cor: 0xd8262f, css: '#d8262f' }),
  Object.freeze({ id: 'prata', nome: 'Prata', fala: 'Prata!', cor: 0xb9c2cc, css: '#b9c2cc' }),
  Object.freeze({ id: 'preto', nome: 'Preto', fala: 'Preto!', cor: 0x2a2e35, css: '#2a2e35' }),
  Object.freeze({ id: 'branco', nome: 'Branco', fala: 'Branco!', cor: 0xf3f5f8, css: '#f3f5f8' }),
  Object.freeze({ id: 'azul', nome: 'Azul-marinho', fala: 'Azul-marinho!', cor: 0x1f3a7a, css: '#1f3a7a' }),
].map(c => Object.freeze({ ...c, miniatura: `/figuras/cidade/veiculos/familia-${c.id}.png` })));

const COR_DA_FAMILIA_POR_ID = new Map(CORES_DA_FAMILIA.map(c => [c.id, c]));

export const VEICULOS = Object.freeze([
  Object.freeze({
    id: 'carro',
    nome: 'Carrinho azul',
    icone: '🚗',
    miniatura: '/figuras/cidade/veiculos/carro.png',
    som: 'buzina',
    sirene: false,
    frente: 1.56,
    traseira: 1.56,
    trabalho: false,
    missoes: Object.freeze(['passeio']),
  }),
  Object.freeze({
    id: 'bombeiros',
    nome: 'Caminhão de bombeiros',
    icone: '🚒',
    miniatura: '/figuras/cidade/veiculos/bombeiros.png',
    som: 'sireneBombeiros',
    sirene: true,
    frente: 2.48,
    traseira: 2.43,
    trabalho: true,
    missoes: Object.freeze(['incendio']),
  }),
  Object.freeze({
    id: 'policia',
    nome: 'Carro da polícia',
    icone: '🚓',
    miniatura: '/figuras/cidade/veiculos/policia.png',
    som: 'sirenePolicia',
    sirene: true,
    frente: 1.56,
    traseira: 1.56,
    trabalho: true,
    missoes: Object.freeze(['bandido']),
  }),
  Object.freeze({
    id: 'betoneira',
    nome: 'Betoneira',
    icone: '🚛',
    miniatura: '/figuras/cidade/veiculos/betoneira.png',
    som: 'buzinaGrossa',
    sirene: false,
    frente: 2.48,
    traseira: 3.09,
    trabalho: true,
    missoes: Object.freeze(['obra', 'buraco']),
  }),
  Object.freeze({
    id: 'tanque',
    nome: 'Caminhão-tanque',
    icone: '⛽',
    miniatura: '/figuras/cidade/veiculos/tanque.png',
    som: 'buzinaGrossa',
    sirene: false,
    frente: 2.48,
    traseira: 2.10,
    trabalho: true,
    missoes: Object.freeze(['combustivel']),
  }),
  Object.freeze({
    id: 'ambulancia',
    nome: 'Ambulância',
    icone: '🚑',
    miniatura: '/figuras/cidade/veiculos/ambulancia.png',
    som: 'sireneAmbulancia',
    sirene: true,
    frente: 2.53,
    traseira: 2.57,
    trabalho: true,
    missoes: Object.freeze(['socorro']),
  }),
  // P20, D1: carro de passeio de verdade (hatch de 5 portas), com cor à escolha. Faz o “Dia da
  // família” (posto, mercado, escola, vovó, sorveteria…) e só existe na direção livre, porque
  // os lugares dele ficam nos bairros da Cidade Grande.
  Object.freeze({
    id: 'familia',
    nome: 'Carro da família',
    icone: '🚙',
    miniatura: '/figuras/cidade/veiculos/familia-vermelho.png',
    som: 'buzina',
    sirene: false,
    frente: 1.86,
    traseira: 1.86,
    trabalho: false,
    soLivre: true,
    missoes: Object.freeze(['familia']),
  }),
  // P20, Fase E: helicóptero de resgate vermelho e branco, com altura automática (helicoptero.js).
  // Faz o plantão do helicóptero (resgate no telhado, balde no incêndio, entregas…) e só existe
  // na direção livre (Cidade Grande), porque os helipontos e as missões ficam nos bairros.
  Object.freeze({
    id: 'helicoptero',
    nome: 'Helicóptero de resgate',
    icone: '🚁',
    miniatura: '/figuras/cidade/veiculos/helicoptero.png',
    som: 'buzina',
    sirene: false,
    frente: 2.9,
    traseira: 3.6,
    trabalho: true,
    soLivre: true,
    voa: true,
    missoes: Object.freeze(['helicoptero']),
  }),
]);

const POR_ID = new Map(VEICULOS.map(v => [v.id, v]));

export const FALAS_VEICULOS = Object.freeze({
  cartao: Object.freeze({
    carro: 'Carrinho azul! Bi-bi!',
    bombeiros: 'Caminhão de bombeiros! Uóóó, uóóó!',
    policia: 'Carro da polícia! Ui-ui-ui!',
    betoneira: 'Betoneira! Vamos construir!',
    tanque: 'Caminhão-tanque! Vamos abastecer!',
    ambulancia: 'Ambulância! Ni-nó, ni-nó!',
    familia: 'Carro da família! Escolha a cor!',
    helicoptero: 'Helicóptero de resgate! Vamos voar!',
  }),
  largada: Object.freeze({
    bombeiros: 'Plantão dos bombeiros! Vamos ajudar a cidade.',
    policia: 'Plantão da polícia! Vamos cuidar da cidade.',
    betoneira: 'Plantão da betoneira! Vamos construir.',
    tanque: 'Plantão do caminhão-tanque! Vamos abastecer.',
    ambulancia: 'Plantão da ambulância! Vamos cuidar de quem precisa.',
    familia: 'Dia da família! Vamos passear de carro.',
    helicoptero: 'Plantão do helicóptero! Aperta a seta para cima para decolar.',
  }),
  fimDoUltimoPedido: 'Plantão terminado! Vamos voltar para a garagem.',
  garagemPlantao: 'Que plantão! Você ajudou a cidade inteira!',
  fimDoDiaDaFamilia: 'Que dia! Agora leve o carro para a garagem!',
  garagemDaFamilia: 'Chegamos em casa! Que dia gostoso em família!',
  fimDoPlantaoNoAr: 'Plantão terminado! Vamos voltar para o heliporto do Aeroportinho.',
  heliportoNoFim: 'Pousou no heliporto! Que plantão lá no alto!',
});

export function ehVeiculoValido(id) {
  return Boolean(id && POR_ID.has(id));
}

export function obterVeiculo(id = 'carro') {
  return POR_ID.get(id) || VEICULOS[0];
}

/** Veículo com plantão de chamados (bombeiros, polícia, betoneira, tanque e ambulância). */
export function ehVeiculoDeTrabalho(id) {
  return Boolean(obterVeiculo(id).trabalho);
}

/** O veículo voa (o helicóptero): física de voo, helipontos e câmera alta em vez de ruas. */
export function ehVeiculoQueVoa(id) {
  return Boolean(obterVeiculo(id).voa);
}

/** Carro de passeio (o carrinho azul ou o carro da família): sem sirene nem plantão. */
export function ehCarroDePasseio(id) {
  return !ehVeiculoDeTrabalho(id);
}

/** O veículo pode ser escolhido com essa direção? O carro da família só anda na direção livre. */
export function veiculoDisponivel(id, direcao = 'livre') {
  if (!ehVeiculoValido(id)) return false;
  return !(obterVeiculo(id).soLivre && direcao !== 'livre');
}

/** Cor do carro da família pelo id (`vermelho`…); a primeira se não existir. */
export function obterCorDaFamilia(id) {
  return COR_DA_FAMILIA_POR_ID.get(id) || CORES_DA_FAMILIA[0];
}

export function ehCorDaFamiliaValida(id) {
  return Boolean(id && COR_DA_FAMILIA_POR_ID.has(id));
}

/** Lê a cor salva do carro da família (Storage), ou `vermelho`. */
export function lerCorDaFamilia(storage) {
  try {
    const salva = storage?.getItem?.(CHAVE_COR_DA_FAMILIA);
    return ehCorDaFamiliaValida(salva) ? salva : CORES_DA_FAMILIA[0].id;
  } catch {
    return CORES_DA_FAMILIA[0].id;
  }
}

/** Grava a cor do carro da família; falhas de armazenamento são ignoradas. */
export function salvarCorDaFamilia(id, storage) {
  const valida = ehCorDaFamiliaValida(id) ? id : CORES_DA_FAMILIA[0].id;
  try {
    storage?.setItem?.(CHAVE_COR_DA_FAMILIA, valida);
  } catch {
    /* erro de armazenamento não quebra o jogo */
  }
  return valida;
}

/** Miniatura do cartão: a do carro da família muda com a cor escolhida. */
export function miniaturaDoVeiculo(id, corDaFamilia = null) {
  const v = obterVeiculo(id);
  if (v.id === 'familia') return obterCorDaFamilia(corDaFamilia).miniatura;
  return v.miniatura;
}

const QUANTIDADE_POR_NIVEL = Object.freeze({ curto: 0, medio: 1, longo: 2 });

/**
 * Monta o plantão completo (lista de chamados + garagem no fim) de um veículo de trabalho.
 * Ponte e portão começam sempre abertos e sem balões soltos pela cidade.
 */
export function montarPlantao(veiculo, nivel = 'curto', _sortear = Math.random) {
  const id = obterVeiculo(veiculo).id;
  if (nivel === 'livre') {
    return {
      nivel: 'livre',
      missoes: [],
      baloesVisiveis: [],
      ponteBaixa: true,
      portaoAberto: true,
    };
  }
  const idx = QUANTIDADE_POR_NIVEL[nivel] ?? 0;
  let missoes = [];
  if (id === 'bombeiros') {
    const n = [2, 3, 4][idx];
    missoes = Array.from({ length: n }, () => ({ tipo: 'incendio' }));
  } else if (id === 'policia') {
    const n = [1, 2, 3][idx];
    missoes = Array.from({ length: n }, () => ({ tipo: 'bandido' }));
  } else if (id === 'betoneira') {
    const ordem = ['obra', 'buraco', 'obra', 'buraco'];
    const n = [2, 3, 4][idx];
    missoes = ordem.slice(0, n).map(tipo => ({ tipo }));
  } else if (id === 'tanque') {
    const n = [2, 3, 4][idx];
    missoes = Array.from({ length: n }, () => ({ tipo: 'combustivel' }));
  } else if (id === 'ambulancia') {
    const n = [2, 3, 4][idx];
    missoes = Array.from({ length: n }, () => ({ tipo: 'socorro' }));
  } else if (id === 'helicoptero') {
    // O plantão do helicóptero termina pousando no heliporto (não na garagem).
    return { nivel, missoes: [...montarChamadosDoHelicoptero(nivel, _sortear), { tipo: 'heliporto' }], baloesVisiveis: [], ponteBaixa: true, portaoAberto: true };
  }
  missoes.push({ tipo: 'garagem' });
  return {
    nivel,
    missoes,
    baloesVisiveis: [],
    ponteBaixa: true,
    portaoAberto: true,
  };
}

/** Chamados do plantão do helicóptero (Etapas E3 a E5). */
export const CHAMADOS_DO_HELICOPTERO = Object.freeze(['resgate', 'balde', 'entrega', 'holofote', 'argolas', 'foto']);

function montarChamadosDoHelicoptero(nivel, sortear = Math.random) {
  const n = [2, 3, 4][QUANTIDADE_POR_NIVEL[nivel] ?? 0];
  const tipos = [...CHAMADOS_DO_HELICOPTERO];
  for (let i = tipos.length - 1; i > 0; i -= 1) {
    const j = Math.floor(sortear() * (i + 1));
    [tipos[i], tipos[j]] = [tipos[j], tipos[i]];
  }
  return tipos.slice(0, n).map(tipo => ({ tipo }));
}

export function frenteDoVeiculo(id = 'carro') {
  return obterVeiculo(id).frente;
}

export function traseiraDoVeiculo(id = 'carro') {
  return obterVeiculo(id).traseira;
}

/** Lê o veículo salvo em um objeto compatível com Storage (sem depender de global). */
export function lerVeiculoSalvo(storage) {
  try {
    const salvo = storage?.getItem?.(CHAVE_VEICULO_SALVO);
    return ehVeiculoValido(salvo) ? salvo : 'carro';
  } catch {
    return 'carro';
  }
}

/** Grava o veículo escolhido em um objeto compatível com Storage; falhas são ignoradas. */
export function salvarVeiculo(id, storage) {
  const valido = ehVeiculoValido(id) ? id : 'carro';
  try {
    storage?.setItem?.(CHAVE_VEICULO_SALVO, valido);
  } catch {
    /* erro de armazenamento não quebra o jogo */
  }
  return valido;
}

/** Lê `?veiculo=` da barra de endereço (em produção também) e devolve o id se válido, ou `null`. */
export function veiculoDaBusca(busca) {
  if (!busca) return null;
  const id = new URLSearchParams(busca).get('veiculo');
  return ehVeiculoValido(id) ? id : null;
}
