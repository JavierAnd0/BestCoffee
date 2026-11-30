"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const noopSubscribe = () => () => {};

/**
 * Pantalla de carga de la página de inicio. Cubre toda la ventana (menú
 * incluido) desde el primer instante —mientras baja el código de la escena 3D
 * y sus modelos— y se desvanece cuando la escena está lista, de modo que el
 * visitante entra a la página ya completa. Mientras se ve, la página no hace
 * scroll. Va en un portal a <body> para que ningún contenedor con transform la
 * recorte. No importa three.js: así puede usarse como `loading` del import
 * dinámico.
 *
 * Es un cargador clásico: un grano de café que se llena de abajo arriba y,
 * debajo, una barra con el porcentaje. Tres instancias se relevan (la del HTML
 * del servidor, la del import dinámico y la de la escena); todas leen el mismo
 * avance, que nunca retrocede, para que el grano no se vacíe al cambiar de una
 * a otra.
 */

// Varias pantallas pueden convivir un instante: el scroll se bloquea mientras quede al menos una.
let scrollLocks = 0;
let scrollPrev = "";
function lockScroll() {
  const root = document.documentElement;
  if (scrollLocks++ === 0) {
    scrollPrev = root.style.overflow;
    root.style.overflow = "hidden";
  }
  return () => {
    if (--scrollLocks === 0) root.style.overflow = scrollPrev;
  };
}

/**
 * Avance "de cortesía" en función del tiempo desde que empezó la navegación: sube rápido al
 * principio y se acerca a 85 sin llegar. Usa `performance.now()` (cero = inicio de la navegación),
 * así coincide con la animación CSS de la pantalla del servidor, que arranca al primer pintado.
 */
const creep = (ms: number) => 85 * (1 - Math.exp(-ms / 3500));

// El mayor avance mostrado hasta ahora, compartido por todas las instancias.
let shownMax = 0;

/** Altura del grano en el viewBox; el llenado sube desde abajo. */
const H = 88;

export function HeroLoader({
  progress,
  hidden = false,
  boot = false,
}: {
  /** 0–100, descarga real de los recursos. Sin valor, avanza solo con el tiempo. */
  progress?: number;
  hidden?: boolean;
  /**
   * La que llega en el HTML del servidor, puesta fuera de cualquier contenedor
   * que la recorte. Sin JavaScript se llena con CSS y, si el JavaScript no llega,
   * se desvanece sola a los 10 s para no dejar la página tapada.
   */
  boot?: boolean;
}) {
  // false en el servidor y al hidratar; true después (sin un render extra por efecto).
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const clipId = useId().replace(/:/g, "");
  const [now, setNow] = useState(0);

  // Sin scroll mientras cubre la página: al irse, el visitante empieza arriba.
  useEffect(() => {
    if (hidden) return;
    return lockScroll();
  }, [hidden]);

  // Reloj del avance de cortesía; se detiene al ocultarse.
  useEffect(() => {
    if (boot || hidden) return;
    const tick = () => setNow(performance.now());
    tick();
    const t = window.setInterval(tick, 120);
    return () => window.clearInterval(t);
  }, [boot, hidden]);

  // La instancia del servidor no calcula nada: la mueve el CSS de abajo.
  let pct = 0;
  if (!boot && mounted) {
    pct = hidden ? 100 : Math.max(shownMax, creep(now), Math.min(99, progress ?? 0));
  }
  const label = Math.round(pct);

  // La siguiente instancia arranca desde aquí, no desde cero.
  useEffect(() => {
    if (pct > shownMax) shownMax = pct;
  }, [pct]);

  const screen = (
    <div
      role="status"
      aria-hidden={hidden}
      className="hero-loader fixed inset-0 z-[200] flex items-center justify-center"
      data-boot={boot ? "" : undefined}
      style={{
        backgroundColor: "#110602",
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? "none" : "auto",
        // Al terminar se ve el grano lleno un instante y luego se funde.
        transition: hidden ? "opacity 600ms ease 220ms" : "opacity 600ms ease",
      }}
    >
      <style>{LOADER_CSS}</style>
      {/* Un único anuncio: el porcentaje cambia muchas veces y no debe leerse cada vez. */}
      <span className="sr-only">Cargando la página</span>

      <div className="flex flex-col items-center" aria-hidden>
        <svg
          viewBox={`0 0 64 ${H}`}
          width="64"
          height={H}
          className="overflow-visible"
          style={{ ["--fill" as string]: `${H * (1 - pct / 100)}px` }}
        >
          <defs>
            <clipPath id={clipId}>
              <path d={BEAN} transform={TILT} />
            </clipPath>
          </defs>
          {/* Interior vacío: apenas más claro que el fondo. */}
          <path d={BEAN} transform={TILT} fill="rgba(247,239,228,0.04)" />
          {/* Café que sube, siempre horizontal aunque el grano esté inclinado. */}
          <g clipPath={`url(#${clipId})`}>
            <g className="hero-loader-level">
              <path className="hero-loader-wave" d={WAVE} fill="#e09f67" />
            </g>
          </g>
          {/* La hendidura del grano y su contorno, por encima del llenado. */}
          <g transform={TILT}>
            <path d={CREASE} fill="none" stroke="#110602" strokeWidth="3.2" strokeLinecap="round" />
            <path d={BEAN} fill="none" stroke="rgba(247,239,228,0.42)" strokeWidth="1.4" />
          </g>
        </svg>

        <div className="mt-10 w-48">
          <div
            className="flex items-baseline justify-between text-[11px] font-medium uppercase tracking-[0.18em]"
            style={{ color: "rgba(247,239,228,0.66)" }}
          >
            <span>Cargando</span>
            <span className="hero-loader-pct tabular-nums" style={{ color: "#f7efe4" }}>
              {boot ? null : `${label} %`}
            </span>
          </div>
          <div className="mt-3 h-[2px] w-full overflow-hidden" style={{ backgroundColor: "rgba(247,239,228,0.14)" }}>
            <div
              className="hero-loader-bar h-full origin-left"
              style={{ backgroundColor: "#e09f67", transform: `scaleX(${pct / 100})` }}
            />
          </div>
        </div>
      </div>
    </div>
  );

  // Antes de hidratar no hay <body> accesible: se pinta en su sitio (mismo aspecto, `fixed`).
  return mounted ? createPortal(screen, document.body) : screen;
}

