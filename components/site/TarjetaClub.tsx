"use client";

// Tarjeta de lealtad del Club Creativo Papela — /club/[token].
// Los DATOS viven en el admin (admin.papela-atelier.com); esta vista los lee
// de su API pública y solo los presenta. Pase VERTICAL de 380×615 con dos
// caras: al frente el nombre y el marco estampados en FOIL (club/FoilCanvas),
// los Papela Coins en tinta, la portada de stickers y la planilla; atrás, el
// logo. El giro, la inclinación y el sensor viven en club/TarjetaGiratoria. El
// miembro puede PERSONALIZAR su tarjeta (foil, papel, fondo, textura y
// "cositas"); la elección se guarda vía PATCH al mismo endpoint.
//
// FONDOS: imágenes reales (public/images/club/fondos) — auras con grano,
// gises pastel, holográficos y glitter. Cada fondo define su tinta (`ink`):
// oscura sobre fondos claros/pastel y clara sobre los saturados/oscuros, y
// toda la tipografía/bordes del pase la heredan vía la variable CSS --ink
// (clases .club-ink-* con color-mix), para que el texto siempre contraste.
// El fondo es DECORATIVO (material del pase); la estructura de la página usa
// los tokens del sitio.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRightIcon, PlusIcon } from "@heroicons/react/24/outline";
import {
  FOILS, FOIL_DEFAULT, NOMBRE_X, OVALOS, TARJETA_W, TEXTO_CLUB, acomodaNombre, foilValido,
  type FoilId, type PapelFoil, type TextoFoil,
} from "@/lib/club/tarjeta-foil";
import FoilCanvas, { cargarFuenteFoil, type FoilRef } from "./club/FoilCanvas";
import TarjetaGiratoria from "./club/TarjetaGiratoria";
import PlanillaClub from "./club/PlanillaClub";
import RascaSticker from "./club/RascaSticker";
import FichaSticker from "./club/FichaSticker";
import SelectorColor from "./club/SelectorColor";
import SelectorPortada from "./club/SelectorPortada";
import { FilaMuestras, MUESTRA, MuestraFondo, OpcionConNombre, SeccionEditor, aroElegido } from "./club/EditorUI";
import MenuClub from "./club/MenuClub";
import {
  PORTADA_SLOTS, clubApi, clubOrigen, copiarTexto, stickerSrc,
  type Catalogo, type MensajeClub, type MisStickers, type SaldoTarjeta, type StickerInfo,
} from "./club/clubTipos";

// ── Personalización (whitelist — debe coincidir con el API del admin) ──

// "color" es el tema LIBRE: el miembro elige 1–2 colores con un picker y el
// fondo es un degradado vivo (animado). Los demás son fondos de imagen fija.
type TemaImagenId =
  | "atardecer" | "aura" | "bruma" | "horizonte"
  | "arcoiris" | "sol" | "vitral"
  | "seda" | "perla" | "opalo" | "destellos" | "tul" | "cuarzo" | "remolino";
// Papeles lisos (color sólido con grano): donde mejor se ve el foil.
type TemaPapelId = "papel-verde" | "papel-crema" | "papel-terracota" | "papel-tinta";
type TemaId = TemaImagenId | TemaPapelId | "color";
type TexturaId = "ninguna" | "puntos" | "rayas" | "cuadricula" | "rombos" | "confeti" | "grano";
// Cosita decorativa: emoji + posición (%) sobre el cuerpo del pase. Sin x/y
// usa la esquina default de su índice; el miembro la acomoda arrastrándola.
type Charm = { e: string; x?: number; y?: number };
// Colores del tema "color": 3 que se mezclan en el degradado (repetir un
// color reduce la mezcla; los 3 iguales = sólido).
type Colores = [string, string, string];
type Estilo = {
  tema: TemaId;
  foil: FoilId;
  textura: TexturaId;
  charms: Charm[];
  colores: Colores;
  // Ids de los coleccionables que el miembro puso en los óvalos de la portada.
  // Vacío = todavía no elige; la tarjeta los rellena sola (ver portadaEfectiva).
  portada: number[];
};

const COLORES_DEFAULT: Colores = ["#f9c5d8", "#9ec5f7", "#fff3b0"];
const ESTILO_DEFAULT: Estilo = { tema: "atardecer", foil: FOIL_DEFAULT, textura: "ninguna", charms: [], colores: COLORES_DEFAULT, portada: [] };

type Tema = {
  nombre: string;
  ink: string;  // tinta del texto/bordes sobre este fondo
  claro: boolean; // fondo claro → el foil se oscurece para leerse
  grupo: "aura" | "arte" | "brillo" | "papel";
  color: string; // color dominante — se ve mientras carga la imagen
};

// Los fondos son FOTOS (public/images/club/fondos/<id>.jpg) elegidas por
// Papela: auras con grano, holográficos, glitter. `<id>-thumb.jpg` es la
// miniatura del editor (~3KB) para no cargar los 14 fondos completos.
function fondoSrc(id: TemaImagenId, thumb = false) {
  return `/images/club/fondos/${id}${thumb ? "-thumb" : ""}.jpg`;
}

const PAPELES: Record<TemaPapelId, Tema> = {
  "papel-verde":     { nombre: "Verde",     grupo: "papel", ink: "#f3e6cf", claro: false, color: "#12535c" },
  "papel-crema":     { nombre: "Cremita",   grupo: "papel", ink: "#403c3c", claro: true,  color: "#f3e6cf" },
  "papel-terracota": { nombre: "Terracota", grupo: "papel", ink: "#fbeedd", claro: false, color: "#8c482a" },
  "papel-tinta":     { nombre: "Tinta",     grupo: "papel", ink: "#f3e6cf", claro: false, color: "#0b2f4d" },
};
const esPapel = (t: TemaId): t is TemaPapelId => t in PAPELES;

const TEMAS: Record<TemaImagenId, Tema> = {
  // ── Auras (degradados difusos con grano) ──
  atardecer: { nombre: "Atardecer", grupo: "aura", ink: "#ffffff", claro: false, color: "#e0637a" },
  aura:      { nombre: "Aura",      grupo: "aura", ink: "#403c3c", claro: true,  color: "#ef7fa0" },
  bruma:     { nombre: "Bruma",     grupo: "aura", ink: "#403c3c", claro: true,  color: "#9aa7d8" },
  horizonte: { nombre: "Horizonte", grupo: "aura", ink: "#ffffff", claro: false, color: "#5d7fa8" },

  // ── Arte (rayos y vitral — hechos a mano) ──
  arcoiris: { nombre: "Arcoíris", grupo: "arte", ink: "#403c3c", claro: true, color: "#f2a86e" },
  sol:      { nombre: "Sol",      grupo: "arte", ink: "#403c3c", claro: true, color: "#f2b7c9" },
  vitral:   { nombre: "Vitral",   grupo: "arte", ink: "#403c3c", claro: true, color: "#f2917c" },

  // ── Brillos (holográficos y glitter) ──
  seda:      { nombre: "Seda",      grupo: "brillo", ink: "#403c3c", claro: true, color: "#cfd8f2" },
  perla:     { nombre: "Perla",     grupo: "brillo", ink: "#403c3c", claro: true, color: "#b8cdf0" },
  opalo:     { nombre: "Ópalo",     grupo: "brillo", ink: "#403c3c", claro: true, color: "#cbd5ee" },
  destellos: { nombre: "Destellos", grupo: "brillo", ink: "#403c3c", claro: true, color: "#e8c7e0" },
  tul:       { nombre: "Tul",       grupo: "brillo", ink: "#403c3c", claro: true, color: "#e9c2d8" },
  cuarzo:    { nombre: "Cuarzo",    grupo: "brillo", ink: "#403c3c", claro: true, color: "#d998b8" },
  remolino:  { nombre: "Remolino",  grupo: "brillo", ink: "#403c3c", claro: true, color: "#bcd0e6" },
};

