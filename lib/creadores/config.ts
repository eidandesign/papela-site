// Papela Partners (/partners, nov-2026; antes "Creadores en Papela" en
// /creadores, que ahora redirige) — programa de consignación para creadores
// de papelería, ilustración, encuadernación, cerámica, textil y diseño.
//
// Este archivo viaja al navegador (lo usa el formulario): solo datos públicos.
// Las condiciones comerciales son las mismas que la página comunica; si cambian,
// cambian aquí y se sube `CONDICIONES_VERSION` (queda guardada con cada
// postulación para saber qué versión reconoció el creador).

export const CONDICIONES = {
  comisionPapela: 30, // % de cada venta para Papela
  gananciaCreador: 70, // % para el creador
  diasExhibicion: 60, // periodo inicial de exhibición
  historiasPorSemana: 1, // historias mínimas en Instagram por semana
  instagram: "@papela.atelier",
  diasHabilesPago: 5, // pago dentro de los primeros N días hábiles del mes siguiente
} as const;

// Versión del reglamento que acepta el creador con la casilla del formulario
// (se guarda con cada postulación). Sube si cambia una regla de REGLAMENTO.
export const CONDICIONES_VERSION = "partners-2026-11-30";

export const CATEGORIAS = [
  "Papelería",
  "Ilustración",
  "Encuadernación",
  "Cerámica",
  "Textil",
  "Otro",
] as const;

// El reglamento de consignación (12 reglas), con el texto del documento del
// programa. La landing lo muestra UNA vez, en el acordeón de Reglas.
export const REGLAMENTO: { grupo: string; reglas: { titulo: string; texto: string }[] }[] = [
  {
    grupo: "Comisión y precios",
    reglas: [
      {
        titulo: "Comisión del 30%.",
        texto:
          "Papela recibe el 30% del precio final de venta y el creador el 70%. Con un descuento autorizado, ambos se calculan sobre el precio con descuento.",
      },
      {
        titulo: "Precios.",
        texto:
          "El creador fija el precio público. Papela no lo cambia ni aplica descuentos sin su autorización por WhatsApp. Las promociones de Papela (5% por Instagram, Club Creativo) no aplican a productos en consignación.",
      },
    ],
  },
  {
    grupo: "Inventario y pagos",
    reglas: [
      {
        titulo: "Inventario.",
        texto:
          "Cada entrega, resurtido o devolución se registra en el inventario del creador en el admin y se confirma por WhatsApp.",
      },
      {
        titulo: "Pagos mensuales.",
        texto:
          "El corte es el último día del mes. Papela paga el 70% por transferencia, con su reporte, en los primeros 5 días hábiles del mes siguiente. En ventas con tarjeta, la comisión de la terminal se descuenta del pago del creador.",
      },
    ],
  },
  {
    grupo: "Exhibición",
    reglas: [
      { titulo: "Periodo de 60 días", texto: "desde la entrega." },
      {
        titulo: "Renovación.",
        texto:
          "Al día 50 se revisa la rotación. Con 50% o más vendido, Papela ofrece otros 60 días y un resurtido; si no, las piezas se devuelven.",
      },
      {
        titulo: "Muestra.",
        texto:
          "El creador deja al menos una pieza abierta por producto para que los clientes la conozcan y la toquen.",
      },
    ],
  },
  {
    grupo: "Cuidado de las piezas",
    reglas: [
      {
        titulo: "Muestras.",
        texto: "Papela no responde por su desgaste por manipulación normal en tienda.",
      },
      {
        titulo: "Productos a la venta.",
        texto:
          "Si se dañan o se pierden dentro de Papela, Papela los paga como vendidos. No aplica a defectos de fabricación.",
      },
    ],
  },
  {
    grupo: "Promoción",
    reglas: [
      {
        titulo: "Redes.",
        texto:
          "El creador publica al menos una historia por semana etiquetando a @papela.atelier. Si no lo hace, Papela puede no renovar.",
      },
    ],
  },
  {
    grupo: "Cierre",
    reglas: [
      {
        titulo: "Devolución.",
        texto:
          "Papela avisa por WhatsApp y entrega lo no vendido y las muestras en el estado en que estén. Lo que no se recoja en 30 días pasa a bodega; a los 60 días se dona.",
      },
      {
        titulo: "Terminación.",
        texto:
          "Cualquiera de las dos partes puede terminar con 7 días de aviso, sin penalización. Las ventas hasta ese día se pagan en el siguiente corte.",
      },
    ],
  },
];

export const CANTIDADES = ["1 a 5", "6 a 15", "16 a 30", "Más de 30"] as const;

export const BUCKET_FOTOS = "creadores-fotos";

export const FOTOS = {
  max: 5,
  maxBytes: 8 * 1024 * 1024, // = file_size_limit del bucket
  tipos: ["image/jpeg", "image/png", "image/webp"] as const,
  accept: "image/jpeg,image/png,image/webp",
};

export type FotoSubida = {
  path: string;
  nombre: string;
  tipo: string;
  tamano: number;
};

export const LIMITES = {
  nombre: 100,
  marca: 100,
  correo: 150,
  whatsapp: 30,
  redes: 200,
  descripcionMin: 20,
  descripcion: 1500,
  precio: 120,
  portafolio: 300,
  otrasTiendas: 300,
};

/** WhatsApp de Papela (avisos del formulario, como en las reservas de clases). */
export const WHATSAPP_PAPELA = "522211865590";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const esUuid = (v: unknown): v is string =>
  typeof v === "string" && UUID_RE.test(v);

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** WhatsApp: entre 10 y 15 dígitos (con o sin lada internacional). */
export const whatsappValido = (v: string) => {
  const d = v.replace(/\D/g, "");
  return d.length >= 10 && d.length <= 15;
};

/** Carpeta de las fotos de una postulación dentro del bucket. */
export const carpetaPostulacion = (id: string) =>
  `postulaciones/${id.toLowerCase()}/`;
