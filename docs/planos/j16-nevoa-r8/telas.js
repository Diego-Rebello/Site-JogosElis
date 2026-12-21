// telas.js — telas de referência R8 (três rumos, dicas, nome, cartão final e página do caderno).

const FAROIS = [
  { id: 'pegadas', nome: 'Ilha das Pegadas', x: 1235, z: 20, cor: '#d9534f', dash: '' },
  { id: 'jardim', nome: 'Jardim Gigante', x: 1695, z: -395, cor: '#4aa35a', dash: '14 8' },
  { id: 'azul', nome: 'Buraco Azul', x: 1700, z: 430, cor: '#2b7cc4', dash: '4 8' },
];

const ptPct = (x, z) => [((x - 800) / 1600) * 100, ((z + 800) / 1600) * 100];

function svgLinhas(rumos) {
  const linhas = FAROIS.map((f) => {
    const g = rumos[f.id];
    if (g === undefined || g === null) return '';
    const rad = (g * Math.PI) / 180;
    const [x0, y0] = ptPct(f.x, f.z);
    const x1 = x0 + Math.sin(rad) * 160;
    const y1 = y0 - Math.cos(rad) * 160;
    return `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}"
      stroke="${f.cor}" stroke-width="1.3" stroke-linecap="round"${f.dash ? ` stroke-dasharray="${f.dash}"` : ''}/>`;
  }).join('');
  return `<svg class="rumos-svg" viewBox="0 0 100 100" preserveAspectRatio="none">${linhas}</svg>`;
}

export function montarTelaR8(tipo) {
  if (!tipo) return;
  if (tipo.startsWith('rumos-')) {
    const nivel = tipo.replace('rumos-', '');
    const rumos = nivel === 'dica'
      ? { pegadas: 90, jardim: 225, azul: 315 }
      : { pegadas: 90, jardim: 135, azul: 45 };
    const botoes = nivel === 'desafio' ? [0, 45, 90, 135, 180, 225, 270, 315] : [45, 90, 135];
    const dica = nivel === 'dica'
      ? '<div class="rumos-dica"><img src="./figuras/morro.svg" alt=""><span>Elas se cruzam, mas essa ilha você já conhece. E se a névoa estiver indo, e não vindo?</span></div>'
      : '<div class="rumos-ok">As três se cruzam num lugar só! Clique no quadrado O5.</div>';
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(18,34,52,.55);display:flex;align-items:center;justify-content:center;padding:24px;z-index:40;';
    wrap.innerHTML = `
      <section data-ref="${tipo}" style="display:grid;grid-template-columns:1fr 380px;gap:20px;background:#fff9eb;border:5px solid #8a5a2b;border-radius:24px;padding:22px;width:min(1100px,96vw);max-height:92vh;overflow:auto;">
        <div style="position:relative;aspect-ratio:1;max-height:600px;background:#fcf5e2;border:4px solid #8a5a2b;border-radius:14px;overflow:hidden;">
          ${svgLinhas(rumos)}
          <div style="position:absolute;left:27%;top:51%;width:16px;height:16px;border-radius:50%;background:#d9534f;transform:translate(-50%,-50%)"></div>
          <div style="position:absolute;left:56%;top:25%;width:16px;height:16px;border-radius:50%;background:#4aa35a;transform:translate(-50%,-50%)"></div>
          <div style="position:absolute;left:56%;top:77%;width:16px;height:16px;border-radius:50%;background:#2b7cc4;transform:translate(-50%,-50%)"></div>
          <div style="position:absolute;left:82%;top:51%;width:32px;height:32px;border:3px dashed #2b7a9e;border-radius:8px;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;font-weight:800;color:#23405a;">O5</div>
        </div>
        <div class="rumos-painel">
          <h2 style="margin:0;font-size:28px;">Os três rumos</h2>
          ${nivel === 'desafio' ? '<div class="rumos-bussola">N ↑ · L → · S ↓ · O ←</div>' : ''}
          ${FAROIS.map(f => `
            <div class="rumos-farol">
              <div class="rumos-farol__cabeca"><span class="rumos-farol__amostra" style="background:${f.cor}"></span>${f.nome}</div>
              <div class="rumos-botoes">${botoes.map(g => `<button class="rumos-btn${rumos[f.id] === g ? ' rumos-btn--ativo' : ''}">${g}°</button>`).join('')}</div>
            </div>
          `).join('')}
          ${dica}
        </div>
      </section>
    `;
    document.body.append(wrap);
    return;
  }

  if (tipo === 'nome') {
    const wrap = document.createElement('div');
    wrap.className = 'nevoa-modal';
    wrap.innerHTML = `
      <section class="nevoa-cartao" data-ref="nome">
        <h2>Um nome para ele</h2>
        <p>“Faz mil anos que ninguém me chama. Acho que eu nem tenho nome…”</p>
        <div class="nevoa-sugestoes">
          <button class="nevoa-sugestao">Sereno</button>
          <button class="nevoa-sugestao">Nimbo</button>
          <button class="nevoa-sugestao">Vovô</button>
        </div>
        <input class="nevoa-input" type="text" value="Sereno" aria-label="Nome do Dragão-Névoa">
        <div class="nevoa-acoes">
          <button class="nevoa-btn">Chamar ele assim!</button>
        </div>
      </section>
    `;
    document.body.append(wrap);
    return;
  }

  if (tipo === 'cartao-final') {
    const wrap = document.createElement('div');
    wrap.className = 'nevoa-modal';
    wrap.innerHTML = `
      <section class="mapa-inteiro-cartao" data-ref="cartao-final">
        <h2>O mapa inteiro</h2>
        <div class="mapa-inteiro-folhas">
          <div class="mapa-inteiro-folha" style="background:linear-gradient(135deg,#66c9d2,#2c7bb0);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:24px;">Folha 1 · A–H</div>
          <div class="mapa-inteiro-folha" style="background:linear-gradient(135deg,#9cc8d8,#4a8a9e);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:24px;">Folha 2 · I–P</div>
        </div>
        <div class="mapa-inteiro-farois"><span>🔴 Pegadas (90°)</span><span>🟢 Jardim (135°)</span><span>🔵 Buraco Azul (45°)</span></div>
        <p class="mapa-inteiro-frase">O mapa inteiro. Duas folhas, três faróis e um amigo enorme: <b>Sereno</b> (dia 51).</p>
        <div class="nevoa-acoes" style="justify-content:center;">
          <button class="nevoa-btn nevoa-btn--sec">Tirar foto (F)</button>
          <button class="nevoa-btn">Continuar explorando</button>
        </div>
      </section>
    `;
    document.body.append(wrap);
    return;
  }

  if (tipo === 'caderno-rumos') {
    const wrap = document.createElement('div');
    wrap.className = 'nevoa-modal';
    wrap.innerHTML = `
      <section class="nevoa-cartao" data-ref="caderno-rumos">
        <div class="caderno-rumos">
          <h2 style="margin:0;">Os três rumos</h2>
          <div class="caderno-rumos__mapa">${svgLinhas({ pegadas: 90, jardim: 135, azul: 45 })}</div>
          <ul class="caderno-rumos__lista">
            <li class="caderno-rumos__item">🔴 Ilha das Pegadas → 90° (leste)</li>
            <li class="caderno-rumos__item">🟢 Jardim Gigante → 135° (sudeste)</li>
            <li class="caderno-rumos__item">🔵 Buraco Azul → 45° (nordeste)</li>
          </ul>
        </div>
      </section>
    `;
    document.body.append(wrap);
  }
}
