import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getProductoBySlugOrId } from "@/lib/productos";
import { getProductoPublico } from "@/lib/productos-publicos";
import { esPorMetro } from "@/lib/unidad";
import { fotosDe } from "@/lib/fotos";
import { jpegParaTerceros } from "@/lib/imagen-terceros";
import FichaCompra from "@/components/site/FichaCompra";
import PartnerLogo from "@/components/site/PartnerLogo";
import { SITE_URL } from "@/lib/site";
import ViewContentTracker from "@/components/site/ViewContentTracker";
import type { ProductoFeedApi } from "@/lib/feed/catalogo";
import { logger } from "@/lib/logger";
import { envioYDevoluciones, marcaDeProducto } from "@/lib/producto-jsonld";
import { COSTO_ENVIO } from "@/lib/tienda/envio";

export const revalidate = 60;

/**
 * ¿El producto tiene variantes? Decide el content_type del ViewContent
 * ("product_group" vs "product", ver lib/analitica-meta.ts). La consulta
 * directa a Supabase de esta ficha no trae `atributos`, así que se pregunta
 * al MISMO API público del admin que alimenta el feed de Meta — la fuente de
 * verdad de cómo quedó agrupado el catálogo. Si el API no responde se asume
 * simple: el evento sale igual y a lo sumo no empata un grupo.
 */
async function tieneVariantes(productoId: string): Promise<boolean> {
  try {
    const res = await fetch("https://admin.papela-atelier.com/api/public/productos", {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { productos?: ProductoFeedApi[] };
    const producto = (data.productos ?? []).find((p) => p.id === productoId);
    return (producto?.variaciones?.length ?? 0) > 0;
  } catch (error) {
    logger.error("ficha: no se pudo leer el catálogo público para ViewContent", { productoId }, error);
    return false;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const producto = await getProductoBySlugOrId(slug);

  if (!producto) {
    return { title: "Producto no encontrado", robots: { index: false, follow: false } };
  }

  // `||` y no `??`: una descripción vacía ("") dejaba la meta en blanco y Google
  // armaba el snippet con el banner del footer ("Ideas para crear, jugar…").
  const desc =
    producto.descripcion?.trim().slice(0, 155) ||
    `${producto.nombre} en Papela Atelier, papelería creativa en Lomas de Angelópolis, Puebla. Compra en línea o recoge en tienda.`;
  const url = `${SITE_URL}/productos/${producto.slug ?? producto.id}`;

  return {
    title: { absolute: `${producto.nombre} — Papela Atelier` },
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      title: `${producto.nombre} — Papela Atelier`,
      description: desc,
      url,
      // Vista previa de links: la gemela JPEG si la foto es WebP.
      images: producto.imagen_url
        ? [{ url: jpegParaTerceros(producto.imagen_url), alt: producto.nombre }]
        : undefined,
    },
  };
}

export default async function ProductoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const producto = await getProductoBySlugOrId(slug);

  if (!producto) notFound();

  // URL canónica única: las visitas por UUID (links viejos, sitemap anterior)
  // redirigen 308 al slug legible.
  if (producto.slug && slug !== producto.slug) {
    permanentRedirect(`/productos/${producto.slug}`);
  }

  // Unidad y existencias como las vende la tienda en línea: la consulta
  // directa no ve los atributos, y por metro `stock` es un espejo redondeado
  // (19.5 m → 20) que ofrecería un metro que no existe.
  const publico = await getProductoPublico(producto.id);
  const unidad = publico?.unidad ?? null;
  const porMetro = esPorMetro(unidad);
  const stock = porMetro ? publico?.stock ?? 0 : producto.stock;
  const enStock = stock > 0;
  const conVariantes = await tieneVariantes(producto.id);

  const marca = marcaDeProducto(publico);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: producto.nombre,
    description: producto.descripcion ?? undefined,
    image: jpegParaTerceros(producto.imagen_url) ?? undefined,
    category: producto.categoria ?? undefined,
    // Marca real: la del partner o la del inventario, no siempre Papela.
    brand: marca ? { "@type": "Brand", name: marca } : undefined,
    offers: {
      "@type": "Offer",
      price: producto.precio,
      priceCurrency: "MXN",
      availability: enStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${SITE_URL}/productos/${producto.slug ?? producto.id}`,
      seller: { "@type": "Organization", name: "Papela Atelier" },
      ...envioYDevoluciones(COSTO_ENVIO),
    },
  };

  return (
    <section className="w-[90%] mx-auto pt-[196px] md:pt-[228px] pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ViewContentTracker
        id={producto.id}
        nombre={producto.nombre}
        precio={producto.precio}
        tieneVariantes={conVariantes}
      />

      <Link
        href="/productos"
        className="inline-flex items-center gap-1 text-sm text-[var(--color-muted)] hover:text-[var(--color-verde)] transition-colors mb-2"
      >
        ← Volver al catálogo
      </Link>

      <FichaCompra
        producto={{
          id: producto.id,
          nombre: producto.nombre,
          slug: producto.slug ?? null,
          precio: producto.precio,
          imagen_url: producto.imagen_url ?? null,
          descripcion: producto.descripcion ?? null,
          color: producto.color ?? null,
          medida: producto.medida ?? null,
        }}
        // Todas las fotos de UNA fuente (el API público si vende en línea):
        // mezclar su caché con la consulta directa dejaba miniaturas rotas
        // un rato después de cambiar las fotos en el admin.
        fotos={fotosDe(publico ?? { imagen_url: producto.imagen_url })}
        // Variaciones con existencias, del mismo API (la consulta directa no
        // trae `atributos`): tamaño en chips y modelo con fotos, como el panel.
        variaciones={publico?.variaciones ?? []}
        stock={stock}
        unidad={unidad}
        encabezado={
          <>
            {publico?.partner?.slug ? (
              // Pieza de un Papela Partner: lleva a su tienda (su colección).
              <Link
                href={`/productos/coleccion/${publico.partner.slug}`}
                className="group inline-flex items-center gap-2 mb-3 self-start"
              >
                <PartnerLogo partner={publico.partner} size={28} />
                <span className="text-xs font-semibold uppercase tracking-widest text-[var(--color-terracota)] underline-offset-4 group-hover:underline">
                  Hecho por {publico.partner.marca}
                </span>
              </Link>
            ) : (
              producto.categoria && (
                <span className="text-xs font-semibold uppercase tracking-widest text-[var(--color-terracota)] mb-3">
                  {producto.categoria}
                </span>
              )
            )}
            <h1 className="font-serif font-extralight text-[clamp(2rem,4vw,3rem)] text-[#403C3C] leading-tight mb-4">
              {producto.nombre}
            </h1>
          </>
        }
      />
    </section>
  );
}
