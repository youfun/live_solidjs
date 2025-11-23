import { defineConfig } from 'vitest/config';
import solid from 'vite-plugin-solid';

export default defineConfig({
  plugins: [solid()],
  test: {
    environment: 'jsdom',
    globals: true,
    transformMode: {
      web: [/\.[jt]sx?$/],
    },
    deps: {
        inline: [/solid-js/],
    },
  },
  resolve: {
    conditions: ['development', 'solid'],
  },
});
