// casas-telas.js — as telas da Parte 4: os sete desenhos, a faixa “cresceu!” e a prova da parede.
//
// Só mostra e avisa: quem muda o jogo salvo é o casas-passos.js, pela página. O nome dos filhotes é a Elis quem
// escreve, então entra sempre como texto, nunca como HTML.

import {
  criarBrinquedoAgua, criarBrinquedoBrasa, criarBrinquedoCristal, criarBrinquedoFolha, criarBrinquedoGelo,
  criarBrinquedoLua, criarConstrucaoLivre, criarPainelPeriscopio,
} from './casas-brinquedos.js';
import {
  FAIXAS_DE_VENTO, faixaDoVento, ilhasAlvoDoNivel, lerBrinquedoNuvem, quantasRegadas, ventoDescoberto,
} from './casa-nuvem.js';
import { DONOS_DAS_CASAS, MAX_LINHAS_DA_CONSTELACAO } from './casas-base.js';
import { CASAS } from './casas-lugares.js';
import { FALAS_DAS_CASAS, TEMPO_DO_SOPRO, nomeDoDono } from './casas-passos.js';
import { ORDEM_DOS_DESENHOS, desenharCasa } from './desenhos.js';
import { criarElemento as el } from './elementos.js';
import { expansao } from './expansao-ponte.js';
import {
  PONTOS_CONSTELACAO, SUGESTOES_CONSTELACAO, alternarLinhaConstelacao, nomeFinalConstelacao, podeConfirmarConstelacao, posicaoNoDesenho,
} from './sete-luzes.js';

const tecla = texto => el('kbd', { texto });
const escrever = (no, texto) => { if (no.textContent !== texto) no.textContent = texto; };
const FIG = nome => `/figuras/dragoes/${nome}.svg`;
const BRINQUEDOS = Object.freeze({
  brasa: criarBrinquedoBrasa,
  gelo: criarBrinquedoGelo,
  folha: criarBrinquedoFolha,
  agua: criarBrinquedoAgua,
  cristal: criarBrinquedoCristal,
  lua: criarBrinquedoLua,
});
const TEMPO_DA_FAIXA = 9;
const TEMPO_DA_PROVA = 5;
/** Fora, a parede vai do ar da casa até onde o sopro leva; dentro, não muda. */
export const PROVA_DA_PAREDE = Object.freeze({ de: 25, ate: 60, dentro: 25 });
const ALTURA_DO_TUBO = grau => 14 + ((grau - 10) / 55) * 82;


/** O Tab dá a volta dentro da tela. */
function prenderFoco(e, raiz) {
  const lista = [...raiz.querySelectorAll('button, input')];
  if (!lista.length) return;
  e.preventDefault();
  const i = lista.indexOf(document.activeElement);
  lista[(i + (e.shiftKey ? -1 : 1) + lista.length) % lista.length].focus();
}

/**
 * `obterEstado()`: o jogo agora. `aoVerDesenhos()`: ela escolheu começar pela primeira casa.
 * `aoGuardarBrinquedo(especie, dados)` e `aoConcluirBrinquedo(especie)`: o andamento e o fim do brinquedo.
 * `aoGuardarObra(texto)`: a construção livre mudou. `semMovimento()`: ela pediu menos movimento na tela.
 * `aoFechar()`: uma tela que parava o jogo saiu da frente.
 */
