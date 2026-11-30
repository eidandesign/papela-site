// ─────────────────────────────────────────────────────────────────────────────
// Cómo se eligen las variaciones de un producto en el panel (ProductDrawer).
//
// Cada variación puede traer `tamano` ("Chica") y `estilo` = modelo o diseño
// ("Reno"). Según lo que cambie entre ellas:
//  - "tamano-modelo": chips de Tamaño + fotos de Modelo (bolsas en 3 tamaños y
//    4 diseños: se eligen por separado y se busca la combinación).
//  - "tamano": solo chips de Tamaño (mismas fotos en todas: no tiene caso
//    mostrar la misma foto repetida).
//  - "modelo": solo fotos de Modelo.
//  - "fotos": como siempre, una miniatura por variación.
// ─────────────────────────────────────────────────────────────────────────────

export interface VariacionOpcion {
  id: string;
  nombre: string;
  tamano?: string | null;
  estilo?: string | null;
  imagen_url: string | null;
  stock: number;
}

export type ModoOpciones = "tamano-modelo" | "tamano" | "modelo" | "fotos";

function limpio(s: string | null | undefined): string | null {
  const t = (s ?? "").trim();
  return t ? t : null;
}

function unicos(valores: (string | null)[]): string[] {
  const out: string[] = [];
  for (const v of valores) if (v && !out.includes(v)) out.push(v);
  return out;
}

export function ejes(vars: readonly VariacionOpcion[]): { tamanos: string[]; estilos: string[] } {
  return {
    tamanos: unicos(vars.map((v) => limpio(v.tamano))),
    estilos: unicos(vars.map((v) => limpio(v.estilo))),
  };
}

export function modoOpciones(vars: readonly VariacionOpcion[]): ModoOpciones {
  const { tamanos, estilos } = ejes(vars);
  const todasConTamano = vars.every((v) => limpio(v.tamano));
  const todasConEstilo = vars.every((v) => limpio(v.estilo));
  if (tamanos.length >= 2 && estilos.length >= 2 && todasConTamano && todasConEstilo) return "tamano-modelo";
  if (tamanos.length >= 2 && todasConTamano && estilos.length <= 1) return "tamano";
  if (estilos.length >= 2 && todasConEstilo && tamanos.length <= 1) return "modelo";
  return "fotos";
}

/**
 * La variación de un tamaño y un modelo. Si esa combinación no existe (o no
 * hay de ese modelo en ese tamaño), la primera del tamaño elegido: cambiar de
 * tamaño nunca deja al cliente sin nada seleccionado.
 */
export function buscarVariacion<V extends VariacionOpcion>(
  vars: readonly V[],
  tamano: string | null,
  estilo: string | null,
): V | null {
  const t = limpio(tamano);
  const e = limpio(estilo);
  return (
    vars.find((v) => limpio(v.tamano) === t && limpio(v.estilo) === e) ??
    (t ? vars.find((v) => limpio(v.tamano) === t) : undefined) ??
    (e ? vars.find((v) => limpio(v.estilo) === e) : undefined) ??
    vars[0] ??
    null
  );
}

/** Foto que representa a un modelo (la primera variación de ese modelo con foto). */
export function fotoDeModelo(vars: readonly VariacionOpcion[], estilo: string, tamano?: string | null): string | null {
  const t = limpio(tamano);
  const delTamano = vars.find((v) => limpio(v.estilo) === estilo && limpio(v.tamano) === t && v.imagen_url);
  return (delTamano ?? vars.find((v) => limpio(v.estilo) === estilo && v.imagen_url))?.imagen_url ?? null;
}

/** ¿Existe (con existencias) ese modelo en ese tamaño? Para atenuar lo que no hay. */
export function hayCombinacion(vars: readonly VariacionOpcion[], tamano: string | null, estilo: string | null): boolean {
  const t = limpio(tamano);
  const e = limpio(estilo);
  return vars.some((v) => (t == null || limpio(v.tamano) === t) && (e == null || limpio(v.estilo) === e) && v.stock > 0);
}
