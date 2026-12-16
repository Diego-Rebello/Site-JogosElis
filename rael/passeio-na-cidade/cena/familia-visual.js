/**
 * cena/familia-visual.js — o que se mexe no Carro da família e nas missões dele (P20, Fase D):
 * pisca na curva, porta-malas, tampa do tanque, sacolas, quem vai no banco de trás, quem espera
 * na calçada e o sorvete. Chamado a cada quadro pelo sincronizador.
 */
import * as THREE from 'three';
import {
  CORES_DAS_SACOLAS, abrirPortaMalas, abrirTampaDoTanque, acenderPisca, criarCarrinhoDeCompras, criarCasquinha,
  criarSacola, vestirAmiguinho, vestirVovo,
} from './familia-3d.js';
import { criarBichinho } from './pecas-cidade.js';
import { CORES_DAS_MOCHILAS } from '../missoes/escola.js';
import { calcadaDaCasa, lugaresDaFamilia } from '../missoes/familia-lugares.js';
import { obterSabor } from '../missoes/sorveteria.js';
import { DURACAO_PASSO_ACAO } from '../acao.js';
import {
  atualizarMedidorDeCombustivel, balaoDesenhado, criarMangueira, criarMedidorDeCombustivel,
  desenharBombaDeCombustivel, posicionarMangueira,
} from './pecas-missoes.js';
import { descartarObjeto3D } from './veiculos.js';

/** Volante a partir do qual o pisca acende (rad; o máximo é 0,62). */
export const VOLANTE_DO_PISCA = 0.12;

/** Lado do pisca para o estado do carro: 'esquerda', 'direita' ou null. */
export function ladoDoPisca(carro) {
  if (!carro) return null;
  const curva = carro.curvaAssistida?.direcao;
  if (curva === 'esquerda' || curva === 'direita') return curva;
  if (Math.abs(carro.velocidade || 0) < 0.3 || carro.encaixe) return null;
  const volante = carro.volante || 0;
  if (volante > VOLANTE_DO_PISCA) return 'esquerda';
  if (volante < -VOLANTE_DO_PISCA) return 'direita';
  return null;
}

/** Chega `atual` perto de `alvo` sem passar dele, `velocidade` por segundo. */
function aproximar(atual, alvo, velocidade, dt) {
  const passo = velocidade * Math.max(0, dt || 0);
  if (Math.abs(alvo - atual) <= passo) return alvo;
  return atual + Math.sign(alvo - atual) * passo;
}

/** Bicho da vovó (com óculos, xale e coque). */
export const BICHO_DA_VOVO = 'gato';
/** Escala de quem espera na calçada e de quem vai sentado (local do carro, que aumenta 1,2). */
const ESCALA_NA_CALCADA = 0.85;
const ESCALA_SENTADO = 0.46;
/** Quanto abaixo do ponto do assento fica a base do bichinho sentado (cabeça na altura da janela). */
const BAIXAR_SENTADO = 0.14;
const DURACAO_ENTRAR = 0.8;
const DURACAO_SAIR = 1.4;

/**
 * Quem deveria aparecer agora: amiguinhos da escola e a vovó, esperando na calçada ou sentados
 * no carro. `destino` é para onde cada um desce quando a missão acaba.
 */
export function pessoasDaMissao(estado, mapa) {
  const lista = [];
  const indice = estado?.indiceMissao || 0;
  const missao = estado?.missoes?.[indice];
  if (!missao || estado.concluido) return lista;
  if (missao.tipo === 'escola' && Array.isArray(missao.amigos)) {
    const escola = missao.lugar || lugaresDaFamilia(mapa).escola;
    missao.amigos.forEach((amigo, i) => {
      const sentado = i < (missao.buscados || 0);
      lista.push({
        chave: `${indice}:amigo:${i}`,
        tipo: 'amigo',
        bicho: amigo.bicho,
        mochila: CORES_DAS_MOCHILAS[(amigo.mochila ?? i) % CORES_DAS_MOCHILAS.length],
        modo: sentado ? 'sentado' : 'esperando',
        assento: 1 + (i % 3),
        calcada: calcadaDaCasa(amigo.numero, mapa),
        destino: escola?.calcada || null,
      });
    });
  } else if (missao.tipo === 'vovo') {
    const terminal = missao.lugar || lugaresDaFamilia(mapa).terminal;
    const casa = calcadaDaCasa(missao.numero, mapa);
    lista.push({
      chave: `${indice}:vovo`,
      tipo: 'vovo',
      bicho: BICHO_DA_VOVO,
      modo: missao.aBordo ? 'sentado' : 'esperando',
      assento: 0,
      calcada: terminal?.calcada || null,
      destino: casa?.porta || casa || null,
    });
  }
  return lista;
}

