// alem-fase5.js — regras puras da Fase 5 (“O Dragão-Névoa”) do “Além da névoa”.
//
// Reúne N5A (os três rumos), N5B (aproximação, susto e 3 presentes), N5C (conversa, nome e cena final)
// e N5D (morro dormindo no mar em 1 de cada 3 dias).

import { descobrir } from './caderno.js';
import { criarEstadoCasas, diaAbreAposOMapa } from './casas-base.js';
import { folhaDe, centroDoQuadradoDasFolhas, quadradoDasFolhas } from './folhas.js';
import { FAROIS_ALEM, estadoDaIlha, pistaDoPasso, tituloDoPasso } from './alem-ilhas.js';
import {
  COLISOES_DRAGAO_NEVOA, ILHA_DA_NEVOA, LUGARES_NEVOA, QUADRADOS_MORRO_MAR,
} from './ilha-da-nevoa.js';
import { LUGARES_PEGADAS } from './ilha-das-pegadas.js';
import { LUGARES_JARDIM } from './jardim-gigante.js';
import { LUGARES_AZUL } from './buraco-azul.js';
import { PECAS_DO_ACAMPAMENTO } from './travessia.js';
import { alturaDoTerreno, quadradoDe } from './mundo.js';

export const RUMOS_CERTOS = Object.freeze({
  pegadas: 90,
  jardim: 135,
  azul: 45,
});

export const RUMOS_POSSIVEIS = Object.freeze([0, 45, 90, 135, 180, 225, 270, 315]);

export const RUMOS_OPCOES_AVENTURA = Object.freeze({
  pegadas: Object.freeze([45, 90, 135]),
  jardim: Object.freeze([90, 135, 225]),
  azul: Object.freeze([45, 135, 315]),
});

export const FAROIS_META = Object.freeze([
  Object.freeze({ id: 'pegadas', nome: 'Ilha das Pegadas', cor: '#d9534f', dash: '', x: FAROIS_ALEM.pegadas.x, z: FAROIS_ALEM.pegadas.z }),
  Object.freeze({ id: 'jardim', nome: 'Jardim Gigante', cor: '#4aa35a', dash: '14 8', x: FAROIS_ALEM.jardim.x, z: FAROIS_ALEM.jardim.z }),
  Object.freeze({ id: 'azul', nome: 'Buraco Azul', cor: '#2b7cc4', dash: '4 8', x: FAROIS_ALEM.azul.x, z: FAROIS_ALEM.azul.z }),
]);

export const NOMES_RUMOS = Object.freeze({
  0: 'norte',
  45: 'nordeste',
  90: 'leste',
  135: 'sudeste',
  180: 'sul',
  225: 'sudoeste',
  270: 'oeste',
  315: 'noroeste',
});

export const PRESENTES_NECESSARIOS = Object.freeze(['ramo', 'flor', 'concha']);

export const PRESENTES_INFO = Object.freeze({
  ramo: Object.freeze({ id: 'ramo', artigo: 'o', nome: 'ramo do vale', ilha: 'Ilha das Pegadas', naIlha: 'na Ilha das Pegadas', x: LUGARES_PEGADAS.ramo.x, z: LUGARES_PEGADAS.ramo.z }),
  flor: Object.freeze({ id: 'flor', artigo: 'a', nome: 'flor caída', ilha: 'Jardim Gigante', naIlha: 'no Jardim Gigante', x: LUGARES_JARDIM.florPresente.x, z: LUGARES_JARDIM.florPresente.z }),
  concha: Object.freeze({ id: 'concha', artigo: 'a', nome: 'concha que brilha', ilha: 'Buraco Azul', naIlha: 'no Buraco Azul', x: LUGARES_AZUL.concha.x, y: LUGARES_AZUL.concha.y, z: LUGARES_AZUL.concha.z }),
});

export const SUGGESTIONS_FALLBACK = Object.freeze(['Sereno', 'Nimbo', 'Vovô']);
export const SUGESTOES_NOME_NEVOA = Object.freeze(['Sereno', 'Nimbo', 'Vovô']);

