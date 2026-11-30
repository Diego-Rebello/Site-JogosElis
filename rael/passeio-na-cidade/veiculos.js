/**
 * veiculos.js — catálogo puro dos veículos do Passeio na Cidade, dimensões de parada,
 * falas do Apêndice A.1 e helpers puros de persistência.
 *
 * Módulo puro: não importa three, não toca no DOM e não acessa localStorage diretamente.
 */

export const CHAVE_VEICULO_SALVO = 'passeio-na-cidade:veiculo';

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
    missoes: Object.freeze(['socorro']),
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
  }),
  largada: Object.freeze({
    bombeiros: 'Plantão dos bombeiros! Vamos ajudar a cidade.',
    policia: 'Plantão da polícia! Vamos cuidar da cidade.',
    betoneira: 'Plantão da betoneira! Vamos construir.',
    tanque: 'Plantão do caminhão-tanque! Vamos abastecer.',
    ambulancia: 'Plantão da ambulância! Vamos cuidar de quem precisa.',
  }),
  fimDoUltimoPedido: 'Plantão terminado! Vamos voltar para a garagem.',
  garagemPlantao: 'Que plantão! Você ajudou a cidade inteira!',
});

export function ehVeiculoValido(id) {
  return Boolean(id && POR_ID.has(id));
}

export function obterVeiculo(id = 'carro') {
  return POR_ID.get(id) || VEICULOS[0];
}

export function ehVeiculoDeTrabalho(id) {
  const v = obterVeiculo(id);
  return v.id !== 'carro';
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
