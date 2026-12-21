// alem-base.js — o jogo salvo do “Além da névoa” (PURO, no bundle principal).
//
// O formato das 5 fases mora aqui desde a Etapa N0C (decisão W1): as próximas fases usam estes campos sem
// outra migração. O pedaço `alem.js` é que sabe o que cada etapa quer dizer. Aqui só se confere o FORMATO,
// e o que esta versão não conhece fica guardado como está.

/** As 32 entradas do caderno das Fases 1 a 5, mesmo as que ainda não têm texto em dados.js. */
export const IDS_DO_ALEM = Object.freeze([
  // Fase 1 e o fim
  'nevoa-do-mar', 'a-passagem', 'o-acampamento', 'o-mapa-inteiro',
  // Ilha das Pegadas
  'ilha-das-pegadas', 'farol-das-pegadas', 'pegada-fina', 'pegada-gordinha', 'pegada-redonda',
  'pescocudo', 'tres-dedos', 'cacador-pequeno', 'pterossauro',
  // Jardim Gigante
  'jardim-gigante', 'farol-do-jardim', 'flor-gigante', 'abelha', 'danca-das-abelhas', 'flor-da-noite',
  'mariposa', 'fruto-gigante',
  // Buraco Azul
  'anel-de-coral', 'farol-do-buraco-azul', 'buraco-azul', 'cores-que-somem', 'estalactite',
  'bichos-que-brilham', 'baleia-jubarte', 'filhote-de-baleia',
  // O Dragão-Névoa
  'ilha-escondida', 'dragao-nevoa', 'canto-grave',
]);

const MAX_LISTA = 16;
const MAX_LETRAS = 32;
const MAX_ILHAS = 4;
const MAX_FEITOS = 32;
const MAX_PRESENTES = 8;
/** Letras do andamento de uma etapa (`dados`), já em JSON. O campo `alem` inteiro fica em uns 4 kB. */
export const TAMANHO_MAXIMO_DOS_DADOS = 2048;
const CHAVES_PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);

/** Estado inicial de `alem`, antes de a névoa abrir (seção 3.3 do plano das Fases 0 e 1). */
export function criarEstadoAlem() {
  return {
    aberta: false, // a névoa abriu (a Coruja chamou)
    diaAbre: null, // o dia do jogo em que abre, às 6 h (V6)
    dia: null, // o dia em que abriu
    etapa: 'esperar',
    mesa: [], // ids do que ela já pôs no mapa, na ordem
    farois: [], // ids dos faróis acesos
    companhiaDeCasa: null, // quem voava com ela na folha 1 (V7)
    dados: {}, // andamento da etapa; some quando a etapa muda
    ilhas: {}, // { pegadas: { etapa, feitos, dados }, … }; a ilha só aparece quando começa
    daVez: null, // a ilha que a pista segue (W2)
    rumos: {}, // { pegadas: 90, … }: as linhas traçadas na Mesa
    presentes: {}, // { ramo: 'guardado' | 'entregue', … } (W11)
    nome: null, // o nome que ela deu ao Dragão-Névoa
  };
}

const ehObjeto = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const ehTextoCurto = v => typeof v === 'string' && v.length > 0 && v.length <= MAX_LETRAS;
const listaDeTextos = (v, max) => (Array.isArray(v) ? [...new Set(v.filter(ehTextoCurto))].slice(0, max) : []);

/** Copia as chaves curtas de um objeto, passando cada valor por `limpar` (undefined = descarta). */
function mapaCurto(bruto, max, limpar) {
  if (!ehObjeto(bruto)) return {};
  const saida = {};
  for (const [id, valor] of Object.entries(bruto)) {
    if (Object.keys(saida).length >= max) break;
    if (!ehTextoCurto(id) || CHAVES_PROIBIDAS.has(id)) continue;
    const limpo = limpar(valor);
    if (limpo !== undefined) saida[id] = limpo;
  }
  return saida;
}

function diaOuNada(v) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(9999, Math.max(1, Math.floor(v))) : null;
}

/**
 * A “manhã seguinte” é a próxima vez que der 6 h (decisão V6).
 * A Festa dos Filhotes vai das 19 h às 5 h: se acabar às 2 h, abre às 6 h do mesmo dia.
 */