export const FALAS_CONVERSA_NEVOA = Object.freeze([
  'Você não correu.',
  'Eu era grande demais. Todo mundo corria.',
  'Aí eu fiz a névoa, para ninguém precisar correr.',
  'Faz mil anos que ninguém me chama. Acho que eu nem tenho nome…',
]);

export const FALAS_FASE5 = Object.freeze({
  comeco: 'Quem é tímido gosta de presente. O que você guardou das três ilhas?',
  sustoPrimeiro: 'Ele se assustou. Pouse longe e vá devagar.',
  sustoDepois: 'Está tudo bem, ele volta. Espere um pouquinho, sem se mexer.',
  avisoElis: 'Ele vai olhar. Fique paradinha!',
  avisoGenerico: 'Ele vai olhar. Fique sem se mexer!',
  presentes: Object.freeze(['…', 'Isso é… para mim?', 'Você não correu.']),
  depoisNome: nome => `${nome}… ${nome}! Eu tenho nome.`,
  naoPrecisaNevoa: 'Então não preciso mais de tanta névoa.',
  chegada14: 'Que tamanho de amigo você arranjou!',
  cartaoFinal: 'O mapa inteiro. Duas folhas, três faróis e um amigo enorme.',
});

const FALANTE_FOLHA_PUBLICO = Object.freeze({ nome: 'Dragão-folha', figura: 'pinheiro' });
export const DURACAO_CENA_FINAL = 40;
/** Segundo da cena final em que os 14 terminam de pousar e o dragão-folha fala (`quadroDaCena`: 0,28 a 0,70 de 40 s). */
export const MOMENTO_DA_CHEGADA = 28;
export const FALA_DA_CHEGADA = Object.freeze({
  tipo: 'falaIlha', falante: FALANTE_FOLHA_PUBLICO, texto: 'Que tamanho de amigo você arranjou!', duracao: 6, chave: 'nevoa-14',
});
export const RAIO_SUSTO = 120;
export const RAIO_OLHO = 80;
export const RAIO_VOO_PERTO = 25;
export const RAIO_APROXIMACAO = 55;
export const RAIO_MARCA_PRESENTE = 6;
export const DURACAO_SUSTO = 3;
export const DURACAO_CABECA_ERGUIDA = 2.5;

const FALANTE_CORUJA = Object.freeze({ nome: 'Coruja', figura: 'coruja' });
const falanteNevoa = estado => ({ nome: estado?.alem?.nome || 'Dragão-Névoa', figura: 'dragao-nevoa' });

function ehElis(estado) {
  const n = String(estado?.crianca?.nome ?? estado?.nomeCrianca ?? 'Elis').trim().toLowerCase();
  return !n || n === 'elis';
}

export function quadradoDaIlhaNevoa() {
  return quadradoDasFolhas(ILHA_DA_NEVOA.x, ILHA_DA_NEVOA.z);
}

/** Avalia qualquer uma das 512 combinações dos 3 rumos. Nunca diz "errado" e nunca fica vazia. */
export function avaliarTresRumos(rumos = {}) {
  const p = rumos?.pegadas;
  const j = rumos?.jardim;
  const a = rumos?.azul;
  if (p === undefined || p === null || j === undefined || j === null || a === undefined || a === null) {
    return {
      ok: false,
      tipo: 'incompleto',
      quadrado: null,
      errado: null,
      dica: 'Escolha um lado em cada farol. A ilha escondida fica à direita, no meio do mapa: aponte as três linhas para lá.',
    };
  }
  const certo = quadradoDaIlhaNevoa();
  if (p === RUMOS_CERTOS.pegadas && j === RUMOS_CERTOS.jardim && a === RUMOS_CERTOS.azul) {
    return {
      ok: true,
      tipo: 'certo',
      quadrado: certo,
      errado: null,
      dica: 'As três se cruzam num lugar só!',
    };
  }
  // Cruzamento ao contrário sobre a Ilha das Pegadas (achado W13).
  if ((p === 90 || p === 270) && j === 225 && a === 315) {
    return {
      ok: false,
      tipo: 'reverso',
      quadrado: null,
      errado: null,
      dica: 'Elas se cruzam, mas essa ilha você já conhece. E se a névoa estiver indo, e não vindo?',
    };
  }
  const errados = [];
  if (p !== RUMOS_CERTOS.pegadas) errados.push('pegadas');
  if (j !== RUMOS_CERTOS.jardim) errados.push('jardim');
  if (a !== RUMOS_CERTOS.azul) errados.push('azul');
  if (errados.length === 1) {
    const f = FAROIS_META.find(item => item.id === errados[0]);
    return {
      ok: false,
      tipo: 'duas-certas',
      quadrado: null,
      errado: errados[0],
      dica: `Duas já se encontram. Olhe de novo a do farol ${f?.nome ?? errados[0]}.`,
    };
  }
  return {
    ok: false,
    tipo: 'nao-cruza',
    quadrado: null,
    errado: null,
    dica: 'Ainda não se cruzam. A ilha escondida fica à direita, no meio do mapa: aponte as três linhas para lá.',
  };
}

