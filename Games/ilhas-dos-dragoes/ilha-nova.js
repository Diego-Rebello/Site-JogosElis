// ilha-nova.js — regras puras da Ilha Misteriosa: conclusão do jogo base, abertura e fases (PURO).

import { LUGARES, quadradoDe } from './mundo.js';
import { ENTRADAS_ORIGINAIS } from './dados.js';
import { ILHA_MISTERIOSA, PRAIA_DO_BERCARIO } from './ilha-misteriosa.js';
import { descobrir } from './caderno.js';
import { ESTRELAS_DO_MUNDO } from './estrelas.js';
import { SEGREDOS_DADOS } from './segredos.js';
import { AMIGOS_IDS } from './amigos.js';
import { PODERES_INFO } from './poderes.js';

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

export const PISTAS_ILHA_NOVA = Object.freeze({
  '0.mar': 'Senti o chão tremer esta noite. O mar a sudoeste do Ninho está borbulhando! Quadrado C7.',
  '0.dormir': 'Uma ilha pode estar nascendo! Durma no Ninho e venha ver amanhã.',
  '0.ver': 'Venha ver o que aconteceu no C7!',
  '0.pousar': 'Pouse na areia preta da ilha nova.',
  '0.amigos': 'Os seus amigos estão chegando à Ilha Misteriosa!',
  '1.chamar': 'Chame o dragão-brasa no Santuário para voar com você até a Ilha Misteriosa.',
  '1.medir': 'Pouse na areia preta e leia o termômetro. O dragão-brasa quer a areia nem quente nem fria.',
  '1.ovos': 'Veja os amigos no berçário da Ilha Misteriosa!',
  '1.nome': 'Escolha o nome do novo filhote!',
  '2.chamar': 'Chame o dragão-nuvem no Santuário. Os filhotes vão precisar de água!',
  '2.nuvens': 'Empurre as nuvens com a Rajada até o alto da Ilha Misteriosa. Faltam {n}.',
  '2.chuva': 'Está chovendo na Ilha Misteriosa!',
  '2.nome': 'Escolha o nome do filhote da nuvem!',
  '2.dormir': 'Choveu na ilha! Durma e veja amanhã para onde a água foi.',
  '2.ver': 'Vá ver a cratera e o riacho da Ilha Misteriosa.',
  '3.chamar': 'Chame o dragão-folha no Santuário. A ilha precisa de terra!',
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
 * Ao carregar um mundo: as cenas curtas não são gravadas. Se o jogo fechou no meio da cena dos
 * amigos, a etapa `amigos` ficaria parada para sempre (nada no mundo a faz andar), então ela já
 * volta no capítulo 1. A cena da chegada não precisa disso: a etapa dela já é `pousar`.
 */
export function retomarAoCarregar(estado) {
  return concluirCenaAmigos(estado);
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
