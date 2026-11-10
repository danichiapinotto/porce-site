/// <reference types="astro/client" />
interface ImportMetaEnv {
  readonly PUBLIC_SITE_ENV?: 'staging' | 'production';
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
