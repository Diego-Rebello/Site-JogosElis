// ilha-nova.js — regras puras da Ilha Misteriosa: conclusão do jogo base, abertura e fases (PURO).

import { LUGARES, quadradoDe } from './mundo.js';
import { ENTRADAS_ORIGINAIS, ENTRADA_POR_ID } from './dados.js';
import {
  FAIXA_DOS_OVOS, FUMAROLAS, ILHA_MISTERIOSA, LAGO_DA_CRATERA, PRAIA_DO_BERCARIO,
  RIACHO_DA_ILHA, alturaDaIlhaMisteriosa, serveParaOBercario, temperaturaDaAreia,
} from './ilha-misteriosa.js';
import { descobrir } from './caderno.js';
import { ESTRELAS_DO_MUNDO } from './estrelas.js';
import { SEGREDOS_DADOS } from './segredos.js';
import { AMIGOS_IDS, ENTRADA_DO_AMIGO, NOME_AMIGO, ehNoite } from './amigos.js';
import { PODERES_INFO } from './poderes.js';
import { formatarFala } from './falas.js';

export { ENTRADAS_ORIGINAIS };
export const MIRANTES_IDS = Object.freeze(
  LUGARES.filter(l => l.tipo === 'mirante').map(l => l.ilha),
);
export const PODERES_IDS = Object.freeze(PODERES_INFO.map(p => p.id));

export const TOTAIS_JOGO_COMPLETO = Object.freeze({
  estrelas: ESTRELAS_DO_MUNDO.length,
  entradas: ENTRADAS_ORIGINAIS.length,
  segredos: SEGREDOS_DADOS.length,
  amigos: AMIGOS_IDS.length,
  poderes: PODERES_IDS.length,
  mirantes: MIRANTES_IDS.length,
});

export const ORDEM_AMIGOS_PROLOGO = Object.freeze([
  'folha', 'gelo', 'agua', 'cristal', 'nuvem', 'lua', 'brasa',
]);

export const OVOS_INFO = Object.freeze({
  brasa: Object.freeze({
    amigo: 'dragão-brasa',
    precisa: 'areia quentinha, uns 33 °C',
    sinal: 'fogo',
    capitulo: 1,
    deVerdade: 'Nas tartarugas-marinhas, o calor da areia decide se nascem mais machos ou fêmeas!',
  }),
  nuvem: Object.freeze({
    amigo: 'dragão-nuvem',
    precisa: 'chuva',
    sinal: 'gota',
    capitulo: 2,
    deVerdade: 'A água do mar esquentada pelo sol vira vapor, sobe, esfria e vira nuvem. Quando as gotinhas da nuvem ficam pesadas, chove.',
  }),
  folha: Object.freeze({
    amigo: 'dragão-folha',
    precisa: 'folhas em volta',
    sinal: 'erva',
    capitulo: 3,
    deVerdade: 'As folhas secas e os fungos formam a terra fofa onde as raízes crescem fortes.',
  }),
  agua: Object.freeze({
    amigo: 'dragão-d’água',
    precisa: 'uma piscina natural com vida',
    sinal: 'peixe',
    capitulo: 4,
    deVerdade: 'Nas poças entre as rochas da maré moram peixinhos, crustáceos e algas.',
  }),
  cristal: Object.freeze({
    amigo: 'dragão-cristal',
    precisa: 'a ilha cantando',
    sinal: 'nota',
    capitulo: 5,
    deVerdade: 'O vento soprando por fendas nas pedras faz sons graves e agudos como uma flauta natural.',
  }),
  gelo: Object.freeze({
    amigo: 'dragão-gelo',
    precisa: 'frio, uns 4 °C',
    sinal: 'floco',
    capitulo: 6,
    deVerdade: 'No alto das montanhas o ar é bem mais frio e pode nevar até perto do mar.',
  }),
  lua: Object.freeze({
    amigo: 'dragão-lua',
    precisa: 'uma noite de Lua cheia',
    sinal: 'lua-cheia',
    capitulo: 7,
    deVerdade: 'A luz da Lua cheia vem do Sol batendo nela e ajuda animais noturnos a enxergar à noite.',
  }),
});

export const NOMES_DE_FILHOTE = Object.freeze({
  brasa: Object.freeze(['Fagulha', 'Pavio', 'Chispa']),
  nuvem: Object.freeze(['Garoa', 'Algodão', 'Neblina']),
  folha: Object.freeze(['Broto', 'Musgo', 'Semente']),
  agua: Object.freeze(['Marola', 'Pingo', 'Concha']),
  cristal: Object.freeze(['Quartzo', 'Ametista', 'Brilho']),
  gelo: Object.freeze(['Geada', 'Granizo', 'Floquinho']),
  lua: Object.freeze(['Luar', 'Crescente', 'Cometa']),
});

export const FALAS_PROLOGO = Object.freeze({
  marFervendo: 'Olha as bolhas e o vapor! Lá no fundo, a lava está encontrando a água do mar.',
  marDormir: 'Uma ilha pode nascer assim. Durma no Ninho e venha ver amanhã.',
  manhaFase1: 'Veja! O mar fez uma ilha nova esta noite!',
  nomeIlha: 'Esta ilha acabou de nascer, e ninguém a conhece. Vamos chamá-la de Ilha Misteriosa!',
  amigos: Object.freeze({
    folha: 'Uma ilha nova! Ainda não tem nenhuma folha.',
    gelo: 'Quentinho até demais…',
    agua: 'E o mar em volta está morninho!',
    cristal: 'Escuta… a pedra nova estala quando esfria.',
    nuvem: 'Daqui de cima ela parece um bolo saindo do forno!',
    lua: 'Que lugar misterioso. Eu gosto!',
    brasa: 'Que chão quentinho! É o lugar perfeito para os nossos ovos!',
  }),
});