// Un tema guardado con un id viejo (o basura) cae al default sin romper.
function temaValido(t: unknown): TemaId {
  return t === "color" || (typeof t === "string" && (Object.hasOwn(TEMAS, t) || Object.hasOwn(PAPELES, t))) ? (t as TemaId) : ESTILO_DEFAULT.tema;
}

const HEX_RE = /^#[0-9a-f]{6}$/i;
// Acepta lo guardado con 1, 2 o 3 colores y siempre regresa 3 (rellena
// repitiendo el último para que el degradado no cambie de carácter).
function coloresValidos(v: unknown): Colores {
  const hex = (Array.isArray(v) ? v : []).filter((c): c is string => typeof c === "string" && HEX_RE.test(c));
  const c1 = hex[0] ?? COLORES_DEFAULT[0];
  const c2 = hex[1] ?? hex[0] ?? COLORES_DEFAULT[1];
  return [c1, c2, hex[2] ?? c2];
}

// Luminancia relativa (WCAG) — decide la tinta sobre el color elegido:
// oscura en fondos claros, blanca en fondos oscuros (regla de la tarjeta).
function luminancia(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(((n >> 16) & 255) / 255) + 0.7152 * f(((n >> 8) & 255) / 255) + 0.0722 * f((n & 255) / 255);
}

// Color sólido elegido por el miembro = tema "color" con los tres iguales. Así
// se guarda sin campos nuevos en el admin; se pinta como los papeles lisos.
const esSolido = (c: Colores) => c.every((x) => x.toLowerCase() === c[0].toLowerCase());

// Colores para "Tu color": un sólido no es una mezcla, así que ahí se ven los default.
const mezcla = (c: Colores): Colores => (esSolido(c) ? COLORES_DEFAULT : c);

// Tema efectivo del tema LIBRE: tinta y blend según qué tan claros son los
// colores elegidos (el degradado en sí se pinta en la capa de fondo).
function temaColor(colores: Colores): Tema {
  if (esSolido(colores)) {
    // Sin mezcla se elige la tinta que más contrasta (0.27 = donde se igualan).
    const claro = luminancia(colores[0]) > 0.27;
    return { nombre: "Tu sólido", grupo: "papel", ink: claro ? "#403c3c" : "#ffffff", claro, color: colores[0] };
  }
  const claro = colores.reduce((s, c) => s + luminancia(c), 0) / colores.length > 0.4;
  return { nombre: "Tu color", grupo: "aura", ink: claro ? "#403c3c" : "#ffffff", claro, color: colores[0] };
}

// Degradado base con los primeros 2 colores (manchas difusas estilo aura).
// El TERCER color no vive aquí: es una mancha en su propia capa que ORBITA
// la tarjeta (ver .club-orbita), paseándose por las esquinas.
function gradienteColores([c1, c2]: Colores) {
  return (
    `radial-gradient(120% 90% at 18% 12%, ${c1}, transparent 60%), ` +
    `radial-gradient(110% 90% at 88% 30%, ${c2}, transparent 60%), ` +
    `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`
  );
}

// Muestra del metal en el editor.
function muestraFoil(f: FoilId) {
  if (f === "holo") return "linear-gradient(135deg,#f7b6d8,#b9a8f0,#9fdcec,#fdf0b0,#f7b6d8)";
  const [a, b, c, d] = FOILS[f].rampa;
  return `linear-gradient(135deg,${b},${c} 32%,${d} 48%,${c} 62%,${a})`;
}

// Editor: hoja inferior en celular, panel a la derecha desde 768 px. La tarjeta
// ocupa el resto (las medidas de los dos van de la mano).
const LUGAR_EDITOR =
  "inset-x-0 bottom-0 h-[max(48dvh,360px)] rounded-t-3xl md:left-auto md:right-4 md:top-4 md:bottom-4 md:h-auto md:w-[400px] md:rounded-3xl";
const LUGAR_TARJETA = "inset-x-0 top-0 h-[calc(100dvh-max(48dvh,360px))] md:h-dvh md:right-[416px]";
type PestanaEditor = "foil" | "fondo" | "textura" | "cositas";
const PESTANAS_EDITOR: { id: PestanaEditor; nombre: string }[] = [
  { id: "fondo", nombre: "Fondo" },
  { id: "textura", nombre: "Textura" },
  { id: "foil", nombre: "Foil" },
  { id: "cositas", nombre: "Cositas" },
];

const GRUPOS_TEMA: { titulo: string; grupo: Tema["grupo"] }[] = [
  { titulo: "Auras", grupo: "aura" },
  { titulo: "Arte", grupo: "arte" },
  { titulo: "Brillos", grupo: "brillo" },
];

// Ruido SVG para la textura "grano" (con color, se mezcla en overlay).
const GRANO_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

// Ruido DENSO para el tema de color (las fotos ya traen su propio grano):
// desaturado y con más octavas — imita la arenilla de los pósters riso.
const GRANO_COLOR_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23g)' opacity='0.8'/%3E%3C/svg%3E\")";

// Fibra del papel liso, suave (la del prototipo aprobado).
const GRANO_PAPEL_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23g)'/%3E%3C/svg%3E\")";

// Patrones dibujados con currentColor (la capa hereda --ink), así se ven
// tanto en fondos oscuros como claros. `opacidad` calibra cada patrón.
type Textura = { nombre: string; style: React.CSSProperties | null; opacidad?: number; overlay?: boolean };

const TEXTURAS: Record<TexturaId, Textura> = {
  ninguna: { nombre: "Lisa", style: null },
  puntos: {
    nombre: "Puntitos", opacidad: 0.35,
    style: {
      backgroundImage: "radial-gradient(currentColor 1.2px, transparent 1.7px)",
      backgroundSize: "16px 16px",
    },
  },
  rayas: {
    nombre: "Rayitas", opacidad: 0.16,
    style: {
      backgroundImage: "repeating-linear-gradient(45deg, currentColor 0 10px, transparent 10px 26px)",
    },
  },
  cuadricula: {
    nombre: "Cuadrícula", opacidad: 0.22,
    style: {
      backgroundImage:
        "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
      backgroundSize: "22px 22px",
    },
  },
  rombos: {
    nombre: "Rombos", opacidad: 0.25,
    style: {
      backgroundImage:
        "repeating-linear-gradient(45deg, currentColor 0 1.5px, transparent 1.5px 18px), repeating-linear-gradient(-45deg, currentColor 0 1.5px, transparent 1.5px 18px)",
    },
  },
  confeti: {
    nombre: "Confeti", opacidad: 0.4,
    style: {
      backgroundImage:
        "radial-gradient(currentColor 1.6px, transparent 2.2px), radial-gradient(currentColor 1px, transparent 1.5px), radial-gradient(currentColor 2.2px, transparent 2.8px)",
      backgroundSize: "26px 26px, 26px 26px, 34px 34px",
      backgroundPosition: "0 0, 13px 9px, 7px 21px",
    },
  },
  grano: { nombre: "Grano", opacidad: 0.9, overlay: true, style: { backgroundImage: GRANO_URI } },
};

const CHARMS = ["🌷", "🎀", "✨", "🧵", "🍓", "🌙", "🦋", "🍰", "🐚", "🍒"];
const MAX_CHARMS = 4;
// Posiciones default al agregar una cosita (esquinas de la zona de sellos,
// en % del cuerpo del pase) y giro fijo por índice (look pegado a mano).
const CHARM_POS_DEFAULT = [
  { x: 8, y: 34 }, { x: 92, y: 32 }, { x: 9, y: 58 }, { x: 91, y: 60 },
];
const CHARM_GIROS = [-14, 10, 8, -10];

