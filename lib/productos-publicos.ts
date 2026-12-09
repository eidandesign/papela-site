import type { Producto, Variacion } from "./productos";
import { unidadDe } from "./unidad";

// ADMIN_API_URL solo para probar en local contra un admin de desarrollo.
const ADMIN_API = process.env.ADMIN_API_URL || "https://admin.papela-atelier.com/api/public/productos";

// La API pública del admin devuelve lo que se muestra en la tienda en línea
// (productos con el tag interno `en-linea`, de cualquier categoría) con su array de
// `tags` (la colección). Por metro: `unidad: "metro"` y `stock` en metros enteros.
/** Papela Partners: la marca que hizo la pieza (solo datos de vitrina). */
export type PartnerPublico = {
  marca: string;
  /** Su colección: /productos/coleccion/<slug>. */
  slug: string | null;
  logo_url: string | null;
  /** Imagen de fondo del encabezado de su tienda (opcional). */
  portada_url?: string | null;
  descripcion: string | null;
  instagram: string | null;
};

export type ProductoPublico = Producto & {
  tags?: string[];
  partner?: PartnerPublico | null;
  /** Marca capturada en el inventario (MUJI, Pentel…); null si no tiene. */
  marca?: string | null;
};

// Shape crudo que devuelve la API pública del admin.
interface ProductoApi {
  id: string;
  nombre: string;
  slug?: string | null;
  descripcion: string | null;
  precio: number;
  precio_min?: number;
  precio_max?: number;
  stock: number;
  imagen_url: string | null;
  imagenes?: string[];
  tags?: string[];
  tamano?: string | null;
  unidad?: string | null;
  variaciones?: (Variacion & { stock: number })[] | null;
  partner?: PartnerPublico | null;
  marca?: string | null;
}

/**
 * Normaliza un producto de la API y aplica la regla de stock:
 * - Solo se conservan las variaciones con stock >= 1.
 * - El producto se descarta luego (en el filtro) si no queda nada disponible.
 */
function normalizar(p: ProductoApi): ProductoPublico {
  const variaciones = (p.variaciones ?? []).filter((v) => (v.stock ?? 0) > 0);
  return {
    id: p.id,
    nombre: p.nombre,
    // null mientras el admin no exponga el campo (requiere deploy del admin);
    // quien lo consuma cae al id como respaldo.
    slug: p.slug ?? null,
    precio: p.precio,
    imagen_url: p.imagen_url,
    categoria: "Tienda",
    descripcion: p.descripcion,
    stock: p.stock,
    color: null,
    medida: p.tamano ?? null,
    variaciones: variaciones.length > 0 ? variaciones : null,
    imagenes: p.imagenes,
    precio_min: p.precio_min,
    precio_max: p.precio_max,
    tags: p.tags,
    unidad: unidadDe(p.unidad),
    partner: p.partner ?? null,
    marca: p.marca ?? null,
  };
}

/**
 * Un producto es comprable si tiene stock >= 1. Si tiene variaciones, debe
 * quedar al menos una variación disponible tras filtrar por stock.
 */
function disponible(p: ProductoPublico): boolean {
  // Con variaciones: ya vienen filtradas a stock >= 1, basta que quede alguna.
  if (p.variaciones && p.variaciones.length > 0) return true;
  // Sin variaciones: depende del stock agregado del producto.
  return p.stock > 0;
}

function mapProductos(raw: unknown): ProductoPublico[] {
  const arr = Array.isArray(raw) ? (raw as ProductoApi[]) : [];
  return arr.map(normalizar).filter(disponible);
}

export async function getProductosPorColeccion(coleccion: string): Promise<Producto[]> {
  try {
    const res = await fetch(`${ADMIN_API}?coleccion=${coleccion}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return mapProductos(data.productos);
  } catch {
    return [];
  }
}

// Todos los productos del catálogo público (sin filtrar por colección).
export async function getProductosPublicos(): Promise<ProductoPublico[]> {
  try {
    const res = await fetch(ADMIN_API, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const data = await res.json();
    return mapProductos(data.productos);
  } catch {
    return [];
  }
}

/**
 * Un producto tal como lo vende la tienda en línea (unidad y existencias del
 * API público), o null si no se vende en línea o está agotado. La ficha
 * /productos/<slug> lo usa porque su consulta directa a Supabase no ve los
 * atributos (ahí vive la unidad, junto al costo).
 */
export async function getProductoPublico(id: string): Promise<ProductoPublico | null> {
  const productos = await getProductosPublicos();
  return productos.find((p) => p.id === id) ?? null;
}
