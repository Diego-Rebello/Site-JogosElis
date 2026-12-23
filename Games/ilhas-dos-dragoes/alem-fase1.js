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
  atualizarFase5, candidatosAcaoNevoa, pistaDaFase5, promoverParaTresRumosSePronto,
} from './alem-fase5.js';
import {
  ILHAS_PRONTAS, avisoDeIlhaFechada, estadoDaIlha, ilhaFechadaAqui, pistaDoPasso, tituloDoPasso,
} from './alem-ilhas.js';
import { ACAMPAMENTO, LUGARES_PEGADAS } from './ilha-das-pegadas.js';
import { FLORES_DO_JARDIM, LUGARES_JARDIM } from './jardim-gigante.js';
import { LUGARES_AZUL } from './buraco-azul.js';
import { LUGARES, alturaDoTerreno, quadradoDe } from './mundo.js';
import {
  LUGARES_DA_MESA, PASSAGEM, PECAS_DO_ACAMPAMENTO, RAIO_DO_E,
  contaDoLugar, dicaDoQuadrado, lugaresDaMesaPara, quadradoDoLugar, saidaDaPassagem, textoDaConta,
} from './travessia.js';
import { dormir as avancarDormir } from './tempo.js';

export const FALA_CORTINA_PRIMEIRA = 'Tudo ficou branquinho… e morninho, como um sopro.';
export const FALA_CORTINA_VOLTA = 'Lá vamos nós, pela névoa!';
export const FALA_SO_VOANDO = 'A névoa só deixa passar quem vem voando.';
export const FALA_NAO_SALVOU = 'A névoa não abriu agora. Chame um adulto: o jogo não está conseguindo guardar o seu mundo.';
export const FALA_AMIGO_ESPERA = 'Eu espero você em casa!';
export const FALA_ACAMPAMENTO_CONVITE = 'Cheguei antes e armei a barraca! E olhe só: tem uma mesa com papel em branco. Vamos desenhar a metade que falta?';

export const FALA_MAPA_PRONTO = 'O mapa desta ilha está pronto! Agora fale com o dragão-folha, no acampamento: chegue perto dele e aperte E.';

let ultimoAvisoSoVoando = -100;
/** Quando a Coruja avisou, em cada ilha fechada, como ela se abre. */
const ultimoAvisoIlhaFechada = {};

/** A Ilha das Pegadas já está no mapa, mas a etapa ainda é a de antes da Mesa. */
const mesaInicialPronta = alem => ['acampamento', 'mesa'].includes(alem?.etapa) && !proximoLugarDaMesa(alem.mesa, 'mesa');
const abrirPegadas = estado => ({ ...estado, alem: { ...estado.alem, etapa: 'pegadas', dados: {}, daVez: 'pegadas' } });

/** Falas da abertura na Casa da Coruja (Apêndice A.2). */
export function falaAberturaAlem(nomeCrianca = '') {
  const nome = typeof nomeCrianca === 'string' ? nomeCrianca.trim() : '';
  return nome
    ? `${nome}, venha ver uma coisa. Olhe a beirada deste mapa… ele está rasgado!`
    : 'Venha ver uma coisa. Olhe a beirada deste mapa… ele está rasgado!';
}

/** O que fazer agora, por etapa. O texto é o mesmo nos 3 níveis: a dificuldade fica nas contas, e não no caminho. */
export const PISTAS_DO_ALEM = Object.freeze({
  chamado: 'A Coruja quer te mostrar uma coisa! Vá até a casa dela, chegue perto e aperte E.',
  passagem: 'Voe para dentro da parede branca de névoa, no meio do mar.',
  acampamento: 'Você chegou a uma ilha nova! Pouse no acampamento, perto da barraca e da fogueira.',
  mesa: 'No acampamento, chegue perto da Mesa do Mapa e aperte E para pôr a ilha no mapa.',
  jardim: 'Hora de abrir o Jardim Gigante! No acampamento, chegue perto da Mesa do Mapa e aperte E.',
  azul: 'Hora de abrir o Buraco Azul! No acampamento, chegue perto da Mesa do Mapa e aperte E.',
  voltar: 'A aventura continua do outro lado da névoa. Voe para dentro da parede branca, no meio do mar.',
});

