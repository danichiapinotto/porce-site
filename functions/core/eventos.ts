/**
 * POST /api/eventos — repassa o evento ao sistema de rastreamento da Porcê no Cloudflare
 * (projeto traqueamento-api-porce, endpoint /tracker), mantendo tudo no domínio do site:
 * os cookies _fbp/_fbc/_krob_* voltam como cookies primários e o IP real segue no cabeçalho
 * X-Porce-Client-IP (aceito só com a chave EVENTOS_PROXY_KEY).
 * Na fase 2, o CloudFront pode fazer o mesmo repasse direto (ver infra/aws/README.md).
 */
import { json, type Config, type Requisicao, type Resposta } from './tipos';

export async function repassarEvento(req: Requisicao, cfg: Config): Promise<Resposta> {
  if (req.metodo !== 'POST') return json({ ok: false, erro: 'Método não permitido' }, 405);
  if (!cfg.EVENTOS_ORIGEM) return json({ ok: true, enviado: false, motivo: 'EVENTOS_ORIGEM não configurado' });
  if (req.corpo.length > 32_000) return json({ ok: false, erro: 'Evento grande demais' }, 413);

  const cab: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': req.cabecalhos['user-agent'] || '',
    'X-Porce-Client-IP': req.ip,
    'X-Porce-User-Agent': req.cabecalhos['user-agent'] || '',
    'X-Porce-Host': req.cabecalhos['host'] || '',
  };
  if (req.cabecalhos['cookie']) cab['Cookie'] = req.cabecalhos['cookie'];
  if (cfg.EVENTOS_PROXY_KEY) cab['X-Porce-Proxy-Key'] = cfg.EVENTOS_PROXY_KEY;

  try {
    const r = await fetch(cfg.EVENTOS_ORIGEM.replace(/\/$/, '') + '/tracker', { method: 'POST', headers: cab, body: req.corpo });
    const corpo = await r.text();
    const cookies = typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : [];
    return { status: r.status, cabecalhos: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, cookies, corpo };
  } catch (e) {
    console.error('[eventos] falha no repasse', e instanceof Error ? e.message : e);
    return json({ ok: false, erro: 'rastreamento indisponível' }, 502);
  }
}
