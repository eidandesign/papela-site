"use client";

import { useEffect, useRef } from "react";
import { pixelTrack } from "@/lib/analitica";
import { parametrosProductoMeta } from "@/lib/analitica-meta";

/**
 * ViewContent del Meta Pixel con los ids del catálogo (lib/analitica-meta.ts).
 * Compartido por la ficha (/productos/[slug], siempre visible) y el
 * ProductDrawer (`producto` = null mientras está cerrado).
 *
 * UNA vez por vista/apertura: el ref recuerda el último id enviado, así
 * StrictMode (efecto doble sobre la misma instancia) no lo repite; pasar null
 * (drawer cerrado) lo limpia, y la siguiente apertura vuelve a contar. Se
 * marca enviado SOLO al mandarse de verdad, para que el relanzamiento del
 * efecto no pierda el reintento ni duplique el evento.
 *
 * El snippet del Pixel carga afterInteractive y puede llegar DESPUÉS de este
 * efecto: si fbq aún no existe se reintenta hasta ~10 s y se rinde en silencio
 * (adblock o sin consentimiento — igual que el resto de la analítica).
 */
export default function useViewContent(
  producto: { id: string; nombre: string; precio: number; tieneVariantes: boolean } | null,
) {
  const enviado = useRef<string | null>(null);
  const id = producto?.id ?? null;
  const nombre = producto?.nombre ?? "";
  const precio = producto?.precio ?? 0;
  const tieneVariantes = producto?.tieneVariantes ?? false;

  useEffect(() => {
    if (!id) {
      enviado.current = null;
      return;
    }
    const datos = parametrosProductoMeta({ id, nombre, precio, tieneVariantes });
    const manda = () => {
      if (enviado.current === id) return true;
      if (!pixelTrack("ViewContent", datos)) return false;
      enviado.current = id;
      return true;
    };
    if (manda()) return;

    let intentos = 0;
    const timer = setInterval(() => {
      if (manda() || ++intentos >= 20) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [id, nombre, precio, tieneVariantes]);
}
