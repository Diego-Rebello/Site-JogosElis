// cortina-nevoa.js — liga a cortina branca antes do primeiro desenho (sem módulo, CSP script-src 'self').
(function ligarCortinaNevoa() {
  try {
    if (window.sessionStorage.getItem('ilhas-cortina') !== 'nevoa') return;
    var el = document.getElementById('cortina-nevoa');
    if (!el) return;
    el.style.transition = 'none';
    el.classList.add('cortina-nevoa--ativa');
    el.setAttribute('aria-hidden', 'false');
    var fala = window.sessionStorage.getItem('ilhas-fala-cortina') || '';
    var p = document.getElementById('cortina-nevoa-fala');
    if (p) p.textContent = fala;
  } catch (_e) {
    // sessionStorage indisponível: segue sem cortina
  }
})();
