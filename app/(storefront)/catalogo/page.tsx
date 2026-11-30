import Link from "next/link";
import type { Metadata } from "next";
import { requireFeature } from "@/lib/data/feature-guard";
import { ProductCard } from "@/components/storefront/product-card";
import { CatalogFilters } from "@/components/storefront/catalog-filters";
import { CatalogPagination } from "@/components/storefront/catalog-pagination";
import { listProducts } from "@/lib/data/products";
import { getCurrentTenant } from "@/lib/data/tenant";
import { getStoreCollection, listStoreCollections } from "@/lib/data/store-collections";
import type { GrindFormat, Product } from "@/lib/types";

export const metadata: Metadata = {
  title: "Catálogo",
  description:
    "Cafés de especialidad tostados bajo pedido, accesorios para prepararlos y selecciones de la casa, en un solo lugar.",
  alternates: { canonical: "/catalogo" },
};

const PAGE_SIZE = 12;

const ROASTS = [
  { value: "light", label: "Claro", min: 1, max: 3 },
  { value: "medium", label: "Medio", min: 4, max: 6 },
  { value: "dark", label: "Oscuro", min: 7, max: 9 },
];

const GRINDS: Record<GrindFormat, string> = {
  WHOLE_BEAN: "En grano",
  ESPRESSO: "Espresso",
  FILTER: "Filtro",
  FRENCH_PRESS: "Prensa francesa",
};

const isCoffee = (p: Product) => p.type !== "ACCESSORY";

function lowestPrice(p: Product): number {
  if (!p.variants.length) return 0;
  return Math.min(...p.variants.map((v) => v.priceOneTimeCents));
}

type Search = {
  categoria?: string;
  coleccion?: string;
  tueste?: string;
  formato?: string;
  orden?: string;
  q?: string;
  pagina?: string;
  page?: string;
};