export const AMIGO_DO_CAPITULO = Object.freeze({
  1: 'brasa',
  2: 'nuvem',
  3: 'folha',
});

export const FALAS_CAP1 = Object.freeze({
  chegar: 'Os ovos precisam de areia nem quente nem fria. O termômetro mostra a temperatura.',
  quente: 'Ai, aqui queima! Mais longe da fumaça.',
  fria: 'Brr, aqui está fria. Mais perto da fumaça.',
  pedra: 'Aqui é pedra. Os ovos precisam de areia.',
  fora: 'A areia boa fica na praia das fumarolas.',
  certa: 'Aqui! Nem quente nem fria. Aperte E para cavar.',
  noiteDesafio: 'De noite a areia esfria. O lugar certo muda!',
  corujaOvos: 'Cada ovo precisa de uma coisa para chocar. Veja a página Os ovos no caderno.',
  depoisNome: '{filhote}! Que nome lindo.',
});

export const FALAS_OVOS = Object.freeze({
  folha: 'O meu ovo tem pintinhas de folha.',
  brasa: 'E o meu é o mais apressado!',
  gelo: 'O meu é o mais friorento.',
  agua: 'O meu gosta de ouvir o mar.',
  cristal: 'O meu brilha quando bate sol.',
  nuvem: 'O meu é levinho como uma nuvem.',
  lua: 'O meu é o mais dorminhoco.',
});

export const FALAS_CAP2 = Object.freeze({
  chegar: 'Os filhotes vão ter sede, e a água do mar é salgada. Vamos fazer chover!',
  evaporacao: 'O sol esquenta o mar, e a água sobe como vapor. Lá no alto, ela vira nuvem.',
  pertoNuvem: 'Fique atrás dela e use a Rajada na direção da ilha. Eu sopro junto!',
  foraRumo: 'Assim ela vai para longe. Sopre na direção da ilha!',
  nuvemParou: 'Mais uma no alto da ilha!',
  todasParadas: 'As nuvens se juntaram. As gotinhas ficaram pesadas… vai chover!',
  ovoPronto: 'O meu ovo choca na chuva!',
  verRiacho: 'A chuva encheu a cratera e desceu num riacho até o mar.',
  lagoDaPe: 'O lago é rasinho: dá pé!',
});

export const FALAS_CAP3 = Object.freeze({
  chegar: 'Sem terra, nada brota. Aqui só tem pedra.',
  logoDepois: 'Folhas secas e cogumelos viram terra. Vamos buscar no Círculo de Cogumelos!',
  todosMontes: 'Os fungos e as bactérias vão desmanchar tudo. De verdade leva meses, mas eu ajudo: só uma noite!',
  manhaTerra: 'Virou terra fofa! E olha as minhocas.',
  sementes: 'Agora faltam sementes. Elas viajam pelo vento, pela água e dentro dos bichos.',
  denteDeLeao: 'Pouse do lado do dente-de-leão e sopre com a Rajada para o sudoeste.',
  sementesVoando: 'Lá vão elas! O vento leva as sementes até a ilha.',
  coco: 'Pegue um coco na Lagoa e solte na correnteza.',
  cocoChegou: 'O coco boiou até a praia! Coqueiro nasce assim.',
  tucano: 'O tucano adora frutas. Leve uma fruta e ele vem atrás.',
  tucanoComeu: 'O tucano comeu a fruta e… a semente saiu no cocô!',
  plantar: 'Escolha onde plantar. Aperte E para plantar a muda.',
  erroCoqueiro: 'O coqueiro gosta de areia perto do mar.',
  erroSamambaia: 'A samambaia gosta de terra úmida, perto do riacho.',
  erroArvore: 'A árvore gosta de terra fofa.',
  tudoPlantado: 'Agora a chuva e o sol fazem o resto. Durma e veja amanhã!',
  manhaVerde: 'A Ilha Misteriosa amanheceu verde!',
  ovoChoca: 'O meu ovo gostou das folhas em volta!',
});

