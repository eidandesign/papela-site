// Buscador del catálogo (/productos): sugiere categorías y productos mientras
// el cliente escribe. Puro, sin React (tests/busqueda-catalogo.test.ts).
//
// Reglas: sin acentos ni mayúsculas; TODAS las palabras deben aparecer (en
// cualquier orden y en cualquier campo: nombre, descripción, colección); una
// palabra cuenta si alguna palabra del producto EMPIEZA con ella ("bols" →
// "Bolsa"), o si va dentro de una palabra larga a partir de 4 letras
// ("navid" en "Navideña"). El nombre pesa más que lo demás.

export function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ]+/g, " ")
    .trim();
}

function palabras(s: string): string[] {
  const n = normalizar(s);
  return n ? n.split(" ") : [];
}

/** Puntos de una palabra buscada contra las palabras de un campo (0 = no aparece). */
function puntosPalabra(buscada: string, campo: string[]): number {
  let mejor = 0;
  for (const w of campo) {
    if (w === buscada) return 3;
    if (w.startsWith(buscada)) mejor = Math.max(mejor, 2);
    else if (buscada.length >= 4 && w.includes(buscada)) mejor = Math.max(mejor, 1);
  }
  return mejor;
}

export interface ProductoBuscable {
  id: string;
  nombre: string;
  descripcion?: string | null;
  /** Colecciones a las que pertenece (títulos), para encontrar "bolsa" o "envolver". */
  colecciones?: string[];
}

/** Productos que coinciden, del más al menos parecido (empate: orden original). */
export function buscarProductos<P extends ProductoBuscable>(productos: readonly P[], consulta: string, limite = 8): P[] {
  const buscadas = palabras(consulta);
  if (buscadas.length === 0) return [];
  const conPuntos: { p: P; puntos: number; i: number }[] = [];
  productos.forEach((p, i) => {
    const nombre = palabras(p.nombre);
    const resto = palabras([p.descripcion ?? "", ...(p.colecciones ?? [])].join(" "));
    let total = 0;
    for (const b of buscadas) {
      const enNombre = puntosPalabra(b, nombre);
      const enResto = puntosPalabra(b, resto);
      if (enNombre === 0 && enResto === 0) return; // falta una palabra: fuera
      total += enNombre * 2 + enResto;
    }
    // Que el nombre EMPIECE con lo escrito lo sube al principio.
    if (normalizar(p.nombre).startsWith(normalizar(consulta))) total += 5;
    conPuntos.push({ p, puntos: total, i });
  });
  conPuntos.sort((a, b) => b.puntos - a.puntos || a.i - b.i);
  return conPuntos.slice(0, limite).map((x) => x.p);
}

/** Categorías (secciones) cuyo título coincide con lo escrito. */
export function buscarSecciones<S extends { titulo: string }>(secciones: readonly S[], consulta: string, limite = 3): S[] {
  const buscadas = palabras(consulta);
  if (buscadas.length === 0) return [];
  return secciones
    .filter((s) => {
      const t = palabras(s.titulo);
      return buscadas.every((b) => puntosPalabra(b, t) > 0);
    })
    .slice(0, limite);
}
