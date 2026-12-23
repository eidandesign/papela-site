"use client";

// Capa de FOIL metálico de una cara de la tarjeta del Club. Un shader WebGL
// pinta el metal (rampa de 4 colores, grano, relieve y brillo según la
// inclinación) solo donde lo marca una máscara: canal ROJO = el dibujo del SVG,
// canal VERDE = los textos (nombre y "Club Creativo"), que llevan más contraste.
//
// No tiene loop propio: TarjetaGiratoria llama `pintar(x, y)` en cada cuadro.
// Sin WebGL, o si el navegador quita el contexto, se ve el mismo dibujo con
// `mask-image` y un degradado CSS que también se mueve con la inclinación.

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import {
  FOILS, TARJETA_H as H, TARJETA_W as W,
  type FoilId, type PapelFoil, type TextoFoil,
} from "@/lib/club/tarjeta-foil";

export type FoilRef = { pintar: (x: number, y: number) => void };

const SERIF = '"PP Editorial New", Georgia, serif';
const fuente = (t: Pick<TextoFoil, "px" | "italica">) => `${t.italica ? "italic " : ""}400 ${t.px}px ${SERIF}`;

const VS = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;varying vec2 v;uniform sampler2D m;uniform vec2 t,px;uniform vec3 a,b,c,d;uniform float holo,claro;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 k=texture2D(m,v);float M=max(k.r,k.g);if(M<.01){gl_FragColor=vec4(0.);return;}
 vec2 q=vec2(v.x-.5,(v.y-.5)*1.618);
 // relieve: el borde estampado atrapa la luz
 float gx=texture2D(m,v+vec2(px.x,0.)).r-texture2D(m,v-vec2(px.x,0.)).r,gy=texture2D(m,v+vec2(0.,px.y)).r-texture2D(m,v-vec2(0.,px.y)).r;
 float grano=n(q*420.)-.5,onda=n(q*5.+3.)-.5;
 float r=q.x*.62+q.y*.48+t.x*1.15-t.y*.95+onda*.22+grano*.05;
 float r2=q.x*-.5+q.y*.75+t.x*.8+t.y*1.1+onda*.15+.37;
 float s1=pow(.5+.5*cos(6.2832*r),5.),s2=pow(.5+.5*cos(6.2832*r2),9.)*.6;
 float l=.24+.2*(.5+.5*sin(6.2832*(r*.5+.2)))+s1*.72+s2+grano*.16+dot(vec2(gx,gy),vec2(-.7-t.x*2.,-.7+t.y*2.))*.16;
 l=clamp(l,0.,1.); if(k.g>k.r){l=claro>.5?l*.42:max(l,.5);}else if(claro>.5)l=min(l,.6);
 vec3 o=l<.36?mix(a,b,l/.36):l<.7?mix(b,c,(l-.36)/.34):mix(c,d,(l-.7)/.3);
 if(holo>.5){vec3 z=.62+.38*cos(6.2832*(r*1.3+q.y*.6+vec3(0.,.33,.67)));o=mix(z,vec3(1.),s1*.7+s2*.4);if(claro>.5)o*=k.g>k.r?.5:.74;}
 // sobre fondos de foto el metal se aclara para que siempre se lea
 if(claro<-.5)o=mix(o,vec3(1.),k.g>k.r?.78:.45);
 gl_FragColor=vec4(o*M,M);}`;

const CLARO: Record<PapelFoil, number> = { oscuro: 0, claro: 1, foto: -1 };
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

type Motor = {
  subir: (mascara: HTMLCanvasElement) => void;
  pintar: (x: number, y: number, foil: FoilId, papel: PapelFoil) => void;
};

function crearMotor(cv: HTMLCanvasElement): Motor | null {
  const g = cv.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!g) return null;
  const P = g.createProgram();
  for (const [tipo, src] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]] as const) {
    const s = g.createShader(tipo);
    if (!s) return null;
    g.shaderSource(s, src);
    g.compileShader(s);
    g.attachShader(P, s);
  }
  g.bindAttribLocation(P, 0, "p");
  g.linkProgram(P);
  if (!g.getProgramParameter(P, g.LINK_STATUS)) return null;
  g.useProgram(P);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  for (const [k, x] of [
    [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR],
    [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
  ] as const) g.texParameteri(g.TEXTURE_2D, k, x);
  const u = Object.fromEntries(
    ["t", "px", "a", "b", "c", "d", "holo", "claro"].map((k) => [k, g.getUniformLocation(P, k)]),
  );
  g.uniform2f(u.px, 1.6 / cv.width, 1.6 / cv.height);
  let lista = false;
  return {
    subir(mascara) {
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, mascara);
      lista = true;
    },
    pintar(x, y, foil, papel) {
      if (!lista) return;
      const { rampa } = FOILS[foil];
      g.uniform2f(u.t, x, y);
      (["a", "b", "c", "d"] as const).forEach((k, i) => g.uniform3fv(u[k], rgb(rampa[i])));
      g.uniform1f(u.holo, foil === "holo" ? 1 : 0);
      g.uniform1f(u.claro, CLARO[papel]);
      g.drawArrays(g.TRIANGLES, 0, 3);
    },
  };
}

// Densidad del lienzo: nítido en pantallas retina sin pasar de 2.5 (más píxeles
// no se notan y sí calientan el celular).
const densidad = () => Math.min(2.5, Math.max(2, window.devicePixelRatio || 1));

const dibujos = new Map<string, Promise<HTMLImageElement>>();
// El SVG se pide como texto para darle su tamaño final: así se rasteriza
// nítido en vez de estirarse desde 380 px.
function cargarDibujo(src: string, d: number) {
  const clave = `${src}@${d}`;
  let p = dibujos.get(clave);
  if (!p) {
    p = fetch(src)
      .then((r) => { if (!r.ok) throw new Error(`foil ${r.status}`); return r.text(); })
      .then((svg) => {
        const img = new Image();
        const grande = svg.replace(`width="${W}" height="${H}"`, `width="${W * d}" height="${H * d}"`);
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(grande)}`;
        return img.decode().then(() => img);
      });
    p.catch(() => dibujos.delete(clave)); // un fallo de red no se queda guardado
    dibujos.set(clave, p);
  }
  return p;
}

