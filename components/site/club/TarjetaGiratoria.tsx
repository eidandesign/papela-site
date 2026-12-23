"use client";

// Cuerpo 3D de la tarjeta del Club: dos caras, canto, sombra, giro arrastrando
// o con botón, inclinación (mouse, sensor del celular o vaivén en reposo) y el
// brillo del foil. El contenido de cada cara llega ya hecho por props.
//
// Reglas del 3D: `filter`, `overflow` y `mask` en un contenedor con
// preserve-3d lo APLANAN. Por eso la sombra es un elemento aparte y el recorte
// de las esquinas vive dentro de cada cara (`.club3d-recorte`).
//
// La posición NO es estado de React: el loop la escribe directo en el DOM. Solo
// `lado` (qué cara se ve) y `volteada` (a cuál va) provocan un render.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowPathIcon, DevicePhoneMobileIcon } from "@heroicons/react/24/outline";
import { TARJETA_H, TARJETA_W } from "@/lib/club/tarjeta-foil";
import type { FoilRef } from "./FoilCanvas";
import { useInclinacion } from "./useInclinacion";

/** Px que se mueve el dedo antes de que un toque cuente como arrastre. */
const UMBRAL = 8;

type Props = {
  frente: ReactNode;
  reverso: ReactNode;
  foilFrente: RefObject<FoilRef | null>;
  foilReverso: RefObject<FoilRef | null>;
  /** Recibe la función que pide un cuadro más (cambió el foil o su máscara). */
  despertarRef: RefObject<(() => void) | null>;
  reducida: boolean;
  /** Mientras se acomoda una cosita la tarjeta se queda de frente y quieta. */
  congelada: boolean;
  /** Editor abierto: la tarjeta se achica para caber también a lo alto. */
  compacta?: boolean;
  colorPapel: string;
  tinta: string;
};

const lados = (ry: number) => {
  const c = ((ry % 360) + 540) % 360 - 180;
  const atras = Math.abs(c) > 90;
  return { atras, local: atras ? (c > 0 ? c - 180 : c + 180) : c };
};

