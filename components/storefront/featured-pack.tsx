"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { formatCop } from "@/lib/format";
import type { FeaturedPackContent, Product, ProductImage, ProductVariant } from "@/lib/types";
import { buildCartItem, useCart } from "./cart-context";

/** La variante con la que se calcula el precio del paquete: la más barata de cada producto. */
function cheapestVariant(p: Product): ProductVariant | undefined {
  return p.variants.reduce<ProductVariant | undefined>(
    (min, v) => (!min || v.priceOneTimeCents < min.priceOneTimeCents ? v : min),
    undefined,
  );
}

// Sin fotos en los productos del paquete se usa la foto genérica de la plataforma.
const FALLBACK_IMAGE = "/img/molienda-barista.jpg";

function ImageBlock({ title, image }: { title: string; image?: ProductImage | null }) {
  return (
    <div className="absolute inset-0 bg-neutral-900 overflow-hidden">
      <Image
        src={image?.url || FALLBACK_IMAGE}
        alt={image?.alt || title}
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="object-cover object-center scale-[1.02] hover:scale-105 transition-transform duration-1000 ease-out"
        fetchPriority="high"
        loading="eager"
      />
      {/* Sombra y viñeta elegante */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />
      <div
        className="absolute inset-0 mix-blend-overlay opacity-[0.048]"
        style={{ backgroundImage: "var(--grain)", backgroundSize: "200px" }}
      />
      {/* Pull-quote text over image */}
      <div className="absolute bottom-8 left-8 right-8 z-10">
        <p className="font-display text-white/90 text-[clamp(1.1rem,2.5vw,1.5rem)] font-light italic leading-snug drop-shadow-md select-none">
          “{title}”
        </p>
      </div>
    </div>
  );
}

export function FeaturedPack({ content }: { content: FeaturedPackContent }) {
  const cart = useCart();
  const lines = (content.products ?? []).flatMap((product) => {
    const variant = cheapestVariant(product);
    return variant ? [buildCartItem(product, variant, "ONCE")] : [];
  });
  const addPack = () => {
    for (const line of lines) cart.addItem({ ...line, qty: 1 });
    cart.open();
  };
  const ctaClass =
    "mt-8 group inline-flex items-center gap-3 text-sm font-medium tracking-wide w-fit border-b border-foreground/25 pb-1 hover:border-foreground transition-colors duration-200";

  return (
    <section className="overflow-hidden">
      <div className="grid lg:grid-cols-[1fr_480px] xl:grid-cols-[1fr_520px]">

        {/* ── Image — full-bleed left (no container padding) ── */}
        <motion.div
          className="relative min-h-[320px] lg:min-h-[540px] overflow-hidden"
          initial={{ opacity: 0, x: -32 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          aria-label={`Imagen de ${content.title}`}
        >
          <ImageBlock title={content.title} image={content.image} />
        </motion.div>

        {/* ── Text side ── */}
        <motion.div
          className="flex flex-col justify-center px-8 lg:px-14 xl:px-16 py-16 lg:py-24"
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
        >
          <span className="eyebrow mb-5">{content.eyebrow}</span>

          <h2 className="font-display font-light text-[clamp(2.2rem,4vw,3.25rem)] leading-tight tracking-tight">
            {content.title}
          </h2>

          <div className="mt-8 w-8 h-px bg-accent/50" />

          <p className="mt-6 text-sm text-muted-foreground leading-relaxed max-w-sm font-light">
            {content.description}
          </p>

          <div className="mt-10 flex items-baseline gap-4">
            <span className="font-display text-[2rem] font-light tabular-nums">
              {formatCop(content.priceCents)}
            </span>
            <span className="text-xs text-muted-foreground tracking-wide">
              {content.bagsCount} {content.bagsCount === 1 ? "bolsa" : "bolsas"}
            </span>
          </div>

          {lines.length > 0 ? (
            <button type="button" onClick={addPack} className={ctaClass}>
              Agregar {lines.length === 1 ? "al carrito" : `las ${lines.length} al carrito`}
              <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </button>
          ) : (
            <Link href={`/p/${content.productSlug}`} className={ctaClass}>
              Ver el producto
              <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          )}
        </motion.div>
      </div>
    </section>
  );
}
