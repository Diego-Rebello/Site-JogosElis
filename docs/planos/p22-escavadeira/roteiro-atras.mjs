// A câmera presa atrás da escavadeira, olhando para tudo o que há na caixa, e a vista de cima.
export default async ({ abrir, vai, por, foto, ev, esperar }) => {
  await abrir('?controlado');
  await vai(1); await esperar(900); await foto('a1-inicio');
  for (const [nome, x, z, f] of [['a2-lago', -2.2, -0.6, -2.5], ['a3-castelo', 2.2, -1.2, 2.5], ['a4-morro', 0.1, -0.2, Math.PI], ['a5-dino', -2.6, 1.2, -1.3], ['a6-bau', 3.2, 1.7, 0.7], ['a7-piramide', 2.9, -0.5, 1.57], ['a8-caminhao', -0.2, 1.4, 0], ['a9-para-fora', 0, 2, 0.2]]) { await por(x, z, f); await vai(1.2); await foto(nome); }
  await ev('__caixa.vista(false)'); await vai(1); await foto('a10-de-cima');
};
