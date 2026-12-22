// elementos.js — montar DOM sem HTML em texto (o nome dos filhotes é a Elis quem escreve).

/** `criarElemento('p', { class: 'x', texto: 'oi', fazer: aoClicar }, filho…)`. */
export function criarElemento(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'texto') e.textContent = v;
    else if (k === 'fazer') e.addEventListener('click', v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...filhos.filter(f => f !== null && f !== undefined));
  return e;
}
