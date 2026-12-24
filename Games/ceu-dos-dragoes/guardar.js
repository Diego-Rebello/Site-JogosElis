// guardar.js — o céu dela fica guardado neste computador: nuvens que juntou, terra que floresceu e amigos. Usa IndexedDB (o localStorage é pequeno).
const VERSAO = 1, BANCO = 'jogos-elis-ceu', CAIXA = 'ceu';
export function empacotar(ceu, chuva, amigos, ninhos) {
  const n = ceu.forma.length, forma = new Uint8Array(n); for (let i = 0; i < n; i += 1) forma[i] = Math.round(ceu.forma[i] * 255);
  return { versao: VERSAO, forma, vida: chuva.vida.slice(), amigos: amigos.lista.filter(a => a.estado === 'junto').map(a => a.cor), ninhos: ninhos.map(o => o.aberto) };
}
/** Confere tudo antes de mexer: guardado estragado ou de outra versão não vale, e o céu começa novo. */
export function vale(g, ceu, chuva) { return Boolean(g && g.versao === VERSAO && g.forma instanceof Uint8Array && g.forma.length === ceu.dens.length && g.vida instanceof Uint8Array && g.vida.length === chuva.vida.length && Array.isArray(g.amigos) && Array.isArray(g.ninhos)); }
/** Antes de `iluminar`: a forma guardada vira a nuvem de agora. */
export function porNoCeu(g, ceu, chuva, ninhos) { for (let i = 0; i < g.forma.length; i += 1) ceu.dens[i] = g.forma[i] < 3 ? 0 : g.forma[i] / 255; chuva.vida.set(g.vida); chuva.mudou = true; ninhos.forEach((n, i) => { n.aberto = g.ninhos[i] === true; }); }

const abrir = () => new Promise((ok, no) => { const p = indexedDB.open(BANCO, 1); p.onupgradeneeded = () => p.result.createObjectStore(CAIXA); p.onsuccess = () => ok(p.result); p.onerror = () => no(p.error); p.onblocked = () => no(new Error('ocupado')); });
async function com(modo, f) { const b = await abrir(); try { return await new Promise((ok, no) => { const t = b.transaction(CAIXA, modo), r = f(t.objectStore(CAIXA)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { b.close(); } }
// sem IndexedDB (janela anônima, disco cheio) o jogo segue igual, só não guarda
export const ler = () => com('readonly', c => c.get('unico')).catch(() => null);
export const gravar = g => com('readwrite', c => c.put(g, 'unico')).then(() => true, () => false);
export const apagar = () => com('readwrite', c => c.delete('unico')).then(() => true, () => false);