/** Grava o rumo escolhido para um farol em `alem.rumos`. */
export function definirRumoNaMesa(estado, farolId, graus) {
  if (!estado?.alem || !['pegadas', 'jardim', 'azul'].includes(farolId)) return estado;
  const g = ((Math.round(Number(graus) / 45) * 45) % 360 + 360) % 360;
  return {
    ...estado,
    alem: {
      ...estado.alem,
      rumos: {
        ...(estado.alem.rumos ?? {}),
        [farolId]: g,
      },
    },
  };
}

/** Confere o clique/Enter no quadrado durante a etapa `tres-rumos` (só abre O5 com os 3 rumos certos). */
export function tentarQuadradoTresRumos(estado, quadrado) {
  const rumos = estado?.nivel === 'passeio'
    ? { ...RUMOS_CERTOS, ...(estado?.alem?.rumos ?? {}) }
    : (estado?.alem?.rumos ?? {});
  const av = avaliarTresRumos(rumos);
  if (!av.ok) {
    return { acertou: false, dica: av.dica, estado, eventos: [] };
  }
  const certo = quadradoDaIlhaNevoa();
  if (quadrado !== certo) {
    return {
      acertou: false,
      dica: `Aí é o ${quadrado}. Siga as três linhas até o quadrado onde elas se encontram.`,
      estado,
      eventos: [],
    };
  }
  const mesa = [...new Set([...(estado.alem.mesa ?? []), 'nevoa'])];
  let proximo = {
    ...estado,
    alem: {
      ...estado.alem,
      etapa: 'morro',
      mesa,
      rumos: { ...RUMOS_CERTOS },
      dados: { sustoT: 0, sustosTotal: 0, sustosTrecho: 0, cabecaEstado: 'baixa', cabecaT: 0, erguidasNoTrecho: 0, ultimoTrecho: 0 },
    },
  };
  const eventos = [];
  const desc = descobrir(proximo, 'ilha-escondida', {
    dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
    quadrado: certo,
  });
  if (desc.nova) {
    proximo = desc.estado;
    eventos.push({ tipo: 'descoberta', id: 'ilha-escondida', entrada: desc.entrada });
  }
  eventos.push(
    { tipo: 'falaIlha', falante: FALANTE_CORUJA, texto: FALAS_FASE5.comeco, duracao: 7, chave: 'nevoa-comeco' },
    { tipo: 'salvar' },
  );
  return { acertou: true, dica: '', estado: proximo, eventos };
}

/** Se os 3 faróis estão acesos e as 3 ilhas estão no `fim`, promove `duas-ilhas` → `tres-rumos`. */
export function promoverParaTresRumosSePronto(estado) {
  if (!estado?.alem?.aberta || estado.alem.etapa !== 'duas-ilhas') return estado;
  const farois = Array.isArray(estado.alem.farois) ? estado.alem.farois : [];
  if (!['pegadas', 'jardim', 'azul'].every(id => farois.includes(id))) return estado;
  if (!['pegadas', 'jardim', 'azul'].every(id => estadoDaIlha(estado, id).etapa === 'fim')) return estado;
  return {
    ...estado,
    alem: {
      ...estado.alem,
      etapa: 'tres-rumos',
    },
  };
}