// El API puede devolver charms como strings (formato viejo) u objetos {e,x,y}.
function normalizaCharms(v: unknown): Charm[] {
  if (!Array.isArray(v)) return [];
  return v
    .flatMap((c): Charm[] => {
      if (typeof c === "string") return CHARMS.includes(c) ? [{ e: c }] : [];
      if (c && typeof c === "object") {
        const o = c as { e?: unknown; x?: unknown; y?: unknown };
        if (typeof o.e === "string" && CHARMS.includes(o.e)) {
          return [{
            e: o.e,
            x: typeof o.x === "number" ? o.x : undefined,
            y: typeof o.y === "number" ? o.y : undefined,
          }];
        }
      }
      return [];
    })
    .slice(0, MAX_CHARMS);
}

// Ids de la portada: enteros positivos, sin repetidos, máximo PORTADA_SLOTS.
function portadaValida(v: unknown): number[] {
  if (!Array.isArray(v)) return [];
  const ids = v.filter((n): n is number => Number.isInteger(n) && (n as number) > 0);
  return [...new Set(ids)].slice(0, PORTADA_SLOTS);
}

// Respaldo local de la portada: el admin sanea el estilo con whitelist, así
// que hasta que despliegue el campo `portada` la elección se guarda aquí para
// que no se pierda al recargar. Cuando el servidor la devuelva, manda él.
const CLAVE_PORTADA = (token: string) => `papela_club_portada_${token}`;
function portadaLocal(token: string): number[] {
  try { return portadaValida(JSON.parse(localStorage.getItem(CLAVE_PORTADA(token)) ?? "[]")); }
  catch { return []; }
}
function guardaPortadaLocal(token: string, ids: number[]) {
  try { localStorage.setItem(CLAVE_PORTADA(token), JSON.stringify(ids)); } catch { /* storage bloqueado */ }
}

type Tarjeta = {
  nombre: string;
  desde: string;
  numero: string;
  estilo: Estilo;
  stickers?: MisStickers;
  saldo?: SaldoTarjeta;
};

// Papela Coins (cashback en MXN) tal como se ven en el pase: $148.50 / $2,500.
function fmtCoins(centavos: number) {
  const pesos = centavos / 100;
  return pesos.toLocaleString("es-MX", {
    style: "currency", currency: "MXN",
    minimumFractionDigits: Number.isInteger(pesos) ? 0 : 2, maximumFractionDigits: 2,
  });
}

// Renglones que se estampan en foil al frente. El nombre usa lo que deja libre
// el saldo, así que se acomoda cuando ya se sabe cuánto mide ese bloque.
function useTextosFrente(nombre: string | undefined, saldoTexto: string) {
  const saldoRef = useRef<HTMLDivElement>(null);
  const [textos, setTextos] = useState<TextoFoil[]>([]);
  useLayoutEffect(() => {
    if (!nombre) return;
    let vivo = true;
    cargarFuenteFoil().then(() => {
      const ctx = document.createElement("canvas").getContext("2d");
      const saldo = saldoRef.current;
      if (!vivo || !ctx || !saldo) return;
      ctx.font = '400 100px "PP Editorial New", Georgia, serif';
      const ancho = TARJETA_W - NOMBRE_X * 2 - saldo.offsetWidth - 16;
      setTextos([...acomodaNombre(nombre, ancho, (t) => ctx.measureText(t).width / 100), TEXTO_CLUB]);
    });
    return () => { vivo = false; };
  }, [nombre, saldoTexto]);
  return { saldoRef, textos };
}

// prefers-reduced-motion como store externo (evita setState dentro del efecto).
function subscribeReducida(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducida,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false, // SSR: asumir movimiento normal
  );
}

// ¿Cabe el editor a un lado? Decide por dónde entra (abajo o por la derecha).
const ANCHO = "(min-width: 768px)";
function subscribeAncho(cb: () => void) {
  const mq = window.matchMedia(ANCHO);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const useAncho = () => useSyncExternalStore(subscribeAncho, () => window.matchMedia(ANCHO).matches, () => false);

// Capas decorativas del pase: textura del papel.
function DecorBloque({ estilo }: { estilo: Estilo }) {
  const textura = TEXTURAS[estilo.textura];
  return (
    <>
      {/* Sin grano extra encima: las fotos de fondo ya traen su propia
          textura y taparlas baja la resolución percibida. */}
      {textura.style && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none"
          style={{
            ...textura.style,
            color: "var(--ink)",
            opacity: textura.opacidad,
            ...(textura.overlay ? { mixBlendMode: "overlay" as const } : {}),
          }} />
      )}
    </>
  );
}

