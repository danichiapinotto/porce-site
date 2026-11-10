/** Configuração global do site. PUBLIC_SITE_ENV é lido no build. */
export const SITE_ENV: 'staging' | 'production' =
  import.meta.env.PUBLIC_SITE_ENV === 'production' ? 'production' : 'staging';
export const IS_PRODUCTION = SITE_ENV === 'production';

export const SITE_URL = 'https://www.porce.com.br';
export const SITE_NAME = 'Porcê';
export const DEFAULT_DESCRIPTION =
  'Uma marca pensada para tornar a sua rotina mais prática. Produtos que entregam design, qualidade e funcionalidade.';
export const DEFAULT_OG_IMAGE = '/img/marca/produto-ambientado.webp';

export const CONTATO = {
  email: 'criativo@porce.com.br',
  whatsappLabel: 'WhatsApp 0800 741 4040',
  whatsappUrl: 'https://wa.me/08007414040',
};

export const BLOG_LABEL = 'Blog';

/** Logo (branco sobre azul). Para trocar por SVG, coloque o arquivo em public/img/marca/ e altere aqui. */
export const LOGO = { src: '/img/marca/porce-logo.png', largura: 206, altura: 106 };
