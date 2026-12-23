"use client";

// Piezas del editor de la tarjeta del Club (sección, fila de muestras y muestra)
// para que las cuatro pestañas se vean y se toquen igual.

import type { CSSProperties, ReactNode } from "react";

/** Aro de lo elegido: va por fuera, así no tapa el color. */
export const aroElegido = (si: boolean) =>
  si ? "ring-2 ring-[var(--color-verde)] ring-offset-2" : "ring-1 ring-inset ring-black/10";

export function SeccionEditor({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-sm font-semibold text-[var(--color-text)]">{titulo}</h3>
      {ayuda && <p className="mt-0.5 text-[13px] leading-snug text-[var(--color-muted)]">{ayuda}</p>}
      <div className="mt-2">{children}</div>
    </section>
  );
}

/** Una sola línea que se desliza con el dedo; en computadora se acomoda en varias. */
export function FilaMuestras({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-5 flex gap-3 overflow-x-auto overscroll-x-contain px-5 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:overflow-visible">
      {children}
    </div>
  );
}

/** Muestra cuadrada: la misma medida en las cuatro pestañas. */
export const MUESTRA = "relative block w-14 h-14 flex-shrink-0 rounded-xl transition duration-200 active:scale-95";

export function MuestraFondo({ nombre, elegida, onElegir, style }: {
  nombre: string; elegida: boolean; onElegir: () => void; style: CSSProperties;
}) {
  return (
    <button type="button" onClick={onElegir} aria-label={nombre} aria-pressed={elegida} title={nombre}
      className={`${MUESTRA} ${aroElegido(elegida)}`} style={style} />
  );
}

/** Opción con vista previa y nombre debajo (foils y texturas). */
export function OpcionConNombre({ nombre, etiqueta, elegida, onElegir, children }: {
  nombre: string; etiqueta?: string; elegida: boolean; onElegir: () => void; children: ReactNode;
}) {
  return (
    <button type="button" onClick={onElegir} aria-label={etiqueta ?? nombre} aria-pressed={elegida}
      className="flex w-full flex-col items-center gap-2 transition duration-200 active:scale-95">
      {children}
      <span className={`text-[13px] leading-tight ${elegida ? "font-semibold text-[var(--color-verde)]" : "text-[var(--color-muted)]"}`}>
        {nombre}
      </span>
    </button>
  );
}
