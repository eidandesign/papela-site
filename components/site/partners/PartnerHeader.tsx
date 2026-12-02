import Image from "next/image";
import type { PartnerPublico } from "@/lib/productos-publicos";
import { instagramUrl } from "@/lib/colecciones";
import PartnerLogo from "@/components/site/PartnerLogo";

// Encabezado de la tienda de un Papela Partner (dic-2026, estilo portada de
// perfil de Behance): su portada a lo ancho como fondo y, centrados encima,
// su logo, su marca, su línea y su Instagram. Sin la etiqueta "Papela
// Partners" (dic-2026, dueño): la página es de la marca del creador. La portada se sube en el admin
// (ficha del partner → Datos y pago). Sin portada va sobre el verde de marca
// con dos brillos suaves, para que la página siga viéndose de autor.
//
// Legibilidad: el texto es blanco sobre una foto que no controlamos, así que
// lleva un velo (negro de 20% arriba a 65% abajo, donde está el texto) y una
// sombra de texto. Nunca quitar el velo de la portada.
export default function PartnerHeader({
  partner,
  descripcion,
  piezas,
}: {
  partner: PartnerPublico;
  descripcion?: string;
  piezas: number;
}) {
  const ig = instagramUrl(partner.instagram);
  const usuarioIg = partner.instagram?.trim().replace(/^.*instagram\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, "");
  return (
    <header className="relative isolate w-full overflow-hidden rounded-[28px] md:rounded-[36px] bg-[var(--color-verde)] min-h-[440px] md:min-h-[clamp(460px,40vw,580px)] flex items-center justify-center">
      {partner.portada_url ? (
        <Image
          src={partner.portada_url}
          alt=""
          fill
          priority
          sizes="90vw"
          className="partner-hero-portada -z-10 object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(60% 70% at 15% 10%, rgba(243,230,207,0.26), transparent 70%), radial-gradient(50% 60% at 88% 100%, rgba(196,112,74,0.38), transparent 70%), var(--color-verde)",
          }}
        />
      )}
      {/* Velo para que el texto blanco se lea sobre cualquier foto. Sobre el
          verde de marca basta uno ligero (el blanco ya contrasta 8.7:1). */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 -z-10 bg-gradient-to-b ${
          partner.portada_url ? "from-black/20 via-black/30 to-black/65" : "from-transparent via-transparent to-black/20"
        }`}
      />
      {partner.portada_url && (
        // Sombra suave detrás del bloque central: con fotos muy cargadas al
        // centro (gente, piezas) el nombre seguía peleando con el fondo.
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{ background: "radial-gradient(45% 55% at 50% 52%, rgba(0,0,0,0.32), transparent 75%)" }}
        />
      )}

      <div className="flex w-full max-w-3xl flex-col items-center px-6 py-14 text-center text-white md:py-16 [text-shadow:0_1px_18px_rgba(0,0,0,0.35)]">
        <div className="partner-hero-in" style={{ ["--d" as string]: "0ms" }}>
          <PartnerLogo
            partner={partner}
            size={104}
            className="!ring-4 !ring-white/90 shadow-[0_12px_40px_rgba(0,0,0,0.35)] md:!w-[136px] md:!h-[136px]"
          />
        </div>
        <h1
          className="partner-hero-in mt-6 font-serif font-extralight leading-[1.02] text-[clamp(2.6rem,7vw,5.25rem)] text-balance"
          style={{ ["--d" as string]: "160ms" }}
        >
          {partner.marca}
        </h1>
        {descripcion && (
          <p
            className="partner-hero-in mt-4 max-w-xl font-sans text-[17px] md:text-[19px] leading-snug text-white text-balance"
            style={{ ["--d" as string]: "230ms" }}
          >
            {descripcion}
          </p>
        )}
        <div
          className="partner-hero-in mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 [text-shadow:none]"
          style={{ ["--d" as string]: "300ms" }}
        >
          {ig && (
            <a
              href={ig}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 font-sans text-[15px] font-semibold text-[var(--color-verde)] transition-colors hover:bg-[var(--color-cremita)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
              {usuarioIg ? `@${usuarioIg}` : "Instagram"}
            </a>
          )}
          <span className="font-sans text-[15px] font-medium text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.45)]">
            {piezas === 1 ? "1 pieza" : `${piezas} piezas`}
          </span>
        </div>
      </div>
    </header>
  );
}
