// Colecciones públicas de la tienda (API: /v1/collections, requiere `catalog`).

import { cache } from "react";
import { env } from "../env";
import { apiServer } from "../api/client";
import { mapProduct, type ApiProduct } from "../api/mappers";
import type { Product } from "../types";
import { PRODUCTS } from "../mocks/products";

export interface StoreCollection {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  type: "MANUAL" | "AUTO";
}

export interface StoreCollectionDetail extends StoreCollection {
  products: Product[];
}

interface ApiStoreCollection {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  type: "MANUAL" | "AUTO";
  products?: Partial<ApiProduct>[];
}

function mapCollection(c: ApiStoreCollection): StoreCollection {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description ?? null,
    type: c.type,
  };
}

// Modo mock: colecciones de ejemplo armadas con los `collectionSlugs` de los productos mock.
const MOCK_COLLECTIONS: StoreCollection[] = [
  { id: "c_best", slug: "bestsellers", name: "Más vendidos", description: "Los cafés que más se llevan nuestros clientes.", type: "MANUAL" },
  { id: "c_origenes", slug: "origenes", name: "Orígenes", description: "Lotes de una sola finca, con su región y su productor.", type: "MANUAL" },
  { id: "c_limitados", slug: "limitados", name: "Ediciones limitadas", description: "Microlotes de temporada: cuando se acaban, no vuelven.", type: "MANUAL" },
];

/** Colecciones de la tienda, en el orden definido en el panel. Lista vacía si falla. */
export const listStoreCollections = cache(async (): Promise<StoreCollection[]> => {
  if (env.useMocks) return MOCK_COLLECTIONS;
  try {
    const api = await apiServer();
    const { data, error } = await api.GET("/v1/collections");
    if (error || !Array.isArray(data)) return [];
    return (data as unknown as ApiStoreCollection[]).map(mapCollection);
  } catch {
    return [];
  }
});

/** Colección con sus productos resueltos, o null si no existe en esta tienda. */
export const getStoreCollection = cache(
  async (slug: string): Promise<StoreCollectionDetail | null> => {
    if (env.useMocks) {
      const c = MOCK_COLLECTIONS.find((m) => m.slug === slug);
      return c ? { ...c, products: PRODUCTS.filter((p) => p.collectionSlugs.includes(slug)) } : null;
    }
    try {
      const api = await apiServer();
      const { data, error } = await api.GET("/v1/collections/{slug}", {
        params: { path: { slug } },
      });
      if (error || !data) return null;
      const c = data as unknown as ApiStoreCollection;
      return {
        ...mapCollection(c),
        // La API devuelve la selección de tarjeta (sin estado ni descripción):
        // los productos ya vienen filtrados a ACTIVE por el backend.
        products: (c.products ?? []).map((p) =>
          mapProduct({
            status: "ACTIVE",
            subscriptionAvailability: "YES",
            ...p,
          } as ApiProduct),
        ),
      };
    } catch {
      return null;
    }
  },
);