export function criarTelasDasCasas({
  obterEstado, aoVerDesenhos, aoGuardarBrinquedo, aoConcluirBrinquedo, aoGuardarObra, aoAcaoNuvem = () => {},
  aoConfirmarConstelacao = () => {}, aoTirarFoto = () => {}, aoFechar = () => {}, tocar = () => {}, semMovimento = () => false,
}) {
  let brinquedo = null;
  let desenhos = null;
  let constelacaoModal = null;
  let cartaoFinal = null;
  let faixa = null;
  let faixaResta = 0;
  let prova = null;
  let provaResta = 0;
  let nuvemHud = null;

  function abrirDesenhos() {
    if (desenhos) return;
    const estado = obterEstado();
    const vez = ORDEM_DOS_DESENHOS[0];
    const lista = el('ol', { class: 'desenhos__lista' }, ...ORDEM_DOS_DESENHOS.map((e) => {
      const nome = nomeDoDono(estado, e);
      const tela = el('canvas', { width: 256, height: 256, role: 'img', 'aria-label': `Desenho da casa de ${nome}` });
      desenharCasa(tela.getContext('2d'), e);
      return el('li', { class: `desenho${e === vez ? ' desenho--vez' : ''}` }, tela, el('b', { texto: nome }), el('small', { texto: CASAS[e].lugar }));
    }));
    const botao = el('button', {
      type: 'button', class: 'botao-primario', texto: `Começar pela casa de ${nomeDoDono(estado, vez)}`,
      fazer: () => { fecharDesenhos(); aoVerDesenhos(); },
    });
    desenhos = el('section', { class: 'sobreposicao', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'titulo-desenhos' },
      el('div', { class: 'cartao-modal desenhos' },
        el('h2', { id: 'titulo-desenhos', texto: 'Sete desenhos na porta' }),
        lista,
        el('p', {}, el('b', { texto: 'Coruja: ' }), FALAS_DAS_CASAS.desenhos),
        el('div', { class: 'acoes-modal' }, botao)));
    document.body.append(desenhos);
    botao.focus();
  }
  function fecharDesenhos() {
    if (!desenhos) return;
    desenhos.remove();
    desenhos = null;
    aoFechar();
  }

  function abrirBrinquedo(especie, painel = 'brinquedo') {
    if (brinquedo || !BRINQUEDOS[especie]) return;
    const estado = obterEstado();
    const aoSair = () => { tocar('clique'); fecharBrinquedo(); };
    if (painel === 'construir') {
      brinquedo = criarConstrucaoLivre({ obra: estado.casas.blocos, aoGuardar: aoGuardarObra, aoSair, tocar, semMovimento });
    } else if (painel === 'periscopio') {
      brinquedo = criarPainelPeriscopio({ aoSair, tocar });
    } else if (painel === 'cristal-livre') {
      brinquedo = criarBrinquedoCristal({ nivel: estado.nivel, dados: {}, livre: true, aoGuardar: () => {}, aoConcluir: aoSair, aoSair, tocar });
    } else {
      brinquedo = BRINQUEDOS[especie]({
        nivel: estado.nivel,
        dados: estado.casas.casa[especie]?.dados ?? {},
        aoGuardar: dados => aoGuardarBrinquedo(especie, dados),
        aoConcluir: () => { fecharBrinquedo(); aoConcluirBrinquedo(especie); },
        aoSair,
        tocar,
        semMovimento,
      });
    }
    document.body.append(brinquedo.raiz);
    (brinquedo.foco ?? brinquedo.raiz.querySelector('button, input'))?.focus();
  }
  function fecharBrinquedo() {
    if (!brinquedo) return;
    const b = brinquedo;
    brinquedo = null;
    b.aoFechar?.();
    b.raiz.remove();
    aoFechar();
  }

  function mostrarCresceu(especie, luzes) {
    esconderCresceu();
    faixa = el('div', { class: 'casa-cresceu painel', role: 'status' },
      el('img', { src: FIG('lanterna'), alt: '' }),
      el('div', {},
        el('b', { texto: `${nomeDoDono(obterEstado(), especie)} cresceu!` }),
        el('span', { texto: luzes === 1 ? '1 de 7 luzes acesas' : `${luzes} de 7 luzes acesas` })));
    faixaResta = TEMPO_DA_FAIXA;
    document.body.append(faixa);
  }
  function esconderCresceu() {
    faixa?.remove();
    faixa = null;
  }

  function lado(nome, grau) {
    const nivel = el('i', { style: `height:${ALTURA_DO_TUBO(grau)}%` });
    const numero = el('b', { texto: `${grau} °C` });
    return { nivel, numero, raiz: el('div', {}, el('small', { texto: nome }), el('span', { class: 'casa-tubo' }, nivel), numero) };
  }
  function mostrarProva(grau) {
    if (!prova) {
      const fora = lado('Fora', PROVA_DA_PAREDE.de);
      const dentro = lado('Dentro', PROVA_DA_PAREDE.dentro);
      const raiz = el('aside', { class: 'casa-prova painel', 'aria-label': 'A prova da parede' },
        el('div', { class: 'casa-prova__titulo', texto: 'A prova da parede' }),
        el('div', { class: 'casa-prova__lados' }, fora.raiz, el('div', { class: 'casa-prova__parede', 'aria-hidden': 'true' }), dentro.raiz));
      prova = { raiz, fora };
      document.body.append(raiz);
    }
    prova.fora.nivel.style.height = `${ALTURA_DO_TUBO(grau)}%`;
    const texto = `${Math.round(grau)} °C`;
    if (prova.fora.numero.textContent !== texto) prova.fora.numero.textContent = texto;
  }
  function esconderProva() {
    prova?.raiz.remove();
    prova = null;
    provaResta = 0;
  }

  function atualizarNuvemHud(estado) {
    const n = estado.casaNuvem;
    if (!n?.emCima) {
      if (nuvemHud) { nuvemHud.raiz.remove(); nuvemHud = null; }
      return;
    }
    if (!nuvemHud) {
      const alt = el('b');
      const rega = el('span');
      const lista = el('ul', { class: 'nuvem-ventos' });
      const acoes = el('div', { class: 'nuvem-hud__acoes' },
        el('button', { type: 'button', class: 'aviso-botao', texto: 'Soltar uma pena', fazer: () => aoAcaoNuvem('pena') }),
        el('button', { type: 'button', class: 'aviso-botao', texto: 'Voltar para a casa', fazer: () => aoAcaoNuvem('descer') }));
      const raiz = el('aside', { class: 'casa-nuvem-hud painel', role: 'group', 'aria-label': 'Carona no vento' },
        el('div', { class: 'casa-nuvem-hud__topo' }, alt, rega),
        lista,
        el('p', { class: 'casa-nota', }, tecla('W'), ' sobe · ', tecla('S'), ' desce · ', tecla('Espaço'), ' voa'),
        acoes);
      nuvemHud = { raiz, alt, rega, lista, assinatura: '' };
      document.body.append(raiz);
    }
    const f = faixaDoVento(n.y);
    const b = lerBrinquedoNuvem(estado.casas?.casa?.nuvem?.dados);
    const alvos = ilhasAlvoDoNivel(estado.nivel);
    escrever(nuvemHud.alt, `${Math.round(n.y)} m`);
    escrever(nuvemHud.rega, n.livre ? 'passeio livre' : `${quantasRegadas(b, estado.nivel)} de ${alvos.length} ilhas regadas`);
    const sig = `${f.id}:${estado.nivel}:${b.penas}:${b.regadas}`;
    if (nuvemHud.assinatura !== sig) {
      nuvemHud.assinatura = sig;
      nuvemHud.lista.replaceChildren(...FAIXAS_DE_VENTO.map((v) => {
        const sabe = n.livre || estado.nivel !== 'desafio' || ventoDescoberto(b, v.id);
        return el('li', { class: `nuvem-vento${v.id === f.id ? ' nuvem-vento--ativa' : ''}`, style: `--cor-vento:${v.css}`, ...(v.id === f.id ? { 'aria-current': 'true' } : {}) },
          el('span', { texto: `${v.min}–${v.max} m` }),
          el('b', { texto: sabe ? `${v.seta} ${v.nome}` : '?' }));
      }));
    }
  }

  /** Um quadro, com o jogo andando. */
  function atualizar(dt, estado) {
    if (faixa) {
      faixaResta -= dt;
      if (faixaResta <= 0) esconderCresceu();
    }
    const ped = estado.casaPedido?.especie === 'brasa' ? estado.casaPedido : null;
    if (ped && ped.fase !== 'volta') {
      const u = ped.fase === 'sopra' ? Math.min(1, ped.t / TEMPO_DO_SOPRO) : 0;
      mostrarProva(PROVA_DA_PAREDE.de + (PROVA_DA_PAREDE.ate - PROVA_DA_PAREDE.de) * u);
      provaResta = TEMPO_DA_PROVA;
    } else if (prova) {
      provaResta -= dt;
      if (ped) mostrarProva(PROVA_DA_PAREDE.ate);
      if (provaResta <= 0 || estado.casaCena) esconderProva();
    }
    atualizarNuvemHud(estado);
  }

  function desenharConstelacaoEmCanvas(canvas, linhas, { selecionado = null } = {}) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#071029';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 240, 168, 0.9)';
    ctx.lineWidth = 4;
    for (const [a, b] of linhas) {
      if (!PONTOS_CONSTELACAO[a] || !PONTOS_CONSTELACAO[b]) continue;
      const pa = posicaoNoDesenho(a, w, h);
      const pb = posicaoNoDesenho(b, w, h);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 22px sans-serif';
    for (const pt of PONTOS_CONSTELACAO) {
      const { x, y } = posicaoNoDesenho(pt.indice, w, h);
      const marcada = selecionado === pt.indice;
      ctx.beginPath();
      ctx.arc(x, y, marcada ? 21 : 17, 0, Math.PI * 2);
      ctx.fillStyle = `#${pt.cor.toString(16).padStart(6, '0')}`;
      ctx.fill();
      ctx.lineWidth = marcada ? 6 : 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      // O mesmo número do botão: a cor sozinha não diz qual é.
      ctx.fillStyle = '#0a1530';
      ctx.fillText(String(pt.indice + 1), x, y + 1);
    }
  }

  function fecharConstelacao() {
    if (!constelacaoModal) return;
    constelacaoModal.remove();
    constelacaoModal = null;
    aoFechar();
  }

  function abrirConstelacao({ refazer = false } = {}) {
    if (constelacaoModal) return;
    const estado = obterEstado();
    let linhas = Array.isArray(estado.casas?.constelacao?.linhas) ? estado.casas.constelacao.linhas.map(l => [...l]) : [];
    let escolhido = null;
    const canvas = el('canvas', { width: 640, height: 400, class: 'constelacao-canvas', role: 'img', 'aria-label': 'As sete luzes do arquipélago' });
    let recado = '';
    const contador = el('p', { class: 'constelacao-conta', role: 'status' });
    const input = el('input', {
      id: 'constelacao-nome', type: 'text', maxLength: 24,
      value: estado.casas?.constelacao?.nome || SUGESTOES_CONSTELACAO[0],
      'aria-label': 'Nome da constelação',
    });
    const aviso = el('p', { class: 'constelacao-aviso', role: 'status' });
    const btnOk = el('button', {
      type: 'button', class: 'botao-primario', texto: refazer ? 'Guardar novo desenho' : 'Subir as estrelas!',
      fazer: () => {
        if (!podeConfirmarConstelacao(linhas)) {
          aviso.textContent = 'Ligue pelo menos 2 luzes para formar a sua constelação.';
          botoesLuzes.querySelector('button')?.focus();
          return;
        }
        const nome = nomeFinalConstelacao(input.value);
        fecharConstelacao();
        aoConfirmarConstelacao({ nome, linhas });
      },
    });
    const atualizarUI = () => {
      desenharConstelacaoEmCanvas(canvas, linhas, { selecionado: escolhido });
      contador.textContent = `${linhas.length} de ${MAX_LINHAS_DA_CONSTELACAO} linhas`
        + (escolhido !== null ? ` · Luz ${escolhido + 1} marcada: escolha outra para ligar.` : ` · ${recado || 'Escolha duas luzes para ligar.'}`);
      botoesLuzes.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === escolhido ? 'true' : 'false'));
      if (podeConfirmarConstelacao(linhas)) aviso.textContent = '';
    };
    const tocarPonto = (idx) => {
      tocar('clique');
      if (escolhido === null) {
        escolhido = idx;
      } else if (escolhido === idx) {
        escolhido = null;
      } else {
        const antes = linhas.length;
        linhas = alternarLinhaConstelacao(linhas, escolhido, idx);
        if (linhas.length < antes) recado = `A linha entre ${escolhido + 1} e ${idx + 1} foi apagada.`;
        else if (linhas.length === antes) recado = `As ${MAX_LINHAS_DA_CONSTELACAO} linhas já foram usadas. Apague uma para trocar.`;
        else recado = '';
        escolhido = null;
      }
      atualizarUI();
    };
    const botoesLuzes = el('div', { class: 'constelacao-luzes' }, ...PONTOS_CONSTELACAO.map(pt =>
      el('button', {
        type: 'button', class: 'aviso-botao', texto: `${pt.indice + 1}. ${nomeDoDono(estado, pt.id)}`,
        fazer: () => tocarPonto(pt.indice),
      })));
    const sugestoes = el('div', { class: 'constelacao-sugestoes' }, ...SUGESTOES_CONSTELACAO.map(s =>
      el('button', { type: 'button', class: 'nevoa-sugestao', texto: s, fazer: () => { input.value = s; input.focus(); } })));
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
      let mais = null;
      let menor = 48;
      for (const pt of PONTOS_CONSTELACAO) {
        const q = posicaoNoDesenho(pt.indice, canvas.width, canvas.height);
        const d = Math.hypot(x - q.x, y - q.y);
        if (d < menor) { menor = d; mais = pt.indice; }
      }
      if (mais !== null) tocarPonto(mais);
    });
    constelacaoModal = el('section', {
      class: 'sobreposicao', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'titulo-constelacao',
    },
      el('div', { class: 'cartao-modal constelacao-modal' },
        el('h2', { id: 'titulo-constelacao', texto: refazer ? 'Refazer a constelação' : 'Desenhe a sua constelação' }),
        el('div', { class: 'constelacao-desenho' }, canvas, contador),
        el('div', { class: 'constelacao-lado' },
          botoesLuzes,
          el('div', { class: 'constelacao-acoes-linha' },
            el('button', { type: 'button', class: 'aviso-botao', texto: 'Desfazer', fazer: () => { linhas = linhas.slice(0, -1); escolhido = null; recado = ''; atualizarUI(); } }),
            el('button', { type: 'button', class: 'aviso-botao', texto: 'Limpar tudo', fazer: () => { linhas = []; escolhido = null; recado = ''; atualizarUI(); } })),
          el('label', { for: 'constelacao-nome', texto: 'Nome da constelação:' }),
          input,
          sugestoes),
        aviso,
        el('div', { class: 'acoes-modal' },
          el('button', { type: 'button', class: 'aviso-botao', texto: refazer ? 'Deixar como está' : 'Desenhar depois', fazer: () => { tocar('clique'); fecharConstelacao(); } }),
          btnOk)));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); btnOk.click(); }
    });
    atualizarUI();
    document.body.append(constelacaoModal);
    constelacaoModal.querySelector('.constelacao-luzes button')?.focus();
  }

  function fecharCartaoSeteCasas() {
    if (!cartaoFinal) return;
    cartaoFinal.remove();
    cartaoFinal = null;
    aoFechar();
  }

  function chipDoFilhote(id) {
    const chip = expansao()?.criarChipFilhote?.(id, 52);
    return chip ?? el('span', { 'aria-hidden': 'true' });
  }

  function abrirCartaoSeteCasas() {
    if (cartaoFinal) return;
    const estado = obterEstado();
    const cons = estado.casas?.constelacao ?? { nome: SUGESTOES_CONSTELACAO[0], linhas: [] };
    const canvas = el('canvas', { width: 640, height: 300, class: 'constelacao-canvas', role: 'img', 'aria-label': `Constelação ${cons.nome}` });
    desenharConstelacaoEmCanvas(canvas, cons.linhas ?? []);
    const lista = el('ul', { class: 'sete-casas-lista' }, ...DONOS_DAS_CASAS.map(id =>
      el('li', {}, chipDoFilhote(id), el('b', { texto: nomeDoDono(estado, id) }), el('small', { texto: CASAS[id].lugar }))));
    const btnOk = el('button', {
      type: 'button', class: 'botao-primario', texto: 'Continuar explorando',
      fazer: () => { tocar('clique'); fecharCartaoSeteCasas(); },
    });
    cartaoFinal = el('section', {
      class: 'sobreposicao', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'titulo-sete-casas',
    },
      el('div', { class: 'cartao-modal sete-casas-cartao' },
        el('h2', { id: 'titulo-sete-casas', texto: 'As sete casas' }),
        el('p', { class: 'sete-casas-nome', texto: cons.nome }),
        canvas,
        lista,
        el('p', { texto: 'Os sete amigos agora moram cada um na sua ilha e visitam os pais no Santuário. A sua constelação brilha no céu ao norte toda noite!' }),
        el('div', { class: 'acoes-modal' },
          el('button', { type: 'button', class: 'aviso-botao', texto: 'Tirar foto (F)', fazer: () => { tocar('clique'); aoTirarFoto(); } }),
          btnOk)));
    document.body.append(cartaoFinal);
    btnOk.focus();
  }

  return {
    abrirDesenhos,
    abrirBrinquedo,
    abrirConstelacao,
    abrirCartaoSeteCasas,
    mostrarCresceu,
    esconderCresceu,
    temFaixa: () => Boolean(faixa),
    escondeBussola: () => Boolean(brinquedo?.escondeBussola?.()),
    atualizar,
    /** Com uma destas aberta, o mundo fica parado. */
    estaAberta: () => Boolean(desenhos || brinquedo || constelacaoModal || cartaoFinal),
    /** Um quadro do brinquedo aberto, com o mundo parado. */
    atualizarBrinquedo: dt => brinquedo?.atualizar(dt),
    /** O que a tela aberta quer mostrar na cena, ou `null`. */
    quadro: () => brinquedo?.quadro() ?? null,
    /** Devolve `true` se a tecla era da tela. */
    tratarTecla(e) {
      if (cartaoFinal) {
        if (e.code === 'Escape') { e.preventDefault(); tocar('clique'); fecharCartaoSeteCasas(); }
        else if (e.code === 'Tab') prenderFoco(e, cartaoFinal);
        else if (e.code === 'KeyF') { e.preventDefault(); tocar('clique'); aoTirarFoto(); }
        return true;
      }
      if (constelacaoModal) {
        if (e.code === 'Escape') { e.preventDefault(); tocar('clique'); fecharConstelacao(); }
        else if (e.code === 'Tab') prenderFoco(e, constelacaoModal);
        else if (/^Digit[1-7]$/.test(e.code) && document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
          const i = Number(e.code.slice(-1)) - 1;
          constelacaoModal.querySelectorAll('.constelacao-luzes button')[i]?.click();
        }
        return true;
      }
      if (brinquedo) {
        if (e.code === 'Escape') { e.preventDefault(); tocar('clique'); fecharBrinquedo(); } else if (e.code === 'Tab') prenderFoco(e, brinquedo.raiz);
        else brinquedo.tecla(e);
        return true;
      }
      if (!desenhos) return false;
      if (e.code === 'Escape') { e.preventDefault(); tocar('clique'); fecharDesenhos(); }
      if (e.code === 'Tab') { e.preventDefault(); desenhos.querySelector('button')?.focus(); }
      if (e.code === 'KeyE') { e.preventDefault(); desenhos.querySelector('button')?.click(); }
      return true;
    },
    fechar() {
      fecharDesenhos();
      fecharBrinquedo();
      fecharConstelacao();
      fecharCartaoSeteCasas();
      esconderCresceu();
      esconderProva();
      if (nuvemHud) { nuvemHud.raiz.remove(); nuvemHud = null; }
    },
  };
}