/** Presentes que ainda não foram guardados nem entregues. */
export function presentesFaltando(estado) {
  const pres = estado?.alem?.presentes ?? {};
  return PRESENTES_NECESSARIOS.filter(id => pres[id] !== 'guardado' && pres[id] !== 'entregue');
}

/** Presentes já entregues nas marcas do Dragão-Névoa. */
export function presentesEntregues(estado) {
  const pres = estado?.alem?.presentes ?? {};
  return PRESENTES_NECESSARIOS.filter(id => pres[id] === 'entregue');
}

/** Verdadeiro quando ela já tem (ou entregou) os 3 presentes. */
export function todosPresentesComEla(estado) {
  return presentesFaltando(estado).length === 0;
}

/** Posição do Dragão-Névoa: na ilha em O5 ou, depois do `fim` em 1 de cada 3 dias, dormindo no mar livre. */
export function posicaoDoDragaoNevoa(estado) {
  const dia = Math.max(1, Math.floor(estado?.relogio?.dia ?? 1));
  if (estado?.alem?.etapa === 'fim' && dia % 3 === 0) {
    const q = QUADRADOS_MORRO_MAR[Math.floor(dia / 3) % QUADRADOS_MORRO_MAR.length];
    const c = centroDoQuadradoDasFolhas(q) ?? { x: ILHA_DA_NEVOA.x, z: ILHA_DA_NEVOA.z };
    return { x: c.x, y: -1.2, z: c.z, giro: -Math.PI / 2, noMar: true, quadrado: q };
  }
  return {
    x: LUGARES_NEVOA.dragao.x,
    y: LUGARES_NEVOA.dragao.altura,
    z: LUGARES_NEVOA.dragao.z,
    giro: -Math.PI / 2,
    noMar: false,
    quadrado: quadradoDaIlhaNevoa(),
  };
}

/**
 * Empurra `pos` horizontalmente para fora dos cilindros locais do corpo, rabo e patas do Dragão-Névoa.
 * Nunca altera `y` para não jogar o dragão dela para cima nem para baixo.
 */
export function empurrarForaDoDragaoNevoa(pos, centro = LUGARES_NEVOA.dragao, giro = -Math.PI / 2) {
  if (!pos || !centro) return pos;
  const cos = Math.cos(giro);
  const sin = Math.sin(giro);
  let { x, z } = pos;
  let mudou = false;
  for (const c of COLISOES_DRAGAO_NEVOA) {
    const cy = centro.y ?? 6;
    if (pos.y > cy + c.altura) continue;
    const wx = centro.x + c.dx * cos + c.dz * sin;
    const wz = centro.z - c.dx * sin + c.dz * cos;
    const dx = x - wx;
    const dz = z - wz;
    const d = Math.hypot(dx, dz);
    const min = c.raio + 1.4;
    if (d < min) {
      const nx = d > 0.001 ? dx / d : -1;
      const nz = d > 0.001 ? dz / d : 0;
      x = wx + nx * min;
      z = wz + nz * min;
      mudou = true;
    }
  }
  return mudou ? { ...pos, x, z } : pos;
}

