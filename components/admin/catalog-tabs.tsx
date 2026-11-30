import Link from "next/link";
import { getCurrentTenant } from "@/lib/data/tenant";

/**
 * Pestañas de la sección Productos del panel: la lista de productos y las
 * colecciones que los agrupan. Es un solo lugar para todo el catálogo (cafés,
 * accesorios y colecciones); "Colecciones" solo aparece si la tienda tiene catálogo.
 */
export async function CatalogTabs({ current }: { current: "productos" | "colecciones" }) {
  const tenant = await getCurrentTenant();
  const tabs = [
    { key: "productos", label: "Productos", href: "/admin/productos" },
    ...(tenant.features.catalog
      ? [{ key: "colecciones", label: "Colecciones", href: "/admin/productos/colecciones" }]
      : []),
  ];
  if (tabs.length < 2) return null;

  return (
    <nav aria-label="Catálogo" className="mb-6 border-b border-border">
      <ul className="flex gap-6">
        {tabs.map((t) => {
          const on = t.key === current;
          return (
            <li key={t.key}>
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={`-mb-px inline-flex h-10 items-center border-b-2 text-sm transition-colors ${
                  on
                    ? "border-foreground font-medium text-foreground"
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
  );
}
