import "server-only";
// Compras para analítica (solo servidor): la misma lectura del pago de
// MercadoPago alimenta el `purchase` del navegador (páginas */pago/gracias)
// y el del webhook (GA4 Measurement Protocol). Ambos usan transaction_id =
// payment_id, así GA4 deduplica si llegan los dos.
//
// Env vars (Vercel, NO en el repo):
//   GA4_MEASUREMENT_ID  — "G-XXXXXXX" del flujo web de GA4
//   GA4_API_SECRET      — Admin → Flujos de datos → Secretos de la API del Measurement Protocol
import type { NextRequest } from "next/server";
import { MercadoPagoConfig, Payment } from "mercadopago";
import type { ItemCategory } from "@/lib/analitica";
import { parametrosCarritoMeta, type ParametrosCatalogoMeta } from "@/lib/analitica-meta";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logger";

export type DatosCompra = {
  transaction_id: string;
  value: number;
  currency: "MXN";
  item_name: string;
  item_category: ItemCategory;
};

/**
 * Purchase del navegador con los ids del catálogo de Meta: solo los pedidos de
 * tienda los traen (talleres y clases no están en el catálogo). OJO: el
 * `purchase` del webhook (enviarPurchaseServidor, GA4 Measurement Protocol)
 * sigue usando DatosCompra a secas — GA4 no entiende estos parámetros.
 */
export type DatosCompraMeta = DatosCompra & Partial<ParametrosCatalogoMeta>;

type PagoMP = Awaited<ReturnType<Payment["get"]>>;

/** Categoría según el prefijo de external_reference (taller:, tienda:, clase sin prefijo). */
export function categoriaDeReferencia(ref: string): ItemCategory {
  if (ref.startsWith("taller:")) return "taller";
  if (ref.startsWith("tienda:")) return "producto";
  return "clase";
}

export function datosCompra(pago: PagoMP): DatosCompra | null {
  if (!pago.id || pago.status !== "approved") return null;
  const items = (pago.additional_info?.items ?? []).filter((i) => i.id !== "envio-nacional");
  const primero = items[0]?.title ?? pago.description ?? "Compra";
  const item_name = items.length > 1 ? `${primero} y ${items.length - 1} más` : primero;
  return {
    transaction_id: String(pago.id),
    value: Number(pago.transaction_amount) || 0,
    currency: "MXN",
    item_name,
    item_category: categoriaDeReferencia(pago.external_reference ?? ""),
  };
}

/**
 * Para las páginas de gracias: MercadoPago agrega ?payment_id&status&external_reference
 * al back_url, pero esos parámetros los puede escribir cualquiera — el monto y
 * el estado se leen del pago real. `categoria` evita contar en /clases un pago de tienda.
 */
export async function compraAprobada(
  searchParams: Record<string, string | string[] | undefined>,
  categoria: ItemCategory,
): Promise<DatosCompraMeta | null> {
  const paymentId = typeof searchParams.payment_id === "string" ? searchParams.payment_id : null;
  if (!paymentId || !/^\d+$/.test(paymentId) || searchParams.status !== "approved") return null;
  try {
    const mp = new MercadoPagoConfig({ accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN! });
    const pago = await new Payment(mp).get({ id: paymentId });
    const datos = datosCompra(pago);
    if (!datos || datos.item_category !== categoria) return null;
    if (datos.item_category === "producto" && pago.external_reference) {
      const contenidos = await contenidosDelPedido(pago.external_reference);
      if (contenidos) return { ...datos, ...contenidos };
    }
    return datos;
  } catch (error) {
    logger.error("analitica: no se pudo leer el pago para purchase", { paymentId }, error);
    return null;
  }
}

/**
 * content_ids/contents del Purchase de tienda. El pago de MercadoPago trae los
 * items con id = uuid del PRODUCTO (así arma la preferencia el checkout), pero
 * el catálogo de Meta identifica cada variante por SU uuid — por eso se leen
 * los renglones guardados en `tienda_pedidos` (items jsonb con variacionId),
 * con la referencia que viene del pago verificado, no de la URL. Lectura con
 * service role (la tabla es "service only"); cualquier fallo → sin ids, el
 * Purchase sale igual.
 */
async function contenidosDelPedido(externalReference: string): Promise<ParametrosCatalogoMeta | null> {
  if (!externalReference.startsWith("tienda:")) return null;
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("tienda_pedidos")
      .select("items")
      .eq("external_reference", externalReference)
      .single();
    if (error || !Array.isArray(data?.items)) return null;
    const lineas = (data.items as Record<string, unknown>[]).flatMap((i) => {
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
    return lineas.length > 0 ? parametrosCarritoMeta(lineas) : null;
  } catch (error) {
    logger.error("analitica: no se pudieron leer los renglones del pedido para Purchase", { externalReference }, error);
    return null;
  }
}

/** client_id de GA4 a partir de la cookie `_ga` ("GA1.1.123456789.1700000000" → "123456789.1700000000"). */
export function gaClientId(req: NextRequest): string | null {
  const ga = req.cookies.get("_ga")?.value;
  const m = ga?.match(/^GA\d\.\d\.(\d+\.\d+)$/);
  return m ? m[1] : null;
}

/** Envía `purchase` por Measurement Protocol. Nunca lanza: un fallo solo se registra. */
export async function enviarPurchaseServidor(pago: PagoMP) {
  const measurementId = process.env.GA4_MEASUREMENT_ID;
  const apiSecret = process.env.GA4_API_SECRET;
  if (!measurementId || !apiSecret) return;
  try {
    const datos = datosCompra(pago);
    if (!datos) return;
    const meta = (pago.metadata ?? {}) as { ga_client_id?: string };
    // Sin la cookie (bloqueada, otro dispositivo) GA4 igual necesita un client_id:
    // uno derivado del pago cuenta el ingreso aunque no herede la atribución.
    const clientId = meta.ga_client_id || `${datos.transaction_id}.${Math.floor(Date.now() / 1000)}`;
    const res = await fetch(
      `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(measurementId)}&api_secret=${encodeURIComponent(apiSecret)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(3000),
        body: JSON.stringify({
          client_id: clientId,
          events: [
            {
              name: "purchase",
              params: {
                ...datos,
                items: [{ item_name: datos.item_name, item_category: datos.item_category, price: datos.value, quantity: 1 }],
              },
            },
          ],
        }),
      },
    );
    if (!res.ok) throw new Error(`GA4 MP HTTP ${res.status}`);
  } catch (error) {
    logger.error("analitica: purchase por Measurement Protocol falló", { paymentId: pago.id }, error);
  }
}
