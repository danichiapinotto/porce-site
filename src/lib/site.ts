/** Configuração global do site. Variáveis PUBLIC_* são lidas no build. */
const env = import.meta.env;

export const SITE_ENV: 'staging' | 'production' = env.PUBLIC_SITE_ENV === 'production' ? 'production' : 'staging';
export const IS_PRODUCTION = SITE_ENV === 'production';

export const SITE_URL = 'https://www.porce.com.br';
export const SITE_NAME = 'Porcê';
export const DEFAULT_TITLE = 'Porcê | Louças e metais para banheiro e cozinha';
export const DEFAULT_DESCRIPTION =
  'Louças e metais para banheiro e cozinha da Porcê, marca do Grupo Webcontinental. Torneiras, cubas e vasos sanitários com design, funcionalidade e praticidade.';
export const DEFAULT_OG_IMAGE = '/img/marca/og-porce.png';

export const LOGO = { src: '/img/marca/porce-logotipo-branco.svg', largura: 1314, altura: 560 };

export const CONTATO = {
  email: 'criativo@porce.com.br',
  telefone: '0800 741 4040',
  // Texto e link como na referência aprovada. Atenção: o wa.me pede número com DDI; 0800 não tem WhatsApp.
  telefoneUrl: 'https://wa.me/08007414040',
};
export const SOCIAL = { instagram: 'https://www.instagram.com/porce.oficial/' };

/** Vitrine da marca na Webcontinental (busca por "porcê"). */
export const VITRINE_WC =
  'https://www.webcontinental.com.br/porce/porc%C3%AA?_q=porc%C3%AA&fuzzy=0&initialMap=ft&initialQuery=porc%C3%AA&map=brand%2Cft&operator=and';

/** Base dos arquivos para arquitetos (futuro bucket S3). Vazio = botões "em breve". */
export const DOCS_BASE_URL = (env.PUBLIC_DOCS_BASE_URL || '').replace(/\/$/, '');

/** IDs de rastreamento. Sem ID, a tag correspondente não é carregada. */
export const TAGS = {
  ga4: env.PUBLIC_GA4_ID || '',
  metaPixel: env.PUBLIC_META_PIXEL_ID || '',
  gads: env.PUBLIC_GADS_ID || '',
  gadsLabels: {
    comprar: env.PUBLIC_GADS_LABEL_COMPRAR || '',
    lead: env.PUBLIC_GADS_LABEL_LEAD || '',
    newsletter: env.PUBLIC_GADS_LABEL_NEWSLETTER || '',
  },
  gadsEnhanced: (env.PUBLIC_GADS_ENHANCED ?? 'true') !== 'false',
  /** Endpoint da API de Conversões (mesmo domínio; o host repassa ao sistema de rastreamento da Porcê). */
  endpointEventos: env.PUBLIC_EVENTOS_ENDPOINT || '/api/eventos',
};

/** Metatags de verificação (Search Console e Meta). */
export const VERIFICACAO = {
  google: env.PUBLIC_GOOGLE_SITE_VERIFICATION || '',
  meta: env.PUBLIC_META_DOMAIN_VERIFICATION || '',
};