export const PISTAS_ILHA_NOVA = Object.freeze({
  '0.mar': 'Senti o chão tremer esta noite. O mar a sudoeste do Ninho está borbulhando! Quadrado C7.',
  '0.dormir': 'Uma ilha pode estar nascendo! Durma no Ninho e venha ver amanhã.',
  '0.ver': 'Venha ver o que aconteceu no C7!',
  '0.pousar': 'Pouse na areia preta da ilha nova.',
  '0.amigos': 'Os seus amigos estão chegando à Ilha Misteriosa!',
  '1.chamar': 'Chame o dragão-brasa no Santuário para voar com você até a Ilha Misteriosa.',
  '1.voar': 'Voe com o dragão-brasa até a Ilha Misteriosa!',
  '1.medir': 'Pouse na areia preta e leia o termômetro. O dragão-brasa quer a areia nem quente nem fria.',
  '1.ovos': 'Veja os amigos no berçário da Ilha Misteriosa!',
  '1.nome': 'Escolha o nome do novo filhote!',
  '2.chamar': 'Chame o dragão-nuvem no Santuário. Os filhotes vão precisar de água!',
  '2.voar': 'Voe com o dragão-nuvem até a Ilha Misteriosa!',
  '2.nuvens': 'Empurre as nuvens com a Rajada até o alto da Ilha Misteriosa. Faltam {n}.',
  '2.chuva': 'Está chovendo na Ilha Misteriosa!',
  '2.nome': 'Escolha o nome do filhote da nuvem!',
  '2.dormir': 'Choveu na ilha! Durma e veja amanhã para onde a água foi.',
  '2.ver': 'Vá ver a cratera e o riacho da Ilha Misteriosa.',
  '3.chamar': 'Chame o dragão-folha no Santuário. A ilha precisa de terra!',
  '3.voar': 'Voe com o dragão-folha até a Ilha Misteriosa!',
  '3.folhas': 'Leve folhas e cogumelos do Círculo de Cogumelos para os círculos de pedra da ilha. Faltam {n}.',
  '3.dormir-terra': 'Os fungos e as bactérias vão trabalhar. Durma e veja amanhã.',
  '3.sementes': 'Agora, as sementes! Faltam: {faltam}.',
  '3.plantar': 'Plante as mudas na Ilha Misteriosa. Faltam {n}.',
  '3.dormir-verde': 'Tudo plantado! Durma e veja a ilha amanhã.',
  '3.ver': 'Vá ver a Ilha Misteriosa!',
  '3.nome': 'Escolha o nome do filhote da folha!',
  '4.esperar': 'Os filhotes estão crescendo na Ilha Misteriosa. Os outros ovos ainda esperam a hora deles.',
});
export const TIPOS_MUDA_VALIDOS = Object.freeze(['coqueiro', 'arvore', 'samambaia']);
export const PASSOS_CICLO_VALIDOS = Object.freeze(['evaporacao', 'nuvem', 'chuva', 'rio']);

export const ETAPAS_POR_CAPITULO = Object.freeze({
  0: Object.freeze(['mar', 'dormir', 'ver', 'pousar', 'amigos']),
  1: Object.freeze(['chamar', 'medir', 'ovos', 'nome']),
  2: Object.freeze(['chamar', 'nuvens', 'chuva', 'nome', 'dormir', 'ver']),
  3: Object.freeze(['chamar', 'folhas', 'dormir-terra', 'sementes', 'plantar', 'dormir-verde', 'ver', 'nome']),
  4: Object.freeze(['esperar']),
});

/** Estado inicial de `ilhaNova` antes da ilha abrir (seção 3.3). */
export function criarEstadoIlhaNova() {
  return {
    aberta: false,
    dia: null,
    fase: 0,
    capitulo: 0,
    etapa: 'mar',
    dados: {},
    bercario: null,
    filhotes: {},
    terra: [],
    mudas: [],
    ciclo: [],
  };
}

/** Confere as 9 condições do jogo completo usando os dados do jogo (seção 3.1). */
export function jogoCompleto(estado) {
  if (!estado || typeof estado !== 'object') return false;
  if (estado.dragao?.idade !== 'adulto') return false;
  if (estado.relogioFeito !== true || estado.festival !== true) return false;

  const estrelas = new Set(Array.isArray(estado.estrelas) ? estado.estrelas : []);
  if (!ESTRELAS_DO_MUNDO.every(e => estrelas.has(e.indice))) return false;

  const caderno = estado.caderno && typeof estado.caderno === 'object' && !Array.isArray(estado.caderno)
    ? estado.caderno
    : null;
  const descobertas = caderno
    ? null
    : new Set(Array.isArray(estado.descobertas) ? estado.descobertas : []);
  if (!ENTRADAS_ORIGINAIS.every(e => (caderno ? Boolean(caderno[e.id]) : descobertas.has(e.id)))) {
    return false;
  }

  const segredos = new Set(Array.isArray(estado.segredos) ? estado.segredos : []);
  if (!SEGREDOS_DADOS.every(s => segredos.has(s.id))) return false;

  if (!AMIGOS_IDS.every(id => estado.amigos?.[id]?.etapa === 'amigo')) return false;

  const poderes = new Set(Array.isArray(estado.poderes) ? estado.poderes : []);
  if (!PODERES_IDS.every(id => poderes.has(id))) return false;

  const mirantes = new Set(Array.isArray(estado.mirantes) ? estado.mirantes : []);
  if (!MIRANTES_IDS.every(id => mirantes.has(id))) return false;

  return true;
}

/** Verdadeiro se o relógio cruzou as 6h da manhã entre `horaAntes` e `horaDepois`. */
export function passouPelasSeis(horaAntes, horaDepois) {
  if (!Number.isFinite(horaAntes) || !Number.isFinite(horaDepois)) return false;
  const h1 = ((horaAntes % 24) + 24) % 24;
  const h2 = ((horaDepois % 24) + 24) % 24;
  if (h1 === h2) return false;
  if (h1 < h2) return h1 < 6 && h2 >= 6;
  return h1 < 6 || h2 >= 6;
}

export const FASE_MAX_PARTE_1 = 3;

/**
 * Abre a Ilha Misteriosa no primeiro amanhecer (entre 6h e 7h30) em que `jogoCompleto(estado)` é verdade.
 * Dormir das 5h às 19h cruza as 6h no relógio, mas acorda à noite — então espera o próximo amanhecer.
 */
