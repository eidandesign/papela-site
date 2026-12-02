import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@heroicons/react/24/solid";
import { getProductosPublicos } from "@/lib/productos-publicos";
import { ANCLA_ILUSTRADORES, SIN_COLECCION, atajosCatalogo, seccionesPorColeccion, type SeccionColeccion } from "@/lib/colecciones";
import HeroSection from "@/components/site/HeroSection";
import ProductCarousel from "@/components/site/ProductCarousel";
import PartnerLogo from "@/components/site/PartnerLogo";
import BarraCatalogo, { type ProductoConColecciones } from "@/components/site/BarraCatalogo";

export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: "Catálogo de papelería y arte en Puebla — Papela Atelier" },
  description:
    "Explora el catálogo de Papela Atelier: libretas artesanales, materiales de pintura, acuarelas, pinceles y papelería creativa. Envíos en Puebla.",
  alternates: { canonical: "https://www.papela-atelier.com/productos" },
  openGraph: {
    title: "Catálogo de papelería creativa — Papela Atelier Puebla",
    description:
      "Libretas artesanales, materiales de arte y papelería creativa. Todo lo que necesitas para crear en Puebla.",
  },
};

export default async function ProductosPage() {
  // Solo los productos del catálogo público del admin (no todo Supabase).
  const productos = await getProductosPublicos();

  // Agrupar por colección (tags); los sin colección → "Más productos".
  const secciones = seccionesPorColeccion(productos);

  // Para el buscador: cada producto una sola vez, con los títulos de sus
  // colecciones (así "bolsa" o "envolver" encuentran todo lo de esa sección).
  const porId = new Map<string, ProductoConColecciones>();
  for (const sec of secciones) {
    for (const p of sec.productos) {
      const ya = porId.get(p.id);
      if (ya) ya.colecciones.push(sec.titulo);
      else porId.set(p.id, { ...p, colecciones: [sec.titulo] });
    }
  }
  const buscables = [...porId.values()];

  // Atajos junto a Categorías (Agendas, Ilustradores, Stickers, Plumones);
  // lo demás sigue dentro de Categorías.
  const { atajos, categorias } = atajosCatalogo(secciones);
  // Las tiendas de los partners van juntas bajo el ancla del atajo Ilustradores.
  const dePapela = secciones.filter((s) => !s.partner && s.slug !== SIN_COLECCION.slug);
  const dePartners = secciones.filter((s) => s.partner);
  const alFinal = secciones.filter((s) => s.slug === SIN_COLECCION.slug);

  return (
    <>
      {/* ── Hero compacto: solo el título ── */}
      <HeroSection className="!min-h-0" showRibbon={false} showInk={false}>
        <div className="flex-1 flex flex-col items-center justify-center text-center px-8 md:px-20 pt-[140px] md:pt-[170px] pb-14 md:pb-16">
          <h1 className="font-serif italic text-[clamp(2.5rem,5.5vw,5rem)] leading-[1.05] text-[var(--color-cremita)] max-w-3xl">
            Todo lo que necesitas para crear, regalar e inspirarte
          </h1>
        </div>
      </HeroSection>

      {/* ── Secciones por colección (como en el home) ── */}
      {secciones.length === 0 ? (
        <section className="pt-16 pb-20 w-[90%] mx-auto">
          <p className="text-[var(--color-muted)]">No hay productos disponibles.</p>
        </section>
      ) : (
        <div className="pt-10 md:pt-14 pb-20">
          {/* "Categorías" (salta a cada carrusel) + buscador con autocompletado. */}
          <BarraCatalogo
            secciones={secciones.map(({ slug, titulo }) => ({ slug, titulo }))}
            atajos={atajos}
            categorias={categorias}
            productos={buscables}
          />
          {dePapela.map(seccionCarrusel)}
          {dePartners.length > 0 && (
            <div id={ANCLA_ILUSTRADORES} className="scroll-mt-28">
              {dePartners.map(seccionCarrusel)}
            </div>
          )}
          {alFinal.map(seccionCarrusel)}
        </div>
      )}
    </>
  );
}

function seccionCarrusel(sec: SeccionColeccion) {
  return (
    <section key={sec.slug} id={sec.slug} className="py-8 md:py-10 scroll-mt-28">
      <div className="w-[90%] mx-auto mb-6 flex items-end justify-between gap-4">
        <div className="flex items-center gap-3 md:gap-4 min-w-0">
          {sec.partner && <PartnerLogo partner={sec.partner} size={56} />}
          <div className="min-w-0">
            <h2 className="font-serif font-extralight text-[clamp(1.8rem,3.5vw,2.8rem)] text-[#403C3C]">
              {sec.titulo}
            </h2>
            {sec.descripcion && (
              <p className="font-sans text-[16px] text-[var(--color-muted)] -mt-1">
                {sec.descripcion}
              </p>
            )}
          </div>
        </div>
        <Link
          href={`/productos/coleccion/${sec.slug}`}
          // Outline verde (mismo de "Consultar por WhatsApp" del drawer):
          // como texto suelto casi no se veía (nov-2026, dueño).
          className="group inline-flex items-center gap-1.5 flex-shrink-0 rounded-full border-[1.5px] border-[var(--color-verde)] px-4 py-2 font-sans text-[14px] font-semibold text-[var(--color-verde)] transition-colors hover:bg-[var(--color-verde)] hover:text-[var(--color-cremita)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-verde)]"
        >
          Ver más
          <ArrowRightIcon className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
      <ProductCarousel productos={sec.productos} />
    </section>
  );
}
