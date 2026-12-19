// parte3-telas.js — painéis e telas novas da Parte 3 em DOM (fica no pedaço expansao.js).

import { ENTRADA_POR_ID } from './dados.js';
import { PRIMEIRO_PODER } from './ilha-parte3.js';
import { quadradoDe } from './mundo.js';
import {
  CARIMBOS_NA_PAGINA, FIGURA_DA_ESPECIE, TITULOS_LICAO, contarJuntos, dadosDoCartaoFinal, dadosDosPasseios,
  estadoFilhotesEscola, obterParte3, ordemDaFila, pontoDoPasseio,
} from './parte3.js';

let elEscola = null;
let elEscolaLicao = null;
let elEscolaFila = null;
let assinaturaEscola = '';
let elBando = null;
let elBandoCabecas = null;
let elBandoConta = null;
let assinaturaBando = '';

const corCss = n => `#${Number(n).toString(16).padStart(6, '0')}`;

/** A bolinha do filhote: a figura da espécie num círculo da cor do primeiro poder dele. */
export function criarChipFilhote(especie, tamanho = 32) {
  const chip = document.createElement('span');
  chip.className = 'chip-filhote';
  const cor = PRIMEIRO_PODER[especie]?.cor ?? 0xffffff;
  chip.style.setProperty('--cor', corCss(cor));
  chip.style.setProperty('--tam', `${tamanho}px`);
  const img = document.createElement('img');
  img.src = `/figuras/dragoes/${FIGURA_DA_ESPECIE[especie] ?? 'dragao'}.svg`;
  img.alt = '';
  chip.append(img);
  return chip;
}

function garantirPainelEscola(hudRaiz) {
  if (elEscola && elEscola.parentElement === hudRaiz) return elEscola;
  elEscola = document.createElement('aside');
  elEscola.id = 'hud-escola-parte3';
  elEscola.className = 'escola painel';
  elEscola.dataset.ref = 'escola';
  elEscola.setAttribute('aria-label', 'Escola de voo');
  elEscola.hidden = true;

  const titulo = document.createElement('div');
  titulo.className = 'escola__titulo';
  titulo.textContent = 'Escola de voo';

  elEscolaLicao = document.createElement('div');
  elEscolaLicao.className = 'escola__licao';

  elEscolaFila = document.createElement('ol');
  elEscolaFila.className = 'escola__fila';

  elEscola.append(titulo, elEscolaLicao, elEscolaFila);
  hudRaiz.append(elEscola);
  return elEscola;
}

function garantirPainelBando(hudRaiz) {
  if (elBando && elBando.parentElement === hudRaiz) return elBando;
  elBando = document.createElement('aside');
  elBando.id = 'hud-bando-parte3';
  elBando.className = 'bando painel';
  elBando.dataset.ref = 'bando';
  elBando.setAttribute('aria-label', 'O bando');
  elBando.hidden = true;
  const titulo = document.createElement('div');
  titulo.className = 'bando__titulo';
  titulo.textContent = 'O bando';
  elBandoCabecas = document.createElement('div');
  elBandoCabecas.className = 'bando__cabecas';
  elBandoConta = document.createElement('div');
  elBandoConta.className = 'bando__conta';
  elBando.append(titulo, elBandoCabecas, elBandoConta);
  hudRaiz.append(elBando);
  return elBando;
}

/** O painel “O bando” do grande voo, no mesmo lugar do painel da escola. */
function atualizarPainelBando(hudRaiz, estado, p3, bandoDev) {
  const ativo = estado?.etapa === 'jogando' && p3.etapa === 'grande-voo';
  if (!ativo && !elBando) return;
  garantirPainelBando(hudRaiz).hidden = !ativo;
  if (!ativo) {
    assinaturaBando = '';
    return;
  }
  const ordem = ordemDaFila(estado.ilhaNova);
  const bando = estado.bandoParte3 ?? bandoDev ?? null;
  const juntos = bando ? contarJuntos(bando, estado.posicao) : ordem.length;
  const ass = `${ordem.join(',')}|${juntos}`;
  if (ass === assinaturaBando) return;
  assinaturaBando = ass;
  elBandoCabecas.replaceChildren(...ordem.map(esp => criarChipFilhote(esp, 30)));
  elBandoConta.textContent = `${juntos} de ${ordem.length} juntos`;
}

