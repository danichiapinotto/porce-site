/**
 * Captura de origem: utm_*, gclid, gbraid, wbraid, fbclid (gera _fbc), ttclid,
 * página de entrada e referrer, como primeiro e último toque.
 *
 * LGPD: até o visitante aceitar cookies de publicidade, a origem fica só na sessão (sessionStorage).
 * Com o aceite, vai para o cookie primário "porce_origem" por 90 dias, junto com _fbc.
 */
const CHAVE = 'porce_origem';
const DIAS = 90;
const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid'] as const;

export interface Toque {
  [k: string]: string | number | undefined;
  entrada?: string;
  referrer?: string;
  ts?: number;
}
export interface Origem { primeiro?: Toque; ultimo?: Toque }

export const novoEventId = () =>
  (crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function lerCookie(nome: string): string {
  const m = document.cookie.match(new RegExp('(?:^|; )' + nome.replace(/[.$?*|{}()[\]\\/+^]/g, '\\$&') + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : '';
}
function gravarCookie(nome: string, valor: string, dias = DIAS) {
  document.cookie = `${nome}=${encodeURIComponent(valor)}; Max-Age=${dias * 86400}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
}
export function apagarCookie(nome: string) {
  document.cookie = `${nome}=; Max-Age=0; Path=/`;
}

function ler(): Origem {
  try {
    return JSON.parse(lerCookie(CHAVE) || sessionStorage.getItem(CHAVE) || '{}');
  } catch {
    return {};
  }
}

let podePersistir = false;

function salvar(o: Origem) {
  const json = JSON.stringify(o);
  try { sessionStorage.setItem(CHAVE, json); } catch { /* modo privado */ }
  if (podePersistir) gravarCookie(CHAVE, json);
}

/** Lê a URL de chegada e atualiza primeiro/último toque. Roda em toda página. */
export function capturarOrigem() {
  const url = new URL(location.href);
  const toque: Toque = {};
  PARAMS.forEach((p) => { const v = url.searchParams.get(p); if (v) toque[p] = v.slice(0, 300); });
  // fbclid cru (sem decodificar), como pede a Meta
  const cru = location.search.match(/[?&]fbclid=([^&]+)/);
  if (cru) toque.fbclid = cru[1];
  const ref = document.referrer && new URL(document.referrer).host !== location.host ? document.referrer : '';
  const o = ler();
  const temCampanha = Object.keys(toque).length > 0;
  if (!o.primeiro || temCampanha || ref) {
    const t: Toque = { ...toque, entrada: location.pathname + location.search, referrer: ref || undefined, ts: Date.now() };
    if (!o.primeiro) o.primeiro = t;
    if (temCampanha || ref || !o.ultimo) o.ultimo = t;
    salvar(o);
  }
  // Índice de subdomínio como no sistema da Gallant: .com.br → 2 (fb.2.*), demais → 1
  const idx = /\.com\.br$/.test(location.hostname) ? 2 : 1;
  if (toque.fbclid) sessionStorage.setItem('porce_fbc', `fb.${idx}.${Date.now()}.${toque.fbclid}`);
  if (podePersistir) persistirOrigem(true);
}

/** Chamado quando o visitante aceita publicidade (ou na carga, se já aceitou). */
export function persistirOrigem(sim: boolean) {
  podePersistir = sim;
  if (!sim) { apagarCookie(CHAVE); return; }
  salvar(ler());
  const fbc = sessionStorage.getItem('porce_fbc');
  if (fbc && !lerCookie('_fbc')) gravarCookie('_fbc', fbc);
}

/** Origem para enviar junto com leads e eventos. */
export function origemParaEnvio(): Origem & { fbp?: string; fbc?: string } {
  const o = ler();
  return { ...o, fbp: lerCookie('_fbp') || undefined, fbc: lerCookie('_fbc') || sessionStorage.getItem('porce_fbc') || undefined };
}

/** utm_campaign de origem quando o visitante veio de mídia paga (vira utm_term nos links externos). */
export function campanhaPaga(): string {
  const u = ler().ultimo || {};
  const pago = !!(u.gclid || u.gbraid || u.wbraid || u.fbclid || u.ttclid) || /^(cpc|ppc|paid|pago|paid_social|display|cpm)/i.test(String(u.utm_medium || ''));
  return pago ? String(u.utm_campaign || '') : '';
}
