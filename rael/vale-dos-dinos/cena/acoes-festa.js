// acoes-festa.js — a barra de espaço na Festa das estrelas: liga festa.js (a conta) a festa-3d.js (o que se vê).
import * as V from '../vale.js';
import { FIGURA_DANCA, FIGURA_FESTA } from '../dados.js';
import { DANCAS, FOGOS, TEMPO_DANCA, criarFesta, dancar, dancasQueFaltam, passoFesta, podeDancar } from '../festa.js';
import { aplicarGesto, gestoDaDanca } from './festa-3d.js';

const PARADO = Object.freeze({});
const VE_O_CONVITE = 60; // m

export function criarAcoesFesta({ estadoMissoes, estadoEstrelas, salvo, festa3d, camera, camControle, movimentoReduzido, aoSom, aoDancar, aoConcluir }) {
  const festa = criarFesta();
  let vez = 0;

  /** Espaço. Devolve `false` quando não é hora de dançar, e a barra faz o de sempre. */
  function executar(estado) {
    if (!podeDancar(festa, estadoMissoes, estado)) return false;
    const ev = dancar(festa, estadoMissoes, estado, { nascidos: salvo.nascidos });
    if (!ev) return true; // ainda no meio da dança: o aperto não vira rugido
    if (ev.comecou) {
      vez = 0;
      festa3d.comecar({ especie: estado.especie, camera, quantasEstrelas: estadoEstrelas.pegas.size });
      camControle.iniciarViagem({ x: V.NINHO.x, z: V.NINHO.z, y: V.alturaDoChao(V.NINHO.x, V.NINHO.z) + 1.5 }, { de: estado, movimentoReduzido, dist: 21, alt: 4.5, fica: 2.4 });
    }
    aoSom('danca', { vez: vez % DANCAS.length });
    vez += 1;
    festa3d.soltarFogo(ev.fogo);
    aoDancar(ev);
    if (ev.concluiu) {
      festa3d.finale(FOGOS);
      aoConcluir(ev.concluiu);
    }
    return true;
  }

  /** Um quadro, depois de as missões e de o dino dele irem para o lugar. */
  function atualizar(dt, t, estado, dinoAtivo) {
    if (passoFesta(festa, estadoMissoes, estado, dt).acabou) festa3d.acabar();
    if (festa.danca && !estado.voo) aplicarGesto(dinoAtivo.raiz, gestoDaDanca(festa.danca.tipo, festa.danca.tempo / TEMPO_DANCA, movimentoReduzido), 0.8);
    const { abriram } = festa3d.atualizar(dt, t, { noite: festa.noite, danca: festa.danca, especie: estado.especie, camera, jogador: estado });
    if (abriram > 0) aoSom('fogos');
  }

  return {
    executar,
    atualizar,
    /** Dançando ele não anda: o corpo volta ao lugar em pouco mais de um segundo. */
    entrada: teclas => (festa.danca ? PARADO : teclas),
    icone: estado => (podeDancar(festa, estadoMissoes, estado) ? FIGURA_DANCA : null),
    ativa: () => festa.ativa,
    noite: () => festa.noite,
    /** O convite em cima do ninho, até a primeira festa ficar pronta. */
    balao(foco) {
      const faltam = festa.ativa ? 0 : dancasQueFaltam(estadoMissoes);
      const dist = Math.hypot(V.NINHO.x - foco.x, V.NINHO.z - foco.z);
      if (faltam === 0 || dist > VE_O_CONVITE) return null;
      return { mundo: [V.NINHO.x, V.alturaDoChao(V.NINHO.x, V.NINHO.z) + 4.4, V.NINHO.z], figura: FIGURA_FESTA, quantidade: 1, dist };
    },
    estado: () => ({ ...festa, ...festa3d.debugEstado() }),
  };
}