/** O que fazer agora no fim da história: a Mesa, os presentes, o Dragão-Névoa e o nome. */
export function pistaDaFase5(estado, nivel = 'aventura', { rumoEntre } = {}) {
  const etapa = estado?.alem?.etapa;
  const montar = (passo, texto, alvo, figura) => pistaDoPasso({
    estado, titulo: tituloDoPasso('nevoa', passo), texto, alvo, figura, rumoEntre,
    y: alvo ? (alvo.y ?? Math.max(0, alturaDoTerreno(alvo.x, alvo.z))) + 2 : 0,
  });
  if (etapa === 'tres-rumos') {
    return montar('mesa', nivel === 'passeio'
      ? 'Os 3 faróis estão acesos! Na Mesa do Mapa, aperte E e clique onde as três linhas se cruzam.'
      : 'Os 3 faróis estão acesos! Na Mesa do Mapa, aperte E e aponte as três linhas para a ilha escondida.',
    PECAS_DO_ACAMPAMENTO.mesa, 'barraca');
  }
  if (etapa === 'morro') {
    const faltam = presentesFaltando(estado);
    if (faltam.length > 0) {
      const info = PRESENTES_INFO[faltam[0]];
      const tem = PRESENTES_NECESSARIOS.length - faltam.length;
      return montar(
        'presentes',
        `Junte 3 presentes para o dragão escondido. Agora, pegue ${info.artigo} ${info.nome}, ${info.naIlha}: chegue perto e aperte E. Você tem ${tem} de 3.`,
        info, 'brilho',
      );
    }
    const entregues = presentesEntregues(estado).length;
    const alvo = LUGARES_NEVOA.marcas[Math.min(entregues, LUGARES_NEVOA.marcas.length - 1)] ?? LUGARES_NEVOA.praia;
    return montar(
      'morro',
      `Pouse longe do morro e ande bem devagar até a marca no chão. Aperte E para deixar o presente. Se ele erguer a cabeça, pare! Já deixou ${entregues} de 3.`,
      alvo, 'morro',
    );
  }
  if (etapa === 'nome') {
    return montar('nome', 'Ele quer conversar com você! Chegue perto dele e aperte E.', LUGARES_NEVOA.cabeca, 'morro');
  }
  if (etapa === 'festa') return montar('', 'A névoa está se abrindo!', null, 'nevoa');
  return null;
}

function acionarSusto(estado, dados, eventos) {
  const sustosTotal = (dados.sustosTotal ?? 0) + 1;
  const sustosTrecho = (dados.sustosTrecho ?? 0) + 1;
  const proxDados = {
    ...dados,
    sustoT: DURACAO_SUSTO,
    sustosTotal,
    sustosTrecho,
    cabecaEstado: 'baixa',
    cabecaT: 0,
  };
  eventos.push({
    tipo: 'falaIlha',
    falante: FALANTE_CORUJA,
    texto: sustosTotal === 1 ? FALAS_FASE5.sustoPrimeiro : FALAS_FASE5.sustoDepois,
    duracao: 6,
    chave: 'nevoa-susto',
  });
  return {
    estado: {
      ...estado,
      alem: { ...estado.alem, dados: proxDados },
    },
    eventos,
  };
}

/** Dispara susto se ela usar sopro livre perto do morro na etapa `morro`. */
export function registrarSoproFase5(estado) {
  const p = estado?.posicao;
  if (!p || estado?.alem?.etapa !== 'morro' || folhaDe(p.x) !== 2) return { estado, eventos: [] };
  const d = Math.hypot(p.x - LUGARES_NEVOA.cabeca.x, p.z - LUGARES_NEVOA.cabeca.z);
  const dados = estado.alem.dados ?? {};
  if (d >= RAIO_SUSTO || (dados.sustoT ?? 0) > 0) return { estado, eventos: [] };
  return acionarSusto(estado, dados, []);
}