export function abrirNoAmanhecer(estado, horaAntes, horaDepois) {
  if (!estado || typeof estado !== 'object') return estado;
  const atual = estado.ilhaNova ?? criarEstadoIlhaNova();
  if (atual.aberta) return estado;
  if (!passouPelasSeis(horaAntes, horaDepois)) return estado;
  const h2 = ((horaDepois % 24) + 24) % 24;
  if (!(h2 >= 6 && h2 < 7.5)) return estado;
  if (!jogoCompleto(estado)) return estado;
  const dia = Math.max(1, Math.floor(estado.relogio?.dia ?? 1));
  return {
    ...estado,
    ilhaNova: {
      ...atual,
      aberta: true,
      dia,
      capitulo: 0,
      etapa: 'mar',
    },
  };
}

/** Regras de transição do prólogo (capítulo 0) a cada quadro (PURO). */
export function atualizarPrologo(estado) {
  const il = estado?.ilhaNova;
  if (!il?.aberta || il.capitulo !== 0 || estado?.etapa !== 'jogando') {
    return { estado, eventos: [] };
  }
  const eventos = [];
  let proximo = estado;
  const p = estado.posicao ?? { x: 0, y: 0, z: 0, modo: 'chao' };

  if (il.etapa === 'mar') {
    if (estado.caderno?.['erupcao-no-mar']) {
      proximo = {
        ...proximo,
        ilhaNova: { ...proximo.ilhaNova, etapa: 'dormir' },
      };
      eventos.push({ tipo: 'falaIlha', texto: FALAS_PROLOGO.marFervendo });
      eventos.push({ tipo: 'falaIlha', texto: FALAS_PROLOGO.marDormir });
    }
    return { estado: proximo, eventos };
  }

  if (il.etapa === 'ver' && (il.fase ?? 0) >= 1) {
    const distCentro = Math.hypot(p.x - ILHA_MISTERIOSA.x, p.z - ILHA_MISTERIOSA.z);
    if (distCentro <= ILHA_MISTERIOSA.raio * 1.15) {
      proximo = {
        ...proximo,
        ilhaNova: { ...proximo.ilhaNova, etapa: 'pousar' },
      };
      eventos.push({ tipo: 'cenaIlha', cena: 'chegada' });
    }
    return { estado: proximo, eventos };
  }

  if (il.etapa === 'pousar' && (il.fase ?? 0) >= 1) {
    const naPraia = Math.hypot(p.x - PRAIA_DO_BERCARIO.x, p.z - PRAIA_DO_BERCARIO.z) <= PRAIA_DO_BERCARIO.raio + 4;
    if (p.modo === 'chao' && p.y < 4 && naPraia) {
      const dia = Math.max(1, Math.floor(proximo.relogio?.dia ?? 1));
      const quad = quadradoDe(p.x, p.z);
      for (const id of ['areia-preta', 'ilha-misteriosa']) {
        const resD = descobrir(proximo, id, { dia, quadrado: quad });
        if (resD.nova) {
          proximo = resD.estado;
          eventos.push({ tipo: 'descoberta', id, entrada: resD.entrada });
        }
      }
      proximo = {
        ...proximo,
        ilhaNova: { ...proximo.ilhaNova, etapa: 'amigos' },
      };
      eventos.push({ tipo: 'falaIlha', texto: FALAS_PROLOGO.nomeIlha });
      eventos.push({ tipo: 'cenaIlha', cena: 'amigos' });
    }
    return { estado: proximo, eventos };
  }

  return { estado, eventos };
}

/** Encerra a cena dos amigos (cap. 0) e abre o capítulo 1 (`chamar`). */
export function concluirCenaAmigos(estado) {
  const il = estado?.ilhaNova;
  if (!il?.aberta || il.capitulo !== 0 || il.etapa !== 'amigos') return estado;
  return {
    ...estado,
    ilhaNova: {
      ...il,
      capitulo: 1,
      etapa: 'chamar',
    },
  };
}

/**
 * Ao carregar um mundo: as cenas curtas não são gravadas. Se o jogo fechou no meio de uma cena,
 * retoma o passo seguinte para o capítulo nunca ficar travado.
 */
export function retomarAoCarregar(estado) {
  const il = estado?.ilhaNova;
  if (!il?.aberta) return estado;
  if (il.capitulo === 0 && il.etapa === 'amigos') return concluirCenaAmigos(estado);
  if (il.capitulo === 1 && il.etapa === 'ovos') {
    return { ...estado, ilhaNova: { ...il, etapa: 'nome' } };
  }
  if (il.capitulo === 2 && il.etapa === 'chuva') {
    const ciclo = PASSOS_CICLO_VALIDOS.slice(0, 3).filter(c => il.ciclo?.includes(c) || ['evaporacao', 'nuvem', 'chuva'].includes(c));
    return { ...estado, ilhaNova: { ...il, etapa: 'nome', ciclo } };
  }
  return estado;
}

const arred1 = v => Math.round(v * 10) / 10;

function inclinacaoIlha(x, z) {
  const hx = alturaDaIlhaMisteriosa(x + 1.5, z) - alturaDaIlhaMisteriosa(x - 1.5, z);
  const hz = alturaDaIlhaMisteriosa(x, z + 1.5) - alturaDaIlhaMisteriosa(x, z - 1.5);
  return Math.hypot(hx, hz) / 3;
}