/** `fondo` negro para la textura; sin fondo, el alfa sirve de `mask-image`. */
function dibujarMascara(dibujo: HTMLImageElement | null, textos: TextoFoil[], d: number, fondo: boolean) {
  const c = document.createElement("canvas");
  c.width = Math.round(W * d);
  c.height = Math.round(H * d);
  const x = c.getContext("2d");
  if (!x) return c;
  if (fondo) { x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); }
  if (dibujo) x.drawImage(dibujo, 0, 0, c.width, c.height);
  x.scale(d, d);
  x.fillStyle = "#0f0";
  for (const t of textos) { x.font = fuente(t); x.fillText(t.texto, t.x, t.y); }
  return c;
}

/** Espera las variantes de PP Editorial que usan los textos. */
export function cargarFuenteFoil() {
  return Promise.all([
    document.fonts.load(fuente({ px: 38 })),
    document.fonts.load(fuente({ px: 38, italica: true })),
  ]).then(() => undefined, () => undefined);
}

function degradado(foil: FoilId, papel: PapelFoil) {
  const [a, b, c, d] = FOILS[foil].rampa;
  if (papel === "claro") return `linear-gradient(115deg, ${a}, ${b} 45%, ${a} 70%, ${b})`;
  const m = (x: string) => (papel === "foto" ? `color-mix(in srgb, ${x} 45%, #fff)` : x);
  return `linear-gradient(115deg, ${m(b)}, ${m(c)} 30%, ${m(d)} 45%, ${m(c)} 60%, ${m(b)} 80%, ${m(c)})`;
}

const SIN_TEXTOS: TextoFoil[] = [];

export default function FoilCanvas({
  ref, src, textos = SIN_TEXTOS, foil, papel, onListo,
}: {
  ref?: Ref<FoilRef>;
  src: string;
  textos?: TextoFoil[];
  foil: FoilId;
  papel: PapelFoil;
  /** La máscara cambió: hace falta otro cuadro aunque la animación esté quieta. */
  onListo?: () => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const motor = useRef<Motor | null>(null);
  const capaCss = useRef<HTMLDivElement>(null);
  const [respaldo, setRespaldo] = useState(false);
  const [mascaraCss, setMascaraCss] = useState<string | null>(null);
  // Sube cuando el navegador devuelve un contexto perdido: se arma otro motor.
  const [intento, setIntento] = useState(0);

  useImperativeHandle(ref, () => ({
    pintar(x, y) {
      motor.current?.pintar(x, y, foil, papel);
      if (capaCss.current) capaCss.current.style.backgroundPosition = `${50 + x * 60}% ${50 + y * 40}%`;
    },
  }), [foil, papel]);

  // Motor. El <canvas> se crea aquí y no en el JSX: al soltar el contexto ese
  // elemento ya no sirve, y un remontaje (StrictMode) necesita uno nuevo.
  useEffect(() => {
    const host = caja.current;
    if (!host) return;
    const d = densidad();
    const cv = document.createElement("canvas");
    cv.width = Math.round(W * d);
    cv.height = Math.round(H * d);
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    const alPerder = (e: Event) => {
      e.preventDefault(); // sin esto el navegador nunca lo devuelve
      motor.current = null;
      setRespaldo(true);
    };
    const alVolver = () => setIntento((n) => n + 1);
    cv.addEventListener("webglcontextlost", alPerder);
    cv.addEventListener("webglcontextrestored", alVolver);
    motor.current = crearMotor(cv);
    if (motor.current) host.appendChild(cv);
    setRespaldo(!motor.current);
    return () => {
      cv.removeEventListener("webglcontextlost", alPerder);
      cv.removeEventListener("webglcontextrestored", alVolver);
      motor.current = null;
      cv.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
      cv.remove();
    };
  }, [intento]);

  // Máscara: dibujo + textos, ya con la fuente cargada.
  useEffect(() => {
    let vivo = true;
    let url: string | null = null;
    const d = densidad();
    Promise.all([cargarDibujo(src, d).catch(() => null), cargarFuenteFoil()]).then(([dibujo]) => {
      if (!vivo) return;
      if (motor.current) {
        motor.current.subir(dibujarMascara(dibujo, textos, d, true));
        onListo?.();
      } else {
        dibujarMascara(dibujo, textos, d, false).toBlob((b) => {
          if (!vivo || !b) return;
          url = URL.createObjectURL(b);
          setMascaraCss(url);
        });
      }
    });
    return () => { vivo = false; if (url) URL.revokeObjectURL(url); };
  }, [src, textos, intento, respaldo, onListo]);

  return (
    <div ref={caja} aria-hidden="true" className="absolute inset-0 pointer-events-none">
      {respaldo && mascaraCss && (
        <div
          ref={capaCss}
          data-foil-respaldo
          className="absolute inset-0"
          style={{
            backgroundImage: degradado(foil, papel),
            backgroundSize: "220% 220%",
            backgroundPosition: "50% 50%",
            maskImage: `url(${mascaraCss})`,
            WebkitMaskImage: `url(${mascaraCss})`,
            maskSize: "100% 100%",
            WebkitMaskSize: "100% 100%",
          }}
        />
      )}
    </div>
  );
}
