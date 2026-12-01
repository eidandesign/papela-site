import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircleIcon, ClockIcon } from "@heroicons/react/24/outline";
import { createPublicClient } from "@/lib/supabase/public";
import { WHATSAPP_PAPELA } from "@/lib/creadores/config";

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

export default async function ReportePartner({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN_RE.test(token)) notFound();
  const r = await leer(token);
  if (!r) notFound();

  const enTienda = r.inventario.reduce((s, x) => s + n(x.en_tienda), 0);
  const pendiente = r.pendiente ?? { total_vendido: 0, comision_terminal: 0, monto_partner: 0 };
  const pct = n(r.avance?.pct);
  const confirmo = `Hola Papela 🌿 Confirmo mi inventario de ${r.marca}.`;

  return (
    <div className="w-[90%] max-w-5xl mx-auto pt-32 md:pt-40 pb-16 md:pb-24">
      <header className="mb-10">
        <p className="label text-[var(--color-terracota)] mb-3">Papela Partners · reporte privado</p>
        <h1 className="font-serif italic text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.05] text-[#403C3C]">{r.marca}</h1>
        <p className="mt-3 font-sans text-[17px] leading-[26px] text-[var(--color-muted)]">
          Hola, {r.nombre}. Aquí está todo lo de tus piezas en Papela Atelier, al día.
        </p>
      </header>

      {/* Periodo y números grandes */}
      <section aria-label="Resumen" className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
        <div className="rounded-[24px] bg-[var(--color-verde)] text-[var(--color-cremita)] p-6">
          <p className="font-sans text-[14px] opacity-90">Periodo</p>
          {r.estado === "finalizado" ? (
            <p className="font-serif text-[30px] leading-tight mt-1">Acuerdo terminado</p>
          ) : r.dias_restantes == null ? (
            <p className="font-serif text-[30px] leading-tight mt-1">Por iniciar</p>
          ) : (
            <p className="font-serif text-[30px] leading-tight mt-1 tabular-nums">
              {r.dias_restantes < 0 ? "Vencido" : `${r.dias_restantes} días`}
            </p>
          )}
          {r.inicio_periodo && (
            <p className="font-sans text-[14px] opacity-90 mt-1">
              {fecha(r.inicio_periodo)} – {fecha(r.fin_periodo)}
              {r.renovaciones > 0 && ` · renovado ${r.renovaciones} ${r.renovaciones === 1 ? "vez" : "veces"}`}
            </p>
          )}
        </div>
        <div className="rounded-[24px] bg-white/70 border border-[var(--color-border)] p-6">
          <p className="font-sans text-[14px] text-[var(--color-muted)]">Vendido en este periodo</p>
          <p className="font-serif text-[30px] leading-tight mt-1 text-[#403C3C] tabular-nums">{pct}%</p>
          <div className="mt-3 h-2 rounded-full bg-[var(--color-cremita-2)] overflow-hidden" aria-hidden="true">
            <div className="h-full bg-[var(--color-verde)]" style={{ width: `${Math.min(100, pct)}%` }} />
          </div>
          <p className="font-sans text-[13px] text-[var(--color-muted)] mt-2">
            {n(r.avance?.vendido)} de {n(r.avance?.disponible)} piezas · con 50% o más se renueva por otros 60 días
          </p>
        </div>
        <div className="rounded-[24px] bg-[var(--color-cremita)] p-6">
          <p className="font-sans text-[14px] text-[var(--color-terracota)]">Para ti en el próximo corte</p>
          <p className="font-serif text-[30px] leading-tight mt-1 text-[#403C3C] tabular-nums">{pesos(pendiente.monto_partner)}</p>
          <p className="font-sans text-[13px] text-[var(--color-muted)] mt-1">
            De {pesos(pendiente.total_vendido)} vendidos{pendiente.comision_terminal > 0 ? `, menos ${pesos(pendiente.comision_terminal)} de terminal` : ""}. Se paga en los primeros 5 días hábiles del mes.
          </p>
        </div>
      </section>

      {/* Inventario */}
      <section aria-labelledby="inv-titulo" className="mb-12">
        <div className="flex items-end justify-between gap-4 flex-wrap mb-4">
          <h2 id="inv-titulo" className="font-serif font-extralight text-[#403C3C] text-[clamp(1.75rem,3vw,2.5rem)] leading-tight">
            Tu inventario
          </h2>
          <p className="font-sans text-[15px] text-[var(--color-muted)]">
            <span className="font-semibold text-[var(--color-text)] tabular-nums">{enTienda}</span> piezas a la venta en tienda
          </p>
        </div>
        {r.inventario.length === 0 ? (
          <p className="font-sans text-[16px] text-[var(--color-muted)]">Todavía no registramos piezas.</p>
        ) : (
          <>
            <div className="hidden md:block rounded-[24px] border border-[var(--color-border)] bg-white/70 overflow-hidden">
              <table className="w-full font-sans text-[15px]">
                <thead className="text-[12px] uppercase tracking-wider text-[var(--color-terracota)]">
                  <tr className="border-b border-[var(--color-border)]">
                    <th className="text-left font-semibold px-5 py-3">Producto</th>
                    <th className="text-right font-semibold px-3 py-3">Precio</th>
                    <th className="text-right font-semibold px-3 py-3">Entregadas</th>
                    <th className="text-right font-semibold px-3 py-3">Vendidas</th>
                    <th className="text-right font-semibold px-3 py-3">En tienda</th>
                    <th className="text-right font-semibold px-5 py-3">Devueltas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {r.inventario.map((x, i) => (
                    <tr key={`${x.nombre}-${i}`}>
                      <td className="px-5 py-3 text-[var(--color-text)]">
                        {x.nombre}
                        {(x.muestras > 0 || x.en_bodega > 0 || x.danado > 0) && (
                          <span className="block text-[13px] text-[var(--color-muted)]">
                            {[
                              x.muestras > 0 && `${x.muestras} de muestra`,
                              x.danado > 0 && `${x.danado} dañada${x.danado === 1 ? "" : "s"} (se te paga)`,
                              x.en_bodega > 0 && `${x.en_bodega} en bodega`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{x.precio != null ? pesos(x.precio) : "—"}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{n(x.entregado)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{n(x.vendido)}</td>
                      <td className="px-3 py-3 text-right tabular-nums font-semibold">{n(x.en_tienda)}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{n(x.devuelto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="md:hidden flex flex-col gap-3">
              {r.inventario.map((x, i) => (
                <li key={`${x.nombre}-${i}`} className="rounded-[20px] border border-[var(--color-border)] bg-white/70 p-4">
                  <div className="flex justify-between gap-3 font-sans">
                    <span className="font-semibold text-[var(--color-text)]">{x.nombre}</span>
                    <span className="tabular-nums text-[var(--color-muted)]">{x.precio != null ? pesos(x.precio) : ""}</span>
                  </div>
                  <dl className="mt-3 grid grid-cols-4 gap-2 text-center font-sans">
                    {([
                      ["Entregadas", x.entregado],
                      ["Vendidas", x.vendido],
                      ["En tienda", x.en_tienda],
                      ["Devueltas", x.devuelto],
                    ] as const).map(([l, v]) => (
                      <div key={l}>
                        <dt className="text-[11px] text-[var(--color-muted)]">{l}</dt>
                        <dd className="text-[17px] font-semibold tabular-nums text-[var(--color-text)]">{n(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3 rounded-[20px] bg-[var(--color-cremita-3)] p-5">
          <p className="flex-1 font-sans text-[15px] leading-[22px] text-[var(--color-text)]">
            ¿Todo cuadra? Respóndenos «Confirmo» por WhatsApp. Ese mensaje queda como nuestro acuerdo.
          </p>
          <a
            href={`https://wa.me/${WHATSAPP_PAPELA}?text=${encodeURIComponent(confirmo)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--color-whatsapp)] px-6 font-sans text-[15px] font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-whatsapp)]"
          >
            Confirmo por WhatsApp
          </a>
        </div>
      </section>

      {/* Cortes */}
      <section aria-labelledby="cortes-titulo" className="mb-12">
        <h2 id="cortes-titulo" className="font-serif font-extralight text-[#403C3C] text-[clamp(1.75rem,3vw,2.5rem)] leading-tight mb-4">
          Tus pagos
        </h2>
        {r.cortes.length === 0 ? (
          <p className="font-sans text-[16px] text-[var(--color-muted)]">Tu primer corte será el último día del mes.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            {r.cortes.map((c) => (
              <li key={c.periodo_fin} className="py-4 flex items-center justify-between gap-4 font-sans">
                <div>
                  <p className="text-[16px] font-semibold text-[var(--color-text)] capitalize">{mes(c.periodo_fin)}</p>
                  <p className="text-[14px] text-[var(--color-muted)]">
                    Vendido {pesos(n(c.total_vendido))}
                    {n(c.comision_terminal) > 0 && ` · terminal −${pesos(n(c.comision_terminal))}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[17px] font-semibold tabular-nums text-[var(--color-text)]">{pesos(n(c.monto_partner))}</p>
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

      {/* Ventas */}
      <section aria-labelledby="ventas-titulo">
        <h2 id="ventas-titulo" className="font-serif font-extralight text-[#403C3C] text-[clamp(1.75rem,3vw,2.5rem)] leading-tight mb-4">
          Tus ventas
        </h2>
        {r.ventas.length === 0 ? (
          <p className="font-sans text-[16px] text-[var(--color-muted)]">Aún no hay ventas. ¡Pronto!</p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] font-sans">
            {r.ventas.map((v, i) => (
              <li key={i} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[15px] text-[var(--color-text)] truncate">
                    {v.tipo === "dano_perdida" ? "Daño o pérdida (se te paga como vendida): " : v.tipo === "ajuste" ? "Venta anulada: " : ""}
                    {v.producto}
                  </p>
                  <p className="text-[13px] text-[var(--color-muted)]">
                    {fecha(v.fecha)}
                    {v.metodo && ` · ${v.metodo}`} · {v.liquidada ? "liquidada" : "en el próximo corte"}
                  </p>
                </div>
                <p className="text-[15px] tabular-nums text-[var(--color-text)] shrink-0">
                  {n(v.cantidad)} × {v.precio != null ? pesos(v.precio) : "—"}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-6 font-sans text-[13px] text-[var(--color-muted)]">
          Papela se queda con el {n(r.comision_pct)}% de cada venta y te paga el resto. En ventas con tarjeta se descuenta la
          comisión de la terminal.
        </p>
      </section>
    </div>
  );
}
