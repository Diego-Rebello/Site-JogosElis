// alem-fase4.js — regras puras da Fase 4 (“Buraco Azul”) do “Além da névoa”.
//
// Cobre:
// - N4A: contexto de mergulho no poço (parede, fundoMaximo no Passeio = 30 m, caverna)
// - N4B: cores que somem, lanterna automática abaixo de 8 m e anotações
// - N4C: caverna lateral (26 m), pergunta da estalactite e caminho de 6 luzes
// - N4D: filhote de baleia que nada até o Canto, a mãe que responde e o salto
// - N4E: filhote d’água fujão, 3.º farol (45°), concha presente e canto grave do leste

import { descobrir } from './caderno.js';
import { folhaDe } from './folhas.js';
import {
  ABERTURA_RECIFE, BURACO_AZUL, CAVERNA_AZUL, CORES_ABSORCAO, GRUPOS_LUZES_AZUL, GRUPOS_LUZES_PASSEIO,
  LUGARES_AZUL, POCO_AZUL, fatorCorNaProfundidade, raioLivreNoPoco,
} from './buraco-azul.js';
import {
  atualizarEstadoIlha, estadoDaIlha, marcarFeitoIlha, noAlcanceDoFarol, pistaDoPasso, tituloDoPasso,
} from './alem-ilhas.js';
import { promoverParaTresRumosSePronto } from './alem-fase5.js';
import { alturaDoTerreno, quadradoDe } from './mundo.js';
import { PECAS_DO_ACAMPAMENTO } from './travessia.js';

export const FALANTE_AGUA = Object.freeze({ nome: 'Dragão-d’água', figura: 'gota' });
const falanteDela = estado => ({ nome: estado?.dragao?.nome || 'Dragão', figura: 'dragao' });
const falanteDoFujaoAgua = estado => ({ nome: estado?.ilhaNova?.filhotes?.agua?.nome || 'Filhote d’água', figura: 'gota' });

export const ETAPAS_AZUL = Object.freeze([
  'mapa', 'amigo', 'cores', 'caverna', 'luzes', 'baleia', 'fujao', 'farol', 'canto', 'fim',
]);

export const FUNDO_MAXIMO_PASSEIO = 30;
export const RAIO_DO_E_AZUL = Object.freeze({
  amigo: 8,
  corais: 14,
  estalactite: 12,
  baleia: 60, // o Canto alcança o filhote até aqui (N4D)
  cantoGrave: 160,
  moita: 6,
  farol: 12,
  concha: 6,
});

export const FALAS_FASE4 = Object.freeze({
  amigo: 'Lá embaixo as cores somem, uma por uma. Quer ver? Leve a minha placa de corais.',
  correntezaMorna: 'Aqui a correnteza é morninha e segura a gente. Já é bem fundo!',
  dicasCor: Object.freeze({
    vermelho: Object.freeze([
      'Ainda vejo o vermelho bem forte! Desça um pouco mais fundo.',
      'Olhe a placa de corais enquanto desce: o vermelho vai ficando cinza perto dos 12 m.',
    ]),
    amarelo: Object.freeze([
      'O amarelo ainda está brilhando aqui. Tente descer mais um pouco.',
      'O amarelo começa a sumir depois do vermelho e do laranja, perto dos 28 m.',
    ]),
    verde: Object.freeze([
      'Ainda tem verde na placa! É preciso ir bem fundo para ele sumir.',
      'Desça perto dos 40 m para ver o verde ficar cinza.',
    ]),
    fundoDemais: Object.freeze([
      'Aqui essa cor já sumiu faz tempo. Suba devagar, até ela voltar um pouquinho.',
      'Está fundo demais para ver onde ela some. Suba um pouco e olhe a placa de novo.',
    ]),
    aventura: Object.freeze([
      'O vermelho ainda aparece aqui. Desça mais um pouco no poço!',
      'Continue descendo até perto de 12 m e aperte E quando o vermelho ficar cinza.',
    ]),
  }),
  corAnotada: nome => `Anotado! O ${nome.toLowerCase()} sumiu aqui.`,
  dicasEstalactite: Object.freeze([
    'Ela cresce com água pingando do teto. Debaixo d’água, dá para pingar?',
    'Pense bem: uma gota só cai do teto quando existe ar em volta.',
  ]),
  estalactiteCerta: 'Isso mesmo! Este lugar já foi uma caverna seca, muito tempo atrás.',
  lanternaApagada: 'Lanterna apagada! Agora procure as luzinhas na água.',
  lanternaAcesa: 'Lanterna acesa! As cores voltaram de perto.',
  luzesProntas: 'Você seguiu o caminho inteiro de luzinhas! Agora escute… tem um filhote lá em cima.',
  baleiaEncontrada: 'Ele entrou no anel e não acha a saída. A mãe está lá fora! Use o Canto.',
  baleiaLonge: 'O filhote de baleia não ouviu daqui. Chegue mais perto dele e cante de novo.',
  baleiaVeio: 'Ele vem até o som! Agora cante mais perto da saída, a oeste.',
  baleiaLivre: 'Ele achou a saída! A mãe está logo ali.',
  maeRespondeu: 'A mãe respondeu lá de fora, a oeste!',
  saltoBaleias: 'Que salto lindo! Mãe e filhote juntos de novo!',
  fujao: 'Surpresa! Eu segui você!',
  farolFrio: 'Este farol está tão frio… Sopra com a gente?',
  farolAceso: 'Olhe! A névoa está correndo para algum lugar…',
  cantoGrave: 'Essa primeira foi a baleia. Mas e a outra, tão grave? Isso não é baleia…',
  conchaGuardada: 'Esta concha brilha sozinha. Vou guardar.',
});

