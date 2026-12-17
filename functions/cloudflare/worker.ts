/**
 * Worker do site Porcê na Cloudflare (fase 1: aprovação em porce-staging).
 * - Senha (Basic Auth) só no admin (/keystatic e /api/keystatic). Sem os secrets BASIC_AUTH_USER e
 *   BASIC_AUTH_PASS, o admin fica bloqueado. O site em si fica aberto (fora do Google pelo noindex).
 * - X-Robots-Tag: noindex fora de produção e sempre no admin.
 * - Redirecionamentos 301 do site antigo (public/_redirects é lido pelo próprio Static Assets).
 * - /api/contato e /api/eventos: lógica em functions/core (a mesma da Lambda na fase 2).
 * - Todo o resto: arquivos estáticos e o admin Keystatic (/keystatic), via Astro.
 */
import { handle } from '@astrojs/cloudflare/handler';
import { receberContato, mensageiroLog, newsletterVazia } from '../core/contato';
import { repassarEvento } from '../core/eventos';
import type { Config, Requisicao, Resposta } from '../core/tipos';
import { REDIRECIONAMENTOS } from '../core/redirecionamentos';

interface Env extends Config {
  ASSETS: Fetcher;
  SITE_ENV?: string;
  BASIC_AUTH_USER?: string;
  BASIC_AUTH_PASS?: string;
}

const encoder = new TextEncoder();
async function iguais(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([crypto.subtle.digest('SHA-256', encoder.encode(a)), crypto.subtle.digest('SHA-256', encoder.encode(b))]);
  return crypto.subtle.timingSafeEqual(ha, hb);
}

/**
 * O caminho é do admin? Normaliza antes de comparar: "//keystatic" e "/%6Beystatic" chegam à mesma
 * página que "/keystatic" e não podem escapar da senha. Caminho que não decodifica conta como admin.
 */
function ehAdmin(pathname: string): boolean {
  let p = pathname;
  try {
    for (let i = 0; i < 5 && p.includes('%'); i++) p = decodeURIComponent(p);
  } catch { return true; }
  p = new URL(p.replace(/[\\/]+/g, '/'), 'http://x').pathname.toLowerCase();
  return /^\/(api\/)?keystatic/.test(p);
}

async function autorizado(req: Request, env: Env): Promise<boolean> {
  // Sem senha configurada, o admin fica bloqueado (nunca aberto).
  if (!env.BASIC_AUTH_USER || !env.BASIC_AUTH_PASS) return false;
  const [esquema, valor] = (req.headers.get('Authorization') || '').split(' ');
  if (esquema !== 'Basic' || !valor) return false;
  let par = '';
  try { par = atob(valor); } catch { return false; }
  const i = par.indexOf(':');
  if (i < 0) return false;
  const [u, s] = await Promise.all([iguais(par.slice(0, i), env.BASIC_AUTH_USER), iguais(par.slice(i + 1), env.BASIC_AUTH_PASS)]);
  return u && s;
}

async function paraCore(req: Request): Promise<Requisicao> {
  const url = new URL(req.url);
  return {
    metodo: req.method,
    caminho: url.pathname,
    cabecalhos: Object.fromEntries([...req.headers].map(([k, v]) => [k.toLowerCase(), v])),
    corpo: req.method === 'POST' ? await req.text() : '',
    ip: req.headers.get('cf-connecting-ip') || '',
  };
}

function deCore(r: Resposta): Response {
  const h = new Headers(r.cabecalhos);
  (r.cookies || []).forEach((c) => h.append('Set-Cookie', c));
  return new Response(r.corpo, { status: r.status, headers: h });
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const producao = env.SITE_ENV === 'production';
    const caminho = url.pathname.replace(/\/$/, '');

    // Redirecionamentos 301 do site antigo (redirects.csv → scripts/redirects.mjs)
    const regra = REDIRECIONAMENTOS[caminho || '/'];
    if (regra) return new Response(null, { status: regra.status, headers: { Location: new URL(regra.destino, url.origin).toString(), 'Cache-Control': 'max-age=3600' } });

    const admin = ehAdmin(url.pathname);
    if (admin && !(await autorizado(req, env))) {
      return new Response('Acesso restrito: admin do site Porcê.', {
        status: 401,
        headers: { 'WWW-Authenticate': 'Basic realm="Porce - admin", charset="UTF-8"', 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' },
      });
    }

    let resp: Response;
    if (caminho === '/api/contato') resp = deCore(await receberContato(await paraCore(req), env, mensageiroLog, newsletterVazia));
    else if (caminho === '/api/eventos') resp = deCore(await repassarEvento(await paraCore(req), env));
    else resp = await handle(req, env as never, ctx);

    resp = new Response(resp.body, resp);
    resp.headers.set('X-Content-Type-Options', 'nosniff');
    resp.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (!producao || admin) resp.headers.set('X-Robots-Tag', 'noindex, nofollow');
    if (admin) resp.headers.set('Cache-Control', 'private, no-store');
    return resp;
  },
} satisfies ExportedHandler<Env>;
