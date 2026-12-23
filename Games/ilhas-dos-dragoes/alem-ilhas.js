// alem-ilhas.js — o que as 3 ilhas da folha 2 têm em comum (PURO).
//
// Centraliza:
// - `ILHAS_PRONTAS` (decisão W18): quais ilhas já estão prontas para montar e aparecer na Mesa;
// - `FAROIS_ALEM` e `rumoDoFarol(id)`: rumos sempre calculados até a ilha do Dragão-Névoa (2110, 20);
// - helpers de etapa e `feitos` em `alem.ilhas[id]`;
// - corte da névoa (3.4, W16) e alcance alvo da névoa da folha 2.

import { ILHAS_DO_ALEM, ilhaDasPegadas } from './ilha-das-pegadas.js';
import { jardimGigante } from './jardim-gigante.js';
import { buracoAzul } from './buraco-azul.js';
import { ilhaDaNevoa } from './ilha-da-nevoa.js';
import { folhaDe } from './folhas.js';
import { quadradoDe } from './mundo.js';
import { rumoPorExtenso } from './falas.js';

/** W18: ilhas prontas nesta versão. Cada fase acrescenta a sua. */
export const ILHAS_PRONTAS = Object.freeze(['pegadas', 'jardim', 'azul', 'nevoa']);

export function ilhaPronta(id) {
  return ILHAS_PRONTAS.includes(id);
}

/** Devolve as definições de relevo/cor das ilhas prontas da folha 2. */
export function ilhasDoAlemProntas() {
  const mapa = {
    pegadas: ilhaDasPegadas,
    jardim: jardimGigante,
    azul: buracoAzul,
    nevoa: ilhaDaNevoa,
  };
  return ILHAS_PRONTAS.map(id => mapa[id]?.()).filter(Boolean);
}

/** Posição de cada farol da folha 2. O Buraco Azul fica no centro (1700, 430); o buraco é que sai do centro. */
export const FAROIS_ALEM = Object.freeze({
  pegadas: Object.freeze({ id: 'pegadas', nome: 'Ilha das Pegadas', x: ILHAS_DO_ALEM.pegadas.x, z: ILHAS_DO_ALEM.pegadas.z }),
  jardim: Object.freeze({ id: 'jardim', nome: 'Jardim Gigante', x: ILHAS_DO_ALEM.jardim.x, z: ILHAS_DO_ALEM.jardim.z }),
  azul: Object.freeze({ id: 'azul', nome: 'Buraco Azul', x: ILHAS_DO_ALEM.buracoAzul.x, z: ILHAS_DO_ALEM.buracoAzul.z }),
});

/**
 * O E vale do pé do farol (`chao`) até um pouco acima da lanterna, que fica a 19 m: o natural é voar até a luz e
 * soprar nela, e lá em cima o E só soltava fogo no ar.
 */
export const noAlcanceDoFarol = (y, chao) => y >= chao - 14 && y <= chao + 30;

/** Rumo de bússola (0 = N, 90 = L, 180 = S, 270 = O) de um farol até a Ilha do Dragão-Névoa. */
export function rumoDoFarol(id) {
  const f = FAROIS_ALEM[id];
  if (!f) return null;
  const alvo = ILHAS_DO_ALEM.nevoa;
  return ((Math.atan2(alvo.x - f.x, -(alvo.z - f.z)) * 180) / Math.PI + 360) % 360;
}

/** Estado padrão de uma ilha em `alem.ilhas[id]`. Etapa desconhecida é tratada como a inicial sem salvar por cima. */
export function estadoDaIlha(estado, id, etapaInicial = 'amigo') {
  const bruto = estado?.alem?.ilhas?.[id];
  if (!bruto || typeof bruto !== 'object') {
    return { etapa: etapaInicial, feitos: [], dados: {} };
  }
  return {
    etapa: typeof bruto.etapa === 'string' && bruto.etapa.length > 0 ? bruto.etapa : etapaInicial,
    feitos: Array.isArray(bruto.feitos) ? [...bruto.feitos] : [],
    dados: bruto.dados && typeof bruto.dados === 'object' ? { ...bruto.dados } : {},
  };
}

/** Atualiza os campos de `alem.ilhas[id]` e opcionalmente `daVez`. */
export function atualizarEstadoIlha(estado, id, patch = {}, { etapaInicial = 'amigo', daVez = undefined } = {}) {
  const atual = estadoDaIlha(estado, id, etapaInicial);
  const proxIlha = {
    ...atual,
    ...patch,
    feitos: patch.feitos ? [...new Set(patch.feitos)] : atual.feitos,
    dados: patch.dados ? { ...patch.dados } : atual.dados,
  };
  return {
    ...estado,
    alem: {
      ...estado.alem,
      ilhas: {
        ...(estado.alem?.ilhas ?? {}),
        [id]: proxIlha,
      },
      ...(daVez === undefined ? {} : { daVez }),
    },
  };
}

