// ─────────────────────────────────────────────────────────────────────────────
// Ocasiones de un producto (Navidad, Cumpleaños, Amor…).
//
// Viajan en `tags` con el prefijo `ocasion:` ("ocasion:navidad"). No son
// colecciones: lib/colecciones.ts las ignora al agrupar y el feed de Meta no
// las usa como product_type. Sirven para filtrar DENTRO de una colección
// (FiltroOcasiones en /productos/coleccion/<tag>). El admin las asigna con el
// campo "Ocasiones" del editor de productos (misma lista en su lib/ocasiones.ts).
// ─────────────────────────────────────────────────────────────────────────────

export const PREFIJO_OCASION = "ocasion:";

/** Ocasiones conocidas, en el orden en que se muestran. */
export const OCASIONES: { slug: string; label: string }[] = [
  { slug: "navidad", label: "Navidad" },
  { slug: "cumpleanos", label: "Cumpleaños" },
  { slug: "amor", label: "Amor" },
  { slug: "infantil", label: "Infantil" },
  { slug: "bebe", label: "Bebé" },
  { slug: "graduacion", label: "Graduación" },
  { slug: "toda-ocasion", label: "Toda ocasión" },
];

export function esTagOcasion(tag: string): boolean {
  return tag.trim().toLowerCase().startsWith(PREFIJO_OCASION);
}

/** Slugs de ocasión de un producto, sin repetir ("ocasion:Navidad " → "navidad"). */
export function ocasionesDe(tags: readonly string[] | null | undefined): string[] {
  const out: string[] = [];
  for (const t of tags ?? []) {
    if (!esTagOcasion(t)) continue;
    const slug = t.trim().toLowerCase().slice(PREFIJO_OCASION.length).trim();
    if (slug && !out.includes(slug)) out.push(slug);
  }
  return out;
}

export function etiquetaOcasion(slug: string): string {
  const conocida = OCASIONES.find((o) => o.slug === slug);
  if (conocida) return conocida.label;
  const t = slug.replace(/-/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * Ocasiones presentes en una lista de productos con cuántos lleva cada una:
 * primero las conocidas en su orden, luego las demás alfabéticamente.
 */
export function ocasionesPresentes(
  productos: readonly { tags?: string[] | null }[],
): { slug: string; label: string; total: number }[] {
  const cuenta = new Map<string, number>();
  for (const p of productos) for (const o of ocasionesDe(p.tags)) cuenta.set(o, (cuenta.get(o) ?? 0) + 1);
  const orden = (s: string) => {
    const i = OCASIONES.findIndex((o) => o.slug === s);
    return i === -1 ? OCASIONES.length : i;
  };
  return [...cuenta.entries()]
    .sort(([a], [b]) => orden(a) - orden(b) || a.localeCompare(b))
    .map(([slug, total]) => ({ slug, label: etiquetaOcasion(slug), total }));
}
