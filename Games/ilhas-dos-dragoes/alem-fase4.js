// alem-fase4.js — regras puras da Fase 4 (“Buraco Azul”) do “Além da névoa”.
//
// Cobre:
// - N4A: contexto de mergulho no poço (parede, fundoMaximo no Passeio = 30 m, caverna)
// - N4B: cores que somem, lanterna automática abaixo de 8 m e anotações
// - N4C: caverna lateral (26 m), pergunta da estalactite e caminho de 6 luzes
// - N4D: filhote de baleia usando `bando.js` (sem modificar `bando.js`), Canto e salto
// - N4E: filhote d’água fujão, 3.º farol (45°), concha presente e canto grave do leste

import { criarBando, passoDoBando } from './bando.js';
import { descobrir } from './caderno.js';
import { folhaDe } from './folhas.js';
import {
  BURACO_AZUL, CAVERNA_AZUL, CORES_ABSORCAO, GRUPOS_LUZES_AZUL, GRUPOS_LUZES_PASSEIO,
  LUGARES_AZUL, POCO_AZUL, fatorCorNaProfundidade, raioLivreNoPoco,
} from './buraco-azul.js';
import { atualizarEstadoIlha, estadoDaIlha, marcarFeitoIlha } from './alem-ilhas.js';
import { alturaDoTerreno, quadradoDe } from './mundo.js';
import { PECAS_DO_ACAMPAMENTO } from './travessia.js';

export const ETAPAS_AZUL = Object.freeze([
  'mapa', 'amigo', 'cores', 'caverna', 'luzes', 'baleia', 'fujao', 'farol', 'canto', 'fim',
]);

