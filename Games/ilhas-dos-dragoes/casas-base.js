// casas-base.js — o jogo salvo da Parte 4, “Cada um na sua ilha” (PURO, no bundle principal).
//
// O formato das 3 fases mora aqui desde a Etapa 4A: nenhuma etapa depois mexe nele. O pedaço `casas.js` é que
// sabe o que cada passo quer dizer. Aqui só se confere o FORMATO, e a etapa que esta versão não conhece fica
// guardada como está.

import { diaAbreAposFesta } from './alem-base.js';

/** Os 7 donos das casas, na ordem dos desenhos da Coruja. */
export const DONOS_DAS_CASAS = Object.freeze(['brasa', 'nuvem', 'folha', 'agua', 'cristal', 'gelo', 'lua']);

/** As 24 entradas da aba “As Sete Casas”, mesmo as que ainda não têm texto em dados.js. */
export const IDS_DAS_CASAS = Object.freeze([
  'casa-do-brasa', 'brasa-jovem', 'gelo-que-derrete', 'casa-do-gelo', 'gelo-jovem', 'blocos-de-neve',
  'casa-da-folha', 'folha-jovem', 'terra-coberta', 'casa-da-agua', 'agua-jovem', 'lixo-que-viaja',
  'casa-da-nuvem', 'nuvem-jovem', 'ventos-de-cada-altura', 'casa-do-cristal', 'cristal-jovem', 'periscopio',
  'casa-da-lua', 'lua-jovem', 'estrelas-que-giram', 'achar-o-sul', 'minha-constelacao', 'sete-luzes',
]);

const MAX_LETRAS = 32;
const MAX_FEITOS = 6;
const MAX_LETRAS_DO_FEITO = 16;
/** Letras do andamento de uma casa (`dados`), já em JSON. O campo `casas` inteiro cabe em 3 kB. */
export const TAMANHO_DOS_DADOS_DA_CASA = 180;
export const MAX_LINHAS_DA_CONSTELACAO = 12;
/** 8 × 8 × 4 lugares, 2 bits cada um: 64 bytes, 88 letras em base64. */
const FORMATO_DOS_BLOCOS = /^[A-Za-z0-9+/]{86}==$/;
/** O nome de uma constelação que chegou sem nome: o desenho dela vale mais do que o nome que falta. */
const NOME_DA_CONSTELACAO = 'Sete Luzes';

/** Estado inicial de `casas`, antes de os desenhos aparecerem (6.2 do plano). */
export function criarEstadoCasas() {
  return {
    aberta: false,
    diaAbre: null, // o dia do jogo em que abre, às 6 h: a manhã seguinte ao cartão “O mapa inteiro”
    dia: null, // o dia em que abriu
    etapa: 'esperar', // esperar | chamado | casas | luzes | fim
    daVez: null, // a casa que a pista segue
    casa: {}, // { brasa: { etapa: 'brinquedo', feitos: [], dados: {} }, … }: a casa só aparece quando começa
    luzes: [], // quem já acendeu a luz, em ordem. Está aqui = é jovem: não há outro campo com a idade
    blocos: null, // a obra de gelo: 88 letras
    constelacao: null, // { nome, linhas: [[0, 3], …] }
  };
}

const ehObjeto = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const ehTextoCurto = v => typeof v === 'string' && v.length > 0 && v.length <= MAX_LETRAS;
const ehDono = v => DONOS_DAS_CASAS.includes(v);
const diaOuNada = v => (typeof v === 'number' && Number.isFinite(v) ? Math.min(9999, Math.max(1, Math.floor(v))) : null);

/** O dia em que os desenhos aparecem, para quem acabou o Além da névoa agora (`relogio`: a hora do cartão). */
export const diaAbreAposOMapa = relogio => diaAbreAposFesta(relogio);

/** Salvo de antes desta parte: a manhã seguinte ao dia em que o mapa ficou inteiro. */
const diaPeloCaderno = (alem, caderno) => {
  const dia = caderno?.['o-mapa-inteiro']?.dia;
  return alem?.etapa === 'fim' && Number.isFinite(dia) ? diaOuNada(dia + 1) : null;
};