/** Atualiza a aproximação, respiração, olho, sustos e colisão do Dragão-Névoa a cada quadro. */
export function atualizarFase5(estado, entrada = {}, dt = 0.016) {
  const a = estado?.alem;
  const p = estado?.posicao;
  if (!a?.aberta || !p || folhaDe(p.x) !== 2) return { estado, eventos: [] };

  let proximo = estado;
  const eventos = [];

  // Colisão física com corpo/rabo/patas (tanto na ilha quanto quando ele dorme no mar no `fim`).
  if (['morro', 'nome', 'festa', 'fim'].includes(a.etapa)) {
    const posD = posicaoDoDragaoNevoa(proximo);
    const fora = empurrarForaDoDragaoNevoa(p, posD, posD.giro);
    if (fora !== p) {
      proximo = { ...proximo, posicao: fora };
    }
  }

  if (a.etapa !== 'morro') return { estado: proximo, eventos };

  const dCabeca = Math.hypot(proximo.posicao.x - LUGARES_NEVOA.cabeca.x, proximo.posicao.z - LUGARES_NEVOA.cabeca.z);
  const dados = { ...(proximo.alem.dados ?? {}) };
  let sustoT = Math.max(0, (dados.sustoT ?? 0) - dt);
  dados.sustoT = sustoT;

  const moveuDist = dados.ultimoX !== undefined && dados.ultimoZ !== undefined
    ? Math.hypot(proximo.posicao.x - dados.ultimoX, proximo.posicao.z - dados.ultimoZ)
    : 0;
  // Virar parada não é andar: só o passo (ou a tecla de andar) conta com a cabeça erguida.
  const andouNoQuadro = moveuDist > 0.05 || Math.abs(entrada?.frente ?? 0) > 0.1;
  dados.ultimoX = proximo.posicao.x;
  dados.ultimoZ = proximo.posicao.z;

  const trechoAtual = presentesEntregues(proximo).length;
  if (dados.ultimoTrecho !== trechoAtual) {
    dados.ultimoTrecho = trechoAtual;
    dados.erguidasNoTrecho = 0;
    dados.sustosTrecho = 0;
    dados.cabecaEstado = 'baixa';
    dados.cabecaT = 0;
  }

  const vel = proximo.posicao.velocidade ?? 0;
  const rajada = Boolean(entrada?.rajada || proximo.posicao.rajada);
  const sopro = Boolean(entrada?.soproUsado);

  if (dCabeca < RAIO_SUSTO && sustoT <= 0) {
    const voandoRapido = proximo.posicao.modo === 'voo' && vel > 12;
    const voandoPerto = proximo.posicao.modo === 'voo' && dCabeca < RAIO_VOO_PERTO;
    const mexeuErguida = dados.cabecaEstado === 'erguida' && andouNoQuadro;
    if (voandoRapido || rajada || sopro || voandoPerto || mexeuErguida) {
      const rSusto = acionarSusto(proximo, dados, eventos);
      return rSusto;
    }
  }

  // Cabeça erguida entre marcas (quando já tem os 3 presentes e está no chão).
  if (sustoT <= 0 && todosPresentesComEla(proximo) && proximo.posicao.modo === 'chao' && dCabeca <= RAIO_APROXIMACAO) {
    const nivel = proximo.nivel ?? 'aventura';
    const maxErguidas = nivel === 'desafio' ? 2 : 1;
    const durAviso = (dados.sustosTrecho ?? 0) >= 3 ? 3.0 : 1.5;
    const estCab = dados.cabecaEstado ?? 'baixa';

    if (estCab === 'baixa') {
      const podeComecar = (dados.erguidasNoTrecho ?? 0) < maxErguidas
        && (nivel !== 'passeio' || (!andouNoQuadro && vel < 0.3));
      if (podeComecar) {
        dados.cabecaT = (dados.cabecaT ?? 0) + dt;
        const espera = (dados.erguidasNoTrecho ?? 0) === 0 ? 1.2 : 2.2;
        if (dados.cabecaT >= espera) {
          dados.cabecaEstado = 'aviso';
          dados.cabecaT = durAviso;
          dados.erguidasNoTrecho = (dados.erguidasNoTrecho ?? 0) + 1;
          if (nivel !== 'desafio') {
            eventos.push({
              tipo: 'falaIlha',
              falante: FALANTE_CORUJA,
              texto: ehElis(proximo) ? FALAS_FASE5.avisoElis : FALAS_FASE5.avisoGenerico,
              duracao: 3.5,
              chave: 'nevoa-aviso-cabeca',
            });
          }
        }
      }
    } else if (estCab === 'aviso') {
      dados.cabecaT = (dados.cabecaT ?? 0) - dt;
      if (dados.cabecaT <= 0) {
        dados.cabecaEstado = 'erguida';
        dados.cabecaT = DURACAO_CABECA_ERGUIDA;
      }
    } else if (estCab === 'erguida') {
      dados.cabecaT = (dados.cabecaT ?? 0) - dt;
      if (dados.cabecaT <= 0) {
        dados.cabecaEstado = 'baixa';
        dados.cabecaT = 0;
      }
    }
  } else if (sustoT <= 0 && dados.cabecaEstado !== 'baixa') {
    dados.cabecaEstado = 'baixa';
    dados.cabecaT = 0;
  }

  proximo = {
    ...proximo,
    alem: { ...proximo.alem, dados },
  };
  return { estado: proximo, eventos };
}

