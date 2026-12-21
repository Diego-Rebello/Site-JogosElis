// telas.js — telas de referência R7 (profundímetro 60 m, anotação de cor e pergunta da estalactite).
import { CORES_ABSORCAO, fatorCorNaProfundidade } from './buraco-azul.js';

export function montarTelaR7(tipo, { prof = 26, lanterna = false } = {}) {
  if (!tipo) return;
  if (tipo === 'profundimetro') {
    const el = document.createElement('aside');
    el.className = 'prof60';
    el.dataset.ref = 'profundimetro';
    const pct = Math.min(100, Math.max(0, (prof / 60) * 100));
    el.innerHTML = `
      <div class="prof60__titulo">Profundidade</div>
      <div class="prof60__corpo">
        <div class="prof60__tubo">
          <div class="prof60__limite-passeio"></div>
          <div class="prof60__ponteiro" style="top:${pct}%"></div>
        </div>
        <div class="prof60__escala"><span>0m</span><span>15m</span><span>30m</span><span>45m</span><span>60m</span></div>
      </div>
      <div class="prof60__leitura">${prof} m</div>
      <div class="prof60__corais">${CORES_ABSORCAO.map((c) => {
    const f = fatorCorNaProfundidade(c.id, prof, lanterna);
    return `<span class="prof60__coral" style="background:${c.css};opacity:${(0.25 + f * 0.75).toFixed(2)};filter:saturate(${f.toFixed(2)})"></span>`;
  }).join('')}</div>
      <div class="prof60__lanterna">${lanterna ? 'Lanterna acesa' : 'Lanterna apagada'}</div>
    `;
    document.body.append(el);
    return;
  }

  if (tipo === 'cores') {
    const wrap = document.createElement('div');
    wrap.className = 'azul-modal';
    wrap.innerHTML = `
      <section class="azul-cartao" data-ref="cores">
        <h2>Cores que somem</h2>
        <p>Neste mar, cada cor some numa profundidade. Anote onde você viu cada uma ficar cinza!</p>
        <div class="azul-opcoes">
          <button type="button" class="azul-btn azul-btn--feito"><span><span class="azul-swatch" style="display:inline-block;background:#e64a3b;vertical-align:middle;margin-right:10px"></span>Vermelho</span><span>12 m</span></button>
          <button type="button" class="azul-btn"><span><span class="azul-swatch" style="display:inline-block;background:#f2cf3c;vertical-align:middle;margin-right:10px"></span>Amarelo</span><span>Anotar aqui (${prof} m)</span></button>
          <button type="button" class="azul-btn"><span><span class="azul-swatch" style="display:inline-block;background:#3ec473;vertical-align:middle;margin-right:10px"></span>Verde</span><span>Anotar aqui (${prof} m)</span></button>
        </div>
        <div class="azul-dica">A lanterna traz todas as cores de volta de perto!</div>
        <button type="button" class="azul-btn">Fechar</button>
      </section>
    `;
    document.body.append(wrap);
    return;
  }

  if (tipo === 'estalactite') {
    const wrap = document.createElement('div');
    wrap.className = 'azul-modal';
    wrap.innerHTML = `
      <section class="azul-cartao" data-ref="estalactite">
        <h2>A caverna de pedra</h2>
        <p>Estalactite só cresce pingando, no ar. Então, antes, aqui era…</p>
        <div class="azul-opcoes">
          <button type="button" class="azul-btn">Um lugar seco</button>
          <button type="button" class="azul-btn">Um rio</button>
          <button type="button" class="azul-btn">O fundo do mar</button>
        </div>
        <div class="azul-dica">Olhe as pontas de pedra no teto da caverna.</div>
      </section>
    `;
    document.body.append(wrap);
  }
}
