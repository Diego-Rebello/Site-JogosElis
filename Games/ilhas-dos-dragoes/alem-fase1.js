// alem-fase1.js — pistas, abertura e etapas da Fase 1 (“A travessia”) do “Além da névoa” (PURO).

import { descobrir } from './caderno.js';
import { expansao } from './expansao-ponte.js';
import { folhaDe } from './folhas.js';
import {
  atualizarFase2, candidatosAcaoPegadas, estadoPegadas, pistaDaFase2,
} from './alem-fase2.js';
import {
  aplicarSonoJardim, atualizarFase3, candidatosAcaoJardim, estadoJardim, pistaDaFase3,
} from './alem-fase3.js';
import {
  atualizarFase4, candidatosAcaoAzul, estadoAzul, pistaDaFase4,
} from './alem-fase4.js';
import {
  alvoDaFase5, atualizarFase5, candidatosAcaoNevoa, pistaDaFase5, promoverParaTresRumosSePronto,
} from './alem-fase5.js';
import { ILHAS_PRONTAS } from './alem-ilhas.js';
import { ACAMPAMENTO, LUGARES_PEGADAS } from './ilha-das-pegadas.js';
import { FLORES_DO_JARDIM, LUGARES_JARDIM } from './jardim-gigante.js';
import { LUGARES_AZUL } from './buraco-azul.js';
import { LUGARES, alturaDoTerreno, quadradoDe } from './mundo.js';
import {
  LUGARES_DA_MESA, PASSAGEM, PECAS_DO_ACAMPAMENTO, RAIO_DO_E,
  contaDoLugar, dicaDoQuadrado, lugaresDaMesaPara, quadradoDoLugar, saidaDaPassagem, textoDaConta,
} from './travessia.js';
import { rumoPorExtenso } from './falas.js';
import { dormir as avancarDormir } from './tempo.js';

export const FALA_CORTINA_PRIMEIRA = 'Tudo ficou branquinho… e morninho, como um sopro.';
export const FALA_CORTINA_VOLTA = 'Lá vamos nós, pela névoa!';
export const FALA_SO_VOANDO = 'A névoa só deixa passar quem vem voando.';
export const FALA_NAO_SALVOU = 'A névoa não abriu agora. Chame um adulto: o jogo não está conseguindo guardar o seu mundo.';
export const FALA_AMIGO_ESPERA = 'Eu espero você em casa!';
export const FALA_ACAMPAMENTO_CONVITE = 'Cheguei antes e armei a barraca! E olhe só: tem uma mesa com papel em branco. Vamos desenhar a metade que falta?';

let ultimoAvisoSoVoando = -100;

/** Falas da abertura na Casa da Coruja (Apêndice A.2). */
export function falaAberturaAlem(nomeCrianca = '') {
  const nome = typeof nomeCrianca === 'string' ? nomeCrianca.trim() : '';
  return nome
    ? `${nome}, venha ver uma coisa. Olhe a beirada deste mapa… ele está rasgado!`
    : 'Venha ver uma coisa. Olhe a beirada deste mapa… ele está rasgado!';
}

