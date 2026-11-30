"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import {
  attachCollectionProductsAction,
  detachCollectionProductAction,
} from "@/lib/actions/admin-collections";
import type { ProductCollectionLink } from "@/lib/data/admin-collections";

/**
 * Colecciones del producto, desde su propia ficha: se marca o desmarca y queda
 * guardado al instante (no espera al botón "Guardar" del formulario). Las
 * automáticas se muestran pero no se tocan: las deciden sus reglas.
 */
export function ProductCollections({
  productId,
  collections,
}: {
  productId: string;
  collections: ProductCollectionLink[] | null;
}) {
  const [linked, setLinked] = useState(
    () => new Set((collections ?? []).filter((c) => c.linked).map((c) => c.id)),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const manual = (collections ?? []).filter((c) => c.type === "MANUAL");
  const auto = (collections ?? []).filter((c) => c.type === "AUTO");

  const toggle = (id: string) => {
    const on = !linked.has(id);
    setBusy(id);
    setError(null);
    startTransition(async () => {
      const res = on
        ? await attachCollectionProductsAction(id, [productId])
        : await detachCollectionProductAction(id, productId);
      setBusy(null);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setLinked((prev) => {
        const next = new Set(prev);
        if (on) next.add(id);
        else next.delete(id);
        return next;
      });
    });
  };

  return (
    <section className="mt-8 rounded-lg border border-border bg-background p-6 space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold">Colecciones</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Cada colección es una pestaña del catálogo de la tienda. Los cambios se guardan al marcar.
        </p>
      </div>

      {collections === null ? (
        <p className="text-sm text-muted-foreground">No se pudieron cargar las colecciones.</p>
      ) : collections.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Aún no hay colecciones.{" "}
          <Link href="/admin/productos/colecciones" className="text-foreground underline underline-offset-2">
            Crear una
          </Link>
        </p>
      ) : (
        <>
          {manual.length > 0 && (
            <ul className="divide-y divide-border rounded-md border border-border">
              {manual.map((c) => {
                const on = linked.has(c.id);
                return (
                  <li key={c.id}>
                    <label className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm hover:bg-muted/40">
                      <input
                        type="checkbox"
                        checked={on}
                        disabled={busy !== null}
                        onChange={() => toggle(c.id)}
                        className="size-4 accent-foreground"
                      />
                      <span className="flex-1">{c.name}</span>
                      {busy === c.id && (
                        <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Guardando" />
                      )}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          {auto.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Automáticas (por reglas): {auto.map((c) => c.name).join(", ")}. El producto entra o sale según sus
              datos.
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-md border border-red-300/60 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
