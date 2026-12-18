// ilha-nova.js — regras puras da Ilha Misteriosa: conclusão do jogo base, abertura e fases (PURO).

import { LUGARES, alturaDoTerreno, quadradoDe } from './mundo.js';
import { ENTRADA_POR_ID } from './dados.js';
import {
  CHEGADA, FAIXA_DOS_OVOS, FUMAROLAS, ILHA_MISTERIOSA, LAGO_DA_CRATERA, LADOS, PRAIA_DO_BERCARIO,
  RIACHO_DA_ILHA, alturaDaIlhaMisteriosa, ilhaMisteriosa, plantasDaIlha, serveParaOBercario, temperaturaDaAreia,
} from './ilha-misteriosa.js';
import {
  ENTRADAS_ORIGINAIS, FASE_MAX_PARTE_1, MIRANTES_IDS, PISTA_ILHA_ABRIU, PODERES_IDS, TOTAIS_JOGO_COMPLETO,
  abrirNoAmanhecer, criarEstadoIlhaNova, criarEstadoParte2, criarEstadoParte3, jogoCompleto, passouPelasSeis,
} from './ilha-nova-base.js';
import { ilhaDaParte2 } from './ilha-parte2.js';
import {
  acaoParte2Perto, alvoDaParte2, aplicarSonoParte2, atualizarParte2, confirmarNomeFilhoteParte2,
  diaDaProximaLuaCheia, dormirAteLuaCheia, ehDormirLuaCheia, escolherAmigoParte2, executarAcaoParte2,
  leituraProfundimetro, leituraTermometroFrio, marcarQuemComeQuemVisto, normalizarParte2, opcoesLuaCheia,
  parte1Completa, parte2Completa, posicaoHomeFilhoteParte2, precisaConfirmarTrocaParte2, responderPerguntaFrio,
  responderPerguntaLua, responderPerguntaSol, rotuloDormirParte2, sonoMudaChaoParte2, sonoMudaHistoriaParte2,
  temPistaParte2, textoDaPistaParte2, tratarAcaoHudParte2,
} from './parte2.js';
import {
  abrirParte3SeNaHora, acaoParte3Perto, alvoDaParte3, atualizarParte3, executarAcaoParte3,
  fecharCenaParte3, normalizarParte3, parte3Aberta, temPistaParte3, textoDaPistaParte3,
} from './parte3.js';
import { registrarExpansaoPura } from './expansao-ponte.js';
import { descobrir } from './caderno.js';
import { AMIGOS_IDS, ENTRADA_DO_AMIGO, POLEIROS_SANTUARIO, ehNoite } from './amigos.js';
import { formatarFala, rumoPorExtenso } from './falas.js';

export {
  ENTRADAS_ORIGINAIS, FASE_MAX_PARTE_1, MIRANTES_IDS, PISTA_ILHA_ABRIU, PODERES_IDS, TOTAIS_JOGO_COMPLETO,
  abrirNoAmanhecer, criarEstadoIlhaNova, criarEstadoParte2, criarEstadoParte3, jogoCompleto, passouPelasSeis,
};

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
    deVerdade: 'Corais, peixes e algas formam um recife: cada um ajuda o outro a viver.',
  }),
  cristal: Object.freeze({
    amigo: 'dragão-cristal',
    precisa: 'a ilha cantando',
    sinal: 'nota',
    capitulo: 5,
    deVerdade: 'Sem o Sol, o capim não cresce; sem capim, não há gafanhoto; sem gafanhoto, o calango passa fome.',
  }),
  gelo: Object.freeze({
    amigo: 'dragão-gelo',
    precisa: 'frio, uns 4 °C',
    sinal: 'floco',
    capitulo: 6,
    deVerdade: 'A palha é cheia de ar, e o ar parado segura o frio. É por isso que o gelo coberto demora a derreter.',
  }),
  lua: Object.freeze({
    amigo: 'dragão-lua',
    precisa: 'uma noite de Lua cheia',
    sinal: 'lua-cheia',
    capitulo: 7,
    deVerdade: 'A luz da Lua cheia é a luz do Sol batendo nela. Numa praia escura, é ela que deixa o mar mais claro que a areia.',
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
  if (il.capitulo === 3 && il.etapa === 'ver' && il.dados?.chocouFolha) {
    return { ...estado, ilhaNova: { ...il, etapa: 'nome' } };
  }
  if (parte1Completa(il)) {
    const p2 = il.parte2;
    if ((p2?.capitulo === 4 || p2?.capitulo === 5) && p2.etapa === 'ovo') {
      return {
        ...estado,
        ilhaNova: { ...il, parte2: { ...p2, etapa: 'nome' } },
      };
    }
    if (p2?.capitulo === 6 && p2.etapa === 'montar' && p2.marcas?.includes('casinha')) {
      return {
        ...estado,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            etapa: 'nome',
            dados: { ...(p2.dados ?? {}), montando: false },
          },
        },
      };
    }
    if (p2?.capitulo === 7 && p2.etapa === 'botar' && p2.dados?.botando) {
      const dados = { ...(p2.dados ?? {}) };
      delete dados.botando;
      delete dados.tartaruga;
      return {
        ...estado,
        ilhaNova: { ...il, parte2: { ...p2, etapa: 'pergunta', dados } },
      };
    }
    if (p2?.capitulo === 7 && p2.etapa === 'noite' && (p2.dados?.todasNoMar || p2.marcas?.includes('tartarugas'))) {
      return {
        ...estado,
        ilhaNova: {
          ...il,
          parte2: {
            ...p2,
            etapa: 'nome',
            dados: { ...(p2.dados ?? {}), luzAcesa: false },
          },
        },
      };
    }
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

/** Onde fica cada peça e ponto-chave do Cap. 3 (terra e sementes). */
export const CIRCULO_COGUMELOS = Object.freeze({ x: -355, z: 145 });
export const DENTE_DE_LEAO_MADURO = Object.freeze({ x: -117.0, z: 298.3 });
/** O sopro das sementes: pousado a até 5 m do dente-de-leão, com a Rajada a ±35° do sudoeste. */
export const SOPRO_DENTE = Object.freeze({ raio: 5, rumo: 225, folga: 35 });
/** De até onde aparece o aviso do dente-de-leão no lugar do E (e a que altura, voando). */
const AVISO_DENTE = Object.freeze({ raio: 15, altura: 15 });
export const COCO_LAGOA = Object.freeze({ x: 322.2, z: 251.5 });
export const BOCA_CORRENTEZA = Object.freeze({ x: 250, z: 330 });
export const FRUTA_TUCANO = Object.freeze({ x: -340, z: 75 });
export const CORRENTEZA_PONTOS = Object.freeze([
  Object.freeze([250, 330]),
  Object.freeze([200, 455]),
  Object.freeze([60, 480]),
  Object.freeze([-80, 470]),
  Object.freeze([-180, 440]),
  Object.freeze([-232.9, 399.5]),
]);
export const MUDAS_POR_NIVEL = Object.freeze({
  passeio: Object.freeze({ samambaia: 2, coqueiro: 1, arvore: 0 }),
  aventura: Object.freeze({ samambaia: 2, coqueiro: 1, arvore: 2 }),
  desafio: Object.freeze({ samambaia: 3, coqueiro: 3, arvore: 2 }),
});
const ORDEM_MUDAS = Object.freeze(['samambaia', 'coqueiro', 'arvore']);
const NOMES_MUDA = Object.freeze({
  samambaia: 'samambaia',
  coqueiro: 'coqueiro',
  arvore: 'árvore',
});
export const MAX_MUDAS_ILHA = 40;

const GRAU_ILHA = Math.PI / 180;

function distanciaMinimaRiacho(x, z) {
  let melhor = Infinity;
  const pts = RIACHO_DA_ILHA.pontos;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const lenSq = vx * vx + vz * vz || 1;
    const t = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / lenSq));
    melhor = Math.min(melhor, Math.hypot(x - (ax + vx * t), z - (az + vz * t)));
  }
  return melhor;
}

