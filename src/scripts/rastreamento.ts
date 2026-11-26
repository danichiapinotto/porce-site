/**
 * Rastreamento do site Porcê (mesmo padrão das LPs da Gallant: gtag.js + Meta Pixel direto,
 * sem GTM; API de Conversões no sistema de rastreamento da Porcê no Cloudflare).
 *
 * - Consent Mode v2: tudo "denied" por padrão (script inline no <head>, ver Rastreamento.astro).
 *   Nenhum script de terceiros carrega antes do aceite.
 * - Cada evento vai para o dataLayer com um event_id único; o mesmo event_id vai para o Pixel
 *   (eventID) e para o servidor (/api/eventos), que repassa à Meta: a Meta deduplica.
 * - Sem ID configurado, a tag correspondente não carrega e nada quebra.
 * - Teste: ?debug_tags=1 mostra os eventos no console; ?meta_test=TEST12345 manda os eventos do
 *   servidor para "Eventos de teste" da Meta (o servidor também aceita META_TEST_EVENT_CODE).
 * Mapa completo em TRACKING.md.
 */
import { capturarOrigem, persistirOrigem, origemParaEnvio, novoEventId, campanhaPaga, lerCookie } from './origem';

type Dict = Record<string, unknown>;
interface Config {
  ga4: string; metaPixel: string; gads: string;
  gadsLabels: { comprar: string; lead: string; newsletter: string };
  gadsEnhanced: boolean; endpointEventos: string; ambiente: string;
}
interface Consent { v: 1; estatisticas: boolean; publicidade: boolean; ts: number }

declare global {
  interface Window { dataLayer: unknown[]; gtag: (...a: unknown[]) => void; fbq?: ((...a: unknown[]) => void) & Dict; _fbq?: unknown; __PORCE: Config }
}

const cfg = window.__PORCE;
const COOKIE_CONSENT = 'porce_consent';
const pageType = document.body.dataset.pageType || 'outra';

// ---------- Modo de teste ----------
const qs = new URLSearchParams(location.search);
if (qs.get('debug_tags') === '1') sessionStorage.setItem('porce_debug', '1');
if (qs.get('debug_tags') === '0') sessionStorage.removeItem('porce_debug');
const metaTeste = qs.get('meta_test');
if (metaTeste && /^TEST[0-9]{1,12}$/.test(metaTeste)) sessionStorage.setItem('porce_meta_test', metaTeste);
const debug = sessionStorage.getItem('porce_debug') === '1';
const log = (...a: unknown[]) => { if (debug) console.log('%c[porce tags]', 'color:#FC065A;font-weight:700', ...a); };

// ---------- Consentimento ----------
function lerConsent(): Consent | null {
  try { const c = JSON.parse(lerCookie(COOKIE_CONSENT) || 'null'); return c && c.v === 1 ? c : null; } catch { return null; }
}
let consent: Consent | null = lerConsent();

