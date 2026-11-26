// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import keystatic from '@keystatic/astro';
import cloudflare from '@astrojs/cloudflare';

const isProduction = process.env.PUBLIC_SITE_ENV === 'production';
// No `astro dev` o servidor roda em Node: o admin (Keystatic) grava direto nos arquivos do projeto.
// No build, o adaptador da Cloudflare gera o Worker (functions/cloudflare/worker.ts + admin).
const isDev = process.argv.includes('dev');

export default defineConfig({
  site: 'https://www.porce.com.br',
  // Todas as páginas são geradas no build (estáticas). Só o admin (/keystatic e /api/keystatic) roda no Worker.
  output: 'static',
  ...(isDev ? {} : { adapter: cloudflare({ imageService: 'passthrough' }) }),
  session: false,
  // 'ignore': as páginas usam barra no final, mas a API do admin é chamada sem barra.
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  integrations: [
    mdx(),
    react(),
    keystatic(),
    // O sitemap só é gerado em produção. Em staging o site fica fora dos buscadores.
    ...(isProduction ? [sitemap({ filter: (page) => !page.includes('/404') && !page.includes('/keystatic') })] : []),
  ],
});