/** Verdadeiro quando (x, z) está fora do lago da cratera e a pelo menos 3,5 m do riacho. */
export function foraDoLagoERiacho(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (Math.hypot(x - LAGO_DA_CRATERA.x, z - LAGO_DA_CRATERA.z) <= LAGO_DA_CRATERA.raio + 1) {
    return false;
  }
  return distanciaMinimaRiacho(x, z) >= 3.5;
}

/** Calcula os n círculos de terra do Cap. 3 (regra determinística do Apêndice C). */
export function calcularCirculosDeTerra(bercario = PRAIA_DO_BERCARIO, n = 3) {
  const B = bercario && Number.isFinite(bercario.x) && Number.isFinite(bercario.z)
    ? bercario
    : PRAIA_DO_BERCARIO;
  const cands = [];
  const longeDoRiacho = p => RIACHO_DA_ILHA.pontos.every(([x, z]) => Math.hypot(p.x - x, p.z - z) >= 12);
  for (let a = -40; a <= 40; a += 3) {
    for (let d = 0.55; d <= 0.9; d += 0.025) {
      const ang = (LADOS.bercario + a) * GRAU_ILHA;
      const p = {
        x: ILHA_MISTERIOSA.x + Math.cos(ang) * d * ILHA_MISTERIOSA.raio,
        z: ILHA_MISTERIOSA.z + Math.sin(ang) * d * ILHA_MISTERIOSA.raio,
      };
      const h = alturaDaIlhaMisteriosa(p.x, p.z);
      if (h < 2 || h > 20) continue;
      if (FUMAROLAS.some(f => Math.hypot(p.x - f.x, p.z - f.z) < 18)) continue;
      if (Math.hypot(p.x - B.x, p.z - B.z) < 12 || !longeDoRiacho(p)) continue;
      cands.push({ x: arred1(p.x), z: arred1(p.z), s: inclinacaoIlha(p.x, p.z) });
    }
  }
  cands.sort((a, b) => a.s - b.s);
  const escolhidos = [];
  for (const c of cands) {
    if (escolhidos.every(e => Math.hypot(e.x - c.x, e.z - c.z) >= 10)) {
      escolhidos.push({ x: c.x, z: c.z });
    }
    if (escolhidos.length === n) break;
  }
  return escolhidos;
}

const COMPLEMENTO_CORRENTEZA = (() => {
  const segs = [];
  let total = 0;
  for (let i = 0; i < CORRENTEZA_PONTOS.length - 1; i += 1) {
    const [ax, az] = CORRENTEZA_PONTOS[i];
    const [bx, bz] = CORRENTEZA_PONTOS[i + 1];
    const comp = Math.hypot(bx - ax, bz - az);
    segs.push({ ax, az, bx, bz, inicio: total, comp });
    total += comp;
  }
  return { segs, total };
})();

/** Interpola posição `{ x, z, dir, comprimentoTotal, chegou }` ao longo de `CORRENTEZA_PONTOS`. */
export function pontoNaCorrenteza(dist) {
  const { segs, total } = COMPLEMENTO_CORRENTEZA;
  const d = Math.max(0, Math.min(total, Number(dist) || 0));
  for (const s of segs) {
    if (d <= s.inicio + s.comp || s === segs[segs.length - 1]) {
      const u = s.comp > 0 ? Math.min(1, Math.max(0, (d - s.inicio) / s.comp)) : 1;
      const dx = s.bx - s.ax;
      const dz = s.bz - s.az;
      return {
        x: s.ax + dx * u,
        z: s.az + dz * u,
        dir: (Math.atan2(dx, -dz) * 180) / Math.PI,
        comprimentoTotal: total,
        chegou: d >= total - 0.5,
      };
    }
  }
  const ultimo = CORRENTEZA_PONTOS[CORRENTEZA_PONTOS.length - 1];
  return { x: ultimo[0], z: ultimo[1], dir: 235, comprimentoTotal: total, chegou: true };
}

export function circuloMaisPertoDoRiacho(terra = []) {
  if (!Array.isArray(terra) || terra.length === 0) return null;
  let melhor = terra[0];
  let melhorD = Infinity;
  for (const c of terra) {
    const d = distanciaMinimaRiacho(c.x, c.z);
    if (d < melhorD) {
      melhorD = d;
      melhor = c;
    }
  }
  return melhor;
}

/** Valida se uma muda pode ser plantada em `(x, z)` e devolve `{ ok, motivo }`. */
export function validarLugarMuda(tipo, x, z, ilhaNova, nivel = 'aventura') {
  if (!TIPOS_MUDA_VALIDOS.includes(tipo) || !Number.isFinite(x) || !Number.isFinite(z)) {
    return { ok: false, motivo: 'erroArvore' };
  }
  const motivoErro = tipo === 'coqueiro' ? 'erroCoqueiro' : (tipo === 'samambaia' ? 'erroSamambaia' : 'erroArvore');
  if (Math.hypot(x - ILHA_MISTERIOSA.x, z - ILHA_MISTERIOSA.z) > ILHA_MISTERIOSA.raio * 1.05) {
    return { ok: false, motivo: motivoErro };
  }
  const h = alturaDaIlhaMisteriosa(x, z);
  if (h < 0.2 || !foraDoLagoERiacho(x, z)) {
    return { ok: false, motivo: motivoErro };
  }
  const mudasAtuais = Array.isArray(ilhaNova?.mudas) ? ilhaNova.mudas : [];
  if (mudasAtuais.length >= MAX_MUDAS_ILHA || mudasAtuais.some(m => Math.hypot(x - m.x, z - m.z) < 1.2)) {
    return { ok: false, motivo: motivoErro };
  }
  if (tipo === 'coqueiro') {
    return h < 4 ? { ok: true, motivo: null } : { ok: false, motivo: 'erroCoqueiro' };
  }
  const circulos = (Array.isArray(ilhaNova?.terra) && ilhaNova.terra.length > 0)
    ? ilhaNova.terra
    : (ilhaNova?.dados?.circulos ?? []);
  if (tipo === 'arvore') {
    const naTerra = circulos.some(c => Math.hypot(x - c.x, z - c.z) <= (c.raio ?? 2.8) + 1.5);
    return naTerra ? { ok: true, motivo: null } : { ok: false, motivo: 'erroArvore' };
  }
  if (nivel === 'desafio') {
    const umido = circuloMaisPertoDoRiacho(circulos);
    const ok = Boolean(umido) && Math.hypot(x - umido.x, z - umido.z) <= (umido.raio ?? 2.8) + 1.5;
    return ok ? { ok: true, motivo: null } : { ok: false, motivo: 'erroSamambaia' };
  }
  const naTerra = circulos.some(c => Math.hypot(x - c.x, z - c.z) <= (c.raio ?? 2.8) + 1.5);
  return naTerra ? { ok: true, motivo: null } : { ok: false, motivo: 'erroSamambaia' };
}

