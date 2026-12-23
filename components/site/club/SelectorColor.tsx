"use client";

// Selector de color propio del editor de la tarjeta. Ocupa la hoja (no es un
// globo del navegador, que se abre donde quiere y tapa la tarjeta), así que el
// color se ve en vivo arriba. "Atrás" regresa a como estaba; "Listo" lo deja.
//
// El tono/saturación/brillo viven aquí en HSV y no se releen del hex: en un gris
// o un negro el hex ya no dice qué tono traía y la barra brincaría a rojo.

import { useEffect, useRef, useState } from "react";
import { CheckIcon, ChevronLeftIcon } from "@heroicons/react/24/outline";
import { hexAHsv, hsvAHex, leerHex, type Hsv } from "@/lib/club/color";
import { FilaMuestras, aroElegido } from "./EditorUI";

const SUGERIDOS = [
  "#12535c", "#8ab25a", "#7dbbc9", "#014375", "#b9a8f0", "#eec3d7",
  "#f27b9b", "#ffbe9e", "#d07c62", "#8c482a", "#fff3b0", "#f3e6cf", "#422526",
];

const acota = (v: number) => Math.max(0, Math.min(1, v));

export default function SelectorColor({ titulo, color, onColor, mezcla, onAtras, onListo }: {
  titulo: string;
  color: string;
  onColor: (hex: string) => void;
  /** Los colores del degradado, para pasar de uno a otro sin salir. */
  mezcla?: { colores: readonly string[]; actual: number; onActual: (i: number) => void };
  onAtras: () => void;
  onListo: () => void;
}) {
  const [hsv, setHsv] = useState<Hsv>(() => hexAHsv(color));
  const [texto, setTexto] = useState<string | null>(null); // null = no se está escribiendo
  const area = useRef<HTMLDivElement>(null);
  const atras = useRef<HTMLButtonElement>(null);

  useEffect(() => { atras.current?.focus({ preventScroll: true }); }, []);

  function cambia(n: Hsv) {
    setHsv(n);
    setTexto(null);
    onColor(hsvAHex(n));
  }
  function ponHex(hex: string) {
    setHsv(hexAHsv(hex));
    onColor(hex);
  }

  function alApuntar(e: React.PointerEvent<HTMLDivElement>) {
    if (!area.current) return;
    const r = area.current.getBoundingClientRect();
    cambia({ ...hsv, s: acota((e.clientX - r.left) / r.width), v: 1 - acota((e.clientY - r.top) / r.height) });
  }
  function alTeclearArea(e: React.KeyboardEvent) {
    const p = e.shiftKey ? 0.1 : 0.02;
    const d = { ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, p], ArrowDown: [0, -p] }[e.key];
    if (!d) return;
    e.preventDefault();
    cambia({ ...hsv, s: acota(hsv.s + d[0]), v: acota(hsv.v + d[1]) });
  }

  const actual = hsvAHex(hsv);
  const manija = "rounded-full border-[3px] border-white shadow-[0_1px_6px_rgba(0,0,0,0.35)]";

  return (
    <div className="flex h-full flex-col">
      <style>{`
        .club-tono { -webkit-appearance: none; appearance: none; width: 100%; height: 44px; background: transparent; cursor: pointer; touch-action: none; }
        .club-tono::-webkit-slider-runnable-track { height: 16px; border-radius: 9999px; background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); }
        .club-tono::-moz-range-track { height: 16px; border-radius: 9999px; background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); }
        .club-tono::-webkit-slider-thumb { -webkit-appearance: none; width: 28px; height: 28px; margin-top: -6px; border-radius: 9999px; border: 3px solid #fff; background: var(--tono); box-shadow: 0 1px 6px rgba(0,0,0,.35); }
        .club-tono::-moz-range-thumb { width: 22px; height: 22px; border-radius: 9999px; border: 3px solid #fff; background: var(--tono); box-shadow: 0 1px 6px rgba(0,0,0,.35); }
      `}</style>

      <div className="flex items-center justify-between gap-2 px-3 pt-3">
        <button ref={atras} type="button" onClick={onAtras} aria-label="Atrás, sin cambiar el color"
          className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--color-text)] hover:bg-[var(--color-cremita-3)] transition">
          <ChevronLeftIcon className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        </button>
        {mezcla ? (
          <div className="flex items-center gap-3">
            {mezcla.colores.map((c, i) => (
              <button key={i} type="button" onClick={() => mezcla.onActual(i)}
                aria-label={`Color ${i + 1} del degradado`} aria-pressed={mezcla.actual === i}
                className={`h-9 w-9 rounded-lg transition duration-200 active:scale-95 ${aroElegido(mezcla.actual === i)}`}
                style={{ backgroundColor: c }} />
            ))}
          </div>
        ) : (
          <h2 className="font-serif text-[20px] leading-none text-[var(--color-text)]">{titulo}</h2>
        )}
        <button type="button" onClick={onListo}
          className="flex h-11 items-center gap-1.5 rounded-full bg-[var(--color-verde)] px-5 text-sm font-semibold text-[var(--color-cremita)] hover:opacity-85 transition">
          <CheckIcon className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
          Listo
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] md:flex-none">
        <div
          ref={area}
          role="slider"
          tabIndex={0}
          aria-label="Intensidad y brillo"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(hsv.s * 100)}
          aria-valuetext={`Intensidad ${Math.round(hsv.s * 100)}%, brillo ${Math.round(hsv.v * 100)}%`}
          onKeyDown={alTeclearArea}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); alApuntar(e); }}
          onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) alApuntar(e); }}
          className="relative min-h-[104px] flex-1 cursor-crosshair touch-none rounded-2xl md:h-56 md:flex-none"
          style={{
            background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${hsv.h} 100% 50%)`,
          }}
        >
          {/* La manija se queda siempre dentro del cuadro */}
          <span aria-hidden="true" className={`pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 ${manija}`}
            style={{
              left: `clamp(14px, ${hsv.s * 100}%, calc(100% - 14px))`,
              top: `clamp(14px, ${(1 - hsv.v) * 100}%, calc(100% - 14px))`,
              backgroundColor: actual,
            }} />
        </div>

        <div className="flex items-center gap-4">
          <input type="range" min={0} max={360} step={1} value={Math.round(hsv.h)} aria-label="Tono"
            onChange={(e) => cambia({ ...hsv, h: Number(e.target.value) })}
            className="club-tono min-w-0 flex-1" style={{ "--tono": `hsl(${hsv.h} 100% 50%)` } as React.CSSProperties} />
          <input type="text" aria-label="Código del color" value={texto ?? actual.toUpperCase()}
            maxLength={7} spellCheck={false} autoCapitalize="characters" autoComplete="off"
            onChange={(e) => {
              setTexto(e.target.value);
              const hex = leerHex(e.target.value);
              // Un código de 3 letras puede ser uno de 6 a medias: se aplica al salir.
              if (hex && e.target.value.replace("#", "").trim().length === 6) ponHex(hex);
            }}
            onBlur={() => {
              const hex = texto === null ? null : leerHex(texto);
              if (hex) ponHex(hex);
              setTexto(null);
            }}
            className="h-10 w-[104px] flex-shrink-0 rounded-xl bg-[var(--color-cremita-3)] text-center text-base tabular-nums text-[var(--color-text)] outline-none focus:ring-2 focus:ring-[var(--color-verde)]" />
        </div>

        <FilaMuestras>
          {SUGERIDOS.map((c) => (
            <button key={c} type="button" onClick={() => { setTexto(null); ponHex(c); }}
              aria-label={`Color ${c}`} aria-pressed={actual === c}
              className={`h-10 w-10 flex-shrink-0 rounded-xl transition duration-200 active:scale-95 ${aroElegido(actual === c)}`}
              style={{ backgroundColor: c }} />
          ))}
        </FilaMuestras>
      </div>
    </div>
  );
}