export function diaAbreAposFesta(relogio) {
  const dia = diaOuNada(relogio?.dia) ?? 1;
  const hora = typeof relogio?.hora === 'number' && Number.isFinite(relogio.hora)
    ? ((relogio.hora % 24) + 24) % 24
    : 22;
  return diaOuNada(hora < 6 ? dia : dia + 1);
}

/**
 * Abre a expansão “Além da névoa” uma vez só, às 6 h do `diaAbre` (ou do dia seguinte à festa para
 * salvos que já estavam no `fim` antes desta versão). Chamada em `passo` e `dormirNoNinho`.
 */
export function abrirAlemSeNaHora(estado) {
  if (!estado || estado.etapa && estado.etapa !== 'jogando') {
    return { abriu: false, estado };
  }
  if (estado.ilhaNova?.parte3?.etapa !== 'fim') {
    return { abriu: false, estado };
  }
  const atual = estado.alem ?? criarEstadoAlem();
  if (atual.aberta) {
    return { abriu: false, estado };
  }
  const diaFesta = estado.caderno?.['festa-dos-filhotes']?.dia;
  const diaAbre = diaOuNada(atual.diaAbre) ?? (Number.isFinite(diaFesta) ? diaOuNada(diaFesta + 1) : null);
  const dia = diaOuNada(estado.relogio?.dia) ?? 1;
  const hora = typeof estado.relogio?.hora === 'number' && Number.isFinite(estado.relogio.hora)
    ? ((estado.relogio.hora % 24) + 24) % 24
    : 9;
  if (diaAbre === null || dia < diaAbre || hora < 6) {
    return { abriu: false, estado };
  }
  return {
    abriu: true,
    estado: {
      ...estado,
      alem: {
        ...criarEstadoAlem(),
        ...atual,
        aberta: true,
        diaAbre,
        dia,
        etapa: 'chamado',
      },
    },
  };
}

/**
 * Confere `alem` sem conhecer as fases.
 * - `limparDadosAmigo` e `normalizarNome` vêm de fora: este arquivo não importa o salvar.js nem o jogo.js;
 * - `amigos` já normalizados: só quem já é amigo pode ser a companhia de casa;
 * - `diaDaFesta`: o dia da Festa dos Filhotes, se a Parte 3 acabou. Quem passou da festa antes desta versão
 *   abre a névoa no dia seguinte a ela.
 */
export function normalizarAlem(bruto, {
  limparDadosAmigo, normalizarNome, amigos = {}, diaDaFesta = null,
}) {
  const base = criarEstadoAlem();
  const src = ehObjeto(bruto) ? bruto : {};
  const diaAbre = diaOuNada(src.diaAbre) ?? (diaDaFesta === null ? null : diaOuNada(diaDaFesta + 1));
  if (src.aberta !== true) return { ...base, diaAbre };

  const dadosDaEtapa = (v) => {
    const limpo = limparDadosAmigo(v);
    return JSON.stringify(limpo).length <= TAMANHO_MAXIMO_DOS_DADOS ? limpo : {};
  };
  return {
    aberta: true,
    diaAbre,
    dia: diaOuNada(src.dia),
    etapa: ehTextoCurto(src.etapa) && src.etapa !== 'esperar' ? src.etapa : 'chamado',
    mesa: listaDeTextos(src.mesa, MAX_LISTA),
    farois: listaDeTextos(src.farois, MAX_LISTA),
    companhiaDeCasa: ehTextoCurto(src.companhiaDeCasa) && Object.hasOwn(amigos, src.companhiaDeCasa)
      && amigos[src.companhiaDeCasa]?.etapa === 'amigo'
      ? src.companhiaDeCasa
      : null,
    dados: dadosDaEtapa(src.dados),
    ilhas: mapaCurto(src.ilhas, MAX_ILHAS, v => (ehObjeto(v) && ehTextoCurto(v.etapa)
      ? { etapa: v.etapa, feitos: listaDeTextos(v.feitos, MAX_FEITOS), dados: dadosDaEtapa(v.dados) }
      : undefined)),
    daVez: ehTextoCurto(src.daVez) ? src.daVez : null,
    rumos: mapaCurto(src.rumos, MAX_ILHAS, v => (Number.isInteger(v) && v >= 0 && v < 360 && v % 45 === 0 ? v : undefined)),
    presentes: mapaCurto(src.presentes, MAX_PRESENTES, v => (v === 'guardado' || v === 'entregue' ? v : undefined)),
    nome: typeof src.nome === 'string' ? normalizarNome(src.nome, '') || null : null,
  };
}
