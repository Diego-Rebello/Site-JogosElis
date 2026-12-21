// telas.js — telas da R5 (“Ilha das Pegadas”) para conferência visual em 1366×768.
// A régua e a página do caderno são as do jogo: uma cópia desenhada aqui ficava diferente a cada ajuste.
import { criarReguaTela, renderizarReguaCaderno } from '../../../Games/ilhas-dos-dragoes/alem-telas-2.js';

function el(tag, cls = '', texto = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (texto) n.textContent = texto;
  return n;
}

const estadoCom = (nivel, dados = {}, feitos = []) => ({
  nivel, alem: { aberta: true, etapa: 'pegadas', ilhas: { pegadas: { etapa: 'trilhas', feitos, dados } } },
});

export function montarTela(tela, nivel = 'desafio') {
  if (!tela) return;
  if (tela === 'fujao' || tela === 'farol') {
    const b = el('div', 'hud-coruja-conversa');
    b.style.cssText = 'position:fixed;left:16px;bottom:16px;width:560px;z-index:20;';
    b.dataset.ref = 'balao';
    b.innerHTML = `<img src="/figuras/dragoes/fogo.svg" alt="" style="width:52px;height:52px;">
      <div><b>Fagulha</b><p style="margin:4px 0 0;font-size:19px;">${tela === 'fujao'
        ? 'Eu vim escondido na sua bagagem!'
        : 'Olhe! A névoa está correndo para algum lugar…'}</p></div>`;
    document.body.append(b);
    return;
  }

  if (tela === 'pagina-regua') {
    const sec = el('section', 'sobreposicao');
    const card = el('div', 'cartao-modal regua-modal');
    card.dataset.ref = 'pagina-regua';
    const pagina = el('div');
    card.append(pagina);
    sec.append(card);
    document.body.append(sec);
    renderizarReguaCaderno({
      pagEsquerda: pagina, elDetalhe: el('div'), estado: estadoCom(nivel, {}, ['fina', 'gordinha', 'redonda', 'pegadona']),
    });
    return;
  }

  const trilha = tela === 'regua-pegadona' ? 'pegadona' : 'fina';
  const dados = tela === 'regua-dono' ? { reguaProgresso: { [trilha]: 'dono' } } : {};
  criarReguaTela().abrir(estadoCom(nivel, dados), trilha);
  if (tela === 'regua-dica') [...document.querySelectorAll('.regua-opcao')].at(-1).click();
  document.querySelector('.regua-modal').dataset.ref = 'regua-modal';
}