export default function TarjetaClub() {
  const { token } = useParams<{ token: string }>();
  // El admin, salvo /club/demo (tarjeta de prueba servida por el propio sitio).
  const origen = clubOrigen(token);
  const ADMIN_API = clubApi(token);
  const [tarjeta, setTarjeta] = useState<Tarjeta | null>(null);
  const [estado, setEstado] = useState<"cargando" | "ok" | "error">("cargando");
  const [estilo, setEstilo] = useState<Estilo>(ESTILO_DEFAULT);
  const reducida = useReducedMotion();
  const ancho = useAncho();

  // Álbum de coleccionables: catálogo público (cacheado en CDN) + overlays.
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const [planilla, setPlanilla] = useState(false);
  // Ficha abierta desde el preview de la tarjeta (misma que la de la planilla).
  const [ficha, setFicha] = useState<StickerInfo | null>(null);
  // Selector de portada (se abre desde un óvalo libre).
  const [selector, setSelector] = useState(false);
  // Menú de la tarjeta (pastilla glass del header).
  const [menu, setMenu] = useState(false);
  const [rascando, setRascando] = useState(false);
  const [compartido, setCompartido] = useState(false);

  // Campana de notificaciones: mensajes del negocio + aviso de pendientes.
  // Qué mensajes ya vio vive en localStorage por token (si el storage está
  // bloqueado, la campana funciona igual, solo sin memoria).
  const [mensajes, setMensajes] = useState<MensajeClub[]>([]);
  const [campana, setCampana] = useState(false);
  const [leidos, setLeidos] = useState<string[]>(() => {
    if (typeof window === "undefined" || !token) return [];
    try {
      const raw = JSON.parse(localStorage.getItem(`papela_club_notifs_${token}`) ?? "{}");
      return Array.isArray(raw.leidos) ? raw.leidos : [];
    } catch { return []; }
  });

  function guardaLeidos(ids: string[]) {
    setLeidos(ids);
    try { localStorage.setItem(`papela_club_notifs_${token}`, JSON.stringify({ leidos: ids })); } catch { /* idem */ }
  }

  // Aviso de sorpresas por rascar: aparece SOBRE la tarjeta y se va solo a los
  // 3 s. `avisoOcultoEn` guarda con cuántos pendientes se fue, para que vuelva
  // a salir si llega otro (o si rasca uno). Se congela mientras el puntero o el
  // teclado están encima, para que nadie lo pierda a media intención.
  const [avisoOcultoEn, setAvisoOcultoEn] = useState<number | null>(null);
  const [avisoRetenido, setAvisoRetenido] = useState(false);

  useEffect(() => {
    fetch(`${ADMIN_API}/mensajes`)
      .then((res) => res.json())
      .then((json) => { if (Array.isArray(json?.mensajes)) setMensajes(json.mensajes); })
      .catch(() => {});
  }, [ADMIN_API]);

  // Editor de personalización (hoja inferior, con la tarjeta a la vista)
  const [editor, setEditor] = useState(false);
  const [pestana, setPestana] = useState<PestanaEditor>("fondo");
  const hojaRef = useRef<HTMLDivElement>(null);
  // Selector de color abierto dentro del editor. `antes` = el draft al abrirlo,
  // para que "Atrás" deje todo como estaba.
  const [picker, setPicker] = useState<{ indice: number | "solido"; antes: Estilo } | null>(null);
  // Con el editor abierto: la página no se desliza y el foco entra a la hoja.
  useEffect(() => {
    if (!editor) return;
    const raiz = document.documentElement;
    const previo = raiz.style.overflow;
    raiz.style.overflow = "hidden";
    hojaRef.current?.focus({ preventScroll: true });
    return () => { raiz.style.overflow = previo; };
  }, [editor]);
  const [draft, setDraft] = useState<Estilo>(ESTILO_DEFAULT);
  // Aviso si el guardado en segundo plano falla (el modal cierra al instante).
  const [avisoGuardar, setAvisoGuardar] = useState<string | null>(null);

  // Foil de cada cara: lo pinta el loop de TarjetaGiratoria. Al cambiar una
  // máscara se pide otro cuadro (con movimiento reducido no hay loop corriendo).
  const foilFrente = useRef<FoilRef>(null);
  const foilReverso = useRef<FoilRef>(null);
  const despertarRef = useRef<(() => void) | null>(null);
  const despertar = useCallback(() => despertarRef.current?.(), []);

  // Arrastre de cositas: índice en drag + espejo del estilo para persistir al soltar.
  const cuerpoRef = useRef<HTMLDivElement>(null);
  const dragIdx = useRef<number | null>(null);
  const [moviendoCharm, setMoviendoCharm] = useState(false);
  const estiloRef = useRef(estilo);
  useEffect(() => { estiloRef.current = estilo; }, [estilo]);

  const cargarTarjeta = useCallback(() => {
    if (!token) return;
    fetch(`${ADMIN_API}/${token}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        setTarjeta(json);
        setEstilo(
          json.estilo
            ? {
                ...ESTILO_DEFAULT,
                ...json.estilo,
                tema: temaValido(json.estilo.tema),
                foil: foilValido(json.estilo.foil),
                colores: coloresValidos(json.estilo.colores),
                charms: normalizaCharms(json.estilo.charms),
                // El admin todavía puede no conocer `portada` (sanea con
                // whitelist): mientras tanto vale el respaldo local.
                portada: portadaValida(json.estilo.portada ?? portadaLocal(token)),
              }
            : ESTILO_DEFAULT,
        );
        setEstado("ok");
      })
      .catch(() => setEstado("error"));
  }, [token, ADMIN_API]);

  useEffect(() => { cargarTarjeta(); }, [cargarTarjeta]);

  // Catálogo del álbum (sin datos personales, cacheable).
  useEffect(() => {
    fetch(`${ADMIN_API}/stickers`)
      .then((res) => res.json())
      .then((json) => { if (json?.stickers) setCatalogo(json); })
      .catch(() => {});
  }, [ADMIN_API]);

  function abrirEditor() {
    setDraft(estilo);
    setPestana("fondo");
    setPicker(null);
    setAvisoGuardar(null);
    setEditor(true);
  }

  // Abre el selector ya con ese color puesto en la tarjeta: el sólido parte del
  // tono que trae ahora; el degradado, de su mezcla.
  function abrirPicker(indice: number | "solido") {
    setPicker({ indice, antes: draft });
    const c = tema.color;
    setDraft((d) => ({ ...d, tema: "color", colores: indice === "solido" ? [c, c, c] : mezcla(d.colores) }));
  }
  function ponColor(hex: string) {
    if (!picker) return;
    const { indice } = picker;
    setDraft((d) => ({
      ...d,
      colores: indice === "solido" ? [hex, hex, hex] : (d.colores.map((c, j) => (j === indice ? hex : c)) as Colores),
    }));
  }
  const cancelarPicker = useCallback(() => {
    if (picker) setDraft(picker.antes);
    setPicker(null);
  }, [picker]);

  // Escape regresa un paso: del selector de color al editor, y del editor fuera.
  useEffect(() => {
    if (!editor) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (picker) cancelarPicker();
      else setEditor(false);
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [editor, picker, cancelarPicker]);

  // Persiste el estilo en segundo plano; si falla, avisa bajo la tarjeta.
  function patchEstilo(nuevo: Estilo) {
    fetch(`${ADMIN_API}/${token}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estilo: nuevo }),
    })
      .then((res) => {
        if (res.status === 404) throw new Error("Este link ya no es válido — pide uno nuevo en Papela Atelier.");
        if (!res.ok) throw new Error();
      })
      .catch((e: unknown) => {
        setAvisoGuardar(
          (e as Error)?.message || "No se pudo guardar tu personalización — revisa tu conexión e intenta de nuevo.",
        );
      });
  }

  // Guardar cierra el modal AL INSTANTE (optimista): la tarjeta ya se ve con
  // el draft por el preview en vivo, y el PATCH corre en segundo plano.
  function guardarEstilo() {
    setEstilo(draft);
    setEditor(false);
    setAvisoGuardar(null);
    patchEstilo(draft);
  }

  // ── Arrastre de cositas sobre el cuerpo del pase ──
  // Con el editor abierto mueve el DRAFT (se guarda o se cancela con lo demás);
  // cerrado mueve el estilo real y se persiste al soltar.
  function moverCharm(i: number, x: number, y: number) {
    (editor ? setDraft : setEstilo)((s) => ({
      ...s,
      charms: s.charms.map((c, j) => (j === i ? { ...c, x, y } : c)),
    }));
  }

  // El drag va con listeners en window (patrón clásico): más confiable que
  // setPointerCapture y sigue funcionando si el dedo/cursor sale del emoji.
  function charmPointerDown(i: number) {
    return (e: React.PointerEvent<HTMLSpanElement>) => {
      e.preventDefault(); // sin selección de texto ni drag nativo del emoji
      e.stopPropagation();
      dragIdx.current = i;
      setMoviendoCharm(true); // la tarjeta se queda quieta mientras tanto

      const alMover = (ev: PointerEvent) => {
        const idx = dragIdx.current;
        if (idx === null || !cuerpoRef.current) return;
        const r = cuerpoRef.current.getBoundingClientRect();
        const x = Math.min(96, Math.max(4, ((ev.clientX - r.left) / r.width) * 100));
        const y = Math.min(96, Math.max(4, ((ev.clientY - r.top) / r.height) * 100));
        moverCharm(idx, Math.round(x * 10) / 10, Math.round(y * 10) / 10);
      };
      const alSoltar = () => {
        window.removeEventListener("pointermove", alMover);
        window.removeEventListener("pointerup", alSoltar);
        window.removeEventListener("pointercancel", alSoltar);
        setMoviendoCharm(false);
        if (dragIdx.current === null) return;
        dragIdx.current = null;
        if (editor) return;
        // setTimeout: deja que React confirme la última posición en estiloRef.
        setTimeout(() => patchEstilo(estiloRef.current), 0);
      };
      window.addEventListener("pointermove", alMover);
      window.addEventListener("pointerup", alSoltar);
      window.addEventListener("pointercancel", alSoltar);
    };
  }

  const misStickers = tarjeta?.stickers ?? { obtenidos: 0, pendientes: 0, album: [] };
  const albumTotal = catalogo?.total ?? 100;

  // ── Portada: los óvalos de la tarjeta ──
  // Son los coleccionables que el MIEMBRO elige (hasta PORTADA_SLOTS). Mientras
  // no elija ninguno se rellenan solos con los suyos —premios primero, para que
  // los vea al abrir la tarjeta— y así nunca se ve vacía; en cuanto toca un
  // espacio o quita uno, su elección manda.
  const propiosOrdenados = (catalogo?.stickers ?? [])
    .filter((s) => misStickers.album.some((a) => a.id === s.id))
    .sort((a, b) => a.orden - b.orden);
  const porIdCatalogo = new Map((catalogo?.stickers ?? []).map((s) => [s.id, s]));
  const autoPortada = [
    ...propiosOrdenados.filter((s) => misStickers.detalles?.[s.id]?.premio),
    ...propiosOrdenados.filter((s) => !misStickers.detalles?.[s.id]?.premio),
  ].slice(0, PORTADA_SLOTS);
  // Un id elegido que ya no esté en el álbum (regalado) simplemente se cae.
  const elegidos = estilo.portada
    .map((id) => porIdCatalogo.get(id))
    .filter((s): s is StickerInfo => !!s && misStickers.album.some((a) => a.id === s.id));
  const portadaStickers = elegidos.length > 0 ? elegidos : autoPortada;
  // Lo que se puede poner en un espacio libre: lo suyo que no está ya arriba.
  const disponiblesPortada = propiosOrdenados.filter(
    (s) => !portadaStickers.some((p) => p.id === s.id),
  );

  // Escribe la portada (optimista) y la persiste. El respaldo local cubre el
  // caso de que el admin aún no acepte el campo.
  function guardarPortada(ids: number[]) {
    const nuevo = { ...estilo, portada: ids };
    setEstilo(nuevo);
    guardaPortadaLocal(token, ids);
    patchEstilo(nuevo);
  }

  // Poner/quitar un sticker de la portada. La primera edición materializa el
  // relleno automático para que no se reacomode solo después.
  function alternarPortada(id: number) {
    const base = portadaStickers.map((s) => s.id);
    guardarPortada(base.includes(id) ? base.filter((x) => x !== id) : [...base, id].slice(0, PORTADA_SLOTS));
  }

  // Acción de portada para la ficha de un sticker (solo si ya es suyo).
  const accionPortada = (id: number) =>
    misStickers.album.some((a) => a.id === id)
      ? {
          dentro: portadaStickers.some((s) => s.id === id),
          llena: portadaStickers.length >= PORTADA_SLOTS,
          alternar: () => alternarPortada(id),
        }
      : undefined;

  // El aviso vive 3 s y se va; después queda en la campana, que lo lista
  // mientras haya pendientes.
  const avisoVisible = misStickers.pendientes > 0 && avisoOcultoEn !== misStickers.pendientes;
  const noLeidos =
    mensajes.filter((m) => !leidos.includes(m.id)).length +
    (misStickers.pendientes > 0 ? 1 : 0);

  // El reloj de los 3 s: se reinicia si cambian los pendientes y se pausa
  // mientras el aviso está retenido (puntero encima o foco dentro).
  useEffect(() => {
    if (!avisoVisible || avisoRetenido) return;
    const t = setTimeout(() => setAvisoOcultoEn(misStickers.pendientes), 3000);
    return () => clearTimeout(t);
  }, [avisoVisible, avisoRetenido, misStickers.pendientes]);

  function abrirCampana() {
    setCampana(true);
    // Abrir la campana marca los mensajes como leídos (el aviso de pendientes
    // no se "lee": sigue contando hasta que se rasquen).
    const vistos = [...new Set([...leidos, ...mensajes.map((m) => m.id)])];
    if (vistos.length !== leidos.length) guardaLeidos(vistos);
  }
  // El pase se pinta con el DRAFT mientras el editor está abierto (preview en vivo).
  const vista = editor ? draft : estilo;
  const tema = vista.tema === "color" ? temaColor(vista.colores) : esPapel(vista.tema) ? PAPELES[vista.tema] : TEMAS[vista.tema];
  const solidoLibre = vista.tema === "color" && esSolido(vista.colores);
  const liso = solidoLibre || esPapel(vista.tema);
  const papelFoil: PapelFoil = tema.claro ? "claro" : liso ? "oscuro" : "foto";
  // Relleno tenue de los óvalos, según el fondo.
  const hueco = liso
    ? (tema.claro ? "rgba(18,83,92,.09)" : "rgba(243,230,207,.10)")
    : (tema.claro ? "rgba(255,255,255,.28)" : "rgba(255,255,255,.16)");

  const coins = fmtCoins(tarjeta?.saldo?.disponibleCentavos ?? 0);
  const { saldoRef, textos } = useTextosFrente(tarjeta?.nombre, coins);
  // Cambiar foil o fondo también necesita otro cuadro.
  useEffect(() => { despertar(); }, [vista.foil, papelFoil, despertar]);

  // Compartir la tarjeta (elección del miembro): share nativo o copiar link.
  async function compartir() {
    const data = { title: "Mi tarjeta del Club Creativo Papela", url: window.location.href };
    if (navigator.share) {
      navigator.share(data).catch(() => {});
    } else if (await copiarTexto(window.location.href)) {
      setCompartido(true);
      setTimeout(() => setCompartido(false), 2000);
    }
  }

  // Fondo del papel: el mismo en las dos caras.
  const fondo = (
    <>
      {/* Fondo: foto FIJA (sin zoom ni deriva, conserva su resolución)
          o, en "Tu color", degradado CSS con deriva viva. */}
      {liso ? (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: GRANO_PAPEL_URI, mixBlendMode: "soft-light", opacity: 0.34 }} />
      ) : vista.tema === "color" ? (
        <>
          <div
            aria-hidden="true"
            className={`absolute -inset-[25%] pointer-events-none ${reducida ? "" : "club-fondo-anim"}`}
            style={{ background: gradienteColores(vista.colores) }}
          />
          {/* Tercer color: mancha difusa GRANDE que deambula por la
              tarjeta (X y Y desacoplados = camino casi aleatorio) */}
          <div
            aria-hidden="true"
            className={`absolute -inset-[25%] pointer-events-none ${reducida ? "" : "club-orbita-x"}`}
          >
            <div
              className={`absolute inset-0 ${reducida ? "" : "club-orbita-y"}`}
              style={{ background: `radial-gradient(62% 52% at 50% 50%, ${vista.colores[2]}, transparent 72%)` }}
            />
          </div>
          {/* Grano en dos capas: overlay marca el contraste y la capa
              normal (tenue) garantiza arenilla visible sobre
              cualquier color, claro u oscuro. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundImage: GRANO_COLOR_URI, mixBlendMode: "overlay", opacity: 0.75 }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundImage: GRANO_COLOR_URI, opacity: 0.16 }}
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: tema.color,
            backgroundImage: `url(${fondoSrc(vista.tema as TemaImagenId)})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      )}
      <DecorBloque estilo={vista} />
    </>
  );

  // Cositas decorativas: se arrastran sobre todo el frente.
  const charms = vista.charms.map((c, i) => {
    const def = CHARM_POS_DEFAULT[i % CHARM_POS_DEFAULT.length];
    return (
      <span
        key={`${c.e}-${i}`}
        role="button"
        aria-label={`Mover ${c.e}`}
        onPointerDown={charmPointerDown(i)}
        className="absolute z-10 text-2xl cursor-grab active:cursor-grabbing drop-shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
        style={{
          left: `${c.x ?? def.x}%`,
          top: `${c.y ?? def.y}%`,
          transform: `translate(-50%, -50%) rotate(${CHARM_GIROS[i % CHARM_GIROS.length]}deg)`,
          touchAction: "none",
        }}
      >
        {c.e}
      </span>
    );
  });

  return (
    <main className="min-h-screen bg-[var(--color-bg)] flex flex-col items-center px-5 pt-8 pb-16">
      <style>{`
        /* Los fondos de FOTO van fijos (sin deriva ni zoom) para conservar su
           resolución. El tema "Tu color" es CSS puro, ahí sí: el degradado
           deriva por el pase (aura viva). */
        @keyframes club-fondo-drift {
          0%   { transform: translate(-6%, -4%) rotate(-3deg) scale(1.06); }
          33%  { transform: translate(5%, -2%) rotate(2.5deg) scale(1.14); }
          66%  { transform: translate(-2%, 5%) rotate(-1.5deg) scale(1.18); }
          100% { transform: translate(-6%, -4%) rotate(-3deg) scale(1.06); }
        }
        .club-fondo-anim { animation: club-fondo-drift 9s ease-in-out infinite; }
        /* La mancha del TERCER color deambula por la tarjeta: X y Y van en
           animaciones SEPARADAS con duraciones que no son múltiplos (31s/23s),
           así el recorrido combinado tarda ~12 min en repetirse — se siente
           aleatorio, lento y orgánico. Puntos irregulares a propósito. */
        @keyframes club-orbita-x {
          0%   { transform: translateX(-28%); }
          30%  { transform: translateX(12%); }
          55%  { transform: translateX(30%); }
          80%  { transform: translateX(-10%); }
          100% { transform: translateX(-28%); }
        }
        @keyframes club-orbita-y {
          0%   { transform: translateY(-26%) scale(1); }
          25%  { transform: translateY(8%) scale(1.16); }
          50%  { transform: translateY(28%) scale(0.9); }
          70%  { transform: translateY(-6%) scale(1.1); }
          100% { transform: translateY(-26%) scale(1); }
        }
        .club-orbita-x { animation: club-orbita-x 31s ease-in-out infinite; }
        .club-orbita-y { animation: club-orbita-y 23s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .club-fondo-anim { animation: none; }
          .club-orbita-x { animation: none; }
          .club-orbita-y { animation: none; }
        }
        /* Tinta adaptativa del pase: cada fondo define --ink y todo hereda. */
        .club-ink { color: var(--ink); }
        .club-ink-40 { color: color-mix(in srgb, var(--ink) 45%, transparent); }
        .club-borde { border-color: color-mix(in srgb, var(--ink) 85%, transparent); }
      `}</style>

      {/* Header: logo chico a la izquierda + pastilla glass (avisos + menú).
          Se queda pegado arriba para tener el menú siempre a mano. */}
      <div inert={editor} className="sticky top-4 z-50 w-full max-w-[420px] flex items-start justify-between mb-6">
        <Link href="/" aria-label="Ir a Papela Atelier">
          <Image src="/images/Logo-papela-verde.svg" alt="Papela Atelier" width={56} height={56} className="h-14 w-14" />
        </Link>
        {estado === "ok" && (
          <MenuClub
            abierto={menu}
            noLeidos={noLeidos}
            onAbrir={setMenu}
            onCampana={abrirCampana}
            onPersonalizar={abrirEditor}
            onCompartir={compartir}
            onPlanilla={() => setPlanilla(true)}
          />
        )}
      </div>

      {estado === "cargando" && (
        <div className="w-full max-w-[380px] rounded-3xl bg-white/60 border border-[var(--color-border)] animate-pulse h-[560px]" />
      )}

      {estado === "error" && (
        <div className="text-center max-w-sm space-y-3 mt-8">
          <p className="text-4xl" aria-hidden="true">🎫</p>
          <h1 className="font-serif text-2xl text-[var(--color-text)]">Tarjeta no encontrada</h1>
          <p className="text-base text-[var(--color-muted)]">
            Este link ya no es válido. Pregunta en Papela Atelier por tu tarjeta del Club Creativo.
          </p>
        </div>
      )}

      {estado === "ok" && tarjeta && (
        <>
          {/* ── Pase vertical estilo wallet (UNA sola tarjeta) ── */}
          <div
            className={editor
              ? `fixed ${LUGAR_TARJETA} z-[100001] bg-[var(--color-bg)] px-5 pt-5 pb-8`
              : "relative w-full max-w-[380px]"}>
            {/* Aviso de sorpresas: aterriza SOBRE la tarjeta y se va solo a los
                3 s (después sigue en la campana). Fuera del div con el tilt
                para que no se incline con la tarjeta. */}
            <AnimatePresence>
              {avisoVisible && !editor && (
                <motion.div
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                  onPointerEnter={() => setAvisoRetenido(true)}
                  onPointerLeave={() => setAvisoRetenido(false)}
                  onFocus={() => setAvisoRetenido(true)}
                  onBlur={() => setAvisoRetenido(false)}
                  role="status"
                  className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-full pl-4 pr-2 py-2 whitespace-nowrap"
                  style={{
                    background: "rgba(255,255,255,0.92)",
                    backdropFilter: "blur(12px) saturate(180%)",
                    WebkitBackdropFilter: "blur(12px) saturate(180%)",
                    border: "1px solid rgba(255,255,255,0.8)",
                    boxShadow: "0 10px 30px rgba(18,83,92,0.22)",
                  }}
                >
                  <span className="text-sm font-semibold text-[var(--color-verde)]">
                    🎁 Tienes {misStickers.pendientes} sticker{misStickers.pendientes !== 1 ? "s" : ""} por revelar
                  </span>
                  <button onClick={() => setRascando(true)}
                    className="px-3 py-1 rounded-full bg-[var(--color-verde)] text-sm font-bold text-[var(--color-cremita)] hover:opacity-90 transition">
                    Rascar
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <TarjetaGiratoria
              foilFrente={foilFrente}
              foilReverso={foilReverso}
              despertarRef={despertarRef}
              reducida={reducida}
              congelada={moviendoCharm}
              compacta={editor}
              colorPapel={tema.color}
              tinta={tema.ink}
              frente={
                <div ref={cuerpoRef} className="absolute inset-0">
                  {fondo}
                  {/* Relleno de los óvalos: va debajo del foil para no apagarlo */}
                  {OVALOS.map((o) => (
                    <span key={`${o.x}-${o.y}`} aria-hidden="true"
                      className="absolute w-[78px] h-24 rounded-[50%] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ left: o.x, top: o.y, background: hueco }} />
                  ))}
                  <FoilCanvas ref={foilFrente} src="/images/club/foil/foil-frente.svg"
                    textos={textos} foil={vista.foil} papel={papelFoil} onListo={despertar} />

                  {/* Lo que el foil dibuja, en texto para lectores de pantalla */}
                  <h1 className="sr-only">{tarjeta.nombre}, Club Creativo</h1>

                  {/* Papela Coins: SIEMPRE en tinta sólida (el saldo se tiene que leer) */}
                  <div ref={saldoRef} className="club-ink absolute right-11 top-[62px] text-right">
                    <p className="text-[10px] leading-[15px] font-bold tracking-[0.06em]">Papela Coins</p>
                    <p className="font-serif text-[32px] leading-none mt-1 tabular-nums">{coins}</p>
                  </div>

                  {/* Portada — los coleccionables que el miembro eligió mostrar */}
                  {OVALOS.map((o, i) => {
                    const sticker = portadaStickers[i];
                    const lugar = { left: o.x - 43, top: o.y - 52 };
                    const caja = "absolute flex items-center justify-center w-[86px] h-[104px] rounded-[50%] disabled:pointer-events-none";
                    if (sticker) {
                      const conPremio = !!misStickers.detalles?.[sticker.id]?.premio;
                      return (
                        // Tocar el sticker abre su ficha (la misma de la planilla).
                        <button key={sticker.id} onClick={() => setFicha(sticker)} style={lugar} disabled={editor}
                          aria-label={`Ver ${sticker.nombre}${conPremio ? " — ganaste un premio" : ""}`}
                          className={`${caja} transition hover:scale-[1.07] active:scale-95`}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- asset del admin */}
                          <img src={stickerSrc(origen, sticker)} alt="" draggable={false}
                            className={`w-[62px] h-[62px] object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)] ${
                              conPremio ? "-translate-y-1" : ""
                            }`} />
                          {/* Con premio: 🎁 + la frase con todas sus letras (el
                              emoji solo no se leía como "hay algo para ti"). */}
                          {conPremio && (
                            <>
                              <span aria-hidden="true"
                                className="absolute top-1 right-1 text-base leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
                                🎁
                              </span>
                              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-1.5 py-[3px] text-[9px] font-bold leading-none text-[var(--color-terracota)] shadow-[0_2px_6px_rgba(0,0,0,0.22)]">
                                Ganaste un premio
                              </span>
                            </>
                          )}
                        </button>
                      );
                    }
                    // Espacio libre: el miembro elige qué poner. Si no tiene
                    // nada suelto que poner, queda un "+" tenue, no interactivo.
                    if (disponiblesPortada.length > 0) {
                      return (
                        <button key={`libre-${i}`} onClick={() => setSelector(true)} style={lugar} disabled={editor}
                          aria-label="Elegir un coleccionable para mi portada"
                          className={`${caja} club-ink transition hover:scale-[1.06] active:scale-95`}>
                          <PlusIcon className="w-6 h-6" aria-hidden="true" />
                        </button>
                      );
                    }
                    return (
                      <span key={`vacio-${i}`} aria-hidden="true" style={lugar} className={`${caja} club-ink-40`}>
                        <PlusIcon className="w-5 h-5" />
                      </span>
                    );
                  })}

                  {/* Contador + planilla, centrados */}
                  <p className="club-ink absolute inset-x-0 top-[393px] text-center text-[15px] leading-6 font-bold">
                    {misStickers.obtenidos} / {albumTotal}
                  </p>
                  <button onClick={() => setPlanilla(true)} disabled={editor}
                    className="disabled:pointer-events-none club-ink absolute left-1/2 top-[416px] -translate-x-1/2 h-11 px-3 flex items-center gap-2.5 text-[13px] font-medium whitespace-nowrap">
                    Ver mi planilla completa
                    <span className="club-borde w-7 h-7 rounded-full border-[1.5px] flex items-center justify-center">
                      <ChevronRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </button>

                  {charms}
                </div>
              }
              reverso={
                <>
                  {fondo}
                  <FoilCanvas ref={foilReverso} src="/images/club/foil/foil-reverso.svg"
                    foil={vista.foil} papel={papelFoil} onListo={despertar} />
                  <span className="sr-only">Papela Atelier, The Creative Corner</span>
                </>
              }
            />
          </div>

          {/* Personalizar y compartir viven en el menú del header (MenuClub) */}

          <div className="text-center mt-5 space-y-1 max-w-sm">
            {compartido && <p className="text-xs text-[var(--color-verde)]">Link copiado ✓</p>}
            {avisoGuardar && <p className="text-xs text-[var(--color-terracota)]">{avisoGuardar}</p>}
          </div>

          {/* ── Campana: avisos y mensajes del Club ── */}
          {campana && (
            <div role="dialog" aria-modal="true" aria-label="Notificaciones del Club"
              className="fixed inset-0 z-[100002]">
              <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" onClick={() => setCampana(false)} aria-hidden="true" />
              <div className="absolute right-4 top-16 w-[calc(100%-2rem)] max-w-sm bg-white rounded-3xl shadow-2xl max-h-[70vh] overflow-y-auto">
                <div className="sticky top-0 bg-white px-5 pt-4 pb-3 flex items-center justify-between border-b border-[var(--color-border)]">
                  <h2 className="font-serif italic text-lg text-[var(--color-text)]">Avisos del Club</h2>
                  <button onClick={() => setCampana(false)} aria-label="Cerrar"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-cremita-3)] transition">
                    ✕
                  </button>
                </div>
                <div className="p-4 space-y-3">
                  {misStickers.pendientes > 0 && (
                    <button onClick={() => { setCampana(false); setRascando(true); }}
                      className="w-full text-left rounded-2xl p-3.5 flex items-center justify-between gap-3 transition hover:opacity-90"
                      style={{
                        background: "color-mix(in srgb, var(--color-verde) 10%, #ffffff)",
                        border: "1px solid color-mix(in srgb, var(--color-verde) 25%, transparent)",
                      }}>
                      <span className="text-sm font-semibold text-[var(--color-verde)]">
                        🎁 Tienes {misStickers.pendientes} sticker{misStickers.pendientes !== 1 ? "s" : ""} sorpresa por revelar
                      </span>
                      <span className="text-sm font-bold text-[var(--color-verde)] underline underline-offset-2 flex-shrink-0">Rascar</span>
                    </button>
                  )}
                  {mensajes.map((m) => (
                    <div key={m.id} className="rounded-2xl border border-[var(--color-border)] p-3.5">
                      <p className="text-sm font-semibold text-[var(--color-text)]">{m.titulo}</p>
                      {m.cuerpo && <p className="text-sm text-[var(--color-muted)] mt-1 whitespace-pre-line">{m.cuerpo}</p>}
                      <p className="text-[11px] text-[var(--color-muted)] mt-2">
                        {new Date(m.created_at).toLocaleDateString("es-MX", { day: "numeric", month: "long" })}
                      </p>
                    </div>
                  ))}
                  {misStickers.pendientes === 0 && mensajes.length === 0 && (
                    <p className="text-sm text-[var(--color-muted)] text-center py-6">
                      Sin avisos por ahora — aquí verás tus stickers sorpresa y las noticias del Club. ✨
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Planilla completa (los 100 espacios del álbum) ── */}
          {planilla && catalogo && (
            <PlanillaClub
              token={token}
              origen={origen}
              accionPortada={accionPortada}
              catalogo={catalogo}
              album={misStickers.album}
              detalles={misStickers.detalles}
              obtenidos={misStickers.obtenidos}
              pendientes={misStickers.pendientes}
              onCerrar={() => setPlanilla(false)}
              onRascar={() => setRascando(true)}
              onCambio={cargarTarjeta}
            />
          )}

          {/* ── Ficha de un sticker tocado en la tarjeta ── */}
          {ficha && (
            <FichaSticker
              key={ficha.id}
              token={token}
              origen={origen}
              portada={accionPortada(ficha.id)}
              sticker={ficha}
              mio={misStickers.album.find((a) => a.id === ficha.id)}
              info={misStickers.detalles?.[ficha.id]}
              onCerrar={() => setFicha(null)}
            />
          )}

          {/* ── Elegir qué va en un espacio libre de la portada ── */}
          {selector && (
            <SelectorPortada
              origen={origen}
              disponibles={disponiblesPortada}
              onElegir={(s) => alternarPortada(s.id)}
              onCerrar={() => setSelector(false)}
            />
          )}

          {/* ── Rascado de sticker sorpresa ── */}
          {rascando && (
            <RascaSticker
              token={token}
              origen={origen}
              onCerrar={() => { setRascando(false); cargarTarjeta(); }}
              onPegado={() => { setRascando(false); cargarTarjeta(); setPlanilla(true); }}
            />
          )}

          {/* ── Editor SIN velo: la tarjeta queda completa arriba (o a un lado, en
              computadora) y se pinta con el draft: cada cambio se ve al momento. ── */}
          <AnimatePresence>
            {editor && (
              <motion.div
                ref={hojaRef}
                role="dialog"
                aria-label="Personalizar mi tarjeta"
                tabIndex={-1}
                initial={ancho ? { x: "110%", y: 0 } : { x: 0, y: "100%" }}
                animate={{ x: 0, y: 0 }}
                exit={ancho ? { x: "110%", y: 0 } : { x: 0, y: "100%" }}
                transition={{ duration: reducida ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
                className={`fixed ${LUGAR_EDITOR} z-[100002] flex flex-col overflow-hidden bg-white outline-none shadow-[0_-8px_32px_rgba(18,83,92,0.16)]`}
              >
                {picker ? (
                  <SelectorColor
                    key={picker.indice}
                    titulo="Elige tu color"
                    color={draft.colores[picker.indice === "solido" ? 0 : picker.indice]}
                    onColor={ponColor}
                    mezcla={picker.indice === "solido" ? undefined : {
                      colores: draft.colores,
                      actual: picker.indice,
                      onActual: (indice) => setPicker({ ...picker, indice }),
                    }}
                    onAtras={cancelarPicker}
                    onListo={() => setPicker(null)}
                  />
                ) : (
                <>
                <h2 className="px-5 pt-5 font-serif text-[22px] leading-none text-[var(--color-text)] md:pt-6 md:text-2xl">
                  Personalizar tarjeta
                </h2>

                <div role="tablist" aria-label="Qué personalizar"
                  className="mx-5 mt-4 grid grid-cols-4 rounded-full bg-[var(--color-cremita-3)] p-1">
                  {PESTANAS_EDITOR.map((p, i) => {
                    const activa = pestana === p.id;
                    return (
                      <button key={p.id} role="tab" id={`editor-${p.id}`} aria-selected={activa}
                        aria-controls="editor-panel" tabIndex={activa ? 0 : -1}
                        onClick={() => setPestana(p.id)}
                        onKeyDown={(e) => {
                          const paso = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                          if (!paso) return;
                          const sig = PESTANAS_EDITOR[(i + paso + PESTANAS_EDITOR.length) % PESTANAS_EDITOR.length].id;
                          setPestana(sig);
                          document.getElementById(`editor-${sig}`)?.focus();
                        }}
                        className={`relative h-10 rounded-full text-sm font-semibold transition-colors ${
                          activa ? "text-[var(--color-verde)]" : "text-[var(--color-muted)] hover:text-[var(--color-text)]"
                        }`}>
                        {activa && (
                          <motion.span layoutId="editor-pestana" aria-hidden="true"
                            transition={{ duration: reducida ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute inset-0 rounded-full bg-white shadow-[0_1px_4px_rgba(18,83,92,0.16)]" />
                        )}
                        <span className="relative">{p.nombre}</span>
                      </button>
                    );
                  })}
                </div>

                {/* key: cada pestaña empieza arriba, sin heredar el scroll */}
                <div key={pestana} id="editor-panel" role="tabpanel" aria-labelledby={`editor-${pestana}`}
                  className="mt-3 flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pt-2 pb-4 space-y-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {pestana === "foil" && (
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {(Object.keys(FOILS) as FoilId[]).map((f) => (
                        <OpcionConNombre key={f} nombre={FOILS[f].nombre} etiqueta={`Foil ${FOILS[f].nombre}`}
                          elegida={draft.foil === f} onElegir={() => setDraft(d => ({ ...d, foil: f }))}>
                          <span aria-hidden="true" className={`${MUESTRA} ${aroElegido(draft.foil === f)}`}
                            style={{ background: muestraFoil(f) }} />
                        </OpcionConNombre>
                      ))}
                    </div>
                  )}

                  {pestana === "fondo" && (
                    <>
                      <SeccionEditor titulo="Sólido">
                        <FilaMuestras>
                          {(Object.keys(PAPELES) as TemaPapelId[]).map((t) => (
                            <MuestraFondo key={t} nombre={`Sólido ${PAPELES[t].nombre}`} elegida={draft.tema === t}
                              onElegir={() => setDraft(d => ({ ...d, tema: t }))}
                              style={{ backgroundColor: PAPELES[t].color }} />
                          ))}
                          <button type="button" onClick={() => abrirPicker("solido")}
                            aria-label="Elegir mi color sólido" aria-pressed={solidoLibre} title="Elegir mi color"
                            className={`${MUESTRA} ${solidoLibre ? aroElegido(true) : "bg-[var(--color-cremita-3)] text-[var(--color-verde)]"}`}
                            style={solidoLibre ? { backgroundColor: draft.colores[0], color: tema.ink } : undefined}>
                            <PlusIcon className="absolute inset-0 m-auto w-5 h-5" strokeWidth={2} aria-hidden="true" />
                          </button>
                        </FilaMuestras>
                      </SeccionEditor>

                      <SeccionEditor titulo="Degradado" ayuda="Mezcla tres colores a tu gusto.">
                        <FilaMuestras>
                          <MuestraFondo nombre="Usar mi degradado" elegida={draft.tema === "color" && !solidoLibre}
                            onElegir={() => setDraft(d => ({ ...d, tema: "color", colores: mezcla(d.colores) }))}
                            style={{ background: `linear-gradient(160deg, ${mezcla(draft.colores).join(", ")})` }} />
                          <span className="flex items-center gap-3 pl-1">
                            {([0, 1, 2] as const).map((i) => (
                              <button key={i} type="button" onClick={() => abrirPicker(i)}
                                aria-label={`Cambiar el color ${i + 1} del degradado`}
                                className={`${MUESTRA} ${aroElegido(false)}`}
                                style={{ backgroundColor: mezcla(draft.colores)[i] }} />
                            ))}
                          </span>
                        </FilaMuestras>
                      </SeccionEditor>

                      {GRUPOS_TEMA.map(({ titulo, grupo }) => (
                        <SeccionEditor key={grupo} titulo={titulo}>
                          <FilaMuestras>
                            {(Object.keys(TEMAS) as TemaImagenId[])
                              .filter((t) => TEMAS[t].grupo === grupo)
                              .map((t) => (
                                <MuestraFondo key={t} nombre={TEMAS[t].nombre} elegida={draft.tema === t}
                                  onElegir={() => setDraft(d => ({ ...d, tema: t }))}
                                  style={{
                                    backgroundColor: TEMAS[t].color,
                                    backgroundImage: `url(${fondoSrc(t, true)})`,
                                    backgroundSize: "cover",
                                    backgroundPosition: "center",
                                  }} />
                              ))}
                          </FilaMuestras>
                        </SeccionEditor>
                      ))}
                    </>
                  )}

                  {pestana === "textura" && (
                    <div className="grid grid-cols-4 gap-x-2 gap-y-4 pt-1">
                      {(Object.keys(TEXTURAS) as TexturaId[]).map((t) => (
                        <OpcionConNombre key={t} nombre={TEXTURAS[t].nombre} elegida={draft.textura === t}
                          onElegir={() => setDraft(d => ({ ...d, textura: t }))}>
                          {/* La textura sobre el color de SU tarjeta */}
                          <span aria-hidden="true" className={`${MUESTRA} ${aroElegido(draft.textura === t)}`}
                            style={{ backgroundColor: tema.color, color: tema.ink }}>
                            {TEXTURAS[t].style && (
                              <span className="absolute inset-0 rounded-xl"
                                style={{
                                  ...TEXTURAS[t].style,
                                  opacity: TEXTURAS[t].opacidad,
                                  ...(TEXTURAS[t].overlay ? { mixBlendMode: "overlay" as const } : {}),
                                }} />
                            )}
                          </span>
                        </OpcionConNombre>
                      ))}
                    </div>
                  )}

                  {pestana === "cositas" && (
                    <SeccionEditor titulo={`Elige hasta ${MAX_CHARMS}`} ayuda="Arrástralas sobre tu tarjeta para acomodarlas.">
                      <div className="flex flex-wrap gap-3 pt-1">
                        {CHARMS.map((c) => {
                          const activo = draft.charms.some(ch => ch.e === c);
                          const lleno = draft.charms.length >= MAX_CHARMS;
                          return (
                            <button key={c} type="button" aria-pressed={activo} aria-label={`Cosita ${c}`}
                              onClick={() =>
                                setDraft(d => ({
                                  ...d,
                                  charms: activo ? d.charms.filter(ch => ch.e !== c)
                                    : d.charms.length >= MAX_CHARMS ? d.charms
                                    : [...d.charms, { e: c, ...CHARM_POS_DEFAULT[d.charms.length % CHARM_POS_DEFAULT.length] }],
                                }))
                              }
                              disabled={!activo && lleno}
                              className={`${MUESTRA} text-2xl disabled:cursor-not-allowed disabled:opacity-35 ${
                                activo
                                  ? "bg-[var(--color-verde-light)] ring-2 ring-inset ring-[var(--color-verde)]"
                                  : "bg-[var(--color-cremita-3)] hover:bg-[var(--color-cremita-2)]"
                              }`}>
                              {c}
                            </button>
                          );
                        })}
                      </div>
                    </SeccionEditor>
                  )}
                </div>

                <div className="flex items-center gap-2 bg-white px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                  <button onClick={() => setEditor(false)}
                    className="flex-1 h-12 rounded-full text-sm font-semibold text-[var(--color-muted)] hover:bg-[var(--color-cremita-3)] hover:text-[var(--color-text)] transition">
                    Cancelar
                  </button>
                  <button onClick={guardarEstilo}
                    className="flex-1 h-12 rounded-full bg-[var(--color-verde)] text-sm font-semibold text-[var(--color-cremita)] hover:opacity-85 transition">
                    Guardar
                  </button>
                </div>
                </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </main>
  );
}
