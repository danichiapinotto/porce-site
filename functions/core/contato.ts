/**
 * POST /api/contato — contato, newsletter e cadastro de arquitetos.
 * Valida, descarta robôs (honeypot "site"), limita envios por IP e manda o e-mail para CONTACT_TO.
 * Com newsletter marcada, registra newsletter: true e chama o adaptador de e-mail marketing.
 */
import { json, type Config, type Mensageiro, type Newsletter, type Requisicao, type Resposta } from './tipos';

const TIPOS = new Set(['contato', 'newsletter', 'arquiteto']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const limpar = (v: unknown, max = 2000) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);

// Limite por IP (memória da instância). Para um limite global, some uma regra no WAF (Cloudflare ou AWS WAF).
const janela = new Map<string, number[]>();
function excedeu(ip: string, limite: number): boolean {
  const agora = Date.now();
  const lista = (janela.get(ip) || []).filter((t) => agora - t < 10 * 60 * 1000);
  lista.push(agora);
  janela.set(ip, lista);
  if (janela.size > 5000) janela.clear();
  return lista.length > limite;
}

export async function receberContato(req: Requisicao, cfg: Config, email: Mensageiro, newsletter: Newsletter): Promise<Resposta> {
  if (req.metodo !== 'POST') return json({ ok: false, erro: 'Método não permitido' }, 405);
  const querJson = (req.cabecalhos['accept'] || '').includes('application/json');

  let dados: Record<string, unknown> = {};
  try {
    if ((req.cabecalhos['content-type'] || '').includes('application/json')) dados = JSON.parse(req.corpo || '{}');
    else dados = Object.fromEntries(new URLSearchParams(req.corpo));
  } catch {
    return json({ ok: false, erro: 'Corpo inválido' }, 400);
  }

  // Honeypot: robôs preenchem o campo escondido "site". Respondemos sucesso e descartamos.
  if (limpar(dados.site)) return querJson ? json({ ok: true }) : obrigado();
  if (excedeu(req.ip || 'sem-ip', Number(cfg.CONTATO_LIMITE) || 5)) {
    return json({ ok: false, erro: 'Muitos envios em pouco tempo. Tente de novo em alguns minutos.' }, 429);
  }

  const tipo = TIPOS.has(limpar(dados.tipo)) ? limpar(dados.tipo) : 'contato';
  const envio = {
    tipo,
    nome: limpar(dados.nome, 200),
    email: limpar(dados.email, 320),
    whatsapp: limpar(dados.whatsapp || dados.telefone, 40),
    cidade: limpar(dados.cidade, 120),
    assunto: limpar(dados.assunto, 120),
    escritorio: limpar(dados.escritorio, 200),
    mensagem: limpar(dados.mensagem, 5000),
    newsletter: dados.newsletter === true || dados.newsletter === 'on' || tipo === 'newsletter',
    pagina: limpar(dados.pagina || req.cabecalhos['referer'], 500),
    origem: typeof dados.origem === 'object' ? dados.origem : undefined,
    event_id: limpar(dados.event_id, 80),
    recebidoEm: new Date().toISOString(),
  };

  if (!EMAIL_RE.test(envio.email)) return json({ ok: false, erro: 'Confira o e-mail.' }, 422);
  if (tipo === 'contato' && (!envio.nome || !envio.assunto)) return json({ ok: false, erro: 'Preencha nome e assunto.' }, 422);
  if (tipo === 'arquiteto' && (!envio.nome || !envio.escritorio)) return json({ ok: false, erro: 'Preencha nome e escritório ou CAU.' }, 422);

  const titulo = { contato: 'Contato pelo site', newsletter: 'Cadastro na newsletter', arquiteto: 'Cadastro de arquiteto' }[tipo];
  const origem = envio.origem as { ultimo?: Record<string, unknown>; primeiro?: Record<string, unknown> } | undefined;
  const linhas = [
    `${titulo} — Porcê`,
    '',
    `Nome: ${envio.nome || '-'}`,
    `E-mail: ${envio.email}`,
    envio.whatsapp && `WhatsApp: ${envio.whatsapp}`,
    envio.cidade && `Cidade/UF: ${envio.cidade}`,
    envio.assunto && `Assunto: ${envio.assunto}`,
    envio.escritorio && `Escritório ou CAU: ${envio.escritorio}`,
    `Newsletter: ${envio.newsletter ? 'sim' : 'não'}`,
    '',
    envio.mensagem && `Mensagem:\n${envio.mensagem}\n`,
    `Página: ${envio.pagina || '-'}`,
    origem?.ultimo && `Origem (último toque): ${JSON.stringify(origem.ultimo)}`,
    origem?.primeiro && `Origem (primeiro toque): ${JSON.stringify(origem.primeiro)}`,
    `Recebido em: ${envio.recebidoEm}`,
  ].filter((l) => l !== '' && l !== undefined && l !== false) as string[];

  try {
    await email.enviar({
      para: cfg.CONTACT_TO || '',
      assunto: `[Porcê] ${titulo}${envio.assunto ? `: ${envio.assunto}` : ''}`,
      texto: linhas.join('\n'),
      responderPara: envio.email,
    });
    if (envio.newsletter) await newsletter.inscrever({ email: envio.email, nome: envio.nome, origem: envio.origem });
  } catch (e) {
    console.error('[contato] falha no envio', e instanceof Error ? e.message : e);
    return json({ ok: false, erro: 'Não foi possível enviar agora. Tente novamente em instantes.' }, 502);
  }
  return querJson ? json({ ok: true, newsletter: envio.newsletter }) : obrigado();
}

function obrigado(): Resposta {
  return {
    status: 200,
    cabecalhos: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    corpo: `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Enviado | Porcê</title></head>
<body style="font-family:system-ui,sans-serif;background:#004A90;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px">
<main style="max-width:480px"><h1>Mensagem recebida<span style="color:#FC065A">.</span></h1><p>Vamos responder pelo e-mail informado.</p><p><a href="/" style="color:#fff">Voltar ao site</a></p></main></body></html>`,
  };
}

/** Fase 1: sem provedor de e-mail, o envio só fica registrado no log. */
export const mensageiroLog: Mensageiro = {
  async enviar(m) {
    console.log('[contato] e-mail (somente log)', JSON.stringify({ para: m.para || '(CONTACT_TO vazio)', assunto: m.assunto, texto: m.texto }));
  },
};

/** Adaptador vazio para a futura ferramenta de e-mail marketing. */
export const newsletterVazia: Newsletter = {
  async inscrever(c) {
    console.log('[newsletter] inscrição registrada (sem ferramenta conectada)', c.email);
  },
};
