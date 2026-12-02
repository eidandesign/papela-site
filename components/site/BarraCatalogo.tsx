"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { CheckIcon, ChevronDownIcon, MagnifyingGlassIcon, Squares2X2Icon, XMarkIcon } from "@heroicons/react/24/outline";
import type { ProductoPublico } from "@/lib/productos-publicos";
import { buscarProductos, buscarSecciones } from "@/lib/busqueda-catalogo";
import { sufijoPrecio } from "@/lib/unidad";
import { useProductDrawerStore } from "@/lib/stores/productDrawerStore";

export type ProductoConColecciones = ProductoPublico & { colecciones: string[] };

type Opcion =
  | { tipo: "seccion"; id: string; slug: string; titulo: string }
  | { tipo: "producto"; id: string; producto: ProductoConColecciones };

/**
 * Barra de /productos: el botón "Categorías" despliega las secciones que no
 * tienen atajo, los chips de atajo (Agendas, Ilustradores, Stickers, Plumones —
 * `atajosCatalogo()` en lib/colecciones.ts) saltan directo a la suya, y el
 * buscador sugiere categorías y productos mientras se escribe
 * (lib/busqueda-catalogo.ts). Todo salta a su carrusel con el ancla #<slug>.
 * Un producto elegido abre su panel, igual que tocar su tarjeta.
 */
