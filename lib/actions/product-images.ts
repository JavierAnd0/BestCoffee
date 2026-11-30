"use server";

import { refreshStoreCache } from "./store-cache";
import { revalidatePath } from "next/cache";
import { env } from "../env";
import { operatorFetch } from "../api/gateway";
import { operatorStorageTenant, productImagePrefix } from "../auth/operator-guard";
import { deleteBlobWithin } from "../storage/blob-paths";
import type { ProductImage } from "../types";

// Server actions para la galería de un producto. El archivo ya está en Vercel
// Blob (lo sube el navegador vía /api/admin/blob-upload); aquí solo se registra,
// reordena o elimina la referencia en la API.

type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

async function revalidateProduct(productId: string) {
  // Las fichas y la lista cacheadas llevan la etiqueta `products`.
  await refreshStoreCache(["products"]);
  revalidatePath(`/admin/productos/${productId}`);
  revalidatePath("/catalogo");
  revalidatePath("/p/[slug]", "page");
}

export async function attachProductImageAction(
  productId: string,
  url: string,
  alt?: string,
): Promise<Result<ProductImage>> {
  if (env.useMocks) {
    return { ok: true, data: { id: `mock_${Date.now()}`, url, alt } };
  }
  const r = await operatorFetch<Partial<ProductImage>>(
    `/v1/admin/products/${productId}/images`,
    {
      method: "POST",
      body: { url, alt },
    },
  );
  if (!r.ok) return { ok: false, error: r.error || "No se pudo guardar la imagen." };
  const img = r.data;
  await revalidateProduct(productId);
  return {
    ok: true,
    data: { id: img?.id ?? `tmp_${Date.now()}`, url: img?.url ?? url, alt: img?.alt ?? alt },
  };
}

export async function reorderProductImagesAction(
  productId: string,
  imageIds: string[],
): Promise<Result> {
  if (env.useMocks) return { ok: true, data: undefined };
  const r = await operatorFetch(`/v1/admin/products/${productId}/images/reorder`, {
    method: "PATCH",
    body: { imageIds },
  });
  if (!r.ok) return { ok: false, error: r.error || "No se pudo reordenar la galería." };
  await revalidateProduct(productId);
  return { ok: true, data: undefined };
}

export async function removeProductImageAction(
  productId: string,
  imageId: string,
): Promise<Result> {
  if (env.useMocks) return { ok: true, data: undefined };
  const r = await operatorFetch<{ url?: string }>(`/v1/admin/products/images/${imageId}`, {
    method: "DELETE",
  });
  if (!r.ok) return { ok: false, error: r.error || "No se pudo eliminar la imagen." };
  await revalidateProduct(productId);
  // El archivo solo se borra de Blob si está en la carpeta de la tienda que el
  // backend confirma para este operador. La URL guardada no prueba que el
  // archivo sea de esta tienda: antes se podía adjuntar la imagen de otra tienda
  // y, al quitarla, se borraba el archivo ajeno. Fuera de la carpeta se borra
  // solo la referencia (lo de arriba).
  if (r.data?.url) {
    const tenantSlug = await operatorStorageTenant();
    if (tenantSlug) await deleteBlob(r.data.url, tenantSlug);
  }
  return { ok: true, data: undefined };
}

/** Prefijo donde el navegador debe subir las imágenes de esta tienda. */
export async function imageUploadPrefixAction(): Promise<Result<string>> {
  const tenantSlug = await operatorStorageTenant();
  if (!tenantSlug) return { ok: false, error: "No tienes permiso para subir imágenes." };
  return { ok: true, data: productImagePrefix(tenantSlug) };
}

/**
 * Descarta un archivo recién subido que no llegó a registrarse (producto nuevo
 * o registro fallido). Solo dentro de la carpeta de la tienda del operador.
 */
export async function discardUploadedImageAction(url: string): Promise<void> {
  const tenantSlug = await operatorStorageTenant();
  if (!tenantSlug) return;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return;
  }
  if (!parsed.pathname.startsWith(`/${productImagePrefix(tenantSlug)}`)) return;
  await deleteBlob(url, tenantSlug);
}

/**
 * Borra un archivo de Vercel Blob solo dentro de `products/<tienda>/`, con la
 * tienda ya confirmada por el backend. Interna (no exportada): no es una acción
 * de servidor invocable desde fuera. Ignora URLs que no son de Blob (/img/...).
 */
async function deleteBlob(url: string, tenantSlug: string): Promise<void> {
  await deleteBlobWithin(url, productImagePrefix(tenantSlug));
}
