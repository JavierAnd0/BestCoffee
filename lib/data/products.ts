// Data adapter for the Products domain. Live API by default; mocks when
// USE_MOCKS=true. Pages import from here, never from /mocks directly, so the
// API wiring lives in one place.

import { cache } from "react";
import { env } from "../env";
import { publicApiGet } from "../api/public";
import { mapProduct, type ApiProduct } from "../api/mappers";
import { PRODUCTS, findProduct as findMock, bestsellers as bestMock } from "../mocks/products";
import type { Product } from "../types";

// `cache()` memoiza por request: la portada pide la lista para los más vendidos,
// el destacado y el paquete, y así sale un solo viaje a la API.
//
// Si la API falla, lanza en vez de devolver `[]`: una caída no debe verse como
// una tienda sin catálogo (ni como un catálogo a medias). La página cae en su
// error.tsx con "Reintentar" y, en ISR, Next conserva la última versión buena.
export const listProducts = cache(async (): Promise<Product[]> => {
  if (env.useMocks) return PRODUCTS;
  type Page = { items?: ApiProduct[]; data?: ApiProduct[]; nextCursor?: string | null };
  const all: ApiProduct[] = [];
  let cursor: string | undefined;
  // La API pagina por cursor y admite hasta 100 por página (por defecto 24:
  // con 200 productos serían nueve viajes seguidos). Se recorre completa, con un
  // tope de páginas para que una respuesta anómala no deje un bucle abierto.
  // En caché compartida: el admin invalida `products` al editar; el stock que
  // baja con los pedidos se refresca al caducar (1 minuto). El pago valida el
  // stock contra la API en vivo, así que una copia vieja nunca vende de más.
  for (let i = 0; i < 20; i++) {
    const query = new URLSearchParams({ limit: "100", ...(cursor ? { cursor } : {}) });
    const { status, data } = await publicApiGet<Page>(`/v1/products?${query}`, {
      tags: ["products"],
      revalidate: 60,
    });
    // 402: la tienda no tiene el catálogo activo; eso sí es "sin productos".
    if (status === 402) return [];
    if (!data) throw new Error(`No se pudo cargar el catálogo (HTTP ${status})`);
    const page = data;
    all.push(...(page.items ?? page.data ?? []));
    if (!page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return all.map(mapProduct);
});

/**
 * Busca el producto en la lista ya cargada (memoizada) y solo si no está va a
 * la ficha. Evita un segundo viaje a la API por cada producto de la portada.
 */
export async function findListedProduct(slug: string): Promise<Product | undefined> {
  // Si la lista falla, se intenta la ficha directa antes de rendirse.
  const listed = (await listProducts().catch(() => [])).find((p) => p.slug === slug);
  return listed ?? getProductBySlug(slug);
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  if (env.useMocks) return findMock(slug);
  try {
    const { data } = await publicApiGet<ApiProduct>(
      `/v1/products/${encodeURIComponent(slug)}`,
      { tags: [`product:${slug}`, "products"], revalidate: 60 },
    );
    if (!data) return undefined;
    return mapProduct(data);
  } catch {
    return undefined;
  }
}

export async function listBestsellers(): Promise<Product[]> {
  if (env.useMocks) return bestMock();
  // No dedicated bestsellers endpoint yet — surface the first active products.
  const all = await listProducts();
  const flagged = all.filter((p) =>
    p.badges.some((b) => /vendido|bestseller|destacado/i.test(b)),
  );
  return (flagged.length ? flagged : all).slice(0, 8);
}

export async function listRelated(
  product: Product,
  limit = 4,
): Promise<Product[]> {
  if (env.useMocks) {
    return PRODUCTS.filter((p) => p.slug !== product.slug && p.type === product.type).slice(0, limit);
  }
  // "Relacionados" es secundario: si la lista falla, la ficha se muestra sin ellos.
  const all = await listProducts().catch(() => [] as Product[]);
  const sameType = all.filter((p) => p.slug !== product.slug && p.type === product.type);
  const pool = sameType.length ? sameType : all.filter((p) => p.slug !== product.slug);
  return pool.slice(0, limit);
}

export async function listCoffees(): Promise<Product[]> {
  const all = await listProducts();
  return all.filter((p) => p.type !== "ACCESSORY");
}