/** Pistas da Coruja por etapa e nível (Apêndice A.1). */
export const PISTAS_DO_ALEM = Object.freeze({
  chamado: Object.freeze({
    passeio: 'A Coruja quer te mostrar uma coisa! Siga a seta até a casa dela.',
    aventura: 'A Coruja quer te mostrar uma coisa! Vá até a casa dela, no Ninho.',
    desafio: 'A Coruja quer te mostrar uma coisa! Vá até a casa dela, no Ninho.',
  }),
  passagem: Object.freeze({
    passeio: 'A passagem fica a leste, no meio do mar. Siga a seta até a parede branca!',
    aventura: 'A passagem fica a leste, no quadrado H5.',
    desafio: 'A passagem fica no quadrado H5.',
  }),
  acampamento: Object.freeze({
    passeio: 'Uma ilha que não está em mapa nenhum! Procure a barraca na praia do oeste e pouse perto dela.',
    aventura: 'Uma ilha que não está em mapa nenhum! Procure a barraca na praia do oeste e pouse perto dela.',
    desafio: 'Uma ilha que não está em mapa nenhum! Procure a barraca na praia do oeste e pouse perto dela.',
  }),
  mesa: Object.freeze({
    passeio: 'No acampamento, chegue perto da Mesa do Mapa e aperte E.',
    aventura: 'No acampamento, chegue perto da Mesa do Mapa e aperte E.',
    desafio: 'No acampamento, chegue perto da Mesa do Mapa e aperte E.',
  }),
  pegadas: Object.freeze({
    passeio: 'Fale com o dragão-folha, no acampamento.',
    aventura: 'Fale com o dragão-folha, no acampamento.',
    desafio: 'Fale com o dragão-folha, no acampamento.',
  }),
  'duas-ilhas': Object.freeze({
    passeio: 'Na Mesa do Mapa cabem mais duas ilhas. Qual vai ser a primeira?',
    aventura: 'Na Mesa do Mapa cabem mais duas ilhas. Qual vai ser a primeira?',
    desafio: 'Na Mesa do Mapa cabem mais duas ilhas. Qual vai ser a primeira?',
  }),
  'ultima-ilha': Object.freeze({
    passeio: 'Na Mesa do Mapa ainda cabe mais uma ilha. Vamos lá?',
    aventura: 'Na Mesa do Mapa ainda cabe mais uma ilha. Vamos lá?',
    desafio: 'Na Mesa do Mapa ainda cabe mais uma ilha. Vamos lá?',
  }),
  'sem-nevoa-ainda': Object.freeze({
    passeio: 'Ainda tem névoa demais por ali.',
    aventura: 'Ainda tem névoa demais por ali.',
    desafio: 'Ainda tem névoa demais por ali.',
  }),
});

/** Onde a seta do Passeio e o marcador do mapa apontam em cada etapa da Fase 1. */
export function alvoDoAlem(estado, { lugarPorId } = {}) {
  const etapa = estado?.alem?.etapa ?? 'chamado';
  switch (etapa) {
    case 'chamado': {
      const coruja = lugarPorId?.('casa-da-coruja') ?? { x: 30, z: 286, nome: 'Casa da Coruja' };
      return { x: coruja.x, y: Math.max(0, alturaDoTerreno(coruja.x, coruja.z)) + 4, z: coruja.z, nome: 'Casa da Coruja' };
    }
    case 'passagem':
      return { x: PASSAGEM.ida.x, y: 27, z: 0, nome: 'A passagem' };
    case 'acampamento':
      return { x: ACAMPAMENTO.x, y: ACAMPAMENTO.altura + 2, z: ACAMPAMENTO.z, nome: 'Acampamento' };
    case 'mesa':
      return { x: PECAS_DO_ACAMPAMENTO.mesa.x, y: ACAMPAMENTO.altura + 2, z: PECAS_DO_ACAMPAMENTO.mesa.z, nome: 'Mesa do Mapa' };
    case 'pegadas': {
      const p2 = pistaDaFase2(estado, estado?.nivel ?? 'aventura');
      return p2?.marco ? { x: p2.marco.x, y: LUGARES_PEGADAS.farol.altura + 2, z: p2.marco.z, nome: 'Ilha das Pegadas' } : null;
    }
    case 'tres-rumos':
    case 'morro':
    case 'nome':
    case 'festa':
      return alvoDaFase5(estado);
    case 'duas-ilhas': {
      const daVez = estado?.alem?.daVez;
      if (daVez === 'azul' && estado?.alem?.mesa?.includes?.('azul') && estadoAzul(estado).etapa !== 'fim') {
        const p4 = pistaDaFase4(estado, estado?.nivel ?? 'aventura');
        return p4?.marco ? { x: p4.marco.x, y: LUGARES_AZUL.farol.altura + 2, z: p4.marco.z, nome: 'Buraco Azul' } : null;
      }
      if (estado?.alem?.mesa?.includes?.('jardim') && estadoJardim(estado).etapa !== 'fim') {
        const p3 = pistaDaFase3(estado, estado?.nivel ?? 'aventura');
        return p3?.marco ? { x: p3.marco.x, y: LUGARES_JARDIM.farol.altura + 2, z: p3.marco.z, nome: 'Jardim Gigante' } : null;
      }
      if (estado?.alem?.mesa?.includes?.('azul') && estadoAzul(estado).etapa !== 'fim') {
        const p4 = pistaDaFase4(estado, estado?.nivel ?? 'aventura');
        return p4?.marco ? { x: p4.marco.x, y: LUGARES_AZUL.farol.altura + 2, z: p4.marco.z, nome: 'Buraco Azul' } : null;
      }
      if (!estado?.alem?.mesa?.includes?.('jardim') || !estado?.alem?.mesa?.includes?.('azul')) {
        return { x: PECAS_DO_ACAMPAMENTO.mesa.x, y: ACAMPAMENTO.altura + 2, z: PECAS_DO_ACAMPAMENTO.mesa.z, nome: 'Mesa do Mapa' };
      }
      return null;
    }
    default:
      return null;
  }
}

