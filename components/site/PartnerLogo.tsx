import Image from "next/image";
import type { PartnerPublico } from "@/lib/productos-publicos";

// Logo de un Papela Partner en un círculo. Sin logo, sus iniciales sobre
// cremita: la tienda del creador se reconoce igual mientras sube el suyo.
export default function PartnerLogo({
  partner,
  size,
  className = "",
}: {
  partner: Pick<PartnerPublico, "marca" | "logo_url">;
  size: number;
  className?: string;
}) {
  const iniciales = partner.marca
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={`relative inline-flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-cremita)] ring-1 ring-[rgba(64,60,60,0.12)] ${className}`}
      style={{ width: size, height: size }}
    >
      {partner.logo_url ? (
        <Image src={partner.logo_url} alt={`Logo de ${partner.marca}`} fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <span aria-hidden="true" className="font-serif text-[var(--color-verde)]" style={{ fontSize: size * 0.38 }}>
          {iniciales || "·"}
        </span>
      )}
    </span>
  );
}