function aplicarConsent(c: Consent, salvar: boolean) {
  consent = c;
  if (salvar) document.cookie = `${COOKIE_CONSENT}=${encodeURIComponent(JSON.stringify(c))}; Max-Age=${365 * 86400}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  const g = (b: boolean) => (b ? 'granted' : 'denied');
  window.gtag('consent', 'update', {
    analytics_storage: g(c.estatisticas),
    ad_storage: g(c.publicidade),
    ad_user_data: g(c.publicidade),
    ad_personalization: g(c.publicidade),
  });
  persistirOrigem(c.publicidade);
  window.dataLayer.push({ event: 'consent_update', consent_estatisticas: c.estatisticas, consent_publicidade: c.publicidade });
  log('consentimento', c);
  carregarTags();
}

// ---------- Carregamento das tags ----------
let gtagCarregado = false, ga4Ativo = false, gadsAtivo = false, pixelAtivo = false;
const carregarScript = (src: string) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };

function carregarTags() {
  if (!consent) return;
  const querGa4 = consent.estatisticas && !!cfg.ga4;
  const querAds = consent.publicidade && !!cfg.gads;
  if ((querGa4 || querAds) && !gtagCarregado) {
    gtagCarregado = true;
    carregarScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(querGa4 ? cfg.ga4 : cfg.gads)}`);
    window.gtag('js', new Date());
  }
  if (querGa4 && !ga4Ativo) {
    ga4Ativo = true;
    window.gtag('config', cfg.ga4, { page_type: pageType, ...(debug ? { debug_mode: true } : {}) });
    log('GA4 ativo', cfg.ga4);
  }
  if (querAds && !gadsAtivo) {
    gadsAtivo = true;
    window.gtag('config', cfg.gads, { allow_enhanced_conversions: cfg.gadsEnhanced });
    log('Google Ads ativo', cfg.gads);
  }
  if (consent.publicidade && cfg.metaPixel && !pixelAtivo) {
    pixelAtivo = true;
    const n: any = (window.fbq = function (...args: unknown[]) { n.callMethod ? n.callMethod(...args) : n.queue.push(args); } as any);
    if (!window._fbq) window._fbq = n;
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    carregarScript('https://connect.facebook.net/en_US/fbevents.js');
    window.fbq!('init', cfg.metaPixel);
    log('Meta Pixel ativo', cfg.metaPixel);
  }
  // Eventos da página que aconteceram antes do aceite (PageView, view_item_list, view_item)
  if (consent.estatisticas || consent.publicidade) fila.splice(0).forEach((e) => enviar(e.nome, e.params, e.id, e.usuario));
}

// ---------- Eventos ----------
interface Usuario { email?: string; telefone?: string; nome?: string }
const fila: { nome: string; params: Dict; id: string; usuario?: Usuario }[] = [];

/** Nome do evento na Meta e se é personalizado. */
const META: Record<string, [string, boolean]> = {
  page_view: ['PageView', false],
  view_item_list: ['ViewContent', false],
  view_item: ['ViewContent', false],
  clique_comprar: ['InitiateCheckout', false],
  clique_marketplace: ['InitiateCheckout', false],
  generate_lead: ['Lead', false],
  sign_up: ['CompleteRegistration', false],
  file_download: ['DownloadFicha', true],
  contact: ['Contact', false],
};

function dadosMeta(nome: string, p: Dict): Dict {
  const item = (p.items as Dict[] | undefined)?.[0] || {};
  switch (nome) {
    case 'view_item_list': return { content_type: 'product_group', content_ids: [p.item_list_id], content_name: p.item_list_name, content_category: p.item_category };
    case 'view_item':
    case 'clique_comprar':
    case 'clique_marketplace':
      return { content_type: 'product', content_ids: item.item_id ? [item.item_id] : [], content_name: item.item_name, content_category: item.item_category, value: p.value, currency: 'BRL', ...(p.loja ? { loja: p.loja } : {}) };
    case 'generate_lead': return { content_category: p.lead_type };
    case 'file_download': return { content_name: p.file_name, content_category: p.item_line };
    case 'contact': return { content_category: p.canal };
    default: return {};
  }
}

const rotuloAds: Record<string, keyof Config['gadsLabels']> = { clique_comprar: 'comprar', generate_lead: 'lead', sign_up: 'newsletter' };

function enviar(nome: string, params: Dict, id: string, usuario?: Usuario) {
  if (!consent) return;
  // GA4 (estatísticas)
  if (ga4Ativo && nome !== 'page_view') window.gtag('event', nome, { ...params, send_to: cfg.ga4, event_id: id });
  // Google Ads (publicidade)
  const rot = rotuloAds[nome];
  if (gadsAtivo && rot && cfg.gadsLabels[rot]) {
    if (cfg.gadsEnhanced && usuario?.email) {
      window.gtag('set', 'user_data', { email: usuario.email, ...(usuario.telefone ? { phone_number: telefoneE164(usuario.telefone) } : {}) });
    }
    window.gtag('event', 'conversion', { send_to: `${cfg.gads}/${cfg.gadsLabels[rot]}`, value: params.value, currency: 'BRL', transaction_id: id });
  }
  // Meta: Pixel no navegador + API de Conversões no servidor, com o mesmo event_id
  const m = META[nome];
  if (consent.publicidade && m) {
    const [ev, custom] = m;
    const cd = dadosMeta(nome, params);
    if (pixelAtivo && window.fbq) window.fbq(custom ? 'trackCustom' : 'track', ev, cd, { eventID: id });
    enviarServidor(ev, id, cd, nome, params, usuario);
  }
  log('enviado', nome, { event_id: id, params, usuario: usuario ? '(dados pessoais)' : undefined });
}