export function estadoAzul(estado) {
  return estadoDaIlha(estado, 'azul', 'amigo');
}

/** Contexto passado ao `passoDoVoo` quando ela está na folha 2 perto do Buraco Azul (N4A). */
export function contextoMergulhoAlem(estado) {
  const p = estado?.posicao;
  if (!p || folhaDe(p.x) !== 2) return {};
  const distPoco = Math.hypot(p.x - POCO_AZUL.x, p.z - POCO_AZUL.z);
  if (distPoco > 65) return {};
  return {
    parede: true,
    fundoMaximo: estado?.nivel === 'passeio' ? FUNDO_MAXIMO_PASSEIO : null,
    caverna: CAVERNA_AZUL,
    poco: {
      x: POCO_AZUL.x,
      z: POCO_AZUL.z,
      raio: POCO_AZUL.raio,
      fundoY: POCO_AZUL.fundoY,
      raioLivre: raioLivreNoPoco,
    },
  };
}

/** Define se a lanterna (Luz da lua submersa) está acesa agora. */
export function lanternaAcesaAzul(estado) {
  const p = estado?.posicao;
  if (!p || p.modo !== 'mergulho') return false;
  const prof = Math.max(0, -p.y);
  if (prof < 8) return false;
  const a = estadoAzul(estado);
  if (a.dados?.lanternaApagada === true) return false;
  return true;
}

/** Grupos de luzes usados conforme o nível (Passeio para na caverna a 26–28 m). */
export function gruposLuzesDoNivel(nivel = 'aventura') {
  return nivel === 'passeio' ? GRUPOS_LUZES_PASSEIO : GRUPOS_LUZES_AZUL;
}

/** Orientação inicial para olhar para o centro do poço ao recarregar no fundo (N4C). */
export function orientarNoFundoDoPoco(estado) {
  const p = estado?.posicao;
  if (!p || p.modo !== 'mergulho') return estado;
  const dist = Math.hypot(p.x - POCO_AZUL.x, p.z - POCO_AZUL.z);
  if (dist > POCO_AZUL.raio + 4 || p.y > -20) return estado;
  const dx = POCO_AZUL.x - p.x;
  const dz = POCO_AZUL.z - p.z;
  const direcao = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  return { ...estado, posicao: { ...p, direcao } };
}

/** O que fazer agora no Buraco Azul (o nível muda só o que se anota nas cores). */
export function pistaDaFase4(estado, nivel = 'aventura', { rumoEntre } = {}) {
  const a = estadoAzul(estado);
  const montar = (texto, alvo, figura = 'anel-de-coral') => pistaDoPasso({
    estado, titulo: tituloDoPasso('azul', a.etapa), texto, alvo, figura, rumoEntre, y: (alvo.y ?? 2) + 1.5,
  });
  switch (a.etapa) {
    case 'amigo':
      return montar('Fale com o dragão-d’água, no acampamento. Chegue perto dele e aperte E.', PECAS_DO_ACAMPAMENTO.amigoAgua, 'gota');
    case 'cores': {
      const cores = ['vermelho', 'amarelo', 'verde'];
      const anotadas = coresAnotadasAzul(estado);
      const falta = cores.filter(c => !Number.isFinite(anotadas[c]));
      if (nivel === 'passeio') {
        return montar('Mergulhe no poço azul: segure Shift e desça até 15 metros.', LUGARES_AZUL.poco, 'cores');
      }
      if (nivel === 'aventura') {
        return montar('Mergulhe no poço azul: segure Shift para descer. Quando o vermelho ficar cinza, aperte E.', LUGARES_AZUL.poco, 'cores');
      }
      return montar(`Mergulhe no poço azul: segure Shift para descer. Quando uma cor ficar cinza, aperte E para anotar. Falta: ${falta.join(', ')}.`, LUGARES_AZUL.poco, 'cores');
    }
    case 'caverna':
      return montar('Entre na caverna, na parede do poço. Lá dentro, chegue perto das pedras do teto e aperte E.', LUGARES_AZUL.caverna, 'estalactite');
    case 'luzes': {
      const grupos = gruposLuzesDoNivel(nivel);
      const n = Math.min(grupos.length - 1, a.dados?.luzAtual ?? 0);
      return montar(
        a.dados?.lanternaApagada
          ? `Siga as luzinhas na água, uma por uma. Você já achou ${n} de ${grupos.length}.`
          : 'Dentro do poço, aperte E para apagar a lanterna. Depois siga as luzinhas.',
        grupos[n], 'luzinhas',
      );
    }
    case 'baleia':
      // Primeiro ela acha o filhote; depois do 1.º Canto, a seta aponta a saída.
      return a.dados?.ultimoCanto
        ? montar('O filhote de baleia segue o seu Canto! Vá um pouco na frente dele, para a saída, e aperte E de novo.', LUGARES_AZUL.abertura, 'baleinha')
        : montar('Um filhote de baleia está preso dentro do anel. Chegue perto dele e aperte E para cantar.', lugarDoFilhoteDeBaleia(estado), 'baleinha');
    case 'fujao':
      return montar('Tem alguém escondido na moita que se mexe, perto do farol. Chegue perto e aperte E.', LUGARES_AZUL.moita, 'gota');
    case 'farol':
      return montar('Hora de acender o farol! Chegue perto dele e aperte E.', LUGARES_AZUL.farol, 'farol');
    case 'canto':
      return montar('Perto do farol, aperte E para usar o Canto mais uma vez. Depois escute.', LUGARES_AZUL.farol, 'baleia');
    default:
      return null;
  }
}