export default async function CatalogoPage({ searchParams }: { searchParams?: Promise<Search> }) {
  // El catálogo es una capacidad de plan: una tienda "solo landing" no lo tiene.
  await requireFeature("catalog");
  const sp = (await searchParams) ?? {};
  const { tueste, formato, orden, q } = sp;

  const [allProducts, tenant, collections] = await Promise.all([
    listProducts(),
    getCurrentTenant(),
    listStoreCollections(),
  ]);

  const hasAccessories = tenant.features.accessories !== false;
  const products = hasAccessories ? allProducts : allProducts.filter(isCoffee);
  const accessoryCount = products.filter((p) => !isCoffee(p)).length;

  // ── Pestaña: todo, cafés, accesorios o una colección ──
  const collection = sp.coleccion ? await getStoreCollection(sp.coleccion) : null;
  const tab = collection ? `c:${collection.slug}` : sp.categoria === "cafe" || sp.categoria === "accesorios" ? sp.categoria : "todo";

  let inTab: Product[];
  if (collection) {
    const ids = new Set(collection.products.map((p) => p.id));
    inTab = products.filter((p) => ids.has(p.id));
  } else if (tab === "cafe") {
    inTab = products.filter(isCoffee);
  } else if (tab === "accesorios") {
    inTab = products.filter((p) => !isCoffee(p));
  } else {
    inTab = products;
  }

  // ── Guía de cata: tueste y molienda, contados sobre los cafés de la pestaña ──
  const coffees = inTab.filter(isCoffee);
  const roasts = coffees.length
    ? ROASTS.map((r) => ({
        ...r,
        count: coffees.filter((p) => p.roastLevel >= r.min && p.roastLevel <= r.max).length,
      }))
    : [];
  const grinds = (Object.keys(GRINDS) as GrindFormat[])
    .map((g) => ({
      value: g,
      label: GRINDS[g],
      count: coffees.filter((p) => p.variants.some((v) => v.grind === g)).length,
    }))
    .filter((g) => g.count > 0);

  const filtered = inTab.filter((p) => {
    if (tueste) {
      const r = ROASTS.find((x) => x.value === tueste);
      if (r && (!isCoffee(p) || p.roastLevel < r.min || p.roastLevel > r.max)) return false;
    }
    if (formato && !p.variants.some((v) => v.grind === formato)) return false;
    if (q) {
      const term = q.toLowerCase().trim();
      const hit =
        p.name.toLowerCase().includes(term) ||
        (p.origin ?? "").toLowerCase().includes(term) ||
        (p.shortDescription ?? "").toLowerCase().includes(term) ||
        p.flavorNotes.some((n) => n.toLowerCase().includes(term));
      if (!hit) return false;
    }
    return true;
  });

  // ── Orden: "Recomendados" pone primero el café (lo que vende la tienda) y después los accesorios ──
  const sorted = [...filtered];
  if (orden === "precio-asc") sorted.sort((a, b) => lowestPrice(a) - lowestPrice(b));
  else if (orden === "precio-desc") sorted.sort((a, b) => lowestPrice(b) - lowestPrice(a));
  else sorted.sort((a, b) => Number(!isCoffee(a)) - Number(!isCoffee(b)));

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const raw = parseInt(sp.pagina || sp.page || "1", 10);
  const currentPage = Math.min(Math.max(1, isNaN(raw) ? 1 : raw), totalPages);
  const pageItems = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const query = Object.fromEntries(
    Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string" && e[1] !== ""),
  );

  const tabs = [
    { key: "todo", label: "Todo", href: "/catalogo" },
    { key: "cafe", label: "Cafés", href: "/catalogo?categoria=cafe" },
    ...(accessoryCount > 0 ? [{ key: "accesorios", label: "Accesorios", href: "/catalogo?categoria=accesorios" }] : []),
    ...collections.map((c) => ({ key: `c:${c.slug}`, label: c.name, href: `/catalogo?coleccion=${encodeURIComponent(c.slug)}` })),
  ];

  const title = collection?.name ?? (tab === "cafe" ? "Cafés" : tab === "accesorios" ? "Accesorios" : "Catálogo");
  const intro =
    collection?.description ??
    (tab === "accesorios"
      ? "Lo necesario para preparar en casa lo que tostamos."
      : tab === "cafe"
        ? "Orígenes y mezclas tostados bajo pedido."
        : null);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-16 lg:pt-12">
      <header className="mb-8 lg:mb-10">
        <h1 className="font-display text-4xl lg:text-5xl font-semibold tracking-tight text-balance">{title}</h1>
        {intro && <p className="mt-3 max-w-xl text-sm text-muted-foreground leading-relaxed">{intro}</p>}
      </header>

      {/* Pestañas: una sola fila que se desliza en móvil */}
      <nav aria-label="Secciones del catálogo" className="-mx-4 sm:mx-0 mb-8 overflow-x-auto no-scrollbar">
        <ul className="flex min-w-max gap-6 px-4 sm:px-0 border-b border-border">
          {tabs.map((t) => {
            const on = t.key === tab;
            return (
              <li key={t.key}>
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  className={`relative -mb-px inline-flex h-11 items-center border-b-2 text-sm whitespace-nowrap transition-colors ${
                    on
                      ? "border-foreground text-foreground font-medium"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <CatalogFilters roasts={roasts} grinds={grinds} total={total} />

      {total === 0 ? (
        <div className="py-20 text-center">
          <p className="font-display text-2xl">Nada coincide con esos filtros.</p>
          <Link
            href={tabs.find((t) => t.key === tab)?.href ?? "/catalogo"}
            className="mt-4 inline-block text-sm underline underline-offset-4"
          >
            Quitar los filtros
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-12">
            {pageItems.map((p) => (
              <ProductCard key={p.id} product={p} imageHeight={220} />
            ))}
          </div>
          <CatalogPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalProducts={total}
            pageSize={PAGE_SIZE}
            query={query}
          />
        </>
      )}
    </div>
  );
}
