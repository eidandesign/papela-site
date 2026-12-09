import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CheckCircleIcon, ClockIcon } from "@heroicons/react/24/outline";
import { createPublicClient } from "@/lib/supabase/public";

// Reporte privado de un partner (Papela Partners). Solo lectura, sin login: el
// token es la llave (36 hex aleatorios que genera el admin). Los datos salen de
// la función `partner_reporte` (migración 20261130_partners_funciones del
// admin), que es la ÚNICA puerta pública: devuelve solo lo de ese token, sin
// datos bancarios ni ids. Nunca se lee la tabla directo.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tu reporte · Papela Partners",
  robots: { index: false, follow: false, nocache: true },
};

const TOKEN_RE = /^[0-9a-f]{24,64}$/;

type Reporte = {
  marca: string;
  nombre: string;
  estado: "activo" | "en_revision" | "finalizado";
  comision_pct: number;
  inicio_periodo: string | null;
  fin_periodo: string | null;
  dias_restantes: number | null;
  renovaciones: number;
  avance: { pct: number; vendido: number; disponible: number } | null;
  inventario: Array<{
    nombre: string;
    precio: number | null;
    imagen: string | null;
    entregado: number;
    vendido: number;
    en_tienda: number;
    devuelto: number;
    muestras: number;
    en_bodega: number;
    danado: number;
  }>;
  ventas: Array<{
    fecha: string;
    tipo: "venta" | "ajuste" | "dano_perdida";
    producto: string;
    cantidad: number;
    precio: number | null;
    metodo: string | null;
    liquidada: boolean;
  }>;
  pendiente: { total_vendido: number; comision_terminal: number; monto_partner: number } | null;
  cortes: Array<{
    periodo_inicio: string;
    periodo_fin: string;
    total_vendido: number;
    comision_terminal: number;
    monto_partner: number;
    estado: "abierto" | "cerrado" | "pagado";
    pagado_at: string | null;
  }>;
};

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
function fecha(iso: string | null): string {
  if (!iso) return "—";
  // Un timestamp (pagado_at) se lee en hora de México, no en UTC.
  const dia = iso.length > 10 ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" }) : iso;
  const [y, m, d] = dia.slice(0, 10).split("-").map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
}
const mes = (iso: string) => {
  const [y, m] = iso.slice(0, 10).split("-").map(Number);
  return `${MESES_LARGOS[m - 1]} ${y}`;
};
const pesos = (n: number) =>
  Number(n).toLocaleString("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

async function leer(token: string): Promise<Reporte | null> {
  const { data, error } = await createPublicClient().rpc("partner_reporte", { p_token: token });
  if (error) throw error;
  return (data as Reporte | null) ?? null;
}

// Hoy en hora de México (AAAA-MM-DD), como el resto de los cálculos del programa.
const hoyMx = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
const diasEntre = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
const iniciales = (nombre: string) =>
  nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();

/** Barra de avance sobre fondo oscuro (portada) o claro (tarjetas). */
function Barra({ pct, oscuro = false }: { pct: number; oscuro?: boolean }) {
  return (
    <div className={`h-1.5 rounded-full overflow-hidden ${oscuro ? "bg-white/15" : "bg-[var(--color-cremita-2)]"}`} aria-hidden="true">
      <div
        className={`h-full rounded-full ${oscuro ? "bg-[var(--color-cremita)]" : "bg-[var(--color-verde)]"}`}
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
    </div>
  );
}

/** Un número grande de la portada. */
function Dato({ titulo, valor, pct, nota, ancho = false }: { titulo: string; valor: string; pct?: number; nota: string; ancho?: boolean }) {
  return (
    <div className={`rounded-[24px] bg-white/[0.08] ring-1 ring-white/10 p-4 sm:p-5 md:p-6 flex flex-col ${ancho ? "col-span-2 md:col-span-1" : ""}`}>
      <p className="font-sans text-[13px] sm:text-[14px] text-[var(--color-cremita)]/80">{titulo}</p>
      <p className="font-serif text-[clamp(1.75rem,4vw,2.75rem)] leading-none mt-2 mb-4 text-[var(--color-cremita)] tabular-nums">{valor}</p>
      <div className="mt-auto">
        {pct != null && <Barra pct={pct} oscuro />}
        <p className="font-sans text-[12px] sm:text-[13px] leading-[18px] text-[var(--color-cremita)]/75 mt-2.5">{nota}</p>
      </div>
    </div>
  );
}

function Titulo({ id, eyebrow, children, extra }: { id: string; eyebrow: string; children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 flex-wrap mb-6">
      <div>
        <p className="label text-[var(--color-terracota)] mb-2">{eyebrow}</p>
        <h2 id={id} className="font-serif italic text-[#403C3C] text-[clamp(2rem,3.5vw,2.75rem)] leading-[1.05]">
          {children}
        </h2>
      </div>
      {extra}
    </div>
  );
}

export default async function ReportePartner({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN_RE.test(token)) notFound();
  const r = await leer(token);
  if (!r) notFound();

  const hoy = hoyMx();
  const enTienda = r.inventario.reduce((s, x) => s + n(x.en_tienda), 0);
  const vendidasTotal = r.inventario.reduce((s, x) => s + n(x.vendido), 0);
  const pendiente = r.pendiente ?? { total_vendido: 0, comision_terminal: 0, monto_partner: 0 };
  const pct = n(r.avance?.pct);

  // Corte: el último día del mes; se paga en los primeros 5 días hábiles del siguiente.
  const [y, m] = hoy.split("-").map(Number);
  const finDeMes = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const mesDePago = MESES_LARGOS[m % 12];

  // Próximo corte: cuánto del mes ya pasó.
  const diasMes = Number(finDeMes.slice(8, 10));
  const faltanCorte = diasEntre(hoy, finDeMes);
  const pctMes = (Number(hoy.slice(8, 10)) / diasMes) * 100;
  const notaCorte = faltanCorte === 0 ? "Es hoy" : faltanCorte === 1 ? "Falta 1 día" : `Faltan ${faltanCorte} días`;

  const notaVendido = `${n(r.avance?.vendido)} de ${n(r.avance?.disponible)} piezas`;

  return (
    <>
      {/* Portada: mismo azul tinta que /partners; también le da contraste al menú del sitio. */}
      <section
        aria-labelledby="reporte-titulo"
        className="relative mt-6 rounded-[32px] md:rounded-[48px] overflow-hidden"
        style={{ width: "98vw", marginLeft: "1vw", marginRight: "1vw", backgroundColor: "var(--color-tinta)" }}
      >
        <div className="w-[90%] max-w-6xl mx-auto pt-[140px] md:pt-[180px] pb-8 md:pb-12">
          <h1 id="reporte-titulo" className="font-serif italic text-[clamp(2.75rem,7vw,5.5rem)] leading-[1] text-[var(--color-cremita)] break-words">
            {r.marca}
          </h1>
          <p className="mt-4 font-sans text-[17px] md:text-[18px] leading-[26px] text-[var(--color-cremita)]/90 max-w-xl">
            Hola, {r.nombre}. Así van tus piezas en Papela Atelier al {fecha(hoy)}.
          </p>

          {/* En celular "Por cobrar" va a lo ancho y los otros dos lado a lado. */}
          <div className="mt-10 md:mt-14 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            <Dato
              ancho
              titulo="Por cobrar"
              valor={pesos(pendiente.monto_partner)}
              nota={
                pendiente.total_vendido > 0
                  ? `Tu ${100 - n(r.comision_pct)}% de ${pesos(pendiente.total_vendido)} vendidos${pendiente.comision_terminal > 0 ? `, menos ${pesos(pendiente.comision_terminal)} de terminal` : ""}.`
                  : `Tu ${100 - n(r.comision_pct)}% de lo que se venda este mes.`
              }
            />
            <Dato
              titulo="Vendido"
              valor={`${pct}%`}
              pct={pct}
              nota={notaVendido}
            />
            <Dato titulo="Próximo corte" valor={fecha(finDeMes).replace(/ \d{4}$/, "")} pct={pctMes} nota={notaCorte} />
          </div>
        </div>
      </section>

      <div className="w-[90%] max-w-6xl mx-auto pt-14 md:pt-20 pb-16 md:pb-24">
        {/* Piezas */}
        <section aria-labelledby="piezas-titulo" className="mb-14 md:mb-20">
          <Titulo
            id="piezas-titulo"
            eyebrow="En tienda"
            extra={
              r.inventario.length > 0 && (
                <p className="font-sans text-[15px] text-[var(--color-muted)]">
                  <span className="font-semibold text-[var(--color-text)] tabular-nums">{enTienda}</span> a la venta ·{" "}
                  <span className="font-semibold text-[var(--color-text)] tabular-nums">{vendidasTotal}</span> vendidas
                </p>
              )
            }
          >
            Tus piezas
          </Titulo>

          {r.inventario.length === 0 ? (
            <div className="rounded-[28px] bg-[#FAF8F5] px-6 py-12 text-center">
              <p className="font-serif italic text-[24px] text-[#403C3C]">Todavía no registramos piezas</p>
              <p className="mt-2 font-sans text-[15px] text-[var(--color-muted)]">En cuanto las dejes en la tienda aparecen aquí, con su foto.</p>
            </div>
          ) : (
            <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
              {r.inventario.map((x, i) => {
                const entregado = n(x.entregado);
                const vendido = n(x.vendido);
                const quedan = n(x.en_tienda);
                const agotada = quedan === 0 && vendido > 0;
                const extras = [
                  n(x.devuelto) > 0 && `${n(x.devuelto)} devuelta${n(x.devuelto) === 1 ? "" : "s"}`,
                  n(x.muestras) > 0 && `${n(x.muestras)} de muestra`,
                  n(x.danado) > 0 && `${n(x.danado)} dañada${n(x.danado) === 1 ? "" : "s"} (se te paga)`,
                  n(x.en_bodega) > 0 && `${n(x.en_bodega)} en bodega`,
                ].filter(Boolean);
                return (
                  <li key={`${x.nombre}-${i}`} className="rounded-[24px] bg-[#FAF8F5] overflow-hidden flex flex-col">
                    <div className="relative aspect-square bg-[var(--color-cremita)]">
                      {x.imagen ? (
                        <Image src={x.imagen} alt={x.nombre} fill sizes="(min-width: 1024px) 280px, (min-width: 768px) 30vw, 45vw" className="object-cover" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center font-serif italic text-[40px] text-[var(--color-terracota)]/70" aria-hidden="true">
                          {iniciales(x.nombre)}
                        </div>
                      )}
                      {agotada && (
                        <span className="absolute top-3 left-3 rounded-full bg-[var(--color-verde)] px-3 py-1 font-sans text-[12px] font-semibold text-[var(--color-cremita)]">
                          ¡Se vendió todo!
                        </span>
                      )}
                    </div>
                    <div className="p-4 md:p-5 flex flex-col flex-1">
                      <p className="font-sans text-[15px] font-semibold leading-[20px] text-[var(--color-text)] line-clamp-2">{x.nombre}</p>
                      <p className="font-sans text-[14px] text-[var(--color-muted)] tabular-nums mt-0.5">{x.precio != null ? pesos(x.precio) : "—"}</p>
                      <div className="mt-auto pt-4">
                        <p className="font-sans text-[14px] font-semibold text-[var(--color-text)] tabular-nums mb-2">
                          {agotada ? "Agotada" : `Quedan ${quedan}`}
                          <span className="font-normal text-[var(--color-muted)]"> de {entregado}</span>
                        </p>
                        <Barra pct={entregado > 0 ? (vendido / entregado) * 100 : 0} />
                        <p className="mt-1.5 font-sans text-[13px] text-[var(--color-muted)] tabular-nums">
                          {vendido} vendida{vendido === 1 ? "" : "s"}
                        </p>
                        {extras.length > 0 && <p className="mt-2 font-sans text-[12px] leading-[17px] text-[var(--color-muted)]">{extras.join(" · ")}</p>}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

        </section>

        {/* Ventas y pagos: el detalle (cada venta, cada pago). Mientras no hay
            nada, la portada ya lo dice todo y esta parte no se muestra. */}
        {(r.ventas.length > 0 || r.cortes.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6 items-start">
          <section aria-labelledby="ventas-titulo" className="rounded-[28px] bg-[#FAF8F5] p-6 md:p-8">
            <p className="label text-[var(--color-terracota)] mb-2">Lo que se vendió</p>
            <h2 id="ventas-titulo" className="font-serif italic text-[#403C3C] text-[30px] leading-tight mb-5">
              Tus ventas
            </h2>
            {r.ventas.length === 0 ? (
              <p className="font-sans text-[15px] text-[var(--color-muted)]">Aún no hay ventas. Aquí verás cada pieza el día que se venda.</p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)] font-sans">
                {r.ventas.map((v, i) => (
                  <li key={i} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[15px] text-[var(--color-text)] truncate">
                        {v.tipo === "dano_perdida" ? "Daño o pérdida: " : v.tipo === "ajuste" ? "Venta anulada: " : ""}
                        {v.producto}
                      </p>
                      <p className="text-[13px] text-[var(--color-muted)]">
                        {fecha(v.fecha)}
                        {v.metodo && ` · ${v.metodo}`} · {v.liquidada ? "pagada" : "en el próximo corte"}
                      </p>
                    </div>
                    <p className="text-[15px] tabular-nums text-[var(--color-text)] shrink-0">
                      {n(v.cantidad)} × {v.precio != null ? pesos(v.precio) : "—"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="cortes-titulo" className="rounded-[28px] bg-[#FAF8F5] p-6 md:p-8">
            <p className="label text-[var(--color-terracota)] mb-2">Cada fin de mes</p>
            <h2 id="cortes-titulo" className="font-serif italic text-[#403C3C] text-[30px] leading-tight mb-5">
              Tus pagos
            </h2>
            {r.cortes.length === 0 ? (
              <p className="font-sans text-[15px] text-[var(--color-muted)]">
                Tu primer corte es el {fecha(finDeMes)} y te pagamos los primeros 5 días hábiles de {mesDePago}.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)] font-sans">
                {r.cortes.map((c) => (
                  <li key={c.periodo_fin} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[15px] font-semibold text-[var(--color-text)] capitalize">{mes(c.periodo_fin)}</p>
                      <p className="text-[13px] text-[var(--color-muted)]">
                        Vendido {pesos(n(c.total_vendido))}
                        {n(c.comision_terminal) > 0 && ` · terminal −${pesos(n(c.comision_terminal))}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[16px] font-semibold tabular-nums text-[var(--color-text)]">{pesos(n(c.monto_partner))}</p>
                      <p className={`inline-flex items-center gap-1 text-[13px] ${c.estado === "pagado" ? "text-[var(--color-verde)]" : "text-[var(--color-terracota)]"}`}>
                        {c.estado === "pagado" ? (
                          <>
                            <CheckCircleIcon className="h-4 w-4" aria-hidden="true" /> Pagado el {fecha(c.pagado_at)}
                          </>
                        ) : (
                          <>
                            <ClockIcon className="h-4 w-4" aria-hidden="true" /> Por pagar
                          </>
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        )}

        <p className="mt-8 font-sans text-[13px] leading-[19px] text-[var(--color-muted)] max-w-2xl">
          Papela se queda con el {n(r.comision_pct)}% de cada venta y te paga el resto. La comisión de la terminal y del pago
          en línea la absorbe Papela. Las promociones de Papela no aplican a tus piezas.
        </p>
      </div>
    </>
  );
}
