import { getLoja, lojaDoGrupo, type Linha, type Produto } from './dados';
import { VITRINE_WC } from './site';

/**
 * UTM de todo link externo:
 * utm_source=porce&utm_medium=site&utm_campaign=<pagina>&utm_content=<slug-produto>.
 * O utm_term (campanha de origem, quando o visitante veio de mídia paga) é somado no navegador,
 * na hora do clique (src/scripts/rastreamento.ts).
 */
export function comUtm(url: string, pagina: string, conteudo?: string): string {
  if (!url) return '';
  try {
    const u = new URL(url);
    u.searchParams.set('utm_source', 'porce');
    u.searchParams.set('utm_medium', 'site');
    u.searchParams.set('utm_campaign', pagina);
    if (conteudo) u.searchParams.set('utm_content', conteudo);
    return u.toString();
  } catch {
    return url;
  }
}

export interface LinkCompra {
  /** slug da loja */
  loja: string;
  nomeLoja: string;
  url: string;
  rotulo: string;
}

export interface CtaCompra {
  principal: LinkCompra;
  tambem: LinkCompra[];
}

/**
 * Regra de CTA de produto:
 * - principal: "Comprar na Webcontinental ↗" (ou "Avise-me na Webcontinental ↗" se indisponível),
 *   para produto.webcontinentalUrl; sem o link, a busca pelo modelo na vitrine da marca;
 * - marketplaces entram como links secundários ("Também em").
 */
export function resolverCompra(p: Produto, pagina: string): CtaCompra {
  const wc = lojaDoGrupo;
  const destino = p.webcontinentalUrl || buscaWc(p.modelo || p.nome);
  return {
    principal: {
      loja: wc?.slug ?? 'webcontinental',
      nomeLoja: wc?.nome ?? 'Webcontinental',
      url: comUtm(destino, pagina, p.slug),
      rotulo: `${p.disponivel ? 'Comprar' : 'Avise-me'} na ${wc?.nome ?? 'Webcontinental'} ↗`,
    },
    tambem: p.marketplaces.map((m) => {
      const loja = getLoja(m.loja);
      return { loja: m.loja, nomeLoja: loja?.nome ?? m.loja, url: comUtm(m.url, pagina, p.slug), rotulo: `${loja?.nome ?? m.loja} ↗` };
    }),
  };
}

/** Busca na vitrine Porcê da Webcontinental (usada para a linha inteira ou sem link do produto). */
export function buscaWc(termo: string): string {
  const e = encodeURIComponent(termo);
  return `https://www.webcontinental.com.br/porce/${e}?_q=${e}&fuzzy=0&initialMap=ft&initialQuery=${e}&map=brand%2Cft&operator=and`;
}

export const urlLinhaWc = (l: Linha) => comUtm(buscaWc(l.nome), `linha-${l.slug}`);
export const urlVitrine = (pagina: string) => comUtm(VITRINE_WC, pagina);

// Endereços internos
export const urlLinha = (slug: string) => `/linhas/${slug}/`;
export const urlProduto = (slug: string) => `/produtos/${slug}/`;
export const urlAmbiente = (slug: string) => `/${slug}/`;