/**
 * Abre a Parte 4 uma vez só, às 6 h do `diaAbre`. Chamada em `passo` e `dormirNoNinho`, como a do Além da névoa.
 */
export function abrirCasasSeNaHora(estado) {
  if (!estado || (estado.etapa && estado.etapa !== 'jogando') || estado.alem?.etapa !== 'fim') {
    return { abriu: false, estado };
  }
  const atual = estado.casas ?? criarEstadoCasas();
  if (atual.aberta) return { abriu: false, estado };
  const diaAbre = diaOuNada(atual.diaAbre) ?? diaPeloCaderno(estado.alem, estado.caderno);
  const dia = diaOuNada(estado.relogio?.dia) ?? 1;
  const hora = Number.isFinite(estado.relogio?.hora) ? estado.relogio.hora : 9;
  if (diaAbre === null || dia < diaAbre || hora < 6) return { abriu: false, estado };
  return {
    abriu: true,
    estado: {
      ...estado,
      casas: {
        ...criarEstadoCasas(), ...atual, aberta: true, diaAbre, dia, etapa: 'chamado',
      },
    },
  };
}

function normalizarConstelacao(bruto, normalizarNome) {
  if (!ehObjeto(bruto) || !Array.isArray(bruto.linhas)) return null;
  const vistas = new Set();
  const linhas = [];
  for (const l of bruto.linhas) {
    if (linhas.length >= MAX_LINHAS_DA_CONSTELACAO) break;
    if (!Array.isArray(l) || l.length !== 2 || !l.every(n => Number.isInteger(n) && n >= 0 && n < 7) || l[0] === l[1]) continue;
    const chave = Math.min(...l) * 7 + Math.max(...l);
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    linhas.push([l[0], l[1]]);
  }
  return linhas.length ? { nome: normalizarNome(bruto.nome, NOME_DA_CONSTELACAO), linhas } : null;
}

/**
 * Confere `casas` sem conhecer os brinquedos. `limparDadosAmigo` e `normalizarNome` vêm de fora: este arquivo não
 * importa o salvar.js nem o jogo.js. `alem` (já normalizado) e `caderno` dão o dia de abrir a quem já tinha
 * acabado o Além da névoa antes desta versão.
 */
export function normalizarCasas(bruto, {
  limparDadosAmigo, normalizarNome, alem = null, caderno = null,
}) {
  const src = ehObjeto(bruto) ? bruto : {};
  const diaAbre = diaOuNada(src.diaAbre) ?? diaPeloCaderno(alem, caderno);
  if (src.aberta !== true) return { ...criarEstadoCasas(), diaAbre };

  const casa = {};
  for (const id of DONOS_DAS_CASAS) {
    const c = ehObjeto(src.casa) && Object.hasOwn(src.casa, id) ? src.casa[id] : null;
    if (!ehObjeto(c) || !ehTextoCurto(c.etapa)) continue;
    const dados = limparDadosAmigo(c.dados);
    casa[id] = {
      etapa: c.etapa,
      feitos: (Array.isArray(c.feitos) ? [...new Set(c.feitos.filter(f => ehTextoCurto(f) && f.length <= MAX_LETRAS_DO_FEITO))] : [])
        .slice(0, MAX_FEITOS),
      dados: JSON.stringify(dados).length <= TAMANHO_DOS_DADOS_DA_CASA ? dados : {},
    };
  }
  return {
    aberta: true,
    diaAbre,
    dia: diaOuNada(src.dia),
    etapa: ehTextoCurto(src.etapa) && src.etapa !== 'esperar' ? src.etapa : 'chamado',
    daVez: ehDono(src.daVez) ? src.daVez : null,
    casa,
    luzes: Array.isArray(src.luzes) ? [...new Set(src.luzes.filter(ehDono))] : [],
    blocos: typeof src.blocos === 'string' && FORMATO_DOS_BLOCOS.test(src.blocos) ? src.blocos : null,
    constelacao: normalizarConstelacao(src.constelacao, normalizarNome),
  };
}