/** Avalia a leitura do termômetro e a fala correspondente do dragão-brasa no Cap. 1. */
export function avaliarLeituraTermometro(x, z, hora, nivel = 'aventura') {
  const h = alturaDaIlhaMisteriosa(x, z);
  const temperatura = temperaturaDaAreia(x, z, hora, h);
  if (serveParaOBercario(x, z, hora, nivel)) {
    return { tipo: 'certa', temperatura, serve: true };
  }
  const [min, max] = FAIXA_DOS_OVOS[nivel] ?? FAIXA_DOS_OVOS.aventura;
  const dPraia = Math.hypot(x - PRAIA_DO_BERCARIO.x, z - PRAIA_DO_BERCARIO.z);
  const dFum = Math.min(...FUMAROLAS.map(f => Math.hypot(x - f.x, z - f.z)));
  if (dPraia <= PRAIA_DO_BERCARIO.raio) {
    if (dFum < 6 || temperatura > max) return { tipo: 'quente', temperatura, serve: false };
    if (h < 0.3 || temperatura < min) return { tipo: 'fria', temperatura, serve: false };
    return { tipo: 'pedra', temperatura, serve: false };
  }
  if (h >= 2.4 || inclinacaoIlha(x, z) >= 0.35) {
    return { tipo: 'pedra', temperatura, serve: false };
  }
  return { tipo: 'fora', temperatura, serve: false };
}

/** Onde mora cada filhote na Ilha Misteriosa (seção 3.7). */
export function posicaoHomeFilhote(especie, ilhaNova = null) {
  if (especie === 'brasa') {
    // Perto das fumarolas, a >= 8 m de todas elas (medido: ~10,8 m a 12,1 m das 3).
    return { x: -264, z: 415 };
  }
  if (especie === 'nuvem') {
    return { x: LAGO_DA_CRATERA.x + 15, z: LAGO_DA_CRATERA.z - 5 };
  }
  if (especie === 'folha') {
    const t0 = ilhaNova?.terra?.[0];
    return t0 ? { x: arred1(t0.x + 3.2), z: arred1(t0.z) } : { x: -287.5, z: 399.2 };
  }
  return { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z };
}

/** Ação E específica da Ilha Misteriosa (cavar berçário, brincar com filhote). */
export function acaoIlhaNovaPerto(estado, contexto = {}) {
  const il = estado?.ilhaNova;
  if (!il?.aberta || estado?.etapa !== 'jogando') return null;
  const p = estado.posicao;
  if (!p) return null;

  if (il.capitulo === 1 && il.etapa === 'medir' && estado.companhia === 'brasa' && p.modo === 'chao') {
    if (serveParaOBercario(p.x, p.z, estado.relogio?.hora ?? 12, estado.nivel ?? 'aventura')) {
      return { tipo: 'ilha', acao: 'cavar', rotulo: 'E: cavar o berçário' };
    }
  }

  for (const esp of ['brasa', 'nuvem', 'folha']) {
    const f = il.filhotes?.[esp];
    if (!f) continue;
    const posF = contexto.posFilhotes?.[esp] ?? posicaoHomeFilhote(esp, il);
    if (Math.hypot(p.x - posF.x, p.z - posF.z) <= 5.5) {
      return { tipo: 'ilha', acao: 'brincar-filhote', especie: esp, rotulo: `E: brincar com ${f.nome}` };
    }
  }
  return null;
}

/** Executa a ação E da Ilha Misteriosa. */
export function executarAcaoIlhaNova(estado, acao) {
  const il = estado?.ilhaNova;
  if (!il?.aberta || !acao || acao.tipo !== 'ilha') return { estado, eventos: [] };
  const p = estado.posicao;
  const dia = Math.max(1, Math.floor(estado.relogio?.dia ?? 1));
  const quad = quadradoDe(p.x, p.z);
  let proximo = estado;
  const eventos = [];

  if (acao.acao === 'cavar' && il.capitulo === 1 && il.etapa === 'medir') {
    const bercario = { x: arred1(p.x), z: arred1(p.z) };
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        etapa: 'ovos',
        bercario,
        dados: { ...il.dados, ovosProntos: ['brasa'] },
      },
    };
    const resD = descobrir(proximo, 'bercario', { dia, quadrado: quad });
    if (resD.nova) {
      proximo = resD.estado;
      eventos.push({ tipo: 'descoberta', id: 'bercario', entrada: resD.entrada });
    }
    eventos.push({ tipo: 'cavarBercario', pos: bercario });
    eventos.push({ tipo: 'cenaIlha', cena: 'ovos' });
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'brincar-filhote') {
    const home = posicaoHomeFilhote(acao.especie, il);
    eventos.push({ tipo: 'brincarFilhote', especie: acao.especie, pos: { x: home.x, y: Math.max(0, alturaDaIlhaMisteriosa(home.x, home.z)), z: home.z } });
    return { estado, eventos };
  }

  return { estado, eventos };
}

