import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.{js,ts}'],
    environment: 'node',
    // Os robôs simulam milhares de passos: com a máquina ocupada (ou no Netlify, mais lento) passam
    // dos 5 s padrão, e um teste só barra a publicação do site.
    testTimeout: 30000,
  },
});
