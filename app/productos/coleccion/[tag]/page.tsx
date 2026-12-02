import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "@heroicons/react/24/solid";
import { getProductosPublicos } from "@/lib/productos-publicos";
import { seccionesPorColeccion } from "@/lib/colecciones";
import ColeccionGrid from "@/components/site/ColeccionGrid";
import PartnerHeader from "@/components/site/partners/PartnerHeader";
import { jpegParaTerceros } from "@/lib/imagen-terceros";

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
  const titulo = `${seccion.titulo} — Papela Atelier`;
  const descripcion = seccion.partner
      ? `${seccion.titulo} en Papela Atelier${seccion.descripcion ? `: ${seccion.descripcion}` : ""}. Piezas de creadores locales en Puebla.`
      : `Explora la colección ${seccion.titulo} de Papela Atelier: papelería creativa y materiales de arte en Puebla.`;
  const url = `https://www.papela-atelier.com/productos/coleccion/${seccion.slug}`;
  return {
    title: { absolute: titulo },
    description: descripcion,
    alternates: { canonical: url },
    // La portada del partner también es la vista previa al compartir su tienda.
    ...(seccion.partner?.portada_url
      ? { openGraph: { title: titulo, description: descripcion, url, images: [{ url: jpegParaTerceros(seccion.partner.portada_url), alt: seccion.titulo }] } }
      : {}),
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
      <div className={`w-[90%] mx-auto ${seccion.partner ? "mb-10 md:mb-14" : "mb-6 md:mb-8"}`}>
        <Link
          href="/productos"
          className="group inline-flex items-center gap-1.5 font-sans text-[14px] font-medium text-[var(--color-verde)] mb-3"
        >
          <ArrowLeftIcon className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          Volver al catálogo
        </Link>
        {seccion.partner ? (
          // Tienda de un Papela Partner: su portada con su logo y su marca
          // al centro, para que la página se sienta suya y no de Papela.
          <PartnerHeader partner={seccion.partner} descripcion={seccion.descripcion} piezas={seccion.productos.length} />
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
