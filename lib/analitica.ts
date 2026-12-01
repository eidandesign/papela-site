// Analítica del sitio: un solo punto para mandar eventos a GTM (dataLayer)
// y replicar los de conversión al Meta Pixel (fbq). Ambos se cargan en
// app/layout.tsx. Todo va con guardas: si GTM o el Pixel están bloqueados
// (adblock, sin consentimiento, SSR), track() no hace nada y el sitio sigue igual.
//
// En GTM una sola etiqueta "GA4 Event" con el nombre {{Event}} cubre todos:
//   activador ^(pa_|dopa_).*|^(select_item|begin_checkout|generate_lead|purchase)$

import { parametrosAgregarMeta, type ParametrosCatalogoMeta } from "./analitica-meta";

export type ItemCategory = "clase" | "taller" | "producto";

type Moneda = { value: number; currency: "MXN" };

// content_ids/contents del catálogo de Meta (lib/analitica-meta.ts). Opcionales:
// solo los pedidos de tienda los traen; talleres y clases no están en el catálogo.
type Catalogo = Partial<ParametrosCatalogoMeta>;

/** Eventos del sitio y sus parámetros (los `dopa_*` del juego van aparte, ver eventoDopa). */
export type EventosSitio = {
  pa_click_whatsapp: { ubicacion: string; item_name?: string };
  pa_click_instagram: { ubicacion: string };
  pa_click_tiktok: { ubicacion: string };
  pa_click_telefono: { ubicacion: string };
  pa_click_como_llegar: { ubicacion: string };
  select_item: { item_name: string; item_category: ItemCategory };
  begin_checkout: { item_name: string; item_category: ItemCategory } & Moneda & Catalogo;
  generate_lead: { tipo: "cotizacion" | "personalizacion" | "club" | "creadores" | "partners"; item_name?: string };
  purchase: { transaction_id: string; item_name: string; item_category: ItemCategory } & Moneda & Catalogo;
};

export type EventoSitio = keyof EventosSitio;

/** Equivalencias con los eventos estándar del Meta Pixel. */
const PIXEL: Partial<Record<EventoSitio, string>> = {
  begin_checkout: "InitiateCheckout",
  purchase: "Purchase",
  generate_lead: "Lead",
  pa_click_whatsapp: "Contact",
};

type Ventana = Window & {
  dataLayer?: Record<string, unknown>[];
  fbq?: (accion: "track", evento: string, datos?: Record<string, unknown>, opciones?: { eventID?: string }) => void;
};

/** Empuja un evento crudo al dataLayer (sin réplica al Pixel). */
export function pushDataLayer(evento: string, datos?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  try {
    const w = window as Ventana;
    // Mismo patrón que el snippet de GTM: si aún no carga, el push queda en
    // cola y GTM lo procesa al llegar.
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ event: evento, ...datos });
  } catch {
    // La analítica nunca debe romper la página.
  }
}

export function track<E extends EventoSitio>(evento: E, datos: EventosSitio[E]) {
  pushDataLayer(evento, datos as Record<string, unknown>);
  pixelDeEvento(evento, datos);
}

/**
 * Réplica de un evento del sitio al Pixel, SIN pasar por el dataLayer.
 * Devuelve false SOLO cuando fbq aún no carga (el snippet es afterInteractive
 * y puede llegar después de un efecto): el llamador puede reintentar sin
 * duplicar el lado GA4. Cualquier otro caso cuenta como atendido.
 */
export function pixelDeEvento<E extends EventoSitio>(evento: E, datos: EventosSitio[E]): boolean {
  const pixel = PIXEL[evento];
  if (!pixel || typeof window === "undefined") return true;
  try {
    const w = window as Ventana;
    if (typeof w.fbq !== "function") return false;
    const d = datos as Record<string, unknown>;
    const params: Record<string, unknown> = {};
    if (typeof d.value === "number") params.value = d.value;
    if (d.currency) params.currency = d.currency;
    if (d.item_name) params.content_name = d.item_name;
    if (d.item_category) params.content_category = d.item_category;
    if (d.ubicacion) params.ubicacion = d.ubicacion;
    if (d.tipo) params.content_category = d.tipo;
    // Ids del catálogo de Meta (solo tienda): ligan el evento a las filas
    // de /feed/meta.csv para anuncios dinámicos y medición del catálogo.
    if (Array.isArray(d.content_ids) && d.content_ids.length > 0) {
      params.content_ids = d.content_ids;
      params.content_type = d.content_type ?? "product";
    }
    if (Array.isArray(d.contents) && d.contents.length > 0) params.contents = d.contents;
    if (typeof d.num_items === "number") params.num_items = d.num_items;
    // eventID = transaction_id: si algún día se manda Purchase por la
    // Conversions API, Meta deduplica con este id.
    if (typeof d.transaction_id === "string") w.fbq("track", pixel, params, { eventID: d.transaction_id });
    else w.fbq("track", pixel, params);
  } catch {
    // idem
  }
  return true;
}

/**
 * Evento del Pixel que no tiene equivalente en GA4 (p. ej. ViewContent).
 * Devuelve false SOLO cuando fbq aún no carga (el llamador puede reintentar);
 * cualquier otro caso cuenta como atendido para no reintentar en vano.
 */
export function pixelTrack(evento: string, datos?: Record<string, unknown>): boolean {
  if (typeof window === "undefined") return true;
  try {
    const w = window as Ventana;
    if (typeof w.fbq !== "function") return false;
    w.fbq("track", evento, datos);
  } catch {
    // La analítica nunca debe romper la página.
  }
  return true;
}

/**
 * AddToCart del Pixel con el id del catálogo (lib/analitica-meta.ts). Lo llaman
 * los botones de agregar SOLO cuando el toque sí agregó algo. Si fbq aún no
 * carga se pierde ese toque: no se reintenta para no mandarlo tarde o doble.
 */
export function pixelAgregarAlCarrito(item: {
  productoId: string;
  variacionId?: string | null;
  nombre: string;
  precio: number;
}) {
  pixelTrack("AddToCart", parametrosAgregarMeta(item));
}

/**
 * begin_checkout + redirección a MercadoPago. Espera un instante antes de
 * salir para que GTM y el Pixel alcancen a mandar el hit (navegar en el mismo
 * tick puede cancelarlo); `analitica` viene del servidor (precio autoritativo),
 * salvo los parámetros de catálogo (content_ids…), que arma el llamador con
 * `parametrosCarritoMeta` a partir de su carrito.
 */
export function irACheckout(
  url: string,
  item_category: ItemCategory,
  analitica?: { item_name: string; value: number } & Partial<ParametrosCatalogoMeta>,
) {
  if (analitica) track("begin_checkout", { ...analitica, item_category, currency: "MXN" });
  setTimeout(() => window.location.assign(url), analitica ? 250 : 0);
}