/** Marca um item como concluído em `alem.ilhas[id].feitos`. */
export function marcarFeitoIlha(estado, id, feito, etapaInicial = 'amigo') {
  const atual = estadoDaIlha(estado, id, etapaInicial);
  if (atual.feitos.includes(feito)) return estado;
  return atualizarEstadoIlha(estado, id, { feitos: [...atual.feitos, feito] }, { etapaInicial });
}

/**
 * Corte da névoa (3.4, W16): some de vista apenas se a borda mais próxima da ilha estiver além de
 * `fimNevoa + folga` (padrão: 60 m de folga).
 */
export function ilhaVisivelNaNevoa(ilha, posCam, fimNevoa, folga = 60) {
  if (!ilha || !posCam) return true;
  const distBorda = Math.hypot(ilha.x - posCam.x, ilha.z - posCam.z) - (ilha.raio ?? 0);
  return distBorda <= fimNevoa + folga;
}

/**
 * Fim alvo da névoa da folha 2 conforme onde ela está e quais faróis já acenderam (3.4):
 * - 430 m (dia) / 380 m (noite) no mar e perto de ilha apagada;
 * - 650 m (dia) / 600 m (noite) perto de ilha com farol aceso;
 * - 1.100 m depois do `fim`.
 */
export function nevoaAlvoFolha2(estado, pos, fatorNoite = 0) {
  const n = Math.max(0, Math.min(1, fatorNoite));
  const lerp = (a, b) => a + (b - a) * n;
  if (estado?.alem?.etapa === 'morro' && (estado?.alem?.dados?.sustoT ?? 0) > 0) {
    return [12, 48];
  }
  // Na cena final (`festa`), ele puxa a névoa para dentro e o horizonte aparece: a névoa já anda para a do `fim`.
  if (estado?.alem?.etapa === 'fim' || estado?.alem?.etapa === 'festa') {
    return [lerp(90, 80), 1100];
  }
  const farois = Array.isArray(estado?.alem?.farois) ? estado.alem.farois : [];
  if (pos) {
    const mapas = [
      ['pegadas', ILHAS_DO_ALEM.pegadas],
      ['jardim', ILHAS_DO_ALEM.jardim],
      ['azul', ILHAS_DO_ALEM.buracoAzul],
    ];
    for (const [id, ilha] of mapas) {
      if (!farois.includes(id)) continue;
      if (Math.hypot(pos.x - ilha.x, pos.z - ilha.z) <= ilha.raio + 220) {
        return [lerp(90, 75), lerp(650, 600)];
      }
    }
  }
  return [lerp(70, 60), lerp(430, 380)];
}

// ---------------------------------------------------------------------------------------------
// A pista de cada passo e o caminho das ilhas
// ---------------------------------------------------------------------------------------------

/** Os passos de cada ilha, na ordem em que acontecem: é o “passo 3 de 8” do cartão da pista. */
const PASSOS_DAS_ILHAS = Object.freeze({
  pegadas: Object.freeze({ nome: 'Ilha das Pegadas', passos: ['acampamento', 'mesa', 'amigo', 'trilhas', 'filhote', 'fujao', 'farol', 'pegadona'] }),
  jardim: Object.freeze({ nome: 'Jardim Gigante', passos: ['mesa', 'amigo', 'danca', 'polen', 'noite', 'frutos', 'fujao', 'farol', 'rabo'] }),
  azul: Object.freeze({ nome: 'Buraco Azul', passos: ['mesa', 'amigo', 'cores', 'caverna', 'luzes', 'baleia', 'fujao', 'farol', 'canto'] }),
  nevoa: Object.freeze({ nome: 'Ilha escondida', passos: ['mesa', 'presentes', 'morro', 'nome'] }),
});

export function tituloDoPasso(ilha, passo) {
  const info = PASSOS_DAS_ILHAS[ilha];
  const n = info?.passos.indexOf(passo) ?? -1;
  return n < 0 ? (info?.nome ?? 'Além da névoa') : `${info.nome} · passo ${n + 1} de ${info.passos.length}`;
}

