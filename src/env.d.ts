/// <reference types="astro/client" />
interface ImportMetaEnv {
  readonly PUBLIC_SITE_ENV?: 'staging' | 'production';
  readonly PUBLIC_DOCS_BASE_URL?: string;
  readonly PUBLIC_GA4_ID?: string;
  readonly PUBLIC_META_PIXEL_ID?: string;
  readonly PUBLIC_GADS_ID?: string;
  readonly PUBLIC_GADS_LABEL_COMPRAR?: string;
  readonly PUBLIC_GADS_LABEL_LEAD?: string;
  readonly PUBLIC_GADS_LABEL_NEWSLETTER?: string;
  readonly PUBLIC_GADS_ENHANCED?: string;
  readonly PUBLIC_EVENTOS_ENDPOINT?: string;
  readonly PUBLIC_GOOGLE_SITE_VERIFICATION?: string;
  readonly PUBLIC_META_DOMAIN_VERIFICATION?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