/** Próximo tipo de muda restante para plantar, ou `null` quando não falta nenhuma. */
export function proximaMuda(mudasFaltam) {
  if (!mudasFaltam || typeof mudasFaltam !== 'object') return null;
  for (const tipo of ORDEM_MUDAS) {
    if ((mudasFaltam[tipo] ?? 0) > 0) return tipo;
  }
  return null;
}

export function sementesConcluidas(sementes, nivel = 'aventura') {
  if (!sementes) return false;
  return Boolean(sementes.vento) && Boolean(sementes.agua) && (nivel === 'passeio' || Boolean(sementes.bicho));
}

export function sementesFaltamTexto(dados, nivel = 'aventura') {
  const sem = dados?.sementes ?? {};
  const faltam = [];
  if (!sem.vento) faltam.push('pelo vento');
  if (!sem.agua) faltam.push('pela água');
  if (nivel !== 'passeio' && !sem.bicho) faltam.push('por um bicho');
  return faltam.length > 0 ? faltam.join(' · ') : 'todas prontas!';
}

/** Aplica a transformação noturna da compostagem (`3.dormir-terra` → `3.sementes`) sem trocar de fase. */
export function aplicarSonoTerra(estado) {
  const il = estado?.ilhaNova;
  if (!il?.aberta || il.capitulo !== 3 || il.etapa !== 'dormir-terra') return estado;
  const terra = (Array.isArray(il.dados?.circulos) && il.dados.circulos.length > 0)
    ? il.dados.circulos.map(c => ({ x: arred1(c.x), z: arred1(c.z) }))
    : calcularCirculosDeTerra(il.bercario, estado.nivel === 'passeio' ? 2 : 3);
  return {
    ...estado,
    ilhaNova: {
      ...il,
      etapa: 'sementes',
      terra,
      dados: {
        ...il.dados,
        carregando: null,
        sementes: { vento: false, agua: false, bicho: false },
        ventoVoando: null,
        cocoViajando: null,
        cocoChegou: false,
        tucanoSeguindo: false,
        tucanoComendo: 0,
      },
    },
  };
}

/** Ação E específica da Ilha Misteriosa (cavar berçário, folhas, coco, fruta, plantar muda, brincar com filhote). */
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

  if (il.capitulo === 3 && estado.companhia === 'folha') {
    const dados = il.dados ?? {};
    if (il.etapa === 'folhas') {
      if (!dados.carregando && Math.hypot(p.x - CIRCULO_COGUMELOS.x, p.z - CIRCULO_COGUMELOS.z) <= 8) {
        return { tipo: 'ilha', acao: 'pegar-folhas', rotulo: 'E: pegar folhas secas' };
      }
      if (dados.carregando === 'folhas' && Array.isArray(dados.circulos)) {
        const idx = dados.circulos.findIndex(c => !c.comFolhas && Math.hypot(p.x - c.x, p.z - c.z) <= 7);
        if (idx >= 0) {
          return { tipo: 'ilha', acao: 'soltar-folhas', indice: idx, rotulo: 'E: soltar folhas no círculo' };
        }
      }
    } else if (il.etapa === 'sementes') {
      const sem = dados.sementes ?? {};
      if (!sem.agua && !dados.cocoViajando) {
        if (!dados.carregando && Math.hypot(p.x - COCO_LAGOA.x, p.z - COCO_LAGOA.z) <= 8) {
          return { tipo: 'ilha', acao: 'pegar-coco', rotulo: 'E: pegar o coco' };
        }
        if (dados.carregando === 'coco' && Math.hypot(p.x - BOCA_CORRENTEZA.x, p.z - BOCA_CORRENTEZA.z) <= 18) {
          return { tipo: 'ilha', acao: 'soltar-coco', rotulo: 'E: soltar o coco na correnteza' };
        }
      }
      if ((estado.nivel ?? 'aventura') !== 'passeio' && !sem.bicho) {
        if (!dados.carregando && Math.hypot(p.x - FRUTA_TUCANO.x, p.z - FRUTA_TUCANO.z) <= 8) {
          return { tipo: 'ilha', acao: 'pegar-fruta', rotulo: 'E: pegar a fruta' };
        }
        if (dados.carregando === 'fruta' && Array.isArray(il.terra)) {
          const idx = il.terra.findIndex(c => Math.hypot(p.x - c.x, p.z - c.z) <= 7);
          if (idx >= 0) {
            return { tipo: 'ilha', acao: 'soltar-fruta', indice: idx, rotulo: 'E: deixar a fruta na terra' };
          }
        }
      }
      const avisoDente = avisoDoDenteDeLeao(estado);
      if (avisoDente) return avisoDente;
    } else if (il.etapa === 'plantar' && p.modo === 'chao') {
      const distIlha = Math.hypot(p.x - ILHA_MISTERIOSA.x, p.z - ILHA_MISTERIOSA.z);
      if (distIlha <= ILHA_MISTERIOSA.raio * 1.15) {
        const prox = proximaMuda(dados.mudasFaltam);
        if (prox) {
          return { tipo: 'ilha', acao: 'plantar-muda', muda: prox, rotulo: `E: plantar ${NOMES_MUDA[prox]}` };
        }
      }
    }
  }

  if (parte3Aberta(il)) {
    return acaoParte3Perto(estado, contexto);
  }
  if (parte1Completa(il)) {
    const acaoP2 = acaoParte2Perto(estado, contexto);
    if (acaoP2) return acaoP2;
  }

  for (const esp of ['brasa', 'nuvem', 'folha']) {
    const f = il.filhotes?.[esp];
    if (!f) continue;
    const posF = contexto.posFilhotes?.[esp] ?? posicaoHomeFilhote(esp, il);
    // Só perto dele de verdade: voando alto por cima, o E não é do filhote (revisão da 1F).
    const chaoF = Math.max(0, alturaDaIlhaMisteriosa(posF.x, posF.z));
    if (Math.hypot(p.x - posF.x, p.z - posF.z) <= 5.5 && (p.y ?? 0) - chaoF <= 4) {
      return { tipo: 'ilha', acao: 'brincar-filhote', especie: esp, rotulo: `E: brincar com ${f.nome}` };
    }
  }
  return null;
}

/**
 * O sopro do dente-de-leão é com a Rajada (R), não com o E, e no chão o R não tinha som nem
 * efeito: o aviso no lugar do E diz o que falta (pousar, chegar perto, virar para o sudoeste).
 */
function avisoDoDenteDeLeao(estado) {
  const dados = estado.ilhaNova?.dados ?? {};
  if (dados.sementes?.vento || dados.ventoVoando) return null;
  if (!estado.poderes?.includes?.('rajada')) return null;
  const p = estado.posicao;
  const dist = Math.hypot(p.x - DENTE_DE_LEAO_MADURO.x, p.z - DENTE_DE_LEAO_MADURO.z);
  if (dist > AVISO_DENTE.raio) return null;
  const aviso = rotulo => ({ tipo: 'ilha', acao: 'dica-dente', rotulo });
  if (p.modo !== 'chao') {
    const altura = (p.y ?? 0) - alturaDoTerreno(p.x, p.z);
    return altura <= AVISO_DENTE.altura ? aviso('Pouse do lado do dente-de-leão') : null;
  }
  if (dist > SOPRO_DENTE.raio) return aviso('Chegue mais perto do dente-de-leão');
  if (difAnguloGraus(p.direcao ?? 0, SOPRO_DENTE.rumo) > SOPRO_DENTE.folga) {
    return aviso('Vire para o sudoeste (SO) e aperte R');
  }
  return aviso('R: soprar o dente-de-leão');
}