function descobrirEntrada(estado, id, eventos, x, z) {
  if (estado.caderno?.[id]) return estado;
  const r = descobrir(estado, id, {
    dia: Math.max(1, Math.floor(estado.relogio?.dia ?? 1)),
    quadrado: quadradoDe(x, z),
  });
  if (r.nova) {
    eventos.push({ tipo: 'descoberta', id, entrada: r.entrada });
    return r.estado;
  }
  return estado;
}

/** Conversa com o dragão-d’água no acampamento (ou no posto). */
export function conversarComAgua(estado) {
  const a = estadoAzul(estado);
  // No posto ele ajuda na etapa de agora, como o dragão-nuvem no Jardim.
  const texto = ['amigo', 'cores'].includes(a.etapa)
    ? FALAS_FASE4.amigo
    : pistaDaFase4(estado, estado?.nivel ?? 'aventura')?.texto ?? FALAS_FASE4.cantoGrave;
  const eventos = [{ tipo: 'falaIlha', falante: FALANTE_AGUA, texto, duracao: 7, chave: 'azul-amigo' }];
  if (a.etapa === 'amigo') {
    const proximo = atualizarEstadoIlha(estado, 'azul', { etapa: 'cores', dados: {} }, { etapaInicial: 'amigo', daVez: 'azul' });
    eventos.push({ tipo: 'salvar' });
    return { estado: proximo, eventos };
  }
  return { estado, eventos };
}

/** Cores já anotadas no Desafio. */
export function coresAnotadasAzul(estado) {
  const raw = estadoAzul(estado).dados?.anotacoes;
  return raw && typeof raw === 'object' ? { ...raw } : {};
}

/** Anota a profundidade inteira (m) de uma cor na etapa `cores`. */
export function anotarCorAzul(estado, corId, { tentativa = 0 } = {}) {
  const p = estado?.posicao ?? { x: POCO_AZUL.x, y: 0, z: POCO_AZUL.z };
  const prof = Math.max(0, Math.round(-p.y));
  const info = CORES_ABSORCAO.find(c => c.id === corId);
  if (!info) return { acertou: false, dica: '', pronto: false, estado, eventos: [] };

  const nivel = estado?.nivel ?? 'aventura';
  const a = estadoAzul(estado);
  // Só vale quando a cor já está quase cinza na placa (a mesma conta que pinta o HUD), e não muito abaixo disso:
  // o caderno guarda em que fundo ela sumiu.
  const aindaSeVe = fatorCorNaProfundidade(corId, -p.y) > 0.25;
  if (aindaSeVe || -p.y > info.someEm + 6) {
    const lista = aindaSeVe
      ? (nivel === 'aventura' ? FALAS_FASE4.dicasCor.aventura : FALAS_FASE4.dicasCor[corId] ?? FALAS_FASE4.dicasCor.aventura)
      : FALAS_FASE4.dicasCor.fundoDemais;
    const dica = lista[Math.abs(tentativa) % lista.length];
    return { acertou: false, dica, pronto: false, estado, eventos: [] };
  }

  const anotacoes = { ...coresAnotadasAzul(estado), [corId]: prof };
  let proximo = atualizarEstadoIlha(
    estado,
    'azul',
    { dados: { ...a.dados, anotacoes } },
    { etapaInicial: 'amigo', daVez: 'azul' },
  );
  proximo = marcarFeitoIlha(proximo, 'azul', corId, 'amigo');
  const eventos = [{ tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.corAnotada(info.nome), duracao: 5, chave: `azul-cor-${corId}` }];

  const concluiu = nivel === 'desafio'
    ? ['vermelho', 'amarelo', 'verde'].every(id => Number.isFinite(anotacoes[id]))
    : Boolean(anotacoes.vermelho);
  if (concluiu) {
    proximo = descobrirEntrada(proximo, 'cores-que-somem', eventos, p.x, p.z);
    proximo = atualizarEstadoIlha(proximo, 'azul', { etapa: 'caverna', dados: { anotacoes } }, { etapaInicial: 'amigo', daVez: 'azul' });
    eventos.push({ tipo: 'salvar' });
  }
  return { acertou: true, dica: '', pronto: concluiu, estado: proximo, eventos };
}

