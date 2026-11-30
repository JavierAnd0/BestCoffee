// Data adapter for the Products domain. Live API by default; mocks when
// USE_MOCKS=true. Pages import from here, never from /mocks directly, so the
// API wiring lives in one place.

import { cache } from "react";
import { env } from "../env";
import { apiServer } from "../api/client";
import { mapProduct, type ApiProduct } from "../api/mappers";
import { PRODUCTS, findProduct as findMock, bestsellers as bestMock } from "../mocks/products";
import type { Product } from "../types";

// `cache()` memoiza por request: la portada pide la lista para los más vendidos,
// el destacado y el paquete, y así sale un solo viaje a la API.
export const listProducts = cache(async (): Promise<Product[]> => {
  if (env.useMocks) return PRODUCTS;
  try {
    const api = await apiServer();
    type Page = { items?: ApiProduct[]; data?: ApiProduct[]; nextCursor?: string | null };
    const all: ApiProduct[] = [];
    let cursor: string | undefined;
    // La API pagina por cursor y admite hasta 100 por página (por defecto 24:
    // con 200 productos serían nueve viajes seguidos). Se recorre completa, con un
    // tope de páginas para que una respuesta anómala no deje un bucle abierto.
    for (let i = 0; i < 20; i++) {
      const { data, error } = await api.GET("/v1/products", {
        // `limit` y `cursor` existen en la API pero no en los tipos generados (desactualizados).
        params: { query: { limit: 100, ...(cursor ? { cursor } : {}) } } as never,
      });
      if (error || !data) break;
      const page = data as unknown as Page;
      all.push(...(page.items ?? page.data ?? []));
      if (!page.nextCursor) break;
      cursor = page.nextCursor;
    }
    return all.map(mapProduct);
  } catch {
    return [];
  }
});

/**
 * Busca el producto en la lista ya cargada (memoizada) y solo si no está va a
 * la ficha. Evita un segundo viaje a la API por cada producto de la portada.
 */
export async function findListedProduct(slug: string): Promise<Product | undefined> {
  const listed = (await listProducts()).find((p) => p.slug === slug);
  return listed ?? getProductBySlug(slug);
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  if (env.useMocks) return findMock(slug);
  try {
    const api = await apiServer();
    const { data, error } = await api.GET("/v1/products/{slug}", {
      params: { path: { slug } },
    });
    if (error || !data) return undefined;
    return mapProduct(data as unknown as ApiProduct);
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
  const all = await listProducts();
  const sameType = all.filter((p) => p.slug !== product.slug && p.type === product.type);
  const pool = sameType.length ? sameType : all.filter((p) => p.slug !== product.slug);
  return pool.slice(0, limit);
}

export async function listAccessories(): Promise<Product[]> {
  const all = await listProducts();
  return all.filter((p) => p.type === "ACCESSORY" || p.collectionSlugs.includes("accesorios"));
}

export async function listCoffees(): Promise<Product[]> {
  const all = await listProducts();
  return all.filter((p) => p.type !== "ACCESSORY");
}
