import Link from "next/link";
import type { Metadata } from "next";
import { listProducts } from "@/lib/data/products";
import { requireFeature } from "@/lib/data/feature-guard";
import { SubscriptionBuilder } from "@/components/storefront/subscription-builder";

export const metadata: Metadata = {
  title: "Suscripciones",
  description: "Arma tu suscripción de café: eliges el café, la molienda y cada cuánto te llega.",
};

export default async function SuscripcionesPage() {
  await requireFeature("subscriptions");
  const products = await listProducts();
  // Solo café que se puede suscribir y que tiene alguna presentación a la venta.
  const subscribable = products.filter(
    (p) => p.type !== "ACCESSORY" && p.subscriptionAvailability !== "NO" && p.variants.length > 0,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-20 lg:pt-14">
      <header className="mb-12 max-w-2xl lg:mb-16">
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-light leading-[0.95] tracking-tight text-balance">
          Tu café, cada cuánto <em className="italic">lo necesites</em>
        </h1>
        <p className="mt-5 text-base text-muted-foreground leading-relaxed">
          Elige el café, cómo lo preparas y cada cuánto te llega. Lo tostamos para cada entrega y puedes
          cambiarlo, pausarlo o cancelarlo desde tu cuenta.
        </p>
      </header>

      {subscribable.length > 0 ? (
        <SubscriptionBuilder products={subscribable} />
      ) : (
        <p className="text-muted-foreground">
          Por ahora no hay cafés disponibles para suscripción.{" "}
          <Link href="/catalogo" className="text-foreground underline underline-offset-4">
            Ver el catálogo
          </Link>
        </p>
      )}
    </div>
  );
}
