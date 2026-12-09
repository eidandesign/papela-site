/**
 * Datos estructurados (schema.org) de la ficha /productos/<slug> que Google
 * lee para mostrar el producto en la Búsqueda y en Shopping. Puro y probado
 * (tests/producto-jsonld.test.ts).
 *
 * Reseñas y estrellas (aggregateRating / review) NO van a propósito: Papela no
 * tiene reseñas de producto en el sitio, y Google castiga las inventadas o las
 * de la ficha de Maps puestas en un producto. Search Console las marca como
 * sugerencia leve; se agregan el día que existan reseñas reales en la página.
 */

const MARCA_PAPELA = "Papela Atelier";

/** Política de cambios y devoluciones: la misma de /terminos ("Cambios y devoluciones"). */
export const DIAS_DEVOLUCION = 5;

/**
 * Marca del producto: la del Papela Partner que lo hizo, si no la capturada en
 * el inventario (MUJI, Pentel…) y, si no hay, Papela Atelier. Sin datos del API
 * público (producto agotado o API caída) no se sabe quién lo hizo: se omite en
 * vez de atribuirle a Papela una pieza ajena.
 */
export function marcaDeProducto(
  publico: { partner?: { marca?: string | null } | null; marca?: string | null } | null,
): string | undefined {
  if (!publico) return undefined;
  const partner = publico.partner?.marca?.trim();
  if (partner) return partner;
  const marca = publico.marca?.trim();
  return marca || MARCA_PAPELA;
}

/** Envío y devoluciones de la oferta: los mismos de /terminos y del checkout. */
export function envioYDevoluciones(costoEnvio: number) {
  return {
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: costoEnvio, currency: "MXN" },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "MX" },
    },
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "MX",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: DIAS_DEVOLUCION,
    },
  };
}
