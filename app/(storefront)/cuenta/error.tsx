"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/**
 * Falla al cargar pedidos, suscripciones o direcciones. Se queda dentro del
 * panel de la cuenta (el menú lateral sigue ahí) y dice que fue una falla de
 * carga, para que nadie lea "no tienes pedidos" cuando sí los tiene.
 */
export default function AccountError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Account error:", error);
  }, [error]);

  return (
    <div role="alert" className="max-w-md space-y-4">
      <h1 className="font-display text-3xl font-semibold tracking-tight">
        No pudimos cargar tu cuenta
      </h1>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Tus pedidos, suscripciones y direcciones siguen guardados; esta vez no
        logramos traerlos. Vuelve a intentarlo en un momento.
      </p>
      <Button onClick={() => retry()}>Reintentar</Button>
    </div>
  );
}
