// O golpe visto de lado, quadro a quadro, numa folha só: estica, morde, puxa fechando, levanta; depois ergue, vira e sacode.
import { writeFileSync } from 'node:fs';
import path from 'node:path';

export default async ({ abrir, vai, por, ev, esperar }) => {
  const pasta = path.resolve(process.argv[2] ?? '.');
  await abrir('?controlado', 960, 540);
  await por(-1.2, 0.6, 1.57); await vai(1.2, 0.1, 0.6); await esperar(900);
  const folha = async (nome, botao, alvo, n, dt = 0.15) => {
    await ev(`(() => { const f = document.createElement('canvas'); f.width = 1600; f.height = 300 * ${Math.ceil(n / 4)}; window.__folha = f.getContext('2d'); })()`);
    await vai(0.03, ...alvo, botao);
    for (let k = 0; k < n; k += 1) {
      await vai(dt, ...alvo);
      const texto = await ev(`(() => {
        const c = __caixa, m = c.m, v = c.camera, s = Math.sin(m.giro), g = Math.cos(m.giro), meio = [m.x + s * 0.95, m.z + g * 0.95];
        v.position.set(meio[0] - g * -5, 1.9, meio[1] + s * -5); v.lookAt(meio[0], 0.95, meio[1]); v.updateMatrixWorld();
        c.renderer.setRenderTarget(null); c.renderer.render(c.cena, v);
        const t = [m.modo, m.modo === 'cava' ? m.golpe.fase : '', Math.round((m.carga / 0.023) * 100) + '%'].join(' ');
        const x = (${k} % 4) * 400, y = Math.floor(${k} / 4) * 300, w = c.renderer.domElement;
        window.__folha.drawImage(w, w.width * 0.2, w.height * 0.14, w.width * 0.6, w.height * 0.8, x, y, 400, 300);
        window.__folha.fillStyle = '#000'; window.__folha.font = '20px sans-serif'; window.__folha.fillText('${k + 1}. ' + t, x + 8, y + 24);
        return t + ' r ' + m.r.toFixed(2) + ' alto ' + m.alto.toFixed(2) + ' vira ' + m.vira.toFixed(2);
      })()`);
      console.log(nome, k + 1, texto);
    }
    writeFileSync(path.join(pasta, `golpe-${nome}.jpg`), Buffer.from((await ev(`window.__folha.canvas.toDataURL('image/jpeg', 0.88)`)).split(',')[1], 'base64'));
  };
  await folha('cava', 'cava', [0.1, 0.6], 12);
  await vai(1, 0.2, -0.3);
  await folha('solta', 'solta', [0.2, -0.3], 12);
};
