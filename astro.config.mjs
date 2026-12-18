import { defineConfig } from 'astro/config';
// Todo inline: el sitio funciona offline con solo HTML + /img precacheados por el service worker.
export default defineConfig({ build: { inlineStylesheets: 'always' } });
