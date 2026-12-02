"use client";

import { useState, type ReactNode } from "react";
import type { Variacion } from "@/lib/productos";
import { modoOpciones } from "@/lib/opciones";
import { esPorMetro, sufijoPrecio, type UnidadVenta } from "@/lib/unidad";
import { waProductoTexto } from "@/lib/whatsapp";
import GaleriaFicha from "./GaleriaFicha";
import SelectorVariacion from "./SelectorVariacion";
import AddToCartButton from "./AddToCartButton";
import WhatsAppLink from "./WhatsAppLink";
import LogoWhatsApp from "./LogoWhatsApp";

/**
 * Fotos, precio, opciones y botones de la ficha /productos/<slug>. Vive en el
 * cliente porque la variación elegida cambia a la vez la foto (columna
 * izquierda) y el precio, la medida y lo que se agrega al carrito (derecha):
 * mismo selector que el panel del producto (SelectorVariacion).
 */
export default function FichaCompra({
  producto,
  fotos,
  variaciones,
  stock,
  unidad,
  encabezado,
}: {
  producto: {
    id: string;
    nombre: string;
    slug: string | null;
    precio: number;
    imagen_url: string | null;
    descripcion: string | null;
    color: string | null;
    medida: string | null;
  };
  /** Fotos del producto (portada + demás), para cuando no hay variación con foto. */
  fotos: string[];
  /** Variaciones con existencias (las agotadas ya vienen fuera). */
  variaciones: Variacion[];
  /** Existencias del producto sin variaciones (en metros si se vende por metro). */
  stock: number;
  unidad: UnidadVenta;
  /** Categoría y título, que se renderizan en el servidor. */
  encabezado: ReactNode;
}) {
  const [varId, setVarId] = useState<string | null>(variaciones[0]?.id ?? null);
  const seleccionada = variaciones.find((v) => v.id === varId) ?? null;

  const conTamano = ["tamano", "tamano-modelo"].includes(modoOpciones(variaciones));
  const precio = seleccionada?.precio ?? producto.precio;
  const disponibles = seleccionada ? seleccionada.stock : stock;
  const color = seleccionada?.color ?? producto.color;
  // Con chips de tamaño, el tamaño ya se ve en el selector: la medida es la del producto.
  const medida = conTamano ? producto.medida : seleccionada?.tamano ?? producto.medida;
  const nombreCompleto = seleccionada ? `${producto.nombre} · ${seleccionada.nombre}` : producto.nombre;
  const fotosVista = seleccionada?.imagen_url ? [seleccionada.imagen_url] : fotos;
  const imagen = seleccionada?.imagen_url ?? producto.imagen_url;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-start">
      {/* key: al cambiar de variación la galería vuelve a su primera foto */}
      <GaleriaFicha key={seleccionada?.id ?? "producto"} fotos={fotosVista} nombre={nombreCompleto} />

      <div className="flex flex-col">
        {encabezado}
        <p className="font-sans text-2xl text-[var(--color-verde)] mb-6">
          ${precio.toLocaleString()} MXN{sufijoPrecio(unidad)}
        </p>

        {variaciones.length > 0 && (
          <div className="flex flex-col gap-5 mb-6">
            <SelectorVariacion variaciones={variaciones} seleccionada={seleccionada} onElegir={setVarId} />
          </div>
        )}

        {producto.descripcion && (
          <p className="font-sans text-[18px] text-[var(--color-text)] leading-relaxed mb-6">
            {producto.descripcion}
          </p>
        )}

        {(color || medida) && (
          <dl className="flex flex-wrap gap-x-10 gap-y-2 mb-8 text-sm">
            {color && (
              <div>
                <dt className="text-[var(--color-muted)]">Color</dt>
                <dd className="text-[var(--color-text)] font-medium">{color}</dd>
              </div>
            )}
            {medida && (
              <div>
                <dt className="text-[var(--color-muted)]">Medida</dt>
                <dd className="text-[var(--color-text)] font-medium">{medida}</dd>
              </div>
            )}
          </dl>
        )}

        <p className="text-sm text-[var(--color-muted)] mb-6">
          {disponibles <= 0
            ? "Por el momento agotado"
            : esPorMetro(unidad)
              ? `✓ Se vende por metro · quedan ${disponibles} m`
              : "✓ Disponible"}
        </p>

        <div className="flex flex-wrap gap-3">
          <AddToCartButton
            productoId={producto.id}
            nombre={nombreCompleto}
            precio={precio}
            imagenUrl={imagen}
            stock={disponibles}
            variacionId={seleccionada?.id ?? null}
            variacionNombre={seleccionada?.nombre ?? null}
            unidad={unidad}
          />
          <WhatsAppLink
            ubicacion="ficha_producto"
            aria-label="Consultar por WhatsApp"
            texto={waProductoTexto(producto, nombreCompleto)}
            itemName={nombreCompleto}
            className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-[var(--color-verde)] text-[var(--color-verde)] px-6 py-3.5 text-sm font-semibold hover:bg-[var(--color-verde)]/5 transition-colors"
          >
            <LogoWhatsApp />
            Consultar
          </WhatsAppLink>
        </div>
      </div>
    </div>
  );
}
