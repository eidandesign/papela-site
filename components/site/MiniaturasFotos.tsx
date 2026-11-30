"use client";

import Image from "next/image";

/**
 * Fila de miniaturas para cambiar la foto que se ve en grande (panel de
 * producto y ficha). Mismo aspecto que las opciones de variación del panel.
 */
export default function MiniaturasFotos({
  fotos,
  activa,
  onElegir,
  nombre,
}: {
  fotos: string[];
  activa: number;
  onElegir: (i: number) => void;
  nombre: string;
}) {
  if (fotos.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-2.5" role="group" aria-label={`Fotos de ${nombre}`}>
      {fotos.map((src, i) => {
        const esActiva = i === activa;
        return (
          <button
            key={src}
            type="button"
            onClick={() => onElegir(i)}
            aria-label={`Ver foto ${i + 1} de ${fotos.length}`}
            aria-pressed={esActiva}
            className={`relative w-16 h-16 rounded-xl overflow-hidden bg-[var(--color-cremita-2)] transition-all cursor-pointer ${
              esActiva
                ? "ring-2 ring-[var(--color-verde)] ring-offset-2 ring-offset-[var(--color-bg)]"
                : "ring-1 ring-[var(--color-border)] hover:ring-[var(--color-verde)]/50"
            }`}
          >
            <Image src={src} alt="" fill sizes="64px" className="object-cover" />
          </button>
        );
      })}
    </div>
  );
}