/** Responde à pergunta da estalactite dentro da caverna (N4C). */
export function responderEstalactite(estado, opcao, { tentativa = 0 } = {}) {
  if (opcao !== 'seco') {
    const dicas = FALAS_FASE4.dicasEstalactite;
    return {
      acertou: false,
      dica: dicas[Math.abs(tentativa) % dicas.length],
      estado,
      eventos: [],
    };
  }
  const p = estado?.posicao ?? LUGARES_AZUL.estalactites;
  const eventos = [{ tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.estalactiteCerta, duracao: 6, chave: 'azul-estalactite' }];
  let proximo = descobrirEntrada(estado, 'estalactite', eventos, p.x, p.z);
  proximo = marcarFeitoIlha(proximo, 'azul', 'estalactite', 'amigo');
  proximo = atualizarEstadoIlha(
    proximo,
    'azul',
    { etapa: 'luzes', dados: { ...estadoAzul(proximo).dados, luzAtual: 0, lanternaApagada: false, tempoSemLuz: 0 } },
    { etapaInicial: 'amigo', daVez: 'azul' },
  );
  eventos.push({ tipo: 'salvar' });
  return { acertou: true, dica: '', estado: proximo, eventos };
}

/** Alterna a lanterna na etapa `luzes` (N4C). */
export function alternarLanternaAzul(estado) {
  const a = estadoAzul(estado);
  const apagar = !a.dados?.lanternaApagada;
  const proximo = atualizarEstadoIlha(
    estado,
    'azul',
    { dados: { ...a.dados, lanternaApagada: apagar } },
    { etapaInicial: 'amigo', daVez: 'azul' },
  );
  const texto = apagar ? FALAS_FASE4.lanternaApagada : FALAS_FASE4.lanternaAcesa;
  return {
    estado: proximo,
    apagada: apagar,
    eventos: [{ tipo: 'falaIlha', falante: FALANTE_AGUA, texto, duracao: 5, chave: 'azul-lanterna' }],
  };
}

/** Onde o filhote de baleia está, pelo que está salvo (a cena o faz nadar em volta deste ponto). */
export function lugarDoFilhoteDeBaleia(estado) {
  const salvo = estadoAzul(estado).dados?.filhote;
  return Number.isFinite(salvo?.x) && Number.isFinite(salvo?.z) ? { x: salvo.x, z: salvo.z } : LUGARES_AZUL.filhoteBaleia;
}

const FUNDO_DA_BALEIA = -3.4; // mais raso que isto ela não entra (o aceite pede −3 m)
const RAIO_DA_VOLTA = 4.6;
const DESVIOS = [0, 0.35, 0.7, 1.1, 1.5, 2, 2.6];
/** Daqui para fora ela já ouve a mãe e sai sozinha: é a ponta de dentro da abertura do recife. */
const PORTAO = Object.freeze({ x: ABERTURA_RECIFE.x + 26, meiaLargura: 20 });

const voltaMenor = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const daParaNadar = (x, z) => alturaDoTerreno(x, z) <= FUNDO_DA_BALEIA;

/** Cria o estado transitório do filhote de baleia (N4D). `rumo` é o ângulo no plano x-z, com 0 para leste. */
export function criarFilhoteBaleia(estado) {
  const { x, z } = lugarDoFilhoteDeBaleia(estado);
  return {
    x,
    z,
    y: -0.35,
    rumo: Math.PI,
    /** Giro do modelo, que tem o nariz em +x. */
    get giro() { return -this.rumo; },
    centro: { x, z },
    lado: 1,
    cantoOuvido: null,
    melhorDist: Infinity,
    tempoPreso: 0,
    partindo: false,
    ultimoSalvo: { x, z },
    chegou: estadoAzul(estado).feitos.includes('salto'),
  };
}

/** Um passo nadando até `alvo`, virando aos poucos e contornando o raso. */
function nadarAte(b, alvo, velocidade, dt) {
  const quer = Math.atan2(alvo.z - b.z, alvo.x - b.x);
  const livre = r => [2.5, 5].every(d => daParaNadar(b.x + Math.cos(r) * d, b.z + Math.sin(r) * d));
  let rumo = quer;
  for (const g of DESVIOS) {
    const lado = [b.lado, -b.lado].find(l => livre(quer + g * l));
    if (lado !== undefined) {
      if (g > 0) b.lado = lado;
      rumo = quer + g * lado;
      break;
    }
  }
  b.rumo = voltaMenor(b.rumo + Math.max(-1.8 * dt, Math.min(1.8 * dt, voltaMenor(rumo - b.rumo))));
  const x = b.x + Math.cos(b.rumo) * velocidade * dt;
  const z = b.z + Math.sin(b.rumo) * velocidade * dt;
  if (daParaNadar(x, z)) {
    b.x = x;
    b.z = z;
  }
}

