// ─────────────────────────────────────────────────────────────────────────────
// Fotos para terceros (catálogo de Instagram/Facebook, vistas previas de
// links, datos estructurados y MercadoPago).
//
// Desde dic-2026 el admin sube las fotos de catálogo en WebP, con una copia
// JPEG GEMELA del mismo nombre (lib/imagen-formato.ts del admin). El sitio
// muestra el WebP; a los terceros, que no siempre aceptan WebP, se les manda
// la gemela. Solo aplica a los nombres que genera el admin
// (`<ms>-<azar>.webp`, con prefijo sellos/, clases/ o partners/): un WebP subido de otra
// forma no tiene gemela y se manda tal cual.
// ─────────────────────────────────────────────────────────────────────────────

const WEBP_CON_GEMELA =
  /\/storage\/v1\/object\/public\/producto-imagenes\/(?:(?:sellos|clases|partners)\/)?\d{13}-[a-z0-9]+\.webp$/i;

export function jpegParaTerceros(url: string): string;
export function jpegParaTerceros(url: string | null | undefined): string | null;
export function jpegParaTerceros(url: string | null | undefined): string | null {
  if (!url) return null;
  return WEBP_CON_GEMELA.test(url) ? url.replace(/\.webp$/i, ".jpg") : url;
}
