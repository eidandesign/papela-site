// Geometría y paletas de la tarjeta del Club con foil (puro, probado en
// tests/club-tarjeta.test.ts). El lienzo es FIJO: los óvalos del SVG
// (public/images/club/foil/foil-frente.svg) y los stickers comparten medidas.

export const TARJETA_W = 380;
export const TARJETA_H = 615;

/** Centro de cada óvalo del SVG, en px del lienzo (fila por fila). */
export const OVALOS = [
  { x: 86, y: 205 }, { x: 190, y: 205 }, { x: 294, y: 205 },
  { x: 86, y: 325 }, { x: 190, y: 325 }, { x: 294, y: 325 },
] as const;
/** Donde empiezan los óvalos: nada del encabezado puede pasar de aquí. */
export const OVALOS_TOP = 152;

export type FoilId = "oro" | "rosa" | "plata" | "holo";
/** Rampa del metal: sombra, medio, metal y destello. */
export type Rampa = readonly [string, string, string, string];

export const FOILS: Record<FoilId, { nombre: string; rampa: Rampa }> = {
  oro: { nombre: "Oro", rampa: ["#7a4410", "#c07a1e", "#f3b838", "#fff3b0"] },
  rosa: { nombre: "Oro rosa", rampa: ["#7d3a30", "#c4786a", "#f0ab98", "#ffeae0"] },
  plata: { nombre: "Plata", rampa: ["#5d676e", "#98a4ab", "#d5dee2", "#ffffff"] },
  holo: { nombre: "Holográfico", rampa: ["#8a7fc0", "#9fd0e6", "#f3b4d6", "#ffffff"] },
};
export const FOIL_DEFAULT: FoilId = "oro";

export function foilValido(v: unknown): FoilId {
  return typeof v === "string" && Object.hasOwn(FOILS, v) ? (v as FoilId) : FOIL_DEFAULT;
}

/** Sobre qué papel va el metal: en claro se oscurece, en foto se aclara. */
export type PapelFoil = "oscuro" | "claro" | "foto";

/** Un renglón de texto que se estampa en foil. */
export type TextoFoil = { texto: string; x: number; y: number; px: number; italica?: boolean };

export const NOMBRE_X = 44;
const NOMBRE_TOP = 67; // altura de las mayúsculas a 38 px con la línea base en 94
const NOMBRE_PX = 38;

/**
 * Acomoda el nombre en un máximo de 2 renglones dentro de `ancho`, bajando el
 * tamaño lo necesario (nunca lo corta). `medir` = ancho del texto a 1 px.
 */
export function acomodaNombre(nombre: string, ancho: number, medir: (t: string) => number): TextoFoil[] {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [];
  const completo = palabras.join(" ");
  let lineas = [completo];
  let mayor = medir(completo);
  if (mayor * NOMBRE_PX > ancho) {
    for (let i = 1; i < palabras.length; i++) {
      const par = [palabras.slice(0, i).join(" "), palabras.slice(i).join(" ")];
      const m = Math.max(medir(par[0]), medir(par[1]));
      if (m < mayor) { mayor = m; lineas = par; }
    }
  }
  const px = Math.min(NOMBRE_PX, mayor > 0 ? ancho / mayor : NOMBRE_PX);
  return lineas.map((texto, i) => ({
    texto, px, x: NOMBRE_X, y: NOMBRE_TOP + px * (0.71 + i * 0.975),
  }));
}

export const TEXTO_CLUB: TextoFoil = { texto: "Club Creativo", x: 42, y: 540, px: 40, italica: true };
