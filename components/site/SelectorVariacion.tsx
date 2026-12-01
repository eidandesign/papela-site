"use client";

import Image from "next/image";
import type { Variacion } from "@/lib/productos";
import { buscarVariacion, ejes, fotoDeModelo, hayCombinacion, modoOpciones } from "@/lib/opciones";

/**
 * Elegir la variación de un producto, igual en el panel (ProductDrawer) y en la
 * ficha /productos/<slug>. Según lo que traigan las variaciones (lib/opciones.ts):
 * chips de "Tamaño", una foto por "Modelo", o una miniatura por variación.
 */
export default function SelectorVariacion({
  variaciones,
  seleccionada,
  onElegir,
}: {
  variaciones: Variacion[];
  seleccionada: Variacion | null;
  onElegir: (varId: string) => void;
}) {
  if (variaciones.length === 0) return null;

  const modo = modoOpciones(variaciones);
  const { tamanos, estilos } = ejes(variaciones);
  const conTamano = modo === "tamano" || modo === "tamano-modelo";
  const conModelo = modo === "modelo" || modo === "tamano-modelo";
  const elegir = (tamano: string | null, estilo: string | null) => {
    const v = buscarVariacion(variaciones, tamano, estilo);
    if (v) onElegir(v.id);
  };
  const etiqueta = "text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]";
  const anillo = (activa: boolean) =>
    activa
      ? "ring-2 ring-[var(--color-verde)] ring-offset-2 ring-offset-[var(--color-bg)]"
      : "ring-1 ring-[var(--color-border)] hover:ring-[var(--color-verde)]/50";

  return (
    <>
      {/* Tamaño: chips */}
      {conTamano && (
        <div className="flex flex-col gap-2">
          <p className={etiqueta}>Tamaño</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tamaño">
            {tamanos.map((t) => {
              const activa = seleccionada?.tamano?.trim() === t;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={activa}
                  disabled={!hayCombinacion(variaciones, t, null)}
                  onClick={() => elegir(t, seleccionada?.estilo ?? null)}
                  className={`h-10 px-4 rounded-full font-sans text-[14px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    activa
                      ? "bg-[var(--color-verde)] text-[var(--color-cremita)]"
                      : "bg-[var(--color-cremita-2)] text-[var(--color-text)] hover:bg-[var(--color-cremita)]"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Modelo: una foto por diseño */}
      {conModelo && (
        <div className="flex flex-col gap-2">
          <p className={etiqueta}>Modelo{seleccionada?.estilo ? `: ${seleccionada.estilo}` : ""}</p>
          <div className="flex flex-wrap gap-2.5" role="group" aria-label="Modelo">
            {estilos.map((e) => {
              const tamanoSel = conTamano ? seleccionada?.tamano ?? null : null;
              const activa = seleccionada?.estilo?.trim() === e;
              const src = fotoDeModelo(variaciones, e, tamanoSel);
              return (
                <button
                  key={e}
                  type="button"
                  onClick={() => elegir(tamanoSel, e)}
                  disabled={!hayCombinacion(variaciones, tamanoSel, e)}
                  aria-label={e}
                  aria-pressed={activa}
                  title={e}
                  className={`relative w-16 h-16 rounded-xl overflow-hidden bg-white transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${anillo(activa)}`}
                >
                  {src ? (
                    <Image src={src} alt={e} fill sizes="64px" className="object-contain" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] text-center text-[var(--color-muted)] px-1">{e}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sin tamaño ni modelo: una miniatura por variación */}
      {modo === "fotos" && (
        <div className="flex flex-col gap-2">
          <p className={etiqueta}>Opciones{seleccionada ? `: ${seleccionada.nombre}` : ""}</p>
          <div className="flex flex-wrap gap-2.5">
            {variaciones.map((v) => {
              const activa = v.id === seleccionada?.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onElegir(v.id)}
                  aria-label={v.nombre}
                  aria-pressed={activa}
                  title={v.nombre}
                  className={`relative w-16 h-16 rounded-xl overflow-hidden bg-[var(--color-cremita-2)] transition-all ${anillo(activa)}`}
                >
                  {v.imagen_url ? (
                    <Image src={v.imagen_url} alt={v.nombre} fill sizes="64px" className="object-cover" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] text-center text-[var(--color-muted)] px-1">
                      {v.nombre}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