/** Executa a ação E da Ilha Misteriosa. */
export function executarAcaoIlhaNova(estado, acao, contexto = {}) {
  const il = estado?.ilhaNova;
  if (!il?.aberta || !acao || acao.tipo !== 'ilha') return { estado, eventos: [] };
  if (parte3Aberta(il)) {
    return executarAcaoParte3(estado, acao, contexto);
  }
  if (parte1Completa(il) && !(acao.acao === 'brincar-filhote' && ['brasa', 'nuvem', 'folha'].includes(acao.especie))) {
    return executarAcaoParte2(estado, acao);
  }
  const p = estado.posicao;
  const dia = Math.max(1, Math.floor(estado.relogio?.dia ?? 1));
  const quad = quadradoDe(p.x, p.z);
  let proximo = estado;
  const eventos = [];
  const falanteFolha = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.folha];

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

  if (acao.acao === 'pegar-folhas' && il.capitulo === 3 && il.etapa === 'folhas') {
    proximo = {
      ...proximo,
      ilhaNova: { ...il, dados: { ...il.dados, carregando: 'folhas' } },
    };
    eventos.push({ tipo: 'pegarFolhas' });
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'soltar-folhas' && il.capitulo === 3 && il.etapa === 'folhas') {
    const circulos = (il.dados?.circulos ?? []).map((c, idx) => (idx === acao.indice ? { ...c, comFolhas: true } : c));
    const todos = circulos.length > 0 && circulos.every(c => c.comFolhas);
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        etapa: todos ? 'dormir-terra' : 'folhas',
        dados: { ...il.dados, carregando: null, circulos },
      },
    };
    if (todos) {
      eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.todosMontes, falante: falanteFolha });
    }
    eventos.push({ tipo: 'salvar' });
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'dica-dente' && il.capitulo === 3 && il.etapa === 'sementes') {
    eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.denteDeLeao, falante: falanteFolha });
    return { estado, eventos };
  }

  if (acao.acao === 'pegar-coco' && il.capitulo === 3 && il.etapa === 'sementes') {
    proximo = {
      ...proximo,
      ilhaNova: { ...il, dados: { ...il.dados, carregando: 'coco' } },
    };
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'soltar-coco' && il.capitulo === 3 && il.etapa === 'sementes') {
    proximo = {
      ...proximo,
      ilhaNova: { ...il, dados: { ...il.dados, carregando: null, cocoViajando: { dist: 0 } } },
    };
    eventos.push({ tipo: 'salvar' });
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'pegar-fruta' && il.capitulo === 3 && il.etapa === 'sementes') {
    proximo = {
      ...proximo,
      ilhaNova: { ...il, dados: { ...il.dados, carregando: 'fruta', tucanoSeguindo: true } },
    };
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'soltar-fruta' && il.capitulo === 3 && il.etapa === 'sementes') {
    const nivel = estado.nivel ?? 'aventura';
    const sem = { ...(il.dados?.sementes ?? {}), bicho: true };
    const alvo = il.terra?.[acao.indice] ?? il.terra?.[0] ?? null;
    const concluiu = sementesConcluidas(sem, nivel);
    const mudasFaltam = concluiu ? { ...(MUDAS_POR_NIVEL[nivel] ?? MUDAS_POR_NIVEL.aventura) } : il.dados?.mudasFaltam;
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        etapa: concluiu ? 'plantar' : 'sementes',
        dados: {
          ...il.dados,
          carregando: null,
          tucanoSeguindo: false,
          tucanoComendo: 3,
          tucanoAlvo: alvo,
          sementes: sem,
          ...(concluiu ? { mudasFaltam } : {}),
        },
      },
    };
    eventos.push({ tipo: 'tucanoComeu', pos: alvo });
    eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.tucanoComeu, falante: falanteFolha });
    if (concluiu) {
      eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.plantar, falante: falanteFolha });
    }
    eventos.push({ tipo: 'salvar' });
    return { estado: proximo, eventos };
  }

  if (acao.acao === 'plantar-muda' && il.capitulo === 3 && il.etapa === 'plantar') {
    const nivel = estado.nivel ?? 'aventura';
    const faltam = il.dados?.mudasFaltam ?? {};
    const tipoMuda = proximaMuda(faltam);
    if (!tipoMuda) return { estado, eventos };
    const check = validarLugarMuda(tipoMuda, p.x, p.z, il, nivel);
    if (!check.ok) {
      eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3[check.motivo], falante: falanteFolha });
      return { estado, eventos };
    }
    const novasMudas = [...(il.mudas ?? []), { tipo: tipoMuda, x: arred1(p.x), z: arred1(p.z) }].slice(0, MAX_MUDAS_ILHA);
    const novasFaltam = { ...faltam, [tipoMuda]: Math.max(0, (faltam[tipoMuda] ?? 0) - 1) };
    const acabou = proximaMuda(novasFaltam) === null;
    const ovosProntos = acabou ? [...new Set([...(il.dados?.ovosProntos ?? []), 'folha'])] : (il.dados?.ovosProntos ?? []);
    proximo = {
      ...proximo,
      ilhaNova: {
        ...il,
        etapa: acabou ? 'dormir-verde' : 'plantar',
        mudas: novasMudas,
        dados: { ...il.dados, mudasFaltam: novasFaltam, ovosProntos },
      },
    };
    eventos.push({ tipo: 'plantouMuda', especieMuda: tipoMuda, pos: { x: arred1(p.x), z: arred1(p.z) } });
    if (acabou) {
      eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.tudoPlantado, falante: falanteFolha });
    }
    eventos.push({ tipo: 'salvar' });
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
  if (['agua', 'cristal', 'gelo', 'lua'].includes(especie)) {
    return confirmarNomeFilhoteParte2(estado, especie, texto);
  }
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

/**
 * As nuvens do cap. 2, a 180–190 m do centro da ilha, sobre o mar. Para empurrar, ela fica até 25 m
 * atrás da nuvem: esse ponto tem de estar a menos de 720 m do centro do mundo, onde começa o vento
 * do mar aberto, que a vira de volta (revisão da 1E: a antiga nuvem do oeste estava a 730 m e a do
 * sul a 703 m). Medido: ponto de empurrar a 539 m (se), 370 m (ne), 414 m (n) e 579 m (no).
 */
