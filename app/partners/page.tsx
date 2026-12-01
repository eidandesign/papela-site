import type { Metadata } from "next";
import Image from "next/image";
import {
  ArrowDownIcon,
  BanknotesIcon,
  BuildingStorefrontIcon,
  ChatBubbleLeftRightIcon,
  ChevronDownIcon,
  HeartIcon,
  MegaphoneIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import ScrollReveal from "@/components/site/ScrollReveal";
import SolicitudPartners from "@/components/site/partners/SolicitudPartners";
import { CONDICIONES, REGLAMENTO } from "@/lib/creadores/config";

// Papela Partners (/partners, nov-2026): landing PÚBLICA del programa de
// consignación. Seis bloques: Hero → Cómo funciona → Reparto → Por qué Papela
// → Reglas (acordeón con las 12 reglas, el único lugar donde aparecen) →
// Solicitud (escribe en `creadores_postulaciones`). /creadores redirige aquí.
// Paleta base: verde + cremita + terracota.

export const revalidate = 3600;

const URL_PAGINA = "https://www.papela-atelier.com/partners";
const TITULO = "Papela Partners | Vende tus piezas hechas a mano en Puebla";
const DESCRIPCION =
  "Exhibe y vende tus piezas hechas a mano en Papela Atelier, Puebla. Tú pones el precio; te pagamos cada mes el 70% de cada venta.";
const FOTO = "/images/creadores/hero-creadores.jpg";

export const metadata: Metadata = {
  title: { absolute: TITULO },
  description: DESCRIPCION,
  alternates: { canonical: URL_PAGINA },
  openGraph: {
    title: TITULO,
    description: DESCRIPCION,
    url: URL_PAGINA,
    type: "website",
    locale: "es_MX",
    images: [{ url: FOTO, width: 1289, height: 1600, alt: "Piezas de creadores independientes en Papela Atelier" }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRIPCION, images: [FOTO] },
};

const C = CONDICIONES;

const PASOS = [
  { icono: ChatBubbleLeftRightIcon, titulo: "Solicita tu espacio.", texto: "Cuéntanos qué haces y mándanos fotos." },
  {
    icono: BuildingStorefrontIcon,
    titulo: "Entrega tus piezas.",
    texto: "Las registramos en tu inventario y lo confirmas por WhatsApp.",
  },
  { icono: BanknotesIcon, titulo: "Vendemos y te pagamos.", texto: "Cada mes, por transferencia." },
];

const MOTIVOS = [
  { icono: BuildingStorefrontIcon, texto: "Un espacio en la única tienda de papelería creativa de su tipo en Puebla." },
  { icono: HeartIcon, texto: "Clientes que buscan piezas hechas con cariño." },
  { icono: MegaphoneIcon, texto: "Presencia en Papela News y en la pantalla de la tienda." },
];

const EJEMPLO = 200;
const PARA_TI = (EJEMPLO * C.gananciaCreador) / 100;
const PARA_PAPELA = EJEMPLO - PARA_TI;

function Cta({ href, children, claro = false }: { href: string; children: React.ReactNode; claro?: boolean }) {
  return (
    <a
      href={href}
      className={`group relative inline-flex min-h-12 items-center justify-center gap-2 overflow-hidden rounded-full px-7 py-3.5 font-sans text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${
        claro
          ? "bg-[var(--color-cremita)] text-[var(--color-verde)]"
          : "bg-[var(--color-verde)] text-[var(--color-cremita)]"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-0 origin-left scale-x-0 transition-transform duration-500 ease-out group-hover:scale-x-100 ${claro ? "bg-white" : "bg-black/15"}`}
      />
      <span className="relative">{children}</span>
      <ArrowDownIcon className="relative h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden="true" />
    </a>
  );
}

function Encabezado({ eyebrow, titulo, id, centrado = false }: { eyebrow: string; titulo: string; id: string; centrado?: boolean }) {
  return (
    <ScrollReveal className={centrado ? "text-center" : ""}>
      <p className="label text-[var(--color-terracota)] mb-3">{eyebrow}</p>
      <h2
        id={id}
        className={`font-serif italic text-[#403C3C] text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.05] max-w-3xl ${centrado ? "mx-auto" : ""}`}
      >
        {titulo}
      </h2>
    </ScrollReveal>
  );
}

// Número de la primera regla de cada grupo (la numeración corre de 1 a 12).
const INICIO_GRUPO = REGLAMENTO.reduce<number[]>((acc, g, i) => [...acc, i === 0 ? 1 : acc[i - 1] + REGLAMENTO[i - 1].reglas.length], []);

export default function PartnersPage() {
  return (
    <>
      {/* 1 · Hero */}
      <section
        aria-labelledby="partners-titulo"
        className="relative mt-6 rounded-[32px] md:rounded-[48px] overflow-hidden min-h-[80vh] flex flex-col"
        style={{ width: "98vw", marginLeft: "1vw", marginRight: "1vw", backgroundColor: "var(--color-verde)" }}
      >
        <div className="flex-1 flex flex-col items-center justify-center px-6 md:px-20 pt-[140px] md:pt-[180px] pb-16 md:pb-20">
          <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-16 items-center">
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <p className="label text-[var(--color-cremita)]/85 mb-5 md:mb-6">Papela Partners</p>
              <h1
                id="partners-titulo"
                className="font-serif italic text-[clamp(2.5rem,5.5vw,5rem)] leading-[1.05] text-[var(--color-cremita)] max-w-xl mb-5 md:mb-6"
              >
                Tu trabajo merece un rincón creativo
              </h1>
              <p className="font-sans text-[18px] leading-[26px] text-[var(--color-cremita)]/90 max-w-lg mb-10">
                Si haces papelería, ilustración, cerámica o piezas hechas a mano, exhibe y vende tus productos en Papela
                Atelier, Puebla.
              </p>
              <Cta href="#solicitud" claro>
                Solicitar un espacio
              </Cta>
            </div>
            <div className="relative mx-auto w-full max-w-[520px]">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] md:rounded-[36px] rotate-[1.5deg] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.5)]">
                <Image
                  src={FOTO}
                  alt="Piezas de papelería independiente: plumas ilustradas, libretas y stickers"
                  fill
                  priority
                  sizes="(min-width: 1024px) 520px, 90vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2 · Cómo funciona */}
      <section aria-labelledby="como-titulo" className="w-[90%] mx-auto py-12 md:py-16 mt-6 md:mt-10">
        <Encabezado eyebrow="Cómo funciona" titulo="Tres pasos y listo." id="como-titulo" centrado />
        <ol className="mt-10 md:mt-14 grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
          {PASOS.map((paso, i) => (
            <li key={paso.titulo} className="h-full">
              <ScrollReveal delay={i * 0.08} className="h-full">
                <div className="h-full rounded-[28px] bg-[#FAF8F5] border border-[var(--color-border)] p-7">
                  <div className="flex items-center justify-between mb-6">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-verde)] text-[var(--color-cremita)]">
                      <paso.icono className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="font-serif italic text-[44px] leading-none text-[var(--color-verde)]/25" aria-hidden="true">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="font-serif italic text-[24px] leading-tight text-[#403C3C] mb-2">
                    <span className="sr-only">Paso {i + 1}: </span>
                    {paso.titulo}
                  </h3>
                  <p className="font-sans text-[16px] leading-[24px] text-[var(--color-muted)]">{paso.texto}</p>
                </div>
              </ScrollReveal>
            </li>
          ))}
        </ol>
      </section>

      {/* 3 · Así se reparte cada venta */}
      <section aria-labelledby="reparto-titulo" className="w-[90%] mx-auto py-12 md:py-16">
        <ScrollReveal>
          <div className="rounded-[32px] md:rounded-[48px] bg-[var(--color-cremita)] px-7 py-12 md:px-16 md:py-16 grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-10 items-center">
            <div>
              <p className="label text-[var(--color-terracota)] mb-3">Así se reparte cada venta</p>
              <h2 id="reparto-titulo" className="font-serif italic text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.05] text-[var(--color-verde)]">
                Tú pones el precio
              </h2>
            </div>
            <div className="rounded-[28px] bg-white p-6 md:p-8 shadow-[0_24px_48px_-28px_rgba(18,83,92,0.35)]">
              <div className="flex items-baseline justify-between">
                <span className="font-sans text-[15px] text-[var(--color-muted)]">Precio de venta</span>
                <span className="font-serif text-[40px] leading-none text-[#403C3C] tabular-nums">${EJEMPLO}</span>
              </div>
              <div className="mt-6 flex h-4 overflow-hidden rounded-full" aria-hidden="true">
                <span className="bg-[var(--color-verde)]" style={{ width: `${C.gananciaCreador}%` }} />
                <span className="bg-[var(--color-terracota)]" style={{ width: `${C.comisionPapela}%` }} />
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[var(--color-verde)] px-5 py-4 text-[var(--color-cremita)]">
                  <dt className="font-sans text-[14px] opacity-90">Para ti ({C.gananciaCreador}%)</dt>
                  <dd className="font-serif text-[32px] leading-tight tabular-nums">${PARA_TI}</dd>
                </div>
                <div className="rounded-2xl bg-[var(--color-cremita-3)] px-5 py-4 text-[var(--color-terracota)]">
                  <dt className="font-sans text-[14px]">Para Papela ({C.comisionPapela}%)</dt>
                  <dd className="font-serif text-[32px] leading-tight tabular-nums">${PARA_PAPELA}</dd>
                </div>
              </dl>
              <p className="sr-only">
                De una venta de ${EJEMPLO} MXN, ${PARA_TI} son para ti y ${PARA_PAPELA} para Papela.
              </p>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 4 · Por qué Papela */}
      <section aria-labelledby="porque-titulo" className="w-[90%] mx-auto py-12 md:py-16">
        <Encabezado eyebrow="Por qué Papela" titulo="Un lugar que quiere tus piezas tanto como tú." id="porque-titulo" />
        <ul className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          {MOTIVOS.map((m, i) => (
            <li key={m.texto} className="h-full">
              <ScrollReveal delay={i * 0.06} className="h-full">
                <div className="h-full flex items-start gap-4 rounded-[24px] bg-white/70 border border-[var(--color-border)] p-6">
                  <m.icono className="h-7 w-7 shrink-0 text-[var(--color-terracota)]" aria-hidden="true" />
                  <span className="font-sans text-[17px] leading-[25px] text-[var(--color-text)]">{m.texto}</span>
                </div>
              </ScrollReveal>
            </li>
          ))}
        </ul>
        <ScrollReveal>
          <div className="mt-8 flex items-start gap-3 rounded-[24px] border border-dashed border-[var(--color-verde)]/40 px-6 py-5">
            <SparklesIcon className="h-6 w-6 shrink-0 text-[var(--color-verde)]" aria-hidden="true" />
            <p className="font-sans text-[16px] leading-[24px] text-[var(--color-muted)]">
              Buscamos piezas originales y bien terminadas: papelería, ilustración, encuadernación, cerámica, textiles y
              objetos de diseño. El espacio es limitado, así que revisamos cada solicitud.
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* 5 · Reglas (único lugar de la página donde aparecen) */}
      <section
        id="reglas"
        aria-labelledby="reglas-titulo"
        className="scroll-mt-28 w-[90%] mx-auto py-12 md:py-16 grid grid-cols-1 lg:grid-cols-[1fr_1.6fr] gap-8 lg:gap-16"
      >
        <ScrollReveal>
          <p className="label text-[var(--color-terracota)] mb-3">Reglas</p>
          <h2 id="reglas-titulo" className="font-serif font-extralight text-[#403C3C] text-[clamp(2rem,4vw,3.25rem)] leading-[1.1]">
            Reglamento de consignación
          </h2>
          <p className="mt-4 font-sans text-[16px] leading-[24px] text-[var(--color-muted)] max-w-sm">
            Sin contrato formal: lo aceptas con la casilla de la solicitud y confirmas cada entrega por WhatsApp.
          </p>
        </ScrollReveal>
        <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
          {REGLAMENTO.map((g, gi) => (
            <details key={g.grupo} className="group py-5">
              <summary className="flex min-h-11 items-center justify-between gap-4 cursor-pointer list-none rounded-lg [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-verde)]">
                <span className="font-serif italic text-[22px] leading-tight text-[#403C3C]">{g.grupo}</span>
                <ChevronDownIcon
                  className="w-5 h-5 shrink-0 text-[var(--color-verde)] transition-transform duration-300 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <ol className="mt-3 flex flex-col gap-3 max-w-2xl" start={INICIO_GRUPO[gi]}>
                {g.reglas.map((r, ri) => {
                  const n = INICIO_GRUPO[gi] + ri;
                  return (
                    <li key={r.titulo} className="flex gap-3 font-sans text-[16px] leading-[24px] text-[var(--color-muted)]">
                      <span className="w-6 shrink-0 font-semibold text-[var(--color-terracota)] tabular-nums">{n}.</span>
                      <span>
                        <strong className="font-semibold text-[var(--color-text)]">{r.titulo}</strong> {r.texto}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </details>
          ))}
        </div>
      </section>

      {/* 6 · Solicitud */}
      <section id="solicitud" aria-labelledby="solicitud-titulo" className="scroll-mt-28 w-[90%] mx-auto py-12 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-16">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <ScrollReveal>
              <p className="label text-[var(--color-terracota)] mb-3">Solicitud</p>
              <h2 id="solicitud-titulo" className="font-serif italic text-[#403C3C] text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.05] mb-4">
                ¿Quieres estar en Papela?
              </h2>
              <p className="font-sans text-[17px] leading-[26px] text-[var(--color-muted)] max-w-md">
                Cuéntanos de ti. Te respondemos por WhatsApp en menos de una semana.
              </p>
            </ScrollReveal>
          </div>
          <div className="relative rounded-[28px] md:rounded-[36px] bg-white/60 border border-[var(--color-border)] p-6 md:p-10">
            <SolicitudPartners />
          </div>
        </div>
      </section>
    </>
  );
}
