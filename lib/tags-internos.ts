// ─────────────────────────────────────────────────────────────────────────────
// Tags INTERNOS de producto: marcan comportamiento, no colecciones. El dueño
// los captura en el admin junto a los tags de colección (libretas, stickers…),
// pero el sitio NO los muestra: ni carrusel en /productos ni página
// /productos/coleccion/<tag> (lib/colecciones.ts los ignora al agrupar).
//
// La MISMA lista la usa el feed de Meta (lib/feed/meta.ts) para sus
// exclusiones, así sitio y feed nunca se desfasan.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Saca el producto del feed de Meta (productos con personajes con licencia)
 * SIN sacarlo de la venta en el sitio.
 */
export const TAG_SIN_META = "sin-meta";

/**
 * Producto del inventario del admin (Papelería, Mercería…) que también se
 * vende en línea. El API público ya lo incluye en el catálogo y el checkout lo
 * acepta; aquí solo se oculta como colección.
 */
export const TAG_EN_LINEA = "en-linea";

export const TAGS_INTERNOS = [TAG_SIN_META, TAG_EN_LINEA];

/** Compara normalizado: "Sin-Meta " cuenta como sin-meta. */
export function esTagInterno(tag: string): boolean {
  return TAGS_INTERNOS.includes(tag.trim().toLowerCase());
}
