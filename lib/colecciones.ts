import type { PartnerPublico, ProductoPublico } from "./productos-publicos";
// Con extensión .ts: tests/colecciones.test.ts corre este módulo con
// `node --test` (type stripping), que no resuelve imports sin extensión.
import { esTagInterno } from "./tags-internos.ts";
import { esTagOcasion } from "./ocasiones.ts";

// Orden preferido de colecciones (son los tags tal cual); el resto va después.
// Bolsas y papel para envolver van arriba en temporada de regalos (nov-2026, dueño).
export const ORDEN_COLECCIONES = ["libretas", "bolsas y cajas de regalo", "papel para envolver", "favoritos"];

// Sección sintética para los productos sin tag.
export const SIN_COLECCION = { slug: "mas-productos", titulo: "Más productos" };

export interface SeccionColeccion {
  slug: string;
  titulo: string;
  descripcion?: string;
  /** Papela Partners: la colección es la tienda de este creador (su logo va arriba). */
  partner?: PartnerPublico;
  productos: ProductoPublico[];
}

/** Link de Instagram a partir de lo que capturó el admin ("@marca", "marca" o la URL). */
export function instagramUrl(v: string | null | undefined): string | null {
  const t = (v ?? "").trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) return /instagram\.com/i.test(t) ? t : null;
  const usuario = t.replace(/^@/, "").replace(/^(www\.)?instagram\.com\//i, "").replace(/\/.*$/, "");
  return /^[a-z0-9._]{1,30}$/i.test(usuario) ? `https://instagram.com/${usuario}` : null;
}

// Leyenda corta bajo el título de cada colección (por slug). Un tag nuevo
// sin entrada aquí simplemente no muestra leyenda.
export const DESCRIPCIONES_COLECCION: Record<string, string> = {
  libretas: "Las libretas más bonitas para todo momento",
  favoritos: "Los consentidos de Papela",
  carpetas: "Para guardar y organizar con estilo",
  ilustraciones: "Arte para tus paredes y tus regalos",
  kits: "Todo listo para empezar a crear",
  journal: "Para escribir, pegar y guardar recuerdos",
  plumas: "Para escribir bonito todos los días",
  plumones: "Color para todos tus proyectos",
  sacapuntas: "Pequeños detalles que hacen la diferencia",
  stickers: "Para decorar tus libretas, tu laptop y tu mundo",
  otros: "Cositas que nos encantan",
  "bolsas-y-cajas-de-regalo": "Bolsas y cajas para que tu regalo llegue listo",
  "papel-para-envolver": "Papel decorativo para envolver tus regalos, por metro o por pliego",
  "mas-productos": "Más cositas bonitas por descubrir",
};

