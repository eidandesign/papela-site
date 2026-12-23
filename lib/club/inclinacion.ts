// Matemática del sensor de movimiento de la tarjeta (pura, probada en
// tests/club-tarjeta.test.ts). El hook que escucha al celular es
// components/site/club/useInclinacion.ts.

export const MAX_Y = 18; // tope de rotateY (gamma)
export const MAX_X = 13; // tope de rotateX (beta)
/** Un cambio así de brusco no es la mano: es el sensor dando la vuelta a su escala. */
const BRINCO = 60;

export type Postura = { beta: number; gamma: number };
export type Inclinacion = { rx: number; ry: number };

const acota = (v: number, max: number) => Math.max(-max, Math.min(max, v));
/** Diferencia más corta entre dos ángulos (−180..180). */
export function difAngulo(a: number, b: number) {
  return ((((a - b) % 360) + 540) % 360) - 180;
}

/**
 * Gamma/beta con la celda "pegada" a la pantalla: con el celular acostado los
 * ejes del aparato ya no son los de lo que se ve. `giro` = screen.orientation.angle.
 */
export function ejesDePantalla(p: Postura, giro: number): Postura {
  switch (((giro % 360) + 360) % 360) {
    case 90: return { gamma: p.beta, beta: -p.gamma };
    case 180: return { gamma: -p.gamma, beta: -p.beta };
    case 270: return { gamma: -p.beta, beta: p.gamma };
    default: return p;
  }
}

/** Inclinación de la tarjeta respecto a la postura inicial, ya con topes. */
export function inclinacionDe(actual: Postura, centro: Postura): Inclinacion {
  return {
    ry: acota(difAngulo(actual.gamma, centro.gamma), MAX_Y),
    rx: acota(-difAngulo(actual.beta, centro.beta), MAX_X),
  };
}

/**
 * Con el celular casi vertical, gamma y beta brincan de golpe (±180) aunque la
 * mano no se mueva. El centro se recorre lo mismo y la tarjeta no salta.
 */
export function centroSinBrinco(centro: Postura, previa: Postura, actual: Postura): Postura {
  const db = difAngulo(actual.beta, previa.beta);
  const dg = difAngulo(actual.gamma, previa.gamma);
  if (Math.abs(db) < BRINCO && Math.abs(dg) < BRINCO) return centro;
  return { beta: centro.beta + db, gamma: centro.gamma + dg };
}

/** Filtro paso bajo que da lo mismo a 30 que a 120 lecturas por segundo. */
export function suaviza(previo: Inclinacion, meta: Inclinacion, dtMs: number, tauMs = 110): Inclinacion {
  const k = 1 - Math.exp(-Math.max(0, dtMs) / tauMs);
  return { rx: previo.rx + (meta.rx - previo.rx) * k, ry: previo.ry + (meta.ry - previo.ry) * k };
}