/** Ações da tecla E na Ilha do Dragão-Névoa (deixar presente nas marcas 45, 25 e 12 m). */
export function candidatosAcaoNevoa(estado) {
  const a = estado?.alem;
  const p = estado?.posicao;
  if (!a?.aberta || !p || folhaDe(p.x) !== 2) return [];
  if (a.etapa === 'nome') {
    const d = Math.hypot(p.x - LUGARES_NEVOA.cabeca.x, p.z - LUGARES_NEVOA.cabeca.z);
    if (d <= 28) {
      return [{ dist: d, acao: { tipo: 'alem-conversa-nevoa', rotulo: 'E: conversar com o Dragão-Névoa' } }];
    }
    return [];
  }
  if (a.etapa !== 'morro' || p.modo !== 'chao' || !todosPresentesComEla(estado)) return [];
  const dados = a.dados ?? {};
  if ((dados.sustoT ?? 0) > 0 || dados.cabecaEstado === 'erguida') return [];
  const entregues = presentesEntregues(estado);
  const marca = LUGARES_NEVOA.marcas[entregues.length];
  if (!marca) return [];
  const dist = Math.hypot(p.x - marca.x, p.z - marca.z);
  if (dist > RAIO_MARCA_PRESENTE) return [];
  return [{
    dist,
    acao: {
      tipo: 'alem-presente',
      presente: marca.id,
      rotulo: `E: deixar ${marca.nome}`,
    },
  }];
}

/** Entrega um dos 3 presentes na marca certa; o 3.º abre a conversa e o painel de nome. */
export function entregarPresenteNevoa(estado, presenteId) {
  if (estado?.alem?.etapa !== 'morro' || !PRESENTES_NECESSARIOS.includes(presenteId)) {
    return { estado, eventos: [] };
  }
  const entregues = presentesEntregues(estado);
  const idx = entregues.length;
  const esperada = LUGARES_NEVOA.marcas[idx]?.id;
  if (presenteId !== esperada) return { estado, eventos: [] };

  const presentes = { ...(estado.alem.presentes ?? {}), [presenteId]: 'entregue' };
  const fala = FALAS_FASE5.presentes[idx] ?? '…';
  // O 3.º (“Você não correu.”) é a primeira frase da conversa: como fala solta, ela ficava atrás da janela e
  // aparecia depois do nome, fora de ordem.
  const eventos = idx === 2
    ? []
    : [{ tipo: 'falaIlha', falante: falanteNevoa(estado), texto: fala, duracao: 5, chave: 'nevoa-presente' }];

  if (idx === 2) {
    let proximo = {
      ...estado,
      alem: {
        ...estado.alem,
        etapa: 'nome',
        presentes,
        dados: { falaConversa: 0 },
      },
    };
    const desc = descobrir(proximo, 'canto-grave', {
      dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
      quadrado: quadradoDaIlhaNevoa(),
    });
    if (desc.nova) {
      proximo = desc.estado;
      eventos.push({ tipo: 'descoberta', id: 'canto-grave', entrada: desc.entrada });
    }
    eventos.push({ tipo: 'iniciarConversaNevoa' }, { tipo: 'salvar' });
    return { estado: proximo, eventos };
  }

  eventos.push({ tipo: 'salvar' });
  return {
    estado: {
      ...estado,
      alem: {
        ...estado.alem,
        presentes,
        dados: {
          ...(estado.alem.dados ?? {}),
          ultimoTrecho: idx + 1,
          erguidasNoTrecho: 0,
          sustosTrecho: 0,
          cabecaEstado: 'baixa',
          cabecaT: 0,
        },
      },
    },
    eventos,
  };
}