/** Formata a pista da Coruja para o “Além da névoa” conforme o nível. */
export function textoDaPistaAlem(estado, nivel = 'aventura', { lugarPorId, rumoEntre } = {}) {
  const etapa = estado?.alem?.etapa ?? 'chamado';
  if (etapa === 'pegadas') {
    const p2 = pistaDaFase2(estado, nivel, { rumoEntre });
    if (p2) return p2;
  }
  if (['tres-rumos', 'morro', 'nome', 'festa'].includes(etapa)) {
    const p5 = pistaDaFase5(estado, nivel, { rumoEntre });
    if (p5) return p5;
  }
  if (etapa === 'fim') {
    const p3 = expansao()?.textoDaPistaIlha?.(estado, nivel, { lugarPorId, rumoEntre });
    if (p3) return p3;
    return { id: 'alem', texto: 'O mapa inteiro está pronto!', guia: null, quadrado: null, rumo: null, marco: null };
  }
  if (etapa === 'duas-ilhas') {
    const jardimMapeado = Boolean(estado?.alem?.mesa?.includes?.('jardim'));
    const azulMapeado = Boolean(estado?.alem?.mesa?.includes?.('azul'));
    const jardimPronto = estadoJardim(estado).etapa === 'fim';
    const azulPronto = estadoAzul(estado).etapa === 'fim';
    const daVez = estado?.alem?.daVez;
    if (daVez === 'azul' && azulMapeado && !azulPronto) {
      const p4 = pistaDaFase4(estado, nivel, { rumoEntre });
      if (p4) return p4;
    }
    if (daVez === 'jardim' && jardimMapeado && !jardimPronto) {
      const p3 = pistaDaFase3(estado, nivel, { rumoEntre });
      if (p3) return p3;
    }
    if (jardimMapeado && !jardimPronto) {
      const p3 = pistaDaFase3(estado, nivel, { rumoEntre });
      if (p3) return p3;
    }
    if (azulMapeado && !azulPronto) {
      const p4 = pistaDaFase4(estado, nivel, { rumoEntre });
      if (p4) return p4;
    }
    const faltaMapear = (!jardimMapeado && ILHAS_PRONTAS.includes('jardim'))
      || (!azulMapeado && ILHAS_PRONTAS.includes('azul'));
    if (faltaMapear) {
      const alvoMesa = PECAS_DO_ACAMPAMENTO.mesa;
      const quad = quadradoDe(alvoMesa.x, alvoMesa.z);
      const textos = PISTAS_DO_ALEM[jardimMapeado || azulMapeado ? 'ultima-ilha' : 'duas-ilhas'];
      const naFolha = folhaDe(alvoMesa.x) === folhaDe(estado?.posicao?.x ?? 0);
      return {
        id: 'alem',
        texto: textos[nivel] ?? textos.aventura,
        guia: nivel === 'passeio' && naFolha ? { x: alvoMesa.x, y: ACAMPAMENTO.altura + 2, z: alvoMesa.z } : null,
        quadrado: nivel === 'desafio' ? null : quad,
        rumo: rumoEntre && estado?.posicao ? rumoEntre(estado.posicao, alvoMesa) : null,
        marco: nivel === 'desafio' ? null : { x: alvoMesa.x, z: alvoMesa.z, figura: 'barraca', rotulo: quad },
      };
    }
    const farois = Array.isArray(estado?.alem?.farois) ? estado.alem.farois : [];
    const todos3 = ['pegadas', 'jardim', 'azul'].every(id => farois.includes(id));
    return {
      id: 'alem',
      texto: todos3 ? 'A névoa do leste ainda é grossa demais.' : PISTAS_DO_ALEM['sem-nevoa-ainda'].aventura,
      guia: null,
      quadrado: null,
      rumo: null,
      marco: null,
    };
  }
  const modelos = PISTAS_DO_ALEM[etapa] ?? PISTAS_DO_ALEM['sem-nevoa-ainda'];
  const texto = modelos[nivel] ?? modelos.aventura;
  const alvo = alvoDoAlem(estado, { lugarPorId });
  const quadrado = alvo ? quadradoDe(alvo.x, alvo.z) : null;
  const rumo = alvo && estado?.posicao && rumoEntre ? rumoEntre(estado.posicao, alvo) : null;
  const figura = etapa === 'chamado' ? 'coruja' : (etapa === 'passagem' ? 'nevoa' : 'barraca');
  const naFolhaDaPista = alvo ? folhaDe(alvo.x) === folhaDe(estado?.posicao?.x ?? 0) : false;
  return {
    id: 'alem',
    texto,
    guia: nivel === 'passeio' && alvo && naFolhaDaPista ? { x: alvo.x, y: alvo.y, z: alvo.z } : null,
    quadrado: nivel === 'desafio' ? null : quadrado,
    rumo,
    marco: nivel === 'desafio' || !alvo ? null : {
      x: alvo.x,
      z: alvo.z,
      figura,
      rotulo: quadrado,
    },
  };
}

