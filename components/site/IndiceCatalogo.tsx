"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Chips de /productos: uno por sección, saltan a su carrusel con el ancla
 * `#<slug>` (funciona sin JS). El chip elegido queda relleno de verde (también
 * al llegar con el ancla en la URL); los demás llevan borde verde sin fondo.
 */
export default function IndiceCatalogo({ secciones }: { secciones: { slug: string; titulo: string }[] }) {
  const [activa, setActiva] = useState<string | null>(null);
  const listaRef = useRef<HTMLUListElement>(null);

  // Al llegar con un ancla (#papel-para-envolver), ese chip ya va marcado.
  useEffect(() => {
    const leer = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      if (secciones.some((sec) => sec.slug === slug)) setActiva(slug);
    };
    leer();
    window.addEventListener("hashchange", leer);
    return () => window.removeEventListener("hashchange", leer);
  }, [secciones]);

  // En celular la fila se desliza de lado: que el chip activo quede a la vista
  // (solo mueve la fila, nunca la página).
  useEffect(() => {
    const lista = listaRef.current;
    const chip = activa ? lista?.querySelector<HTMLElement>(`[data-slug="${activa}"]`) : null;
    if (!lista || !chip || lista.scrollWidth <= lista.clientWidth) return;
    const destino = chip.offsetLeft - (lista.clientWidth - chip.offsetWidth) / 2;
    lista.scrollTo({ left: Math.max(0, destino), behavior: "smooth" });
  }, [activa]);

  return (
    <nav aria-label="Secciones del catálogo" className="w-[90%] mx-auto mb-2">
      <ul
        ref={listaRef}
        className="flex gap-2 overflow-x-auto md:flex-wrap md:overflow-visible p-0.5 [scrollbar-width:none]"
      >
        {secciones.map((sec) => {
          const on = activa === sec.slug;
          return (
            <li key={sec.slug} className="shrink-0">
              <a
                href={`#${sec.slug}`}
                data-slug={sec.slug}
                onClick={() => setActiva(sec.slug)}
                aria-current={on ? "location" : undefined}
                className={`inline-flex items-center rounded-full border-[1.5px] border-[var(--color-verde)] px-4 h-10 font-sans text-[14px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-verde)] ${
                  on
                    ? "bg-[var(--color-verde)] text-[var(--color-cremita)]"
                    : "bg-transparent text-[var(--color-verde)] hover:bg-[var(--color-verde)]/10"
                }`}
              >
                {sec.titulo}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