/** Confirma o nome do Dragão-Névoa usando `normalizarNome` do jogo (vazio → "Sereno"). */
export function confirmarNomeDragaoNevoa(estado, nomeBruto, normalizarNome) {
  const limpar = typeof normalizarNome === 'function'
    ? normalizarNome
    : (v, p) => (String(v ?? '').trim().slice(0, 18) || p);
  const nome = limpar(String(nomeBruto ?? '').trim(), SUGESTOES_NOME_NEVOA[0]) || SUGESTOES_NOME_NEVOA[0];
  let proximo = {
    ...estado,
    alem: {
      ...estado.alem,
      etapa: 'festa',
      nome,
      dados: {},
    },
  };
  const eventos = [];
  const desc = descobrir(proximo, 'dragao-nevoa', {
    dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
    quadrado: quadradoDaIlhaNevoa(),
  });
  if (desc.nova) {
    proximo = desc.estado;
    eventos.push({ tipo: 'descoberta', id: 'dragao-nevoa', entrada: desc.entrada });
  }
  eventos.push(
    { tipo: 'falaIlha', falante: { nome, figura: 'dragao-nevoa' }, texto: FALAS_FASE5.depoisNome(nome), duracao: 6, chave: 'nevoa-nome-1' },
    { tipo: 'falaIlha', falante: { nome, figura: 'dragao-nevoa' }, texto: FALAS_FASE5.naoPrecisaNevoa, duracao: 6, chave: 'nevoa-nome-2' },
    { tipo: 'iniciarCenaNevoaFinal' },
    { tipo: 'salvar' },
  );
  return { estado: proximo, eventos, nome };
}

/**
 * Termina a cena final (ou Pula): grava `alem.etapa = 'fim'` ANTES do cartão final,
 * garantindo que se a página fechar no cartão a cena de 40 s não repete.
 */
export function concluirCenaNevoaFinal(estado) {
  const dia = Math.max(1, Math.floor(estado?.relogio?.dia ?? 1));
  const quad = quadradoDaIlhaNevoa();
  let proximo = {
    ...estado,
    alem: {
      ...estado.alem,
      etapa: 'fim',
      mesa: [...new Set([...(estado?.alem?.mesa ?? []), 'passagem', 'acampamento', 'pegadas', 'jardim', 'azul', 'nevoa'])],
      dados: { cartaoVisto: true },
    },
  };
  const eventos = [];
  for (const id of ['canto-grave', 'dragao-nevoa', 'o-mapa-inteiro']) {
    if (!proximo.caderno?.[id]) {
      const desc = descobrir(proximo, id, { dia, quadrado: quad });
      if (desc.nova) {
        proximo = desc.estado;
        eventos.push({ tipo: 'descoberta', id, entrada: desc.entrada });
      }
    }
  }
  // A manhã seguinte ao cartão é a dos 7 desenhos da Parte 4 (Y2). Quem já tinha acabado conta pelo caderno.
  if (!proximo.casas?.aberta) {
    proximo = { ...proximo, casas: { ...criarEstadoCasas(), ...proximo.casas, diaAbre: diaAbreAposOMapa(estado?.relogio) } };
  }
  // A fala da chegada dos 14 é da cena (`FALA_DA_CHEGADA`), na hora em que eles pousam.
  eventos.push(
    { tipo: 'abrirCartaoMapaInteiro' },
    { tipo: 'salvar' },
  );
  return { estado: proximo, eventos };
}

/** Estado derivado para animar o modelo 3D e fechar a névoa no susto. */
export function estadoVisualDragaoNevoa(estado) {
  const a = estado?.alem;
  const p = estado?.posicao;
  const posD = posicaoDoDragaoNevoa(estado);
  const d = p ? Math.hypot(p.x - (posD.noMar ? posD.x : LUGARES_NEVOA.cabeca.x), p.z - (posD.noMar ? posD.z : LUGARES_NEVOA.cabeca.z)) : 999;
  const dados = a?.dados ?? {};
  const sustoT = a?.etapa === 'morro' ? Math.max(0, dados.sustoT ?? 0) : 0;
  const cabEst = a?.etapa === 'morro' ? (dados.cabecaEstado ?? 'baixa') : 'baixa';
  return {
    sustoAtivo: sustoT > 0,
    respirar: d < RAIO_SUSTO || posD.noMar,
    olhoAberto: (a?.etapa === 'morro' && d < RAIO_OLHO && sustoT <= 0) || ['nome', 'festa'].includes(a?.etapa) ? 1 : 0,
    cabecaErguida: cabEst === 'erguida' || a?.etapa === 'nome' || a?.etapa === 'festa' ? 1 : 0,
    musgoEscorregando: cabEst === 'aviso',
    noMar: posD.noMar,
    pos: posD,
  };
}