/**
 * O farol ainda apagado: diz que ele é o fim da aventura da ilha e o que fazer agora, com o lado para onde ir.
 * “Ainda falta alguma coisa” sozinho deixava a criança rodando em volta do farol, sobretudo no Desafio, que não tem
 * seta nem marca no mapa.
 */
export function falaDoFarolFrio(estado, ilha, { rumoEntre } = {}) {
  const nivel = estado?.nivel ?? 'aventura';
  // Com duas ilhas abertas, vale a aventura da ilha deste farol.
  const daqui = estado?.alem?.mesa?.includes?.(ilha) ? { ...estado, alem: { ...estado.alem, daVez: ilha } } : estado;
  const pista = textoDaPistaAlem(daqui, nivel, { rumoEntre });
  const alvo = textoDaPistaAlem(daqui, 'aventura', { rumoEntre }).marco; // no Desafio a pista não traz o lugar
  const p = estado?.posicao;
  const longe = alvo && p && Math.hypot(alvo.x - p.x, alvo.z - p.z) > 25;
  const rumo = longe && rumoEntre ? rumoPorExtenso(rumoEntre(p, alvo)) : '';
  const onde = rumo && !pista.texto.includes(` ${rumo} daqui`) ? ` Vá para o ${rumo}.` : '';
  const oQueFazer = pista.texto.replace(/^Uma ilha que não está em mapa nenhum! /, '');
  return `Este farol só acende no fim da aventura da ilha. Agora: ${oQueFazer}${onde}`;
}

/** Fecha a etapa `chamado` quando ela confirma “Vou procurar a outra metade!”. */
export function concluirFolhaRasgada(estado) {
  const atual = estado?.alem;
  if (!atual?.aberta || atual.etapa !== 'chamado') {
    return { estado, eventos: [] };
  }
  const nivel = estado.nivel ?? 'aventura';
  const proximo = {
    ...estado,
    alem: {
      ...atual,
      etapa: 'passagem',
      dados: {},
    },
  };
  return {
    estado: {
      ...proximo,
      pistaAtual: 'alem',
      pistaTexto: textoDaPistaAlem(proximo, nivel).texto,
    },
    eventos: [{ tipo: 'salvar' }],
  };
}

/**
 * Regras da folha 1 depois que a névoa abriu (Etapa N1B):
 * - descobre “Névoa do mar” a até 250 m da parede;
 * - se estiver nadando/mergulhando na faixa, a Coruja avisa no máximo 1 vez a cada 20 s.
 */
export function atualizarFolha1(estado, _entrada, _dt) {
  const a = estado?.alem;
  if (!a?.aberta) return { estado, eventos: [] };
  let proximo = estado;
  const eventos = [];
  const p = estado.posicao;
  const dzFaixa = Math.max(0, Math.abs(p.z) - PASSAGEM.meiaLargura);
  const distParede = Math.hypot(p.x - PASSAGEM.ida.x, dzFaixa);

  if (distParede <= 250 && !estado.caderno?.['nevoa-do-mar']) {
    const desc = descobrir(proximo, 'nevoa-do-mar', {
      dia: Math.max(1, Math.floor(estado.relogio?.dia ?? 1)),
      quadrado: quadradoDe(p.x, p.z),
    });
    if (desc.nova) {
      proximo = desc.estado;
      eventos.push({ tipo: 'descoberta', id: 'nevoa-do-mar', entrada: desc.entrada }, { tipo: 'salvar' });
    }
  }

  const naAguaNaFaixa = (p.modo === 'nadando' || p.modo === 'mergulho')
    && Math.abs(p.z) <= PASSAGEM.meiaLargura
    && p.x >= PASSAGEM.ida.x;
  const tempo = proximo.tempoDeJogo ?? 0;
  if (naAguaNaFaixa && tempo - ultimoAvisoSoVoando >= 20) {
    ultimoAvisoSoVoando = tempo;
    eventos.push({
      tipo: 'falaIlha',
      texto: FALA_SO_VOANDO,
      duracao: 6,
      chave: 'alem-so-voando',
    });
  }

  return { estado: proximo, eventos };
}

