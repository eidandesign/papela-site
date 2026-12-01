// ─────────────────────────────────────────────────────────────────────────────
// content_ids del Meta Pixel ligados al catálogo de Meta (/feed/meta.csv).
//
// Mismas reglas de identidad que lib/feed/catalogo.ts, para que el Pixel y el
// feed hablen de los MISMOS ids:
//  - producto simple → su fila del catálogo tiene id = uuid del producto;
//  - producto con variantes → cada variante es una fila con id = uuid de la
//    variante, y el uuid del producto es su item_group_id.
// Por eso la ficha de un producto con variantes manda ViewContent con el uuid
// del producto y content_type "product_group" (Meta lo empata por
// item_group_id), y cada renglón del carrito manda el uuid de la VARIANTE
// cuando la hay (esa es la fila del catálogo), si no el del producto.
//
// Un producto con tag `sin-meta` no está en el catálogo: su id viaja igual y
// Meta simplemente no lo empata — no es un error ni hay que filtrarlo.
//
// Funciones PURAS y sin imports: corren igual en navegador, servidor y en los
// tests con `node --test` (tests/analitica-meta.test.ts).
// ─────────────────────────────────────────────────────────────────────────────

/** Un renglón de `contents`, como lo espera el Pixel. */
export type ContenidoMeta = { id: string; quantity: number; item_price: number };

/** Parámetros de catálogo que se agregan a un evento del Pixel. */
export type ParametrosCatalogoMeta = {
  content_ids: string[];
  content_type: "product" | "product_group";
  contents?: ContenidoMeta[];
  num_items?: number;
};

/** ViewContent de la ficha de un producto. */
export function parametrosProductoMeta(p: {
  id: string;
  nombre: string;
  precio: number;
  tieneVariantes: boolean;
}): ParametrosCatalogoMeta & { content_name: string; value: number; currency: "MXN" } {
  return {
    content_ids: [p.id],
    content_type: p.tieneVariantes ? "product_group" : "product",
    content_name: p.nombre,
    value: p.precio,
    currency: "MXN",
  };
}

/** Un renglón del carrito (o del pedido guardado) para armar `contents`. */
export interface LineaCarritoMeta {
  productoId: string;
  variacionId?: string | null;
  /** Precio unitario del renglón. */
  precio: number;
  cantidad: number;
}

/**
 * InitiateCheckout / Purchase: `contents` con el id de cada renglón tal como
 * está en el catálogo (uuid de la variante si el renglón es una variante).
 * `num_items` = unidades totales. El `value` no se calcula aquí: viene del
 * servidor (total autoritativo, con envío).
 */
/**
 * Renglones guardados en `tienda_pedidos.items` (jsonb, sin garantía de forma)
 * → líneas para parametrosCarritoMeta. Un renglón sin productoId, con cantidad
 * no entera (< 1) o sin precio numérico se descarta en silencio.
 */
export function lineasDePedido(items: unknown): LineaCarritoMeta[] {
  if (!Array.isArray(items)) return [];
  return (items as Record<string, unknown>[]).flatMap((i) => {
    const cantidad = Number(i?.cantidad);
    const precio = Number(i?.precio_unitario);
    if (typeof i?.productoId !== "string" || !Number.isInteger(cantidad) || cantidad < 1 || !Number.isFinite(precio)) {
      return [];
    }
    return [{
      productoId: i.productoId,
      variacionId: typeof i.variacionId === "string" ? i.variacionId : null,
      cantidad,
      precio,
    }];
  });
}

export function parametrosCarritoMeta(lineas: LineaCarritoMeta[]): ParametrosCatalogoMeta {
  const contents = lineas.map((l) => ({
    id: l.variacionId || l.productoId,
    quantity: l.cantidad,
    item_price: l.precio,
  }));
  return {
    content_ids: [...new Set(contents.map((c) => c.id))],
    content_type: "product",
    contents,
    num_items: contents.reduce((acc, c) => acc + c.quantity, 0),
  };
}

/**
 * AddToCart de UN toque al botón de agregar: el renglón del catálogo que entra
 * al carrito (uuid de la variante si la hay, si no el del producto). Cada toque
 * agrega 1 unidad (o 1 metro en los productos por metro), así que `value` es
 * el precio unitario. El tope de stock lo revisa el botón ANTES de llamar:
 * un toque que no agrega nada no manda evento.
 */
export function parametrosAgregarMeta(p: {
  productoId: string;
  variacionId?: string | null;
  nombre: string;
  precio: number;
}): ParametrosCatalogoMeta & { content_name: string; value: number; currency: "MXN" } {
  const id = p.variacionId || p.productoId;
  return {
    content_ids: [id],
    content_type: "product",
    contents: [{ id, quantity: 1, item_price: p.precio }],
    content_name: p.nombre,
    value: p.precio,
    currency: "MXN",
  };
}