/** Dispara o Canto: até 60 m, o filhote vem até o som, e a mãe responde de fora (N4D). */
export function dispararCantoBaleia(estado, posCanto = estado?.posicao) {
  const p = posCanto ?? LUGARES_AZUL.filhoteBaleia;
  const a = estadoAzul(estado);
  const filhote = lugarDoFilhoteDeBaleia(estado);
  if (Math.hypot(p.x - filhote.x, p.z - filhote.z) > RAIO_DO_E_AZUL.baleia + RAIO_DA_VOLTA) {
    return {
      estado,
      ouviu: false,
      eventos: [{ tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.baleiaLonge, duracao: 5, chave: 'azul-baleia-longe' }],
    };
  }
  const eventos = [{ tipo: 'ondaCantoMae' }];
  if (!a.dados?.ultimoCanto) {
    eventos.push({ tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.maeRespondeu, duracao: 5, chave: 'azul-mae-canto', atraso: 1.6 });
  }
  return {
    estado: atualizarEstadoIlha(
      estado,
      'azul',
      { dados: { ...a.dados, ultimoCanto: { x: Number(p.x.toFixed(1)), z: Number(p.z.toFixed(1)), n: (a.dados?.ultimoCanto?.n ?? 0) + 1 } } },
      { etapaInicial: 'amigo', daVez: 'azul' },
    ),
    ouviu: true,
    eventos,
  };
}

/** Avança o filhote: ele dá voltas, vem até o Canto e, na abertura, sai sozinho até a mãe. Nunca encalha. */
export function atualizarBaleiaAzul(b, estado, dt = 0.016) {
  if (!b || b.chegou || estadoAzul(estado).etapa !== 'baleia') return { estado, eventos: [], chegou: false };
  const eventos = [];
  let proximo = estado;
  const guardar = (mais = {}) => {
    b.ultimoSalvo = { x: b.x, z: b.z };
    proximo = atualizarEstadoIlha(
      proximo,
      'azul',
      { dados: { ...estadoAzul(proximo).dados, filhote: { x: Number(b.x.toFixed(1)), z: Number(b.z.toFixed(1)) }, ...mais } },
      { etapaInicial: 'amigo', daVez: 'azul' },
    );
  };

  const canto = estadoAzul(estado).dados?.ultimoCanto;
  const chaveDoCanto = canto ? `${canto.n}:${canto.x}:${canto.z}` : null;
  if (!b.partindo && b.x <= PORTAO.x && Math.abs(b.z - ABERTURA_RECIFE.z) <= PORTAO.meiaLargura) {
    b.partindo = true;
    eventos.push({ tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.baleiaLivre, duracao: 5, chave: 'azul-baleia-livre' });
  }

  if (b.partindo) {
    nadarAte(b, { x: 1536, z: ABERTURA_RECIFE.z }, 6, dt);
  } else if (chaveDoCanto && chaveDoCanto !== b.cantoOuvido) {
    if (b.cantoAtual !== chaveDoCanto) {
      b.cantoAtual = chaveDoCanto;
      b.melhorDist = Infinity;
      b.tempoPreso = 0;
    }
    nadarAte(b, canto, 5, dt);
    const dist = Math.hypot(canto.x - b.x, canto.z - b.z);
    b.tempoPreso += dt;
    if (dist < b.melhorDist - 1) {
      b.melhorDist = dist;
      b.tempoPreso = 0;
    }
    // Chegou ao som, ou o recife não deixa chegar mais perto: fica dando voltas ali.
    if (dist <= 8 || b.tempoPreso > 5) {
      b.cantoOuvido = chaveDoCanto;
      b.centro = { x: b.x, z: b.z };
      const primeiraVez = !estadoAzul(proximo).dados?.veio;
      guardar({ veio: true });
      if (primeiraVez) {
        eventos.push({ tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.baleiaVeio, duracao: 6, chave: 'azul-baleia-veio' });
      }
    }
  } else {
    const ang = Math.atan2(b.z - b.centro.z, b.x - b.centro.x) + 0.7;
    nadarAte(b, { x: b.centro.x + Math.cos(ang) * RAIO_DA_VOLTA, z: b.centro.z + Math.sin(ang) * RAIO_DA_VOLTA }, 2.4, dt);
    return { estado: proximo, eventos, chegou: false };
  }
  if (Math.hypot(b.x - b.ultimoSalvo.x, b.z - b.ultimoSalvo.z) >= 4) guardar();

  // Saiu do anel: os dois se encontram e saltam juntos.
  if (b.x <= 1550 && Math.abs(b.z - LUGARES_AZUL.abertura.z) <= 32) {
    b.chegou = true;
    proximo = descobrirEntrada(proximo, 'baleia-jubarte', eventos, b.x, b.z);
    proximo = descobrirEntrada(proximo, 'filhote-de-baleia', eventos, b.x, b.z);
    proximo = marcarFeitoIlha(proximo, 'azul', 'salto', 'amigo');
    const h = proximo.relogio?.hora ?? 9;
    let relogio = proximo.relogio;
    if (h >= 6 && h < 17.5) {
      relogio = { ...relogio, hora: 17.5 };
    } else if (h >= 18 || h < 6) {
      relogio = { ...relogio, dia: (relogio?.dia ?? 1) + (h >= 18 ? 1 : 0), hora: 6 };
    }
    proximo = { ...proximo, relogio };
    proximo = atualizarEstadoIlha(proximo, 'azul', { etapa: 'fujao', dados: {} }, { etapaInicial: 'amigo', daVez: 'azul' });
    eventos.push(
      { tipo: 'descartarFala', chave: 'azul-baleia-livre' },
      { tipo: 'cenaIlha', cena: 'azul-salto' },
      { tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.saltoBaleias, duracao: 6, chave: 'azul-salto', atraso: 2.4 },
      { tipo: 'salvar' },
    );
    return { estado: proximo, eventos, chegou: true };
  }
  return { estado: proximo, eventos, chegou: false };
}

