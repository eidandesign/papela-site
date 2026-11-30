"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { useProductDrawerStore } from "@/lib/stores/productDrawerStore";
import { useCartStore } from "@/lib/stores/cartStore";
import AddToCartButton from "./AddToCartButton";
import MiniaturasFotos from "./MiniaturasFotos";
import { fotosDe } from "@/lib/fotos";
import { buscarVariacion, ejes, fotoDeModelo, hayCombinacion, modoOpciones } from "@/lib/opciones";
import { esPorMetro, sufijoPrecio } from "@/lib/unidad";
import { waProductoTexto } from "@/lib/whatsapp";
import WhatsAppLink from "./WhatsAppLink";
import useDialogo from "./useDialogo";
import useViewContent from "./useViewContent";

export default function ProductDrawer() {
  const [mounted, setMounted] = useState(false);
  // Selección del usuario ligada al producto: si cambia el producto, la
  // selección guardada deja de aplicar y cae a la primera variación.
  const [seleccion, setSeleccion] = useState<{ productId: string; varId: string } | null>(null);
  // Foto elegida en la galería (productos sin variaciones con 2+ fotos); igual
  // que la selección, ligada al producto para que otro producto abra en la portada.
  const [foto, setFoto] = useState<{ productId: string; idx: number } | null>(null);
  const { product, close } = useProductDrawerStore();
  const isOpen = product !== null;
  const panelRef = useRef<HTMLElement>(null);
  const raizRef = useRef<HTMLDivElement>(null);

  // Intentional: gates the SSR portal so it renders client-side only.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    // Al cerrar, no desbloquear el scroll si el carrito quedó abierto encima
    // (flujo agregar al carrito: este drawer se cierra y el del carrito abre).
    const unlock = () => {
      if (!useCartStore.getState().isOpen) document.body.style.overflow = "";
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      unlock();
    }
    return unlock;
  }, [isOpen]);

  // Escape, foco inicial/restaurado e inert fuera del panel (useDialogo).
  // El scroll lo maneja el efecto de arriba (convive con CartDrawer).
  useDialogo({ abierto: isOpen, onClose: close, panelRef, raizRef });

  // ViewContent del Pixel al abrir (el drawer es la vía principal de ver un
  // producto): mismas reglas que la ficha — uuid del producto, product_group
  // si tiene variantes. Cerrado (product null) resetea; reabrir vuelve a contar.
  useViewContent(
    product
      ? {
          id: product.id,
          nombre: product.nombre,
          precio: product.precio,
          tieneVariantes: (product.variaciones?.length ?? 0) > 0,
        }
      : null,
  );

  if (!mounted) return null;

  // ── Valores a mostrar: la variación seleccionada manda; si no hay, el producto ──
  // La selección solo aplica si pertenece al producto abierto; si no, primera variación.
  const variaciones = product?.variaciones ?? [];
  const selectedVarId =
    seleccion && seleccion.productId === product?.id ? seleccion.varId : variaciones[0]?.id ?? null;
  const selectedVar = variaciones.find((v) => v.id === selectedVarId) ?? null;
  // Tamaño con chips y modelo con fotos cuando las variaciones los traen (lib/opciones.ts).
  const modo = modoOpciones(variaciones);
  const { tamanos, estilos } = ejes(variaciones);
  const conTamano = modo === "tamano" || modo === "tamano-modelo";
  const conModelo = modo === "modelo" || modo === "tamano-modelo";
  const elegir = (tamano: string | null, estilo: string | null) => {
    const v = buscarVariacion(variaciones, tamano, estilo);
    if (product && v) setSeleccion({ productId: product.id, varId: v.id });
  };
  // Sin variaciones, la galería del producto (portada + demás fotos).
  const fotos = variaciones.length === 0 && product ? fotosDe(product) : [];
  const fotoIdx = foto && foto.productId === product?.id && foto.idx < fotos.length ? foto.idx : 0;
  const dispImagen = selectedVar?.imagen_url ?? fotos[fotoIdx] ?? product?.imagen_url ?? null;
  const dispPrecio = selectedVar?.precio ?? product?.precio ?? 0;
  const dispStock = selectedVar?.stock ?? product?.stock ?? 0;
  const dispColor = selectedVar?.color ?? product?.color ?? null;
  // Con chips de tamaño, el tamaño ya se ve arriba: la medida es la del producto.
  const dispMedida = conTamano ? product?.medida ?? null : selectedVar?.tamano ?? product?.medida ?? null;
  const dispNombreCompleto = selectedVar
    ? `${product?.nombre} · ${selectedVar.nombre}`
    : product?.nombre ?? "";

  return createPortal(
    <div ref={raizRef}>
    <AnimatePresence>
      {isOpen && product && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={close}
            className="fixed inset-0 bg-black/40 z-[9998]"
          />

          {/* Panel */}
          <motion.aside
            key="panel"
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={dispNombreCompleto || "Detalle del producto"}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.35, ease: [0.76, 0, 0.24, 1] }}
            className="fixed right-0 top-0 h-full left-[15%] sm:left-auto sm:w-full sm:max-w-lg bg-[var(--color-bg)] z-[9999] flex flex-col shadow-2xl rounded-l-3xl sm:rounded-none outline-none"
          >
            {/* Image + close button on top */}
            <div className="relative w-full aspect-square flex-shrink-0 bg-[var(--color-cremita-2)]">
              {dispImagen ? (
                <Image
                  src={dispImagen}
                  alt={dispNombreCompleto}
                  fill
                  sizes="(max-width: 512px) 100vw, 512px"
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[var(--color-cremita)] to-[var(--color-cremita-2)]" />
              )}
              <button
                type="button"
                onClick={close}
                aria-label="Cerrar"
                className="absolute top-4 right-4 p-2 rounded-full bg-black/30 backdrop-blur-sm hover:bg-black/50 transition-colors"
              >
                <XMarkIcon className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Content */}
            <div className="flex flex-col gap-5 px-6 py-6 flex-1 overflow-y-auto">
              {/* Name + Price */}
              <div>
                <h2 className="font-serif font-extralight text-[clamp(1.8rem,5vw,2.4rem)] text-[#403C3C] leading-tight">
                  {product.nombre}
                </h2>
                <p className="font-sans text-2xl text-[var(--color-verde)] mt-2">
                  ${dispPrecio.toLocaleString()} MXN{sufijoPrecio(product.unidad)}
                </p>
                {esPorMetro(product.unidad) && (
                  <p className="font-sans text-sm text-[var(--color-muted)] mt-1">
                    Se vende por metro: cada toque agrega 1 m del rollo.
                  </p>
                )}
              </div>

              {/* Fotos del producto (sin variaciones, con 2+ fotos) */}
              {fotos.length > 1 && (
                <MiniaturasFotos
                  fotos={fotos}
                  activa={fotoIdx}
                  onElegir={(idx) => product && setFoto({ productId: product.id, idx })}
                  nombre={product.nombre}
                />
              )}

              {/* Tamaño: chips */}
              {conTamano && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]">Tamaño</p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Tamaño">
                    {tamanos.map((t) => {
                      const activa = selectedVar?.tamano?.trim() === t;
                      const hay = hayCombinacion(variaciones, t, null);
                      return (
                        <button
                          key={t}
                          type="button"
                          aria-pressed={activa}
                          disabled={!hay}
                          onClick={() => elegir(t, selectedVar?.estilo ?? null)}
                          className={`h-10 px-4 rounded-full font-sans text-[14px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            activa
                              ? "bg-[var(--color-verde)] text-[var(--color-cremita)]"
                              : "bg-[var(--color-cremita-2)] text-[var(--color-text)] hover:bg-[var(--color-cremita)]"
                          }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Modelo: una foto por diseño */}
              {conModelo && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]">
                    Modelo{selectedVar?.estilo ? `: ${selectedVar.estilo}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-2.5" role="group" aria-label="Modelo">
                    {estilos.map((e) => {
                      const tamanoSel = conTamano ? selectedVar?.tamano ?? null : null;
                      const activa = selectedVar?.estilo?.trim() === e;
                      const hay = hayCombinacion(variaciones, tamanoSel, e);
                      const src = fotoDeModelo(variaciones, e, tamanoSel);
                      return (
                        <button
                          key={e}
                          type="button"
                          onClick={() => elegir(tamanoSel, e)}
                          disabled={!hay}
                          aria-label={e}
                          aria-pressed={activa}
                          title={e}
                          className={`relative w-16 h-16 rounded-xl overflow-hidden bg-white transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                            activa
                              ? "ring-2 ring-[var(--color-verde)] ring-offset-2 ring-offset-[var(--color-bg)]"
                              : "ring-1 ring-[var(--color-border)] hover:ring-[var(--color-verde)]/50"
                          }`}
                        >
                          {src ? (
                            <Image src={src} alt={e} fill sizes="64px" className="object-contain" />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center text-[10px] text-center text-[var(--color-muted)] px-1">{e}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Variaciones — thumbnails (solo en stock) */}
              {modo === "fotos" && variaciones.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]">
                    Opciones{selectedVar ? `: ${selectedVar.nombre}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {variaciones.map((v) => {
                      const activa = v.id === selectedVarId;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => product && setSeleccion({ productId: product.id, varId: v.id })}
                          aria-label={v.nombre}
                          aria-pressed={activa}
                          title={v.nombre}
                          className={`relative w-16 h-16 rounded-xl overflow-hidden bg-[var(--color-cremita-2)] transition-all ${
                            activa
                              ? "ring-2 ring-[var(--color-verde)] ring-offset-2 ring-offset-[var(--color-bg)]"
                              : "ring-1 ring-[var(--color-border)] hover:ring-[var(--color-verde)]/50"
                          }`}
                        >
                          {v.imagen_url ? (
                            <Image src={v.imagen_url} alt={v.nombre} fill sizes="64px" className="object-cover" />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center text-[10px] text-center text-[var(--color-muted)] px-1">
                              {v.nombre}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Description */}
              {product.descripcion && (
                <p className="font-sans text-[17px] text-[var(--color-text)] leading-relaxed">
                  {product.descripcion}
                </p>
              )}

              {/* Attributes */}
              {(dispColor || dispMedida) && (
                <dl className="flex flex-wrap gap-x-8 gap-y-3">
                  {dispColor && (
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]">Color</dt>
                      <dd className="font-sans text-sm text-[var(--color-text)] font-medium">{dispColor}</dd>
                    </div>
                  )}
                  {dispMedida && (
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]">Medida</dt>
                      <dd className="font-sans text-sm text-[var(--color-text)] font-medium">{dispMedida}</dd>
                    </div>
                  )}
                </dl>
              )}

              {/* Stock status */}
              <p className={`text-sm font-sans flex items-center gap-1.5 ${dispStock > 0 ? "text-[var(--color-verde)]" : "text-[var(--color-muted)]"}`}>
                <span>{dispStock > 0 ? "✓" : "✕"}</span>
                {dispStock > 0
                  ? dispStock <= 3
                    ? `Solo ${dispStock} disponible${dispStock > 1 ? "s" : ""}`
                    : "Disponible"
                  : "Agotado"}
              </p>

            </div>

            {/* CTAs — fixed footer */}
            <div className="flex-shrink-0 flex flex-col sm:flex-row gap-3 px-6 py-5 border-t border-[var(--color-border)] bg-[var(--color-bg)]">
              <WhatsAppLink
                ubicacion="drawer_producto"
                texto={waProductoTexto(product, dispNombreCompleto)}
                itemName={dispNombreCompleto}
                className="sm:flex-1 inline-flex items-center justify-center gap-2 rounded-full border border-[var(--color-verde)] text-[var(--color-verde)] px-5 py-3.5 text-sm font-semibold hover:bg-[var(--color-verde)]/5 transition-colors"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Consultar por WhatsApp
              </WhatsAppLink>
              <AddToCartButton
                productoId={product.id}
                nombre={dispNombreCompleto}
                precio={dispPrecio}
                imagenUrl={dispImagen}
                stock={dispStock}
                variacionId={selectedVar?.id ?? null}
                variacionNombre={selectedVar?.nombre ?? null}
                unidad={product.unidad ?? null}
                fullWidth
              />
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
    </div>,
    document.body
  );
}