export default function BarraCatalogo({
  secciones,
  atajos,
  categorias,
  productos,
}: {
  /** Todas las secciones (las sugiere el buscador). */
  secciones: { slug: string; titulo: string }[];
  /** Chips junto a Categorías. */
  atajos: { slug: string; titulo: string }[];
  /** Lo que queda dentro del botón Categorías. */
  categorias: { slug: string; titulo: string }[];
  productos: ProductoConColecciones[];
}) {
  const abrirProducto = useProductDrawerStore((s) => s.open);
  const uid = useId();

  // ── Categorías ──
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [activa, setActiva] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);

  // Al llegar con un ancla (#papel-para-envolver), esa categoría ya va marcada.
  useEffect(() => {
    const leer = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      if ([...secciones, ...atajos].some((s) => s.slug === slug)) setActiva(slug);
    };
    leer();
    window.addEventListener("hashchange", leer);
    return () => window.removeEventListener("hashchange", leer);
  }, [secciones, atajos]);

  // ── Buscador ──
  const [texto, setTexto] = useState("");
  const [sugerenciasAbiertas, setSugerenciasAbiertas] = useState(false);
  const [resaltada, setResaltada] = useState(-1);
  const buscadorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const opciones: Opcion[] = useMemo(() => {
    if (!texto.trim()) return [];
    return [
      ...buscarSecciones(secciones, texto).map((s) => ({ tipo: "seccion" as const, id: `s-${s.slug}`, ...s })),
      ...buscarProductos(productos, texto, 8).map((p) => ({ tipo: "producto" as const, id: `p-${p.id}`, producto: p })),
    ];
  }, [texto, secciones, productos]);
  const mostrarSugerencias = sugerenciasAbiertas && texto.trim().length > 0;

  // Cerrar los paneles al tocar fuera.
  useEffect(() => {
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menuRef.current && !menuRef.current.contains(t)) setMenuAbierto(false);
      if (buscadorRef.current && !buscadorRef.current.contains(t)) setSugerenciasAbiertas(false);
    };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, []);

  const irASeccion = (slug: string) => {
    setActiva(slug);
    setMenuAbierto(false);
    // El ancla queda en la URL (para compartir o volver) y se baja con scroll
    // suave; scroll-mt-28 de la sección libra el navbar.
    if (window.location.hash !== `#${slug}`) window.history.pushState(null, "", `#${slug}`);
    document.getElementById(slug)?.scrollIntoView({ behavior: "smooth" });
  };

  const elegir = (op: Opcion) => {
    setSugerenciasAbiertas(false);
    setResaltada(-1);
    if (op.tipo === "seccion") {
      setTexto("");
      irASeccion(op.slug);
    } else {
      abrirProducto(op.producto);
    }
  };

  const onTecla = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (opciones.length === 0) return;
      e.preventDefault();
      setSugerenciasAbiertas(true);
      const paso = e.key === "ArrowDown" ? 1 : -1;
      setResaltada((i) => (i + paso + opciones.length) % opciones.length);
    } else if (e.key === "Enter") {
      if (!mostrarSugerencias || opciones.length === 0) return;
      e.preventDefault();
      elegir(opciones[resaltada >= 0 ? resaltada : 0]);
    } else if (e.key === "Escape") {
      if (mostrarSugerencias) setSugerenciasAbiertas(false);
      else setTexto("");
    }
  };

  // La opción resaltada a la vista dentro de la lista.
  useEffect(() => {
    if (resaltada < 0) return;
    document.getElementById(`${uid}-op-${resaltada}`)?.scrollIntoView({ block: "nearest" });
  }, [resaltada, uid]);

  const panel = "absolute top-full mt-2 z-30 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-[0_12px_32px_rgba(18,83,92,0.14)] p-2 overflow-y-auto";
  const listaId = `${uid}-sugerencias`;

  return (
    // Desde lg: Categorías · atajos · buscador en una fila. En menos, Categorías
    // y el buscador arriba y los atajos abajo, en una fila que se desliza.
    <div className="relative w-[90%] mx-auto mb-2 flex flex-wrap items-center gap-2 sm:gap-3">
      {/* Categorías */}
      <div ref={menuRef} className="relative shrink-0">
        <button
          ref={botonRef}
          type="button"
          aria-expanded={menuAbierto}
          aria-controls={`${uid}-categorias`}
          onClick={() => setMenuAbierto((v) => !v)}
          onKeyDown={(e) => e.key === "Escape" && setMenuAbierto(false)}
          className={`inline-flex items-center gap-2 h-12 rounded-full border-[1.5px] border-[var(--color-verde)] px-4 sm:px-5 font-sans text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-verde)] ${
            menuAbierto
              ? "bg-[var(--color-verde)] text-[var(--color-cremita)]"
              : "text-[var(--color-verde)] hover:bg-[var(--color-verde)]/10"
          }`}
        >
          Categorías
          <ChevronDownIcon className={`w-4 h-4 transition-transform ${menuAbierto ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        {menuAbierto && (
          <nav id={`${uid}-categorias`} aria-label="Categorías del catálogo" className={`${panel} left-0 w-[min(300px,85vw)] max-h-[60vh]`}>
            <ul>
              {categorias.map((s) => {
                const on = activa === s.slug;
                return (
                  <li key={s.slug}>
                    <a
                      href={`#${s.slug}`}
                      aria-current={on ? "location" : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        irASeccion(s.slug);
                        botonRef.current?.focus();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setMenuAbierto(false);
                          botonRef.current?.focus();
                        }
                      }}
                      className={`flex items-center justify-between gap-3 h-11 px-3 rounded-xl font-sans text-[15px] transition-colors hover:bg-[var(--color-verde)]/10 focus-visible:outline-2 focus-visible:outline-[var(--color-verde)] ${
                        on ? "text-[var(--color-verde)] font-semibold" : "text-[var(--color-text)]"
                      }`}
                    >
                      {s.titulo}
                      {on && <CheckIcon className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>

      {/* Atajos: las secciones más buscadas, fuera del botón Categorías */}
      {atajos.length > 0 && (
        <nav
          aria-label="Atajos del catálogo"
          className="order-3 lg:order-none basis-full lg:basis-auto flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:none]"
        >
          {atajos.map((a) => {
            const on = activa === a.slug;
            return (
              <a
                key={a.slug}
                href={`#${a.slug}`}
                aria-current={on ? "location" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  irASeccion(a.slug);
                }}
                className={`shrink-0 inline-flex items-center rounded-full border-[1.5px] border-[var(--color-verde)] px-4 h-10 lg:h-12 lg:px-5 font-sans text-[14px] lg:text-[15px] font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-verde)] ${
                  on
                    ? "bg-[var(--color-verde)] text-[var(--color-cremita)]"
                    : "bg-transparent text-[var(--color-verde)] hover:bg-[var(--color-verde)]/10"
                }`}
              >
                {a.titulo}
              </a>
            );
          })}
        </nav>
      )}

      {/* Buscador con autocompletado (combobox) */}
      {/* En celular las sugerencias toman todo el ancho de la barra (no solo el del
          campo) para que los nombres no se corten; desde sm, el del buscador. */}
      <div ref={buscadorRef} className="flex-1 min-w-0 sm:relative sm:max-w-md">
        <div className="relative">
        <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-muted)]" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Buscar en el catálogo"
          aria-autocomplete="list"
          aria-expanded={mostrarSugerencias}
          aria-controls={listaId}
          aria-activedescendant={mostrarSugerencias && resaltada >= 0 ? `${uid}-op-${resaltada}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Buscar productos…"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setSugerenciasAbiertas(true);
            setResaltada(-1);
          }}
          onFocus={() => setSugerenciasAbiertas(true)}
          onKeyDown={onTecla}
          className="w-full h-12 rounded-full border-[1.5px] border-[var(--color-border)] bg-white pl-11 pr-11 font-sans text-[15px] text-[var(--color-text)] placeholder:text-[var(--color-muted)] transition-colors focus:outline-none focus:border-[var(--color-verde)] [&::-webkit-search-cancel-button]:hidden"
        />
        {texto && (
          <button
            type="button"
            aria-label="Borrar búsqueda"
            onClick={() => {
              setTexto("");
              inputRef.current?.focus();
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-full text-[var(--color-muted)] hover:bg-[var(--color-verde)]/10 hover:text-[var(--color-verde)]"
          >
            <XMarkIcon className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
        </div>
        {mostrarSugerencias && (
          <div className={`${panel} left-0 right-0 sm:right-auto sm:w-full max-h-[min(420px,60vh)]`}>
            {opciones.length === 0 ? (
              <p className="px-3 py-3 font-sans text-[15px] text-[var(--color-muted)]">
                No encontramos “{texto.trim()}”. Prueba con otra palabra.
              </p>
            ) : (
              <ul id={listaId} role="listbox" aria-label="Sugerencias">
                {opciones.map((op, i) => (
                  <li
                    key={op.id}
                    id={`${uid}-op-${i}`}
                    role="option"
                    aria-selected={i === resaltada}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => elegir(op)}
                    onPointerEnter={() => setResaltada(i)}
                    className={`flex items-center gap-3 px-2 py-2 rounded-xl cursor-pointer ${i === resaltada ? "bg-[var(--color-verde)]/10" : ""}`}
                  >
                    {op.tipo === "seccion" ? (
                      <>
                        <span className="w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-lg bg-[var(--color-cremita-2)] text-[var(--color-verde)]">
                          <Squares2X2Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block font-sans text-[15px] font-semibold text-[var(--color-text)] truncate">{op.titulo}</span>
                          <span className="block font-sans text-[13px] text-[var(--color-muted)]">Categoría</span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="relative w-10 h-10 shrink-0 rounded-lg overflow-hidden bg-[var(--color-cremita-2)]">
                          {op.producto.imagen_url && (
                            <Image src={op.producto.imagen_url} alt="" fill sizes="40px" className="object-cover" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-sans text-[15px] text-[var(--color-text)] truncate">{op.producto.nombre}</span>
                          <span className="block font-sans text-[13px] text-[var(--color-muted)]">
                            ${op.producto.precio.toLocaleString()} MXN{sufijoPrecio(op.producto.unidad)}
                          </span>
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
