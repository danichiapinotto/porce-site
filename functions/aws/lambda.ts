/**
 * Handler da AWS Lambda para /api/* (fase 2). Funciona com Function URL ou API Gateway HTTP (payload 2.0),
 * ligado ao CloudFront como origem do caminho /api/*, sem cache.
 *
 * Variáveis (SSM Parameter Store → ambiente da Lambda): CONTACT_TO, CONTACT_FROM (remetente verificado no SES),
 * EVENTOS_ORIGEM, EVENTOS_PROXY_KEY, CONTATO_LIMITE.
 * O SDK da AWS (v3) já vem no runtime Node.js 20/22 da Lambda: não entra no pacote.
 * Empacotar: npx esbuild functions/aws/lambda.ts --bundle --platform=node --target=node22 --format=esm
 *            --external:@aws-sdk/* --outfile=dist-lambda/index.mjs   (ver infra/aws/README.md)
 */
import { receberContato, newsletterVazia } from '../core/contato';
import { repassarEvento } from '../core/eventos';
import { json, type Mensageiro, type Requisicao, type Resposta } from '../core/tipos';

interface EventoLambda {
  rawPath?: string;
  path?: string;
  body?: string | null;
  isBase64Encoded?: boolean;
  headers?: Record<string, string | undefined>;
  cookies?: string[];
  requestContext?: { http?: { method?: string; sourceIp?: string } };
  httpMethod?: string;
}

const env = process.env;

/** Amazon SES (API v2). */
const mensageiroSes: Mensageiro = {
  async enviar(m) {
    if (!m.para || !env.CONTACT_FROM) throw new Error('CONTACT_TO ou CONTACT_FROM não configurado');
    const { SESv2Client, SendEmailCommand } = await import('@aws-sdk/client-sesv2');
    const cliente = new SESv2Client({});
    await cliente.send(new SendEmailCommand({
      FromEmailAddress: env.CONTACT_FROM,
      Destination: { ToAddresses: m.para.split(',').map((s) => s.trim()).filter(Boolean) },
      ReplyToAddresses: m.responderPara ? [m.responderPara] : undefined,
      Content: { Simple: { Subject: { Data: m.assunto, Charset: 'UTF-8' }, Body: { Text: { Data: m.texto, Charset: 'UTF-8' } } } },
    }));
  },
};

export async function handler(evento: EventoLambda) {
  const cab: Record<string, string> = {};
  for (const [k, v] of Object.entries(evento.headers || {})) if (v != null) cab[k.toLowerCase()] = v;
  if (evento.cookies?.length) cab['cookie'] = evento.cookies.join('; ');
  // Atrás do CloudFront, o IP real chega em CloudFront-Viewer-Address ("ip:porta")
  const viewer = cab['cloudfront-viewer-address'];
  const ip = viewer ? viewer.replace(/:\d+$/, '').replace(/^\[|\]$/g, '') : (evento.requestContext?.http?.sourceIp || '');
  const req: Requisicao = {
    metodo: evento.requestContext?.http?.method || evento.httpMethod || 'GET',
    caminho: (evento.rawPath || evento.path || '/').replace(/\/$/, ''),
    cabecalhos: cab,
    corpo: evento.body ? (evento.isBase64Encoded ? Buffer.from(evento.body, 'base64').toString('utf8') : evento.body) : '',
    ip,
  };

  let r: Resposta;
  if (req.caminho === '/api/contato') r = await receberContato(req, env, mensageiroSes, newsletterVazia);
  else if (req.caminho === '/api/eventos') r = await repassarEvento(req, env);
  else r = json({ ok: false, erro: 'Não encontrado' }, 404);

  return { statusCode: r.status, headers: { ...r.cabecalhos, 'X-Robots-Tag': 'noindex' }, cookies: r.cookies || [], body: r.corpo };
}
