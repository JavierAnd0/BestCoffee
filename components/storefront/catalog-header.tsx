"use client";

import Link from "next/link";
import { motion } from "motion/react";

/** Entradas al catálogo ya filtrado por tipo de café (los mismos filtros de /catalogo). */
const TABS = [
  { label: "Todos", href: "/catalogo?categoria=cafe" },
  { label: "Mezclas", href: "/catalogo?categoria=cafe&tipo=mezcla" },
  { label: "Origen único", href: "/catalogo?categoria=cafe&tipo=origen" },
  { label: "Descafeinado", href: "/catalogo?categoria=cafe&tipo=descafeinado" },
];

export function CatalogHeader() {
  return (
    <motion.div
      className="mb-14 lg:mb-16"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Magazine-style header row */}
      <div className="flex items-end justify-between mb-6">
        <div>
          <span className="eyebrow block mb-3">Catálogo</span>
          <h2 className="font-display font-light text-[clamp(2.4rem,5vw,3.75rem)] leading-none tracking-tight">
            Los más vendidos
          </h2>
        </div>
        {/* Issue/edition number — editorial detail */}
        <span
          className="font-display font-light text-[clamp(3rem,6vw,5rem)] leading-none tracking-tight hidden sm:block"
          style={{ color: "transparent", WebkitTextStroke: "1px rgba(23,13,4,0.12)" }}
          aria-hidden="true"
        >
          №12
        </span>
      </div>

      {/* Full-width rule */}
      <div className="w-full h-px mb-8" style={{ background: "var(--line-strong)" }} />

      {/* Entradas al catálogo por tipo: llevan a /catalogo con el filtro puesto */}
      <nav aria-label="Ver cafés por tipo" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            className="inline-flex h-9 items-center border border-line-strong px-4 text-xs font-medium tracking-wide text-muted-foreground transition-colors duration-200 hover:border-foreground/35 hover:text-foreground"
            style={{ borderRadius: "2px" }}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </motion.div>
  );
}