/** Grava o nome do filhote recém-chocado, descobre a entrada e avança o capítulo. */
export function confirmarNomeFilhote(estado, especie, texto) {
  const il = estado?.ilhaNova;
  if (!il?.aberta || !NOMES_DE_FILHOTE[especie]) return { estado, eventos: [] };
  const dia = Math.max(1, Math.floor(estado.relogio?.dia ?? 1));
  const padrao = NOMES_DE_FILHOTE[especie][0];
  const nome = padrao ? normalizarFilhote(texto, padrao) : 'Faísca';
  const prontos = (il.dados?.ovosProntos ?? []).filter(e => e !== especie);
  const quad = quadradoDe(il.bercario?.x ?? PRAIA_DO_BERCARIO.x, il.bercario?.z ?? PRAIA_DO_BERCARIO.z);

  let proximoCap = il.capitulo;
  let proximaEtapa = il.etapa;
  const eventos = [];
  if (especie === 'brasa') {
    proximoCap = 2;
    proximaEtapa = 'chamar';
    eventos.push({
      tipo: 'falaIlha',
      texto: formatarFala(FALAS_CAP1.depoisNome, { filhote: nome }),
      falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.brasa],
    });
    eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP1.corujaOvos });
  } else if (especie === 'nuvem') {
    proximoCap = 2;
    proximaEtapa = 'dormir';
    eventos.push({
      tipo: 'falaIlha',
      texto: formatarFala(FALAS_CAP1.depoisNome, { filhote: nome }),
      falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.nuvem],
    });
  } else if (especie === 'folha') {
    proximoCap = 4;
    proximaEtapa = 'esperar';
    eventos.push({
      tipo: 'falaIlha',
      texto: formatarFala(FALAS_CAP1.depoisNome, { filhote: nome }),
      falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.folha],
    });
  }

  let proximo = {
    ...estado,
    ilhaNova: {
      ...il,
      capitulo: proximoCap,
      etapa: proximaEtapa,
      filhotes: {
        ...(il.filhotes ?? {}),
        [especie]: { nome, dia },
      },
      dados: { ...il.dados, ovosProntos: prontos },
    },
  };

  const resD = descobrir(proximo, `filhote-${especie}`, { dia, quadrado: quad });
  if (resD.nova) {
    proximo = resD.estado;
    eventos.push({ tipo: 'descoberta', id: `filhote-${especie}`, entrada: resD.entrada });
  }
  eventos.push({ tipo: 'salvar' });
  return { estado: proximo, eventos, nome };
}

function normalizarFilhote(texto, padrao) {
  if (typeof texto !== 'string') return padrao;
  const limpo = texto.trim();
  if (!limpo) return padrao;
  const letras = Array.from(limpo).slice(0, 12).join('').trim();
  return letras || padrao;
}

export const NUVENS_CAP2 = Object.freeze([
  Object.freeze({ id: 'se', x: -151, y: 68, z: 518 }),
  Object.freeze({ id: 's', x: -283, y: 74, z: 644 }),
  Object.freeze({ id: 'o', x: -514, y: 70, z: 519 }),
  Object.freeze({ id: 'no', x: -461, y: 76, z: 339 }),
]);

export const QTD_NUVENS_NIVEL = Object.freeze({
  passeio: 2,
  aventura: 3,
  desafio: 4,
});

export function criarNuvensCap2(nivel = 'aventura') {
  const qtd = QTD_NUVENS_NIVEL[nivel] ?? 3;
  return NUVENS_CAP2.slice(0, qtd).map((n) => ({
    id: n.id,
    x: n.x,
    y: n.y,
    z: n.z,
    parada: false,
  }));
}

function adicionarPassoCiclo(cicloAtual, passoCiclo) {
  const set = new Set([...(Array.isArray(cicloAtual) ? cicloAtual : []), passoCiclo]);
  return PASSOS_CICLO_VALIDOS.filter(p => set.has(p));
}

function difAnguloGraus(a, b) {
  return Math.abs(((a - b + 540) % 360) - 180);
}

