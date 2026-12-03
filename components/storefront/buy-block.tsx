"use client";

import { useMemo, useState } from "react";
import { Check, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/stepper";
import { formatCop } from "@/lib/format";
import { WasPrice, salePct } from "./sale-price";
import type { Product, ProductVariant } from "@/lib/types";
import { GRIND_LABEL, sortGrinds } from "@/lib/grind";
import { useCart, buildCartItem } from "./cart-context";

export const FREQUENCIES = [
  { days: 7, label: "Cada semana" },
  { days: 14, label: "Cada 2 semanas" },
  { days: 21, label: "Cada 3 semanas" },
  { days: 28, label: "Cada 4 semanas" },
  { days: 42, label: "Cada 6 semanas" },
  { days: 56, label: "Cada 8 semanas" },
];

/** Ahorro real de la variante (precio de suscripción frente a compra única). */
function subscriptionTitle(onceCents: number, subCents: number): string {
  // 1 - 28.800/32.000 da 0,0999… en coma flotante: sin el margen, floor mostraba 9 %.
  const pct = onceCents > 0 ? Math.floor((1 - subCents / onceCents) * 100 + 1e-9) : 0;
  return pct > 0 ? `Suscripción · ahorra ${pct}%` : "Suscripción";
}

export function BuyBlock({
  product,
  canCheckout = true,
  canSubscribe = true,
}: {
  product: Product;
  /** Plan STARTER: catálogo de solo lectura → sin carrito ni compra. */
  canCheckout?: boolean;
  /** Suscripciones de café (PRO+). Si false, solo compra única. */
  canSubscribe?: boolean;
}) {
  const sizes = useMemo(
    () => Array.from(new Set(product.variants.map((v) => v.sizeGrams))).sort((a, b) => a - b),
    [product.variants],
  );
  const grinds = useMemo(
    () => sortGrinds(Array.from(new Set(product.variants.map((v) => v.grind)))),
    [product.variants],
  );

  const [size, setSize] = useState(sizes[0]);
  const [grind, setGrind] = useState<ProductVariant["grind"]>(grinds[0]);
  const [qty, setQty] = useState(1);
  const [mode, setMode] = useState<"once" | "sub">(
    canSubscribe ? "sub" : "once",
  );
  const [freqDays, setFreqDays] = useState(14);
  const cart = useCart();

  const variant =
    product.variants.find((v) => v.sizeGrams === size && v.grind === grind) ??
    product.variants.find((v) => v.sizeGrams === size) ??
    product.variants[0];

  const isSubOnly =
    canSubscribe && product.subscriptionAvailability === "SUBSCRIPTION_ONLY";
  const isSub = canSubscribe && (mode === "sub" || isSubOnly);
  const unit =
    isSub && variant.priceSubscriptionCents != null
      ? variant.priceSubscriptionCents
      : variant.priceOneTimeCents;
  // Una suscripción envía una unidad por ciclo (cada envío es un pedido).
  const effectiveQty = isSub ? 1 : qty;
  const total = unit * effectiveQty;

  // Plan STARTER: catálogo informativo. Mostramos opciones y precio, pero no
  // hay carrito ni compra — el visitante debe contactar a la tienda.
  if (!canCheckout) {
    const fromPrice = Math.min(
      ...product.variants.map((v) => v.priceOneTimeCents),
    );
    return (
      <div className="space-y-7">
        <VariantSection label="Tamaño">
          <PillRow>
            {sizes.map((s) => (
              <Pill key={s} active={s === size} onClick={() => setSize(s)}>
                {s >= 1000 ? `${s / 1000} kg` : `${s} g`}
              </Pill>
            ))}
          </PillRow>
        </VariantSection>

        <VariantSection label="Molienda">
          <PillRow>
            {grinds.map((g) => (
              <Pill key={g} active={g === grind} onClick={() => setGrind(g)}>
                {GRIND_LABEL[g]}
              </Pill>
            ))}
          </PillRow>
        </VariantSection>

        <div className="rounded-md border border-border bg-muted/40 p-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Precio
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span className="font-display text-3xl font-semibold tabular-nums">
              {formatCop(variant?.priceOneTimeCents ?? fromPrice)}
            </span>
            <WasPrice variant={variant} className="text-sm" />
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Para realizar tu pedido, contáctanos directamente. La compra en línea
            no está disponible en esta tienda.
          </p>
        </div>
      </div>
    );
  }

  // Vista específica para Accesorios y Equipos (sin molienda ni suscripción)
  if (product.type === "ACCESSORY") {
    return (
      <div className="space-y-7">
        <div className="rounded-xl border border-border bg-card p-5 space-y-2 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Precio unitario
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-display text-3xl font-semibold tabular-nums text-foreground">
              {formatCop(variant.priceOneTimeCents)}
            </span>
            <WasPrice variant={variant} className="text-sm" />
          </div>
          <p className="text-xs text-muted-foreground pt-1">
            ✓ Garantía oficial de 1 año · Calibrado para barismo
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Stepper value={qty} onChange={setQty} />
          <Button
            size="lg"
            className="flex-1 justify-center h-12 text-base"
            onClick={() => {
              cart.addItem({
                ...buildCartItem(product, variant, "ONCE"),
                qty,
              });
              cart.open();
            }}
          >
            Agregar al carrito · {formatCop(total)}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground text-center">
          Envío gratis en pedidos desde {formatCop(cart.freeShippingThresholdCents)}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <VariantSection label="Tamaño">
        <PillRow>
          {sizes.map((s) => (
            <Pill key={s} active={s === size} onClick={() => setSize(s)}>
              {s >= 1000 ? `${s / 1000} kg` : `${s} g`}
            </Pill>
          ))}
        </PillRow>
      </VariantSection>

      <VariantSection label="Molienda">
        <PillRow>
          {grinds.map((g) => (
            <Pill key={g} active={g === grind} onClick={() => setGrind(g)}>
              {GRIND_LABEL[g]}
            </Pill>
          ))}
        </PillRow>
      </VariantSection>

      <VariantSection label="Modalidad de compra">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {!isSubOnly && (
            <ModeCard
              active={mode === "once"}
              onClick={() => setMode("once")}
              title={salePct(variant) != null ? "Compra única · Oferta" : "Compra única"}
              subtitle={
                <>
                  {formatCop(variant.priceOneTimeCents)}{" "}
                  <WasPrice variant={variant} />
                </>
              }
            />
          )}
          {canSubscribe && variant.priceSubscriptionCents != null && (
            <ModeCard
              active={mode === "sub" || isSubOnly}
              onClick={() => setMode("sub")}
              title={subscriptionTitle(variant.priceOneTimeCents, variant.priceSubscriptionCents)}
              subtitle={`${formatCop(variant.priceSubscriptionCents)} · cancela cuando quieras`}
            />
          )}
        </div>
        {isSub && (
          <div className="mt-4 space-y-3 rounded-md border border-border bg-muted/40 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Frecuencia de entrega
            </div>
            <PillRow>
              {FREQUENCIES.map((f) => (
                <Pill
                  key={f.days}
                  active={f.days === freqDays}
                  onClick={() => setFreqDays(f.days)}
                >
                  {f.days >= 7 ? `${f.days / 7} sem` : `${f.days} d`}
                </Pill>
              ))}
            </PillRow>
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <Truck className="size-3.5 mt-0.5" />
              <span>
                Una unidad por envío, {FREQUENCIES.find((f) => f.days === freqDays)?.label.toLowerCase()}.
                Cada envío genera un pedido que se paga igual que el primero, y la
                suscripción se activa cuando se confirma ese primer pago. Necesitas
                una cuenta para suscribirte.
              </span>
            </div>
          </div>
        )}
      </VariantSection>

      <div className="flex items-center gap-3">
        {!isSub && <Stepper value={qty} onChange={setQty} />}
        <Button
          size="lg"
          className="flex-1 justify-center h-12 text-base"
          onClick={() => {
            cart.addItem({
              ...buildCartItem(
                product,
                variant,
                isSub ? "SUBSCRIPTION" : "ONCE",
                isSub ? freqDays : undefined,
              ),
              qty: effectiveQty,
            });
            cart.open();
          }}
        >
          Agregar al carrito · {formatCop(total)}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground text-center">
        Envío gratis en pedidos desde {formatCop(cart.freeShippingThresholdCents)} · Tostado bajo pedido
      </p>

      {/* Mobile sticky buy — visible only on small screens, lifted above the
          bottom nav. Mirrors the inline button so the user can add from any
          scroll position. */}
      <div className="lg:hidden fixed inset-x-0 bottom-[60px] z-30 bg-background border-t border-border px-4 py-3 flex items-center gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {isSub ? "Suscripción" : "Compra única"}
          </span>
          <span className="font-display text-lg font-semibold tabular-nums leading-tight">
            {formatCop(total)}
          </span>
        </div>
        <Button
          size="lg"
          className="flex-1 justify-center h-11 text-base"
          onClick={() => {
            cart.addItem({
              ...buildCartItem(
                product,
                variant,
                isSub ? "SUBSCRIPTION" : "ONCE",
                isSub ? freqDays : undefined,
              ),
              qty: effectiveQty,
            });
            cart.open();
          }}
        >
          Agregar
        </Button>
      </div>
    </div>
  );
}

function VariantSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground mb-3">
        {label}
      </div>
      {children}
    </div>
  );
}

function PillRow({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        "rounded-full border px-4 py-1.5 text-sm transition-colors " +
        (active
          ? "bg-foreground text-background border-foreground"
          : "border-border text-foreground/80 hover:border-foreground/40 hover:text-foreground")
      }
    >
      {children}
    </button>
  );
}

function ModeCard({
  active,
  onClick,
  title,
  subtitle,
}: {
  active: boolean;
  onClick?: () => void;
  title: string;
  subtitle: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        "flex items-start gap-3 text-left rounded-md border p-4 transition-colors " +
        (active
          ? "border-foreground/50 bg-background"
          : "border-border bg-background/60 hover:border-foreground/30")
      }
    >
      <span
        className={
          "mt-0.5 grid place-items-center size-4 rounded-full border " +
          (active
            ? "border-foreground bg-foreground text-background"
            : "border-foreground/30")
        }
      >
        {active && <Check className="size-2.5" strokeWidth={3} />}
      </span>
      <span>
        <span className="block font-medium text-sm">{title}</span>
        <span className="block text-xs text-muted-foreground mt-0.5">{subtitle}</span>
      </span>
    </button>
  );
}
