import type { Metadata } from "next";
import { getProductosPublicos } from "@/lib/productos-publicos";
import { atajosCatalogo, seccionesPorColeccion } from "@/lib/colecciones";
import HeroSection from "@/components/site/HeroSection";
import CatalogoSecciones from "@/components/site/CatalogoSecciones";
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
          {/* "Categorías", chips y buscador: filtran las secciones de abajo. */}
          <BarraCatalogo
            secciones={secciones.map(({ slug, titulo }) => ({ slug, titulo }))}
            atajos={atajos}
            categorias={categorias}
            productos={buscables}
          />
          <CatalogoSecciones secciones={secciones} />
        </div>
      )}
    </>
  );
}