/** Atualiza toda a progressão por quadro da Ilha Misteriosa (Capítulos 0 a 3). */
export function atualizarIlhaNova(estado, entrada = {}, dt = 0) {
  const il = estado?.ilhaNova;
  if (!il?.aberta || estado?.etapa !== 'jogando') {
    return { estado, eventos: [] };
  }
  if (il.capitulo === 0) {
    return atualizarPrologo(estado);
  }

  const p = estado.posicao ?? { x: 0, y: 0, z: 0, modo: 'chao' };
  const distIlha = Math.hypot(p.x - ILHA_MISTERIOSA.x, p.z - ILHA_MISTERIOSA.z);
  const naIlha = distIlha <= ILHA_MISTERIOSA.raio * 1.15;
  const eventos = [];
  let proximo = estado;

  if (il.capitulo === 1 && il.etapa === 'chamar' && estado.companhia === 'brasa' && naIlha) {
    proximo = {
      ...proximo,
      ilhaNova: { ...il, etapa: 'medir', dados: { ...il.dados, leituraPos: null, ultimaFalaTerm: null } },
    };
    eventos.push({
      tipo: 'falaIlha',
      texto: FALAS_CAP1.chegar,
      falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.brasa],
    });
    return { estado: proximo, eventos };
  }

  if (il.capitulo === 1 && il.etapa === 'medir' && estado.companhia === 'brasa' && naIlha) {
    if (p.modo === 'chao') {
      const ult = il.dados?.leituraPos;
      const moveu = !ult || Math.hypot(p.x - ult.x, p.z - ult.z) >= 3.5;
      if (moveu) {
        const hora = estado.relogio?.hora ?? 12;
        const nivel = estado.nivel ?? 'aventura';
        const aval = avaliarLeituraTermometro(p.x, p.z, hora, nivel);
        let dados = { ...il.dados, leituraPos: { x: arred1(p.x), z: arred1(p.z) } };
        if (nivel === 'desafio' && ehNoite(hora) && !dados.avisoNoiteBercario) {
          dados = { ...dados, avisoNoiteBercario: true };
          eventos.push({
            tipo: 'falaIlha',
            texto: FALAS_CAP1.noiteDesafio,
            falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.brasa],
          });
        }
        if (dados.ultimaFalaTerm !== aval.tipo) {
          dados = { ...dados, ultimaFalaTerm: aval.tipo };
          eventos.push({
            tipo: 'falaIlha',
            texto: FALAS_CAP1[aval.tipo],
            falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.brasa],
          });
        }
        proximo = { ...proximo, ilhaNova: { ...il, dados } };
      }
    } else if (il.dados?.leituraPos) {
      proximo = {
        ...proximo,
        ilhaNova: { ...il, dados: { ...il.dados, leituraPos: null } },
      };
    }
    return { estado: proximo, eventos };
  }

  // ---- Capítulo 2: a primeira chuva ----
  if (il.capitulo === 2 && il.etapa === 'chamar' && estado.companhia === 'nuvem' && naIlha) {
    const nuvens = criarNuvensCap2(estado.nivel);
    const ciclo = adicionarPassoCiclo(il.ciclo, 'evaporacao');
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        etapa: 'nuvens',
        ciclo,
        dados: { ...il.dados, nuvens },
      },
    };
    const falanteNuvem = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.nuvem];
    eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP2.chegar, falante: falanteNuvem });
    eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP2.evaporacao, falante: falanteNuvem });
    return { estado: proximo, eventos };
  }

  if (il.capitulo === 2 && il.etapa === 'nuvens' && estado.companhia === 'nuvem') {
    const nuvensAtuais = Array.isArray(il.dados?.nuvens) && il.dados.nuvens.length > 0
      ? il.dados.nuvens
      : criarNuvensCap2(estado.nivel);
    const falanteNuvem = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.nuvem];
    let dados = { ...il.dados };
    let ciclo = il.ciclo ?? [];
    let mudou = !Array.isArray(il.dados?.nuvens) || il.dados.nuvens.length === 0;
    const rajadaAtiva = Boolean(entrada?.rajada)
      && Boolean(estado.poderes?.includes?.('rajada'))
      && p.modo === 'voo'
      && (estado.dragao?.idade ?? 'filhote') !== 'filhote';
    const agora = estado.tempoDeJogo ?? 0;

    const nuvensNovas = nuvensAtuais.map((n, idx) => {
      if (n.parada) return n;
      const distHoriz = Math.hypot(n.x - p.x, n.z - p.z);
      if (distHoriz <= 45 && !dados.falouPertoNuvem) {
        dados = { ...dados, falouPertoNuvem: true };
        mudou = true;
        eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP2.pertoNuvem, falante: falanteNuvem });
      }
      if (!rajadaAtiva || distHoriz > 25 || Math.abs((p.y ?? 70) - (n.y ?? 70)) > 20) {
        return n;
      }

      const dxIlha = ILHA_MISTERIOSA.x - n.x;
      const dzIlha = ILHA_MISTERIOSA.z - n.z;
      const distCentro = Math.hypot(dxIlha, dzIlha) || 1;
      const rumoIlha = (Math.atan2(dxIlha, -dzIlha) * 180) / Math.PI;
      const dif = difAnguloGraus(p.direcao ?? 0, rumoIlha);

      if (dif > 35) {
        const ultAviso = dados.ultimoAvisoRumo ?? -999;
        if (agora - ultAviso >= 7) {
          dados = { ...dados, ultimoAvisoRumo: agora };
          mudou = true;
          eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP2.foraRumo, falante: falanteNuvem });
        }
        return n;
      }

      // Atrás da nuvem (não adiante dela)
      const ix = dxIlha / distCentro;
      const iz = dzIlha / distCentro;
      const projAtras = (n.x - p.x) * ix + (n.z - p.z) * iz;
      if (projAtras < -6) return n;

      const passoM = Math.min(distCentro, 6 * Math.max(0, dt));
      const nx = n.x + ix * passoM;
      const nz = n.z + iz * passoM;
      const chaoLocal = Math.max(0, alturaDaIlhaMisteriosa(nx, nz));
      const nyAlvo = n.y + (84 - n.y) * Math.min(1, Math.max(0, dt) * 0.6);
      const ny = Math.min(120, Math.max(chaoLocal + 12, 55, nyAlvo));
      const novaDist = Math.hypot(ILHA_MISTERIOSA.x - nx, ILHA_MISTERIOSA.z - nz);
      mudou = true;

      if (novaDist <= 40) {
        const alvoAng = idx * 2.1;
        const fx = ILHA_MISTERIOSA.x + Math.cos(alvoAng) * 8;
        const fz = ILHA_MISTERIOSA.z + Math.sin(alvoAng) * 8;
        ciclo = adicionarPassoCiclo(ciclo, 'nuvem');
        if (nuvensAtuais.filter(c => !c.parada).length > 1) {
          eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP2.nuvemParou, falante: falanteNuvem });
        }
        return { ...n, x: arred1(fx), y: 84, z: arred1(fz), parada: true };
      }
      return { ...n, x: arred1(nx), y: arred1(ny), z: arred1(nz) };
    });

    if (mudou) {
      const todasParadas = nuvensNovas.every(n => n.parada);
      if (todasParadas) {
        ciclo = adicionarPassoCiclo(ciclo, 'chuva');
        const ovosProntos = [...new Set([...(dados.ovosProntos ?? []), 'nuvem'])];
        proximo = {
          ...proximo,
          ilhaNova: {
            ...il,
            etapa: 'chuva',
            ciclo,
            dados: { ...dados, nuvens: nuvensNovas, tempoChuva: 0, ovosProntos },
          },
        };
        eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP2.todasParadas, falante: falanteNuvem });
      } else {
        proximo = {
          ...proximo,
          ilhaNova: {
            ...il,
            ciclo,
            dados: { ...dados, nuvens: nuvensNovas },
          },
        };
      }
    }
    return { estado: proximo, eventos };
  }

  if (il.capitulo === 2 && (il.etapa === 'chuva' || il.etapa === 'dormir')) {
    const tempoChuva = Math.min(40, (il.dados?.tempoChuva ?? 0) + Math.max(0, dt));
    if (tempoChuva !== (il.dados?.tempoChuva ?? 0)) {
      let dados = { ...il.dados, tempoChuva };
      if (il.etapa === 'chuva' && tempoChuva >= 9 && !dados.chocouNuvem) {
        dados = { ...dados, chocouNuvem: true };
        eventos.push({
          tipo: 'falaIlha',
          texto: FALAS_CAP2.ovoPronto,
          falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.nuvem],
        });
        eventos.push({ tipo: 'cenaIlha', cena: 'choca', especie: 'nuvem' });
      }
      proximo = { ...proximo, ilhaNova: { ...il, dados } };
    }
    return { estado: proximo, eventos };
  }

  // ---- Lago raso da cratera (fase >= 2, X17: dá pé) ----
  if ((il.fase ?? 0) >= 2 && !il.dados?.pisouNoLago && p.modo === 'chao') {
    const dLago = Math.hypot(p.x - LAGO_DA_CRATERA.x, p.z - LAGO_DA_CRATERA.z);
    if (dLago <= LAGO_DA_CRATERA.raio && (p.y ?? 99) <= LAGO_DA_CRATERA.nivel + 0.5) {
      proximo = {
        ...proximo,
        ilhaNova: { ...il, dados: { ...il.dados, pisouNoLago: true } },
      };
      eventos.push({ tipo: 'respingo' });
      eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP2.lagoDaPe });
    }
  }

  if (il.capitulo === 2 && il.etapa === 'ver' && (il.fase ?? 0) >= 2) {
    const [bocaX, bocaZ] = RIACHO_DA_ILHA.pontos[RIACHO_DA_ILHA.pontos.length - 1];
    if (Math.hypot(p.x - bocaX, p.z - bocaZ) <= 30) {
      const dia = Math.max(1, Math.floor(proximo.relogio?.dia ?? 1));
      const quad = quadradoDe(bocaX, bocaZ);
      const ciclo = adicionarPassoCiclo(proximo.ilhaNova.ciclo, 'rio');
      proximo = {
        ...proximo,
        ilhaNova: {
          ...proximo.ilhaNova,
          capitulo: 3,
          etapa: 'chamar',
          ciclo,
        },
      };
      for (const id of ['riacho', 'ciclo-da-agua']) {
        const resD = descobrir(proximo, id, { dia, quadrado: quad });
        if (resD.nova) {
          proximo = resD.estado;
          eventos.push({ tipo: 'descoberta', id, entrada: resD.entrada });
        }
      }
      eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP2.verRiacho });
      eventos.push({ tipo: 'salvar' });
    }
    return { estado: proximo, eventos };
  }

  return { estado: proximo, eventos };
}