/** Atualiza os widgets de HUD novos da Parte 3 (“Escola de voo” e “O bando”). */
export function atualizarHudParte3(hudRaiz, estado, opts = {}) {
  if (!hudRaiz) return;
  atualizarPainelBando(hudRaiz, estado, obterParte3(estado?.ilhaNova), opts.bandoDev);
  const p3 = obterParte3(estado?.ilhaNova);
  const forcada = opts.telaDev === 'licao';
  const ativa = forcada || (estado?.etapa === 'jogando' && p3.etapa === 'escola');

  if (!ativa && !elEscola) return;
  const painel = garantirPainelEscola(hudRaiz);
  painel.hidden = !ativa;
  if (!ativa) {
    assinaturaEscola = '';
    return;
  }

  const licao = forcada && opts.valorDev ? Math.max(1, Math.min(3, Math.floor(Number(opts.valorDev)))) : (p3.licao ?? 1);
  const linhas = estadoFilhotesEscola(estado);
  const ass = `${licao}|${linhas.map(l => `${l.especie}:${l.nome}:${l.estado}`).join(',')}`;
  if (ass === assinaturaEscola) return;
  assinaturaEscola = ass;

  elEscolaLicao.textContent = `Lição ${licao} de 3 · ${TITULOS_LICAO[licao] ?? TITULOS_LICAO[1]}`;
  elEscolaFila.replaceChildren(
    ...linhas.map((item) => {
      const li = document.createElement('li');
      li.className = `escola__filhote escola__filhote--${item.estado}`;

      const nome = document.createElement('span');
      nome.className = 'escola__nome';
      nome.textContent = item.nome;

      const est = document.createElement('span');
      est.className = 'escola__estado';
      est.textContent = item.rotulo;

      li.append(criarChipFilhote(item.especie, 32), nome, est);
      return li;
    }),
  );
}

// ---- O cartão final (F8), na moldura do cartão do Festival ----

let elCartaoFinal = null;

const el = (tag, classe = '', texto = null) => {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== null) e.textContent = texto;
  return e;
};
const figura = (nome) => {
  const img = document.createElement('img');
  img.src = `/figuras/dragoes/${nome}.svg`;
  img.alt = '';
  return img;
};

export function fecharCartaoFinalParte3() {
  elCartaoFinal?.remove();
  elCartaoFinal = null;
}

/** Abre o cartão final. `aoFoto` nulo esconde o botão da foto. */
export function abrirCartaoFinalParte3(estado, { jogadora, tempoDeJogo = '', aoContinuar = null, aoFoto = null } = {}) {
  fecharCartaoFinalParte3();
  const d = dadosDoCartaoFinal(estado, jogadora);
  const tela = el('section', 'sobreposicao');
  tela.id = 'tela-final-parte3';
  tela.dataset.ref = 'cartao-final';
  tela.setAttribute('role', 'dialog');
  tela.setAttribute('aria-modal', 'true');
  tela.setAttribute('aria-labelledby', 'titulo-final');

  const cartao = el('div', 'cartao-modal cartao-modal--festival cartao-modal--ilha');
  const enfeite = el('div', 'festival-estrelas');
  enfeite.setAttribute('aria-hidden', 'true');
  enfeite.append(figura('estrela'), figura('ilha'), figura('estrela'));
  const titulo = el('h2', '', 'Ilha Misteriosa');
  titulo.id = 'titulo-final';

  const lista = el('ol', 'final__filhotes');
  lista.append(...d.filhotes.map((f) => {
    const li = el('li', 'final__filhote');
    li.append(criarChipFilhote(f.especie, 56), el('b', '', f.nome), el('small', '', f.dia ? `dia ${f.dia}` : ''));
    return li;
  }));

  const resumo = el('div', 'festival-resumo');
  resumo.append(...[
    ['Dias na ilha', String(d.diasNaIlha)], ['No caderno', d.noCaderno], ['Tempo de jogo', tempoDeJogo],
  ].map(([rotulo, valor]) => {
    const dado = el('div', 'festival-dado');
    dado.append(el('span', 'festival-dado__rotulo', rotulo), el('strong', '', valor));
    return dado;
  }));

  const acoes = el('div', 'acoes-modal');
  if (aoFoto) {
    const foto = el('button', 'aviso-botao');
    foto.type = 'button';
    foto.append(figura('brilho'), ' Tirar foto ', el('kbd', '', 'F'));
    foto.addEventListener('click', () => aoFoto());
    acoes.append(foto);
  }
  const continuar = el('button', 'botao-primario', 'Continuar explorando');
  continuar.type = 'button';
  continuar.addEventListener('click', () => aoContinuar?.());
  acoes.append(continuar);

  cartao.append(enfeite, titulo, el('p', '', d.frase), lista, resumo, acoes);
  tela.append(cartao);
  document.body.append(tela);
  elCartaoFinal = tela;
  continuar.focus();
}

