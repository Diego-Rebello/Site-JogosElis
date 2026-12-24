// foto.js — a foto do voo: o jogo para um instante, desenha caprichado e mostra a foto para guardar.
const $ = s => document.querySelector(s);
// a política de segurança do site não deixa mostrar imagem blob:, só data:
const emTexto = b => new Promise((ok, no) => { const l = new FileReader(); l.onload = () => ok(l.result); l.onerror = () => no(l.error); l.readAsDataURL(b); });
export function criarFoto({ caprichar, som }) {
  let tirando = false, some = 0, url = ''; const caixa = $('#foto'), img = $('#foto img'), guarda = $('#guardar');
  const fechar = () => { window.clearTimeout(some); caixa.classList.add('sai'); some = window.setTimeout(() => { caixa.hidden = true; if (url) URL.revokeObjectURL(url); url = ''; }, 420); };
  async function tirar() {
    if (tirando) return; tirando = true; som.clique(); const luz = $('#clarao'); luz.classList.remove('pisca'); void luz.offsetWidth; luz.classList.add('pisca'); window.clearTimeout(some);
    try { const b = await caprichar(); if (!b) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); img.src = await emTexto(b); guarda.href = url; const d = new Date(), n = v => String(v).padStart(2, '0'); guarda.download = `ceu-dos-dragoes-${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}-${n(d.getHours())}${n(d.getMinutes())}${n(d.getSeconds())}.jpg`; caixa.classList.remove('sai'); caixa.hidden = true; void caixa.offsetWidth; caixa.hidden = false; some = window.setTimeout(fechar, 14000); } finally { tirando = false; }
  }
  guarda.addEventListener('click', () => { window.clearTimeout(some); some = window.setTimeout(fechar, 900); }); $('#fechar').addEventListener('click', (e) => { fechar(); e.currentTarget.blur(); }); $('#tirar').addEventListener('click', (e) => { tirar(); e.currentTarget.blur(); });
  return { tirar, get tirando() { return tirando; } };
}
