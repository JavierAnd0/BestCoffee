import Link from "next/link";
import type { Metadata } from "next";
import { requireFeature } from "@/lib/data/feature-guard";
import { ProductCard } from "@/components/storefront/product-card";
import { CatalogFilters } from "@/components/storefront/catalog-filters";
import { CatalogPagination } from "@/components/storefront/catalog-pagination";
import { listProducts } from "@/lib/data/products";
import { getCurrentTenant } from "@/lib/data/tenant";
import { getStoreCollection, listStoreCollections } from "@/lib/data/store-collections";
import { GRIND_OPTIONS } from "@/lib/grind";
import type { Product, ProductType } from "@/lib/types";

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

/** Tipo de café, en la URL con nombre legible. */
const TYPES: { value: string; label: string; type: ProductType }[] = [
  { value: "mezcla", label: "Mezcla", type: "BLEND" },
  { value: "origen", label: "Origen único", type: "SINGLE_ORIGIN" },
  { value: "descafeinado", label: "Descafeinado", type: "DECAF" },
];

/** Molienda: las mismas palabras que la ficha de producto ("Fina: Cafetera en casa"). */
const GRINDS = GRIND_OPTIONS.map((g) => {
  const [, method] = g.label.split(": ");
  return { value: g.value, label: g.short, hint: method ?? null };
});

const sameSet = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((id) => b.has(id));

const isCoffee = (p: Product) => p.type !== "ACCESSORY";

function lowestPrice(p: Product): number {
  if (!p.variants.length) return 0;
  return Math.min(...p.variants.map((v) => v.priceOneTimeCents));
}

type Search = {
  categoria?: string;
  coleccion?: string;
  tipo?: string;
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
  const { tipo, tueste, formato, orden, q } = sp;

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

  // ── Guía de cata: tipo, tueste y molienda ──
  // Cada condición por separado, para poder contar cada grupo sin su propio filtro.
  const activeType = TYPES.find((x) => x.value === tipo);
  const activeRoast = ROASTS.find((x) => x.value === tueste);
  const term = q?.toLowerCase().trim();
  const byType = (p: Product) => !activeType || p.type === activeType.type;
  const byRoast = (p: Product) =>
    !activeRoast || (isCoffee(p) && p.roastLevel >= activeRoast.min && p.roastLevel <= activeRoast.max);
  const byGrind = (p: Product) => !formato || p.variants.some((v) => v.grind === formato);
  const byQuery = (p: Product) =>
    !term ||
    p.name.toLowerCase().includes(term) ||
    (p.origin ?? "").toLowerCase().includes(term) ||
    (p.shortDescription ?? "").toLowerCase().includes(term) ||
    p.flavorNotes.some((n) => n.toLowerCase().includes(term));

  // Qué opciones existen sale de los cafés de la pestaña (así no aparecen ni desaparecen al filtrar);
  // cuántos productos daría cada una se cuenta con los demás filtros ya puestos. Un 0 se ve apagado.
  const coffees = inTab.filter(isCoffee);
  const withoutType = coffees.filter((p) => byRoast(p) && byGrind(p) && byQuery(p));
  const withoutRoast = coffees.filter((p) => byType(p) && byGrind(p) && byQuery(p));
  const withoutGrind = coffees.filter((p) => byType(p) && byRoast(p) && byQuery(p));

  const types = TYPES.filter((t) => coffees.some((p) => p.type === t.type)).map((t) => ({
    value: t.value,
    label: t.label,
    count: withoutType.filter((p) => p.type === t.type).length,
  }));
  const inRoast = (p: Product, r: (typeof ROASTS)[number]) => p.roastLevel >= r.min && p.roastLevel <= r.max;
  const roasts = coffees.length
    ? ROASTS.map((r) => ({ ...r, count: withoutRoast.filter((p) => inRoast(p, r)).length }))
    : [];
  const hasGrind = (p: Product, g: string) => p.variants.some((v) => v.grind === g);
  const grinds = GRINDS.filter((g) => coffees.some((p) => hasGrind(p, g.value))).map((g) => ({
    ...g,
    count: withoutGrind.filter((p) => hasGrind(p, g.value)).length,
  }));

  const filtered = inTab.filter((p) => byType(p) && byRoast(p) && byGrind(p) && byQuery(p));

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

  // Pestañas: solo qué se busca. Las colecciones de la tienda van aparte, como selecciones.
  const tabs = [
    { key: "todo", label: "Todo", href: "/catalogo" },
    { key: "cafe", label: "Cafés", href: "/catalogo?categoria=cafe" },
    ...(accessoryCount > 0 ? [{ key: "accesorios", label: "Accesorios", href: "/catalogo?categoria=accesorios" }] : []),
  ];

  // Una colección que trae exactamente lo mismo que una pestaña o un tipo de café no se ofrece
  // como selección: sería un segundo camino al mismo resultado (p. ej. "Orígenes" = Origen único).
  const ids = (list: Product[]) => new Set(list.map((p) => p.id));
  const equivalents = [
    ids(products.filter(isCoffee)),
    ids(products.filter((p) => !isCoffee(p))),
    ...TYPES.map((t) => ids(products.filter((p) => p.type === t.type))),
  ].filter((set) => set.size > 0);
  const details = await Promise.all(collections.map((c) => getStoreCollection(c.slug)));
  const picks = collections.filter((c, i) => {
    if (c.slug === collection?.slug) return true;
    const visible = new Set(
      (details[i]?.products ?? []).map((p) => p.id).filter((id) => products.some((p) => p.id === id)),
    );
    return visible.size > 0 && !equivalents.some((set) => sameSet(set, visible));
  });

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

      {picks.length > 0 && (
        <nav aria-label="Selecciones de la tienda" className="-mt-3 mb-8 flex flex-wrap items-baseline gap-x-5 gap-y-2 text-sm">
          <span className="text-muted-foreground">Selecciones:</span>
          {picks.map((c) => {
            const on = c.slug === collection?.slug;
            return (
              <Link
                key={c.slug}
                href={on ? "/catalogo" : `/catalogo?coleccion=${encodeURIComponent(c.slug)}`}
                aria-current={on ? "page" : undefined}
                className={`font-display text-lg leading-none underline-offset-[6px] transition-colors ${
                  on
                    ? "text-foreground underline decoration-foreground"
                    : "text-foreground/75 hover:text-foreground hover:underline decoration-foreground/30"
                }`}
              >
                {c.name}
              </Link>
            );
          })}
        </nav>
      )}

      <CatalogFilters types={types} roasts={roasts} grinds={grinds} total={total} />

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
          {/* Las fichas son h3: este h2 evita el salto h1 → h3 para lectores de pantalla. */}
          <h2 className="sr-only">Productos</h2>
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
