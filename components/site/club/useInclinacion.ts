"use client";

// Sensor de movimiento del celular para la tarjeta del Club. Entrega la
// inclinación en un ref (no en estado): llega ~60 veces por segundo y la lee
// el loop de animación de TarjetaGiratoria.
//
//  · El centro es la postura en que la persona sostiene el celular al empezar;
//    se vuelve a tomar al regresar a la pestaña o girar la pantalla.
//  · Se escucha de una vez; si el navegador ya lo permite, llegan lecturas. Si
//    no llega ninguna y existe `requestPermission` (iOS), el hook pasa a
//    "permiso" hasta que alguien llame a `pedir()` desde un botón. Nunca se pide
//    sin un toque: Safari lo rechaza y Chromium lo contesta como negado.
//  · Escritorio y equipos sin sensor nunca pasan a "activo".

import { useCallback, useEffect, useRef, useState } from "react";
import {
  centroSinBrinco, ejesDePantalla, inclinacionDe, suaviza,
  type Inclinacion, type Postura,
} from "@/lib/club/inclinacion";

/** Sin lecturas en este tiempo, hace falta pedir permiso. */
const ESPERA_MS = 1000;

export type EstadoSensor = "inactivo" | "permiso" | "activo" | "negado";

type EventoConPermiso = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

function eventoOrientacion(): EventoConPermiso | null {
  return typeof window !== "undefined" && "DeviceOrientationEvent" in window
    ? (window.DeviceOrientationEvent as EventoConPermiso)
    : null;
}

export function useInclinacion(habilitado: boolean) {
  const inclinacion = useRef<Inclinacion | null>(null);
  const [estado, setEstado] = useState<EstadoSensor>("inactivo");
  const [permitido, setPermitido] = useState(false); // concedido con el botón

  const pedir = useCallback(async () => {
    try {
      const r = await eventoOrientacion()?.requestPermission?.();
      if (r === "granted") { setPermitido(true); setEstado("inactivo"); }
      else setEstado("negado");
    } catch {
      setEstado("negado");
    }
  }, []);

  useEffect(() => {
    if (!habilitado) return;
    const Evento = eventoOrientacion();
    if (!Evento || !window.matchMedia("(pointer: coarse)").matches) return;
    const reloj = Evento.requestPermission && !permitido
      ? setTimeout(() => setEstado("permiso"), ESPERA_MS)
      : undefined;
    let centro: Postura | null = null;
    let previa: Postura | null = null;
    let t = 0;

    const alMover = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return; // equipo sin sensor
      const giro = window.screen.orientation?.angle ?? 0;
      const actual = ejesDePantalla({ beta: e.beta, gamma: e.gamma }, giro);
      if (!centro || !previa) {
        centro = actual;
        clearTimeout(reloj);
        setEstado("activo");
      } else {
        centro = centroSinBrinco(centro, previa, actual);
      }
      previa = actual;
      const ahora = performance.now();
      const meta = inclinacionDe(actual, centro);
      inclinacion.current = suaviza(inclinacion.current ?? { rx: 0, ry: 0 }, meta, t ? ahora - t : 0);
      t = ahora;
    };
    const recalibra = () => { centro = null; previa = null; };
    const alVolver = () => { if (!document.hidden) recalibra(); };

    window.addEventListener("deviceorientation", alMover);
    window.addEventListener("orientationchange", recalibra);
    window.screen.orientation?.addEventListener?.("change", recalibra);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      clearTimeout(reloj);
      window.removeEventListener("deviceorientation", alMover);
      window.removeEventListener("orientationchange", recalibra);
      window.screen.orientation?.removeEventListener?.("change", recalibra);
      document.removeEventListener("visibilitychange", alVolver);
      inclinacion.current = null;
    };
  }, [habilitado, permitido]);

  return { inclinacion, estado, pedir };
}
