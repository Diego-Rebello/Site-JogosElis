// acao-contextual.js — que figura vai no botão grande agora (PURO: sem three e sem DOM). `null` = nada a fazer aqui.
import { CAPITULOS_PRONTOS, FIGURA_ESTRELA, FIGURA_FILHOTE, FIGURA_FRUTO, FIGURA_GOTA, FIGURA_OSSO, FIGURA_OVO, FIGURA_PEDRA, FIGURA_POUSAR, FIGURA_SOM, FIGURA_VOAR, MISSAO_POR_ID, estrelasDisponiveis } from './dados.js';
import { lugarAgora, missaoAberta } from './lugares.js';
import { RAIO_BANHO, RAIO_ESCORREGADOR, destinoDaMissao } from './missoes.js';
import * as V from './vale.js';

const RAIO_DO_GESTO = 9; // m
const FIGURA_DE_ENTREGAR = Object.freeze({ m1: FIGURA_OVO, m2: FIGURA_FRUTO, m9: FIGURA_OSSO });

export function iconeAcaoContextual({ estadoAndar, estadoMissoes, estadoEstrelas, rachadas = [], amigosSusto = [] }) {
  if (!estadoAndar) return null;
  const { x, z, especie } = estadoAndar;
  const perto = (p, raio = RAIO_DO_GESTO) => Math.hypot(p.x - x, p.z - z) <= raio;
  if (especie === 'ptero') return estadoAndar.voo?.fase === 'voando' ? FIGURA_POUSAR : FIGURA_VOAR;

  const levando = MISSAO_POR_ID[estadoMissoes.carregando?.missaoId];
  if (levando && FIGURA_DE_ENTREGAR[levando.id]) {
    const destino = destinoDaMissao(levando);
    if (perto(destino, destino.raio + 3)) return FIGURA_DE_ENTREGAR[levando.id];
  }

  /** Alguma coisa desta missão que ainda falta está perto? */
  const falta = (id, raio, serve = () => true) => {
    if (!missaoAberta(estadoMissoes, id)) return false;
    const itens = estadoMissoes.atual?.id === id ? estadoMissoes.atual.itens : estadoMissoes.parciais[id];
    return MISSAO_POR_ID[id].itens.some((_, i) => !itens?.[i] && serve(i) && perto(lugarAgora(estadoMissoes, id, i), raio));
  };
  if (especie === 'rex') {
    if (falta('m2', RAIO_DO_GESTO, i => !estadoMissoes.derrubados.m2?.[i])) return FIGURA_SOM;
    if (V.ESTRELAS.some(e => e.como === 'rugido' && !estadoEstrelas.pegas.has(e.id) && !estadoEstrelas.caidas.has(e.id) && perto(e))) return FIGURA_SOM;
    if (amigosSusto.some(a => !a.noAlto && perto(a))) return FIGURA_SOM;
  } else if (especie === 'tri') {
    if (rachadas.some(p => perto(p))) return FIGURA_PEDRA;
  } else if (especie === 'braq') {
    if (falta('m8', RAIO_ESCORREGADOR + 0.5)) return FIGURA_FILHOTE;
    if ((estadoMissoes.aguaNaBoca ?? 0) > 0 && falta('m7', RAIO_BANHO)) return FIGURA_GOTA;
    if (estrelasDisponiveis(CAPITULOS_PRONTOS).some(e => e.como === 'pescoco' && !estadoEstrelas.pegas.has(e.id) && perto(e, 7))) return FIGURA_ESTRELA;
  }
  return null;
}