export function capitalizar(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// "Back to School" → "back-to-school" (sin acentos ni caracteres raros en la URL).
export function slugColeccion(tag: string) {
  return tag
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Agrupa los productos públicos por colección (tags), en el orden preferido,
 * con los sin tag al final como "Más productos". Compartido por /productos
 * (carruseles) y /productos/coleccion/[tag] (grid completo).
 */
export function seccionesPorColeccion(productos: ProductoPublico[]): SeccionColeccion[] {
  const porColeccion = new Map<string, ProductoPublico[]>();
  const sinColeccion: ProductoPublico[] = [];
  // La etiqueta de un partner es el slug de su marca: esa colección es su tienda.
  const partnerPorTag = new Map<string, PartnerPublico>();
  for (const p of productos) {
    if (p.partner?.slug) partnerPorTag.set(p.partner.slug, p.partner);
  }
  for (const p of productos) {
    // Los tags internos (sin-meta…) no son colecciones: se ignoran al agrupar,
    // así que un producto cuyo ÚNICO tag sea interno cae en "Más productos"
    // (sigue a la venta) y /productos/coleccion/sin-meta no existe (404).
    // Las ocasiones (ocasion:navidad…) tampoco: filtran DENTRO de una colección.
    const tags = (p.tags ?? []).filter((t) => !esTagInterno(t) && !esTagOcasion(t));
    if (tags.length === 0) {
      sinColeccion.push(p);
      continue;
    }
    for (const tag of tags) {
      const arr = porColeccion.get(tag) ?? [];
      arr.push(p);
      porColeccion.set(tag, arr);
    }
  }

  // Las tiendas de los partners van después de las colecciones de Papela.
  const ordenadas = [
    ...ORDEN_COLECCIONES.filter((t) => porColeccion.has(t)),
    ...[...porColeccion.keys()].filter((t) => !ORDEN_COLECCIONES.includes(t) && !partnerPorTag.has(t)),
    ...[...porColeccion.keys()].filter((t) => !ORDEN_COLECCIONES.includes(t) && partnerPorTag.has(t)),
  ];
  const secciones: SeccionColeccion[] = ordenadas.map((tag) => {
    const slug = slugColeccion(tag);
    const partner = partnerPorTag.get(tag);
    if (partner) {
      return { slug, titulo: partner.marca, descripcion: partner.descripcion || undefined, partner, productos: porColeccion.get(tag)! };
    }
    return {
      slug,
      // La etiqueta guarda espacios como guiones ("agendas-2027"): el título no.
      titulo: capitalizar(tag.replace(/-/g, " ").trim()),
      descripcion: DESCRIPCIONES_COLECCION[slug],
      productos: porColeccion.get(tag)!,
    };
  });
  if (sinColeccion.length > 0) {
    secciones.push({
      ...SIN_COLECCION,
      descripcion: DESCRIPCIONES_COLECCION[SIN_COLECCION.slug],
      productos: sinColeccion,
    });
  }
  return secciones;
}

// ── Atajos del catálogo (dic-2026, dueño) ────────────────────────────────────
// Chips junto al botón Categorías de /productos que saltan directo a las
// secciones más buscadas. Lo que va en un atajo ya no se repite dentro de
// Categorías. "Ilustradores" junta la colección Ilustraciones de Papela y las
// tiendas de los Papela Partners, que en la página van seguidas dentro de un
// mismo ancla.

export const ANCLA_ILUSTRADORES = "ilustradores";

/** ¿La sección entra en el atajo Ilustradores? (colección Ilustraciones o un partner). */
export function esDeIlustradores(s: Pick<SeccionColeccion, "slug" | "partner">): boolean {
  return Boolean(s.partner) || s.slug.startsWith("ilustraci");
}

export interface AtajoCatalogo {
  slug: string;
  titulo: string;
}

/**
 * Atajos en su orden (solo los que hoy tienen productos) y las categorías que
 * quedan para el botón Categorías. "Agendas" toma la primera colección cuyo
 * slug empiece con "agenda" (cambia cada año: agendas-2027…).
 */
export function atajosCatalogo(secciones: SeccionColeccion[]): {
  atajos: AtajoCatalogo[];
  categorias: AtajoCatalogo[];
} {
  const atajos: AtajoCatalogo[] = [];
  const usadas = new Set<string>();
  const agendas = secciones.find((s) => !s.partner && s.slug.startsWith("agenda"));
  if (agendas) {
    atajos.push({ slug: agendas.slug, titulo: "Agendas" });
    usadas.add(agendas.slug);
  }
  if (secciones.some(esDeIlustradores)) {
    atajos.push({ slug: ANCLA_ILUSTRADORES, titulo: "Ilustradores" });
    for (const s of secciones) if (!s.partner && esDeIlustradores(s)) usadas.add(s.slug);
  }
  for (const [slug, titulo] of [["stickers", "Stickers"], ["plumones", "Plumones"]] as const) {
    if (secciones.some((s) => s.slug === slug && !s.partner)) {
      atajos.push({ slug, titulo });
      usadas.add(slug);
    }
  }
  const categorias = secciones
    .filter((s) => !s.partner && !usadas.has(s.slug))
    .map(({ slug, titulo }) => ({ slug, titulo }));
  return { atajos, categorias };
}

/**
 * Secciones que se ven con el filtro de /productos: todas (null), el atajo
 * Ilustradores (la colección Ilustraciones primero y después las tiendas de
 * los partners) o la de ese slug.
 */
export function seccionesFiltradas<T extends Pick<SeccionColeccion, "slug" | "partner">>(secciones: T[], ver: string | null): T[] {
  if (!ver) return secciones;
  if (ver === ANCLA_ILUSTRADORES) {
    return [...secciones.filter((s) => !s.partner && esDeIlustradores(s)), ...secciones.filter((s) => s.partner)];
  }
  return secciones.filter((s) => s.slug === ver);
}