const TITULO_DO_ALEM = 'Além da névoa';
const daMesa = () => ({ x: PECAS_DO_ACAMPAMENTO.mesa.x, z: PECAS_DO_ACAMPAMENTO.mesa.z });

/** A pista do passo de agora, sem olhar em que folha ela está. */
function pistaDaVez(estado, nivel, { lugarPorId, rumoEntre }) {
  const etapa = estado?.alem?.etapa ?? 'chamado';
  const montar = (resto) => pistaDoPasso({ estado, rumoEntre, titulo: TITULO_DO_ALEM, ...resto });
  if (etapa === 'chamado') {
    const c = lugarPorId?.('casa-da-coruja') ?? LUGARES.find(l => l.id === 'casa-da-coruja');
    return montar({ texto: PISTAS_DO_ALEM.chamado, alvo: { x: c.x, z: c.z }, y: Math.max(0, alturaDoTerreno(c.x, c.z)) + 4, figura: 'coruja' });
  }
  if (etapa === 'passagem') {
    return montar({ texto: PISTAS_DO_ALEM.passagem, alvo: { x: PASSAGEM.ida.x, z: 0 }, y: 27, figura: 'nevoa' });
  }
  const noAcampamento = (texto, titulo, alvo = daMesa()) => montar({
    texto, titulo, alvo, y: ACAMPAMENTO.altura + 2, figura: 'barraca',
  });
  if (etapa === 'acampamento') {
    return noAcampamento(PISTAS_DO_ALEM.acampamento, tituloDoPasso('pegadas', 'acampamento'), { x: ACAMPAMENTO.x, z: ACAMPAMENTO.z });
  }
  if (etapa === 'pegadas') return pistaDaFase2(estado, nivel, { rumoEntre });
  if (['tres-rumos', 'morro', 'nome', 'festa'].includes(etapa)) return pistaDaFase5(estado, nivel, { rumoEntre });
  if (etapa === 'duas-ilhas') {
    const mesa = estado.alem.mesa ?? [];
    const pistas = { jardim: pistaDaFase3, azul: pistaDaFase4 };
    // Primeiro a ilha da vez, depois a outra que já está aberta, e então a que falta abrir.
    const ordem = estado.alem.daVez === 'azul' ? ['azul', 'jardim'] : ['jardim', 'azul'];
    for (const id of ordem) {
      const pista = mesa.includes(id) && estadoDaIlha(estado, id).etapa !== 'fim' ? pistas[id](estado, nivel, { rumoEntre }) : null;
      if (pista) return pista;
    }
    const abrir = ['jardim', 'azul'].find(id => !mesa.includes(id));
    if (abrir) return noAcampamento(PISTAS_DO_ALEM[abrir], tituloDoPasso(abrir, 'mesa'));
  }
  return noAcampamento(PISTAS_DO_ALEM.mesa, tituloDoPasso('pegadas', 'mesa'));
}

/** A pista do “Além da névoa”: o que fazer, com a seta, a distância e a marca no mapa. */
export function textoDaPistaAlem(estado, nivel = 'aventura', { lugarPorId, rumoEntre } = {}) {
  const etapa = estado?.alem?.etapa ?? 'chamado';
  if (etapa === 'fim') {
    const p3 = expansao()?.textoDaPistaIlha?.(estado, nivel, { lugarPorId, rumoEntre });
    if (p3) return p3;
    return { id: 'alem', texto: 'O mapa inteiro está pronto!', guia: null, quadrado: null, rumo: null, marco: null };
  }
  const pista = pistaDaVez(estado, nivel, { lugarPorId, rumoEntre });
  // Ela voltou para casa no meio da aventura: o primeiro passo é atravessar de novo.
  if (folhaDe(estado?.posicao?.x ?? 0) === 1 && !['chamado', 'passagem'].includes(etapa)) {
    return pistaDoPasso({
      estado, rumoEntre, titulo: pista?.titulo ?? TITULO_DO_ALEM, texto: PISTAS_DO_ALEM.voltar,
      alvo: { x: PASSAGEM.ida.x, z: 0 }, y: 27, figura: 'nevoa',
    });
  }
  return pista;
}