/** “Vá para o leste: 140 metros, quadrado K5.” Vazio quando o passo não tem um lugar certo. */
export function ondeFica(pos, alvo) {
  if (!alvo || !pos) return '';
  const d = Math.hypot(alvo.x - pos.x, alvo.z - pos.z);
  const fundo = alvo.y < -3 ? Math.round(-alvo.y) : 0;
  if (d <= 15) return fundo ? `É aqui, a ${fundo} metros de fundo.` : 'É bem aqui, pertinho de você!';
  const graus = ((Math.atan2(alvo.x - pos.x, -(alvo.z - pos.z)) * 180) / Math.PI + 360) % 360;
  const rumo = rumoPorExtenso(['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(graus / 45) % 8]);
  return `Vá para o ${rumo}: ${Math.max(20, Math.round(d / 10) * 10)} metros, quadrado ${quadradoDe(alvo.x, alvo.z)}${fundo ? `, a ${fundo} metros de fundo` : ''}.`;
}

/**
 * Monta a pista de um passo. Do lado de lá da névoa ela é igual nos 3 níveis: diz o que fazer e qual tecla apertar,
 * e traz a seta, a distância e a marca no mapa. O nível muda as contas e as perguntas, e não esconde o caminho.
 */
export function pistaDoPasso({ estado, titulo, texto, alvo = null, y = 4, figura = 'brilho', rumoEntre }) {
  const pos = estado?.posicao;
  const quadrado = alvo ? quadradoDe(alvo.x, alvo.z) : null;
  const naFolha = Boolean(alvo) && folhaDe(alvo.x) === folhaDe(pos?.x ?? 0);
  return {
    id: 'alem',
    titulo,
    texto,
    onde: ondeFica(pos, alvo),
    guia: naFolha ? { x: alvo.x, y, z: alvo.z, sempre: true } : null,
    quadrado,
    rumo: alvo && pos && rumoEntre ? rumoEntre(pos, alvo) : null,
    marco: alvo ? { x: alvo.x, z: alvo.z, figura, rotulo: quadrado } : null,
  };
}

/** As 4 ilhas na ordem em que se abrem, com a situação de cada uma e o que falta fazer nela. */
export function caminhoDasIlhas(estado) {
  const a = estado?.alem ?? {};
  const mesa = Array.isArray(a.mesa) ? a.mesa : [];
  const tudo = a.etapa === 'fim';
  const ilha = (id, nome, figura) => {
    if (tudo || estadoDaIlha(estado, id).etapa === 'fim') return { id, nome, figura, situacao: 'pronta', texto: 'pronta!' };
    if (mesa.includes(id)) return { id, nome, figura, situacao: 'aberta', texto: 'aberta: acenda o farol dela' };
    if (id === 'pegadas' || a.etapa === 'duas-ilhas') return { id, nome, figura, situacao: 'abrir', texto: 'abra agora, na Mesa do Mapa' };
    return { id, nome, figura, situacao: 'fechada', texto: 'para abrir: termine a Ilha das Pegadas' };
  };
  const nevoa = { id: 'nevoa', nome: tudo ? 'Ilha do Dragão-Névoa' : 'Ilha escondida', figura: tudo ? 'morro' : 'nevoa' };
  if (tudo) Object.assign(nevoa, { situacao: 'pronta', texto: 'pronta!' });
  else if (mesa.includes('nevoa')) Object.assign(nevoa, { situacao: 'aberta', texto: 'aberta: leve os 3 presentes' });
  else if (a.etapa === 'tres-rumos') Object.assign(nevoa, { situacao: 'abrir', texto: 'abra agora, na Mesa do Mapa' });
  else Object.assign(nevoa, { situacao: 'fechada', texto: 'para abrir: acenda os 3 faróis' });
  return [
    ilha('pegadas', 'Ilha das Pegadas', 'pegada'),
    ilha('jardim', 'Jardim Gigante', 'flor-gigante'),
    ilha('azul', 'Buraco Azul', 'anel-de-coral'),
    nevoa,
  ];
}

const COMO_ABRIR = Object.freeze({
  jardim: 'O Jardim Gigante ainda está fechado.',
  azul: 'O Buraco Azul ainda está fechado.',
  nevoa: 'Esta ilha ainda está fechada.',
});

/** Ela chegou numa ilha que ainda não abriu: como se abre. Vazio se a ilha já está aberta. */
export function avisoDeIlhaFechada(estado, id) {
  const item = caminhoDasIlhas(estado).find(i => i.id === id);
  if (!COMO_ABRIR[id] || !item || !['fechada', 'abrir'].includes(item.situacao)) return '';
  if (item.situacao === 'abrir') return `${COMO_ABRIR[id]} Para abrir, marque o lugar na Mesa do Mapa, no acampamento.`;
  return id === 'nevoa'
    ? `${COMO_ABRIR[id]} Para abrir, acenda os 3 faróis.`
    : `${COMO_ABRIR[id]} Para abrir, termine primeiro a Ilha das Pegadas.`;
}

/** A ilha fechada em que ela está agora, ou `null`. */
export function ilhaFechadaAqui(estado) {
  const p = estado?.posicao;
  if (!p) return null;
  const lugares = { jardim: ILHAS_DO_ALEM.jardim, azul: ILHAS_DO_ALEM.buracoAzul, nevoa: ILHAS_DO_ALEM.nevoa };
  return Object.keys(lugares).find(id => Math.hypot(p.x - lugares[id].x, p.z - lugares[id].z) <= lugares[id].raio
    && avisoDeIlhaFechada(estado, id)) ?? null;
}
