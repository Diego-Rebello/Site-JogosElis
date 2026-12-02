import * as THREE from 'three';
import {
  alcanceBrilho,
  entradasComBrilho,
  pontoMaisProximo,
} from '../caderno.js';

const MAX_BRILHOS = 128;
const PARTICULAS_CRESCER = 36;

/**
 * Gerencia efeitos visuais leves da cena:
 * - brilhos ✨ (um único THREE.Points que pisca para entradas ainda não descobertas)
 * - brilho dourado de crescimento por 3 s em volta do dragão
 */
export function criarEfeitos(cena) {
  // -------- Brilhos ✨ (um único THREE.Points) --------
  const posBrilhos = new Float32Array(MAX_BRILHOS * 3);
  const faseBrilhos = new Float32Array(MAX_BRILHOS);
  for (let i = 0; i < MAX_BRILHOS; i += 1) {
    faseBrilhos[i] = i * 1.37;
  }

  const geoBrilhos = new THREE.BufferGeometry();
  const attrPos = new THREE.BufferAttribute(posBrilhos, 3);
  attrPos.setUsage(THREE.DynamicDrawUsage);
  const attrFase = new THREE.BufferAttribute(faseBrilhos, 1);
  geoBrilhos.setAttribute('position', attrPos);
  geoBrilhos.setAttribute('aFase', attrFase);
  geoBrilhos.setDrawRange(0, 0);

  const matBrilhos = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTempo: { value: 0 },
    },
    vertexShader: `
      attribute float aFase;
      uniform float uTempo;
      varying float vPisca;
      void main() {
        vec3 p = position;
        p.y += sin(uTempo * 2.4 + aFase) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float pulse = 0.55 + 0.45 * sin(uTempo * 4.2 + aFase);
        vPisca = pulse;
        float dist = max(6.0, -mv.z);
        gl_PointSize = clamp((380.0 / dist) * (0.85 + 0.35 * pulse), 10.0, 42.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vPisca;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        // Estrela de 4 pontas + miolo macio
        float cruz = max(exp(-abs(uv.x) * 16.0) * exp(-abs(uv.y) * 5.0),
                         exp(-abs(uv.y) * 16.0) * exp(-abs(uv.x) * 5.0));
        float miolo = smoothstep(0.45, 0.0, d);
        float alpha = clamp(miolo * 0.75 + cruz * 0.9, 0.0, 1.0) * vPisca;
        vec3 cor = mix(vec3(1.0, 0.86, 0.35), vec3(1.0, 0.99, 0.9), clamp(cruz + miolo * 0.5, 0.0, 1.0));
        gl_FragColor = vec4(cor, alpha);
      }
    `,
  });

  const pontosBrilhos = new THREE.Points(geoBrilhos, matBrilhos);
  pontosBrilhos.frustumCulled = false;
  cena.add(pontosBrilhos);

  // -------- Efeito de crescimento (3 s) --------
  const posCrescer = new Float32Array(PARTICULAS_CRESCER * 3);
  const geoCrescer = new THREE.BufferGeometry();
  const attrCrescer = new THREE.BufferAttribute(posCrescer, 3);
  attrCrescer.setUsage(THREE.DynamicDrawUsage);
  geoCrescer.setAttribute('position', attrCrescer);

  const matCrescer = new THREE.PointsMaterial({
    color: 0xffe47a,
    size: 14,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const pontosCrescer = new THREE.Points(geoCrescer, matCrescer);
  pontosCrescer.visible = false;
  pontosCrescer.frustumCulled = false;
  cena.add(pontosCrescer);

  // -------- Coluna de luz do alfinete (visível a 1 km) --------
  const matAlfinete = new THREE.MeshBasicMaterial({
    color: 0x6ef7ff,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const geoAlfinete = new THREE.CylinderGeometry(1.1, 1.8, 220, 12, 1, true);
  geoAlfinete.translate(0, 110, 0);
  const luzAlfinete = new THREE.Mesh(geoAlfinete, matAlfinete);
  luzAlfinete.visible = false;
  cena.add(luzAlfinete);

  // -------- Seta/fita guia do Passeio (20 m saindo do dragão, some a < 30 m do alvo) --------
  const matFita = new THREE.MeshBasicMaterial({
    color: 0xffe46b,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const geoFita = new THREE.PlaneGeometry(1.1, 20, 1, 10);
  geoFita.rotateX(-Math.PI / 2);
  geoFita.translate(0, 0, -10); // pivô na origem, ponta em -Z local (lookAt aponta +Z, ajustado abaixo)
  const fitaGuia = new THREE.Mesh(geoFita, matFita);
  fitaGuia.visible = false;
  cena.add(fitaGuia);

  const vOrigemFita = new THREE.Vector3();
  const vAlvoFita = new THREE.Vector3();

  function atualizar(t, estado, contexto = {}) {
    matBrilhos.uniforms.uTempo.value = t;

    const candidatas = entradasComBrilho(estado, contexto);
    const raio = alcanceBrilho(estado.nivel);
    const ref = estado.posicao;

    let n = 0;
    for (const ent of candidatas) {
      if (n >= MAX_BRILHOS) break;
      const p = pontoMaisProximo(ent, ref);
      if (!p) continue;
      if (Math.hypot(p.x - ref.x, p.z - ref.z) > raio) continue;
      posBrilhos[n * 3] = p.x;
      posBrilhos[n * 3 + 1] = p.y + 1.8;
      posBrilhos[n * 3 + 2] = p.z;
      n += 1;
    }
    attrPos.needsUpdate = true;
    geoBrilhos.setDrawRange(0, n);

    // Alfinete
    if (estado.alfinete) {
      const distCam = Math.hypot(estado.alfinete.x - ref.x, estado.alfinete.z - ref.z);
      luzAlfinete.visible = distCam <= 1100;
      luzAlfinete.position.set(estado.alfinete.x, 0, estado.alfinete.z);
      matAlfinete.opacity = 0.36 + Math.sin(t * 2.5) * 0.12;
    } else {
      luzAlfinete.visible = false;
    }

    // Fita guia (apenas no Passeio quando há alvo a >= 30 m)
    const guia = contexto.guia;
    if (estado.nivel === 'passeio' && guia) {
      const distAlvo = Math.hypot(guia.x - ref.x, guia.z - ref.z);
      if (distAlvo >= 30) {
        fitaGuia.visible = true;
        vOrigemFita.set(ref.x, ref.y + 1.8, ref.z);
        vAlvoFita.set(guia.x, (guia.y ?? ref.y + 4) + 1.5, guia.z);
        fitaGuia.position.copy(vOrigemFita);
        // Alinha o eixo -Z local da fita em direção ao alvo
        const dx = vAlvoFita.x - vOrigemFita.x;
        const dy = vAlvoFita.y - vOrigemFita.y;
        const dz = vAlvoFita.z - vOrigemFita.z;
        const compHoriz = Math.hypot(dx, dz) || 1;
        fitaGuia.rotation.set(0, Math.atan2(-dx, -dz), 0);
        fitaGuia.rotateX(Math.atan2(dy, compHoriz));
        matFita.opacity = 0.65 + Math.sin(t * 4) * 0.18;
      } else {
        fitaGuia.visible = false;
      }
    } else {
      fitaGuia.visible = false;
    }
  }

  function atualizarCrescimento(progresso, pos) {
    if (progresso <= 0 || progresso >= 1) {
      pontosCrescer.visible = false;
      return;
    }
    pontosCrescer.visible = true;
    matCrescer.opacity = Math.sin(progresso * Math.PI) * 0.95;
    for (let i = 0; i < PARTICULAS_CRESCER; i += 1) {
      const a = (i / PARTICULAS_CRESCER) * Math.PI * 4 + progresso * 10;
      const r = 1.4 + Math.sin(progresso * Math.PI) * 2.2 + (i % 3) * 0.45;
      const h = ((i / PARTICULAS_CRESCER + progresso * 1.5) % 1) * 4.5;
      posCrescer[i * 3] = pos.x + Math.cos(a) * r;
      posCrescer[i * 3 + 1] = pos.y + 0.4 + h;
      posCrescer[i * 3 + 2] = pos.z + Math.sin(a) * r;
    }
    attrCrescer.needsUpdate = true;
  }

  return {
    atualizar,
    atualizarCrescimento,
  };
}
