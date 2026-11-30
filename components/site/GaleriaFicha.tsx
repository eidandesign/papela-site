"use client";

import { useState } from "react";
import Image from "next/image";
import MiniaturasFotos from "./MiniaturasFotos";

/** Foto grande de la ficha /productos/<slug> con miniaturas si hay más de una. */
export default function GaleriaFicha({ fotos, nombre }: { fotos: string[]; nombre: string }) {
  const [activa, setActiva] = useState(0);
  const src = fotos[activa] ?? fotos[0] ?? null;
  return (
    <div className="flex flex-col gap-4">
      <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-[var(--color-cremita-2)]">
        {src ? (
          <Image src={src} alt={nombre} fill sizes="(max-width: 768px) 90vw, 45vw" className="object-cover" priority />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[var(--color-cremita)] to-[var(--color-cremita-2)]" />
        )}
      </div>
      <MiniaturasFotos fotos={fotos} activa={activa} onElegir={setActiva} nombre={nombre} />
    </div>
  );
}