/** Fase da ilha após dormir na etapa atual (seção 3.6). */
export function faseDepoisDeDormir(ilhaNova) {
  if (!ilhaNova?.aberta) return 0;
  const fase = Number.isInteger(ilhaNova.fase) ? Math.max(0, ilhaNova.fase) : 0;
  const { capitulo, etapa } = ilhaNova;
  if (capitulo === 0 && etapa === 'dormir') return Math.max(fase, 1);
  if (capitulo === 2 && etapa === 'dormir') return Math.max(fase, 2);
  if (capitulo === 3 && etapa === 'dormir-verde') return Math.max(fase, 3);
  return fase;
}

/** Fase que corresponde a um passo `<capitulo>.<etapa>` da história (para ?passo= e normalização). */
export function faseDoPasso(capitulo, etapa) {
  const cap = Number(capitulo);
  if (cap === 0) return ['mar', 'dormir'].includes(etapa) ? 0 : 1;
  if (cap === 1) return 1;
  if (cap === 2) return etapa === 'ver' ? 2 : 1;
  if (cap === 3) return ['ver', 'nome'].includes(etapa) ? 3 : 2;
  if (cap >= 4) return 3;
  return 0;
}

/** Etapa seguinte ao acordar depois de dormir no Ninho (seção 3.6). */
export function etapaDepoisDeDormir(ilhaNova) {
  if (!ilhaNova?.aberta) return ilhaNova?.etapa ?? 'mar';
  const { capitulo, etapa } = ilhaNova;
  if (capitulo === 0 && etapa === 'dormir') return 'ver';
  if (capitulo === 2 && etapa === 'dormir') return 'ver';
  if (capitulo === 3 && etapa === 'dormir-terra') return 'sementes';
  if (capitulo === 3 && etapa === 'dormir-verde') return 'ver';
  return etapa;
}
