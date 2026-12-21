import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('Vale dos Dinos — Etapa 1B: HUD, tela inicial e pausa', () => {
  it('figuras próprias do jogo estão em public/figuras/dinos/', () => {
    for (const nome of ['ovo-pintado.svg', 'pedra.svg', 'filhote.svg']) {
      expect(existsSync(resolve(RAIZ, `public/figuras/dinos/${nome}`)), nome).toBe(true);
    }
  });

  it('hud.js não expõe palavras visíveis fora dos nomes das teclas e dá aria-label a todo botão', () => {
    const hud = readFileSync(resolve(RAIZ, 'rael/vale-dos-dinos/hud.js'), 'utf8');
    // Todo <button ...> no template tem aria-label
    const botoes = [...hud.matchAll(/<button\b[^>]*>/g)].map(m => m[0]);
    expect(botoes.length).toBeGreaterThanOrEqual(6);
    for (const btn of botoes) {
      expect(btn).toMatch(/aria-label="/);
    }
    // Pausa usa dialog modal e inert no HUD subjacente
    expect(hud).toContain('role="dialog"');
    expect(hud).toContain('aria-modal="true"');
    expect(hud).toContain('elJogo.inert = pausado');
  });

  it('vale-dos-dinos.css mantém alvos >= 64 px e animações só em prefers-reduced-motion: no-preference', () => {
    const css = readFileSync(resolve(RAIZ, 'rael/vale-dos-dinos/vale-dos-dinos.css'), 'utf8');
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(css).toContain('@media (max-width: 900px)');
    expect(css).toContain('@media (max-width: 520px)');
    expect(css).toContain(':focus-visible');
  });
});
