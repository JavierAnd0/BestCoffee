"use client";

import { useActionState, useState } from "react";
import { Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  updateCustomerProfileAction,
  deleteCustomerAccountAction,
  type ProfileActionState,
} from "@/lib/actions/customer-account";
import type { MockCustomer } from "@/lib/mocks/account";

export function ProfileForm({ customer }: { customer: MockCustomer }) {
  const [state, dispatch, isPending] = useActionState<ProfileActionState, FormData>(
    updateCustomerProfileAction,
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    // Si sale bien, la acción redirige a /login; si devuelve, falló.
    const result = await deleteCustomerAccountAction();
    setDeleting(false);
    if (result?.error) setDeleteError(result.error);
  };

  return (
    <div className="space-y-8">
      <form action={dispatch} className="space-y-4">
        {state?.error && (
          <div className="rounded-md border border-red-300/60 bg-red-50 px-4 py-3 text-sm text-red-800">
            {state.error}
          </div>
        )}
        {state?.success && (
          <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
            <Check className="size-4 shrink-0" />
            <span>{state.message}</span>
          </div>
        )}

        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-1.5">
            Nombre completo
          </span>
          <input
            name="name"
            type="text"
            required
            defaultValue={customer.name}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-1.5">
            Email
          </span>
          <input
            name="email"
            type="email"
            defaultValue={customer.email}
            readOnly
            className="w-full rounded-md border border-input bg-muted/40 text-muted-foreground px-3 py-2 text-sm cursor-not-allowed"
          />
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-1.5">
            Teléfono
          </span>
          <input
            name="phone"
            type="tel"
            defaultValue={customer.phone}
            placeholder="+57 300 000 0000"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </label>

        <section id="preferencias" className="pt-4 border-t border-border scroll-mt-24">
          <h2 className="font-display text-xl font-semibold mb-3">
            Preferencias de correo
          </h2>
          <label className="flex items-start gap-3 cursor-pointer text-sm">
            <input
              type="checkbox"
              name="newsletterOptIn"
              defaultChecked={customer.newsletterOptIn}
              className="mt-0.5 size-4 accent-foreground"
            />
            <span>
              <span className="block font-medium">Novedades, promociones y guías</span>
              <span className="block text-muted-foreground">
                Recibe lanzamientos, recetas y ofertas por correo. Por tener una cuenta
                quedas suscrito, y puedes desactivarlo aquí cuando quieras.
              </span>
            </span>
          </label>
          <p className="mt-3 text-xs text-muted-foreground">
            Los correos sobre tus pedidos, envíos y suscripciones siempre se envían,
            porque son necesarios para el servicio.
          </p>
        </section>

        <div className="pt-2">
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="size-4 animate-spin mr-1.5" />}
            {isPending ? "Guardando…" : "Guardar cambios"}
          </Button>
        </div>
      </form>

      <section className="pt-8 border-t border-border">
        <h2 className="font-display text-xl font-semibold mb-3 text-destructive">
          Zona delicada
        </h2>
        <p className="text-sm text-muted-foreground mb-3">
          Eliminar tu cuenta cancela todas tus suscripciones activas y borra tus datos
          personales. Tus pedidos anteriores quedan en el registro de la tienda. Esta
          acción no se puede deshacer.
        </p>
        {deleteError && (
          <p role="alert" className="text-sm text-destructive mb-3">
            {deleteError}
          </p>
        )}
        {!confirmDelete ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setConfirmDelete(true)}
          >
            Eliminar mi cuenta
          </Button>
        ) : (
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleting}
              onClick={handleDelete}
            >
              {deleting ? "Eliminando…" : "Confirmar eliminación definitiva"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleting}
              onClick={() => setConfirmDelete(false)}
            >
              Cancelar
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

