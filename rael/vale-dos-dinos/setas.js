// setas.js — setas grandes na tela, só em aparelho de toque (Etapa 5C). A ação, a ajuda e os dinos já são botões.
//
// `toque` na raiz do HUD liga o arranjo de tablet: some o nome das teclas e sobra lugar para os dois polegares.
// Num computador com tela de toque, o primeiro toque liga e a primeira tecla desliga.

const SETAS = [
  ['esquerda', 'Virar para a esquerda', 'M62 20L28 50l34 30'],
  ['direita', 'Virar para a direita', 'M38 20l34 30-34 30'],
  ['frente', 'Andar', 'M20 62L50 28l30 34'],
];

/** `aoMudar(nome, apertada)` recebe `esquerda`, `direita` ou `frente`, como as setas do teclado. */
export function criarSetas(raiz, { aoMudar, janela = window } = {}) {
  const jogo = raiz?.querySelector('[data-bloco="jogo"]');
  if (!jogo) return { soltar() {} };
  const caixa = document.createElement('div');
  caixa.className = 'setas';
  caixa.dataset.bloco = 'setas';
  caixa.innerHTML = SETAS.map(([nome, rotulo, traco]) => `<button type="button" class="seta seta--${nome} placa" data-seta="${nome}" aria-label="${rotulo}" tabindex="-1"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${traco}" fill="none" stroke="#21384d" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`).join('');
  jogo.append(caixa);

  const dedos = new Map(); // pointerId → botão
  const mudar = (botao, apertada) => {
    botao.classList.toggle('seta--apertada', apertada);
    aoMudar?.(botao.dataset.seta, apertada);
  };
  const soltarDedo = (e) => {
    const botao = dedos.get(e.pointerId);
    if (!botao) return;
    dedos.delete(e.pointerId);
    if (![...dedos.values()].includes(botao)) mudar(botao, false);
  };

  for (const botao of caixa.querySelectorAll('.seta')) {
    botao.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      botao.setPointerCapture?.(e.pointerId); // o dedo escorrega para fora e a seta continua valendo
      dedos.set(e.pointerId, botao);
      mudar(botao, true);
    });
    for (const fim of ['pointerup', 'pointercancel', 'lostpointercapture']) botao.addEventListener(fim, soltarDedo);
    botao.addEventListener('contextmenu', e => e.preventDefault()); // dedo parado muito tempo
  }

  const ligar = sim => raiz.classList.toggle('toque', sim);
  ligar(janela.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false);
  janela.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') ligar(true); }, true);
  janela.addEventListener('keydown', (e) => { if (e.code) ligar(false); }, true);

  return {
    /** Pausa, troca de aba ou foco perdido: nenhuma seta fica presa. */
    soltar() {
      dedos.clear();
      for (const botao of caixa.querySelectorAll('.seta--apertada')) botao.classList.remove('seta--apertada');
    },
  };
}