// ---- A página “Passeios” do caderno (F10), no lugar das abas, como o “Quem come quem” ----

const carimbo = (entradaId, grande = false) => {
  const e = ENTRADA_POR_ID[entradaId];
  const c = el('span', `carimbo${grande ? ' carimbo--grande' : ''}`);
  c.title = e.nome;
  const img = figura(e.figura);
  img.alt = e.nome;
  c.append(img);
  return c;
};

/** Esconde as abas e os cartões do caderno e desenha os carimbos dos 7 filhotes. */
export function renderizarPasseiosCaderno({ pagEsquerda, elDetalhe, estado, nomeDaIlha = () => '', aoVoltar = null } = {}) {
  if (!pagEsquerda || !elDetalhe) return;
  const d = dadosDosPasseios(estado);
  for (const filho of pagEsquerda.children) filho.hidden = true;
  pagEsquerda.querySelector('.passeios')?.remove();

  const pagina = el('div', 'passeios');
  const lista = el('ol', 'passeios__lista');
  lista.append(...d.linhas.map((linha) => {
    const li = el('li', 'passeios__linha');
    const nome = el('b', 'passeios__nome', linha.nome);
    nome.title = linha.nome;
    const casas = el('span', 'passeios__carimbos');
    casas.append(...Array.from({ length: CARIMBOS_NA_PAGINA }, (_, i) => (
      linha.carimbos[i] ? carimbo(linha.carimbos[i].entrada) : el('span', 'carimbo carimbo--vazio'))));
    li.append(criarChipFilhote(linha.especie, 40), nome, casas);
    return li;
  }));
  const voltar = el('button', 'aviso-botao', '← Voltar às abas');
  voltar.type = 'button';
  voltar.addEventListener('click', () => aoVoltar?.());
  pagina.append(
    el('h2', '', 'Passeios'),
    el('p', 'passeios__lead', 'Todo dia, um filhote pede um passeio. Levou, ganhou um carimbo!'),
    lista,
    voltar,
  );
  pagEsquerda.classList.add('pagina--passeios');
  pagEsquerda.append(pagina);

  const pedido = el('p', 'curiosidade');
  pedido.append(el('b', '', 'Pedido de hoje: '), d.pedido);
  if (!d.ultimo) {
    const foto = el('div', 'entrada__foto');
    foto.append(el('span', 'carimbo carimbo--grande carimbo--vazio'));
    elDetalhe.replaceChildren(
      foto,
      el('h3', '', 'Nenhum passeio ainda'),
      el('p', '', 'Chegue perto de um filhote no Santuário e aperte E.'),
      pedido,
    );
    return;
  }
  const foto = el('div', 'entrada__foto');
  foto.append(carimbo(d.ultimo.entrada, true));
  const entrada = ENTRADA_POR_ID[d.ultimo.entrada];
  const pt = pontoDoPasseio(d.ultimo.entrada, estado?.posicao);
  const selos = el('div', 'onde-achei');
  selos.append(...[['ilha', nomeDaIlha(entrada.ilha)], ['mapa', pt ? `Quadrado ${quadradoDe(pt.x, pt.z)}` : '']]
    .filter(([, texto]) => texto)
    .map(([fig, texto]) => {
      const selo = el('span', 'selo');
      selo.append(figura(fig), ` ${texto}`);
      return selo;
    }));
  elDetalhe.replaceChildren(foto, el('h3', '', d.ultimo.titulo), el('p', '', d.ultimo.texto), pedido, selos);
}

/** Devolve a página esquerda do caderno às abas. */
export function limparPasseiosCaderno(pagEsquerda) {
  if (!pagEsquerda?.classList?.contains('pagina--passeios')) return;
  pagEsquerda.classList.remove('pagina--passeios');
  pagEsquerda.querySelector('.passeios')?.remove();
  for (const filho of pagEsquerda.children) filho.hidden = false;
}