/**
 * Prepara o novo estado ao atravessar a parede de névoa (`'ida'` ou `'volta'`), antes de salvar e recarregar.
 * Mudar o `estado` ANTES de salvar impede que o `pagehide` desfaça a travessia (seção 3.6).
 */
export function prepararSaidaDaTravessia(estado, lado) {
  const atual = estado?.alem;
  if (!atual?.aberta) {
    return { estado, falaCortina: FALA_CORTINA_VOLTA, falaAmigo: null, eventos: [] };
  }
  const novaPos = saidaDaPassagem(lado, estado.posicao);
  const eventos = [];
  let proximo = {
    ...estado,
    posicao: {
      ...estado.posicao,
      ...novaPos,
      velocidade: 0,
      vy: 0,
    },
  };
  let falaCortina = FALA_CORTINA_VOLTA;
  let falaAmigo = null;

  if (lado === 'ida') {
    const primeira = atual.etapa === 'passagem' || atual.etapa === 'chamado';
    const companhiaAntes = estado.companhia ?? null;
    const companhiaDeCasa = companhiaAntes ?? atual.companhiaDeCasa ?? null;
    if (companhiaAntes) {
      falaAmigo = { amigoId: companhiaAntes, texto: FALA_AMIGO_ESPERA };
    }
    const parte3Atual = proximo.ilhaNova?.parte3;
    const atravessaFilhote = atual.etapa === 'fim' && Boolean(expansao()?.ehPedidoDoAlem?.(parte3Atual?.passeio?.entrada));
    const ilhaNova = parte3Atual?.passeio && !atravessaFilhote
      ? { ...proximo.ilhaNova, parte3: { ...parte3Atual, passeio: null } }
      : proximo.ilhaNova;
    proximo = {
      ...proximo,
      companhia: null,
      passeioParte3: atravessaFilhote ? proximo.passeioParte3 : null,
      ilhaNova,
      alem: {
        ...atual,
        etapa: primeira ? 'acampamento' : atual.etapa,
        companhiaDeCasa,
        dados: primeira ? {} : atual.dados,
      },
    };
    if (primeira) {
      falaCortina = FALA_CORTINA_PRIMEIRA;
      const desc = descobrir(proximo, 'a-passagem', {
        dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
        quadrado: quadradoDe(novaPos.x, novaPos.z),
      });
      if (desc.nova) {
        proximo = desc.estado;
        eventos.push({ tipo: 'descoberta', id: 'a-passagem', entrada: desc.entrada });
      }
    }
  } else {
    const companhiaCasa = atual.companhiaDeCasa;
    const voltaCom = companhiaCasa && proximo.amigos?.[companhiaCasa]?.etapa === 'amigo'
      ? companhiaCasa
      : null;
    const parte3Atual = proximo.ilhaNova?.parte3;
    const atravessaFilhote = atual.etapa === 'fim' && Boolean(expansao()?.ehPedidoDoAlem?.(parte3Atual?.passeio?.entrada));
    const ilhaNova = parte3Atual?.passeio && !atravessaFilhote
      ? { ...proximo.ilhaNova, parte3: { ...parte3Atual, passeio: null } }
      : proximo.ilhaNova;
    proximo = {
      ...proximo,
      companhia: voltaCom,
      passeioParte3: atravessaFilhote ? proximo.passeioParte3 : null,
      ilhaNova,
      alem: {
        ...atual,
        companhiaDeCasa: null,
      },
    };
  }

  return {
    estado: {
      ...proximo,
      pistaAtual: 'alem',
      pistaTexto: textoDaPistaAlem(proximo, proximo.nivel ?? 'aventura').texto,
    },
    falaCortina,
    falaAmigo,
    eventos,
  };
}

