import { defineConfig } from 'astro/config';
// Todo inline: el sitio funciona offline con solo HTML + /img precacheados por el service worker.
// prefetch: las páginas se descargan al pasar el cursor, así la navegación es casi instantánea.
export default defineConfig({
  site: 'https://ivan-vg98.github.io',
  base: '/hero-dash-manual',
  build: { inlineStylesheets: 'always' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