/** El grano va levemente inclinado; el nivel del café no. */
const TILT = "rotate(-16 32 44)";

/** Contorno del grano: un óvalo algo más ancho abajo, centrado en (32, 44). */
const BEAN =
  "M32 4C47 4 58 20 58 42C58 66 46 84 31 84C16 84 6 68 6 45C6 22 17 4 32 4Z";

/** La hendidura en S que recorre el grano de punta a punta. */
const CREASE = "M33 8C25 22 39 34 31 47C24 58 35 70 30 80";

/** Superficie del café: dos periodos de 32 unidades para que el desplazamiento se repita sin saltos. */
const WAVE =
  "M-32 0Q-24 -3.2 -16 0T0 0T16 0T32 0T48 0T64 0T80 0T96 0V96H-32Z";

const LOADER_CSS = `
.hero-loader .hero-loader-level{transform:translateY(var(--fill));transition:transform 420ms cubic-bezier(.22,1,.36,1)}
.hero-loader .hero-loader-wave{animation:hero-loader-wave 1.8s linear infinite}
.hero-loader .hero-loader-bar{transition:transform 420ms cubic-bezier(.22,1,.36,1)}
@keyframes hero-loader-wave{to{transform:translateX(32px)}}
@property --hero-loader-n{syntax:'<integer>';inherits:false;initial-value:0}
.hero-loader[data-boot]{animation:hero-boot-out 600ms ease 10s forwards}
.hero-loader[data-boot] .hero-loader-level{transition:none;animation:hero-boot-level 10s cubic-bezier(.12,.7,.3,1) forwards}
.hero-loader[data-boot] .hero-loader-bar{transition:none;animation:hero-boot-bar 10s cubic-bezier(.12,.7,.3,1) forwards}
.hero-loader[data-boot] .hero-loader-pct{animation:hero-boot-n 10s cubic-bezier(.12,.7,.3,1) forwards;counter-reset:n var(--hero-loader-n)}
.hero-loader[data-boot] .hero-loader-pct::after{content:counter(n) " %"}
@keyframes hero-boot-level{from{transform:translateY(${H}px)}to{transform:translateY(${H * 0.17}px)}}
@keyframes hero-boot-bar{from{transform:scaleX(0)}to{transform:scaleX(.83)}}
@keyframes hero-boot-n{from{--hero-loader-n:0}to{--hero-loader-n:83}}
@keyframes hero-boot-out{to{opacity:0;visibility:hidden;pointer-events:none}}
@media (prefers-reduced-motion: reduce){.hero-loader .hero-loader-wave{animation:none}}
`;