/** “Voltar para o Ninho” na pausa (só na folha 2): acorda ao lado do Ninho e devolve a companhia (V7). */
export function prepararVoltaAoNinho(estado) {
  const ninho = LUGARES.find(l => l.id === 'ninho') ?? { x: 0, z: 250 };
  const x = ninho.x;
  const z = ninho.z + 3;
  const y = Math.max(0, alturaDoTerreno(x, z));
  const companhiaCasa = estado?.alem?.companhiaDeCasa;
  const voltaCom = companhiaCasa && estado?.amigos?.[companhiaCasa]?.etapa === 'amigo'
    ? companhiaCasa
    : null;
  return {
    estado: {
      ...estado,
      companhia: voltaCom,
      posicao: {
        ...estado.posicao,
        x,
        y,
        z,
        modo: 'chao',
        velocidade: 0,
        vy: 0,
      },
      alem: {
        ...estado.alem,
        companhiaDeCasa: null,
      },
    },
    falaCortina: FALA_CORTINA_VOLTA,
  };
}

/** V5: se o navegador recusou salvar, vira 180°, recua 10 m e avisa com a Coruja. */
export function reverterTravessiaSemSalvar(estado, lado) {
  const p = estado.posicao;
  const x = lado === 'ida' ? PASSAGEM.ida.x - 10 : PASSAGEM.volta.x + 10;
  return {
    estado: {
      ...estado,
      posicao: {
        ...p,
        x,
        direcao: (p.direcao + 180) % 360,
        velocidade: 0,
        vy: 0,
      },
    },
    falaCoruja: FALA_NAO_SALVOU,
  };
}

/** As 4 peças sólidas do acampamento + o farol da Ilha das Pegadas (N1C / N2A). */
export function obstaculosDoAlem() {
  const por = (tipo, p) => ({
    tipo,
    x: p.x,
    y: Math.max(0, alturaDoTerreno(p.x, p.z)) - 0.15,
    z: p.z,
    giro: p.giro ?? 0,
    escala: 1,
  });
  return [
    por('barraca', PECAS_DO_ACAMPAMENTO.barraca),
    por('fogueira', PECAS_DO_ACAMPAMENTO.fogueira),
    por('mesaDoMapa', PECAS_DO_ACAMPAMENTO.mesa),
    por('bandeiraAcamp', PECAS_DO_ACAMPAMENTO.bandeira),
    por('farolAlem', LUGARES_PEGADAS.farol),
    por('farolAlem', LUGARES_JARDIM.farol),
    por('farolAlem', LUGARES_AZUL.farol),
    por('colmeiaJardim', LUGARES_JARDIM.colmeia),
    ...FLORES_DO_JARDIM.map(f => por('cauleGigante', { x: f.x, z: f.z, giro: f.giro ?? 0 })),
  ];
}

/**
 * Regras da folha 2 (Etapa N1C):
 * - pousar/chegar a até 12 m da fogueira conclui `acampamento`, descobre `o-acampamento` e abre o balão do amigo;
 * - nadar/mergulhar na faixa de volta dispara o aviso da Coruja (1x a cada 20 s).
 */
