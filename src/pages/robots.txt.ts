import type { APIRoute } from 'astro';
import { IS_PRODUCTION, SITE_URL } from '../lib/site';

export const GET: APIRoute = () => {
  const corpo = IS_PRODUCTION
    ? `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap-index.xml\n`
    : `# Ambiente de aprovação: fora dos buscadores\nUser-agent: *\nDisallow: /\n`;
  return new Response(corpo, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
