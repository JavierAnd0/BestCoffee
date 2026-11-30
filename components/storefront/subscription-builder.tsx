"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { formatCop } from "@/lib/format";
import { GRIND_LABEL, sortGrinds } from "@/lib/grind";
import type { Product } from "@/lib/types";
import { Roast } from "@/components/ui/roast";
import { FREQUENCIES } from "./buy-block";
import { buildCartItem, useCart } from "./cart-context";

const sizeLabel = (g: number) => (g >= 1000 ? `${g / 1000} kg` : `${g} g`);

/**
 * Configurador de suscripción: la página entera es el formulario. Tres
 * decisiones en orden (café, cómo lo preparas, cada cuánto) y un resumen que
 * siempre dice el precio por entrega y cuánto se ahorra frente a la compra única.
 */
export function SubscriptionBuilder({ products }: { products: Product[] }) {
  const cart = useCart();
  const [productId, setProductId] = useState(products[0]?.id);
  const product = products.find((p) => p.id === productId) ?? products[0];

  const sizes = useMemo(
    () => Array.from(new Set(product.variants.map((v) => v.sizeGrams))).sort((a, b) => a - b),
    [product],
  );
  const grinds = useMemo(() => sortGrinds(Array.from(new Set(product.variants.map((v) => v.grind)))), [product]);
  const [size, setSize] = useState(sizes[0]);
  const [grind, setGrind] = useState(grinds[0]);
  const [freq, setFreq] = useState(14);
  const [showAll, setShowAll] = useState(products.length <= 6);
  // Con la lista recortada, el café elegido siempre queda a la vista.
  const visible = showAll
    ? products
    : [...products.slice(0, 6).filter((p) => p.id !== product.id), product].slice(-6).sort(
        (a, b) => products.indexOf(a) - products.indexOf(b),
      );

  // Al cambiar de café, se conservan tamaño y molienda si el nuevo los tiene.
  const pick = (p: Product) => {
    setProductId(p.id);
    const s = p.variants.map((v) => v.sizeGrams);
    const g = p.variants.map((v) => v.grind);
    if (!s.includes(size)) setSize(Math.min(...s));
    if (!g.includes(grind)) setGrind(sortGrinds(g)[0]);
  };

  const variant =
    product.variants.find((v) => v.sizeGrams === size && v.grind === grind) ??
    product.variants.find((v) => v.sizeGrams === size) ??
    product.variants[0];
  const sub = variant.priceSubscriptionCents ?? variant.priceOneTimeCents;
  const saved = Math.max(0, variant.priceOneTimeCents - sub);
  const freqLabel = FREQUENCIES.find((f) => f.days === freq)?.label.toLowerCase() ?? "";
  const image = product.images[0];

  const subscribe = () => {
    cart.addItem({ ...buildCartItem(product, variant, "SUBSCRIPTION", freq), qty: 1 });
    cart.open();
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_360px] lg:gap-16">
      <div className="space-y-12">
        <Step n={1} title="Elige tu café">
          <ul className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2">
            {visible.map((p) => {
              const on = p.id === product.id;
              return (
                <li key={p.id} className="bg-background">
                  <button
                    type="button"
                    onClick={() => pick(p)}
                    aria-pressed={on}
                    className={`flex w-full items-center gap-4 p-4 text-left transition-colors ${
                      on ? "bg-card" : "hover:bg-card/60"
                    }`}
                  >
                    <span className="relative size-16 shrink-0 overflow-hidden rounded-sm bg-muted">
                      {p.images[0] && (
                        <Image src={p.images[0].url} alt="" fill sizes="64px" className="object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-xl leading-tight">{p.name}</span>
                      <span className="mt-1 block truncate text-xs text-muted-foreground">
                        {p.flavorNotes.slice(0, 3).join(" · ")}
                      </span>
                      <Roast level={p.roastLevel} showLabel={false} className="mt-2" />
                    </span>
                    <span
                      aria-hidden
                      className={`size-4 shrink-0 rounded-full border transition-colors ${
                        on ? "border-foreground bg-foreground ring-2 ring-inset ring-background" : "border-foreground/30"
                      }`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
          {!showAll && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="mt-4 text-sm underline underline-offset-4 decoration-foreground/30 hover:decoration-foreground"
            >
              Ver los {products.length} cafés
            </button>
          )}
        </Step>

        <Step n={2} title="Cómo lo preparas">
          <Options>
            {grinds.map((g) => (
              <Option key={g} on={g === grind} onClick={() => setGrind(g)}>
                {GRIND_LABEL[g]}
              </Option>
            ))}
          </Options>
          {sizes.length > 1 && (
            <div className="mt-5">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Tamaño</p>
              <Options>
                {sizes.map((s) => (
                  <Option key={s} on={s === size} onClick={() => setSize(s)}>
                    {sizeLabel(s)}
                  </Option>
                ))}
              </Options>
            </div>
          )}
        </Step>

        <Step n={3} title="Cada cuánto">
          <Options>
            {FREQUENCIES.map((f) => (
              <Option key={f.days} on={f.days === freq} onClick={() => setFreq(f.days)}>
                {f.label}
              </Option>
            ))}
          </Options>
        </Step>
      </div>

      {/* Resumen: fijo al lado en escritorio, al final en móvil */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-md bg-card p-6 ring-1 ring-foreground/10">
          <div className="flex items-start gap-4">
            <span className="relative size-20 shrink-0 overflow-hidden rounded-sm bg-muted">
              {image && <Image src={image.url} alt="" fill sizes="80px" className="object-cover" />}
            </span>
            <div className="min-w-0">
              <p className="font-display text-2xl leading-tight">{product.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {sizeLabel(variant.sizeGrams)} · {GRIND_LABEL[variant.grind].split(":")[0]}
              </p>
              <p className="text-sm text-muted-foreground first-letter:uppercase">{freqLabel}</p>
            </div>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-muted-foreground">Por entrega</span>
              <span className="font-display text-3xl tabular-nums">{formatCop(sub)}</span>
            </p>
            {saved > 0 && (
              <p className="mt-1 text-right text-sm text-[color:var(--accent)] tabular-nums">
                Ahorras {formatCop(saved)} frente a la compra única
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={subscribe}
            className="mt-6 h-12 w-full rounded-full bg-foreground text-xs font-medium uppercase tracking-[0.18em] text-background transition-opacity hover:opacity-80 active:translate-y-px"
          >
            Suscribirme
          </button>
          <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
            Pausa, salta un envío o cancela cuando quieras desde tu cuenta.
          </p>
        </div>
      </aside>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`paso-${n}`}>
      <h2 id={`paso-${n}`} className="mb-5 flex items-baseline gap-3 font-display text-2xl sm:text-3xl tracking-tight">
        <span className="font-sans text-sm tabular-nums text-muted-foreground">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Options({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}

function Option({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`inline-flex min-h-10 items-center rounded-full border px-4 py-2 text-sm transition-colors ${
        on ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground/40"
      }`}
    >
      {children}
    </button>
  );
}
