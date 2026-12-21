// jogo.js — coordenação pura do estado do jogo do Vale dos Dinos (PURO: sem three e sem DOM).

import { CAPITULOS_PRONTOS } from './dados.js';
import { criarEstadoEstrelas, passoEstrelas } from './estrelas.js';
import { criarEstadoMissoes, passoMissoes, sincronizarSalvoMissoes } from './missoes.js';
import { estaNoAlto, lugarDePouso } from './voar.js';

export function criarJogo(salvo, { capitulos = CAPITULOS_PRONTOS } = {}) {
  const estrelas = criarEstadoEstrelas(salvo, { capitulos });
  const missoes = criarEstadoMissoes(salvo);

  function sincronizar(estadoAndar = null, { obstaculos = [] } = {}) {
    if (estadoAndar) {
      salvo.dino = estadoAndar.especie;
      // Salvou voando: volta no chão, no lugar livre mais perto (nem no fundo do lago, nem na lava).
      const onde = estadoAndar.voo ? lugarDePouso(estadoAndar.x, estadoAndar.z, { obstaculos }) : estadoAndar;
      salvo.posicao = { x: onde.x, z: onde.z, rumo: estadoAndar.rumo };
    }
    salvo.estrelas = [...estrelas.pegas];
    sincronizarSalvoMissoes(missoes, salvo);
    return salvo;
  }

  function passo(estadoAndar, dt, { festa = false } = {}) {
    const evEstrelas = passoEstrelas(estrelas, {
      x: estadoAndar.x,
      y: estadoAndar.y,
      z: estadoAndar.z,
      especie: estadoAndar.especie,
      nascidos: salvo.nascidos,
      capitulos,
      voando: Boolean(estadoAndar.voo),
    }, dt);
    const evMissoes = passoMissoes(missoes, {
      x: estadoAndar.x,
      y: estadoAndar.y,
      z: estadoAndar.z,
      especie: estadoAndar.especie,
      nascidos: salvo.nascidos,
      voando: Boolean(estadoAndar.voo),
      noAlto: estaNoAlto(estadoAndar),
      festa,
      dt,
    });
    const precisaSalvar = evEstrelas.coletadas.length > 0
      || evMissoes.entregou.length > 0
      || Boolean(evMissoes.concluiu);
    if (precisaSalvar) {
      sincronizar(estadoAndar);
    }
    return { evEstrelas, evMissoes, precisaSalvar };
  }

  return { estrelas, missoes, sincronizar, passo };
}