export const NUVENS_CAP2 = Object.freeze([
  Object.freeze({ id: 'se', x: -151, y: 68, z: 518 }),
  Object.freeze({ id: 'ne', x: -211, y: 74, z: 328 }),
  Object.freeze({ id: 'n', x: -330, y: 70, z: 285 }),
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
export function atualizarIlhaNova(estado, entrada = {}, dt = 0, contexto = {}) {
  const il = estado?.ilhaNova;
  if (!il?.aberta || estado?.etapa !== 'jogando') {
    return { estado, eventos: [] };
  }
  if (il.capitulo === 0) {
    return atualizarPrologo(estado);
  }
  if (parte2Completa(il)) {
    return atualizarParte3(estado, entrada, dt, contexto);
  }
  if (parte1Completa(il)) {
    return atualizarParte2(estado, entrada, dt, contexto);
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
          // Chave e duração mínima: a leitura nova troca a que ainda espera (revisão da 1D).
          eventos.push({
            tipo: 'falaIlha',
            texto: FALAS_CAP1[aval.tipo],
            falante: ENTRADA_POR_ID[ENTRADA_DO_AMIGO.brasa],
            chave: 'termometro',
            duracao: 0,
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

      // A nuvem anda pelo menos 6 m/s e, com ela soprando atrás, na velocidade dela no rumo da
      // ilha. Com a Rajada ela chega a 48 m/s: a 6 m/s fixos, ela passava a nuvem em menos de 1 s
      // e cada passada empurrava só uns 4 m (revisão da 1E, medido no jogo).
      const velRumo = Math.max(0, (p.velocidade ?? 0) * Math.cos((dif * Math.PI) / 180));
      const passoM = Math.min(distCentro, Math.max(6, velRumo) * Math.max(0, dt));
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

  // ---- Capítulo 3: terra e sementes ----
  const falanteFolha = ENTRADA_POR_ID[ENTRADA_DO_AMIGO.folha];
  const nivel = estado.nivel ?? 'aventura';
  if (il.capitulo === 3 && il.etapa === 'chamar' && estado.companhia === 'folha' && naIlha) {
    const nCirc = nivel === 'passeio' ? 2 : 3;
    const circulos = calcularCirculosDeTerra(il.bercario ?? PRAIA_DO_BERCARIO, nCirc)
      .map(c => ({ x: c.x, z: c.z, comFolhas: false }));
    proximo = {
      ...proximo,
      ilhaNova: {
        ...proximo.ilhaNova,
        etapa: 'folhas',
        dados: { ...proximo.ilhaNova.dados, circulos, carregando: null },
      },
    };
    eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.chegar, falante: falanteFolha });
    eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.logoDepois, falante: falanteFolha });
    return { estado: proximo, eventos };
  }

  if (il.capitulo === 3 && il.etapa === 'sementes') {
    let dados = { ...(il.dados ?? {}) };
    let sem = { ...(dados.sementes ?? { vento: false, agua: false, bicho: false }) };
    let mudou = false;
    const dia = Math.max(1, Math.floor(proximo.relogio?.dia ?? 1));
    const terra = (Array.isArray(il.terra) && il.terra.length > 0)
      ? il.terra
      : (Array.isArray(dados.circulos) ? dados.circulos : []);

    // Descoberta da minhoca e fala da manhã ao visitar os círculos de terra
    if (terra.length > 0 && Math.hypot(p.x - terra[0].x, p.z - terra[0].z) <= 15) {
      if (!proximo.caderno?.minhoca) {
        const resMin = descobrir(proximo, 'minhoca', { dia, quadrado: quadradoDe(terra[0].x, terra[0].z) });
        if (resMin.nova) {
          proximo = resMin.estado;
          eventos.push({ tipo: 'descoberta', id: 'minhoca', entrada: resMin.entrada });
          mudou = true;
        }
      }
      if (!dados.falouManhaTerra) {
        dados = { ...dados, falouManhaTerra: true };
        mudou = true;
        eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.manhaTerra, falante: falanteFolha });
        eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.sementes, falante: falanteFolha });
      }
    }

    // Dicas ao chegar perto dos 3 pontos das sementes
    if (estado.companhia === 'folha') {
      if (!sem.vento && !dados.falouDenteDeLeao && Math.hypot(p.x - DENTE_DE_LEAO_MADURO.x, p.z - DENTE_DE_LEAO_MADURO.z) <= 25) {
        dados = { ...dados, falouDenteDeLeao: true };
        mudou = true;
        eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.denteDeLeao, falante: falanteFolha });
      }
      if (!sem.agua && !dados.falouCoco && Math.hypot(p.x - COCO_LAGOA.x, p.z - COCO_LAGOA.z) <= 25) {
        dados = { ...dados, falouCoco: true };
        mudou = true;
        eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.coco, falante: falanteFolha });
      }
      if (nivel !== 'passeio' && !sem.bicho && !dados.falouTucano && Math.hypot(p.x - FRUTA_TUCANO.x, p.z - FRUTA_TUCANO.z) <= 25) {
        dados = { ...dados, falouTucano: true };
        mudou = true;
        eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.tucano, falante: falanteFolha });
      }
    }

    // 1. Vento: pousado <= 5 m do dente-de-leão maduro com Rajada dentro de ±35° do sudoeste (225°)
    if (!sem.vento && !dados.ventoVoando && estado.companhia === 'folha' && p.modo === 'chao') {
      const distDente = Math.hypot(p.x - DENTE_DE_LEAO_MADURO.x, p.z - DENTE_DE_LEAO_MADURO.z);
      const temRajada = Boolean(entrada?.rajada) && Boolean(estado.poderes?.includes?.('rajada'));
      if (distDente <= SOPRO_DENTE.raio && temRajada && difAnguloGraus(p.direcao ?? 0, SOPRO_DENTE.rumo) <= SOPRO_DENTE.folga) {
        const dest = terra[0] ?? ILHA_MISTERIOSA;
        dados = {
          ...dados,
          ventoVoando: {
            x: DENTE_DE_LEAO_MADURO.x,
            y: Math.max(4, (p.y ?? 2) + 2.5),
            z: DENTE_DE_LEAO_MADURO.z,
            destinoX: dest.x,
            destinoZ: dest.z,
          },
        };
        mudou = true;
        eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.sementesVoando, falante: falanteFolha });
      }
    }

    if (dados.ventoVoando && dt > 0) {
      const v = dados.ventoVoando;
      const dx = v.destinoX - v.x;
      const dz = v.destinoZ - v.z;
      const dist = Math.hypot(dx, dz) || 1;
      const passo = Math.min(dist, 8 * Math.max(0, dt));
      const nx = v.x + (dx / dist) * passo;
      const nz = v.z + (dz / dist) * passo;
      const chaoLocal = Math.max(0, alturaDaIlhaMisteriosa(nx, nz));
      const ny = dist > 30 ? Math.max(chaoLocal + 6, 26) : Math.max(chaoLocal + 2, 18 * (dist / 30));
      if (dist - passo <= 3) {
        dados = { ...dados, ventoVoando: null };
        sem = { ...sem, vento: true };
      } else {
        dados = { ...dados, ventoVoando: { ...v, x: arred1(nx), y: arred1(ny), z: arred1(nz) } };
      }
      mudou = true;
    }

    // 2. Água: coco viaja pela correnteza a 10 m/s
    if (dados.cocoViajando && dt > 0) {
      const novaDist = (dados.cocoViajando.dist ?? 0) + 10 * Math.max(0, dt);
      const pt = pontoNaCorrenteza(novaDist);
      if (pt.chegou) {
        dados = { ...dados, cocoViajando: null, cocoChegou: true };
        sem = { ...sem, agua: true };
        const resCoco = descobrir(proximo, 'coco-viajante', { dia, quadrado: quadradoDe(pt.x, pt.z) });
        if (resCoco.nova) {
          proximo = resCoco.estado;
          eventos.push({ tipo: 'descoberta', id: 'coco-viajante', entrada: resCoco.entrada });
        }
        eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.cocoChegou });
        eventos.push({ tipo: 'salvar' });
      } else {
        dados = { ...dados, cocoViajando: { dist: Math.round(novaDist * 10) / 10 } };
      }
      mudou = true;
    }

    // 3. Bicho: contagem da animação do tucano comendo a fruta
    if ((dados.tucanoComendo ?? 0) > 0 && dt > 0) {
      dados = { ...dados, tucanoComendo: Math.max(0, dados.tucanoComendo - dt) };
      mudou = true;
    }

    if (mudou) {
      const concluiu = sementesConcluidas(sem, nivel);
      if (concluiu) {
        const mudasFaltam = { ...(MUDAS_POR_NIVEL[nivel] ?? MUDAS_POR_NIVEL.aventura) };
        proximo = {
          ...proximo,
          ilhaNova: {
            ...proximo.ilhaNova,
            etapa: 'plantar',
            dados: { ...dados, sementes: sem, mudasFaltam },
          },
        };
        eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.plantar, falante: falanteFolha });
        eventos.push({ tipo: 'salvar' });
      } else {
        proximo = {
          ...proximo,
          ilhaNova: {
            ...proximo.ilhaNova,
            dados: { ...dados, sementes: sem },
          },
        };
      }
    }
    return { estado: proximo, eventos };
  }

  if (il.capitulo === 3 && il.etapa === 'ver' && (il.fase ?? 0) >= 3 && naIlha && !il.dados?.chocouFolha) {
    proximo = {
      ...proximo,
      ilhaNova: { ...il, dados: { ...il.dados, chocouFolha: true } },
    };
    eventos.push({ tipo: 'falaIlha', texto: FALAS_CAP3.ovoChoca, falante: falanteFolha });
    eventos.push({ tipo: 'cenaIlha', cena: 'choca', especie: 'folha' });
    return { estado: proximo, eventos };
  }

  if (il.capitulo === 4 && il.etapa === 'esperar' && !il.dados?.esperarVisto && dt > 0) {
    const tempoEsperar = (il.dados?.tempoEsperar ?? 0) + Math.max(0, dt);
    const esperarVisto = tempoEsperar >= 15;
    proximo = {
      ...proximo,
      ilhaNova: { ...il, dados: { ...il.dados, tempoEsperar, esperarVisto } },
    };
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

/** Acrescenta ao objeto da ilha os dados que camera, relva e espalhamento leem sem importar o pedaço. */
export function enriquecerIlhaExtra(ilha) {
  if (!ilha) return null;
  return Object.freeze({
    ...ilha,
    chegada: CHEGADA,
    praia: PRAIA_DO_BERCARIO,
    semCapim: Object.freeze({
      fumarolas: FUMAROLAS,
      riacho: RIACHO_DA_ILHA,
    }),
    plantas: plantasDaIlha(ilha.fase ?? 0),
  });
}

/** Cria a ilha extra pronta para `definirIlhasExtras` a partir de `estado.ilhaNova`. */
export function criarIlhaExtra(ilhaNova) {
  if (!ilhaNova?.aberta) return null;
  if (parte1Completa(ilhaNova)) {
    return enriquecerIlhaExtra(ilhaDaParte2(ilhaNova.parte2?.marcas ?? []));
  }
  const fase = Number.isInteger(ilhaNova.fase) ? Math.min(FASE_MAX_PARTE_1, Math.max(0, Math.floor(ilhaNova.fase))) : 0;
  if (fase < 1) return null;
  return enriquecerIlhaExtra(ilhaMisteriosa(fase));
}

const AMIGOS_SET = new Set(AMIGOS_IDS);
const limparInt = (v, min, max, fallback) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(v)));
};
const dentroDaIlhaNova = (x, z) => Number.isFinite(x)
  && Number.isFinite(z)
  && Math.hypot(x - ILHA_MISTERIOSA.x, z - ILHA_MISTERIOSA.z) <= ILHA_MISTERIOSA.raio * 1.15;