/**
 * O farol ainda apagado: diz que ele é o fim da aventura da ilha e o que fazer agora, com o lado para onde ir. Numa
 * ilha que ainda não abriu, diz primeiro como se abre.
 */
export function falaDoFarolFrio(estado, ilha, { rumoEntre } = {}) {
  // Com duas ilhas abertas, vale a aventura da ilha deste farol.
  const daqui = estado?.alem?.mesa?.includes?.(ilha) ? { ...estado, alem: { ...estado.alem, daVez: ilha } } : estado;
  const pista = textoDaPistaAlem(daqui, estado?.nivel ?? 'aventura', { rumoEntre });
  const comeco = avisoDeIlhaFechada(estado, ilha) || 'Este farol só acende no fim da aventura da ilha.';
  return `${comeco} Agora: ${pista.texto}${pista.onde ? ` ${pista.onde}` : ''}`;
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

  // Os 3 lugares já estão no mapa: a etapa da Mesa acabou, na ordem em que for. O E da Mesa vale já na chegada,
  // antes de pousar junto da fogueira, e quem punha tudo ali ficava presa em `mesa` para sempre.
  if (mesaInicialPronta(a)) {
    proximo = abrirPegadas(proximo);
    eventos.push({ tipo: 'falaIlha', texto: FALA_MAPA_PRONTO, duracao: 9, chave: 'alem-mapa-pronto' }, { tipo: 'salvar' });
  }

  const tempoAgora = estado.tempoDeJogo ?? 0;
  const fechada = ilhaFechadaAqui(proximo);
  if (fechada && Math.abs(tempoAgora - (ultimoAvisoIlhaFechada[fechada] ?? -1000)) >= 90) {
    ultimoAvisoIlhaFechada[fechada] = tempoAgora;
    eventos.push({ tipo: 'falaIlha', texto: avisoDeIlhaFechada(proximo, fechada), duracao: 9, chave: 'alem-ilha-fechada' });
  }

  const dFogueira = Math.hypot(p.x - PECAS_DO_ACAMPAMENTO.fogueira.x, p.z - PECAS_DO_ACAMPAMENTO.fogueira.z);
  const chegouAgora = proximo.alem.etapa === 'acampamento';
  if (p.modo === 'chao' && dFogueira <= 12 && (chegouAgora || !proximo.caderno?.['o-acampamento'])) {
    if (chegouAgora) proximo = { ...proximo, alem: { ...a, etapa: 'mesa', dados: {} } };
    const desc = descobrir(proximo, 'o-acampamento', {
      dia: Math.max(1, Math.floor(proximo.relogio?.dia ?? 1)),
      quadrado: quadradoDe(p.x, p.z),
    });
    if (desc.nova) {
      proximo = desc.estado;
      eventos.push({ tipo: 'descoberta', id: 'o-acampamento', entrada: desc.entrada });
    }
    if (chegouAgora) eventos.push({ tipo: 'balaoAcampamento' });
    eventos.push({ tipo: 'salvar' });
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
  const pronto = lugaresDaMesaPara(atual?.etapa ?? 'mesa', ILHAS_PRONTAS).every(l => mesa.includes(l.id));
  const ilhas = { ...(atual?.ilhas ?? {}) };
  let daVez = atual?.daVez ?? null;
  if (['jardim', 'azul'].includes(id) && !ilhas[id]) {
    ilhas[id] = { etapa: 'amigo', feitos: [], dados: {} };
    // Com as duas abertas de uma vez, a pista segue a primeira; pousar na outra troca a vez (W2).
    const outra = id === 'azul' ? 'jardim' : 'azul';
    const outraEmCurso = mesa.includes(outra) && estadoDaIlha({ alem: { ilhas } }, outra).etapa !== 'fim';
    daVez = outraEmCurso ? outra : id;
  }
  let proximo = { ...estado, alem: { ...atual, mesa, ilhas, daVez } };
  if (mesaInicialPronta(proximo.alem)) proximo = abrirPegadas(proximo);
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