function enviarServidor(evMeta: string, id: string, custom_data: Dict, nome: string, params: Dict, usuario?: Usuario) {
  if (!cfg.endpointEventos) return;
  const o = origemParaEnvio();
  const [fn, ...resto] = (usuario?.nome || '').trim().split(/\s+/);
  const corpo = {
    event_name: evMeta,
    event_id: id,
    event_time: Math.floor(Date.now() / 1000),
    event_source_url: location.href,
    user_data: { em: usuario?.email?.trim().toLowerCase() || undefined, ph: usuario?.telefone || undefined, fn: fn || undefined, ln: resto.join(' ') || undefined, fbp: o.fbp, fbc: o.fbc },
    custom_data,
    ga: { name: nome, params, client_id: lerCookie('_ga') || undefined },
    consent: { estatisticas: !!consent?.estatisticas, publicidade: !!consent?.publicidade },
    consent_status: 'granted',
    origem: { primeiro: o.primeiro, ultimo: o.ultimo },
    page_type: pageType,
    test_event_code: sessionStorage.getItem('porce_meta_test') || undefined,
    site: 'porce',
  };
  fetch(cfg.endpointEventos, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), keepalive: true, credentials: 'same-origin' })
    .then((r) => log('servidor', evMeta, r.status))
    .catch((e) => log('servidor falhou', evMeta, e));
}

function telefoneE164(t: string) {
  const d = t.replace(/\D/g, '').replace(/^0+/, '');
  return d.startsWith('55') && d.length >= 12 ? `+${d}` : `+55${d}`;
}

/** API pública: registra o evento no dataLayer e envia às plataformas (respeitando o consentimento). */
export function rastrear(nome: string, params: Dict = {}, usuario?: Usuario, eventId?: string) {
  const id = eventId || novoEventId();
  const completo = { ...params, page_type: pageType, currency: params.currency ?? (params.value != null ? 'BRL' : undefined) };
  window.dataLayer.push({ event: nome, event_id: id, ...completo });
  log('dataLayer', nome, completo);
  if (!consent) {
    // Antes da escolha, só guardamos os eventos de página para enviar se houver aceite.
    if (['page_view', 'view_item_list', 'view_item'].includes(nome)) fila.push({ nome, params: completo, id, usuario });
    return id;
  }
  enviar(nome, completo, id, usuario);
  return id;
}

// ---------- Ligações com a página ----------
const lerItem = (el: Element | null): Dict | null => { try { return el ? JSON.parse((el as HTMLElement).dataset.item || 'null') : null; } catch { return null; } };

capturarOrigem();
if (consent) aplicarConsent(consent, false);
rastrear('page_view');

// Lista (linha ou ambiente)
const lista = document.querySelector<HTMLElement>('[data-lista]');
if (lista) {
  const meta = JSON.parse(lista.dataset.lista || '{}');
  const vistos = new Set<string>();
  const items = [...lista.querySelectorAll<HTMLElement>('a[data-ficha][data-item]')].map(lerItem).filter((i): i is Dict => !!i && !vistos.has(String(i.item_id)) && !!vistos.add(String(i.item_id)));
  rastrear('view_item_list', { ...meta, items });
}

// Ficha aberta: na página do produto, ao carregar; no painel, pelo evento porce:ficha
const fichaPagina = document.querySelector<HTMLElement>('.pagina-ficha [data-ficha-conteudo]');
if (fichaPagina) { const item = lerItem(fichaPagina) || {}; rastrear('view_item', { value: item.price, items: [item] }); }
document.addEventListener('porce:ficha', (e) => {
  const item = (e as CustomEvent).detail as Dict;
  rastrear('view_item', { value: item.price, items: [item] });
});

