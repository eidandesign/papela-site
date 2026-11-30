import { createPublicClient } from "./supabase/public";
import type { UnidadVenta } from "./unidad";
import { logger } from "./logger";

/**
 * Variación de un producto, tal como la expone la API pública del admin.
 * Cada variación trae sus valores ya resueltos (override o heredados del producto).
 */
export type Variacion = {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
  imagen_url: string | null;
  color: string | null;
  tamano: string | null;
  /** Modelo o diseño ("Reno", "Calcetas"): se elige con fotos (lib/opciones.ts). */
  estilo?: string | null;
  material?: string | null;
  tipo_papel?: string | null;
  gramaje?: string | null;
};

export type Producto = {
  id: string;
  nombre: string;
  /** Slug legible para URLs (/productos/libreta-flores). Generado por trigger en la DB. */
  slug?: string | null;
  precio: number;
  imagen_url: string | null;
  categoria: string | null;
  descripcion: string | null;
  stock: number;
  color: string | null;
  medida: string | null;
  // ── Campos extra de la API pública (opcionales: las queries directas a
  //    Supabase no los traen) ───────────────────────────────────────────────
  variaciones?: Variacion[] | null;
  imagenes?: string[];
  precio_min?: number;
  precio_max?: number;
  /** "metro": `precio` es por metro y se compra en metros enteros (lib/unidad.ts). */
  unidad?: UnidadVenta;
};

export async function getProductos(categoria?: string, limit?: number): Promise<Producto[]> {
  const supabase = createPublicClient();

  let query = supabase
    .from("productos")
    .select("id, nombre, slug, precio, imagen_url, categoria, descripcion, stock, color, medida")
    .gt("stock", 0)
    .order("created_at", { ascending: false });

  if (categoria) {
    query = query.eq("categoria", categoria);
  }

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) {
    logger.error("Error fetching productos", { categoria, limit }, error);
    return [];
  }

  return data ?? [];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Busca un producto por slug o, si el parámetro es un UUID, por id.
 * Las URLs viejas /productos/<uuid> siguen resolviendo (la página redirige al slug).
 */
export async function getProductoBySlugOrId(param: string): Promise<Producto | null> {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("productos")
    .select("id, nombre, slug, precio, imagen_url, categoria, descripcion, stock, color, medida")
    .eq(UUID_RE.test(param) ? "id" : "slug", param)
    .single();

  if (error) return null;
  return data;
}
