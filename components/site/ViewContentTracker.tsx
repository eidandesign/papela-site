"use client";

import useViewContent from "./useViewContent";

/**
 * ViewContent del Meta Pixel en la ficha de producto (/productos/[slug]).
 * La lógica (ids del catálogo, una vez por vista, reintento mientras carga
 * fbq) vive en useViewContent, compartida con el ProductDrawer.
 */
export default function ViewContentTracker(producto: {
  id: string;
  nombre: string;
  precio: number;
  tieneVariantes: boolean;
}) {
  useViewContent(producto);
  return null;
}
