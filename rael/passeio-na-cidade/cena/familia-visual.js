/**
 * cena/familia-visual.js — o que se mexe no Carro da família e nas missões dele (P20, Fase D):
 * pisca na curva, porta-malas, tampa do tanque, sacolas, quem vai no banco de trás, quem espera
 * na calçada e o sorvete. Chamado a cada quadro pelo sincronizador.
 */
import * as THREE from 'three';
import {
  CORES_DAS_SACOLAS, abrirPortaMalas, abrirTampaDoTanque, acenderPisca, criarCarrinhoDeCompras, criarSacola,
} from './familia-3d.js';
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

export function criarVisualDaFamilia({ cidade, grupoMissoes, reduzirMovimento = false }) {
  let relogio = 0;
  let ladoAtual = null;
  let segurarPisca = 0;
  let tampa = 0;
  /** Posto (D2): balão sobre a ilha, medidor sobre o carro e mangueira da bomba até a tampa. */
  let posto = null;
  /** Mercado (D3): carrinho atrás do carro e sacolas indo dele para o porta-malas. */
  let mercado = null;
  let portaMalas = 0;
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
      return;
    }
    relogio = tempoFixo ?? (relogio + Math.max(0, dt || 0));
    const missao = estado.missoes?.[estado.indiceMissao];
    atualizarPosto(estado, carro, missao, dt, imediato);
    atualizarMercado(estado, carro, missao, dt, imediato);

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
  }

  return { atualizar, limpar };
}
