// foto.js — o modo foto (F11 da Parte 3): a tecla F baixa um PNG da cena, sem a interface (sem three).

let pedida = false;

/** Marca a foto para o próximo quadro. */
export function pedirFoto() {
  pedida = true;
}

const dois = n => String(n).padStart(2, '0');

/** `ilhas-dos-dragoes-2026-12-20-1532.png`, na hora do computador dela. */
export function nomeDaFoto(data = new Date()) {
  const dia = `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
  return `ilhas-dos-dragoes-${dia}-${dois(data.getHours())}${dois(data.getMinutes())}.png`;
}

/**
 * A foto vale no jogo, na festa e com o cartão final aberto. Não vale escrevendo um nome nem com outra
 * janela por cima (pausa, caderno, mapa…).
 */
export function podeFotografar({ etapa, emCampoTexto = false, janelaAberta = false, cartaoFinal = false } = {}) {
  return etapa === 'jogando' && !emCampoTexto && (!janelaAberta || cartaoFinal);
}

/** Entrega o arquivo ao navegador, que guarda na pasta Downloads. */
export function baixarFoto(blob, nome) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Chamada logo depois do desenho de cada quadro. Se há foto pedida, desenha de novo sem as marcas da
 * interface que são 3D (`esconder` e `mostrar`) e lê o canvas no mesmo quadro: o renderizador não guarda
 * o desenho para depois. `aoTerminar(deuCerto)` roda quando o PNG fica pronto.
 */
export function tirarFotoSePedida({
  renderer, cena, camera, esconder, mostrar, baixar = baixarFoto, aoTerminar = null, agora = () => new Date(),
}) {
  if (!pedida) return false;
  pedida = false;
  const nome = nomeDaFoto(agora());
  esconder?.();
  try {
    renderer.render(cena, camera);
    renderer.domElement.toBlob((blob) => {
      if (blob) baixar(blob, nome);
      aoTerminar?.(Boolean(blob));
    }, 'image/png');
  } finally {
    mostrar?.();
  }
  return true;
}