export function atualizar(estado, _entrada, _dt) {
  const a = estado?.alem;
  if (!a?.aberta) return { estado, eventos: [] };
  let proximo = estado;
  const eventos = [];
  const p = estado.posicao;

  const dFogueira = Math.hypot(p.x - PECAS_DO_ACAMPAMENTO.fogueira.x, p.z - PECAS_DO_ACAMPAMENTO.fogueira.z);
  if (a.etapa === 'acampamento' && p.modo === 'chao' && dFogueira <= 12) {
    proximo = {
      ...proximo,
      alem: { ...a, etapa: 'mesa', dados: {} },
    };
    const desc = descobrir(proximo, 'o-acampamento', {
      dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
      quadrado: quadradoDe(p.x, p.z),
    });
    if (desc.nova) {
      proximo = desc.estado;
      eventos.push({ tipo: 'descoberta', id: 'o-acampamento', entrada: desc.entrada });
    }
    eventos.push({ tipo: 'balaoAcampamento' }, { tipo: 'salvar' });
  }

  const naAguaNaFaixa = (p.modo === 'nadando' || p.modo === 'mergulho')
    && Math.abs(p.z) <= PASSAGEM.meiaLargura
    && p.x <= PASSAGEM.volta.x;
  const tempo = proximo.tempoDeJogo ?? 0;
  if (naAguaNaFaixa && tempo - ultimoAvisoSoVoando >= 20) {
    ultimoAvisoSoVoando = tempo;
    eventos.push({
      tipo: 'falaIlha',
      texto: FALA_SO_VOANDO,
      duracao: 6,
      chave: 'alem-so-voando',
    });
  }

  const fase2 = atualizarFase2(proximo);
  eventos.push(...fase2.eventos);
  const fase3 = atualizarFase3(fase2.estado, _entrada, _dt);
  eventos.push(...fase3.eventos);
  const fase4 = atualizarFase4(fase3.estado, _entrada, _dt);
  eventos.push(...fase4.eventos);
  const promovido = promoverParaTresRumosSePronto(fase4.estado);
  const fase5 = atualizarFase5(promovido, _entrada, _dt);
  eventos.push(...fase5.eventos);
  let estadoFinal = fase5.estado;
  if (estadoFinal.ilhaNova?.parte3?.passeio && expansao()?.atualizarPasseioParte3) {
    const resP = expansao().atualizarPasseioParte3(estadoFinal, _dt);
    estadoFinal = resP.estado;
    eventos.push(...resP.eventos);
  }
  return { estado: estadoFinal, eventos };
}

/**
 * Ação da tecla E na folha 2: Mesa (6 m), fogueira (6 m, no chão) ou dragão-folha (8 m).
 * Vale sempre o mais perto (Etapa N1C).
 */
export function acaoPerto(estado) {
  if (estado?.etapa !== 'jogando' || !estado?.alem?.aberta) return null;
  const p = estado.posicao;
  const dist = (alvo) => Math.hypot(p.x - alvo.x, p.z - alvo.z);
  const candidatos = [];
  const dY = Math.abs(p.y - ACAMPAMENTO.altura);
  if (dY <= 6) {
    const dm = dist(PECAS_DO_ACAMPAMENTO.mesa);
    if (dm <= RAIO_DO_E.mesa) {
      candidatos.push({ dist: dm, acao: { tipo: 'alem-mesa', rotulo: 'E: abrir a Mesa do Mapa' } });
    }
    const da = dist(PECAS_DO_ACAMPAMENTO.amigo);
    // W3: depois da conversa ele vai para o posto, no vale. Aqui não sobra ninguém com quem falar.
    if (da <= RAIO_DO_E.amigo && estadoPegadas(estado).etapa === 'amigo') {
      candidatos.push({ dist: da, acao: { tipo: 'alem-amigo', rotulo: 'E: conversar com o dragão-folha' } });
    }
  }
  if (p.modo === 'chao') {
    const df = dist(PECAS_DO_ACAMPAMENTO.fogueira);
    if (df <= RAIO_DO_E.fogueira) {
      candidatos.push({ dist: df, acao: { tipo: 'alem-dormir', rotulo: 'E: dormir no acampamento' } });
    }
  }
  for (const c of candidatosAcaoPegadas(estado)) candidatos.push(c);
  for (const c of candidatosAcaoJardim(estado)) candidatos.push(c);
  for (const c of candidatosAcaoAzul(estado)) candidatos.push(c);
  for (const c of candidatosAcaoNevoa(estado)) candidatos.push(c);
  if (candidatos.length === 0) return expansao()?.ateLogoPerto?.(estado) ?? null;
  candidatos.sort((a, b) => a.dist - b.dist);
  return candidatos[0].acao;
}

/** Dormir na fogueira do acampamento: não mexe em `ilhaNova` e acorda em `PECAS_DO_ACAMPAMENTO.pouso`. */
export function dormirNoAcampamento(estado) {
  const res = avancarDormir(estado.relogio);
  const pouso = PECAS_DO_ACAMPAMENTO.pouso;
  const y = Math.max(0, alturaDoTerreno(pouso.x, pouso.z));
  const dx = PECAS_DO_ACAMPAMENTO.fogueira.x - pouso.x;
  const dz = PECAS_DO_ACAMPAMENTO.fogueira.z - pouso.z;
  const direcao = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  const base = {
    ...estado,
    relogio: { dia: res.dia, hora: res.hora },
    posicao: {
      ...estado.posicao,
      x: pouso.x,
      y,
      z: pouso.z,
      direcao,
      modo: 'chao',
      velocidade: 0,
      vy: 0,
    },
  };
  const resJ = aplicarSonoJardim(base, res.ate);
  return {
    estado: resJ.estado,
    ate: res.ate,
    dia: res.dia,
    eventos: resJ.eventos,
  };
}

