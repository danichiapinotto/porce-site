/**
 * Imagens responsivas: as variantes (webp/avif em várias larguras) e as dimensões
 * são geradas por scripts/imagens.mjs em src/generated/imagens.json.
 */
import mapaGerado from '../generated/imagens.json';

const mapa = mapaGerado as Record<string, { w: number; h: number; v: number[] }>;

export interface ImgInfo {
  src: string;
  width?: number;
  height?: number;
  webp: string;
  avif: string;
}

const base = (src: string) => src.replace(/\.(webp|jpe?g|png)$/i, '');

/** Atributos para <picture>: srcset em webp e avif, mais as dimensões originais. */
export function imagem(src: string): ImgInfo {
  const m = mapa[src];
  if (!src || !m) return { src, webp: '', avif: '' };
  const conj = (fmt: string) => m.v.map((w) => `${base(src)}@${w}.${fmt} ${w}w`).join(', ');
  return { src, width: m.w, height: m.h, webp: conj('webp'), avif: conj('avif') };
}