/** Solta o filhote d’água da moita perto do farol (N4E). */
export function soltarFujaoAzul(estado) {
  const a = estadoAzul(estado);
  if (a.etapa !== 'fujao') return { estado, eventos: [] };
  const proximo = atualizarEstadoIlha(estado, 'azul', { etapa: 'farol', dados: {} }, { etapaInicial: 'amigo', daVez: 'azul' });
  return {
    estado: proximo,
    eventos: [
      { tipo: 'falaIlha', falante: falanteDoFujaoAgua(estado), texto: FALAS_FASE4.fujao, duracao: 5, chave: 'azul-fujao' },
      { tipo: 'falaIlha', falante: falanteDoFujaoAgua(estado), texto: FALAS_FASE4.farolFrio, duracao: 6, chave: 'azul-farol-frio' },
      { tipo: 'salvar' },
    ],
  };
}

/** Acende o 3.º farol (com Sopro de brasa independente do poder escolhido) (N4E). */
export function acenderFarolAzul(estado) {
  const farois = [...new Set([...(estado?.alem?.farois ?? []), 'azul'])];
  const eventos = [];
  let proximo = {
    ...estado,
    alem: { ...estado.alem, farois },
  };
  proximo = descobrirEntrada(proximo, 'farol-do-buraco-azul', eventos, LUGARES_AZUL.farol.x, LUGARES_AZUL.farol.z);
  proximo = atualizarEstadoIlha(proximo, 'azul', { etapa: 'canto', dados: {} }, { etapaInicial: 'amigo', daVez: 'azul' });
  eventos.push(
    { tipo: 'somPoder', poder: 'brasa' },
    { tipo: 'descartarFala', chave: 'azul-farol-frio' },
    { tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.farolAceso, duracao: 7, chave: 'azul-farol-aceso' },
    { tipo: 'salvar' },
  );
  return { estado: proximo, eventos };
}

/** Pega a concha presente opcional na entrada da caverna a 26 m (W11, N4E). */
export function pegarConchaAzul(estado) {
  if (!estado?.alem?.farois?.includes?.('azul')) return { estado, eventos: [] };
  if (estado?.alem?.presentes?.concha) return { estado, eventos: [] };
  const proximo = {
    ...estado,
    alem: {
      ...estado.alem,
      presentes: { ...(estado.alem?.presentes ?? {}), concha: 'guardado' },
    },
  };
  return {
    estado: proximo,
    eventos: [
      { tipo: 'falaIlha', falante: falanteDela(estado), texto: FALAS_FASE4.conchaGuardada, duracao: 6, chave: 'azul-concha' },
      { tipo: 'salvar' },
    ],
  };
}

/** De onde vem a segunda resposta: do lado de fora do anel, no rumo da ilha do Dragão-Névoa (45°). */
export const LUGAR_DO_CANTO_GRAVE = Object.freeze({ x: 1835, z: 295 });

/** O Canto grave final: duas respostas (baleia a oeste e dragão misterioso a leste) (N4E). */
export function dispararCantoGrave(estado) {
  let proximo = marcarFeitoIlha(estado, 'azul', 'canto', 'amigo');
  proximo = atualizarEstadoIlha(proximo, 'azul', { etapa: 'fim', dados: {} }, { etapaInicial: 'amigo', daVez: 'azul' });
  proximo = promoverParaTresRumosSePronto(proximo);
  return {
    estado: proximo,
    eventos: [
      { tipo: 'ondaCantoMae' },
      { tipo: 'ondaCantoGrave' },
      { tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.cantoGrave, duracao: 8, chave: 'azul-canto-grave', atraso: 5.6 },
      { tipo: 'salvar' },
    ],
  };
}

/**
 * O que o Canto dela faz no Buraco Azul, seja pelo E ou pelo sopro livre. `null` quando não é com esta ilha: longe do
 * anel, ou em outra etapa, o Canto continua sendo só o Canto.
 */
export function cantarNoBuracoAzul(estado) {
  const p = estado?.posicao;
  if (!p || folhaDe(p.x) !== 2 || !estado?.alem?.mesa?.includes?.('azul')) return null;
  const { etapa } = estadoAzul(estado);
  if (etapa === 'baleia' && Math.hypot(p.x - BURACO_AZUL.x, p.z - BURACO_AZUL.z) <= BURACO_AZUL.raio + 60) {
    return dispararCantoBaleia(estado, p);
  }
  if (etapa === 'canto' && Math.hypot(p.x - LUGARES_AZUL.farol.x, p.z - LUGARES_AZUL.farol.z) <= RAIO_DO_E_AZUL.cantoGrave) {
    return dispararCantoGrave(estado);
  }
  return null;
}