/** Normalizador completo de `ilhaNova` (usado por `salvar.js` quando o pedaço já está carregado). */
export function normalizarIlhaNovaCompleto(bruto, {
  normalizarNome = normalizarFilhote,
  limparDadosAmigo = d => (d && typeof d === 'object' && !Array.isArray(d) ? d : {}),
} = {}) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto) || bruto.aberta !== true) {
    return criarEstadoIlhaNova();
  }
  const dia = typeof bruto.dia === 'number' && Number.isFinite(bruto.dia)
    ? limparInt(bruto.dia, 1, 9999, 1)
    : null;
  const fase = limparInt(bruto.fase, 0, FASE_MAX_PARTE_1, 0);
  const capitulo = limparInt(bruto.capitulo, 0, 4, 0);
  const etapasValidas = ETAPAS_POR_CAPITULO[capitulo] ?? ETAPAS_POR_CAPITULO[0];
  const etapa = etapasValidas.includes(bruto.etapa) ? bruto.etapa : etapasValidas[0];

  const bercario = bruto.bercario
    && typeof bruto.bercario === 'object'
    && !Array.isArray(bruto.bercario)
    && dentroDaIlhaNova(bruto.bercario.x, bruto.bercario.z)
    ? { x: arred1(bruto.bercario.x), z: arred1(bruto.bercario.z) }
    : null;

  const filhotes = {};
  if (bruto.filhotes && typeof bruto.filhotes === 'object' && !Array.isArray(bruto.filhotes)) {
    for (const [especie, info] of Object.entries(bruto.filhotes)) {
      if (!AMIGOS_SET.has(especie) || !info || typeof info !== 'object' || Array.isArray(info)) continue;
      filhotes[especie] = {
        nome: normalizarNome(info.nome, NOMES_DE_FILHOTE[especie]?.[0] ?? 'Faísca'),
        dia: limparInt(typeof info.dia === 'number' ? info.dia : Number(info.dia), 1, 9999, 1),
      };
    }
  }

  const terra = [];
  if (Array.isArray(bruto.terra)) {
    for (const ponto of bruto.terra) {
      if (terra.length >= 3) break;
      if (!ponto || typeof ponto !== 'object' || Array.isArray(ponto)) continue;
      if (!dentroDaIlhaNova(ponto.x, ponto.z)) continue;
      terra.push({ x: arred1(ponto.x), z: arred1(ponto.z) });
    }
  }

  const mudas = [];
  if (Array.isArray(bruto.mudas)) {
    for (const item of bruto.mudas) {
      if (mudas.length >= MAX_MUDAS_ILHA) break;
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      if (!TIPOS_MUDA_VALIDOS.includes(item.tipo)) continue;
      if (!dentroDaIlhaNova(item.x, item.z)) continue;
      if (alturaDaIlhaMisteriosa(item.x, item.z) <= 0) continue;
      if (!foraDoLagoERiacho(item.x, item.z)) continue;
      mudas.push({ tipo: item.tipo, x: arred1(item.x), z: arred1(item.z) });
    }
  }

  const cicloSet = new Set(
    Array.isArray(bruto.ciclo) ? bruto.ciclo.filter(p => PASSOS_CICLO_VALIDOS.includes(p)) : [],
  );
  const ciclo = PASSOS_CICLO_VALIDOS.filter(p => cicloSet.has(p));

  const parte2 = normalizarParte2(bruto.parte2, { limparDadosAmigo });
  const parte2Ok = parte2Completa({ aberta: true, capitulo, etapa, parte2, filhotes });
  return {
    aberta: true,
    dia,
    fase,
    capitulo,
    etapa,
    dados: limparDadosAmigo(bruto.dados),
    bercario,
    filhotes,
    terra,
    mudas,
    ciclo,
    parte2,
    parte3: normalizarParte3(bruto.parte3, { limparDadosAmigo, parte2Ok, filhotes }),
  };
}