export default function TarjetaGiratoria({
  frente, reverso, foilFrente, foilReverso, despertarRef, reducida, congelada, compacta = false, colorPapel, tinta,
}: Props) {
  const tarjeta = useRef<HTMLDivElement>(null);
  const eje = useRef<HTMLDivElement>(null);
  const sombra = useRef<HTMLDivElement>(null);
  const luzFrente = useRef<HTMLDivElement>(null);
  const luzReverso = useRef<HTMLDivElement>(null);

  const [atras, setAtras] = useState(false); // la cara que se ve ahora
  const [volteada, setVolteada] = useState(false); // la cara a la que va
  const { inclinacion, estado: sensor, pedir } = useInclinacion(!reducida);

  // Física del giro. ry/rx en grados; `obj` = medias vueltas.
  const g = useRef({
    ry: -16, rx: 6, vy: 0, obj: 0, hx: 0, hy: 0, tocada: 0,
    drag: null as null | { id: number; x: number; y: number; ry: number; rx: number; activo: boolean },
    arrastro: false,
  });
  const opciones = useRef({ reducida, congelada });

  // Escala: el lienzo mide 380×615 siempre y se achica completo si no cabe.
  useLayoutEffect(() => {
    const el = tarjeta.current;
    const padre = el?.parentElement;
    if (!el || !padre) return;
    const ajusta = () => {
      const alto = compacta ? padre.clientHeight / TARJETA_H : 1;
      el.style.setProperty("--s", String(Math.max(0.2, Math.min(1, padre.clientWidth / TARJETA_W, alto))));
    };
    ajusta();
    const ro = new ResizeObserver(ajusta);
    ro.observe(padre);
    return () => ro.disconnect();
  }, [compacta]);

  // Loop de animación. Se detiene con la pestaña oculta, con la tarjeta fuera
  // de pantalla y, con movimiento reducido, en cuanto no hay nada que mover.
  useEffect(() => {
    const el = tarjeta.current;
    if (!el) return;
    const s = g.current;
    let cuadro = 0;
    let visible = true;
    let antes = 0;
    const inicio = performance.now();

    const pinta = () => {
      const { atras: detras, local } = lados(s.ry);
      if (eje.current) eje.current.style.transform = `rotateX(${s.rx}deg) rotateY(${s.ry}deg)`;
      if (sombra.current) {
        const ancho = Math.max(0.12, Math.abs(Math.cos((s.ry * Math.PI) / 180)));
        sombra.current.style.transform = `translate(${-local * 0.35}px,${10 + s.rx * 0.8}px) scaleX(${ancho})`;
      }
      const luz = (detras ? luzReverso : luzFrente).current;
      if (luz) {
        luz.style.background =
          `linear-gradient(${115 + local}deg,transparent ${30 + local}%,rgba(255,255,255,.10) ${48 + local}%,transparent ${66 + local}%)`;
      }
      (detras ? foilReverso : foilFrente).current?.pintar(local / 38, s.rx / 30);
      setAtras(detras); // sin cambio, React no vuelve a renderizar
    };

    const paso = (ahora: number) => {
      cuadro = 0;
      const { reducida: quieta, congelada: fija } = opciones.current;
      // Cuadros de 60 por segundo: el resorte se siente igual en pantallas de 120 Hz.
      let f = Math.min(6, antes ? (ahora - antes) / (1000 / 60) : 1);
      antes = ahora;
      let sigue = true;
      if (!s.drag?.activo) {
        let my = s.obj * 180;
        let mx = 0;
        if (!fija && !quieta) {
          const inc = inclinacion.current;
          if (inc) { my += inc.ry; mx = inc.rx; }
          else {
            const T = (ahora - inicio) / 1000;
            const ocio = ahora - s.tocada < 1200 ? 0 : 1;
            my += s.hx * 17 + ocio * Math.sin(T * 0.8) * 11;
            mx = s.hy * -13 + ocio * Math.cos(T * 0.62) * 6;
          }
        }
        if (quieta) {
          s.ry = my; s.rx = mx; s.vy = 0;
          sigue = false;
        } else {
          for (; f > 0; f -= 1) {
            const h = Math.min(1, f);
            s.vy = (s.vy + (my - s.ry) * 0.016 * h) * 0.86 ** h;
            s.ry += s.vy * h;
            s.rx += (mx - s.rx) * (1 - 0.93 ** h);
          }
        }
      }
      pinta();
      if (sigue) despierta();
    };

    const despierta = () => {
      if (!cuadro && visible && !document.hidden) cuadro = requestAnimationFrame(paso);
    };
    const duerme = () => { cancelAnimationFrame(cuadro); cuadro = 0; antes = 0; };
    const alCambiarPestana = () => (document.hidden ? duerme() : despierta());

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) despierta(); else duerme();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", alCambiarPestana);
    despertarRef.current = despierta;
    despierta();
    return () => {
      duerme();
      io.disconnect();
      document.removeEventListener("visibilitychange", alCambiarPestana);
      despertarRef.current = null;
    };
  }, [despertarRef, foilFrente, foilReverso, inclinacion]);

  useEffect(() => {
    opciones.current = { reducida, congelada };
    despertarRef.current?.();
  }, [reducida, congelada, despertarRef]);

  const voltear = useCallback(() => {
    g.current.obj += 1;
    g.current.tocada = performance.now();
    setVolteada(g.current.obj % 2 !== 0);
    despertarRef.current?.();
  }, [despertarRef]);

  // ── Arrastre ──
  // Un toque sigue siendo un toque: el arrastre empieza hasta pasar UMBRAL px y
  // solo si va en horizontal; en vertical manda el scroll (touch-action: pan-y).
  function alBajar(e: React.PointerEvent<HTMLDivElement>) {
    const s = g.current;
    s.arrastro = false;
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    s.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ry: s.ry, rx: s.rx, activo: false };
  }

  function alMover(e: React.PointerEvent<HTMLDivElement>) {
    const s = g.current;
    const d = s.drag;
    if (d && d.id === e.pointerId) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.activo) {
        // El mouse pudo soltarse fuera de la tarjeta antes de empezar a arrastrar.
        if (e.pointerType === "mouse" && e.buttons === 0) { s.drag = null; return; }
        if (Math.hypot(dx, dy) < UMBRAL) return;
        if (Math.abs(dx) <= Math.abs(dy)) { s.drag = null; return; }
        // Se parte de donde va la tarjeta ahora y se descuenta el umbral: así
        // no brinca, y un dedo rápido (un solo evento largo) sí cuenta completo.
        Object.assign(d, { activo: true, x: d.x + Math.sign(dx) * UMBRAL, ry: s.ry, rx: s.rx });
        s.arrastro = true;
        s.vy = 0;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      s.ry = d.ry + (e.clientX - d.x) * 0.55;
      s.rx = Math.max(-28, Math.min(28, d.rx - dy * 0.2));
      despertarRef.current?.();
    } else if (e.pointerType === "mouse" && !congelada) {
      const r = e.currentTarget.getBoundingClientRect();
      s.hx = ((e.clientX - r.left) / r.width) * 2 - 1;
      s.hy = ((e.clientY - r.top) / r.height) * 2 - 1;
      s.tocada = performance.now();
    }
  }

  function alSoltar(e: React.PointerEvent<HTMLDivElement>) {
    const s = g.current;
    if (!s.drag || s.drag.id !== e.pointerId) return;
    const { activo } = s.drag;
    s.drag = null;
    if (!activo) return;
    s.obj = Math.round(s.ry / 180);
    s.tocada = performance.now();
    setVolteada(s.obj % 2 !== 0);
    despertarRef.current?.();
  }

  // El click que algunos navegadores mandan al terminar un arrastre no abre
  // nada. `detail === 0` = teclado o lector de pantalla: ese siempre pasa.
  function filtraClick(e: React.MouseEvent) {
    if (!g.current.arrastro || e.detail === 0) return;
    g.current.arrastro = false;
    e.preventDefault();
    e.stopPropagation();
  }

  const cara = "absolute inset-0 pointer-events-auto [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";
  // Fix iOS: el mask fuerza el recorte redondeado cuando un hijo se anima.
  const recorte = {
    backgroundColor: colorPapel,
    isolation: "isolate" as const,
    WebkitMaskImage: "-webkit-radial-gradient(#fff, #000)",
  };
  const canto = { background: `color-mix(in srgb, ${colorPapel} 68%, #000)` };

  return (
    <div className={`flex flex-col items-center w-full ${compacta ? "h-full" : ""}`}>
      <div className={`w-full flex justify-center ${compacta ? "flex-1 min-h-0 items-center" : ""}`}>
        <div
          ref={tarjeta}
          data-tarjeta
          onPointerDown={alBajar}
          onPointerMove={alMover}
          onPointerUp={alSoltar}
          onPointerCancel={alSoltar}
          onPointerLeave={() => { g.current.hx = 0; g.current.hy = 0; }}
          onClickCapture={filtraClick}
          onDragStart={(e) => e.preventDefault()}
          className="relative flex-shrink-0 transition-[width,height] duration-300 motion-reduce:transition-none touch-pan-y select-none cursor-grab active:cursor-grabbing [-webkit-touch-callout:none]"
          style={{
            "--s": 1,
            "--ink": tinta,
            width: `calc(${TARJETA_W}px * var(--s))`,
            height: `calc(${TARJETA_H}px * var(--s))`,
            perspective: "1200px",
          } as React.CSSProperties}
        >
          <div ref={sombra} aria-hidden="true"
            className="absolute rounded-[40px] opacity-[0.42] blur-[30px] pointer-events-none"
            style={{ inset: "5% 6% -3%", background: "#0b363d" }} />
          {/* pointer-events-none: esta capa vive en el mismo espacio 3D, en z=0.
              Al inclinarse, la mitad que se va hacia atrás queda detrás de ella
              y le robaba los toques. Solo las caras los reciben. */}
          <div className="absolute left-0 top-0 origin-top-left pointer-events-none transition-transform duration-300 motion-reduce:transition-none [transform-style:preserve-3d]"
            style={{ width: TARJETA_W, height: TARJETA_H, transform: "scale(var(--s))" }}>
            <div ref={eje} className="absolute inset-0 [transform-style:preserve-3d] will-change-transform">
              {[-1, 0, 1].map((z) => (
                <div key={z} aria-hidden="true" className="absolute inset-0 rounded-[22px]"
                  style={{ ...canto, transform: `translateZ(${z}px)` }} />
              ))}
              <section aria-label="Frente de la tarjeta" inert={atras} className={cara}
                style={{ transform: "translateZ(2px)" }}>
                <div className="absolute inset-0 overflow-hidden rounded-[22px]" style={recorte}>
                  {frente}
                  <div ref={luzFrente} aria-hidden="true" className="absolute inset-0 pointer-events-none" />
                </div>
              </section>
              <section aria-label="Reverso de la tarjeta" inert={!atras} className={cara}
                style={{ transform: "rotateY(180deg) translateZ(2px)" }}>
                <div className="absolute inset-0 overflow-hidden rounded-[22px]" style={recorte}>
                  {reverso}
                  <div ref={luzReverso} aria-hidden="true" className="absolute inset-0 pointer-events-none" />
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>

      <div className={compacta ? "absolute top-4 right-4 sm:right-[max(1rem,calc(50%-256px))]" : "mt-12 flex items-center justify-center gap-3"}>
        <button type="button" onClick={voltear}
          aria-label={volteada ? "Ver el frente" : "Ver el reverso"} title={volteada ? "Ver el frente" : "Ver el reverso"}
          className="flex items-center justify-center w-12 h-12 rounded-full bg-[var(--color-verde)] text-[var(--color-cremita)] transition hover:opacity-85">
          <ArrowPathIcon className="w-6 h-6" aria-hidden="true" />
        </button>
        {!compacta && !reducida && sensor === "permiso" && (
          <button type="button" onClick={pedir}
            aria-label="Mover con el celular" title="Mover con el celular"
            className="flex items-center justify-center w-12 h-12 rounded-full border-2 border-[var(--color-verde)] text-[var(--color-verde)] transition hover:bg-[var(--color-verde-light)]">
            <DevicePhoneMobileIcon className="w-6 h-6" aria-hidden="true" />
          </button>
        )}
      </div>
      {!compacta && !reducida && sensor === "negado" && (
        <p role="status" className="mt-3 max-w-xs text-center text-sm text-[var(--color-muted)]">
          Tu celular no dio permiso para usar el movimiento. Puedes girarla arrastrándola.
        </p>
      )}
    </div>
  );
}