// Leads (formulários): só depois que o servidor confirmou o envio
document.addEventListener('porce:lead', (e) => {
  const d = (e as CustomEvent).detail as Dict;
  const usuario = { email: d.email as string, telefone: d.telefone as string, nome: d.nome as string };
  if (d.tipo === 'newsletter') { rastrear('sign_up', { method: 'newsletter' }, usuario, d.event_id as string); return; }
  rastrear('generate_lead', { lead_type: d.tipo === 'arquiteto' ? 'arquiteto' : 'contato', assunto: d.assunto }, usuario, d.event_id as string);
  if (d.newsletter) rastrear('sign_up', { method: 'contato' }, usuario);
});

// Início de preenchimento de formulário (como form_start nas LPs da Gallant)
document.querySelectorAll<HTMLFormElement>('form[data-form-api]').forEach((f) => {
  f.addEventListener('focusin', () => rastrear('form_start', { form_type: (f.elements.namedItem('tipo') as HTMLInputElement)?.value || 'contato' }), { once: true });
});

// Cliques
document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-evento], a[href]');
  if (!el) return;
  // utm_term com a campanha de origem, quando o visitante veio de mídia paga
  if (el instanceof HTMLAnchorElement && el.href.includes('utm_source=porce')) {
    const camp = campanhaPaga();
    if (camp) { const u = new URL(el.href); u.searchParams.set('utm_term', camp); el.href = u.toString(); }
  }
  const ev = el.dataset.evento;
  if (!ev) return;
  const item = lerItem(el);
  if (ev === 'clique_comprar') rastrear('clique_comprar', { value: item?.price, items: item ? [item] : [], item_line: el.dataset.linha || item?.item_line, link_url: (el as HTMLAnchorElement).href });
  else if (ev === 'clique_marketplace') rastrear('clique_marketplace', { value: item?.price, items: item ? [item] : [], loja: el.dataset.loja, link_url: (el as HTMLAnchorElement).href });
  else if (ev === 'file_download') rastrear('file_download', { file_name: el.dataset.arquivo, item_line: el.dataset.linha, link_url: (el as HTMLAnchorElement).href });
  else if (ev === 'contact') rastrear('contact', { canal: el.dataset.canal });
  else if (ev === 'select_promotion') rastrear('cta_click', { posicao: 'banner', promocao: el.dataset.promocao });
});

// ---------- Aviso de cookies ----------
const aviso = document.querySelector<HTMLElement>('[data-consent]');
if (aviso) {
  const opcoes = aviso.querySelector<HTMLFormElement>('[data-consent-opcoes]')!;
  const btn = (a: string) => aviso.querySelector<HTMLButtonElement>(`[data-consent-acao="${a}"]`)!;
  const abrir = (personalizar = false) => {
    aviso.hidden = false;
    (opcoes.elements.namedItem('estatisticas') as HTMLInputElement).checked = !!consent?.estatisticas;
    (opcoes.elements.namedItem('publicidade') as HTMLInputElement).checked = !!consent?.publicidade;
    mostrarOpcoes(personalizar);
    btn(personalizar ? 'salvar' : 'aceitar').focus({ preventScroll: true });
  };
  const mostrarOpcoes = (sim: boolean) => {
    opcoes.hidden = !sim;
    btn('personalizar').hidden = sim;
    btn('personalizar').setAttribute('aria-expanded', String(sim));
    btn('salvar').hidden = !sim;
  };
  const escolher = (estatisticas: boolean, publicidade: boolean) => {
    aplicarConsent({ v: 1, estatisticas, publicidade, ts: Date.now() }, true);
    aviso.hidden = true;
  };
  btn('aceitar').addEventListener('click', () => escolher(true, true));
  btn('rejeitar').addEventListener('click', () => escolher(false, false));
  btn('personalizar').addEventListener('click', () => mostrarOpcoes(true));
  btn('salvar').addEventListener('click', () => escolher(
    (opcoes.elements.namedItem('estatisticas') as HTMLInputElement).checked,
    (opcoes.elements.namedItem('publicidade') as HTMLInputElement).checked,
  ));
  document.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-abrir-cookies]')) abrir(true); });
  if (!consent) abrir(false);
}