/** Resolve os pontos 3D das entradas da aba “Ilha Misteriosa” para `caderno.js`. */
export function pontosDaEntradaIlhaNova(o, contexto = null) {
  if (!o) return [];
  if (o.ponto === 'praia-bercario') {
    return [{ x: PRAIA_DO_BERCARIO.x, y: Math.max(0, alturaDoTerreno(PRAIA_DO_BERCARIO.x, PRAIA_DO_BERCARIO.z)) + 1.0, z: PRAIA_DO_BERCARIO.z }];
  }
  if (o.ponto === 'fumarola') {
    const f = FUMAROLAS[1];
    return [{ x: f.x, y: Math.max(0, alturaDoTerreno(f.x, f.z)) + 1.0, z: f.z }];
  }
  if (o.ponto === 'lago-cratera') {
    return [{ x: LAGO_DA_CRATERA.x, y: LAGO_DA_CRATERA.nivel, z: LAGO_DA_CRATERA.z }];
  }
  if (o.ponto === 'boca-riacho') {
    const [bx, bz] = RIACHO_DA_ILHA.pontos[RIACHO_DA_ILHA.pontos.length - 1];
    return [{ x: bx, y: Math.max(0, alturaDoTerreno(bx, bz)) + 1.0, z: bz }];
  }

  const il = contexto?.ilhaNova;
  if (!il) return [];
  if (o.ponto === 'bercario' && il.bercario) {
    return [{ x: il.bercario.x, y: Math.max(0, alturaDoTerreno(il.bercario.x, il.bercario.z)) + 0.5, z: il.bercario.z }];
  }
  if (o.ponto === 'circulo-1' && il.terra?.[0]) {
    const c = il.terra[0];
    return [{ x: c.x, y: Math.max(0, alturaDoTerreno(c.x, c.z)) + 0.5, z: c.z }];
  }
  if (o.ponto === 'coco' && il.dados?.posCoco) {
    const c = il.dados.posCoco;
    return [{ x: c.x, y: c.y ?? 0.8, z: c.z }];
  }
  if (o.ponto === 'filhote-brasa' && il.filhotes?.brasa) {
    const f = il.dados?.posFilhotes?.brasa ?? FUMAROLAS[1];
    return [{ x: f.x, y: Math.max(0, alturaDoTerreno(f.x, f.z)) + 0.8, z: f.z }];
  }
  if (o.ponto === 'filhote-nuvem' && il.filhotes?.nuvem) {
    const f = il.dados?.posFilhotes?.nuvem ?? LAGO_DA_CRATERA;
    return [{ x: f.x, y: Math.max(0, alturaDoTerreno(f.x, f.z)) + 0.8, z: f.z }];
  }
  if (o.ponto === 'filhote-folha' && il.filhotes?.folha && il.terra?.[0]) {
    const f = il.dados?.posFilhotes?.folha ?? il.terra[0];
    return [{ x: f.x, y: Math.max(0, alturaDoTerreno(f.x, f.z)) + 0.8, z: f.z }];
  }
  return [];
}

function passoEfetivoIlha(estado) {
  const il = estado?.ilhaNova;
  if (!il?.aberta) return '0.mar';
  const cap = il.capitulo ?? 0;
  let etapa = il.etapa ?? 'mar';
  const amigoCap = AMIGO_DO_CAPITULO[cap];
  if (amigoCap && estado?.companhia !== amigoCap && ['medir', 'ovos', 'nuvens', 'folhas', 'sementes', 'plantar'].includes(etapa)) {
    etapa = 'chamar';
  }
  return `${cap}.${etapa}`;
}

function chavePistaIlha(estado) {
  const chave = passoEfetivoIlha(estado);
  const cap = estado?.ilhaNova?.capitulo ?? 0;
  const amigoCap = AMIGO_DO_CAPITULO[cap];
  if (chave === `${cap}.chamar` && amigoCap && estado?.companhia === amigoCap) {
    return `${cap}.voar`;
  }
  return chave;
}

export function temPistaIlha(estado) {
  const il = estado?.ilhaNova;
  if (parte2Completa(il)) return temPistaParte3(estado);
  if (parte1Completa(il)) return temPistaParte2(estado);
  return Boolean(il?.aberta && (il.capitulo < 4 || !il.dados?.esperarVisto));
}

export function alvoDaIlhaNova(estado, { lugarPorId } = {}) {
  if (parte2Completa(estado?.ilhaNova)) {
    return alvoDaParte3(estado, { lugarPorId });
  }
  if (parte1Completa(estado?.ilhaNova)) {
    return alvoDaParte2(estado, { lugarPorId });
  }
  const chave = chavePistaIlha(estado);
  const [bocaX, bocaZ] = RIACHO_DA_ILHA.pontos[RIACHO_DA_ILHA.pontos.length - 1];
  const boca = { x: bocaX, z: bocaZ };
  switch (chave) {
    case '0.mar':
      return { x: -330, y: 4, z: 470, nome: 'Mar borbulhando' };
    case '0.dormir':
    case '2.dormir':
    case '3.dormir-terra':
    case '3.dormir-verde':
      return lugarPorId?.('ninho') ?? null;
    case '0.ver':
    case '1.voar':
    case '2.voar':
    case '3.voar':
    case '3.ver':
      return { x: CHEGADA.x, y: 12, z: CHEGADA.z, nome: 'Ilha Misteriosa' };
    case '0.pousar':
    case '1.medir':
    case '1.ovos':
    case '1.nome':
      return { x: PRAIA_DO_BERCARIO.x, y: 3, z: PRAIA_DO_BERCARIO.z, nome: 'Praia do berçário' };
    case '0.amigos':
      return { x: CHEGADA.x, y: 4, z: CHEGADA.z, nome: 'Praia da Ilha Misteriosa' };
    case '1.chamar': {
      const p = POLEIROS_SANTUARIO.brasa;
      return { x: p.x, y: alturaDoTerreno(p.x, p.z) + 3, z: p.z, nome: 'Poleiro do brasa' };
    }
    case '2.chamar': {
      const p = POLEIROS_SANTUARIO.nuvem;
      return { x: p.x, y: alturaDoTerreno(p.x, p.z) + 3, z: p.z, nome: 'Poleiro do nuvem' };
    }
    case '2.nuvens': {
      const pos = estado?.posicao ?? { x: ILHA_MISTERIOSA.x, z: ILHA_MISTERIOSA.z };
      const abertas = (estado?.ilhaNova?.dados?.nuvens ?? []).filter(n => !n.parada);
      let nuvem = abertas[0] ?? null;
      let melhorD = Infinity;
      for (const n of abertas) {
        const d = Math.hypot(n.x - pos.x, n.z - pos.z);
        if (d < melhorD) { melhorD = d; nuvem = n; }
      }
      return nuvem
        ? { x: nuvem.x, y: nuvem.y ?? 70, z: nuvem.z, nome: 'Nuvem' }
        : { x: ILHA_MISTERIOSA.x, y: 84, z: ILHA_MISTERIOSA.z, nome: 'Ilha Misteriosa' };
    }
    case '2.chuva':
    case '2.nome':
      return { x: ILHA_MISTERIOSA.x, y: 45, z: ILHA_MISTERIOSA.z, nome: 'Ilha Misteriosa' };
    case '2.ver':
      return { x: boca.x, y: 4, z: boca.z, nome: 'Boca do riacho' };
    case '3.chamar': {
      const p = POLEIROS_SANTUARIO.folha;
      return { x: p.x, y: alturaDoTerreno(p.x, p.z) + 3, z: p.z, nome: 'Poleiro da folha' };
    }
    case '3.folhas': {
      const dados = estado?.ilhaNova?.dados;
      if (dados?.carregando === 'folhas' && Array.isArray(dados.circulos)) {
        const falta = dados.circulos.find(c => !c.comFolhas) ?? dados.circulos[0];
        if (falta) return { x: falta.x, y: 12, z: falta.z, nome: 'Círculo de pedras' };
      }
      return lugarPorId?.('circulo-de-cogumelos') ?? { x: CIRCULO_COGUMELOS.x, y: 4, z: CIRCULO_COGUMELOS.z, nome: 'Círculo de Cogumelos' };
    }
    case '3.sementes': {
      const dados = estado?.ilhaNova?.dados;
      const sem = dados?.sementes ?? {};
      const nivelEst = estado?.nivel ?? 'aventura';
      if (!sem.vento) {
        return { x: DENTE_DE_LEAO_MADURO.x, y: 8, z: DENTE_DE_LEAO_MADURO.z, nome: 'Dente-de-leão' };
      }
      if (!sem.agua) {
        return dados?.carregando === 'coco'
          ? { x: BOCA_CORRENTEZA.x, y: 2, z: BOCA_CORRENTEZA.z, nome: 'Boca da correnteza' }
          : { x: COCO_LAGOA.x, y: 4, z: COCO_LAGOA.z, nome: 'Coqueiro da Lagoa' };
      }
      if (nivelEst !== 'passeio' && !sem.bicho) {
        if (dados?.carregando === 'fruta') {
          const terra0 = estado?.ilhaNova?.terra?.[0] ?? { x: -290.7, z: 399.2 };
          return { x: terra0.x, y: 15, z: terra0.z, nome: 'Círculo de terra' };
        }
        return { x: FRUTA_TUCANO.x, y: 4, z: FRUTA_TUCANO.z, nome: 'Fruta do tucano' };
      }
      const terra0 = estado?.ilhaNova?.terra?.[0] ?? { x: -290.7, z: 399.2 };
      return { x: terra0.x, y: 15, z: terra0.z, nome: 'Círculo de terra' };
    }
    case '3.plantar': {
      const prox = proximaMuda(estado?.ilhaNova?.dados?.mudasFaltam);
      if (prox === 'coqueiro') {
        return { x: PRAIA_DO_BERCARIO.x, y: 3, z: PRAIA_DO_BERCARIO.z, nome: 'Areia perto do mar' };
      }
      const terra = estado?.ilhaNova?.terra ?? [];
      const alvoTerra = prox === 'samambaia' && (estado?.nivel ?? 'aventura') === 'desafio'
        ? (circuloMaisPertoDoRiacho(terra) ?? terra[0])
        : terra[0];
      return alvoTerra
        ? { x: alvoTerra.x, y: 15, z: alvoTerra.z, nome: 'Círculo de terra' }
        : { x: -290.7, y: 15, z: 399.2, nome: 'Círculo de terra' };
    }
    case '3.nome':
      return { x: PRAIA_DO_BERCARIO.x, y: 4, z: PRAIA_DO_BERCARIO.z, nome: 'Ilha Misteriosa' };
    case '4.esperar':
    default:
      return null;
  }
}