/** Primeiro lugar da Mesa ainda não posto no mapa, ou `null` quando os lugares da etapa já estão feitos. */
export function proximoLugarDaMesa(mesa = [], etapaAlem = 'mesa') {
  const feitos = new Set(Array.isArray(mesa) ? mesa : []);
  return lugaresDaMesaPara(etapaAlem, ILHAS_PRONTAS).find(l => !feitos.has(l.id)) ?? null;
}

function registrarLugarNaMesa(estado, id) {
  const atual = estado?.alem;
  const mesa = [...new Set([...(atual?.mesa ?? []), id])];
  const disponiveis = lugaresDaMesaPara(atual?.etapa ?? 'mesa', ILHAS_PRONTAS);
  const pronto = disponiveis.every(l => mesa.includes(l.id));
  const proxEtapa = atual?.etapa === 'mesa' && pronto ? 'pegadas' : atual.etapa;
  const ilhas = { ...(atual?.ilhas ?? {}) };
  let daVez = atual?.daVez ?? null;
  if (id === 'jardim' && !ilhas.jardim) {
    ilhas.jardim = { etapa: 'amigo', feitos: [], dados: {} };
    daVez = 'jardim';
  }
  if (id === 'azul' && !ilhas.azul) {
    ilhas.azul = { etapa: 'amigo', feitos: [], dados: {} };
    daVez = 'azul';
  }
  const proximo = {
    ...estado,
    alem: {
      ...atual,
      mesa,
      etapa: proxEtapa,
      dados: atual?.etapa === 'mesa' && pronto ? {} : atual.dados,
      ilhas,
      daVez,
    },
  };
  return {
    estado: {
      ...proximo,
      pistaAtual: 'alem',
      pistaTexto: textoDaPistaAlem(proximo, proximo.nivel ?? 'aventura').texto,
    },
    pronto,
  };
}

/**
 * Confere um clique/Enter no quadrado da Mesa do Mapa (Etapa N1D):
 * - sempre usa `quadradoDoLugar(vez.id)` (derivado de `quadradoDe`);
 * - errar devolve dica sem som de erro e sem contar erro;
 * - no Desafio com 2+ quadrados (Ilha das Pegadas / Jardim Gigante), pede a conta antes de gravar o lugar.
 */
export function tentarQuadradoNaMesa(estado, quadrado, { tentativa = 1 } = {}) {
  const vez = proximoLugarDaMesa(estado?.alem?.mesa, estado?.alem?.etapa);
  if (!vez) return { acertou: false, dica: '', pronto: true, pedirConta: false, lugar: null, estado };
  const certo = quadradoDoLugar(vez.id);
  const nivel = estado?.nivel ?? 'aventura';
  if (quadrado !== certo) {
    return {
      acertou: false,
      pedirConta: false,
      pronto: false,
      lugar: vez,
      dica: dicaDoQuadrado(quadrado, vez.id, { nivel, tentativa }),
      estado,
    };
  }
  if (nivel === 'desafio' && textoDaConta(vez.id)) {
    return {
      acertou: true,
      pedirConta: true,
      pronto: false,
      lugar: vez,
      dica: '',
      estado,
    };
  }
  const { estado: novo, pronto } = registrarLugarNaMesa(estado, vez.id);
  return {
    acertou: true,
    pedirConta: false,
    pronto,
    lugar: vez,
    dica: '',
    estado: novo,
  };
}

/** Confere a resposta da conta de metros no Desafio da Mesa do Mapa. */
export function tentarContaNaMesa(estado, idLugar, valor) {
  const conta = contaDoLugar(idLugar);
  if (!conta) return { acertou: false, dica: '', pronto: false, estado };
  if (Number(valor) !== conta.metros) {
    return {
      acertou: false,
      dica: textoDaConta(idLugar)?.dica ?? '',
      pronto: false,
      estado,
    };
  }
  const { estado: novo, pronto } = registrarLugarNaMesa(estado, idLugar);
  return {
    acertou: true,
    dica: '',
    pronto,
    estado: novo,
  };
}
