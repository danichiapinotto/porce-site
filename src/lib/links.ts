import { getLoja, lojaDoGrupo, type Produto } from './dados';

/** Adiciona UTM a qualquer link externo. */
export function comUtm(url: string, pagina: string): string {
  if (!url) return '';
  try {
    const u = new URL(url);
    u.searchParams.set('utm_source', 'porce');
    u.searchParams.set('utm_medium', 'site');
    u.searchParams.set('utm_campaign', pagina);
    return u.toString();
  } catch {
    return url;
  }
}

export interface LinkCompra {
  loja: string;
  url: string;
  rotulo: string;
}

export interface CtaCompra {
  principal: LinkCompra;
  tambem: LinkCompra[];
}

const rotuloPrincipal = (slugLoja: string) => {
  const loja = getLoja(slugLoja);
  return `Comprar ${loja?.preposicao ?? 'na'} ${loja?.nome ?? slugLoja} ↗`;
};

/**
 * Regra de CTA de produto:
 * 1. Se houver webcontinentalUrl, o principal é a página do produto na Webcontinental.
 * 2. Se não houver, o primeiro marketplace com URL vira o principal.
 * 3. Sem nenhuma URL de produto, o principal leva à vitrine Porcê na Webcontinental.
 * Marketplaces sem URL de produto apontam para a vitrine da loja (src/data/lojas).
 */
export function resolverCompra(p: Produto, pagina: string): CtaCompra {
  const marketplaces = p.marketplaces.map((m) => ({
    loja: getLoja(m.loja)?.nome ?? m.loja,
    slug: m.loja,
    urlProduto: m.url,
    url: m.url || getLoja(m.loja)?.url || '',
  }));

  let principal: LinkCompra;
  let resto = marketplaces;

  if (p.webcontinentalUrl) {
    principal = { loja: lojaDoGrupo.nome, url: p.webcontinentalUrl, rotulo: rotuloPrincipal(lojaDoGrupo.slug) };
  } else {
    const idx = marketplaces.findIndex((m) => m.urlProduto);
    if (idx >= 0) {
      const m = marketplaces[idx];
      principal = { loja: m.loja, url: m.url, rotulo: rotuloPrincipal(m.slug) };
      resto = marketplaces.filter((_, i) => i !== idx);
    } else {
      principal = { loja: lojaDoGrupo.nome, url: lojaDoGrupo.url, rotulo: rotuloPrincipal(lojaDoGrupo.slug) };
    }
  }

  return {
    principal: { ...principal, url: comUtm(principal.url, pagina) },
    tambem: resto
      .filter((m) => m.url)
      .map((m) => ({ loja: m.loja, url: comUtm(m.url, pagina), rotulo: `${m.loja} ↗` })),
  };
}