/** Atualiza regras contínuas da Fase 4 a cada quadro. */
export function atualizarFase4(estado, _entrada, dt = 0.016) {
  const p = estado?.posicao;
  if (!p || !estado?.alem?.aberta || folhaDe(p.x) !== 2) return { estado, eventos: [] };
  const eventos = [];
  let proximo = estado;
  const distAnel = Math.hypot(p.x - BURACO_AZUL.x, p.z - BURACO_AZUL.z);
  if (distAnel > BURACO_AZUL.raio + 80) return { estado, eventos };

  const a = estadoAzul(proximo);
  const prof = p.modo === 'mergulho' ? Math.max(0, -p.y) : 0;

  // Decisão W2: ao pousar ou entrar no Buraco Azul mapeado e não concluído, ele vira `daVez`.
  if (
    distAnel <= BURACO_AZUL.raio + 10
    && proximo.alem?.mesa?.includes?.('azul')
    && a.etapa !== 'fim'
    && proximo.alem?.daVez !== 'azul'
  ) {
    proximo = { ...proximo, alem: { ...proximo.alem, daVez: 'azul' } };
  }

  // Descoberta do Buraco Azul ao chegar ao fundo (ou 28 m no Passeio)
  const fundoAlvo = estado.nivel === 'passeio' ? 28 : 55;
  if (prof >= fundoAlvo) {
    proximo = descobrirEntrada(proximo, 'buraco-azul', eventos, p.x, p.z);
  }

  // No Passeio, descer até 15 m conclui a etapa `cores`
  if (a.etapa === 'cores' && estado.nivel === 'passeio' && prof >= 15) {
    proximo = descobrirEntrada(proximo, 'cores-que-somem', eventos, p.x, p.z);
    proximo = atualizarEstadoIlha(proximo, 'azul', { etapa: 'caverna', dados: { ...a.dados, anotacoes: { vermelho: 15 } } }, { etapaInicial: 'amigo', daVez: 'azul' });
    eventos.push({ tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.corAnotada('Vermelho'), duracao: 6, chave: 'azul-cores-passeio' }, { tipo: 'salvar' });
  }

  // Ela achou o filhote de baleia: o dragão-d’água explica uma vez só.
  if (a.etapa === 'baleia' && !a.dados?.achou && prof < 6) {
    const f = lugarDoFilhoteDeBaleia(proximo);
    if (Math.hypot(p.x - f.x, p.z - f.z) <= 50) {
      proximo = atualizarEstadoIlha(proximo, 'azul', { dados: { ...a.dados, achou: true } }, { etapaInicial: 'amigo', daVez: 'azul' });
      eventos.push({ tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.baleiaEncontrada, duracao: 7, chave: 'azul-baleia-achou' });
    }
  }

  // Etapa `luzes`: com lanterna apagada, avalia os 6 grupos em sequência
  if (a.etapa === 'luzes' && p.modo === 'mergulho') {
    const grupos = gruposLuzesDoNivel(estado.nivel);
    const atualIdx = Math.min(grupos.length - 1, a.dados?.luzAtual ?? 0);
    const lanternaApagada = Boolean(a.dados?.lanternaApagada);
    const alvo = grupos[atualIdx];
    const dist = Math.hypot(p.x - alvo.x, p.y - alvo.y, p.z - alvo.z);
    if (lanternaApagada && dist <= alvo.raio) {
      const proxIdx = atualIdx + 1;
      if (proxIdx >= grupos.length) {
        proximo = descobrirEntrada(proximo, 'bichos-que-brilham', eventos, p.x, p.z);
        proximo = atualizarEstadoIlha(
          proximo,
          'azul',
          { etapa: 'baleia', dados: { luzAtual: 6, lanternaApagada: false, tempoSemLuz: 0 } },
          { etapaInicial: 'amigo', daVez: 'azul' },
        );
        eventos.push({ tipo: 'falaIlha', falante: FALANTE_AGUA, texto: FALAS_FASE4.luzesProntas, duracao: 7, chave: 'azul-luzes-fim' }, { tipo: 'salvar' });
      } else {
        proximo = atualizarEstadoIlha(
          proximo,
          'azul',
          { dados: { ...a.dados, luzAtual: proxIdx, tempoSemLuz: 0, piscarForte: false } },
          { etapaInicial: 'amigo', daVez: 'azul' },
        );
      }
    } else if (lanternaApagada) {
      const tempo = (a.dados?.tempoSemLuz ?? 0) + Math.max(0, dt);
      const piscar = tempo > 8 || dist > 26;
      if (piscar !== Boolean(a.dados?.piscarForte) || Math.floor(tempo) !== Math.floor(a.dados?.tempoSemLuz ?? 0)) {
        proximo = atualizarEstadoIlha(
          proximo,
          'azul',
          { dados: { ...a.dados, tempoSemLuz: tempo, piscarForte: piscar } },
          { etapaInicial: 'amigo', daVez: 'azul' },
        );
      }
    }
  }

  return { estado: proximo, eventos };
}

