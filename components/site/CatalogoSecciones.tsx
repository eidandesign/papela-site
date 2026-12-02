"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@heroicons/react/24/solid";
import ProductCarousel from "./ProductCarousel";
import ColeccionGrid from "./ColeccionGrid";
import PartnerLogo from "./PartnerLogo";
import { useFiltroCatalogo } from "@/lib/stores/filtroCatalogoStore";
import { ANCLA_ILUSTRADORES, SIN_COLECCION, seccionesFiltradas, type SeccionColeccion } from "@/lib/colecciones";

/**
 * Secciones de /productos. Sin filtro: un carrusel por colección (como en el
 * home), con las tiendas de los partners juntas y "Más productos" al final.
 * Con filtro (chips, Categorías o una categoría del buscador, dic-2026): solo
 * esas secciones, con TODOS sus productos en grid. El HTML del servidor trae
 * siempre la vista completa: el filtro se aplica en el cliente.
 */
export default function CatalogoSecciones({ secciones }: { secciones: SeccionColeccion[] }) {
  const ver = useFiltroCatalogo((s) => s.ver);

  if (ver) {
    const visibles = seccionesFiltradas(secciones, ver);
    return (
      <div className="pt-6 md:pt-8">
        {visibles.map((sec) => (
          <section key={sec.slug} className="pb-12 md:pb-16">
            <EncabezadoSeccion sec={sec} />
            <ColeccionGrid productos={sec.productos} />
          </section>
        ))}
      </div>
    );
  }

  const dePapela = secciones.filter((s) => !s.partner && s.slug !== SIN_COLECCION.slug);
  const dePartners = secciones.filter((s) => s.partner);
  const alFinal = secciones.filter((s) => s.slug === SIN_COLECCION.slug);
  return (
    <>
      {dePapela.map((sec) => <SeccionCarrusel key={sec.slug} sec={sec} />)}
      {dePartners.length > 0 && (
        <div id={ANCLA_ILUSTRADORES} className="scroll-mt-28">
          {dePartners.map((sec) => <SeccionCarrusel key={sec.slug} sec={sec} />)}
        </div>
      )}
      {alFinal.map((sec) => <SeccionCarrusel key={sec.slug} sec={sec} />)}
    </>
  );
}

function EncabezadoSeccion({ sec, verMas = false }: { sec: SeccionColeccion; verMas?: boolean }) {
  return (
    <div className="w-[90%] mx-auto mb-6 flex items-end justify-between gap-4">
      <div className="flex items-center gap-3 md:gap-4 min-w-0">
        {sec.partner && <PartnerLogo partner={sec.partner} size={56} />}
        <div className="min-w-0">
          <h2 className="font-serif font-extralight text-[clamp(1.8rem,3.5vw,2.8rem)] text-[#403C3C]">{sec.titulo}</h2>
          {sec.descripcion && <p className="font-sans text-[16px] text-[var(--color-muted)] -mt-1">{sec.descripcion}</p>}
        </div>
      </div>
      {verMas && (
        <Link
          href={`/productos/coleccion/${sec.slug}`}
          // Outline verde (mismo de "Consultar por WhatsApp" del drawer):
          // como texto suelto casi no se veía (nov-2026, dueño).
          className="group inline-flex items-center gap-1.5 flex-shrink-0 rounded-full border-[1.5px] border-[var(--color-verde)] px-4 py-2 font-sans text-[14px] font-semibold text-[var(--color-verde)] transition-colors hover:bg-[var(--color-verde)] hover:text-[var(--color-cremita)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-verde)]"
        >
          Ver más
          <ArrowRightIcon className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

function SeccionCarrusel({ sec }: { sec: SeccionColeccion }) {
  return (
    <section id={sec.slug} className="py-8 md:py-10 scroll-mt-28">
      <EncabezadoSeccion sec={sec} verMas />
      <ProductCarousel productos={sec.productos} />
    </section>
  );
}
