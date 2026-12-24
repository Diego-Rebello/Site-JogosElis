// cena/turma.js — os dragões amigos na tela. Longe, ficam na cena de trás (as nuvens passam na frente); perto dela, na cena do dragão.
import * as THREE from 'three';
import { carregarAmigos } from './dragao.js';
import { COR_DO_SOL, SOL } from './luz.js';

const suave = (t) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
export function criarTurma(palco, cena, lista) {
  const fundo = cena.fundo, feitos = lista.map(() => null); let fabrica = null; fundo.environment = cena.ambiente; fundo.add(new THREE.HemisphereLight(0x9dbbe6, 0xb8947a, 0.62)); const sol = new THREE.DirectionalLight(COR_DO_SOL.clone().multiplyScalar(0.86), 1); sol.position.copy(SOL); fundo.add(sol, sol.target);
  return {
    feitos, pronta: false,
    async carregar(aquecer) { // vem depois da tela aberta, um dragão por vez, para não travar
      fabrica = await carregarAmigos(); for (const a of lista) { const d = fabrica(a.cor); d.raiz.visible = false; if (a.escala < 0.6) { d.ossos.cabeca.scale.setScalar(1.7); d.ossos.pescoco4.scale.setScalar(1.12); d.ossos.pescoco2.scale.setScalar(1.1); d.ossos.cauda1.scale.setScalar(0.86); d.ossos.cauda4.scale.setScalar(0.9); for (const L of ['E', 'D']) d.ossos[`ombro${L}`].scale.setScalar(0.82); } feitos[a.i] = d; fundo.add(d.raiz); await aquecer(d.raiz); await new Promise(r => setTimeout(r, 30)); } this.pronta = true;
    },
    andar(v, tempo, sopra) {
      for (const a of lista) {
        const d = feitos[a.i]; if (!d) continue; const longe = Math.hypot(a.x - v.x, a.y - v.y, a.z - v.z), r = d.raiz; r.visible = a.estado !== 'ovo' && longe < 1600; if (!r.visible) continue;
        const onde = a.estado === 'junto' && longe < 62 ? palco : fundo; if (r.parent !== onde) onde.add(r);
        const nasce = suave(a.idade / 1.6), rola = Math.PI * 2 * suave(a.giro) * (a.lugar[0] > 0 ? 1 : -1); r.position.set(a.x, a.y, a.z); r.scale.setScalar(a.escala * (0.15 + 0.85 * nasce)); r.rotation.set(-a.subida * 0.9 + 0.02, a.rumo, 0, 'YXZ'); r.rotateZ(-a.curva * 0.8 - rola);
        d.pose({ fase: a.fase, forca: a.forca, curva: a.curva, sobe: a.subida, tempo: tempo + a.i * 3.1, recolhe: Math.sin(Math.PI * a.giro) ** 2 * 0.8, boca: a.estado === 'junto' ? sopra * (0.5 + 0.5 * Math.sin(tempo * 3 + a.i)) : 0, olhaX: 0, olhaY: 0 }); r.updateMatrixWorld(true);
      }
    },
    boca(i, para) { const d = feitos[i]; return d ? d.ossos.queixo.localToWorld(para.set(0, 0.12, 1.35)) : para.set(0, -999, 0); },
  };
}
