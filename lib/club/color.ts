// Conversión de color para el selector de la tarjeta (pura, probada en
// tests/club-color.test.ts).

/** h 0..360 · s y v 0..1 */
export type Hsv = { h: number; s: number; v: number };

export function hexAHsv(hex: string): Hsv {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
}

export function hsvAHex({ h, s, v }: Hsv): string {
  const canal = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, "0");
  };
  return `#${canal(5)}${canal(3)}${canal(1)}`;
}

/** "F9C5D8", "#f9c" o "#F9C5D8" → "#f9c5d8"; null si no es un color. */
export function leerHex(texto: string): string | null {
  const t = texto.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(t)) return `#${t}`;
  if (/^[0-9a-f]{3}$/.test(t)) return `#${[...t].map((c) => c + c).join("")}`;
  return null;
}
