import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // tokens.test.ts e acessibilidade.test.ts importam o CSS com `?raw`; sem isso o Vitest entrega CSS vazio.
    css: { include: [/tokens\.css/, /acessibilidade\.css/] },
  },
});
