"use client";

import { useEffect } from "react";
import { pixelDeEvento, pushDataLayer, type EventosSitio } from "@/lib/analitica";

// Respaldo si sessionStorage no está disponible (modo privado estricto).
const enviados = new Set<string>();

function yaEnviado(clave: string): boolean {
  try {
    if (sessionStorage.getItem(clave)) return true;
  } catch {
    // sin sessionStorage: decide el Set en memoria
  }
  return enviados.has(clave);
}

function marcaEnviado(clave: string) {
  enviados.add(clave);
  try {
    sessionStorage.setItem(clave, "1");
  } catch {
    // idem
  }
}

/**
 * Manda `purchase` UNA vez por pago: recargar la página de gracias o volver
 * con "atrás" no lo repite (sessionStorage por payment_id). Los datos llegan
 * ya validados por el servidor contra el pago real de MercadoPago.
 *
 * GA4 (dataLayer) y el Pixel llevan marca APARTE: el snippet del Pixel carga
 * afterInteractive y puede llegar después de este efecto, así que el lado
 * Pixel se reintenta hasta ~10 s y se marca SOLO cuando el envío sí salió —
 * antes se marcaba antes de enviar y esa compra se perdía en Meta sin
 * reintento. El eventID = transaction_id sigue yendo en cada envío.
 */
export default function PurchaseTracker({ compra }: { compra: EventosSitio["purchase"] }) {
  useEffect(() => {
    const claveGa = `pa_purchase_${compra.transaction_id}`;
    const clavePixel = `pa_purchase_px_${compra.transaction_id}`;

    // GA4/dataLayer: una vez, marcado al empujarse (GTM procesa su cola solo).
    if (!yaEnviado(claveGa)) {
      marcaEnviado(claveGa);
      pushDataLayer("purchase", { ...compra });
    }

    // Pixel: reintenta mientras fbq no cargue (adblock = nunca, y se rinde).
    const manda = () => {
      if (yaEnviado(clavePixel)) return true;
      if (!pixelDeEvento("purchase", compra)) return false;
      marcaEnviado(clavePixel);
      return true;
    };
    if (manda()) return;
    let intentos = 0;
    const timer = setInterval(() => {
      if (manda() || ++intentos >= 20) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [compra]);

  return null;
}
