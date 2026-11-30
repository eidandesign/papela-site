// ─────────────────────────────────────────────────────────────────────────────
// Unidad de venta de un producto en la tienda en línea.
//
// Casi todo se vende por pieza. Lo que el admin vende POR METRO (papeles para
// envolver en rollo) llega del API público con `unidad: "metro"`: su `precio`
// es por metro y la cantidad del carrito son METROS ENTEROS (el + suma 1 m).
// Estas funciones son el único lugar donde se decide cómo se escribe.
// ─────────────────────────────────────────────────────────────────────────────

export type UnidadVenta = "metro" | null;

export function esPorMetro(unidad: UnidadVenta | undefined): boolean {
  return unidad === "metro";
}

/** Lo que va después del precio: "$40 MXN / m". Vacío para piezas. */
export function sufijoPrecio(unidad: UnidadVenta | undefined): string {
  return esPorMetro(unidad) ? " / m" : "";
}

/** Cantidad legible: "3 m" por metro, "3" por pieza. */
export function cantidadTexto(cantidad: number, unidad: UnidadVenta | undefined): string {
  return esPorMetro(unidad) ? `${cantidad} m` : String(cantidad);
}

/** Precio unitario en el resumen: "$40 el metro" / "$40 c/u". */
export function precioUnitarioTexto(precio: number, unidad: UnidadVenta | undefined): string {
  return `$${precio.toLocaleString()} ${esPorMetro(unidad) ? "el metro" : "c/u"}`;
}

/** Normaliza lo que manda el API (campo ausente en productos viejos = pieza). */
export function unidadDe(valor: unknown): UnidadVenta {
  return valor === "metro" ? "metro" : null;
}