export function criarVisualDaFamilia({ cidade, grupoMissoes, mapa, reduzirMovimento = false }) {
  let relogio = 0;
  let ladoAtual = null;
  let segurarPisca = 0;
  let tampa = 0;
  /** Posto (D2): balão sobre a ilha, medidor sobre o carro e mangueira da bomba até a tampa. */
  let posto = null;
  /** Mercado (D3): carrinho atrás do carro e sacolas indo dele para o porta-malas. */
  let mercado = null;
  let portaMalas = 0;
  /** Amiguinhos e vovó (D4): chave → { obj, modo, t, assento, destino, pos }. */
  const pessoas = new Map();
  /** Casquinha que aparece em cima do carro quando o sorvete certo é escolhido. */
  let casquinha = null;
  let sorveteMostrado = -1;
  const vecTampa = new THREE.Vector3();
  const vecDe = new THREE.Vector3();
  const vecPara = new THREE.Vector3();
  const vecBomba = new THREE.Vector3();

  function descartar(obj) {
    if (!obj) return;
    obj.parent?.remove(obj);
    descartarObjeto3D(obj);
  }

  function limparPosto() {
    if (!posto) return;
    descartar(posto.balao);
    descartar(posto.medidor);
    descartar(posto.mangueira);
    posto = null;
  }

  function novaPessoa(p) {
    const obj = criarBichinho(p.bicho);
    if (p.tipo === 'amigo') vestirAmiguinho(obj, p.mochila);
    else vestirVovo(obj);
    obj.userData.mala && grupoMissoes.add(obj.userData.mala);
    return obj;
  }

  function soltarPessoa(chave) {
    const r = pessoas.get(chave);
    if (!r) return;
    descartar(r.obj.userData.mala);
    descartar(r.obj);
    pessoas.delete(chave);
  }

  function limparPessoas() {
    for (const chave of [...pessoas.keys()]) soltarPessoa(chave);
    descartar(casquinha);
    casquinha = null;
  }

  /** Posição no mundo do assento `i` do carro. */
  function assentoNoMundo(carro, i, alvo) {
    const assento = carro.userData.assentos?.[i];
    alvo.copy(assento || new THREE.Vector3(0, 0.72, 0));
    return carro.localToWorld(alvo);
  }

  function colocarSentado(carro, r) {
    if (r.obj.parent !== carro) {
      r.obj.parent?.remove(r.obj);
      carro.add(r.obj);
    }
    const assento = carro.userData.assentos?.[r.assento];
    if (assento) r.obj.position.set(assento.x, assento.y - BAIXAR_SENTADO, assento.z);
    r.obj.rotation.set(0, 0, 0);
    r.obj.scale.setScalar(ESCALA_SENTADO);
  }

  function colocarNaCalcada(r, x, z, olharX, olharZ, pulo = 0) {
    if (r.obj.parent !== grupoMissoes) {
      r.obj.parent?.remove(r.obj);
      grupoMissoes.add(r.obj);
    }
    r.obj.position.set(x, 0.12 + pulo, z);
    r.obj.rotation.set(0, Math.atan2(-(olharX - x), -(olharZ - z)), 0);
    r.obj.scale.setScalar(ESCALA_NA_CALCADA);
  }

  /**
   * Amiguinhos e vovó: esperam na calçada (pulando de leve), entram no carro com um pulinho e
   * vão sentados; quando a missão acaba, descem e vão até a porta do destino.
   */
  function atualizarPessoas(estado, carro, dt, imediato) {
    const lista = pessoasDaMissao(estado, mapa);
    const vistas = new Set();
    const passo = Math.max(0, dt || 0);
    for (const p of lista) {
      vistas.add(p.chave);
      let r = pessoas.get(p.chave);
      if (!r) {
        r = { obj: novaPessoa(p), modo: p.modo, t: 0, assento: p.assento, destino: p.destino, de: null };
        pessoas.set(p.chave, r);
      }
      r.destino = p.destino;
      if (p.modo === 'esperando') {
        r.modo = 'esperando';
        const c = p.calcada;
        if (!c) continue;
        const pulo = reduzirMovimento || imediato ? 0 : Math.max(0, Math.sin(relogio * 5 + r.assento)) * 0.12;
        // Olha para o carro (vira para ele quando ele chega).
        colocarNaCalcada(r, c.x, c.z, carro.position.x, carro.position.z, pulo);
        if (r.obj.userData.mala) {
          r.obj.userData.mala.position.set(c.x + 0.6, 0.12, c.z);
          r.obj.userData.mala.visible = true;
        }
      } else if (r.modo === 'esperando' || r.modo === 'entrando') {
        // Do lugar onde estava até o assento, com um pulinho; encolhe para caber no carro.
        if (r.modo === 'esperando') {
          r.modo = 'entrando';
          r.t = 0;
          r.de = r.obj.getWorldPosition(new THREE.Vector3());
          if (r.obj.userData.mala) r.obj.userData.mala.visible = false;
        }
        r.t += imediato || reduzirMovimento ? DURACAO_ENTRAR : passo;
        const k = Math.min(1, r.t / DURACAO_ENTRAR);
        if (k >= 1) {
          r.modo = 'sentado';
          colocarSentado(carro, r);
        } else {
          assentoNoMundo(carro, r.assento, vecPara);
          vecDe.copy(r.de).lerp(vecPara, k);
          colocarNaCalcada(r, vecDe.x, vecDe.z, vecPara.x, vecPara.z, Math.sin(Math.PI * k) * 1.0 + (vecPara.y - 0.4) * k);
          r.obj.scale.setScalar(ESCALA_NA_CALCADA + (ESCALA_SENTADO * 1.2 - ESCALA_NA_CALCADA) * k);
        }
      } else {
        r.modo = 'sentado';
        colocarSentado(carro, r);
      }
    }
    // Quem sumiu da lista: se estava no carro, desce até o destino; se esperava, só some.
    for (const [chave, r] of pessoas) {
      if (vistas.has(chave)) continue;
      if (r.modo === 'sentado' || r.modo === 'entrando') {
        r.modo = 'saindo';
        r.t = 0;
        r.de = r.obj.getWorldPosition(new THREE.Vector3());
      }
      if (r.modo !== 'saindo' || !r.destino) {
        soltarPessoa(chave);
        continue;
      }
      r.t += imediato || reduzirMovimento ? DURACAO_SAIR : passo;
      const k = Math.min(1, r.t / DURACAO_SAIR);
      vecDe.copy(r.de).lerp(vecPara.set(r.destino.x, 0, r.destino.z), k);
      colocarNaCalcada(r, vecDe.x, vecDe.z, r.destino.x, r.destino.z, Math.abs(Math.sin(Math.PI * k * 3)) * 0.18);
      r.obj.scale.setScalar(ESCALA_NA_CALCADA * (k > 0.85 ? Math.max(0.01, (1 - k) / 0.15) : 1));
      if (k >= 1) soltarPessoa(chave);
    }
  }

  /** Casquinha em cima do carro por 2,5 s quando o sorvete certo é escolhido. */
  function atualizarSorvete(estado, carro, dt, imediato) {
    const anterior = estado.missoes?.[(estado.indiceMissao || 0) - 1];
    const indiceAnterior = (estado.indiceMissao || 0) - 1;
    if (anterior?.tipo === 'sorveteria' && anterior.fase === 'entregue' && sorveteMostrado !== indiceAnterior) {
      sorveteMostrado = indiceAnterior;
      descartar(casquinha);
      casquinha = criarCasquinha(obterSabor(anterior.pedido)?.hex);
      casquinha.userData.t = 0;
      carro.add(casquinha);
    }
    if (!casquinha) return;
    casquinha.userData.t += imediato ? 0 : Math.max(0, dt || 0);
    const t = casquinha.userData.t;
    casquinha.position.set(0, 1.6 + Math.min(1, t * 3) * 0.5, 0);
    casquinha.rotation.y = reduzirMovimento ? 0 : t * 2;
    if (t > 2.5) {
      descartar(casquinha);
      casquinha = null;
    }
  }

  function limparMercado() {
    if (!mercado) return;
    descartar(mercado.carrinho);
    for (const sacola of mercado.sacolas) descartar(sacola);
    mercado = null;
  }

  /**
   * Sacolas do mercado: ao parar na vaga certa, o porta-malas abre e aparece o carrinho atrás do
   * carro com N sacolas; a cada toque, uma voa do carrinho para o porta-malas. Quando a missão
   * acaba, o carrinho some, o porta-malas fecha e as sacolas somem junto com ele fechado.
   */
  function atualizarMercado(estado, carro, missao, dt, imediato) {
    const acao = estado.acao?.acao === 'sacolas' ? estado.acao : null;
    const aberto = Boolean(acao);
    portaMalas = imediato || reduzirMovimento ? (aberto ? 1 : 0) : aproximar(portaMalas, aberto ? 1 : 0, 2.2, dt);
    abrirPortaMalas(carro, portaMalas);

    if (!acao) {
      if (mercado) {
        if (mercado.carrinho) {
          descartar(mercado.carrinho);
          mercado.carrinho = null;
        }
        // As sacolas que já entraram ficam até o porta-malas fechar; as outras somem.
        for (const sacola of mercado.sacolas) if (!sacola.userData.noCarro) sacola.visible = false;
        if (portaMalas <= 0.001 || missao?.tipo !== 'mercado') {
          if (portaMalas <= 0.001) limparMercado();
        }
      }
      return;
    }

    const total = acao.total || 3;
    if (!mercado || mercado.total !== total || mercado.carroId !== carro.uuid) {
      limparMercado();
      const carrinho = criarCarrinhoDeCompras();
      // Atrás do carro, um pouco para a direita (o carro entra de frente na vaga).
      carrinho.position.set(0.95, 0, 3.05);
      carrinho.rotation.y = Math.PI / 2;
      carro.add(carrinho);
      const sacolas = [];
      for (let k = 0; k < total; k += 1) {
        const sacola = criarSacola(CORES_DAS_SACOLAS[k % CORES_DAS_SACOLAS.length]);
        sacola.userData.noCarro = false;
        carro.add(sacola);
        sacolas.push(sacola);
      }
      mercado = { total, carroId: carro.uuid, carrinho, sacolas };
    }

    const vagasCarrinho = mercado.carrinho.userData.vagas;
    const vagasMala = carro.userData.vagasPortaMalas || [];
    mercado.carrinho.updateMatrix();
    for (let k = 0; k < total; k += 1) {
      const sacola = mercado.sacolas[k];
      sacola.visible = true;
      // No carrinho (local do carrinho → local do carro).
      vecDe.copy(vagasCarrinho[k % vagasCarrinho.length]).applyMatrix4(mercado.carrinho.matrix);
      if (k >= vagasCarrinho.length) vecDe.y += 0.34;
      vecPara.copy(vagasMala[k % Math.max(1, vagasMala.length)] || vecDe);
      if (k >= vagasMala.length) vecPara.y += 0.3;
      let f = 0;
      if (k < acao.passo - 1) f = 1;
      else if (k === acao.passo - 1) {
        f = imediato || reduzirMovimento || acao.animando <= 0 ? 1 : 1 - acao.animando / DURACAO_PASSO_ACAO;
      }
      sacola.position.lerpVectors(vecDe, vecPara, f);
      sacola.position.y += Math.sin(Math.PI * f) * 0.9;
      sacola.userData.noCarro = f >= 1;
    }
  }

  function atualizarPosto(estado, carro, missao, dt, imediato) {
    const naMissao = !estado.concluido && missao?.tipo === 'posto' && missao.lugar;
    const acao = estado.acao?.acao === 'gasolina' ? estado.acao : null;
    // A tampa abre no 1.º toque e fecha quando o tanque enche (ou se a missão acaba).
    const tampaAlvo = acao && acao.passo >= 1 ? 1 : 0;
    tampa = imediato || reduzirMovimento ? tampaAlvo : aproximar(tampa, tampaAlvo, 3, dt);
    abrirTampaDoTanque(carro, tampa);

    if (!naMissao) {
      limparPosto();
      return;
    }
    const lugar = missao.lugar;
    if (!posto || posto.lugarId !== lugar.id) {
      limparPosto();
      const balao = balaoDesenhado(desenharBombaDeCombustivel);
      const medidor = criarMedidorDeCombustivel();
      medidor.visible = false;
      const mangueira = criarMangueira();
      mangueira.visible = false;
      grupoMissoes.add(balao, medidor, mangueira);
      posto = { lugarId: lugar.id, balao, medidor, mangueira, chave: '' };
    }

    if (!acao) {
      const flutuar = (reduzirMovimento || imediato) ? 0 : Math.sin(relogio * 3) * 0.14;
      posto.balao.visible = true;
      posto.balao.position.set(lugar.x, 6.2 + flutuar, lugar.z);
      posto.medidor.visible = false;
      posto.mangueira.visible = false;
      return;
    }

    posto.balao.visible = false;
    carro.updateMatrixWorld(true);
    posto.medidor.visible = true;
    posto.medidor.position.set(carro.position.x, 2.55, carro.position.z);
    atualizarMedidorDeCombustivel(posto.medidor, acao.passo);

    // A mangueira aparece no 2.º toque (o bico entra) e vai da bomba mais perto até a tampa.
    if (acao.passo >= 2 && carro.userData.tampaDoTanque) {
      vecTampa.copy(carro.userData.tampaDoTanque);
      carro.localToWorld(vecTampa);
      const bombas = lugar.bombas || [{ x: lugar.x, z: lugar.z }];
      const bomba = bombas.reduce((m, b) => (
        Math.hypot(b.x - vecTampa.x, b.z - vecTampa.z) < Math.hypot(m.x - vecTampa.x, m.z - vecTampa.z) ? b : m
      ));
      const lado = Math.sign(vecTampa.z - bomba.z) || 1;
      vecBomba.set(bomba.x, 1.05, bomba.z + lado * 0.32);
      const chave = `${vecTampa.x.toFixed(2)},${vecTampa.z.toFixed(2)}:${vecBomba.x.toFixed(2)}`;
      if (chave !== posto.chave) {
        posicionarMangueira(posto.mangueira, vecBomba, vecTampa);
        posto.chave = chave;
      }
      posto.mangueira.visible = true;
    } else {
      posto.mangueira.visible = false;
    }
  }

  function carroDaFamilia() {
    const carro = cidade.dinamicos.carro;
    return carro?.userData?.tipo === 'familia' ? carro : null;
  }

  function atualizar(estado, dt, { tempoFixo = null, imediato = false } = {}) {
    const carro = carroDaFamilia();
    if (!carro) {
      limparPosto();
      limparMercado();
      limparPessoas();
      return;
    }
    relogio = tempoFixo ?? (relogio + Math.max(0, dt || 0));
    const missao = estado.missoes?.[estado.indiceMissao];
    atualizarPosto(estado, carro, missao, dt, imediato);
    atualizarMercado(estado, carro, missao, dt, imediato);
    atualizarPessoas(estado, carro, dt, imediato);
    atualizarSorvete(estado, carro, dt, imediato);

    // O pisca segura meio segundo depois da curva, para não piscar só uma vez.
    const lado = ladoDoPisca(estado.carro);
    if (lado) {
      ladoAtual = lado;
      segurarPisca = 0.5;
    } else if (segurarPisca > 0) {
      segurarPisca = Math.max(0, segurarPisca - Math.max(0, dt || 0));
      if (segurarPisca <= 0) ladoAtual = null;
    }
    acenderPisca(carro, ladoAtual, relogio);
  }

  function limpar() {
    ladoAtual = null;
    segurarPisca = 0;
    tampa = 0;
    portaMalas = 0;
    limparPosto();
    limparMercado();
    limparPessoas();
    sorveteMostrado = -1;
  }

  return { atualizar, limpar };
}
