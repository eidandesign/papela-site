"use client";

import { useEffect, useMemo, useState } from "react";
import ProductCard from "./ProductCard";
import type { ProductoPublico } from "@/lib/productos-publicos";
import { ocasionesDe, ocasionesPresentes } from "@/lib/ocasiones";

/**
 * Grid de una colección con filtro por ocasión (Navidad, Cumpleaños…). Los
 * botones solo aparecen si la colección tiene 2+ ocasiones distintas. La
 * ocasión elegida vive en `?ocasion=` para que el link se pueda compartir;
 * se lee y escribe en el cliente para que la página siga siendo estática.
 */
export default function ColeccionGrid({ productos }: { productos: ProductoPublico[] }) {
  const ocasiones = useMemo(() => ocasionesPresentes(productos), [productos]);
  const [activa, setActiva] = useState<string | null>(null);

  // Lee ?ocasion= al montar (solo si existe en esta colección).
  useEffect(() => {
    const o = new URLSearchParams(window.location.search).get("ocasion");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lectura única de la URL al montar
    if (o && ocasiones.some((x) => x.slug === o)) setActiva(o);
  }, [ocasiones]);

  const elegir = (slug: string | null) => {
    setActiva(slug);
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("ocasion", slug);
    else url.searchParams.delete("ocasion");
    window.history.replaceState(null, "", url);
  };

  const visibles = activa ? productos.filter((p) => ocasionesDe(p.tags).includes(activa)) : productos;
  const conFiltro = ocasiones.length >= 2;

  const chip = (slug: string | null, label: string, total: number) => {
    const on = activa === slug;
    return (
      <button
        key={slug ?? "todos"}
        type="button"
        onClick={() => elegir(slug)}
        aria-pressed={on}
        className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 h-10 font-sans text-[14px] font-medium transition-colors cursor-pointer ${
          on
            ? "bg-[var(--color-verde)] text-[var(--color-cremita)]"
            : "bg-[var(--color-cremita-2)] text-[var(--color-text)] hover:bg-[var(--color-cremita)]"
        }`}
      >
        {label}
        <span className={on ? "opacity-80" : "text-[var(--color-muted)]"}>{total}</span>
      </button>
    );
  };

  return (
    <>
      {conFiltro && (
        <div className="w-[90%] mx-auto mb-8 -mt-2" role="group" aria-label="Filtrar por ocasión">
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {chip(null, "Todos", productos.length)}
            {ocasiones.map((o) => chip(o.slug, o.label, o.total))}
          </div>
        </div>
      )}
      <div className="w-[90%] mx-auto grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-4 md:gap-x-8 gap-y-10">
        {visibles.map((p) => (
          <ProductCard key={p.id} producto={p} variant="catalog" fullWidth />
        ))}
      </div>
    </>
  );
}