export function textoDaPistaIlha(estado, nivelValido, { pos, alvo, rumoEntre } = {}) {
  if (parte2Completa(estado?.ilhaNova)) {
    return textoDaPistaParte3(estado, nivelValido, { pos, alvo, rumoEntre });
  }
  if (parte1Completa(estado?.ilhaNova)) {
    return textoDaPistaParte2(estado, nivelValido, { pos, alvo, rumoEntre });
  }
  const chave = chavePistaIlha(estado);
  const il = estado?.ilhaNova ?? {};
  const modelo = PISTAS_ILHA_NOVA[chave] ?? PISTAS_ILHA_NOVA['4.esperar'];
  const nuvensRest = (il.dados?.nuvens ?? []).filter(n => !n.parada).length;
  const folhasRest = (il.dados?.circulos ?? []).filter(c => !c.comFolhas).length;
  const mudasRest = Object.values(il.dados?.mudasFaltam ?? {}).reduce((s, v) => s + Math.max(0, v || 0), 0);
  const nRest = chave === '3.folhas' ? folhasRest : (chave === '3.plantar' ? mudasRest : nuvensRest);
  const textoBase = formatarFala(modelo, {
    n: Math.max(1, nRest || 1),
    faltam: sementesFaltamTexto(il.dados, nivelValido),
  });
  const nuvemUnicaDesafio = nivelValido === 'desafio' && chave === '2.nuvens' && nuvensRest === 1;
  const texto = nuvemUnicaDesafio
    ? 'Empurre as nuvens com a Rajada até o alto da Ilha Misteriosa. A última está a noroeste da ilha!'
    : textoBase;
  const alvoIlha = nuvemUnicaDesafio ? null : alvo;
  const rumoIlha = alvoIlha && rumoEntre ? rumoPorExtenso(rumoEntre(pos, alvoIlha)) : null;
  const quadIlha = alvoIlha ? quadradoDe(alvoIlha.x, alvoIlha.z) : null;
  const textoNivel = nivelValido === 'aventura' && alvoIlha && !texto.includes(quadIlha)
    ? `${texto} Quadrado ${quadIlha} (rumo ${rumoIlha}).`
    : texto;
  const yAlvo = alvoIlha ? (alvoIlha.y ?? Math.max(0, alturaDoTerreno(alvoIlha.x, alvoIlha.z)) + 4) : null;
  return {
    id: 'ilha',
    texto: textoNivel,
    guia: nivelValido === 'passeio' && alvoIlha ? { x: alvoIlha.x, y: yAlvo, z: alvoIlha.z } : null,
    quadrado: nivelValido === 'desafio' || !alvoIlha ? null : quadIlha,
    rumo: rumoIlha,
    marco: nivelValido === 'desafio' || !alvoIlha ? null : {
      x: alvoIlha.x,
      z: alvoIlha.z,
      figura: 'ilha',
      rotulo: `${quadIlha} ?`,
    },
  };
}

registrarExpansaoPura({
  ILHA_MISTERIOSA,
  CHEGADA,
  PRAIA_DO_BERCARIO,
  FUMAROLAS,
  RIACHO_DA_ILHA,
  FAIXA_DOS_OVOS,
  temperaturaDaAreia,
  plantasDaIlha,
  OVOS_INFO,
  PISTAS_ILHA_NOVA,
  criarIlhaExtra,
  normalizarIlhaNovaCompleto,
  pontosDaEntradaIlhaNova,
  acaoIlhaNovaPerto,
  executarAcaoIlhaNova,
  atualizarIlhaNova,
  temPistaIlha,
  alvoDaIlhaNova,
  textoDaPistaIlha,
  criarEstadoParte2,
  criarEstadoParte3,
  parte1Completa,
  parte2Completa,
  abrirParte3SeNaHora,
  fecharCenaParte3,
  escolherAmigoParte2,
  precisaConfirmarTrocaParte2,
  atualizarParte2,
  ilhaDaParte2,
  leituraProfundimetro,
  leituraTermometroFrio,
  sonoMudaChaoParte2,
  sonoMudaHistoriaParte2,
  aplicarSonoParte2,
  responderPerguntaSol,
  responderPerguntaFrio,
  responderPerguntaLua,
  diaDaProximaLuaCheia,
  opcoesLuaCheia,
  ehDormirLuaCheia,
  rotuloDormirParte2,
  dormirAteLuaCheia,
  tratarAcaoHudParte2,
  marcarQuemComeQuemVisto,
  confirmarNomeFilhote,
  posicaoHomeFilhoteParte2,
});
