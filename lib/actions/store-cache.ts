import { updateTag } from "next/cache";
import { getOperatorSession } from "../auth/session-store";
import { tenantCacheTag } from "../data/cache-tags";

/**
 * Invalida la caché compartida de la tienda del operador (lib/api/public.ts)
 * tras un cambio desde el admin, para que el siguiente visitante ya lo vea.
 * La API también avisa por app/api/revalidate, pero ese aviso puede no llegar:
 * esta es la vía que no depende de él. Llamar solo desde server actions.
 */
export async function refreshStoreCache(tags: string[]): Promise<void> {
  const { tenantSlug } = await getOperatorSession();
  for (const tag of new Set(tags)) updateTag(tenantCacheTag(tenantSlug, tag));
}
