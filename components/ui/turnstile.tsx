"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

// Widget de Cloudflare Turnstile para los formularios que la API protege
// (inicio de sesión, registro, recuperar contraseña, acceso de operadores y
// reseñas). Turnstile deja su token en el campo oculto `cf-turnstile-response`
// dentro del formulario; la acción de servidor lo lee con `turnstileToken()`.
//
// Sin NEXT_PUBLIC_TURNSTILE_SITE_KEY (desarrollo local) no muestra nada: la API
// tampoco lo exige mientras no tenga TURNSTILE_SECRET_KEY.

type TurnstileApi = {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export function Turnstile({
  resetKey,
  className,
}: {
  /** Cambia después de cada envío: un token sirve una sola vez. */
  resetKey?: unknown;
  className?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const lastReset = useRef(resetKey);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!SITE_KEY || !ready || !container.current || !window.turnstile) return;
    const id = window.turnstile.render(container.current, {
      sitekey: SITE_KEY,
      language: "es",
      size: "flexible",
      theme: "auto",
    });
    widgetId.current = id;
    return () => {
      window.turnstile?.remove(id);
      widgetId.current = null;
    };
  }, [ready]);

  useEffect(() => {
    if (Object.is(lastReset.current, resetKey)) return;
    lastReset.current = resetKey;
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
  }, [resetKey]);

  if (!SITE_KEY) return null;
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        // onReady también corre si el script ya estaba cargado (navegación interna).
        onReady={() => setReady(true)}
      />
      <div ref={container} className={className ?? "min-h-[65px]"} />
    </>
  );
}
