// Con extensión .ts: tests/tienda-venta.test.ts corre este módulo con `node --test`.
import { TAG_EN_LINEA } from "./tags-internos.ts";
import type { UnidadVenta } from "./unidad.ts";

// ─────────────────────────────────────────────────────────────────────────────
// Reglas del checkout de la tienda en línea que dependen de cómo se vende un
// producto. Se leen de la fila de `productos` (service role), nunca de lo que
// manda el navegador.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Filtro de PostgREST (para `.or()`) de lo que se vende en línea: los productos
 * con el tag interno `en-linea`, de cualquier categoría (dic-2026; antes la
 * categoría Tienda salía siempre). Misma regla que el API público del admin
 * (lib/en-linea.ts) y la policy anónima de `productos`.
 */
export const FILTRO_VENTA_EN_LINEA = `tags.cs.{${TAG_EN_LINEA}}`;

export interface ProductoVenta {
  stock: number | null;
  atributos: { unidad_venta?: string | null; metros_disponibles?: number | string | null } | null;
}

export function unidadVenta(p: ProductoVenta): UnidadVenta {
  return p.atributos?.unidad_venta === "metro" ? "metro" : null;
}

/**
 * Lo que se puede vender en línea. Por metro: los metros ENTEROS que quedan
 * (en línea no se venden fracciones; `stock` es un espejo redondeado).
 */
export function existenciasEnLinea(p: ProductoVenta): number {
  if (unidadVenta(p) === "metro") {
    const metros = Number(p.atributos?.metros_disponibles ?? 0);
    return Number.isFinite(metros) ? Math.max(0, Math.floor(metros)) : 0;
  }
  return Math.max(0, Number(p.stock) || 0);
}

/** Título del renglón en MercadoPago: "Papel Cuy (por metro)" × 3. */
export function tituloEnPago(nombre: string, unidad: UnidadVenta): string {
  return unidad === "metro" ? `${nombre} (por metro)` : nombre;
}
