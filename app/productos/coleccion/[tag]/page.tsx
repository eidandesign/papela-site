import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "@heroicons/react/24/solid";
import { getProductosPublicos } from "@/lib/productos-publicos";
import { instagramUrl, seccionesPorColeccion } from "@/lib/colecciones";
import ColeccionGrid from "@/components/site/ColeccionGrid";
import PartnerLogo from "@/components/site/PartnerLogo";

export const revalidate = 60;

async function getSeccion(tag: string) {
  const productos = await getProductosPublicos();
  const secciones = seccionesPorColeccion(productos);
  return secciones.find((s) => s.slug === decodeURIComponent(tag)) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<Metadata> {
  const { tag } = await params;
  const seccion = await getSeccion(tag);
  if (!seccion) return { title: "Colección no encontrada" };
  return {
    title: { absolute: `${seccion.titulo} — Papela Atelier` },
    description: seccion.partner
      ? `${seccion.titulo} en Papela Atelier${seccion.descripcion ? `: ${seccion.descripcion}` : ""}. Piezas de creadores locales en Puebla.`
      : `Explora la colección ${seccion.titulo} de Papela Atelier: papelería creativa y materiales de arte en Puebla.`,
    alternates: { canonical: `https://www.papela-atelier.com/productos/coleccion/${seccion.slug}` },
  };
}

export default async function ColeccionPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag } = await params;
  const seccion = await getSeccion(tag);
  if (!seccion) notFound();

  return (
    // Debajo del navbar (140 px en celular, 170 px con el logo en escritorio)
    // con ~30 px de aire antes de "Volver al catálogo" (dic-2026, dueño).
    <div className="pt-[172px] md:pt-[204px] pb-20">
      {/* ── Encabezado compacto ── */}
      <div className="w-[90%] mx-auto mb-6 md:mb-8">
        <Link
          href="/productos"
          className="group inline-flex items-center gap-1.5 font-sans text-[14px] font-medium text-[var(--color-verde)] mb-3"
        >
          <ArrowLeftIcon className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          Volver al catálogo
        </Link>
        {seccion.partner ? (
          // Tienda de un Papela Partner: su logo y su marca, para que se
          // reconozca que la pieza es de ese creador y no de Papela.
          <div className="flex items-center gap-4 md:gap-6">
            <PartnerLogo partner={seccion.partner} size={88} className="md:!w-[112px] md:!h-[112px]" />
            <div className="min-w-0">
              <span className="block font-sans text-xs font-semibold uppercase tracking-widest text-[var(--color-terracota)] mb-1">
                Papela Partners
              </span>
              <h1 className="font-serif font-extralight text-[clamp(1.8rem,3.5vw,2.8rem)] text-[#403C3C] leading-tight">
                {seccion.titulo}
              </h1>
              {seccion.descripcion && <p className="font-sans text-[16px] text-[var(--color-muted)]">{seccion.descripcion}</p>}
              {instagramUrl(seccion.partner.instagram) && (
                <a
                  href={instagramUrl(seccion.partner.instagram)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-1 font-sans text-[14px] font-semibold text-[var(--color-verde)] underline-offset-4 hover:underline"
                >
                  Síguelo en Instagram
                </a>
              )}
            </div>
          </div>
        ) : (
          <>
            <h1 className="font-serif font-extralight text-[clamp(1.8rem,3.5vw,2.8rem)] text-[#403C3C]">
              {seccion.titulo}
            </h1>
            {seccion.descripcion && (
              <p className="font-sans text-[16px] text-[var(--color-muted)] -mt-1">
                {seccion.descripcion}
              </p>
            )}
          </>
        )}
      </div>

      {/* ── Filtro por ocasión (si hay 2+) y grid de productos ── */}
      <ColeccionGrid productos={seccion.productos} />
    </div>
  );
}