/** Candidatos da tecla E no Buraco Azul e no posto do dragão-d’água no acampamento. */
export function candidatosAcaoAzul(estado) {
  const p = estado?.posicao;
  if (!p || !estado?.alem?.mesa?.includes?.('azul')) return [];
  const a = estadoAzul(estado);
  const cands = [];
  const dist = alvo => Math.hypot(p.x - alvo.x, p.z - alvo.z);

  if (a.etapa === 'amigo' && Math.abs(p.y - 3) <= 6 && dist(PECAS_DO_ACAMPAMENTO.amigoAgua) <= RAIO_DO_E_AZUL.amigo) {
    cands.push({ dist: dist(PECAS_DO_ACAMPAMENTO.amigoAgua), acao: { tipo: 'alem-amigo-agua', rotulo: 'E: conversar com o dragão-d’água' } });
  }
  if (a.etapa !== 'amigo' && dist(LUGARES_AZUL.posto) <= RAIO_DO_E_AZUL.amigo && Math.abs(p.y - LUGARES_AZUL.posto.altura) <= 8) {
    cands.push({ dist: dist(LUGARES_AZUL.posto), acao: { tipo: 'alem-posto-agua', rotulo: 'E: conversar com o dragão-d’água' } });
  }
  // No Passeio a etapa se completa sozinha, aos 15 m.
  if (a.etapa === 'cores' && estado.nivel !== 'passeio' && p.modo === 'mergulho' && Math.hypot(p.x - POCO_AZUL.x, p.z - POCO_AZUL.z) <= POCO_AZUL.raio + 5) {
    cands.push({ dist: 2, acao: { tipo: 'alem-anotar-cor', rotulo: estado.nivel === 'desafio' ? 'E: anotar a cor que sumiu' : 'E: o vermelho sumiu aqui' } });
  }
  if (a.etapa === 'caverna' && p.modo === 'mergulho') {
    const dEst = Math.hypot(p.x - LUGARES_AZUL.estalactites.x, p.y - LUGARES_AZUL.estalactites.y, p.z - LUGARES_AZUL.estalactites.z);
    if (dEst <= RAIO_DO_E_AZUL.estalactite) {
      cands.push({ dist: dEst, acao: { tipo: 'alem-estalactite', rotulo: 'E: olhar as estalactites' } });
    }
  }
  if (a.etapa === 'luzes' && p.modo === 'mergulho' && Math.hypot(p.x - POCO_AZUL.x, p.z - POCO_AZUL.z) <= POCO_AZUL.raio + 5) {
    const rot = a.dados?.lanternaApagada ? 'E: acender a lanterna' : 'E: apagar a lanterna';
    cands.push({ dist: 3, acao: { tipo: 'alem-lanterna', rotulo: rot } });
  }
  if (a.etapa === 'baleia' && dist(lugarDoFilhoteDeBaleia(estado)) <= RAIO_DO_E_AZUL.baleia) {
    cands.push({ dist: 4, acao: { tipo: 'alem-canto-baleia', rotulo: 'E: usar o Canto' } });
  }
  if (a.etapa === 'fujao' && dist(LUGARES_AZUL.moita) <= RAIO_DO_E_AZUL.moita && Math.abs(p.y - LUGARES_AZUL.moita.altura) <= 8) {
    cands.push({ dist: dist(LUGARES_AZUL.moita), acao: { tipo: 'alem-fujao-azul', rotulo: 'E: olhar a moita' } });
  }
  if (dist(LUGARES_AZUL.farol) <= RAIO_DO_E_AZUL.farol && noAlcanceDoFarol(p.y, LUGARES_AZUL.farol.altura)) {
    if (a.etapa === 'farol') {
      cands.push({ dist: dist(LUGARES_AZUL.farol), acao: { tipo: 'alem-farol-azul', rotulo: 'E: acender o farol' } });
    } else if (!estado?.alem?.farois?.includes?.('azul')) {
      cands.push({ dist: dist(LUGARES_AZUL.farol), acao: { tipo: 'alem-farol-frio-azul', rotulo: 'E: olhar o farol' } });
    }
  }
  if (a.etapa === 'canto' && dist(LUGARES_AZUL.farol) <= RAIO_DO_E_AZUL.cantoGrave) {
    cands.push({ dist: 5, acao: { tipo: 'alem-canto-grave', rotulo: 'E: usar o Canto mais uma vez' } });
  }
  if (estado?.alem?.farois?.includes?.('azul') && !estado?.alem?.presentes?.concha) {
    const dC = Math.hypot(p.x - LUGARES_AZUL.concha.x, p.y - LUGARES_AZUL.concha.y, p.z - LUGARES_AZUL.concha.z);
    if (dC <= RAIO_DO_E_AZUL.concha) {
      cands.push({ dist: dC, acao: { tipo: 'alem-concha-presente', rotulo: 'E: pegar a concha que brilha' } });
    }
  }
  return cands;
}
