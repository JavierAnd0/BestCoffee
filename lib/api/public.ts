// Lecturas públicas de la tienda con caché de datos de Next, compartida por
// todos los visitantes. Solo para endpoints que no dependen de quién pregunta
// (tienda, catálogo, contenido): nunca enviar aquí tokens de cliente u operador.
//
// La clave de caché incluye la tienda (cabecera X-Tenant-Slug) y, en la demo, el
// estado de features del visitante (x-demo-features), así que una tienda nunca ve
// la copia de otra. Las etiquetas van por tienda (t:<slug>:<tag>) y se invalidan
// desde el admin (updateTag) y desde la API (app/api/revalidate).
//
// Solo para código de servidor.

import { cookies, headers } from "next/headers";
import { env } from "../env";
import { tenantCacheTag } from "../data/cache-tags";
import { serverOriginHeaders } from "./client-ip";

export interface PublicGetOptions {
  /** Etiquetas sin tienda (`products`, `product:<slug>`, `content`, `settings`…). */
  tags: string[];
  /** Segundos de vida si no llega ningún aviso de invalidación. */
  revalidate: number;
}

export interface PublicGetResult<T> {
  status: number;
  data: T | null;
}

export async function publicApiGet<T>(
  path: string,
  { tags, revalidate }: PublicGetOptions,
): Promise<PublicGetResult<T>> {
  const [h, c] = await Promise.all([headers(), cookies()]);
  const slug = h.get("x-tenant-slug") ?? env.defaultTenantSlug;
  const demo = c.get("bc_demo")?.value;

  const res = await fetch(`${env.apiUrlInternal}${path}`, {
    headers: {
      ...serverOriginHeaders(),
      "X-Tenant-Slug": slug,
      ...(demo && demo.length <= 600 ? { "x-demo-features": demo } : {}),
    },
    next: { revalidate, tags: tags.map((t) => tenantCacheTag(slug, t)) },
  });
  if (!res.ok) return { status: res.status, data: null };
  return { status: res.status, data: (await res.json()) as T };
}
