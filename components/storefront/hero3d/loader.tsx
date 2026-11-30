"use client";

import { useEffect, useSyncExternalStore } from "react";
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
 */
// Varias pantallas pueden convivir un instante (la del servidor, la del import dinámico y la de la
// escena): el scroll se bloquea mientras quede al menos una, y se libera con la última.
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

export function HeroLoader({
  progress,
  hidden = false,
  boot = false,
}: {
  /** 0–100. Sin valor, la barra se anima de forma indeterminada. */
  progress?: number;
  hidden?: boolean;
  /**
   * La que llega en el HTML del servidor, puesta fuera de cualquier contenedor
   * que la recorte. Si el JavaScript no llega, se desvanece sola a los 10 s
   * para no dejar la página tapada.
   */
  boot?: boolean;
}) {
  // false en el servidor y al hidratar; true después (sin un render extra por efecto).
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  // Sin scroll mientras cubre la página: al irse, el visitante empieza arriba.
  useEffect(() => {
    if (hidden) return;
    return lockScroll();
  }, [hidden]);

  const pct = progress == null ? null : Math.max(4, Math.min(100, Math.round(progress)));

  const screen = (
    <div
      role="status"
      aria-hidden={hidden}
      className="fixed inset-0 z-[200] flex items-center justify-center"
      style={{
        backgroundColor: "#110602",
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? "none" : "auto",
        transition: "opacity 700ms ease",
        animation: boot ? "hero-boot-out 700ms ease 10s forwards" : undefined,
      }}
    >
      {boot && (
        <style>{`@keyframes hero-boot-out{to{opacity:0;visibility:hidden;pointer-events:none}}`}</style>
      )}
      {/* Un único anuncio: el porcentaje cambia muchas veces y no debe leerse cada vez. */}
      <span className="sr-only">Cargando la página</span>
      <div className="flex flex-col items-center gap-7" aria-hidden>
        <div className="relative h-24 w-24">
          <div
            className="absolute inset-0 rounded-full animate-pulse"
            style={{
              background:
                "radial-gradient(circle, rgba(224,159,103,0.34) 0%, rgba(184,92,50,0.12) 48%, transparent 72%)",
            }}
          />
          <div
            className="absolute inset-[38%] rounded-full animate-pulse"
            style={{ backgroundColor: "rgba(232,184,136,0.55)" }}
          />
        </div>
        <div
          className="h-px w-44 overflow-hidden"
          style={{ backgroundColor: "rgba(247, 239, 228, 0.16)" }}
        >
          <div
            className={pct == null ? "h-full w-1/3 animate-pulse" : "h-full"}
            style={{
              backgroundColor: "var(--accent)",
              width: pct == null ? undefined : `${pct}%`,
              transition: "width 300ms ease",
            }}
          />
        </div>
      </div>
    </div>
  );

  // Antes de hidratar no hay <body> accesible: se pinta en su sitio (mismo aspecto, `fixed`).
  return mounted ? createPortal(screen, document.body) : screen;
}
