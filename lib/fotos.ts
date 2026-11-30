/**
 * Fotos de un producto para la galería del panel y de la ficha: la portada
 * (`imagen_url`) primero y luego las demás de `imagenes`, sin repetir ni vacías.
 * Con una sola foto no hay galería (solo la imagen principal).
 */
export function fotosDe(p: { imagen_url: string | null; imagenes?: string[] | null }): string[] {
  const todas = [p.imagen_url, ...(p.imagenes ?? [])];
  const vistas = new Set<string>();
  const fotos: string[] = [];
  for (const f of todas) {
    const u = (f ?? "").trim();
    if (!u || vistas.has(u)) continue;
    vistas.add(u);
    fotos.push(u);
  }
  return fotos;
}