export const FUNDO_MAXIMO_PASSEIO = 30;
export const RAIO_DO_E_AZUL = Object.freeze({
  amigo: 8,
  corais: 14,
  estalactite: 12,
  baleia: 60,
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
  maeRespondeu: 'A mãe respondeu lá de fora, a oeste!',
  saltoBaleias: 'Que salto lindo! Mãe e filhote juntos de novo!',
  fujao: 'Surpresa! Eu segui você!',
  farolFrioAntes: 'Este farol está tão frio… Ainda falta alguma coisa nesta ilha.',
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

/** Pistas da Coruja da Fase 4 (Apêndice A.1). */
export function pistaDaFase4(estado, nivel = 'aventura', { rumoEntre } = {}) {
  const a = estadoAzul(estado);
  const p = estado?.posicao ?? { x: 0, z: 0 };
  const naFolha = folhaDe(p.x) === 2;
  const montar = (texto, alvo, figura = 'anel-de-coral', { forcarSemMarco = false } = {}) => {
    const quad = alvo ? quadradoDe(alvo.x, alvo.z) : null;
    const rumo = alvo && rumoEntre ? rumoEntre(p, alvo) : null;
    return {
      id: 'alem',
      texto,
      guia: nivel === 'passeio' && naFolha && alvo ? { x: alvo.x, y: (alvo.y ?? 2) + 1.5, z: alvo.z } : null,
      quadrado: nivel === 'desafio' || forcarSemMarco ? null : quad,
      rumo,
      marco: nivel === 'desafio' || forcarSemMarco || !alvo ? null : { x: alvo.x, z: alvo.z, figura, rotulo: quad },
    };
  };
  switch (a.etapa) {
    case 'amigo':
      return montar('O dragão-d’água espera no acampamento.', PECAS_DO_ACAMPAMENTO.amigoAgua, 'gota');
    case 'cores': {
      if (nivel === 'passeio') {
        return montar('Desça com a placa de corais e olhe o vermelho.', LUGARES_AZUL.poco, 'cores');
      }
      if (nivel === 'aventura') {
        return montar('Desça e aperte E quando o vermelho ficar cinza.', LUGARES_AZUL.poco, 'cores');
      }
      return montar('Desça e anote em que profundidade cada cor some.', LUGARES_AZUL.poco, 'cores');
    }
    case 'caverna':
      if (nivel === 'passeio') {
        return montar('Há uma caverna na parede. Siga a seta!', LUGARES_AZUL.caverna, 'estalactite');
      }
      return montar('Há uma caverna na parede, a uns 26 metros de fundo.', LUGARES_AZUL.caverna, 'estalactite');
    case 'luzes':
      return montar('Apague a lanterna com o E e siga as luzinhas.', gruposLuzesDoNivel(nivel)[Math.min(5, a.dados?.luzAtual ?? 0)], 'luzinhas');
    case 'baleia': {
      const texto = 'Um filhote de baleia não acha a saída. Use o Canto!';
      if (nivel === 'desafio') {
        return montar(texto, LUGARES_AZUL.abertura, 'baleinha', { forcarSemMarco: true });
      }
      return montar(texto, LUGARES_AZUL.abertura, 'baleinha');
    }
    case 'fujao':
      return montar('Uma moita está se mexendo perto do farol…', LUGARES_AZUL.moita, 'gota');
    case 'farol':
      return montar('Acenda o farol com o Sopro de brasa.', LUGARES_AZUL.farol, 'farol');
    case 'canto':
      return montar('Use o Canto mais uma vez… e escute.', LUGARES_AZUL.farol, 'baleia');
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
  const eventos = [{ tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.amigo, duracao: 7, chave: 'azul-amigo' }];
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
  const limiar = Math.max(4, info.someEm - 2);
  if (prof < limiar) {
    const lista = FALAS_FASE4.dicasCor[corId] ?? FALAS_FASE4.dicasCor.aventura;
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
  const eventos = [{ tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.corAnotada(info.nome), duracao: 5, chave: `azul-cor-${corId}` }];

  const concluiu = nivel === 'desafio'
    ? ['vermelho', 'amarelo', 'verde'].every(id => Number.isFinite(anotacoes[id]))
    : Boolean(anotacoes.vermelho);
  if (concluiu) {
    proximo = descobrirEntrada(proximo, 'cores-que-somem', eventos, p.x, p.z);
    proximo = atualizarEstadoIlha(proximo, 'azul', { etapa: 'caverna', dados: { ...anotacoes, anotacoes } }, { etapaInicial: 'amigo', daVez: 'azul' });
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
  const eventos = [{ tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.estalactiteCerta, duracao: 6, chave: 'azul-estalactite' }];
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
    eventos: [{ tipo: 'falaIlha', quem: 'agua', texto, duracao: 5, chave: 'azul-lanterna' }],
  };
}

/** Cria o estado transitório do filhote de baleia usando `bando.js` sem alterá-lo (3.6, N4D). */
export function criarFilhoteBaleia(estado) {
  const salvo = estadoAzul(estado).dados?.filhote;
  const x = Number.isFinite(salvo?.x) ? salvo.x : LUGARES_AZUL.filhoteBaleia.x;
  const z = Number.isFinite(salvo?.z) ? salvo.z : LUGARES_AZUL.filhoteBaleia.z;
  const bando = criarBando(['baleinha'], { baleinha: { x, y: -2.0, z, giro: -Math.PI / 2, pose: 'andando' } });
  return {
    bando,
    alvo: { x, z },
    ultimoBom: { x, z },
    tempoPreso: 0,
    tempoSalvo: 0,
    ultimoSalvoPos: { x, z },
    chegou: Boolean(estadoAzul(estado).feitos.includes('salto')),
    get x() { return this.bando.filhotes.baleinha.x; },
    get z() { return this.bando.filhotes.baleinha.z; },
    get y() { return -2.0; },
    get giro() { return this.bando.filhotes.baleinha.giro; },
  };
}

/** Dispara o Canto para guiar o filhote até o som (N4D). */
export function dispararCantoBaleia(estado, posCanto = estado?.posicao) {
  const p = posCanto ?? LUGARES_AZUL.filhoteBaleia;
  const a = estadoAzul(estado);
  const proximo = atualizarEstadoIlha(
    estado,
    'azul',
    { dados: { ...a.dados, ultimoCanto: { x: p.x, z: p.z, t: estado.tempoDeJogo ?? 0 } } },
    { etapaInicial: 'amigo', daVez: 'azul' },
  );
  return {
    estado: proximo,
    eventos: [
      { tipo: 'ondaCantoMae', x: LUGARES_AZUL.maeBaleia.x, z: LUGARES_AZUL.maeBaleia.z },
      { tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.maeRespondeu, duracao: 5, chave: 'azul-mae-canto' },
    ],
  };
}

/** Avança o filhote de baleia via `passoDoBando`, impedindo encalhar (`altura <= -3 m`). */
export function atualizarBaleiaAzul(baleia, estado, dt = 0.016) {
  if (!baleia || baleia.chegou) return { estado, eventos: [], chegou: false };
  const a = estadoAzul(estado);
  if (a.etapa !== 'baleia') return { estado, eventos: [], chegou: false };
  const eventos = [];
  const f = baleia.bando.filhotes.baleinha;
  const canto = a.dados?.ultimoCanto;
  if (canto && Number.isFinite(canto.x) && Number.isFinite(canto.z)) {
    baleia.alvo = { x: canto.x, z: canto.z };
  }
  const antesX = f.x;
  const antesZ = f.z;
  const dx = baleia.alvo.x - f.x;
  const dz = baleia.alvo.z - f.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 2) {
    const ux = dx / dist;
    const uz = dz / dist;
    const passoM = Math.min(dist, 5 * dt);
    const candX = f.x + ux * passoM;
    const candZ = f.z + uz * passoM;
    const chaoC = alturaDoTerreno(candX, candZ);
    if (chaoC <= -3.0) {
      baleia.bando = passoDoBando(
        baleia.bando,
        {
          // O líder fica à frente na direção do canto para o `passoDoBando` avançar a baleia no rastro.
          x: candX + ux * 6,
          y: -2.0,
          z: candZ + uz * 6,
          direcao: ((Math.atan2(ux, -uz) * 180) / Math.PI + 360) % 360,
          modo: 'nadando',
        },
        dt,
        { chao: () => -2.0, espaco: 0.5 },
      );
      baleia.bando.filhotes.baleinha.x = candX;
      baleia.bando.filhotes.baleinha.z = candZ;
      baleia.bando.filhotes.baleinha.giro = Math.PI - Math.atan2(ux, -uz);
      baleia.ultimoBom = { x: candX, z: candZ };
      baleia.tempoPreso = 0;
    } else {
      baleia.tempoPreso += dt;
      if (baleia.tempoPreso >= 10) {
        baleia.bando.filhotes.baleinha.x = baleia.ultimoBom.x;
        baleia.bando.filhotes.baleinha.z = baleia.ultimoBom.z;
        baleia.tempoPreso = 0;
      }
    }
  }
  const fAtual = baleia.bando.filhotes.baleinha;
  // Garante invariante rígida de nunca encalhar (fundo <= -3 m)
  if (alturaDoTerreno(fAtual.x, fAtual.z) > -3.0) {
    fAtual.x = antesX;
    fAtual.z = antesZ;
  }

  let proximo = estado;
  baleia.tempoSalvo += dt;
  const distSalvo = baleia.ultimoSalvoPos
    ? Math.hypot(fAtual.x - baleia.ultimoSalvoPos.x, fAtual.z - baleia.ultimoSalvoPos.z)
    : Infinity;
  if (baleia.tempoSalvo >= 5 || distSalvo >= 4) {
    baleia.tempoSalvo = 0;
    baleia.ultimoSalvoPos = { x: fAtual.x, z: fAtual.z };
    proximo = atualizarEstadoIlha(
      proximo,
      'azul',
      { dados: { ...estadoAzul(proximo).dados, filhote: { x: Number(fAtual.x.toFixed(1)), z: Number(fAtual.z.toFixed(1)) } } },
      { etapaInicial: 'amigo', daVez: 'azul' },
    );
  }

  // Chegou à abertura oeste (reencontro com a mãe)
  if (fAtual.x <= 1550 && Math.abs(fAtual.z - LUGARES_AZUL.abertura.z) <= 32) {
    baleia.chegou = true;
    proximo = descobrirEntrada(proximo, 'baleia-jubarte', eventos, fAtual.x, fAtual.z);
    proximo = descobrirEntrada(proximo, 'filhote-de-baleia', eventos, fAtual.x, fAtual.z);
    proximo = marcarFeitoIlha(proximo, 'azul', 'salto', 'amigo');
    const h = proximo.relogio?.hora ?? 9;
    let relogio = proximo.relogio;
    if (h >= 6 && h < 17.5) {
      relogio = { ...relogio, hora: 17.5 };
    } else if (h >= 18 || h < 6) {
      relogio = { dia: (relogio?.dia ?? 1) + (h >= 18 ? 1 : 0), hora: 6 };
    }
    proximo = { ...proximo, relogio };
    proximo = atualizarEstadoIlha(proximo, 'azul', { etapa: 'fujao', dados: {} }, { etapaInicial: 'amigo', daVez: 'azul' });
    eventos.push(
      { tipo: 'saltoBaleias' },
      { tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.saltoBaleias, duracao: 7, chave: 'azul-salto' },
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
      { tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.fujao, duracao: 5, chave: 'azul-fujao' },
      { tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.farolFrio, duracao: 6, chave: 'azul-farol-frio' },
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
    { tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.farolAceso, duracao: 7, chave: 'azul-farol-aceso' },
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
      { tipo: 'falaIlha', texto: FALAS_FASE4.conchaGuardada, duracao: 6, chave: 'azul-concha' },
      { tipo: 'salvar' },
    ],
  };
}

/** O Canto grave final: duas respostas (baleia a oeste e dragão misterioso a leste) (N4E). */
export function dispararCantoGrave(estado) {
  let proximo = marcarFeitoIlha(estado, 'azul', 'canto', 'amigo');
  proximo = atualizarEstadoIlha(proximo, 'azul', { etapa: 'fim', dados: {} }, { etapaInicial: 'amigo', daVez: 'azul' });
  return {
    estado: proximo,
    eventos: [
      { tipo: 'ondaCantoMae', x: LUGARES_AZUL.maeBaleia.x, z: LUGARES_AZUL.maeBaleia.z },
      { tipo: 'ondaCantoGrave', x: 2110, z: 20 },
      { tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.cantoGrave, duracao: 8, chave: 'azul-canto-grave' },
      { tipo: 'salvar' },
    ],
  };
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
    eventos.push({ tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.corAnotada('Vermelho'), duracao: 6, chave: 'azul-cores-passeio' }, { tipo: 'salvar' });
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
        eventos.push({ tipo: 'falaIlha', quem: 'agua', texto: FALAS_FASE4.luzesProntas, duracao: 7, chave: 'azul-luzes-fim' }, { tipo: 'salvar' });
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
  if (a.etapa === 'cores' && p.modo === 'mergulho' && Math.hypot(p.x - POCO_AZUL.x, p.z - POCO_AZUL.z) <= POCO_AZUL.raio + 5) {
    cands.push({ dist: 2, acao: { tipo: 'alem-anotar-cor', rotulo: estado.nivel === 'desafio' ? 'E: anotar a cor que sumiu' : 'E: ver a cor que sumiu' } });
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
  if (a.etapa === 'baleia' && Math.hypot(p.x - LUGARES_AZUL.filhoteBaleia.x, p.z - LUGARES_AZUL.filhoteBaleia.z) <= 130) {
    cands.push({ dist: 4, acao: { tipo: 'alem-canto-baleia', rotulo: 'E: usar o Canto' } });
  }
  if (a.etapa === 'fujao' && dist(LUGARES_AZUL.moita) <= RAIO_DO_E_AZUL.moita && Math.abs(p.y - LUGARES_AZUL.moita.altura) <= 8) {
    cands.push({ dist: dist(LUGARES_AZUL.moita), acao: { tipo: 'alem-fujao-azul', rotulo: 'E: olhar a moita' } });
  }
  if (dist(LUGARES_AZUL.farol) <= RAIO_DO_E_AZUL.farol && Math.abs(p.y - LUGARES_AZUL.farol.altura) <= 16) {
    if (a.etapa === 'farol') {
      cands.push({ dist: dist(LUGARES_AZUL.farol), acao: { tipo: 'alem-farol-azul', rotulo: 'E: acender o farol' } });
    } else if (!estado?.alem?.farois?.includes?.('azul')) {
      cands.push({ dist: dist(LUGARES_AZUL.farol), acao: { tipo: 'alem-farol-frio-azul', rotulo: 'E: olhar o farol' } });
    }
  }
  if (a.etapa === 'canto' && dist(LUGARES_AZUL.farol) <= 160) {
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
