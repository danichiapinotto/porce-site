import { handle } from '@astrojs/cloudflare/handler';

/**
 * Worker do site Porcê.
 * - Basic Auth opcional (ativa quando os secrets BASIC_AUTH_USER e BASIC_AUTH_PASS existem).
 * - X-Robots-Tag: noindex fora de produção.
 * - POST /api/contato: recebe contato, newsletter e cadastro de arquitetos.
 * - Todo o resto vai para o Astro: arquivos estáticos (páginas) e o admin Keystatic (/keystatic).
 */

interface Env {
  ASSETS: Fetcher;
  SITE_ENV?: string;
  BASIC_AUTH_USER?: string;
  BASIC_AUTH_PASS?: string;
}

const encoder = new TextEncoder();

async function iguais(a: string, b: string): Promise<boolean> {
  // Compara via hash para ter tamanho fixo e tempo constante.
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(ha, hb);
}

async function autorizado(req: Request, env: Env): Promise<boolean> {
  if (!env.BASIC_AUTH_USER || !env.BASIC_AUTH_PASS) return true;
  const header = req.headers.get('Authorization') || '';
  const [esquema, valor] = header.split(' ');
  if (esquema !== 'Basic' || !valor) return false;
  let decodificado = '';
  try {
    decodificado = atob(valor);
  } catch {
    return false;
  }
  const i = decodificado.indexOf(':');
  if (i < 0) return false;
  const [okUser, okPass] = await Promise.all([
    iguais(decodificado.slice(0, i), env.BASIC_AUTH_USER),
    iguais(decodificado.slice(i + 1), env.BASIC_AUTH_PASS),
  ]);
  return okUser && okPass;
}

const json = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

const TIPOS = new Set(['contato', 'newsletter', 'arquiteto']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const limpar = (v: unknown, max = 2000) => String(v ?? '').trim().slice(0, max);

async function receberFormulario(req: Request): Promise<Response> {
  const querJson = (req.headers.get('Accept') || '').includes('application/json');
  let dados: Record<string, unknown> = {};
  const tipoConteudo = req.headers.get('Content-Type') || '';
  try {
    if (tipoConteudo.includes('application/json')) dados = await req.json();
    else dados = Object.fromEntries((await req.formData()).entries());
  } catch {
    return json({ ok: false, erro: 'Corpo inválido' }, 400);
  }

  // Honeypot: robôs preenchem o campo escondido "site". Respondemos sucesso e descartamos.
  if (limpar(dados.site)) return querJson ? json({ ok: true }) : paginaObrigado();

  const envio = {
    tipo: TIPOS.has(limpar(dados.tipo)) ? limpar(dados.tipo) : 'contato',
    nome: limpar(dados.nome, 200),
    email: limpar(dados.email, 320),
    telefone: limpar(dados.telefone, 40),
    mensagem: limpar(dados.mensagem, 5000),
    pagina: req.headers.get('Referer') || '',
    recebidoEm: new Date().toISOString(),
  };

  if (!EMAIL_RE.test(envio.email)) return json({ ok: false, erro: 'E-mail inválido' }, 422);
  if (envio.tipo === 'contato' && (!envio.nome || !envio.mensagem)) {
    return json({ ok: false, erro: 'Preencha nome e mensagem' }, 422);
  }

  // TODO: integrar envio de e-mail (ex.: Cloudflare Email Routing, Resend ou SendGrid) e/ou gravar em D1/KV.
  console.log('[formulario]', JSON.stringify(envio));

  return querJson ? json({ ok: true }) : paginaObrigado();
}

function paginaObrigado(): Response {
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Enviado | Porcê</title></head>
<body style="font-family:system-ui,sans-serif;background:#F4F5F7;color:#0E1B2C;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px">
<main style="max-width:480px"><h1 style="color:#004A90">Mensagem enviada.</h1><p>Obrigado! Retornaremos em breve.</p><p><a href="/" style="color:#004A90">Voltar ao site</a></p></main></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const producao = env.SITE_ENV === 'production';

    if (!(await autorizado(req, env))) {
      return new Response('Acesso restrito: site em aprovação.', {
        status: 401,
        headers: {
          'WWW-Authenticate': 'Basic realm="Porce - aprovacao", charset="UTF-8"',
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'no-store',
        },
      });
    }

    let resp: Response;
    if (url.pathname.replace(/\/$/, '') === '/api/contato') {
      resp = req.method === 'POST' ? await receberFormulario(req) : json({ ok: false, erro: 'Método não permitido' }, 405);
    } else if (url.pathname.startsWith('/api/')) {
      resp = url.pathname.startsWith('/api/keystatic')
        ? await handle(req, env as never, ctx)
        : json({ ok: false, erro: 'Não encontrado' }, 404);
    } else {
      resp = await handle(req, env as never, ctx);
    }

    const admin = url.pathname.startsWith('/keystatic') || url.pathname.startsWith('/api/keystatic');
    if (!producao || admin) {
      resp = new Response(resp.body, resp);
      resp.headers.set('X-Robots-Tag', 'noindex, nofollow');
      if (env.BASIC_AUTH_USER) resp.headers.set('Cache-Control', 'private, no-store');
    }
    return resp;
  },
} satisfies ExportedHandler<Env>;
