"use client";

import { useEffect, useRef } from "react";
import { pixelTrack } from "@/lib/analitica";
import { parametrosProductoMeta } from "@/lib/analitica-meta";

/**
 * ViewContent del Meta Pixel en la ficha de producto, con los ids del catálogo
 * (lib/analitica-meta.ts): uuid del producto, content_type "product_group"
 * cuando tiene variantes. UNA vez por vista: el ref recuerda el último id
 * enviado, así StrictMode (efecto doble sobre la misma instancia) no lo repite
 * y una navegación a otra ficha sí lo vuelve a mandar.
 *
 * El snippet del Pixel carga afterInteractive y puede llegar DESPUÉS de este
 * efecto: si fbq aún no existe se reintenta un rato en vez de perder el evento
 * (es la señal principal de los anuncios de catálogo).
 */
export default function ViewContentTracker({
  id,
  nombre,
  precio,
  tieneVariantes,
}: {
  id: string;
  nombre: string;
  precio: number;
  tieneVariantes: boolean;
}) {
  const enviado = useRef<string | null>(null);

  useEffect(() => {
    const datos = parametrosProductoMeta({ id, nombre, precio, tieneVariantes });
    // Se marca enviado SOLO al mandarse de verdad: así el relanzamiento del
    // efecto en StrictMode no pierde el reintento ni duplica el evento.
    const manda = () => {
      if (enviado.current === id) return true;
      if (!pixelTrack("ViewContent", datos)) return false;
      enviado.current = id;
      return true;
    };
    if (manda()) return;

    // fbq todavía no carga: reintenta hasta ~10 s y ríndete en silencio
    // (adblock o sin consentimiento — igual que el resto de la analítica).
    let intentos = 0;
    const timer = setInterval(() => {
      if (manda() || ++intentos >= 20) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [id, nombre, precio, tieneVariantes]);

  return null;
}
